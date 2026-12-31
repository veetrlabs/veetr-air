#include "../main/control.hpp"
#include <cassert>
using namespace veetr;
int main(){
 Control c{}; for(int i=0;i<7;i++)assert(c.add(i));c.observed=3;
 auto feed=[&](uint32_t t,int peak,int n=7){
    c.received=t;c.link=true;
    for(int i=0;i<n;++i)c.sample(i,0x40d,i==n-1?peak:480,t);
    c.tick(t);
 };
 feed(1,1300);assert(c.peak==1300&&!c.target());
 feed(120001,1300);assert(c.target()==4);
 c.observed=4;
 for(int i=0;i<=8;++i)feed(121000+i*100000,500,6);
 assert(!c.target());
 feed(930000,500);assert(c.target()==2);
 c.tick(1110000);assert(!c.peak&&!c.requested&&!c.target());
 feed(UINT32_MAX-90000,1400);feed(30000,1400);assert(c.requested==3);
 c.sample(1,0x40d,NAN,30001);c.sample(1,0x40d,65536,30001);
 c.sample(1,0x402,812,30001);c.sample(1,0x405,4123,30001);
 c.tick(30001);assert(c.peak==1400&&fabs(c.find(1)->data.temp-8.12)<0.01&&fabs(c.find(1)->data.rh-41.23)<0.01);
 uint8_t b[9];assert(!command(b,1)&&!command(b,5)&&command(b,0)==8&&b[5]==0x7a);
 assert(command(b,4)==9&&b[6]==0x4b);
 uint8_t msg[]={7,240,0,206,9,7,7,0,0,0,0,0,0,0,3,uint8_t((173+206+9+7+3)%256),7,15};
 Parser p;int count=0;
 for(unsigned active:{0u,1u,2u}){
     uint8_t frame[]={7,240,0,0xe2,6,0,1,uint8_t(active),0,0,4,uint8_t(0xad+0xe2+6+1+active+4),7,15};
     int accepted=0;
     for(auto b:frame)accepted+=p.push(b);
     assert(accepted==(active<=1) && p.heater==active);
     frame[11]^=1;
     for(auto b:frame)assert(!p.push(b));
 }
 for(auto x:msg)count+=p.push(x);
 assert(count==1&&p.level==3);
 msg[15]^=1;for(auto x:msg)assert(!p.push(x));
 uint8_t fans[]={7,240,0,206,9,0,0,0,0,0,0,43,51,3,uint8_t((173+206+9+43+51+3)%256),7,15};
 count=0;for(auto x:fans)count+=p.push(x);
 assert(count==1&&p.kind==206&&p.supply==51&&p.extract==43);
 uint8_t temp[]={7,240,0,210,6,80,30,0,0,0,1,uint8_t((173+210+6+80+30+1)%256),7,15};
 count=0;for(auto x:temp)count+=p.push(x);
 assert(count==1&&p.kind==210&&p.comfort==80&&p.t1==30&&p.sensors==1);
 temp[11]^=1;for(auto x:temp)assert(!p.push(x));
 Control m;
 assert(m.add(8190)&&!m.add(8190)&&!m.add(-1)&&!m.add(maxId));
 for(int i=0;i<40;i++)assert(m.add(i));
 assert(m.add(buttonBase)&&m.registered==41&&m.buttons==1);
 assert(m.after(39)==8190&&m.after(8190)==-1);
 for(int i=0;i<40;i++)m.sample(i,0x40d,500,1);
 m.sample(8190,0x40d,1678,1);m.sample(buttonBase,0x40d,3500,1);
 m.tick(1);assert(m.complete&&m.peak==1678);
 m.remove(8190);m.tick(2);assert(m.complete&&m.peak==500);
 auto *b1=m.find(buttonBase);
 assert(!b1->accept(10));b1->live=true;
 assert(!b1->accept(10)&&b1->accept(12)&&!b1->accept(11));
 assert(action(1,1,1)<0&&action(1,6,1)==15&&action(1,6,2)==30&&action(1,2,0)==60);
 assert(action(2,6,1)==0&&action(3,6,1)<0&&action(1,6,0)<0);
 m.link=true;m.observed=2;
 uint32_t t=UINT32_MAX-400000;
 m.boost(15,t);assert(m.target()==4);
 m.observed=1;assert(!m.target());
 m.observed=3;m.received=t+899999;m.sample(3,0x40d,500,m.received);m.tick(m.received);assert(m.target()==4);
 m.tick(t+900000);assert(!m.boostMs&&!m.target());
 m.remove(buttonBase);assert(m.buttons==0);
 c.observed=2;c.boost(15,30001);c.boost(0,30002);assert(c.target()==4);
}
