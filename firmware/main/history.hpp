#pragma once
#include <cstdint>
#include <cstring>

namespace veetr::history {
// The RTC runs in UTC, 24-hour mode. Reject invalid dates and oscillator stops.
constexpr uint32_t epoch=946684800; // 2000-01-01
inline int days(int y,int m){
    constexpr int lengths[]={31,28,31,30,31,30,31,31,30,31,30,31};
    return lengths[m-1]+(m==2 && y%4==0);
}
inline uint32_t decode(const uint8_t* r,uint8_t status){
    if(status&128)return 0;
    int a[7];
    for(int i=0;i<7;i++){
        if((r[i]&15)>9)return 0;
        a[i]=10*(r[i]>>4)+(r[i]&15);
    }
    int y=a[6],m=a[5],d=a[4];
    if(y<24||y>99||m<1||m>12||d<1||d>days(y,m)||a[3]<1||a[3]>7||
       a[2]>23||a[1]>59||a[0]>59)return 0;
    int n=y*365+(y+3)/4+d-1;
    for(int i=1;i<m;i++)n+=days(y,i);
    return epoch+n*86400u+a[2]*3600+a[1]*60+a[0];
}
inline bool encode(uint32_t t,uint8_t* r){
    if(t<1704067200u||t>=4102444800u)return false;
    int n=(t-epoch)/86400,y=0,m=1,w=(n+6)%7+1;
    while(n>=365+(y%4==0)){n-=365+(y%4==0);y++;}
    while(n>=days(y,m)){n-=days(y,m);m++;}
    int a[]={int(t%60),int(t/60%60),int(t/3600%24),w,n+1,m,y};
    for(int i=0;i<7;i++)r[i]=uint8_t(a[i]/10*16+a[i]%10);
    return true;
}
struct Sample {
    uint16_t room,ppm;
    int16_t temperature;
    uint16_t humidity,pm;
};
struct Frame {
    uint32_t magic,utc;
    uint16_t minutes;
    uint8_t count,level;
    int8_t heater,supply,extract;
    uint8_t reserved;
    Sample rooms[12];
    uint32_t checksum;
    uint32_t crc()const{
        auto p=reinterpret_cast<const uint8_t*>(this);
        uint32_t c=~0u;
        while(p<reinterpret_cast<const uint8_t*>(&checksum)){
            c^=*p++;
            for(int i=0;i<8;i++)c=(c>>1)^((c&1)?0xedb88320u:0);
        }
        return ~c;
    }
    bool valid()const{return magic==0x31524156 && count<=12 && checksum==crc();}
};
static_assert(sizeof(Frame)==140);
constexpr uint32_t sectorBytes=4096,pageBytes=256;
constexpr uint32_t slots=sectorBytes/sizeof(Frame);
static_assert(slots==29);

// A NOR Page Program wraps within the page. Split a crossing frame before issuing it.
template<class Flash> bool program(Flash& flash,uint32_t addr,const Frame& f){
    auto bytes=reinterpret_cast<const uint8_t*>(&f);
    uint32_t remaining=sizeof f;
    while(remaining){
        uint32_t room=pageBytes-addr%pageBytes;
        uint32_t n=remaining<room?remaining:room;
        if(!flash.programPage(addr,bytes,n))return false;
        remaining-=n;bytes+=n;addr+=n;
    }
    return true;
}
struct Ring {
    uint32_t minutes,first,sectors;
    uint32_t bucket(uint32_t utc)const{return utc/(60*minutes);}
    uint32_t address(uint32_t utc)const{
        uint32_t index=bucket(utc);
        return (first+(index/slots)%sectors)*sectorBytes+(index%slots)*sizeof(Frame);
    }
    template<class Flash> bool read(Flash& flash,uint32_t utc,Frame& f)const{
        return flash.read(address(utc),f)&&f.valid()&&f.minutes==minutes&&bucket(f.utc)==bucket(utc);
    }
    // Never erase a sector containing current or newer data.
    template<class Flash> bool append(Flash& flash,Frame& f)const{
        uint32_t addr=address(f.utc),base=addr-addr%sectorBytes,cycle=bucket(f.utc)/slots;
        Frame old;
        bool dirty=false,current=false;
        for(unsigned i=0;i<slots;i++){
            if(!flash.read(base+i*sizeof(Frame),old))return false;
            if(old.valid()){
                if(old.minutes!=minutes||bucket(old.utc)/slots>cycle)return false;
                if(bucket(old.utc)/slots==cycle){
                    current=true;
                    if(bucket(old.utc)==bucket(f.utc))return true;
                }
            }
            if(old.magic!=0xffffffffu)dirty=true;
        }
        if(!current&&dirty&&!flash.erase(base))return false;
        if(!flash.read(addr,old))return false;
        for(auto byte:reinterpret_cast<const uint8_t(&)[sizeof(Frame)]>(old))if(byte!=255)return false;
        f.magic=0x31524156;f.minutes=minutes;f.checksum=f.crc();
        return program(flash,addr,f)&&read(flash,f.utc,old)&&!memcmp(&f,&old,sizeof f);
    }
};
// Each tier includes an extra erase sector for partial wraps.
constexpr uint32_t sectorsFor(uint32_t snapshots){return (snapshots+slots-1)/slots+1;}
constexpr Ring day{1,0,sectorsFor(24*60)};
constexpr Ring month{10,day.sectors,sectorsFor(31*24*6)};
constexpr Ring years{60,month.first+month.sectors,sectorsFor(12*366*24)};
constexpr Ring tiers[]={day,month,years};
static_assert(years.first+years.sectors<=4096);
}
