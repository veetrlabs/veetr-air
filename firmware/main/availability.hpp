#pragma once
#include <cstdint>
namespace veetr {
// One sample per 5 seconds. Expire complete five-minute buckets, never extrapolate gaps.
struct Availability {
    struct Bucket { uint8_t observed=0,good=0,drops=0; };
    static constexpr unsigned count=288;
    Bucket buckets[count]{};
    unsigned index=0,observed=0,good=0,drops=0;
    uint64_t previous=0;
    bool online=false,started=false;
    void sample(uint64_t seconds,bool enrolled,bool complete){
        const auto slot=seconds/5;
        if(started && slot==previous)return;
        if(started){
            auto elapsed=slot/60-previous/60;
            if(elapsed>count)elapsed=count;
            while(elapsed--){
                index=(index+1)%count;
                auto& b=buckets[index];
                observed-=b.observed;good-=b.good;drops-=b.drops;b={};
            }
        }
        auto& b=buckets[index];
        if(enrolled){
            ++b.observed;++observed;
            if(complete){++b.good;++good;}
            if(started && previous+1==slot && online && !complete){++b.drops;++drops;}
        }
        started=true;previous=slot;online=enrolled && complete;
    }
};
}
