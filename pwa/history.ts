import type { State, Room } from "./protocol";
// Illustrative winter conditions. These profiles are never applied to device readings.
export const fanProfiles = [
  { supply: 15, extract: 15, rpm: [640, 660], gain: 15.5 },
  { supply: 28, extract: 30, rpm: [980, 1030], gain: 15 },
  { supply: 54, extract: 57, rpm: [1650, 1720], gain: 14.5 },
  { supply: 93, extract: 96, rpm: [2740, 2810], gain: 13 },
];

export function demoUnit(level: number, outdoor: number) {
  const { supply, extract, rpm, gain } = fanProfiles[level];
  const returnAir = 21.5;
  return {
    supply,
    extract,
    rpm,
    temperatures: [outdoor, outdoor + gain, returnAir, returnAir - gain],
  };
}

export type Point = {
  temperatures?: number[];
  time: number;
  rooms: Record<number, Room>;
  peak: number | null;
  supply: number | null;
  extract: number | null;
  outdoor: number | null;
  outdoorHumidity: number | null;
};
function point(s: State, time: number, temperatures?: number[]): Point {
  return {
    time,
    temperatures,
    rooms: Object.fromEntries(s.rooms.map((r) => [r.room, r])),
    peak: s.peak || null,
    supply: s.supply ?? null,
    extract: s.extract ?? null,
    outdoor: s.outdoor ?? null,
    outdoorHumidity: s.outdoorHumidity ?? null,
  };
}
export function record(
  previous: Point[],
  s: State,
  time: number,
  temperatures?: number[],
) {
  const points = previous.filter(
    (p) =>
      p.time >= time - 3600000 &&
      Math.floor(p.time / 5000) < Math.floor(time / 5000),
  );
  return [...points, point(s, time, temperatures)];
}
export function example(s: State, time: number): Point[] {
  return Array.from({ length: 61 }, (_, i) => {
    const rooms = s.rooms.map((r) => {
      const wave = (x: number) =>
        Math.sin(x / 6 + r.room) * 0.09 +
        Math.cos(x / 3 + r.room) * 0.035 +
        Math.sin(x / 16) * 0.14;
      const delta = wave(i) - wave(60);
      return {
        ...r,
        co2: r.co2 == null ? null : Math.round(r.co2 * (1 + delta)),
        temperature: r.temperature == null ? null : r.temperature + delta * 3,
        humidity:
          r.humidity == null ? null : Math.round(r.humidity + delta * 12),
        pm25:
          r.pm25 == null ? null : Math.max(0, Math.round(r.pm25 + delta * 10)),
      };
    });
    const level = i < 12 ? 1 : i < 31 ? 2 : i < 49 ? 3 : 2;
    const outdoor =
      (s.outdoor ?? 4.5) + (60 - i) / 40 + Math.sin((60 - i) / 8) * 0.25;
    const { supply, extract, temperatures } = demoUnit(level, outdoor);
    return point(
      {
        ...s,
        rooms,
        peak: Math.max(0, ...rooms.map((r) => r.co2 ?? 0)),
        supply,
        extract,
        outdoorHumidity: Math.round(
          78 - (60 - i) / 9 + Math.sin((60 - i) / 7) * 2,
        ),
        outdoor,
      },
      time - (60 - i) * 60000,
      temperatures,
    );
  });
}
