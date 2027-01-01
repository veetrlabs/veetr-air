#include "../main/trust.hpp"
#include <cassert>
using namespace veetr::trust;
int main(){
    Registry r{};
    uint8_t id[7]={1,2,3,4,5,6,7};
    const uint64_t t=5000000000000ULL;
    static_assert(lifetime==2592000000000ULL);
    assert(!within(t+window,t,window) && within(t+window-1,t,window));
    assert(within(t+setup-1,t,setup) && !within(t+setup,t,setup));
    assert(within(t+setup,t,handshake));
    assert(!within(t+handshake,t,handshake));
    assert(r.authorize(id,t,true,false)<0);
    assert(r.authorize(id,t,false,true)<0);
    assert(r.authorize(id,t,true,true)==0);
    auto restored=r;
    assert(restored.authorize(id,t-1,true,false)<0);
    assert(restored.authorize(id,t+1,false,false)<0);
    assert(restored.authorize(id,t+lifetime-1,true,false)==0);
    assert(restored.authorize(id,t+lifetime,true,false)<0);
    assert(restored.authorize(id,t+lifetime+1,true,false)<0);
    for(int i=1;i<3;i++){
        id[1]++;
        assert(r.authorize(id,t+i,true,false)<0);
        assert(r.authorize(id,t+i,true,true)==i);
    }
    assert(!r.devices[0].valid(t+lifetime) && r.devices[1].valid(t+lifetime));
    id[1]++;
    assert(r.authorize(id,t+4,true,true)<0);
    r.devices[1]={};
    assert(r.authorize(id,t+4,true,true)==1);
    r={};
    assert(r.authorize(id,t+5,true,false)<0);
}
