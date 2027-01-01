#pragma once
#include "control.hpp"
namespace veetr::remote {
// All frames fit an unnegotiated 23-byte ATT MTU. Integers are little-endian.
struct Frame {
    uint8_t bytes[20]{};
    void word(int i,int v){bytes[i]=v;bytes[i+1]=uint16_t(v)>>8;}
};
inline bool allowed(const Summary &s,bool automatic,bool ready,uint32_t t){
    return automatic && ready && s.link && t-s.received<30000 && s.observed>=2 && s.observed<=4;
}
inline bool canSetComfort(const Summary &s,bool automatic,bool ready,uint32_t t){
    return allowed(s,automatic,ready,t) && s.hasComfort(t) && !s.queuedComfort;
}
inline bool queueComfort(Summary &s,bool automatic,bool ready,uint32_t t,unsigned raw){
    if(!validComfort(raw) || !canSetComfort(s,automatic,ready,t) || raw==s.comfort)return false;
    s.queuedAt=t;s.queuedComfort=raw;
    return true;
}
inline size_t takeComfort(Summary &s,bool automatic,bool ready,uint32_t t,uint8_t *msg){
    const auto raw=s.queuedComfort;
    s.queuedComfort=0;
    if(!raw || t-s.queuedAt>=4000 || !canSetComfort(s,automatic,ready,t) || raw==s.comfort)return 0;
    return comfortCommand(msg,raw);
}
inline bool fan(Summary &s,bool automatic,bool ready,uint32_t t,unsigned level){
    if(level>3 || !allowed(s,automatic,ready,t))return false;
    if(level && (!s.peak || s.boostMs))return false;
    s.setFloor(level,t);
    return true;
}
inline bool apply(Summary &s,bool automatic,bool ready,uint32_t t,unsigned minutes){
    if(!allowed(s,automatic,ready,t))return false;
    if(minutes!=0 && minutes!=15 && minutes!=30 && minutes!=60)return false;
    if(minutes && !s.peak)return false;
    s.boost(minutes,t);
    return true;
}
inline Frame header(const Summary &s,int mode,bool thread,bool lan,bool ready,uint32_t t){
    Frame f;
    auto b=f.bytes;
    b[0]=1;b[1]=mode;b[2]=thread;b[3]=lan;b[4]=s.requested;b[5]=s.link?s.observed:0;
    f.word(6,s.peak);b[8]=s.registered;b[9]=s.buttons;
    b[10]=s.link?s.supply:255;b[11]=s.link?s.extract:255;
    f.word(12,s.link && std::isfinite(s.outdoor)?int(s.outdoor*100):-32768);
    auto elapsed=t-s.boostStart;
    f.word(14,s.boostMs>elapsed?(s.boostMs-elapsed+999)/1000:0);
    b[16]=allowed(s,mode==2,ready,t);
    b[17]=s.link?s.heater+1:0; // 0 unavailable (including older firmware), 1 off, 2 on.
    if(s.hasComfort(t)){
        b[18]=s.comfort;
        b[19]=canSetComfort(s,mode==2,ready,t);
    }
    return f;
}
inline Frame reading(const Device &d,uint32_t now){
    Frame f;
    f.word(0,d.id+1);f.word(2,d.room.valid?d.room.ppm:0);
    const auto &r=d.data;
    // Optional versioned extension in the unused tail of the room frame.
    if(d.room.ppm){
        const uint32_t age=now-d.room.sampled_ms;
        f.bytes[10]=1;
        f.word(11,age&65535);f.word(13,age>>16);
        f.bytes[15]=d.room.valid?r.rssi:127;
    }
    f.word(4,std::isfinite(r.temp)?int(lroundf(r.temp*100)):-32768);
    f.word(6,std::isfinite(r.rh)?int(lroundf(r.rh*100)):65535);
    f.word(8,std::isfinite(r.pm)?int(lroundf(r.pm*10)):65535);
    return f;
}
}
