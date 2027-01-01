#include "../main/availability.hpp"
#include <cassert>
int main(){
    veetr::Availability a;
    a.sample(0,false,false);
    a.sample(5,true,true);a.sample(6,true,false);
    assert(a.observed==1 && a.good==1);
    a.sample(10,true,false);a.sample(15,true,false);
    assert(a.drops==1 && a.observed==3);
    a.sample(20,true,true);a.sample(60,true,false);
    assert(a.drops==1 && a.observed==5);
    a.sample(86400,true,true);
    assert(a.observed==1 && a.good==1 && a.drops==0);
    for(unsigned i=1;i<17280;i++)a.sample(86400+i*5,true,true);
    assert(a.observed==17280 && a.good==17280);
    a.sample(172800,true,false);
    assert(a.observed==17221 && a.drops==1);
}
