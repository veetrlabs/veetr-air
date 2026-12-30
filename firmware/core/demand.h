#pragma once
#include <cmath>
#include <cstdint>
namespace chata {
inline bool valid(float ppm, float temp) {
  return ppm >= 400 && ppm <= 5000 && temp >= 10 && temp <= 40;
}
inline bool valid_scd41(float ppm, float temp) {
  return ppm >= 400 && ppm <= 5000 && temp >= -10 && temp <= 60;
}
struct Demand {
  int level = 1;
  int candidate = 0;
  uint32_t since = 0;
  // 0 means no automatic request. Never map this to fan off.
  int tick(float worst, uint32_t now) {
    if (!std::isfinite(worst)) {
      candidate = 0;
      level = 1;
      return 0;
    }
    const int next = worst >= 1200 ? 3 :
                     level == 3 && worst >= 1000 ? 3 :
                     worst >= 900 || (level >= 2 && worst >= 750) ? 2 : 1;
    if (next != candidate) { candidate = next; since = now; }
    if (now - since >= (next > level ? 120000u : 600000u)) level = next;
    return level;
  }
};
}
