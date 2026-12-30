// Optional J2, monochrome Waveshare 2.9 V2 (SSD1680). Landscape, full refresh.
#include "board.hpp"
#include "driver/gpio.h"
#include "driver/spi_master.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include <initializer_list>
#include "freertos/queue.h"
namespace veetr {
static spi_device_handle_t dev;
static QueueHandle_t frames;
static constexpr auto dc=GPIO_NUM_3,rst=GPIO_NUM_0,busy=GPIO_NUM_1;
static bool send(bool data,const uint8_t* buf,size_t n){
    gpio_set_level(dc,data);
    spi_transaction_t t{};t.length=n*8;t.tx_buffer=buf;
    return spi_device_transmit(dev,&t)==ESP_OK;
}
static bool cmd(uint8_t op,std::initializer_list<uint8_t> data={}){
    return send(false,&op,1)&&(!data.size()||send(true,data.begin(),data.size()));
}
static bool ready(){
    for(int i=0;i<250;i++){
        vTaskDelay(pdMS_TO_TICKS(20));
        if(!gpio_get_level(busy))return true;
    }
    return false;
}
static bool show(const uint8_t* buf){
    gpio_set_level(rst,0);vTaskDelay(pdMS_TO_TICKS(10));
    gpio_set_level(rst,1);vTaskDelay(pdMS_TO_TICKS(110));
    if(!ready()||!cmd(0x12)||!ready()||!cmd(1,{39,1,0})||!cmd(17,{3})||
       !cmd(0x44,{0,15})||!cmd(0x45,{0,0,39,1})||!cmd(0x21,{0,128})||
       !cmd(0x4e,{0})||!cmd(0x4f,{0,0})||!ready()||!cmd(0x24))return false;
    constexpr size_t half=screen::bytes/2;
    return send(true,buf,half)&&send(true,buf+half,half)&&cmd(0x22,{0xf7})&&cmd(0x20)&&ready()&&cmd(0x10,{1});
}
void panel_refresh(const screen::View& view){
    if(frames)xQueueOverwrite(frames,&view);
}
void panel_start(){
    spi_device_interface_config_t d{};
    d.clock_speed_hz=2000000;d.spics_io_num=2;d.queue_size=1;
    if(spi_bus_add_device(SPI2_HOST,&d,&dev)!=ESP_OK)return;
    gpio_set_direction(dc,GPIO_MODE_OUTPUT);gpio_set_direction(rst,GPIO_MODE_OUTPUT);
    gpio_set_direction(busy,GPIO_MODE_INPUT);
    frames=xQueueCreate(1,sizeof(screen::View));
    if(!frames)return;
    if(xTaskCreate([](void*){
        screen::View view{},previous{};
        uint32_t lastPin=UINT32_MAX;
        uint8_t buf[screen::bytes];
        bool dirty=true;
        while(true){
            if(xQueueReceive(frames,&view,pdMS_TO_TICKS(1000)))dirty=true;
            const auto pin=remote_pin();
            if(lastPin==pin && (!dirty || pin || view.same(previous)))continue;
            screen::Canvas{buf}.draw(view,pin);
            if(show(buf)){
                previous=view;lastPin=pin;
                dirty=false;
            }else{
                dirty=true;
                lastPin=UINT32_MAX;
                vTaskDelay(pdMS_TO_TICKS(3000));
            }
        }
    },"panel",screen::bytes+3072,nullptr,2,nullptr)!=pdPASS){
        vQueueDelete(frames);
        frames=nullptr;
    }
}
}
