#include "../main/screen.hpp"
#include <cassert>
#include <array>
using namespace veetr::screen;
int main(int argc,char** argv){
    std::array<uint8_t,bytes> image{};
    Canvas canvas{image.data()};
    canvas.pixel(0,0,true);canvas.pixel(295,127,true);
    assert(image[15]==1 && image[295*16]==128);
    assert(rounded(NAN)==missing && rounded(-0.6f,10)==-6);
    auto capture=[&](const char* name){
        if(argc!=2)return;
        char path[512];
        std::snprintf(path,sizeof path,"%s/%s.pbm",argv[1],name);
        FILE* file=std::fopen(path,"wb");assert(file);
        std::fprintf(file,"P4\n296 128\n");
        for(int y=0;y<height;y++)for(int x=0;x<width;x+=8){
            int out=0;
            for(int j=0;j<8;j++){
                if(!(image[(x+j)*16+15-y/8]&(1<<(y%8))))out|=128>>j;
            }
            std::fputc(out,file);
        }
        std::fclose(file);
    };
    View v{};
    canvas.draw(v);capture("waiting");
    v.ppm=1120;v.mode=2;v.level=3;v.peakRoom=2;v.temp=45;
    canvas.draw(v);capture("overview");
    auto overview=image;
    View changed=v;
    changed.dust=3;
    assert(v.same(changed));
    changed.peakRoom=3;
    assert(!v.same(changed));
    v.page=1;v.ppm=728;v.temp=214;v.humidity=46;v.dust=3;v.level=2;
    canvas.draw(v);capture("room");assert(image!=overview);
    auto room=image;
    changed=v;
    changed.level=3;
    changed.peakRoom=1;
    assert(v.same(changed));
    canvas.draw(changed);assert(image==room);
    changed.temp=missing;
    assert(!v.same(changed));
    // Randomly chosen preview fixture only. Live passkeys come from remote.cpp.
    canvas.draw(v,766931);capture("bluetooth");assert(image!=room);
    canvas.draw(v);assert(image==room);
    v.page=8191;v.ppm=65535;v.temp=-500;v.humidity=100;v.dust=10000;
    canvas.draw(v);capture("limits");
}
