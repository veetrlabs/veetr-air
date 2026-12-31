#include "board.hpp"
#include "remote.hpp"
#include "esp_random.h"
#include "trust.hpp"
#include "esp_attr.h"
#include "esp_rtc_time.h"
#include "esp_rom_crc.h"
#include "esp_system.h"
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

namespace veetr {
namespace {
#define AIR_UUID(n) BLE_UUID128_INIT(0x71,0x20,0xea,0x4b,0x24,0xf4,0xde,0x81,0xd0,0x48,0x26,0x9b,n,0x61,0xb4,0x3b)
const ble_uuid128_t service=AIR_UUID(0), statusId=AIR_UUID(1), controlId=AIR_UUID(2), roomId=AIR_UUID(3);
constexpr uint16_t none=BLE_HS_CONN_HANDLE_NONE;
// The GAP callbacks, GATT accessors and maintenance event run on the NimBLE host.
RTC_NOINIT_ATTR trust::Registry registry;
RTC_NOINIT_ATTR uint32_t checksum;
uint32_t digest(){
    return esp_rom_crc32_le(0x41545231,reinterpret_cast<const uint8_t*>(&registry),sizeof registry);
}
uint16_t peer=none;
uint64_t connectedAt=0,openedAt=0;
bool opened=false,advertising=false,allowPin=false,cleanup=true;
int session=-1;
std::atomic<uint32_t> pin{};
std::atomic<bool> requested{},listing{},queued{};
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
int cursor=-1;
bool ready(){return attached && pairing<0 && !trial && !updating;}
int access(uint16_t conn,uint16_t,ble_gatt_access_ctxt *ctx,void *arg){
    if(conn!=peer || busy() || !trusted(esp_rtc_get_time_us()))return BLE_ATT_ERR_INSUFFICIENT_AUTHEN;
    std::lock_guard<std::mutex> l(guard);
    const auto t=now();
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
        cursor=-1;
        f=remote::header(state,mode,attached,lan,ready(),t);
    }else{
        cursor=state.after(cursor);
        if(cursor<0)return BLE_ATT_ERR_UNLIKELY;
        f=remote::reading(*state.find(cursor));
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
            connectedAt=esp_rtc_get_time_us();session=-1;peer=ev->connect.conn_handle;
            allowPin=pairingOpen(connectedAt) && registry.freeSlot()>=0;
            if(busy() || ble_gap_security_initiate(peer))ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        }
        break;
    case BLE_GAP_EVENT_REPEAT_PAIRING:
        return BLE_GAP_REPEAT_PAIRING_IGNORE;
    case BLE_GAP_EVENT_PASSKEY_ACTION:{
        auto t=esp_rtc_get_time_us();
        if(ev->passkey.conn_handle!=peer || ev->passkey.params.action!=BLE_SM_IOACT_DISP ||
           !allowPin || !pairingOpen(t) || busy() || pin || session>=0 ||
           !trust::within(t,connectedAt,trust::handshake))return BLE_HS_ENOTSUP;
        ble_sm_io io{};io.action=BLE_SM_IOACT_DISP;
        io.passkey=100000+esp_random()%900000;
        pin=io.passkey;
        return ble_sm_inject_io(peer,&io);
    }
    case BLE_GAP_EVENT_ENC_CHANGE:
        if(ev->enc_change.conn_handle!=peer)break;
        session=ev->enc_change.status ? -1 : authenticate(peer,esp_rtc_get_time_us());
        pin=0;allowPin=false;
        if(session<0)ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        break;
    case BLE_GAP_EVENT_DISCONNECT:
        if(peer==ev->disconnect.conn.conn_handle){
            session=-1;pin=0;peer=none;allowPin=false;cleanup=true;
        }
        break;
    }
    return 0;
}
void advertise(){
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
            if(session==int(i)){session=-1;allowPin=false;ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);}
            printf("BLE removed %u\n",i+1);
        }else{
            any=true;
            if(list)printf("BLE slot %u, %u hours left%s\n",i+1,
                unsigned((trust::lifetime-(t-d.paired))/trust::second/3600),session==int(i)?" connected":"");
        }
    }
    if(list && !any)puts("BLE no trusted devices");
    if(!pairingOpen(t) || busy())opened=false;
    if(requested.exchange(false) && !busy() && peer==none){
        if(registry.freeSlot()<0)puts("BLE full, use ble-list and ble-forget N");
        else{openedAt=t;opened=true;}
    }
    if(peer!=none){
        if(busy() || (session>=0 ? !trusted(t) : !trust::within(t,connectedAt,trust::handshake))){
            session=-1;pin=0;allowPin=false;
            ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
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
void remote_init(){
    // Only a software reset preserves a known RTC time base on this board.
    if(esp_reset_reason()!=ESP_RST_SW || checksum!=digest()){
        registry={};checksum=digest();
    }
    static ble_gatt_chr_def chars[4]{};
    static ble_gatt_svc_def svc{};
    int i=0;
    for(auto id:{&statusId,&controlId,&roomId}){
        auto &c=chars[i++];
        c.uuid=&id->u;c.access_cb=access;c.arg=const_cast<ble_uuid128_t*>(id);
        c.flags=id==&controlId?(BLE_GATT_CHR_F_WRITE|BLE_GATT_CHR_F_WRITE_AUTHEN|BLE_GATT_CHR_F_WRITE_ENC):
            (BLE_GATT_CHR_F_READ|BLE_GATT_CHR_F_READ_AUTHEN|BLE_GATT_CHR_F_READ_ENC);
        c.min_key_size=16;
    }
    svc.type=BLE_GATT_SVC_TYPE_PRIMARY;svc.uuid=&service.u;svc.characteristics=chars;
    std::vector<ble_gatt_svc_def> services{svc};
    if(chip::DeviceLayer::Internal::BLEMgrImpl().ConfigureExtraServices(services,false)!=CHIP_NO_ERROR)abort();
}
void remote_open(){requested=true;}
void remote_list(){listing=true;}
void remote_forget(unsigned slot){if(slot>=1 && slot<=3)forget.fetch_or(1u<<(slot-1));}
uint32_t remote_pin(){return pin.load();}
void remote_tick(){
    if(!ble_hs_synced() || queued.exchange(true))return;
    static bool initialized=false;
    if(!initialized){
        ble_npl_event_init(&event,maintain,nullptr);
        initialized=true;
    }
    ble_npl_eventq_put(nimble_port_get_dflt_eventq(),&event);
}
}
