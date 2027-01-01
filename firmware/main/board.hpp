#pragma once
#include "control.hpp"
#include "screen.hpp"
#include <atomic>
#include <mutex>
#include "esp_timer.h"
#include "esp_err.h"
namespace veetr {
inline uint32_t now(){return uint32_t(esp_timer_get_time()/1000);}
enum Mode {Listen, Probe, Automatic};
extern std::atomic<int> mode;
extern std::atomic<bool> attached, lan, updating, trial;
extern std::atomic<int> pairing;
extern std::atomic<uint32_t> healthyAt,lanIPv4;
void remote_info();
void remote_restart();
extern std::mutex guard;
extern Control state;
Summary snapshot();
void configure();
void net_start();
namespace history { void start(); void command(const char*); }
void vent_start();
void ota_start();
void panel_start();
void panel_refresh(const screen::View& view);
void save_mode(Mode value);
}
namespace veetr {
namespace caps {
constexpr uint8_t blePair=1, apiKeys=2, labels=4, commissioning=8, ethernet=16, ventilation=32, history=64;
constexpr uint8_t controller=blePair|apiKeys|labels|commissioning|ethernet|ventilation|history;
}
using RadioEvent = void(*)(const char*,int,int);
void remote_init(uint8_t features=caps::controller, RadioEvent logEvent=nullptr);
void remote_clear_profile(unsigned id);
void remote_profile(const char *text);
void remote_open();
void remote_cancel();
bool remote_waiting();
void remote_list();
void remote_forget(unsigned slot);
void remote_tick();
bool remote_paired();
uint32_t remote_pin();

}
