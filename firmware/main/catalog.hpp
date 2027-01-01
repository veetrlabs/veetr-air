#pragma once
#include "control.hpp"
#include <cstring>
#include <cstdio>
namespace veetr::catalog {
constexpr uint16_t hub=65535, unit=65534;
struct Transfer {
    uint8_t bytes[240]{};
    unsigned id=0,used=0,total=0;
    bool writing=false;
    // The caller serializes access with the controller lock. Each transport
    // has its own staging buffer. Only complete records reach flash.
    template<class Load,class Save>
    int exchange(Control &s,const uint8_t *in,int n,uint8_t *out,Load load,Save save,bool ventilation=false){
        if(n==3 && in[0]==1){
            // The wired SERV unit has its own slot outside the Thread device range.
            unsigned key=hub;
            if(ventilation && in[1]==1)key=unit;
            else if(in[1]){
                auto *d=s.head.get();
                for(int i=ventilation?2:1;i<in[1] && d;i++)d=d->next.get();
                if(!d){out[0]=0;return 1;}
                key=d->id;
            }
            if(!in[2]){
                writing=false;id=key;used=0;
                int size=load(id,bytes,sizeof bytes);
                if(size<0 || size>int(sizeof bytes))return -1;
                total=size;
            }
            if(writing || id!=key || used!=in[2] || used>total)return -1;
            out[0]=1;out[1]=id;out[2]=id>>8;out[3]=total;out[4]=used;
            unsigned take=total-used>15?15:total-used;
            memcpy(out+5,bytes+used,take);used+=take;
            return 5+take;
        }
        if(n<6 || n>20 || in[0]!=2 || in[3]>sizeof bytes)return -1;
        const unsigned key=in[1]+256u*in[2];
        if(key!=hub && !(key==unit && ventilation) && !s.find(key))return -1;
        if(!in[4]){writing=true;id=key;total=in[3];used=0;}
        if(!writing || id!=key || total!=in[3] || in[4]!=used || used+n-5>total)return -1;
        memcpy(bytes+used,in+5,n-5);used+=n-5;
        if(used==total){
            writing=false;
            unsigned name=0;
            while(name<used && bytes[name]!=9)name++;
            if(!name || name>72 || bytes[used-1]==9)return -1;
            for(unsigned i=0;i<used;i++)
                if((bytes[i]<32 && bytes[i]!=9)||bytes[i]==127||(i && bytes[i]==9 && bytes[i-1]==9))return -1;
            if(!save(key,bytes,used))return -1;
        }
        out[0]=2;out[1]=used;return 2;
    }
};
}
