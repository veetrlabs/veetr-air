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
extern std::atomic<uint32_t> healthyAt;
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
void remote_init();
void remote_open();
void remote_list();
void remote_forget(unsigned slot);
void remote_tick();
uint32_t remote_pin();

}
