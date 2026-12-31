#include "../main/history.hpp"
#include <cassert>
#include <vector>
using namespace veetr::history;

struct Memory {
    std::vector<uint8_t> bytes=std::vector<uint8_t>(1<<24,255);
    int failAfter=-1;
    bool read(uint32_t addr,Frame& f){
        assert(addr%4096+sizeof f<=4096&&addr+sizeof f<=bytes.size());
        memcpy(&f,&bytes[addr],sizeof f);return true;
    }
    bool erase(uint32_t addr){
        assert(addr%4096==0);
        memset(&bytes[addr],255,4096);return true;
    }
    bool programPage(uint32_t addr,const uint8_t* data,uint32_t len){
        assert(len&&addr%256+len<=256);
        for(unsigned j=0;j<len;j++)assert(bytes.at(addr+j)==255);
        if(failAfter==0){memcpy(&bytes[addr],data,len/2);return false;}
        if(failAfter>0)--failAfter;
        memcpy(&bytes[addr],data,len);return true;
    }
};
int main(){
    uint8_t r[7];
    for(uint32_t t=1704067200;t<4102444800u;t+=86400){
        assert(encode(t+86399,r)&&decode(r,0)==t+86399);
        assert(decode(r,128)==0);
    }
    assert(!encode(0,r)&&!encode(4102444800u,r));
    assert(encode(1709164800,r)&&r[4]==0x29&&r[5]==2);
    r[6]=0x25;assert(!decode(r,0));
    r[4]=0x1a;assert(!decode(r,0));
    Memory flash;
    Frame f{},saved;
    f.count=12;f.rooms[11].ppm=830;
    unsigned expected[]={1440,4464,12*366*24},i=0;
    static_assert(day.minutes==1 && month.minutes==10 && years.minutes==60);
    for(const auto& ring:tiers){
        const unsigned dt=ring.minutes*60,start=1800000000/dt/slots*slots*dt;
        const unsigned span=ring.sectors*slots*dt;
        assert(span/dt>=expected[i++]+slots);
        f.utc=start;
        assert(ring.append(flash,f));
        f.utc+=1;assert(ring.append(flash,f));
        assert(ring.read(flash,start,saved)&&saved.utc==start&&saved.rooms[11].ppm==830);
        flash.failAfter=1;f.utc=start+dt;
        assert(!ring.append(flash,f)&&!ring.read(flash,f.utc,saved));
        flash.failAfter=-1;
        f.utc+=dt;assert(ring.append(flash,f)&&ring.read(flash,start,saved));
        // Exercise every page crossing, including the last frame in a sector.
        for(unsigned j=3;j<slots;j++){
            f.utc=start+j*dt;assert(ring.append(flash,f));
        }
        for(unsigned j=0;j<slots;j++){
            assert(ring.read(flash,start+j*dt,saved)==(j!=1));
        }
        f.utc=start+slots*dt;assert(ring.append(flash,f));
        f.utc=start+span;
        assert(ring.append(flash,f)&&!ring.read(flash,start,saved));
        assert(ring.read(flash,start+slots*dt,saved));
        f.utc=start;assert(!ring.append(flash,f));
        assert(ring.read(flash,start+span,saved));
        flash.bytes[ring.address(start)+18]^=1;
        assert(!ring.read(flash,start+span,saved));
    }
}
