#include "esp_matter_controller_subscribe_command.h"
#include "board.hpp"
#include "release.hpp"
#include "remote.hpp"
#include "api.hpp"
#include "driver/gpio.h"
#include "driver/usb_serial_jtag.h"
#include "esp_matter.h"
#include "esp_matter_controller_client.h"
#include "esp_matter_controller_pairing_command.h"
#include "esp_matter_controller_read_command.h"
#include "esp_openthread.h"
#include "esp_openthread_lock.h"
#include "esp_ota_ops.h"
#include "nvs_flash.h"
#include "openthread/dataset_ftd.h"
#include "openthread/thread.h"
#include "openthread/thread_ftd.h"
#include "openthread/srp_server.h"
#include "openthread/ip6.h"
#include "platform/ESP32/OpenthreadLauncher.h"
#include "esp_random.h"
#include <crypto/CHIPCryptoPAL.h>
#include "esp_system.h"
#include "esp_log.h"
#include <cstring>
#include <initializer_list>
#include <mutex>
namespace veetr {
using namespace esp_matter::controller;
std::mutex guard;
Control state;
Summary snapshot(){std::lock_guard<std::mutex> l(guard);return state;}
std::atomic<int> mode{Listen}, pairing{-1};
std::atomic<bool> attached{},lan{},updating{},trial{};
std::atomic<uint32_t> healthyAt{},lanIPv4{};
static nvs_handle_t nv;
// C29 has exactly one local Matter fabric. Never log or export its IPK.
static uint8_t ipk[16];
extern "C" const unsigned char *veetr_fabric_ipk(){return ipk;}
static void load_ipk(){
    size_t n=sizeof(ipk);
    esp_err_t err=nvs_get_blob(nv,"ipk",ipk,&n);
    if(err==ESP_ERR_NVS_NOT_FOUND && !state.head){
        if(chip::Crypto::DRBG_get_bytes(ipk,sizeof(ipk))!=CHIP_NO_ERROR)abort();
        if(nvs_set_blob(nv,"ipk",ipk,sizeof(ipk))!=ESP_OK||nvs_commit(nv)!=ESP_OK)abort();
    }else if(err!=ESP_OK||n!=sizeof(ipk))abort();
}
static otOperationalDatasetTlvs dataset{};
static void store(const char *key,uint8_t v){
    ESP_ERROR_CHECK(nvs_set_u8(nv,key,v));ESP_ERROR_CHECK(nvs_commit(nv));
}
void save_mode(Mode value){store("mode",value);std::lock_guard<std::mutex> l(guard);mode=value;state.queuedComfort=0;state.boost(0,now());}
// Only attribute link strength to a directly attached child with the
// authenticated peer's registered IPv6 address. A router's RSSI is not its sensor's.
static int8_t directSignal(uint64_t id){
    chip::Inet::IPAddress ip;
    uint16_t port=0;
    auto *ctl=matter_controller_client::get_instance().get_commissioner();
    if(!ctl || ctl->GetPeerAddressAndPort(id,ip,port)!=CHIP_NO_ERROR || !ip.IsIPv6())return 127;
    char text[48];
    otIp6Address peer{};
    if(!ip.ToString(text,sizeof text) || otIp6AddressFromString(text,&peer)!=OT_ERROR_NONE)return 127;
    if(!esp_openthread_lock_acquire(0))return 127;
    auto *ot=esp_openthread_get_instance();
    int8_t signal=127;
    for(uint16_t i=0;i<otThreadGetMaxAllowedChildren(ot);++i){
        otChildInfo child{};
        if(otThreadGetChildInfoByIndex(ot,i,&child)!=OT_ERROR_NONE)continue;
        otChildIp6AddressIterator it=OT_CHILD_IP6_ADDRESS_ITERATOR_INIT;
        otIp6Address address{};
        while(otThreadGetChildNextIp6Address(ot,i,&it,&address)==OT_ERROR_NONE){
            if(otIp6IsAddressEqual(&peer,&address)){signal=child.mAverageRssi;break;}
        }
        if(signal!=127)break;
    }
    esp_openthread_lock_release();
    return signal;
}
static void report(uint64_t id,const chip::app::ConcreteDataAttributePath &p,chip::TLV::TLVReader *d){
    if(id<first||id>=first+maxId||p.mEndpointId!=1||p.mAttributeId!=0||!d)return;
    float f;
    if(p.mClusterId==0x402){int16_t t;if(d->Get(t)!=CHIP_NO_ERROR)return;f=t;}
    else if(p.mClusterId==0x405){uint16_t h;if(d->Get(h)!=CHIP_NO_ERROR)return;f=h;}
    else if(d->Get(f)!=CHIP_NO_ERROR)return;
    const int8_t signal=p.mClusterId==0x40d?directSignal(id):127;
    std::lock_guard<std::mutex> l(guard);
    if(p.mClusterId==0x40d)if(auto *dev=state.find(int(id-first)))dev->data.rssi=signal;
    state.sample(id-first,p.mClusterId,f,now());
}
static void poll(intptr_t i){
    if(pairing>=0||!attached||updating)return;
    {std::lock_guard<std::mutex> l(guard);if(!state.find(i))return;}
    chip::Platform::ScopedMemoryBufferWithSize<chip::app::AttributePathParams> paths;
    chip::Platform::ScopedMemoryBufferWithSize<chip::app::EventPathParams> events;
    constexpr uint32_t clusters[]={0x40d,0x402,0x405,0x42a};
    paths.Alloc(4);
    if(!paths.Get())return;
    for(int k=0;k<4;k++)paths[k]=chip::app::AttributePathParams(1,clusters[k],0);
    auto *cmd=chip::Platform::New<read_command>(first+i,std::move(paths),std::move(events),report,nullptr,nullptr);
    if(cmd)cmd->send_command(); // SDK owns the command after dispatch, including on failure.
}
#include "buttons.inc"
static void persist(){
    uint16_t ids[1+pollBudget+buttonBudget]={1};
    size_t n=1;
    for(auto *d=state.head.get();d;d=d->next.get())ids[n++]=d->id;
    ESP_ERROR_CHECK(nvs_set_blob(nv,"devices",ids,n*sizeof(*ids)));
    ESP_ERROR_CHECK(nvs_commit(nv));
}
static void restore(uint8_t mask){
    uint16_t ids[1+pollBudget+buttonBudget];
    size_t n=sizeof(ids);
    auto err=nvs_get_blob(nv,"devices",ids,&n);
    if(err==ESP_ERR_NVS_NOT_FOUND){
        for(int i=0;i<7;i++)if((mask>>i)&1)if(!state.add(i))abort();
        return;
    }
    if(err!=ESP_OK||n<2||n%2||ids[0]!=1)abort();
    for(size_t i=1;i<n/2;i++)if(!state.add(ids[i]))abort();
}
// Hex-encoded UTF-8 keeps the ASCII console framing intact. Device IDs
// include the button bit, so a sensor and button can share a slot number.
static char pendingLabel[145];
static bool writeLabel(int id,const char *label){
    char key[12];
    snprintf(key,sizeof(key),"name%04x",unsigned(id));
    auto err=*label?nvs_set_str(nv,key,label):nvs_erase_key(nv,key);
    if(!*label && err==ESP_ERR_NVS_NOT_FOUND)return true;
    return err==ESP_OK && nvs_commit(nv)==ESP_OK;
}
static void printLabels(){
    uint16_t ids[pollBudget+buttonBudget];
    size_t count=0;
    {
        std::lock_guard<std::mutex> l(guard);
        for(auto *d=state.head.get();d;d=d->next.get())ids[count++]=d->id;
    }
    printf("labels begin\n");
    bool ok=true;
    for(size_t j=0;j<count;j++){
        int id=ids[j];
        char key[12],value[sizeof(pendingLabel)];
        snprintf(key,sizeof(key),"name%04x",unsigned(id));
        size_t len=sizeof(value);
        auto err=nvs_get_str(nv,key,value,&len);
        if(err==ESP_ERR_NVS_NOT_FOUND)continue;
        if(err!=ESP_OK){ok=false;continue;}
        printf("label %s %d %s\n",id>=buttonBase?"button":"room",id%buttonBase+1,value);
    }
    printf("labels %s\n",ok?"end":"failed");
}
static void success(chip::ScopedNodeId){
    int i=pairing.load();
    if(i<0)return;
    std::lock_guard<std::mutex> l(guard);
    if(!state.add(i))abort();
    persist();
    remote_clear_profile(i);
    bool saved=writeLabel(i,pendingLabel);
    pairing=-1;
    if(!saved)printf("label failed\n");
    printf("paired %s %d\n",i>=buttonBase?"button":"room",i%buttonBase+1);
}
static void failure(chip::ScopedNodeId,CHIP_ERROR err,chip::Controller::CommissioningStage stage,
                    std::optional<chip::Credentials::AttestationVerificationResult> att){
    pairing=-1;
    printf("pair failed %ld stage %d attestation %d\n",long(err.AsInteger()),int(stage),att?int(*att):-1);
}
static void pase(CHIP_ERROR err){if(err!=CHIP_NO_ERROR){pairing=-1;printf("PASE failed\n");}}
static uint32_t opened;
static bool window=false,externalKey=false,nextPage=false;
static void remove_room(intptr_t slot){
    if(matter_controller_client::get_instance().unpair(first+slot,[](chip::NodeId id, CHIP_ERROR status){
        if(status==CHIP_NO_ERROR && id>=first && id<first+2*buttonBase){
            int i=id-first;
            std::lock_guard<std::mutex> l(guard);
            state.remove(i);persist();remote_clear_profile(i);
            if(!writeLabel(i,""))printf("label failed\n");
            state.tick(now());printf("removed %d\n",i+1);
        }else printf("removal failed\n");
        pairing=-1;
    })!=ESP_OK)pairing=-1;
}
static char code[96];
static void commission(intptr_t slot){
    if(pairing_code_thread(first+slot,code,dataset.mTlvs,dataset.mLength)!=ESP_OK)pairing=-1;
    memset(code,0,sizeof(code));
}
static void console(char *line){
    if(!strncmp(line,"fw ",3)){release::command(line+3);return;}
    if(updating && strcmp(line,"status"))return;
    int room;char payload[96],extra;
    if(!strncmp(line,"clock ",6)||!strncmp(line,"history",7)){history::command(line);return;}
    if(!strncmp(line,"comfort ",8)){
        unsigned raw=0;
        std::lock_guard<std::mutex> l(guard);
        if(strlen(line)==10 && strspn(line+8,"0123456789")==2 && sscanf(line+8,"%2u",&raw)==1)
            remote::queueComfort(state,mode==Automatic,attached && pairing<0 && !trial && !updating,now(),raw);
        return;
    }
    if(!strcmp(line,"ble-list")){remote_list();return;}
    if(!strncmp(line,"ble-forget ",11) && line[11]>='1' && line[11]<='3' && !line[12]){
        remote_forget(line[11]-'0');return;
    }
    if(!strncmp(line,"api ",4)){api::command(line,window,opened);return;}
    if(!strcmp(line,"panel on")||!strcmp(line,"panel off")){store("panel",line[7]=='n');printf("restart to apply\n");}
    else if(!strcmp(line,"ble-pair")){window=false;remote_open();}
    else if(!strcmp(line,"ble-cancel"))remote_cancel();
    else if(!strcmp(line,"ble-pin")){
        auto value=remote_pin();
        if(value)printf("BLE %lu\n",(unsigned long)value);
        else if(remote_paired())puts("BLE paired");
        else if(remote_waiting())puts("BLE waiting");
    }
    else if(!strcmp(line,"panel next"))nextPage=true;
    else if(!strcmp(line,"key on")||!strcmp(line,"key off")){store("key",line[5]=='n');printf("restart to apply\n");}
    else if(!strcmp(line,"listen"))save_mode(Listen);
    else if(!strcmp(line,"probe"))save_mode(Probe);
    else if(!strcmp(line,"auto CA180") && mode==Probe && snapshot().link && snapshot().peak)save_mode(Automatic);
    else if(!strncmp(line,"tags ",5))remote_profile(line+5);
    else if(!strcmp(line,"labels"))printLabels();
    else if(!strcmp(line,"restart confirm"))remote_restart();
    else if(!strcmp(line,"status")){
        remote_info();
        printf("tags v1\ncaps 1 %u\n",unsigned(caps::controller));
        auto s=snapshot();
        // A complete telemetry batch ends with the original status line.
        char outside[16]="null";
        if(s.link && std::isfinite(s.outdoor))snprintf(outside,sizeof(outside),"%.1f",s.outdoor);
        printf("air %d %d %s\n",s.link?s.supply:-1,s.link?s.extract:-1,outside);
        const auto t=now();
        if(s.hasComfort(t))printf("comfort %u %d\n",unsigned(s.comfort),
            int(remote::canSetComfort(s,mode==Automatic,attached && pairing<0 && !trial && !updating,t)));
        if(s.link && s.heater>=0)printf("heater %d\n",s.heater);
        int slot=-1;
        for(unsigned j=0;j<s.registered;j++){
            air::Room v; Reading r;
            {
                std::lock_guard<std::mutex> l(guard);
                slot=state.after(slot);if(slot<0)break;
                auto *dev=state.find(slot);v=dev->room;r=dev->data;
            }
            char a[16]="null",b[16]="null",c[16]="null",d[16]="null";
            if(v.valid)snprintf(a,sizeof(a),"%u",v.ppm);
            if(std::isfinite(r.temp))snprintf(b,sizeof(b),"%.2f",r.temp);
            if(std::isfinite(r.rh))snprintf(c,sizeof(c),"%.2f",r.rh);
            if(std::isfinite(r.pm))snprintf(d,sizeof(d),"%.1f",r.pm);
            printf("reading %d %s %s %s %s\n",slot+1,a,b,c,d);
            if(v.ppm)printf("link %d %u %d\n",slot+1,unsigned(now()-v.sampled_ms),v.valid?r.rssi:127);
        }
        printf("thread %d lan %d rooms %u mode %d peak %d requested %d actual %d RAM %lu\n",
            int(attached),int(lan),s.registered,mode.load(),s.peak,s.requested,s.link?s.observed:0,
            (unsigned long)esp_get_free_heap_size());
        std::lock_guard<std::mutex> l(guard);
        for(auto *d=state.head.get();d;d=d->next.get())if(d->button())
            printf("button %d live %d\n",d->id-buttonBase+1,int(d->live));
    } else {
        const bool remove=!strncmp(line,"unpair ",7)||!strncmp(line,"unpair-button ",14);
        const bool button=!strncmp(line,"pair-button ",12)||!strncmp(line,"unpair-button ",14);
        if(!remove&&!button&&strncmp(line,"pair ",5))return;
        if(!window||now()-opened>=120000||trial||updating||pairing>=0||!attached)return;
        auto args=strchr(line,' ')+1;
        pendingLabel[0]=0;
        if(remove){
            if(sscanf(args,"%4d %c",&room,&extra)!=1)return;
        }else{
            int fields=sscanf(args,"%4d %95s %144s %c",&room,payload,pendingLabel,&extra);
            size_t len=strlen(pendingLabel);
            if(fields<2||fields>3||len%2||strspn(pendingLabel,"0123456789abcdef")!=len)return;
        }
        if(room<1||room>maxId)return;
        int id=room-1+(button?buttonBase:0);
        {std::lock_guard<std::mutex> l(guard);
         if(remove?!state.find(id):!state.available(id)){printf("slot unavailable\n");return;}}
        if(!remove){
            if(strncmp(payload,"MT:",3) && (strlen(payload)!=11||strspn(payload,"0123456789")!=11))return;
            strcpy(code,payload);
        }
        window=false;pairing=id;
        if(chip::DeviceLayer::PlatformMgr().ScheduleWork(remove?remove_room:commission,id)!=CHIP_NO_ERROR)pairing=-1;
    }
}
static void mesh(){
    ESP_ERROR_CHECK(esp_openthread_lock_acquire(pdMS_TO_TICKS(5000))?ESP_OK:ESP_FAIL);
    auto *ot=esp_openthread_get_instance();
    if(!ot)abort();
    if(!otDatasetIsCommissioned(ot)){
        otOperationalDataset ds{};
        ESP_ERROR_CHECK(otDatasetCreateNewNetwork(ot,&ds));
        strcpy(ds.mNetworkName.m8,"Veetr-C28");ds.mChannel=20;
        ESP_ERROR_CHECK(otDatasetSetActive(ot,&ds));
    }
    ESP_ERROR_CHECK(otDatasetGetActiveTlvs(ot,&dataset));
    otSrpServerSetEnabled(ot,true);
    if(!otIp6IsEnabled(ot))ESP_ERROR_CHECK(otIp6SetEnabled(ot,true));
    if(otThreadGetDeviceRole(ot)==OT_DEVICE_ROLE_DISABLED)ESP_ERROR_CHECK(otThreadSetEnabled(ot,true));
    esp_openthread_lock_release();
}
static void heartbeat(intptr_t){healthyAt=now();}
static void manager(void*){
    const bool usbTrial=release::usbTrial();
    uint32_t last=now()-1000,readAt=0,refreshAt=0;
    uint32_t pressedAt=0;bool pressed=false,armed=false,bleOpened=false;
    int slot=-1,page=-1;uint32_t pageAt=0;bool redraw=true;char buf[272];size_t used=0;bool drop=false;
    uint32_t keyAt=0;bool keyDown=false,keyReady=false;
    for(;;){
        uint8_t c;
        if(usb_serial_jtag_read_bytes(&c,1,pdMS_TO_TICKS(50))>0){
            if(c=='\r'||c=='\n'){
                buf[used]=0;if(used&&!drop)console(buf);memset(buf,0,sizeof(buf));drop=false;used=0;
            }else if(used+1<sizeof(buf)&&c>=32&&c<=126)buf[used++]=c;
            else drop=true;
        }
        uint32_t t=now();
        if(externalKey){
            if(gpio_get_level(GPIO_NUM_17)){
                if(keyDown && t-keyAt>=50)nextPage=true;
                keyReady=true;keyDown=false;
            }else if(keyReady&&!keyDown){keyDown=true;keyAt=t;}
        }
        if(gpio_get_level(GPIO_NUM_9)){
            if(pressed && armed && !bleOpened){
                if(t-pressedAt>=500){
                    window=true;opened=t;printf("pair/unpair 120s\n");
                }else if(t-pressedAt>=50)nextPage=true;
            }
            pressed=false;armed=true;bleOpened=false;
        }else if(armed && !pressed){pressed=true;pressedAt=t;}
        else if(pressed && !bleOpened && t-pressedAt>=3000){
            bleOpened=true;window=false;remote_open();
        }
        if(nextPage){
            std::lock_guard<std::mutex> l(guard);
            page=state.after(page);pageAt=t;redraw=true;nextPage=false;
        }
        if(window && t-opened>=120000)window=false;
        if(t-last<1000)continue;
        last=t;
        release::tick();
        remote_tick();
        if(esp_openthread_lock_acquire(pdMS_TO_TICKS(100))){
            auto *ot=esp_openthread_get_instance();
            attached=otThreadGetDeviceRole(ot)>=OT_DEVICE_ROLE_CHILD && otSrpServerGetState(ot)==OT_SRP_SERVER_STATE_RUNNING;
            esp_openthread_lock_release();
        }else attached=false;
        chip::DeviceLayer::PlatformMgr().ScheduleWork(heartbeat,0);
        {std::lock_guard<std::mutex> l(guard);state.tick(now());}
        auto s=snapshot();
        if(attached && pairing<0 && !updating){
            if(s.buttons)chip::DeviceLayer::PlatformMgr().ScheduleWork(subscribe_next,0);
            if(s.registered && (t-readAt>=7000 || t-readAt>=90000/s.registered)){
                {std::lock_guard<std::mutex> l(guard);
                 slot=state.after(slot);if(slot<0)slot=state.after(-1);}
                if(slot>=0)chip::DeviceLayer::PlatformMgr().ScheduleWork(poll,slot);
                readAt=t;
            }
        }
        bool complete=s.complete;
        if(trial && t>60000 && attached && (lan || usbTrial) && healthyAt && t-healthyAt<5000 &&
           complete && (mode==Listen||s.link)){
            ESP_ERROR_CHECK(esp_ota_mark_app_valid_cancel_rollback());trial=false;
        }
        if(trial && t>240000)esp_ota_mark_app_invalid_rollback_and_reboot();
        if(page>=0 && t-pageAt>=60000){page=-1;redraw=true;}
        if(remote_pin()){redraw=true;continue;}
        if(redraw||t-refreshAt>=60000){
            screen::View view;
            view.ppm=s.peak;
            view.mode=mode.load();
            view.boost=s.boostMs!=0;
            view.peakRoom=s.peakRoom;
            view.temp=screen::rounded(s.outdoor,10);
            if(s.link)view.level=s.observed-1;
            if(page>=0){
                std::lock_guard<std::mutex> l(guard);
                auto *d=state.find(page);
                if(!d)page=-1;
                else {
                    view.page=page+1;
                    view.ppm=d->room.valid?d->room.ppm:0;
                    view.temp=screen::rounded(d->data.temp,10);
                    view.humidity=screen::rounded(d->data.rh);
                    view.dust=screen::rounded(d->data.pm);
                }
            }
            panel_refresh(view);refreshAt=t;redraw=false;
        }
    }
}
void configure(){
    ESP_ERROR_CHECK(nvs_open("veetr",NVS_READWRITE,&nv));
    uint8_t m=0,mask=0;
    nvs_get_u8(nv,"mode",&m);nvs_get_u8(nv,"rooms",&mask);
    mode=m<=Automatic?int(m):int(Listen);restore(mask);
    esp_ota_img_states_t v;
    trial=esp_ota_get_state_partition(esp_ota_get_running_partition(),&v)==ESP_OK && v==ESP_OTA_IMG_PENDING_VERIFY;
    usb_serial_jtag_driver_config_t usb=USB_SERIAL_JTAG_DRIVER_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(usb_serial_jtag_driver_install(&usb));
    esp_openthread_platform_config_t cfg{};
    cfg.radio_config.radio_mode=RADIO_MODE_NATIVE;
    cfg.host_config.host_connection_mode=HOST_CONNECTION_MODE_NONE;
    cfg.port_config.storage_partition_name="nvs";
    cfg.port_config.netif_queue_size=10;cfg.port_config.task_queue_size=10;
    ESP_ERROR_CHECK(set_openthread_platform_config(&cfg));
    for(auto pin : {GPIO_NUM_2,GPIO_NUM_20,GPIO_NUM_15}){
        ESP_ERROR_CHECK(gpio_set_level(pin,1));
        ESP_ERROR_CHECK(gpio_set_direction(pin,GPIO_MODE_OUTPUT));
    }
    remote_init();
    ESP_ERROR_CHECK(esp_matter::start([](const ChipDeviceEvent *,intptr_t){}));
    mesh();
    esp_matter::lock::chip_stack_lock(portMAX_DELAY);
    load_ipk();
    auto &client=matter_controller_client::get_instance();
    ESP_ERROR_CHECK(client.init(112233,1,5580));
    ESP_ERROR_CHECK(client.setup_commissioner());
    pairing_command::get_instance().set_callbacks({pase,success,failure});
    esp_matter::lock::chip_stack_unlock();
    net_start();vent_start();ota_start();
    uint8_t screen=0; if(nvs_get_u8(nv,"panel",&screen)==ESP_OK&&screen)panel_start();
    uint8_t key=0;
    if(screen && nvs_get_u8(nv,"key",&key)==ESP_OK && key){
        ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_17,GPIO_MODE_INPUT));
        ESP_ERROR_CHECK(gpio_set_pull_mode(GPIO_NUM_17,GPIO_PULLUP_ONLY));
        externalKey=true;
    }
    ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_9,GPIO_MODE_INPUT));
    history::start();
    if(xTaskCreate(manager,"manager",8192,nullptr,4,nullptr)!=pdPASS)abort();
}
}
extern "C" void app_main(){
    ESP_ERROR_CHECK(nvs_flash_init());
    veetr::configure();
}
