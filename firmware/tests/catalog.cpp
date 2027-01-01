#include "../main/catalog.hpp"
#include <cassert>
using namespace veetr;
int main(){
    Control state;
    assert(state.add(4)&&state.add(buttonBase+4));
    catalog::Transfer tx;
    uint8_t out[20],saved[240]{};
    unsigned stored=0;
    bool ventilation=false;
    unsigned target=4;
    auto run=[&](std::initializer_list<uint8_t> v){
        return tx.exchange(state,v.begin(),v.size(),out,
            [&](unsigned id,uint8_t *dest,size_t){if(id!=target)return 0;memcpy(dest,saved,stored);return int(stored);},
            [&](unsigned id,const uint8_t *data,unsigned len){assert(id==target);memcpy(saved,data,len);stored=len;return true;},ventilation);
    };
    assert(run({1,0,0})==5&&out[1]==255&&out[2]==255);
    assert(run({1,1,0})==5&&out[1]==4);
    assert(run({1,2,0})==5&&out[1]==4&&out[2]==128);
    assert(run({1,3,0})==1&&out[0]==0);
    assert(run({2,3,0,1,0,'x'})<0);
    assert(run({2,4,0,1,0,9})<0);
    assert(run({2,4,0,5,0,'x',9})==2&&!stored);
    assert(run({2,4,0,5,3,'y'})<0&&!stored);
    assert(run({2,4,0,5,2,'a',9,'b'})==2&&stored==5);
    assert(run({1,1,0})==10&&!memcmp(out+5,"x\ta\tb",5));
    assert(run({2,254,255,1,0,'x'})<0);
    ventilation=true;target=catalog::unit;
    assert(run({2,254,255,3,0,'Z',9,'T'})==2);
    assert(run({1,1,0})==8&&out[1]==254&&out[2]==255&&!memcmp(out+5,"Z\tT",3));
    assert(run({1,2,0})==5&&out[1]==4);
    assert(run({1,3,0})==5&&out[2]==128);
    assert(run({1,4,0})==1&&out[0]==0);
}
