#include "esp_rom_sys.h"
#include <initializer_list>
#include "board.hpp"
#include "remote.hpp"
#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "driver/uart.h"
#include "esp_eth.h"
#include "esp_eth_mac_spi.h"
#include "esp_eth_phy.h"
#include "esp_eth_netif_glue.h"
#include "esp_event.h"
#include "esp_mac.h"
#include "esp_netif.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
namespace veetr {
static void link_event(void*,esp_event_base_t base,int32_t id,void *arg){
    if(base==IP_EVENT && id==IP_EVENT_ETH_GOT_IP){
        auto *ev=static_cast<ip_event_got_ip_t*>(arg);
        printf("C28 LAN " IPSTR "\n",IP2STR(&ev->ip_info.ip));
        lanIPv4=ev->ip_info.ip.addr;
        lan=true;
    }else if((base==ETH_EVENT && id==ETHERNET_EVENT_DISCONNECTED)||
             (base==IP_EVENT && id==IP_EVENT_ETH_LOST_IP))lan=false;
}
void net_start(){
    auto e=gpio_install_isr_service(0);
    if(e!=ESP_OK&&e!=ESP_ERR_INVALID_STATE)ESP_ERROR_CHECK(e);
    spi_bus_config_t bus{};
    bus.mosi_io_num=7;bus.miso_io_num=14;bus.sclk_io_num=6;
    bus.quadwp_io_num=bus.quadhd_io_num=-1;
    bus.max_transfer_sz=4096;
    ESP_ERROR_CHECK(spi_bus_initialize(SPI2_HOST,&bus,SPI_DMA_CH_AUTO));
    spi_device_interface_config_t dev{};
    dev.clock_speed_hz=8000000;dev.spics_io_num=20;dev.queue_size=8;
    eth_w5500_config_t wc=ETH_W5500_DEFAULT_CONFIG(SPI2_HOST,&dev);
    wc.int_gpio_num=21;
    eth_mac_config_t mc=ETH_MAC_DEFAULT_CONFIG();
    eth_phy_config_t pc=ETH_PHY_DEFAULT_CONFIG();pc.reset_gpio_num=-1;pc.phy_addr=1;
    ESP_ERROR_CHECK(gpio_set_level(GPIO_NUM_22,0));
    ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_22,GPIO_MODE_OUTPUT));
    esp_rom_delay_us(2000);
    ESP_ERROR_CHECK(gpio_set_level(GPIO_NUM_22,1));
    vTaskDelay(pdMS_TO_TICKS(60));
    auto *mac=esp_eth_mac_new_w5500(&wc,&mc);
    auto *phy=esp_eth_phy_new_w5500(&pc);
    if(!mac||!phy)abort();
    esp_eth_config_t ec=ETH_DEFAULT_CONFIG(mac,phy);
    esp_eth_handle_t h=nullptr;
    ESP_ERROR_CHECK(esp_eth_driver_install(&ec,&h));
    uint8_t addr[6];ESP_ERROR_CHECK(esp_read_mac(addr,ESP_MAC_ETH));
    ESP_ERROR_CHECK(esp_eth_ioctl(h,ETH_CMD_S_MAC_ADDR,addr));
    esp_netif_config_t config=ESP_NETIF_DEFAULT_ETH();
    auto *net=esp_netif_new(&config);if(!net)abort();
    ESP_ERROR_CHECK(esp_netif_attach(net,esp_eth_new_netif_glue(h)));
    ESP_ERROR_CHECK(esp_event_handler_register(IP_EVENT,ESP_EVENT_ANY_ID,link_event,nullptr));
    ESP_ERROR_CHECK(esp_event_handler_register(ETH_EVENT,ETHERNET_EVENT_DISCONNECTED,link_event,nullptr));
    ESP_ERROR_CHECK(esp_eth_start(h));
}
static constexpr auto port=UART_NUM_1;
static void ventilation(void*){
    Parser parser;
    uint32_t handled=0,beat=0,query=0,written=0,rx=0;
    bool bit=false, readback=false;
    uint8_t pending=0;
    uint32_t tempQuery=0, heaterQuery=0, sent=0;
    int previous=Listen;
    for(;;){
        uint8_t bytes[64];
        int n=uart_read_bytes(port,bytes,sizeof(bytes),pdMS_TO_TICKS(40));
        uint32_t t=now();
        if(t-beat>=250 && healthyAt && int32_t(t-healthyAt)<3000){
            gpio_set_level(GPIO_NUM_23,bit=!bit);beat=t;
        }
        if(mode!=previous){
            pending=false;parser={};previous=mode;readback=false;
            std::lock_guard<std::mutex> l(guard);
            state.heater=-1;state.comfort=state.queuedComfort=0;
        }
        if(t-rx>500)parser={};
        if(n>0)rx=t;
        for(int i=0;i<n;i++)if(parser.push(bytes[i])){
            if(mode!=Listen && pending==parser.kind && t-sent<1500){
                const uint8_t ack[]={7,0xf3};uart_write_bytes(port,ack,2);
                pending=false;
                {
                    std::lock_guard<std::mutex> l(guard);
                    if(parser.kind==0xe2){
                        state.heater=parser.heater;
                        state.heaterAt=t;
                        continue; // Read-only, independent of fan control.
                    }
                    if(parser.kind==0xd2){
                        state.comfort=validComfort(parser.comfort)?parser.comfort:0;
                        state.outdoor=(parser.sensors&1)?parser.t1*0.5f-20.0f:NAN;
                        state.outdoorAt=t;
                        continue; // Temperature frames never trigger writes or refresh the fan link.
                    }
                    state.supply=parser.supply<=100?parser.supply:-1;
                    state.extract=parser.extract<=100?parser.extract:-1;
                    state.observed=parser.level;state.received=t;state.link=true;
                }
                auto s=snapshot();
                if(mode==Automatic && pairing<0 && (t-written>=60000 || (s.revision!=handled && t-written>=2000)) && !trial && !updating && attached && s.target()){
                    uint8_t msg[9];size_t len=command(msg,s.target());
                    uart_write_bytes(port,msg,len);written=t;handled=s.revision;
                }
                if(!s.target())handled=s.revision;
            }else if(mode==Listen && parser.kind==0xce)printf("RX CA180 %d\n",parser.level);
        }
        if(pending==0xe2 && t-sent>=1500){
            pending=0;
            std::lock_guard<std::mutex> l(guard);
            state.heater=-1;
        }
        if(mode==Listen || t-rx<250 || (pending && t-sent<1500))continue;
        if(readback){
            if(t-written<500)continue;
            readback=false;
            const uint8_t readTemp[]={7,240,0,0xd1,0,0x7e,7,15};
            uart_write_bytes(port,readTemp,sizeof(readTemp));tempQuery=sent=t;pending=0xd2;
            continue;
        }
        if(snapshot().queuedComfort && t-written>=1000){
            std::lock_guard<std::mutex> l(guard);
            uint8_t msg[9];
            const size_t len=remote::takeComfort(state,mode==Automatic,
                attached && pairing<0 && !trial && !updating,now(),msg);
            if(len){
                // One write only. Never report the target as the observed value.
                uart_write_bytes(port,msg,len);written=t;readback=true;
                continue;
            }
        }
        if(t-query>=10000 ||
           (mode==Automatic && t-query>=2000 && snapshot().revision!=handled)){
            uint8_t msg[9];size_t len=command(msg,0);
            uart_write_bytes(port,msg,len);query=sent=t;pending=0xce;
        }else if(t-tempQuery>=30000 && t-query>=2000 && t-query<8000 && t-written>=2000 && snapshot().link){
            const uint8_t readTemp[]={7,240,0,0xd1,0,0x7e,7,15};
            uart_write_bytes(port,readTemp,sizeof(readTemp));tempQuery=sent=t;pending=0xd2;
        }else if(t-heaterQuery>=10000 && t-query>=4000 && t-query<8000 && t-written>=2000 && snapshot().link){
            const uint8_t readHeater[]={7,240,0,0xe1,0,0x8e,7,15};
            uart_write_bytes(port,readHeater,sizeof(readHeater));heaterQuery=sent=t;pending=0xe2;
        }
    }
}
void vent_start(){
    uart_config_t u{};u.baud_rate=9600;u.data_bits=UART_DATA_8_BITS;u.parity=UART_PARITY_DISABLE;
    u.stop_bits=UART_STOP_BITS_1;u.source_clk=UART_SCLK_DEFAULT;
    ESP_ERROR_CHECK(uart_driver_install(port,512,0,0,nullptr,0));
    ESP_ERROR_CHECK(uart_param_config(port,&u));
    ESP_ERROR_CHECK(uart_set_pin(port,18,19,-1,-1));
    ESP_ERROR_CHECK(gpio_set_direction(GPIO_NUM_23,GPIO_MODE_OUTPUT));
    if(xTaskCreate(ventilation,"serv",4096,nullptr,6,nullptr)!=pdPASS)abort();
}
}
#include "history.inc"
