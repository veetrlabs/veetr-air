#include "../main/control.hpp"
#include <cassert>
#include <random>
using namespace veetr;
int main(){
    std::mt19937 rng(28);
    Control s{};for(int i=0;i<7;i++)assert(s.add(i));
    uint32_t t=UINT32_MAX-900000;
    Parser parser;
    for(int k=0;k<200000;++k){
        t+=rng()%6000;
        int i=rng()%7;
        if(rng()%5==0)s.sample(i,0x40d,400+rng()%1500,t);
        s.observed=1+rng()%4;
        if(rng()%5==0){s.received=t;s.link=true;}
        s.tick(t);
        int target=s.target();
        assert(target==0||(target>=2&&target<=4));
        if(!s.link||!s.peak||s.observed==1)assert(!target);
        if(target&&target<s.observed){
            for(auto *d=s.head.get();d;d=d->next.get())assert(d->room.valid);
            assert(s.demand.candidate==s.requested);
        }
        if(parser.push(rng()%256)&&parser.kind==0xce)assert(parser.level>=1&&parser.level<=4);
    }
}
