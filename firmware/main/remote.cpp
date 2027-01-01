#include "board.hpp"
#include "availability.hpp"
#include "release.hpp"
#include "catalog.hpp"
#include "nvs.h"
#include "remote.hpp"
#include "esp_random.h"
#include "trust.hpp"
#include "esp_attr.h"
#include "esp_rtc_time.h"
#include "esp_rom_crc.h"
#include "esp_system.h"
#include "esp_heap_caps.h"
#include "esp_app_desc.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "host/ble_store.h"
#include "nimble/nimble_port.h"
#include "mbedtls/platform_util.h"

#ifndef CONFIG_BT_NIMBLE_NVS_PERSIST
#error Enable CONFIG_BT_NIMBLE_NVS_PERSIST in sdkconfig before building
#endif
#include <platform/CHIPDeviceLayer.h>
#include <platform/ESP32/BLEManagerImpl.h>
#include "host/ble_hs.h"
#include "host/ble_sm.h"
#include "services/gap/ble_svc_gap.h"

namespace veetr {
namespace {
#define AIR_UUID(n) BLE_UUID128_INIT(0x71,0x20,0xea,0x4b,0x24,0xf4,0xde,0x81,0xd0,0x48,0x26,0x9b,n,0x61,0xb4,0x3b)
const ble_uuid128_t service=AIR_UUID(0), statusId=AIR_UUID(1), controlId=AIR_UUID(2), roomId=AIR_UUID(3), tagsId=AIR_UUID(4), infoId=AIR_UUID(5), healthId=AIR_UUID(6);
constexpr uint16_t none=BLE_HS_CONN_HANDLE_NONE;
// The GAP callbacks, GATT accessors and maintenance event run on the NimBLE host.
RTC_NOINIT_ATTR trust::Registry registry;
RTC_NOINIT_ATTR uint32_t checksum;
uint32_t digest(){
    return esp_rom_crc32_le(0x41545231,reinterpret_cast<const uint8_t*>(&registry),sizeof registry);
}
uint16_t peer=none;
uint8_t features;
RadioEvent trace;
bool tunePending,securityPending,securityRequested,firstRead;
uint32_t authenticatedAt;
void logLink(const char *eventName,int result){
    if(!trace)return;
    ble_gap_conn_desc d{};
    int interval=peer!=none && !ble_gap_conn_find(peer,&d)?d.conn_itvl:0;
    trace(eventName,result,interval);
}
uint64_t connectedAt=0,openedAt=0;
bool opened=false,advertising=false,allowPin=false,cleanup=true;
int session=-1;
std::atomic<uint32_t> pin{};
enum class PairAction { Idle, Start, Cancel };
std::atomic<PairAction> pairAction{PairAction::Idle};
std::atomic<bool> paired{},waiting{},listing{},queued{};
std::atomic<unsigned> forget{};
ble_npl_event event;
bool busy(){return trial || updating || pairing>=0;}
bool trusted(uint64_t t){return session>=0 && registry.devices[session].valid(t);}
bool pairingOpen(uint64_t t){return opened && trust::within(t,openedAt,trust::window);}
void identity(const ble_addr_t& addr,uint8_t id[7]){
    id[0]=addr.type & 1;
    memcpy(id+1,addr.val,6);
}
int authenticate(uint16_t h,uint64_t t){
    ble_gap_conn_desc d{};
    if(busy() || ble_gap_conn_find(h,&d) || !d.sec_state.encrypted ||
       !d.sec_state.authenticated || !d.sec_state.bonded || d.sec_state.key_size!=16)return -1;
    const bool fresh=pin.load()!=0;
    if(session<0 && !trust::within(t,connectedAt,trust::handshake))return -1;
    if(fresh && !allowPin)return -1;
    uint8_t id[7];identity(d.peer_id_addr,id);
    ble_store_key_sec key{};
    key.peer_addr=d.peer_id_addr;key.peer_addr.type=id[0];
    ble_store_value_sec stored{};
    bool good=!ble_store_read_our_sec(&key,&stored) && stored.sc && stored.authenticated &&
              stored.ltk_present && stored.key_size==16;
    mbedtls_platform_zeroize(&stored,sizeof stored);
    int slot=registry.authorize(id,t,good,fresh);
    if(slot>=0 && fresh){
        checksum=digest();
        opened=false;
        printf("BLE trusted %d\n",slot+1);
    }
    return slot;
}
// Run on the NimBLE host queue. Let a bonded central restore encryption
// first, without racing it with a peripheral SMP Security Request.
void startSecurity(){
    securityRequested=true;
    const int rc=ble_gap_security_initiate(peer);
    if(rc && rc!=BLE_HS_EALREADY && rc!=BLE_HS_EBUSY){
        logLink("initfailed",rc);
        ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
    }
}
static catalog::Transfer usbTags,bleTags;
static uint8_t tagReply[20];
static int replySize;
static int nibble(char c){
    return c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:-1;
}
static int loadTags(unsigned id,uint8_t *dest,size_t cap){
    nvs_handle_t h;
    if(nvs_open("veetr",NVS_READWRITE,&h)!=ESP_OK)return -1;
    char key[16];snprintf(key,sizeof key,"tags%04x",id);
    size_t n=cap;auto err=nvs_get_blob(h,key,dest,&n);
    if(err==ESP_ERR_NVS_NOT_FOUND){
        // Fall back to the original hex-encoded commissioning label.
        snprintf(key,sizeof key,"name%04x",id);
        char name[145];n=sizeof name;err=nvs_get_str(h,key,name,&n);
        if(err==ESP_OK && n && n%2){
            n/=2;
            for(unsigned i=0;i<n;i++){
                int a=nibble(name[i*2]),b=nibble(name[i*2+1]);
                if(a<0||b<0){err=ESP_FAIL;break;}
                dest[i]=a*16+b;
            }
        }else if(err==ESP_OK)err=ESP_FAIL;
    }
    nvs_close(h);
    return err==ESP_ERR_NVS_NOT_FOUND?0:err==ESP_OK?int(n):-1;
}
static bool storeTags(unsigned id,const uint8_t *data,size_t size){
    nvs_handle_t h;
    if(nvs_open("veetr",NVS_READWRITE,&h)!=ESP_OK)return false;
    char key[16];snprintf(key,sizeof key,"tags%04x",id);
    auto err=size?nvs_set_blob(h,key,data,size):nvs_erase_key(h,key);
    if(err==ESP_OK)err=nvs_commit(h);
    nvs_close(h);
    return err==ESP_OK||(!size&&err==ESP_ERR_NVS_NOT_FOUND);
}
Availability availability;
void health(uint8_t *b){
    uint32_t values[]={1,availability.observed,availability.good,availability.drops,
        uint32_t(heap_caps_get_minimum_free_size(MALLOC_CAP_DEFAULT))};
    memcpy(b,values,20);
}
int cursor=-1;
bool ready(){return attached && pairing<0 && !trial && !updating;}
// Shared 20-byte USB/GATT device-info packet. Version is the numeric IDF build.
void info(uint8_t *b){
    uint32_t version=0;
    const char *v=esp_app_get_description()->version;
    if(*v && strspn(v,"0123456789")==strlen(v))version=strtoul(v,nullptr,10);
    uint32_t seconds=esp_timer_get_time()/1000000,ip=lan?lanIPv4.load():0;
    // v2 uses 16-byte units so free and total heap fit a single ATT read.
    uint16_t freeUnits=heap_caps_get_free_size(MALLOC_CAP_DEFAULT)/16;
    uint16_t totalUnits=heap_caps_get_total_size(MALLOC_CAP_DEFAULT)/16;
    b[0]=2;b[1]=(features&caps::ethernet)?release::device:2;
    b[2]=(trial?1:0)|(updating?2:0)|(pairing>=0?4:0);
    b[3]=esp_reset_reason();
    memcpy(b+4,&version,4);memcpy(b+8,&seconds,4);memcpy(b+12,&ip,4);memcpy(b+16,&freeUnits,2);memcpy(b+18,&totalUnits,2);
}
int access(uint16_t conn,uint16_t,ble_gatt_access_ctxt *ctx,void *arg){
    if(conn!=peer || busy() || !trusted(esp_rtc_get_time_us()))return BLE_ATT_ERR_INSUFFICIENT_AUTHEN;
    std::lock_guard<std::mutex> l(guard);
    const auto t=now();
    if(arg==&healthId){
        uint8_t bytes[20];health(bytes);
        return os_mbuf_append(ctx->om,bytes,sizeof bytes)?BLE_ATT_ERR_INSUFFICIENT_RES:0;
    }
    if(arg==&infoId){
        uint8_t bytes[20];info(bytes);
        return os_mbuf_append(ctx->om,bytes,sizeof bytes)?BLE_ATT_ERR_INSUFFICIENT_RES:0;
    }
    if(arg==&tagsId){
        if(ctx->op==BLE_GATT_ACCESS_OP_WRITE_CHR){
            uint8_t in[20];int n=OS_MBUF_PKTLEN(ctx->om);
            replySize=0;
            if(n>20||os_mbuf_copydata(ctx->om,0,n,in))return BLE_ATT_ERR_INVALID_ATTR_VALUE_LEN;
            replySize=bleTags.exchange(state,in,n,tagReply,loadTags,storeTags,features & caps::ventilation);
            return replySize>0?0:BLE_ATT_ERR_UNLIKELY;
        }
        if(ctx->op!=BLE_GATT_ACCESS_OP_READ_CHR||replySize<=0)return BLE_ATT_ERR_UNLIKELY;
        return os_mbuf_append(ctx->om,tagReply,replySize)?BLE_ATT_ERR_INSUFFICIENT_RES:0;
    }
    if(ctx->op==BLE_GATT_ACCESS_OP_WRITE_CHR && arg==&controlId){
        uint8_t cmd[2];
        if(OS_MBUF_PKTLEN(ctx->om)!=2 || os_mbuf_copydata(ctx->om,0,2,cmd))
            return BLE_ATT_ERR_INVALID_ATTR_VALUE_LEN;
        state.tick(t);
        if(cmd[0]==2)return remote::queueComfort(state,mode==Automatic,ready(),t,cmd[1])?0:BLE_ATT_ERR_UNLIKELY;
        if(cmd[0]!=1)return BLE_ATT_ERR_INVALID_ATTR_VALUE_LEN;
        return remote::apply(state,mode==Automatic,ready(),t,cmd[1])?0:BLE_ATT_ERR_UNLIKELY;
    }
    if(ctx->op!=BLE_GATT_ACCESS_OP_READ_CHR)return BLE_ATT_ERR_UNLIKELY;
    remote::Frame f;
    if(arg==&statusId){
        if(firstRead){firstRead=false;logLink("statusread",0);}
        cursor=-1;
        f=remote::header(state,mode,attached,lan,ready(),t);
        // Sensor-only boards have no comfort temperature. Legacy clients ignore raw values above 96.
        if(!(features & caps::ventilation))f.bytes[18]=0x80|features;
    }else{
        cursor=state.after(cursor);
        if(cursor<0)return BLE_ATT_ERR_UNLIKELY;
        f=remote::reading(*state.find(cursor),t);
    }
    return os_mbuf_append(ctx->om,f.bytes,sizeof(f.bytes))?BLE_ATT_ERR_INSUFFICIENT_RES:0;
}
int gap(ble_gap_event *ev,void*){
    switch(ev->type){
    case BLE_GAP_EVENT_ADV_COMPLETE:
        advertising=false;
        break;
    case BLE_GAP_EVENT_CONNECT:
        advertising=false;
        if(!ev->connect.status){
            bleTags={};replySize=0;paired=false;connectedAt=esp_rtc_get_time_us();session=-1;peer=ev->connect.conn_handle;
            logLink("connected",0);
            allowPin=pairingOpen(connectedAt) && registry.freeSlot()>=0;
            firstRead=true;securityRequested=false;
            securityPending=false;
            if(busy())ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
            else if(!registry.devices[0].occupied && !registry.devices[1].occupied && !registry.devices[2].occupied)startSecurity();
            else securityPending=true;
        }
        break;
    case BLE_GAP_EVENT_REPEAT_PAIRING:
        // Keep the existing bond. Do not silently wait for an SMP timeout.
        if(peer==ev->repeat_pairing.conn_handle){
            securityPending=false;
            logLink("repeat",0);
            ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        }
        return BLE_GAP_REPEAT_PAIRING_IGNORE;
    case BLE_GAP_EVENT_PASSKEY_ACTION:{
        auto t=esp_rtc_get_time_us();
        if(ev->passkey.conn_handle!=peer || ev->passkey.params.action!=BLE_SM_IOACT_DISP ||
           !allowPin || !pairingOpen(t) || busy() || pin || session>=0 ||
           !trust::within(t,connectedAt,trust::handshake)){
            if(peer==ev->passkey.conn_handle){
                securityPending=false;
                logLink("rejected",ev->passkey.params.action);
                ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
            }
            return BLE_HS_ENOTSUP;
        }
        ble_sm_io io{};io.action=BLE_SM_IOACT_DISP;
        io.passkey=100000+esp_random()%900000;
        logLink("prompt",0);
        securityPending=false;
        pin=io.passkey;opened=false;waiting=false;
        return ble_sm_inject_io(peer,&io);
    }
    case BLE_GAP_EVENT_ENC_CHANGE:
        if(ev->enc_change.conn_handle!=peer)break;
        securityPending=false;
        session=ev->enc_change.status ? -1 : authenticate(peer,esp_rtc_get_time_us());
        paired=session>=0 && pin.load()!=0;
        if(session>=0){opened=false;waiting=false;}
        pin=0;allowPin=false;
        logLink("authenticated",ev->enc_change.status ? ev->enc_change.status : (session<0 ? -1 : 0));
        if(session<0)ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        else{authenticatedAt=now();tunePending=true;}
        break;
    case BLE_GAP_EVENT_CONN_UPDATE:
        if(ev->conn_update.conn_handle==peer)logLink("updated",ev->conn_update.status);
        break;
    case BLE_GAP_EVENT_DISCONNECT:
        if(peer==ev->disconnect.conn.conn_handle){
            if(trace)trace("disconnected",ev->disconnect.reason,ev->disconnect.conn.conn_itvl);
            tunePending=false;
            paired=false;session=-1;pin=0;peer=none;allowPin=false;cleanup=true;
        }
        break;
    }
    return 0;
}
void advertise(){
    // We commission sensors as a central. The SDK also registers an inbound
    // Matter commissioning service. macOS rejects descriptor discovery on
    // its characteristics and Chromium can then stall discovery of all services.
    // Hide it before accepting a connection, without changing attribute handles.
    static const ble_uuid16_t matter=BLE_UUID16_INIT(0xfff6);
    uint16_t handle;
    if(!ble_gatts_find_svc(&matter.u,&handle)){
        int rc=ble_gatts_svc_set_visibility(handle,0);
        if(rc)logLink("visibility",rc);
    }
    if(ble_svc_gap_device_name_set("VeetrAir"))puts("BLE name unavailable");
    ble_hs_cfg.sm_io_cap=BLE_HS_IO_DISPLAY_ONLY;
    ble_hs_cfg.sm_bonding=1;ble_hs_cfg.sm_mitm=1;ble_hs_cfg.sm_sc=1;ble_hs_cfg.sm_sc_only=1;
    ble_hs_cfg.sm_our_key_dist=ble_hs_cfg.sm_their_key_dist=BLE_SM_PAIR_KEY_DIST_ENC|BLE_SM_PAIR_KEY_DIST_ID;
    uint8_t addr;
    ble_hs_adv_fields f{};
    f.flags=BLE_HS_ADV_F_DISC_GEN|BLE_HS_ADV_F_BREDR_UNSUP;
    f.uuids128=const_cast<ble_uuid128_t*>(&service);f.num_uuids128=1;f.uuids128_is_complete=1;
    f.name=(const uint8_t*)"VeetrAir";f.name_len=8;f.name_is_complete=1;
    ble_gap_adv_params p{};p.conn_mode=BLE_GAP_CONN_MODE_UND;p.disc_mode=BLE_GAP_DISC_MODE_GEN;
    if(ble_hs_id_infer_auto(0,&addr)||ble_gap_adv_set_fields(&f)||
       ble_gap_adv_start(addr,nullptr,BLE_HS_FOREVER,&p,gap,nullptr))printf("BLE unavailable\n");
    else advertising=true;
}
void maintain(ble_npl_event*){
    queued=false;
    const auto t=esp_rtc_get_time_us();
    bool any=false;
    const auto remove=forget.exchange(0);
    const bool list=listing.exchange(false);
    for(unsigned i=0;i<3;i++){
        auto &d=registry.devices[i];
        if(!d.occupied)continue;
        if(!d.valid(t) || (remove & (1u<<i))){
            d={};checksum=digest();cleanup=true;
            if(session==int(i)){paired=false;session=-1;allowPin=false;ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);}
            printf("BLE removed %u\n",i+1);
        }else{
            any=true;
            if(list)printf("BLE slot %u, %u hours left%s\n",i+1,
                unsigned((trust::lifetime-(t-d.paired))/trust::second/3600),session==int(i)?" connected":"");
        }
    }
    if(list && !any)puts("BLE no trusted devices");
    if(!pairingOpen(t) || busy())opened=false;
    const auto request=pairAction.exchange(PairAction::Idle);
    if(request==PairAction::Cancel){
        paired=false;
        opened=false;
        if(allowPin && session<0){
            allowPin=false;pin=0;securityPending=false;
            if(peer!=none)ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        }
    }
    if(request==PairAction::Start && !busy() && peer==none){
        paired=false;
        if(registry.freeSlot()<0)puts("BLE full, use ble-list and ble-forget N");
        else{openedAt=t;opened=true;logLink("pairing",0);}
    }
    waiting=opened;
    if(peer!=none){
        // The user needs time to enter a passkey only after the stack requests one.
        const bool expired=session<0 && !trust::within(t,connectedAt,pin.load()?trust::handshake:trust::setup);
        if(busy() || expired || (session>=0 && !trusted(t))){
            if(expired)logLink("timeout",pin.load()?1:0);
            paired=false;session=-1;pin=0;allowPin=false;
            ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
            return;
        }
        if(securityPending && session<0 && !pin.load()){
            // A successful restore must pass every normal bond and trust check.
            const int slot=authenticate(peer,t);
            if(slot>=0){
                session=slot;allowPin=false;securityPending=false;
                authenticatedAt=now();tunePending=true;
                logLink("restored",0);
            }else if(!securityRequested && !trust::within(t,connectedAt,trust::second)){
                ble_gap_conn_desc d{};
                if(!ble_gap_conn_find(peer,&d) && !d.sec_state.encrypted)startSecurity();
            }
        }
        // Ask once after authentication. The central may keep its own interval.
        if(session>=0 && tunePending && now()-authenticatedAt>=5000){
            tunePending=false;
            ble_gap_conn_desc desc{};
            if(!ble_gap_conn_find(peer,&desc) && desc.conn_itvl<48){
                ble_gap_upd_params params{};
                params.itvl_min=48;params.itvl_max=72; // 60–90 ms in 1.25 ms units
                params.supervision_timeout=400; // 4 seconds
                int rc=ble_gap_update_params(peer,&params);
                logLink("requested",rc);
            }
        }
        return;
    }
    if(cleanup && !busy()){
        ble_addr_t bonds[CONFIG_BT_NIMBLE_MAX_BONDS];
        int n=0;
        if(ble_store_util_bonded_peers(bonds,&n,CONFIG_BT_NIMBLE_MAX_BONDS))return;
        cleanup=false;
        for(int i=0;i<n;i++){
            uint8_t id[7];identity(bonds[i],id);
            if(registry.find(id,t)<0 && ble_gap_unpair(&bonds[i]))cleanup=true;
        }
    }
    if(busy() || (!any && !opened)){
        if(advertising && !ble_gap_adv_stop())advertising=false;
    }else if(!ble_gap_adv_active())advertise();
}
}
void remote_init(uint8_t supported,RadioEvent logEvent){
    trace=logEvent;
    features=supported;
    // Only a software reset preserves a known RTC time base on this board.
    if(esp_reset_reason()!=ESP_RST_SW || checksum!=digest()){
        registry={};checksum=digest();
    }
    static ble_gatt_chr_def chars[7]{};
    static ble_gatt_svc_def svc{};
    int i=0;
    for(auto id:{&statusId,&controlId,&roomId,&tagsId,&infoId,&healthId}){
        auto &c=chars[i++];
        c.uuid=&id->u;c.access_cb=access;c.arg=const_cast<ble_uuid128_t*>(id);
        c.flags=id==&controlId?(BLE_GATT_CHR_F_WRITE|BLE_GATT_CHR_F_WRITE_AUTHEN|BLE_GATT_CHR_F_WRITE_ENC):
            (BLE_GATT_CHR_F_READ|BLE_GATT_CHR_F_READ_AUTHEN|BLE_GATT_CHR_F_READ_ENC);
        if(id==&tagsId)c.flags|=BLE_GATT_CHR_F_WRITE|BLE_GATT_CHR_F_WRITE_AUTHEN|BLE_GATT_CHR_F_WRITE_ENC;
        c.min_key_size=16;
    }
    svc.type=BLE_GATT_SVC_TYPE_PRIMARY;svc.uuid=&service.u;svc.characteristics=chars;
    std::vector<ble_gatt_svc_def> services{svc};
    if(chip::DeviceLayer::Internal::BLEMgrImpl().ConfigureExtraServices(services,false)!=CHIP_NO_ERROR)abort();
}
void remote_info(){
    uint8_t bytes[20];info(bytes);
    char text[41];
    for(int i=0;i<20;i++)snprintf(text+2*i,3,"%02x",unsigned(bytes[i]));
    printf("info %s\n",text);
    {std::lock_guard<std::mutex> l(guard);health(bytes);}
    for(int i=0;i<20;i++)snprintf(text+2*i,3,"%02x",unsigned(bytes[i]));
    printf("health %s\n",text);
}
void remote_restart(){
    bool idle=false;
    if(trial || pairing>=0 || remote_waiting() || !updating.compare_exchange_strong(idle,true)){
        puts("restart busy");return;
    }
    puts("restart accepted");fflush(stdout);
    vTaskDelay(pdMS_TO_TICKS(250));esp_restart();
}
void remote_clear_profile(unsigned id){
    usbTags.writing=bleTags.writing=false;
    if(!storeTags(id,nullptr,0))puts("label failed");
}
void remote_profile(const char *text){
    uint8_t in[20],out[20];int len=0,n=-1;
    while(*text && len<20){
        int a=nibble(text[0]),b=nibble(text[1]);if(a<0||b<0)break;
        in[len++]=a*16+b;text+=2;
    }
    if(!*text){
        std::lock_guard<std::mutex> l(guard);
        n=usbTags.exchange(state,in,len,out,loadTags,storeTags,features & caps::ventilation);
    }
    if(n<1){puts("tags error");return;}
    char line[41];
    for(int i=0;i<n;i++)snprintf(line+2*i,3,"%02x",unsigned(out[i]));
    printf("tags %s\n",line);
}
void remote_open(){pairAction=PairAction::Start;remote_tick();}
void remote_cancel(){pairAction=PairAction::Cancel;remote_tick();}
bool remote_paired(){return paired.load();}
bool remote_waiting(){return waiting || pairAction==PairAction::Start;}
void remote_list(){listing=true;}
void remote_forget(unsigned slot){if(slot>=1 && slot<=3)forget.fetch_or(1u<<(slot-1));}
uint32_t remote_pin(){return pin.load();}
void remote_tick(){
    {
        std::lock_guard<std::mutex> l(guard);
        availability.sample(esp_timer_get_time()/1000000,state.registered,attached && state.complete);
    }
    if(!ble_hs_synced() || queued.exchange(true))return;
    static bool initialized=false;
    if(!initialized){
        ble_npl_event_init(&event,maintain,nullptr);
        initialized=true;
    }
    ble_npl_eventq_put(nimble_port_get_dflt_eventq(),&event);
}
}
