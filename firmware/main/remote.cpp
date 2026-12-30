#include "board.hpp"
#include "remote.hpp"
#include "esp_random.h"
#include <platform/CHIPDeviceLayer.h>
#include <platform/ESP32/BLEManagerImpl.h>
#include "host/ble_hs.h"
#include "host/ble_sm.h"

namespace veetr {
namespace {
#define AIR_UUID(n) BLE_UUID128_INIT(0x71,0x20,0xea,0x4b,0x24,0xf4,0xde,0x81,0xd0,0x48,0x26,0x9b,n,0x61,0xb4,0x3b)
const ble_uuid128_t service=AIR_UUID(0), statusId=AIR_UUID(1), controlId=AIR_UUID(2), roomId=AIR_UUID(3);
constexpr uint16_t none=BLE_HS_CONN_HANDLE_NONE;
std::atomic<uint16_t> peer{none};
std::atomic<uint32_t> connectedAt{}, pin{};
std::atomic<bool> secure{};
int cursor=-1;
bool ready(){return attached && pairing<0 && !trial && !updating;}
int access(uint16_t conn,uint16_t,ble_gatt_access_ctxt *ctx,void *arg){
    if(conn!=peer || !secure || now()-connectedAt>=1800000u)return BLE_ATT_ERR_INSUFFICIENT_AUTHEN;
    std::lock_guard<std::mutex> l(guard);
    const auto t=now();
    if(ctx->op==BLE_GATT_ACCESS_OP_WRITE_CHR && arg==&controlId){
        uint8_t cmd[2];
        if(OS_MBUF_PKTLEN(ctx->om)!=2 || os_mbuf_copydata(ctx->om,0,2,cmd) || cmd[0]!=1)
            return BLE_ATT_ERR_INVALID_ATTR_VALUE_LEN;
        state.tick(t);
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
    case BLE_GAP_EVENT_CONNECT:
        if(!ev->connect.status){
            connectedAt=now();secure=false;peer=ev->connect.conn_handle;
            if(ble_gap_security_initiate(peer))ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        }
        break;
    case BLE_GAP_EVENT_PASSKEY_ACTION:{
        if(ev->passkey.conn_handle!=peer || ev->passkey.params.action!=BLE_SM_IOACT_DISP || pin || secure)
            return BLE_HS_ENOTSUP;
        ble_sm_io io{};io.action=BLE_SM_IOACT_DISP;
        io.passkey=100000+esp_random()%900000;
        pin=io.passkey;
        return ble_sm_inject_io(peer,&io);
    }
    case BLE_GAP_EVENT_ENC_CHANGE:{
        if(ev->enc_change.conn_handle!=peer)break;
        ble_gap_conn_desc desc{};
        secure=!ev->enc_change.status && pin && !ble_gap_conn_find(peer,&desc) &&
            desc.sec_state.authenticated && desc.sec_state.encrypted && desc.sec_state.key_size==16;
        pin=0;
        if(!secure)ble_gap_terminate(peer,BLE_ERR_REM_USER_CONN_TERM);
        break;
    }
    case BLE_GAP_EVENT_DISCONNECT:
        if(peer==ev->disconnect.conn.conn_handle){secure=false;pin=0;peer=none;}
        break;
    }
    return 0;
}
}
void remote_init(){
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
void remote_open(){
    if(!ble_hs_synced() || peer!=none || pairing>=0 || updating || trial || ble_gap_adv_active())return;
    ble_hs_cfg.sm_io_cap=BLE_HS_IO_DISPLAY_ONLY;
    ble_hs_cfg.sm_bonding=0;ble_hs_cfg.sm_mitm=1;ble_hs_cfg.sm_sc=1;ble_hs_cfg.sm_sc_only=1;
    uint8_t addr;
    ble_hs_adv_fields f{};
    f.flags=BLE_HS_ADV_F_DISC_GEN|BLE_HS_ADV_F_BREDR_UNSUP;
    f.uuids128=const_cast<ble_uuid128_t*>(&service);f.num_uuids128=1;f.uuids128_is_complete=1;
    f.name=(const uint8_t*)"VeetrAir";f.name_len=8;f.name_is_complete=1;
    ble_gap_adv_params p{};p.conn_mode=BLE_GAP_CONN_MODE_UND;p.disc_mode=BLE_GAP_DISC_MODE_GEN;
    if(ble_hs_id_infer_auto(0,&addr)||ble_gap_adv_set_fields(&f)||
       ble_gap_adv_start(addr,nullptr,120000,&p,gap,nullptr))printf("BLE unavailable\n");
}
uint32_t remote_pin(){return pin.load();}
void remote_tick(){
    auto h=peer.load();
    if(h!=none && (now()-connectedAt>=(secure?1800000u:60000u) || trial || updating || pairing>=0)){
        secure=false;pin=0;
        ble_gap_terminate(h,BLE_ERR_REM_USER_CONN_TERM);
    }
}
}
