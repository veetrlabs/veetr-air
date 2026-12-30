#pragma once
#include <cstddef>
#include <cstdint>

namespace air {
struct Room {
    uint32_t sampled_ms;
    uint16_t ppm;
    bool valid;
};

// Use monotonic timestamps. Invalidate samples on boot and expiry.
inline uint16_t worst_co2(Room* rooms, size_t count, uint32_t now, uint32_t ttl_ms) {
    uint16_t worst = 0; // No usable sample, never a request to stop ventilation.
    for (size_t i = 0; i < count; ++i) {
        auto& room = rooms[i];
        if (now - room.sampled_ms >= ttl_ms) room.valid = false;
        if (room.valid && room.ppm > worst) worst = room.ppm;
    }
    return worst;
}
}
