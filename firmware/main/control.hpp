#pragma once
#include <memory>
#include <cstdint>
#include <cstddef>
#include <cmath>
#include "../core/air.hpp"
#include "../core/demand.h"
namespace veetr {
constexpr uint32_t ttl=180000;
constexpr uint64_t first=0xC28001;
constexpr int buttonBase=0x8000, maxId=8191;
constexpr unsigned pollBudget=ttl/2/1000; // 1 dispatch/s, two rounds per TTL
constexpr unsigned buttonBudget=8-2; // CHIP active devices less polling and commissioning
struct Reading {
    float temp=NAN, rh=NAN, pm=NAN;
    uint32_t ts[3]{};
    int8_t rssi=127;
};
struct Device {
    int id;
    air::Room room{};
    Reading data{};
    std::unique_ptr<Device> next{};
    void *session=nullptr;
    bool live=false;
    uint32_t retry=0;
    uint64_t lastEvent=0;
    bool seen=false;
    explicit Device(int slot):id(slot){}
    bool button()const{return id>=buttonBase;}
    bool accept(uint64_t seq){
        if(seen && seq<=lastEvent)return false;
        seen=true;lastEvent=seq;
        return live; // discard priming reports, including on reconnect
    }
};
// SERV 0xD2/0xD3 encode the comfort setpoint in half degrees above -20 C.
inline bool validComfort(unsigned raw){return raw>=64 && raw<=96;}
struct Summary {
    uint8_t comfort=0, queuedComfort=0;
    uint32_t queuedAt=0;
    bool hasComfort(uint32_t t) const {
        return link && validComfort(comfort) && t-outdoorAt<90000 && t-received<30000;
    }
    chata::Demand demand;
    unsigned registered=0,buttons=0;
    int supply=-1, extract=-1;
    float outdoor=NAN;
    uint32_t outdoorAt=0,heaterAt=0;
    int heater=-1; // Unknown until a fresh 0xE2 response.
    int peak=0, peakRoom=0, requested=0, observed=0;
    uint32_t received=0,boostStart=0,boostMs=0,revision=0;
    bool link=false,complete=false;
    unsigned floorLevel=0;
    uint32_t floorStart=0;
    void setFloor(unsigned level,uint32_t t){
        floorLevel=level;floorStart=t;++revision;
    }
    void boost(unsigned minutes,uint32_t now){
        floorLevel=0;boostStart=now;boostMs=minutes*60000u;++revision;
    }
    int target() const {
        if(!link || observed<2 || observed>4)return 0;
        if(boostMs)return peak && observed!=4?4:0;
        if(!requested)return 0;
        // Only lift the automatic target. Keep the existing guard on reductions.
        int wanted=requested<int(floorLevel)?int(floorLevel):requested;
        if(wanted+1<observed && (!complete || demand.candidate!=requested ||
            received-demand.since<600000u || int32_t(received-demand.since)<0))return 0;
        return wanted+1==observed?0:wanted+1;
    }
};
// Generic Switch LongPress and MultiPressComplete. Ignore intermediate edges.
inline int action(unsigned endpoint,unsigned event,unsigned presses){
    if(event!=2 && !(event==6 && (presses==1||presses==2)))return -1;
    if(endpoint==2)return 0;
    if(endpoint!=1)return -1;
    return event==2?60:presses==2?30:15;
}
struct Control:Summary {
    std::unique_ptr<Device> head;
    Device *find(int id){
        for(auto *d=head.get();d;d=d->next.get())if(d->id==id)return d;
        return nullptr;
    }
    int after(int slot)const{
        for(auto *d=head.get();d && !d->button();d=d->next.get())if(d->id>slot)return d->id;
        return -1;
    }
    bool available(int id){
        return id>=0 && id%buttonBase<maxId && id<buttonBase*2 && !find(id) &&
            (id<buttonBase?registered<pollBudget:buttons<buttonBudget);
    }
    bool add(int id){
        if(!available(id))return false;
        auto *d=new(std::nothrow) Device(id);
        if(!d)return false;
        auto p=&head;
        while(*p && (*p)->id<id)p=&(*p)->next;
        d->next=std::move(*p);p->reset(d);
        if(d->button())++buttons;else{++registered;complete=false;}
        return true;
    }
    void remove(int id){
        auto p=&head;
        while(*p && (*p)->id!=id)p=&(*p)->next;
        if(!*p)return;
        if((*p)->button())--buttons;else --registered;
        auto old=std::move(*p);*p=std::move(old->next);
    }
    void sample(int i, int cluster, float value, uint32_t now) {
        auto *d=find(i);
        if(!d||d->button()||!std::isfinite(value))return;
        Reading &r=d->data;
        switch(cluster) {
        case 0x40d:
            if(value>=200 && value<=65535)d->room={now,uint16_t(value),true};
            break;
        case 0x402: if(value>=-5000 && value<=8500){ r.temp=value/100; r.ts[0]=now;} break;
        case 0x405: if(value>=0 && value<=10000){ r.rh=value/100; r.ts[1]=now;} break;
        case 0x42a: if(value>=0 && value<=10000){r.pm=value; r.ts[2]=now;} break;
        }
    }
    void tick(uint32_t now) {
        if(floorLevel && now-floorStart>=900000u)setFloor(0,now);
        if(boostMs && now-boostStart>=boostMs)boost(0,now);
        peak=0;peakRoom=0;complete=true;
        for(auto *d=head.get();d&&!d->button();d=d->next.get()){
            int v=air::worst_co2(&d->room,1,now,ttl);
            if(!v)complete=false;
            if(v>peak){peak=v;peakRoom=d->id+1;}
            auto &r=d->data;
            if(now-r.ts[0]>=ttl)r.temp=NAN;
            if(now-r.ts[1]>=ttl)r.rh=NAN;
            if(now-r.ts[2]>=ttl)r.pm=NAN;
        }
        requested=demand.tick(peak?float(peak):NAN,now);
        if(now-outdoorAt>=90000)outdoor=NAN;
        if(now-received>=30000)link=false;
        if(!hasComfort(now))comfort=queuedComfort=0;
        if(queuedComfort && now-queuedAt>=4000)queuedComfort=0;
        if(!link || now-heaterAt>=20000)heater=-1;
    }
};
// CA180 bench protocol. Accept complete status frames and escape data 0x07.
struct Parser {
    uint8_t pos=0, len=0, sum=0, level=0;
    uint8_t kind=0, extract=0, supply=0, comfort=0, t1=0, sensors=0, heater=0;
    bool escaped=false;
    bool push(uint8_t x) {
        if(!pos){pos=x==7; return false;}
        if(pos==1){pos=x==0xf0?2:(x==7);return false;}
        if(pos==2){sum=0xad;escaped=false;if(x){pos=0;return false;}}
        if(pos==3){kind=x;if(x!=0xce&&x!=0xd2&&x!=0xe2){pos=0;return false;}}
        if(pos==4){len=x;if(len<(kind==0xce?9:6)||len>32){pos=0;return false;}}
        if(pos>=5 && pos<5+len) {
            if(escaped && x!=7){pos=x==0xf0?2:0;escaped=false;return false;}
            if(x==7&&!escaped){escaped=true;return false;}
            escaped=false;
            if(kind==0xce){
                if(pos==11)extract=x;
                if(pos==12)supply=x;
                if(pos==13)level=x;
            }else if(kind==0xe2){
                if(pos==7)heater=x; // Third data byte. Byte two is frost protection.
            }else{
                if(pos==5)comfort=x;
                if(pos==6)t1=x;
                if(pos==10)sensors=x;
            }
        }
        if(pos<5 || pos<5+len)sum+=x;
        else if((pos==5+len && x!=sum)||(pos==6+len && x!=7)){pos=0;return false;}
        else if(pos==7+len){pos=0;return x==15 && (kind==0xe2 ? heater<=1 : kind==0xd2 || (level>=1 && level<=4));}
        ++pos;
        return false;
    }
};
inline size_t comfortCommand(uint8_t *b,unsigned raw){
    if(!validComfort(raw))return 0;
    b[0]=7;b[1]=240;b[2]=0;b[3]=0xd3;b[4]=1;b[5]=raw;
    b[6]=uint8_t(0xad+0xd3+1+raw);b[7]=7;b[8]=15;
    return 9;
}
inline size_t command(uint8_t *b,int level) {
    if(level!=0 && (level<2||level>4))return 0;
    b[0]=7;b[1]=240;b[2]=0;b[3]=level?0x99:0xcd;b[4]=level?1:0;
    int i=5;if(level)b[i++]=level;
    b[i++]=uint8_t(0xad+b[3]+b[4]+level);b[i++]=7;b[i++]=15;
    return i;
}
}
