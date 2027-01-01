#include <algorithm>
#include "board.hpp"
#include "release.hpp"
#include "remote.hpp"
#include "esp_http_server.h"
#include "esp_random.h"
#include "esp_ota_ops.h"
#include "esp_system.h"
#include "mbedtls/pk.h"
#include "mbedtls/sha256.h"
#include "mbedtls/base64.h"
#include <cstring>
#include <ctime>
namespace veetr {
namespace api {
bool start(httpd_handle_t* server);
bool authenticated(httpd_req_t* r,bool control=false);
}
static esp_err_t deny(httpd_req_t* r){
    httpd_resp_set_hdr(r,"WWW-Authenticate","Bearer");
    httpd_resp_set_status(r,"401 Unauthorized");
    httpd_resp_sendstr(r,"Unauthorized");
    return ESP_FAIL;
}
extern const char key[] asm("_binary_ota_pem_start");
static char challenge[33];
static void rotate(){
    uint8_t bytes[16];esp_fill_random(bytes,sizeof(bytes));
    for(unsigned i=0;i<16;i++)snprintf(challenge+2*i,3,"%02x",bytes[i]);
}
static esp_err_t status(httpd_req_t *r){
    if(!api::authenticated(r))return deny(r);
    const auto s=snapshot();
    char out[512];
    int p=snprintf(out,sizeof(out),"{\"model\":\"C28\",\"version\":\"%.32s\",\"trial\":%d,\"nonce\":\"%s\",\"heap\":%lu,\"min_heap\":%lu,\"thread\":%d,\"pairing\":%d,\"mode\":%d,\"level_raw\":%d,\"demand\":%d,\"peak\":%d,\"boost_s\":%u,\"buttons\":%u,\"rooms\":[",
        esp_app_get_description()->version,int(trial),challenge,(unsigned long)esp_get_free_heap_size(),
        (unsigned long)esp_get_minimum_free_heap_size(),int(attached),pairing.load()+1,mode.load(),
        s.link?s.observed:0,s.requested,s.peak,unsigned((s.boostMs-std::min(s.boostMs,now()-s.boostStart))/1000),s.buttons);
    httpd_resp_set_type(r,"application/json");
    httpd_resp_set_hdr(r,"Cache-Control","no-store");
    if(p<0||p>=int(sizeof(out))||httpd_resp_send_chunk(r,out,p)!=ESP_OK)return ESP_FAIL;
    int slot=-1;
    for(unsigned i=0;i<s.registered;i++){
        air::Room v;Reading d;
        {std::lock_guard<std::mutex> l(guard);
         slot=state.after(slot);if(slot<0)break;
         auto *dev=state.find(slot);v=dev->room;d=dev->data;}
        char a[24]="null",b[24]="null",c[24]="null",e[24]="null";
        if(v.valid)snprintf(a,sizeof(a),"%u",v.ppm);
        if(std::isfinite(d.temp))snprintf(b,sizeof(b),"%.2f",d.temp);
        if(std::isfinite(d.rh))snprintf(c,sizeof(c),"%.2f",d.rh);
        if(std::isfinite(d.pm))snprintf(e,sizeof(e),"%.1f",d.pm);
        p=snprintf(out,sizeof(out),"%s{\"room\":%d,\"paired\":%d,\"co2\":%s,\"temperature\":%s,\"humidity\":%s,\"pm25\":%s}",i?",":"",slot+1,1,a,b,c,e);
        if(p<0||p>=int(sizeof(out))||httpd_resp_send_chunk(r,out,p)!=ESP_OK)return ESP_FAIL;
    }
    if(httpd_resp_send_chunk(r,"]}",2)!=ESP_OK)return ESP_FAIL;
    return httpd_resp_send_chunk(r,nullptr,0);
}
static esp_err_t summary(httpd_req_t *r){
    if(!api::authenticated(r))return deny(r);
    auto s=snapshot();
    uint32_t t=now(),age=0;
    int peak=0;bool partial=!s.link;
    {std::lock_guard<std::mutex> l(guard);
    for(auto *d=state.head.get();d&&!d->button();d=d->next.get()){
        auto &v=d->room;
        uint32_t dt=t-v.sampled_ms;
        if(!v.valid||dt>=120000){partial=true;continue;}
        if(dt>age)age=dt;
        if(v.ppm>peak)peak=v.ppm;
    }
    }
    char body[380],level[8]="null",stamp[24]="null",ppm[12]="null";
    if(s.link){snprintf(level,sizeof(level),"%d",s.observed-1);if(t-s.received>age)age=t-s.received;}
    time_t epoch=time(nullptr);
    if(epoch>1700000000)snprintf(stamp,sizeof(stamp),"%lu",(unsigned long)(epoch-age/1000));
    if(peak)snprintf(ppm,sizeof(ppm),"%d",peak);
    snprintf(body,sizeof(body),"{\"version\":1,\"status\":\"%s\",\"observed_at\":%s,\"age_s\":%u,\"values\":{\"co2_max_ppm\":%s,\"fan_level\":%s},\"errors\":{}}",
        !peak&&!s.link?"unavailable":partial||!peak?"partial":"ok",stamp,unsigned(age/1000),ppm,level);
    httpd_resp_set_type(r,"application/json");httpd_resp_set_hdr(r,"Cache-Control","no-store");
    return httpd_resp_sendstr(r,body);
}
static esp_err_t fan(httpd_req_t *r){
    if(!api::authenticated(r,true))return deny(r);
    char level;
    if(r->content_len!=1 || httpd_req_recv(r,&level,1)!=1 || level<'0' || level>'3'){
        httpd_resp_send_err(r,HTTPD_400_BAD_REQUEST,"expected 0 to 3");
        return ESP_FAIL;
    }
    bool accepted;
    {
        std::lock_guard<std::mutex> l(guard);
        const auto t=now();
        state.tick(t);
        accepted=remote::fan(state,mode==Automatic,attached && pairing<0 && !trial && !updating,t,level-'0');
    }
    httpd_resp_set_status(r,accepted?"202 Accepted":"409 Conflict");
    return httpd_resp_sendstr(r,accepted?"accepted":"control unavailable");
}
static bool authorized(httpd_req_t *r,uint8_t expected[32],unsigned& releaseVersion){
    if(httpd_req_get_hdr_value_len(r,"X-Release")){
        char version[10],signature[109],digest[65];
        if(httpd_req_get_hdr_value_str(r,"X-Release",version,sizeof version)!=ESP_OK ||
           httpd_req_get_hdr_value_str(r,"X-Signature",signature,sizeof signature)!=ESP_OK ||
           httpd_req_get_hdr_value_str(r,"X-SHA256",digest,sizeof digest)!=ESP_OK ||
           strspn(version,"0123456789")!=strlen(version))return false;
        releaseVersion=strtoul(version,nullptr,10);
        return release::verify(releaseVersion,r->content_len,digest,signature,expected);
    }
    char header[144],hex[65],msg[144];uint8_t sig[80],hash[32];size_t n=0;
    if(httpd_req_get_hdr_value_str(r,"X-Signature",header,sizeof(header))!=ESP_OK ||
       httpd_req_get_hdr_value_str(r,"X-SHA256",hex,sizeof(hex))!=ESP_OK ||
       strlen(hex)!=64 || strspn(hex,"0123456789abcdef")!=64 ||
       mbedtls_base64_decode(sig,sizeof(sig),&n,(uint8_t*)header,strlen(header)))return false;
    auto digit=[](char c){return c<='9'?c-'0':c-'a'+10;};
    for(int i=0;i<32;i++)expected[i]=digit(hex[2*i])*16+digit(hex[2*i+1]);
    int len=snprintf(msg,sizeof(msg),"C28:%s:%u:%s",challenge,unsigned(r->content_len),hex);
    mbedtls_pk_context pk;mbedtls_pk_init(&pk);
    bool ok=!mbedtls_sha256((uint8_t*)msg,len,hash,0) &&
            !mbedtls_pk_parse_public_key(&pk,(const uint8_t*)key,strlen(key)+1) &&
            !mbedtls_pk_verify(&pk,MBEDTLS_MD_SHA256,hash,32,sig,n);
    mbedtls_pk_free(&pk);return ok;
}
static esp_err_t update(httpd_req_t *r){
    if(!api::authenticated(r))return deny(r);
    const auto *part=esp_ota_get_next_update_partition(nullptr);
    uint8_t expected[32],digest[32];unsigned releaseVersion=0;
    if(!part||trial||pairing>=0||!r->content_len||r->content_len>part->size||!authorized(r,expected,releaseVersion)){
        httpd_resp_send_err(r,HTTPD_403_FORBIDDEN,"denied");return ESP_FAIL;
    }
    bool idle=false;
    if(!updating.compare_exchange_strong(idle,true))return deny(r);
    rotate();
    esp_ota_handle_t h{};
    bool opened=esp_ota_begin(part,OTA_WITH_SEQUENTIAL_WRITES,&h)==ESP_OK;
    size_t left=r->content_len;char buf[1024];
    mbedtls_sha256_context sha;mbedtls_sha256_init(&sha);
    bool ok=opened && !mbedtls_sha256_starts(&sha,0);
    uint32_t start=now();
    while(ok && left && now()-start<180000){
        int n=httpd_req_recv(r,buf,left<sizeof(buf)?left:sizeof(buf));
        if(n<=0){ok=false;break;}
        ok=!mbedtls_sha256_update(&sha,(uint8_t*)buf,n)&&esp_ota_write(h,buf,n)==ESP_OK;
        left-=n;
    }
    ok=ok&&!left&&!mbedtls_sha256_finish(&sha,digest)&&!memcmp(expected,digest,32);
    mbedtls_sha256_free(&sha);
    if(ok)ok=esp_ota_end(h)==ESP_OK;
    else if(opened)esp_ota_abort(h);
    char version[12];snprintf(version,sizeof version,"%u",releaseVersion);
    esp_app_desc_t desc{};
    if(!ok||esp_ota_get_partition_description(part,&desc)!=ESP_OK||
       (releaseVersion && strncmp(desc.version,version,sizeof desc.version)) ||
       strncmp(desc.project_name,"veetr_c28",sizeof(desc.project_name))||esp_ota_set_boot_partition(part)!=ESP_OK){
        updating=false;httpd_resp_send_err(r,HTTPD_400_BAD_REQUEST,"invalid image");return ESP_FAIL;
    }
    httpd_resp_sendstr(r,"reboot");vTaskDelay(pdMS_TO_TICKS(350));esp_restart();
}
void ota_start(){
    rotate();httpd_handle_t server=nullptr;
    if(!api::start(&server))return;
    httpd_uri_t u{};u.uri="/status";u.method=HTTP_GET;u.handler=status;
    ESP_ERROR_CHECK(httpd_register_uri_handler(server,&u));
    u.uri="/v1/state";u.handler=summary;ESP_ERROR_CHECK(httpd_register_uri_handler(server,&u));
    u.uri="/v1/fan";u.method=HTTP_POST;u.handler=fan;ESP_ERROR_CHECK(httpd_register_uri_handler(server,&u));
    u.uri="/ota";u.method=HTTP_POST;u.handler=update;
    ESP_ERROR_CHECK(httpd_register_uri_handler(server,&u));
}
}
