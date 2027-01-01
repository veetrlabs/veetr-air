#pragma once
#include <cstdint>
namespace veetr::release {
#if CONFIG_ESPTOOLPY_FLASHSIZE_8MB
inline constexpr char profile[]="C28-H8";
inline constexpr uint8_t device=4;
#else
inline constexpr char profile[]="C28-H4";
inline constexpr uint8_t device=3;
#endif
bool verify(unsigned version, unsigned size, const char* hex,const char* signature,uint8_t* expected);
void command(const char*);
void tick();
bool usbTrial();
}
