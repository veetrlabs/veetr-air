#pragma once
#include <cstdint>
#include <cstring>

namespace veetr::trust {
constexpr uint64_t second=1000000ULL;
constexpr uint64_t lifetime=30ULL*24*60*60*second;
constexpr uint64_t window=120*second;
constexpr uint64_t handshake=60*second;
constexpr uint64_t setup=6*second;

inline bool within(uint64_t now,uint64_t start,uint64_t duration){
    return now>=start && now-start<duration;
}

// POD for RTC retention. Never use a wall clock supplied by the browser.
struct Device {
    uint8_t address[7]; // identity address type followed by six bytes
    uint8_t occupied;
    uint64_t paired;
    bool valid(uint64_t t) const {
        return occupied==1 && within(t,paired,lifetime);
    }
};
struct Registry {
    Device devices[3];
    int find(const uint8_t id[7],uint64_t t) const {
        for(int i=0;i<3;i++)
            if(devices[i].valid(t) && !std::memcmp(devices[i].address,id,7))return i;
        return -1;
    }
    int freeSlot() const {
        for(int i=0;i<3;i++)if(!devices[i].occupied)return i;
        return -1;
    }
    int authorize(const uint8_t id[7],uint64_t t,bool authenticatedBond,bool freshPin){
        if(!authenticatedBond)return -1;
        int i=find(id,t);
        if(!freshPin)return i; // A restored link can never renew trust.
        if(i<0)i=freeSlot();
        if(i<0)return -1;
        auto& d=devices[i];
        std::memcpy(d.address,id,7);
        d.paired=t;d.occupied=1;
        return i;
    }
};
}
