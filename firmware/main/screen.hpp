#pragma once
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cmath>
#include "panel_font.hpp"

namespace veetr::screen {
constexpr int width=296,height=128,bytes=width*height/8;
constexpr int missing=-9999;
struct View {
    int page=0, ppm=0, level=-1, peakRoom=0;
    int temp=missing, humidity=missing, dust=missing; // tenths C, percent, ug/m3
    int mode=0;
    bool boost=false;
    bool same(const View& other)const{
        if(page!=other.page || ppm!=other.ppm || temp!=other.temp)return false;
        if(page)return humidity==other.humidity && dust==other.dust;
        return mode==other.mode && boost==other.boost && peakRoom==other.peakRoom && level==other.level;
    }
};
inline int rounded(float v,int factor=1){
    return std::isfinite(v)?int(std::lround(v*factor)):missing;
}
struct Canvas {
    uint8_t *buf;
    // SSD1680 portrait RAM, landscape rotation 90 degrees.
    void pixel(int x,int y,bool white=false){
        if(unsigned(x)>=width || unsigned(y)>=height)return;
        auto& b=buf[x*16+(127-y)/8];
        uint8_t mask=1u<<(y%8);
        if(white)b|=mask;else b&=~mask;
    }
    void rect(int x,int y,int w,int h,bool white=false){
        for(int i=0;i<w;i++)for(int j=0;j<h;j++)pixel(x+i,y+j,white);
    }
    // Position text by baseline. The font stores only the ink rows of each glyph.
    static int measure(const Font& font,const char* s){
        int w=0;
        for(;*s;++s){
            auto p=std::strchr(font.chars,*s);
            if(p)w+=font.glyph[p-font.chars].width;
        }
        return w;
    }
    void text(const Font& font,int x,int baseline,const char* s,bool white=false){
        for(;*s;++s){
            auto p=std::strchr(font.chars,*s);
            if(!p)continue;
            const auto& g=font.glyph[p-font.chars];
            auto bits=font.bits+g.offset;
            for(int y=0;y<g.height;y++){
                for(int i=0;i<g.width;i++)
                    if(bits[i/8]&(128>>(i%8)))pixel(x+i,baseline+g.top+y,white);
                bits+=(g.width+7)/8;
            }
            x+=g.width;
        }
    }
    void metric(int y,const char* title,const char* reading){
        text(label,164,y,title);
        const auto& font=measure(value,reading)>124-measure(label,title)?label:value;
        text(font,287-measure(font,reading),y,reading);
    }
    void draw(const View& v,uint32_t pin=0){
        std::memset(buf,255,bytes);
        char b[24];
        rect(0,0,width,27);
        text(label,9,19,"VEETR AIR",true);
        const char* heading=v.boost?"BOOST":v.mode==2?"AUTO":v.mode==1?"PROBE":"LISTEN";
        if(pin)heading="BLUETOOTH PIN";
        else if(v.page){
            std::snprintf(b,sizeof b,"ROOM %d",v.page);
            heading=b;
        }
        text(label,287-measure(label,heading),19,heading,true);
        if(pin){
            std::snprintf(b,sizeof b,"%03u %03u",unsigned(pin/1000),unsigned(pin%1000));
            text(large,(width-measure(large,b))/2,100,b);
            return;
        }
        if(v.ppm)std::snprintf(b,sizeof b,"%d",v.ppm);
        else std::strcpy(b,"--");
        const auto& digits=v.ppm>=10000?compact:large;
        text(digits,(154-measure(digits,b))/2,v.ppm>=10000?84:89,b);
        const char* caption=v.page?"CO_ ppm":"Max CO_ ppm";
        text(label,(154-measure(label,caption))/2,113,caption);
        rect(154,37,1,81);
        if(v.temp==missing)std::strcpy(b,"--");
        else{
            int t=v.temp<0?-v.temp:v.temp;
            std::snprintf(b,sizeof b,"%s%d.%d*C",v.temp<0?"-":"",t/10,t%10);
        }
        if(v.page){
            metric(52,"Temp",b);
            if(v.humidity==missing)std::strcpy(b,"--");
            else std::snprintf(b,sizeof b,"%d%%",v.humidity);
            metric(84,"Humidity",b);
            if(v.dust==missing)std::strcpy(b,"--");
            else std::snprintf(b,sizeof b,"%d",v.dust);
            metric(116,"PM2.5",b);
        }else{
            metric(84,"Outside",b);
            if(v.peakRoom)std::snprintf(b,sizeof b,"%d",v.peakRoom);
            else std::strcpy(b,"--");
            metric(52,"Peak room",b);
            if(v.level<0)std::strcpy(b,"--");
            else std::snprintf(b,sizeof b,"%d",v.level);
            metric(116,"Fan",b);
            if(v.level>=0)for(int i=0;i<3;i++){
                int x=222+16*i,h=7+4*i;
                rect(x,116-h,12,h);
                if(i>=v.level)rect(x+1,117-h,10,h-2,true);
            }
        }
    }
};
}
