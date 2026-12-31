// RC2 peripherals on SPI2 and I2C0. Only USB can set time or read stored data.
#include "driver/i2c_master.h"
#include "history.hpp"
namespace veetr::history {
static i2c_master_dev_handle_t rtc;
static std::mutex lock;
static bool available;
static bool registers(uint8_t reg,uint8_t* out,size_t len){
    return rtc && i2c_master_transmit_receive(rtc,&reg,1,out,len,50)==ESP_OK;
}
static uint32_t clockUTC(){
    uint8_t r[7],status;
    return registers(0,r,7)&&registers(15,&status,1)?decode(r,status):0;
}
static bool setUTC(uint32_t t){
    uint8_t buf[8]{},flags[]={14,4,0}; // EOSC=0, alarms and 32 kHz off, clear OSF
    return rtc&&encode(t,buf)&&i2c_master_transmit(rtc,buf,8,50)==ESP_OK&&
        i2c_master_transmit(rtc,flags,3,50)==ESP_OK&&clockUTC()-t<=1;
}
struct Nor {
    spi_device_handle_t dev{};
    bool transfer(uint8_t op,uint32_t addr=0,const uint8_t* write=nullptr,void* read=nullptr,size_t len=0){
        constexpr size_t capacity=sizeof(Frame)+4;
        alignas(4) uint8_t tx[capacity]={op},rx[capacity];
        size_t n=1;
        if(op==3||op==2||op==0x20){
            tx[1]=addr>>16;tx[2]=addr>>8;tx[3]=addr;n=4;
        }
        if(write)memcpy(tx+n,write,len);
        spi_transaction_t t{};
        t.tx_buffer=tx;t.rx_buffer=rx;t.length=(n+len)*8;
        if(spi_device_transmit(dev,&t)!=ESP_OK)return false;
        if(read)memcpy(read,rx+n,len);
        return true;
    }
    bool ready(){
        uint32_t start=now();
        do {
            uint8_t status;
            if(!transfer(5,0,nullptr,&status,1))return false;
            if(!(status&1))return true;
            vTaskDelay(1);
        }while(now()-start<1000);
        return false;
    }
    bool init(){
        spi_device_interface_config_t cfg{};
        cfg.spics_io_num=15;cfg.clock_speed_hz=4000000;cfg.queue_size=1;
        uint8_t id[3];
        return spi_bus_add_device(SPI2_HOST,&cfg,&dev)==ESP_OK&&ready()&&
            transfer(0x9f,0,nullptr,id,3)&&id[0]==0xef&&id[1]==0x40&&id[2]==0x18;
    }
    bool read(uint32_t addr,Frame& f){return ready()&&transfer(3,addr,nullptr,&f,sizeof f);}
    bool erase(uint32_t addr){return transfer(6)&&transfer(0x20,addr)&&ready();}
    bool programPage(uint32_t addr,const uint8_t* bytes,uint32_t len){
        return transfer(6)&&transfer(2,addr,bytes,nullptr,len)&&ready();
    }
};
static Nor flash;
static void capture(Frame& f){
    std::lock_guard<std::mutex> hold(guard);
    const auto t=now();
    bool linked=state.link&&t-state.received<30000;
    f.level=linked&&state.observed>=1?state.observed-1:255;
    f.heater=linked&&t-state.heaterAt<20000?state.heater:-1;
    f.supply=linked?state.supply:-1;
    f.extract=linked?state.extract:-1;
    for(auto d=state.head.get();d&&!d->button()&&f.count<12;d=d->next.get()){
        auto& s=f.rooms[f.count++];
        s.room=d->id+1;
        s.ppm=d->room.valid&&t-d->room.sampled_ms<ttl?d->room.ppm:65535;
        auto& r=d->data;
        s.temperature=std::isfinite(r.temp)&&t-r.ts[0]<ttl?lroundf(r.temp*100):INT16_MIN;
        s.humidity=std::isfinite(r.rh)&&t-r.ts[1]<ttl?lroundf(r.rh*100):65535;
        s.pm=std::isfinite(r.pm)&&t-r.ts[2]<ttl?lroundf(r.pm):65535;
    }
}
static void logger(void*){
    uint32_t last[3]{};
    for(;;){
        {
            std::lock_guard<std::mutex> hold(lock);
            Frame f{};f.utc=clockUTC();
            if(f.utc&&!updating&&!trial&&f.utc/60!=last[0]){
                capture(f);
                if(f.count||f.level!=255){
                    for(int i=2;i>=0;i--){
                        const Ring& tier=tiers[i];
                        auto bucket=tier.bucket(f.utc);
                        if(bucket==last[i])continue;
                        last[i]=bucket;
                        if(!tier.append(flash,f))printf("history write failed %u\n",unsigned(tier.minutes));
                    }
                }
            }
        }
        vTaskDelay(pdMS_TO_TICKS(5000));
    }
}
void start(){
    i2c_master_bus_config_t bus{};
    bus.i2c_port=I2C_NUM_0;bus.sda_io_num=GPIO_NUM_4;bus.scl_io_num=GPIO_NUM_5;
    bus.clk_source=I2C_CLK_SRC_DEFAULT;bus.glitch_ignore_cnt=7;
    i2c_master_bus_handle_t handle;
    i2c_device_config_t cfg{};
    cfg.device_address=0x68;cfg.scl_speed_hz=100000;
    if(flash.init()&&i2c_new_master_bus(&bus,&handle)==ESP_OK&&
       i2c_master_probe(handle,0x68,50)==ESP_OK&&i2c_master_bus_add_device(handle,&cfg,&rtc)==ESP_OK)
        available=xTaskCreate(logger,"history",4096,nullptr,2,nullptr)==pdPASS;
    if(!available)printf("history unavailable\n");
}
void command(const char* line){
    std::lock_guard<std::mutex> hold(lock);
    if(!available){printf("history unavailable\n");return;}
    unsigned t,m;char extra;
    if(sscanf(line,"clock %u%c",&t,&extra)==1){
        printf("clock %s\n",setUTC(t)?"ok":"failed");return;
    }
    if(sscanf(line,"history %u %u%c",&m,&t,&extra)==2){
        for(const auto& tier:tiers)if(m==tier.minutes){
            Frame f;
            if(!tier.read(flash,t,f)){printf("history missing\n");return;}
            printf("history frame %u %u %u %d %d %d\n",unsigned(f.utc),f.count,f.level,f.heater,f.supply,f.extract);
            for(unsigned i=0;i<f.count;i++){
                auto& s=f.rooms[i];
                printf("history room %u %u %d %u %u\n",s.room,s.ppm,s.temperature,s.humidity,s.pm);
            }
            printf("history end\n");return;
        }
    }
    printf("history utc %u\n",unsigned(clockUTC()));
}
}
