#pragma once
#include <cstddef>
#include <cstdint>
#include <cstring>

namespace veetr::api {
constexpr int slots=4;
constexpr size_t tokenLength=64;
inline bool bearer(const char* header, size_t length){
    return length==7+tokenLength && !std::memcmp(header,"Bearer ",7) &&
        std::strspn(header+7,"0123456789abcdef")==tokenLength;
}
inline int slot(const char* line,const char* prefix){
    const auto n=std::strlen(prefix);
    if(std::strncmp(line,prefix,n) || line[n]<'1' || line[n]>='1'+slots || line[n+1])return -1;
    return line[n]-'1';
}
struct Keys {
    uint8_t mask;
    uint8_t digest[slots][32];
    uint8_t writers; // Appended so legacy keys remain read-only.

    bool active(int index) const {return mask & (1u<<index);}
    // Retain the old layout for installed controllers, but issue only one key.
    bool canIssue(int index,bool rotate) const {
        return index>=0 && index<slots && (rotate ? mask==(1u<<index) : !mask && index==0);
    }
    void set(int index,const uint8_t* hash,bool control=false){
        writers &= ~(1u<<index);
        if(hash && control)writers |= 1u<<index;
        if(hash){
            std::memcpy(digest[index],hash,32);
            mask|=1u<<index;
        }else{
            std::memset(digest[index],0,32);
            mask&=~(1u<<index);
        }
    }
    template<class Compare>
    bool accepts(const uint8_t* hash,Compare compare,bool control=false) const {
        unsigned match=0;
        for(int i=0;i<slots;i++){
            if(!compare(digest[i],hash,32))match|=1u<<i;
        }
        return (match & mask & (control ? writers : mask))!=0;
    }
};
void command(const char* line,bool& window,uint32_t opened);
}
