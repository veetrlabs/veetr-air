#include "api.hpp"
#include "board.hpp"
#include "esp_https_server.h"
#include "esp_random.h"
#include "nvs.h"
extern "C" {
#include "mbedtls/constant_time.h"
}
#include "mbedtls/pk.h"
#include "mbedtls/platform_util.h"
#include "mbedtls/sha256.h"
#include "mbedtls/x509_crt.h"

namespace veetr::api {
namespace {
nvs_handle_t storage;
std::mutex lock;
bool online=false;
char fingerprint[65];
Keys keys{};

void hex(const uint8_t* src,char* dst){
    for(int i=0;i<32;i++)snprintf(dst+i*2,3,"%02x",src[i]);
}
int randomBytes(void*,unsigned char* out,size_t len){
    esp_fill_random(out,len);
    return 0;
}
// Stored as one NVS entry so power loss cannot mix two identities.
struct Identity {
    uint16_t keyLen,certLen;
    unsigned char key[192],cert[512];
    ~Identity(){mbedtls_platform_zeroize(key,sizeof key);}
    bool generate(){
        mbedtls_pk_context pk;
        mbedtls_pk_init(&pk);
        mbedtls_x509write_cert crt;
        mbedtls_x509write_crt_init(&crt);
        const char* name="CN=veetr-air.local";
        unsigned char serial[16];
        esp_fill_random(serial,sizeof serial);
        serial[0]=1;
        mbedtls_x509write_crt_set_md_alg(&crt,MBEDTLS_MD_SHA256);
        mbedtls_x509write_crt_set_subject_key(&crt,&pk);
        mbedtls_x509write_crt_set_issuer_key(&crt,&pk);
        bool ok=!mbedtls_pk_setup(&pk,mbedtls_pk_info_from_type(MBEDTLS_PK_ECKEY)) &&
            !mbedtls_ecp_gen_key(MBEDTLS_ECP_DP_SECP256R1,mbedtls_pk_ec(pk),randomBytes,nullptr) &&
            !mbedtls_x509write_crt_set_subject_name(&crt,name) &&
            !mbedtls_x509write_crt_set_issuer_name(&crt,name) &&
            !mbedtls_x509write_crt_set_serial_raw(&crt,serial,sizeof serial) &&
            !mbedtls_x509write_crt_set_validity(&crt,"20250101000000","20500101000000");
        if(ok){
            int k=mbedtls_pk_write_key_der(&pk,key,sizeof key);
            int c=mbedtls_x509write_crt_der(&crt,cert,sizeof cert,randomBytes,nullptr);
            ok=k>0 && c>0;
            if(ok){keyLen=k;certLen=c;}
        }
        mbedtls_x509write_crt_free(&crt);
        mbedtls_pk_free(&pk);
        return ok;
    }
};
}
bool start(httpd_handle_t* server){
    if(nvs_open("air_api",NVS_READWRITE,&storage)!=ESP_OK)return false;
    Identity id{};
    size_t n=sizeof id;
    auto err=nvs_get_blob(storage,"tls",&id,&n);
    if(err==ESP_ERR_NVS_NOT_FOUND){
        if(!id.generate() || nvs_set_blob(storage,"tls",&id,sizeof id)!=ESP_OK ||
           nvs_commit(storage)!=ESP_OK)return false;
    }else if(err!=ESP_OK || n!=sizeof id)return false;
    if(!id.keyLen || id.keyLen>sizeof id.key || !id.certLen || id.certLen>sizeof id.cert)return false;
    n=sizeof keys;
    err=nvs_get_blob(storage,"readers",&keys,&n);
    if(err!=ESP_ERR_NVS_NOT_FOUND){
        if(err!=ESP_OK || (n!=sizeof keys && n!=offsetof(Keys,writers)))return false;
        if(n==offsetof(Keys,writers))keys.writers=0;
        if(keys.mask>=16 || (keys.writers & ~keys.mask))return false;
    }
    httpd_ssl_config_t cfg=HTTPD_SSL_CONFIG_DEFAULT();
    cfg.httpd.stack_size=12288;
    cfg.httpd.max_open_sockets=1;
    cfg.httpd.lru_purge_enable=true;
    cfg.servercert=id.cert+sizeof id.cert-id.certLen;
    cfg.servercert_len=id.certLen;
    cfg.prvtkey_pem=id.key+sizeof id.key-id.keyLen;
    cfg.prvtkey_len=id.keyLen;
    uint8_t digest[32];
    if(mbedtls_sha256(cfg.servercert,cfg.servercert_len,digest,0))return false;
    hex(digest,fingerprint);
    online=httpd_ssl_start(server,&cfg)==ESP_OK;
    return online;
}

bool authenticated(httpd_req_t* r,bool control){
    char header[7+tokenLength+1]{};
    auto len=httpd_req_get_hdr_value_len(r,"Authorization");
    if(len!=sizeof(header)-1 ||
       httpd_req_get_hdr_value_str(r,"Authorization",header,sizeof header)!=ESP_OK ||
       !bearer(header,len))return false;
    uint8_t digest[32];
    int error=mbedtls_sha256(reinterpret_cast<uint8_t*>(header+7),tokenLength,digest,0);
    mbedtls_platform_zeroize(header,sizeof header);
    if(error)return false;
    std::lock_guard<std::mutex> l(lock);
    return keys.accepts(digest,mbedtls_ct_memcmp,control);
}

// Only the USB console calls this. Each mutation consumes one physical PAIR window.
void command(const char* line,bool& window,uint32_t opened){
    if(!online){puts("api unavailable");return;}
    std::lock_guard<std::mutex> l(lock);
    if(!strcmp(line,"api list")){
        printf("api state %u %s %u rotate\n",unsigned(keys.mask),fingerprint,unsigned(keys.writers));
        return;
    }
    const int rotate=slot(line,"api rotate ");
    const int withControl=slot(line,"api control ");
    const int create=rotate>=0?rotate:(withControl>=0?withControl:slot(line,"api create "));
    const int i=create>=0?create:slot(line,"api revoke ");
    if(i<0 || (create>=0 ? !keys.canIssue(i,rotate>=0) : !keys.active(i))){
        puts("api conflict");return;
    }
    const bool control=withControl>=0 || (rotate>=0 && (keys.writers & (1u<<i)));
    if(!window || now()-opened>=120000 || trial || updating || pairing>=0){
        puts("api denied");return;
    }
    window=false;
    Keys next=keys;
    char token[tokenLength+1]{};
    if(create>=0){
        uint8_t raw[32],digest[32];
        esp_fill_random(raw,sizeof raw);
        hex(raw,token);
        mbedtls_platform_zeroize(raw,sizeof raw);
        if(mbedtls_sha256(reinterpret_cast<uint8_t*>(token),tokenLength,digest,0)){
            mbedtls_platform_zeroize(token,sizeof token);
            puts("api failed");return;
        }
        next.set(i,digest,control);
    }else{
        next.set(i,nullptr);
    }
    if(nvs_set_blob(storage,"readers",&next,sizeof next)!=ESP_OK || nvs_commit(storage)!=ESP_OK){
        puts("api failed");
    }else{
        keys=next;
        if(create>=0)printf("api created %d %s\n",i+1,token);
        else printf("api revoked %d\n",i+1);
    }
    mbedtls_platform_zeroize(token,sizeof token);
}
}
