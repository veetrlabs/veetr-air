#pragma once
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cmath>

namespace veetr::screen {
constexpr int width=296,height=128,bytes=width*height/8;
constexpr int missing=-9999;
struct View {
    int page=0, ppm=0, level=-1, supply=-1, extract=-1;
    int temp=missing, humidity=missing, dust=missing; // tenths C, percent, ug/m3
    int mode=0;
    bool boost=false;
    bool same(const View& other)const{
        if(page!=other.page || ppm!=other.ppm || level!=other.level)return false;
        if(page)return temp==other.temp && humidity==other.humidity && dust==other.dust;
        return mode==other.mode && boost==other.boost && supply==other.supply && extract==other.extract;
    }
};
inline int rounded(float v,int factor=1){
    return std::isfinite(v)?int(std::lround(v*factor)):missing;
}
// Five columns per glyph, LSB at the top.
constexpr char alphabet[]="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-%.:/";
constexpr uint8_t glyphs[][5]={
{62,65,65,65,62},{0,66,127,64,0},{98,81,73,73,70},{34,65,73,73,54},{24,20,18,127,16},
{39,69,69,69,57},{62,73,73,73,50},{1,113,9,5,3},{54,73,73,73,54},{38,73,73,73,62},
{126,9,9,9,126},{127,73,73,73,54},{62,65,65,65,34},{127,65,65,34,28},{127,73,73,73,65},
{127,9,9,9,1},{62,65,73,73,122},{127,8,8,8,127},{0,65,127,65,0},{32,64,65,63,1},
{127,8,20,34,65},{127,64,64,64,64},{127,2,12,2,127},{127,4,8,16,127},{62,65,65,65,62},
{127,9,9,9,6},{62,65,81,33,94},{127,9,25,41,70},{38,73,73,73,50},{1,1,127,1,1},
{63,64,64,64,63},{31,32,64,32,31},{127,32,24,32,127},{99,20,8,20,99},{3,4,120,4,3},
{97,81,73,69,67},{8,8,8,8,8},{99,19,8,100,99},{0,96,96,0,0},{0,54,54,0,0},{96,16,8,4,3}};
static_assert(sizeof(glyphs)/5==sizeof(alphabet)-1);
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
    void text(int x,int y,const char* s,bool white=false,int pitch=12){
        for(;*s;s++,x+=pitch){
            auto p=std::strchr(alphabet,*s);
            if(!p)continue;
            for(int i=0;i<5;i++)for(int j=0;j<7;j++)
                if(glyphs[p-alphabet][i]&(1<<j))rect(x+2*i,y+2*j,2,2,white);
        }
    }
    void number(int center,int top,int value,int count,int scale){
        // Centre-line strokes on a 10 by 18 grid, rounded at each join.
        static constexpr int8_t strokes[][33]={
            {0,9,0,5,1,2,3,0,7,0,9,2,10,5,10,13,9,16,7,18,3,18,1,16,0,13,0,9,-1},
            {1,4,6,0,6,18,1,18,10,18,-1},
            {0,4,1,2,3,0,7,0,9,2,10,4,10,6,9,8,0,17,0,18,10,18,-1},
            {0,2,3,0,7,0,10,3,10,6,7,9,4,9,7,9,10,12,10,15,7,18,3,18,0,16,-1},
            {8,18,8,0,0,12,0,13,10,13,-1},
            {10,0,1,0,0,9,3,8,7,8,10,11,10,15,7,18,3,18,0,16,-1},
            {9,1,7,0,4,0,1,3,0,7,0,14,1,16,3,18,7,18,10,15,10,11,7,8,3,8,0,11,-1},
            {0,0,10,0,3,18,-1},
            {3,9,0,6,0,3,3,0,7,0,10,3,10,6,7,9,3,9,0,12,0,15,3,18,7,18,10,15,10,12,7,9,-1},
            {1,17,3,18,6,18,9,15,10,11,10,4,9,2,7,0,3,0,0,3,0,7,3,10,7,10,10,7,-1},
            {1,9,9,9,-1},
        };
        const int pitch=count==6?47:count==5?30:count==4?38:46;
        for(int i=count-1;i>=0;i--){
            const auto* path=strokes[value<0?10:value%10];
            if(value>=0)value/=10;
            int left=center-count*pitch/2+i*pitch+(pitch-5*scale)/2;
            for(int j=2;path[j]>=0;j+=2){
                int dx=path[j]-path[j-2],dy=path[j+1]-path[j-1];
                for(int k=0;k<=60;k++){
                    int x=(path[j-2]*60+dx*k)*scale/120;
                    int y=(path[j-1]*60+dy*k)*scale/120;
                    for(int u=-scale/2;u<=scale/2;u++)for(int w=-scale/2;w<=scale/2;w++)
                        if(4*(u*u+w*w)<=scale*scale+2)pixel(left+x+u,top+scale/2+y+w);
                }
            }
        }
    }
    void metric(int y,const char* name,int value,const char* unit){
        char b[16];
        if(value==missing)std::snprintf(b,sizeof b,"--%s",unit);
        else std::snprintf(b,sizeof b,"%d%s",value,unit);
        text(169,y,name,false,11);
        text(291-11*int(std::strlen(b)),y,b,false,11);
    }
    void draw(const View& v,uint32_t pin=0){
        std::memset(buf,255,bytes);
        rect(0,0,width,26);text(8,6,"VEETR AIR",true);
        if(pin){
            text(132,6,"BLUETOOTH PIN",true);
            number(148,39,int(pin),6,6);
            return;
        }
        char label[16]="MAX CO2";
        if(v.page)std::snprintf(label,sizeof label,"ROOM %d",v.page);
        text(288-12*int(std::strlen(label)),6,label,true);
        int digits=v.ppm>=10000?5:v.ppm>=1000?4:v.ppm>=100?3:2;
        int scale=digits==5?4:digits==4?5:6;
        number(80,61-5*scale,v.ppm?v.ppm:-1,digits,scale);
        text(39,97,"CO2 PPM");
        rect(159,34,2,85);
        if(v.page){
            char b[16]="-- C";
            if(v.temp!=missing){
                int t=v.temp<0?-v.temp:v.temp;
                std::snprintf(b,sizeof b,"%s%d.%d C",v.temp<0?"-":"",t/10,t%10);
            }
            text(170,35,"T");text(288-12*int(std::strlen(b)),35,b);
            metric(58,"RH",v.humidity,"%");
            metric(81,"PM2.5",v.dust,"");
        }else{
            text(170,35,v.boost?"BOOST":v.mode==2?"AUTO":v.mode==1?"PROBE":"LISTEN");
            metric(58,"IN",v.supply<0?missing:v.supply,"%");
            metric(81,"OUT",v.extract<0?missing:v.extract,"%");
        }
        text(170,105,"FAN");
        if(v.level<0)text(263,105,"--");
        else{
            for(int i=0;i<3;i++){
                rect(216+i*17,105,14,14);
                if(i>=v.level)rect(218+i*17,107,10,10,true);
            }
            char b[4];std::snprintf(b,sizeof b,"%d",v.level);text(276,105,b);
        }
    }
};
}
