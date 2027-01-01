#include "../main/api.hpp"
#include <cassert>
#include <string>

int main(){
    using namespace veetr::api;
    Keys keys{};
    uint8_t first[32]={1},second[32]={2},empty[32]={};
    assert(!keys.accepts(empty,std::memcmp));
    assert(keys.canIssue(0,false) && !keys.canIssue(1,false) && !keys.canIssue(0,true));
    keys.set(0,first,true);
    assert(keys.canIssue(0,true) && !keys.canIssue(1,true) && !keys.canIssue(0,false) && !keys.canIssue(1,false));
    auto next=keys;
    next.set(0,second,(keys.writers & 1)!=0);
    assert(keys.accepts(first,std::memcmp,true));
    assert(next.accepts(second,std::memcmp,true) && !next.accepts(first,std::memcmp));
    keys.set(0,first);
    keys.set(3,second,true);
    assert(keys.accepts(second,std::memcmp,true));
    assert(!keys.accepts(first,std::memcmp,true));
    assert(!keys.canIssue(0,true) && !keys.canIssue(3,true));
    assert(keys.mask==9 && keys.active(3));
    assert(keys.accepts(first,std::memcmp) && keys.accepts(second,std::memcmp));
    keys.set(0,nullptr);
    assert(keys.canIssue(3,true) && !keys.canIssue(0,false));
    assert(!keys.active(0) && !keys.accepts(first,std::memcmp));
    assert(!keys.accepts(empty,std::memcmp) && keys.accepts(second,std::memcmp));
    keys.set(3,nullptr);
    assert(!keys.writers && !keys.accepts(second,std::memcmp,true));
    assert(keys.mask==0 && !keys.accepts(second,std::memcmp));
    const auto valid=std::string("Bearer ")+std::string(64,'a');
    assert(bearer(valid.c_str(),valid.size()));
    for(auto header:{std::string(),valid.substr(1),valid+"a",valid.substr(0,70)+"G",
                     "Basic  "+valid.substr(7),valid.substr(0,7)+" "+valid.substr(8)}){
        assert(!bearer(header.c_str(),header.size()));
    }
    const char* prefix="api create ";
    assert(slot("api create 1",prefix)==0);
    assert(slot("api create 4",prefix)==3);
    for(auto line:{"","api revoke 2","api create ","api create 0","api create 5","api create 12","api create 1 "}){
        assert(slot(line,prefix)==-1);
    }
}
