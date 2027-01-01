#include "board.hpp"
#include "release.hpp"
#include "esp_ota_ops.h"
#include "esp_system.h"
#include "nvs.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "mbedtls/base64.h"
#include "mbedtls/pk.h"
#include "mbedtls/sha256.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>

namespace veetr {
extern const char key[] asm("_binary_ota_pem_start");
namespace release {
// Manifest v1 signs the target, version, byte count and full image digest.
// Only start writing after verifying the release with the embedded public key.
bool verify(unsigned version,unsigned size,const char* hex,const char* signature,uint8_t* expected){
    auto current=esp_app_get_description()->version;
    if(!*current || strspn(current,"0123456789")!=strlen(current) ||
       version<=strtoul(current,nullptr,10) || version>999999999 || size<144 || size>0x1e0000 ||
       strlen(hex)!=64 || strspn(hex,"0123456789abcdef")!=64)return false;
    uint8_t sig[80],hash[32];size_t n=0;
    if(mbedtls_base64_decode(sig,sizeof(sig),&n,(const uint8_t*)signature,strlen(signature)))return false;
    char msg[128];
    int len=snprintf(msg,sizeof msg,"veetr-air-v1:%s:%u:%u:%s",profile,version,size,hex);
    mbedtls_pk_context pk;mbedtls_pk_init(&pk);
    bool ok=len>0 && len<int(sizeof msg) && !mbedtls_sha256((uint8_t*)msg,len,hash,0) &&
        !mbedtls_pk_parse_public_key(&pk,(const uint8_t*)key,strlen(key)+1) &&
        !mbedtls_pk_verify(&pk,MBEDTLS_MD_SHA256,hash,32,sig,n);
    mbedtls_pk_free(&pk);
    if(!ok)return false;
    auto digit=[](char c){return c<='9'?c-'0':c-'a'+10;};
    for(int i=0;i<32;++i)expected[i]=digit(hex[2*i])*16+digit(hex[2*i+1]);
    return true;
}

// One-shot USB trial exemption from the Ethernet check, bound to this exact app.
static bool marker(const esp_app_desc_t* write){
    nvs_handle_t nv;
    if(nvs_open("veetr",NVS_READWRITE,&nv)!=ESP_OK)return false;
    uint8_t digest[32];size_t size=sizeof digest;
    bool ok;
    if(write)ok=nvs_set_blob(nv,"usb_trial",write->app_elf_sha256,size)==ESP_OK;
    else {
        ok=nvs_get_blob(nv,"usb_trial",digest,&size)==ESP_OK && size==sizeof digest &&
            !memcmp(digest,esp_app_get_description()->app_elf_sha256,size);
        if(nvs_erase_key(nv,"usb_trial")!=ESP_OK)ok=false;
    }
    ok=nvs_commit(nv)==ESP_OK && ok;
    nvs_close(nv);return ok;
}
bool usbTrial(){return marker(nullptr);}
static struct {
    const esp_partition_t* part;
    esp_ota_handle_t handle;
    mbedtls_sha256_context sha;
    uint8_t digest[32];
    unsigned version,size,offset;
    uint32_t last;
} transfer{};
static void stop(){
    if(transfer.part){
        esp_ota_abort(transfer.handle);
        mbedtls_sha256_free(&transfer.sha);
        transfer.part=nullptr;
        updating=false;
    }
    puts("fw error");
}
void tick(){
    if(transfer.part && now()-transfer.last>15000)stop();
}
void command(const char* line){
    auto& x=transfer;
    char extra;
    if(!x.part){
        char hex[65],sig[109];
        if(trial || pairing>=0 || updating || remote_waiting() ||
           sscanf(line,"begin %9u %7u %64s %108s%c",&x.version,&x.size,hex,sig,&extra)!=4 ||
           !verify(x.version,x.size,hex,sig,x.digest))return stop();
        auto part=esp_ota_get_next_update_partition(nullptr);
        bool idle=false;
        if(!part || x.size>part->size || !updating.compare_exchange_strong(idle,true))return stop();
        if(esp_ota_begin(part,OTA_WITH_SEQUENTIAL_WRITES,&x.handle)!=ESP_OK){
            updating=false;return stop();
        }
        x.part=part;x.offset=0;
        mbedtls_sha256_init(&x.sha);
        if(mbedtls_sha256_starts(&x.sha,0))return stop();
    }else if(!strcmp(line,"end")){
        uint8_t digest[32];
        if(x.offset!=x.size || mbedtls_sha256_finish(&x.sha,digest) ||
           memcmp(digest,x.digest,32))return stop();
        mbedtls_sha256_free(&x.sha);
        const auto part=x.part;x.part=nullptr;
        esp_app_desc_t desc{};
        char version[12];snprintf(version,sizeof version,"%u",x.version);
        if(esp_ota_end(x.handle)!=ESP_OK || esp_ota_get_partition_description(part,&desc)!=ESP_OK ||
           strncmp(desc.project_name,"veetr_c28",sizeof desc.project_name) ||
           strncmp(desc.version,version,sizeof desc.version) || !marker(&desc) ||
           esp_ota_set_boot_partition(part)!=ESP_OK){
            marker(nullptr);updating=false;return stop();
        }
        puts("fw reboot");fflush(stdout);
        vTaskDelay(pdMS_TO_TICKS(350));esp_restart();
        return;
    }else{
        unsigned offset;char payload[241];uint8_t bytes[180];size_t n;
        if(sscanf(line,"data %7u %240s%c",&offset,payload,&extra)!=2 || offset!=x.offset ||
           mbedtls_base64_decode(bytes,sizeof bytes,&n,(uint8_t*)payload,strlen(payload)) ||
           !n || n>x.size-x.offset || mbedtls_sha256_update(&x.sha,bytes,n) ||
           esp_ota_write(x.handle,bytes,n)!=ESP_OK)return stop();
        x.offset+=n;
    }
    x.last=now();printf("fw next %u\n",x.offset);
}
}
}
