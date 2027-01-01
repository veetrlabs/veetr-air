#include "../main/remote.hpp"
#include <cassert>
#include <cstring>
using namespace veetr;
int main(){
    Control s;
    uint32_t t=UINT32_MAX-2000;
    s.link=true;s.observed=3;s.received=t;s.outdoorAt=t;s.outdoor=-3.5f;
    s.supply=54;s.extract=57;
    assert(!remote::apply(s,true,true,t,15));
    assert(s.add(4));
    s.sample(4,0x40d,800,t);s.sample(4,0x402,2125,t);s.sample(4,0x405,5600,t);
    s.tick(t);
    assert(!remote::fan(s,false,true,t,2) && !remote::fan(s,true,false,t,2));
    assert(!remote::fan(s,true,true,t,4) && !remote::fan(s,true,true,t+30000,2));
    assert(remote::fan(s,true,true,t,3) && s.target()==4);
    assert(remote::fan(s,true,true,t,1) && !s.target());
    assert(remote::fan(s,true,true,t,0) && !s.floorLevel);
    assert(!remote::apply(s,false,true,t,15));
    assert(!remote::apply(s,true,false,t,15));
    assert(!remote::apply(s,true,true,t+30000,15));
    s.observed=1;assert(!remote::apply(s,true,true,t,15));s.observed=3;
    for(int i=1;i<=255;i++)if(i!=15 && i!=30 && i!=60)assert(!remote::apply(s,true,true,t,i));
    for(auto m:{15,30,60}){
        assert(remote::apply(s,true,true,t,m));assert(s.target()==4);assert(!remote::fan(s,true,true,t,2));
        assert(remote::apply(s,true,true,t,0));assert(!s.boostMs);
    }
    assert(remote::apply(s,true,true,t,15));
    auto header=remote::header(s,2,true,false,true,t);
    const uint8_t expected[20]={1,2,1,0,1,3,32,3,1,0,54,57,162,254,132,3,1};
    assert(!memcmp(expected,header.bytes,20));
    uint8_t cmd[9]{};
    assert(!remote::queueComfort(s,true,true,t,81));
    s.comfort=80;
    assert(remote::header(s,2,true,false,true,t).bytes[18]==80);
    assert(remote::header(s,2,true,false,true,t).bytes[19]==1);
    assert(remote::header(s,1,true,false,true,t).bytes[19]==0);
    assert(!remote::queueComfort(s,false,true,t,81));
    assert(!remote::queueComfort(s,true,false,t,81));
    assert(!remote::queueComfort(s,true,true,t,63));
    assert(!remote::queueComfort(s,true,true,t,97));
    assert(!remote::queueComfort(s,true,true,t+30000,81));
    assert(remote::queueComfort(s,true,true,t,81));
    assert(!remote::queueComfort(s,true,true,t,82));
    assert(remote::takeComfort(s,true,true,t+100,cmd)==9);
    const uint8_t set205[]={7,240,0,211,1,81,210,7,15};
    assert(!memcmp(cmd,set205,9) && s.comfort==80);
    assert(!remote::takeComfort(s,true,true,t+101,cmd));
    assert(remote::queueComfort(s,true,true,t,96));
    assert(!remote::takeComfort(s,true,false,t+500,cmd));
    assert(remote::queueComfort(s,true,true,t,64));
    assert(!remote::takeComfort(s,true,true,t+4000,cmd));
    s.outdoorAt=t-90000;
    assert(!remote::header(s,2,true,false,true,t).bytes[18]);
    assert(!remote::queueComfort(s,true,true,t,81));
    s.heater=1;s.heaterAt=t;
    assert(remote::header(s,2,true,false,true,t).bytes[17]==2);
    s.heater=0;
    assert(remote::header(s,2,true,false,true,t).bytes[17]==1);
    s.tick(t+20000);
    assert(remote::header(s,2,true,false,true,t+20000).bytes[17]==0);
    s.find(4)->data.rssi=-68;
    auto room=remote::reading(*s.find(4),t+20000);
    const uint8_t row[20]={5,0,32,3,77,8,224,21,255,255,1,32,78,0,0,188};
    assert(!memcmp(row,room.bytes,20));
    s.setFloor(2,t);s.tick(t+900000);assert(!s.floorLevel);assert(!s.boostMs && !s.target());
}
