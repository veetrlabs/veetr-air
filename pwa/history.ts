import type { State, Room } from "./protocol";
export type Point = {
  time: number;
  rooms: Record<number, Room>;
  peak: number | null;
  supply: number | null;
  extract: number | null;
  outdoor: number | null;
  outdoorHumidity: number | null;
};
function point(s: State, time: number): Point {
  return {
    time,
    rooms: Object.fromEntries(s.rooms.map((r) => [r.room, r])),
    peak: s.peak || null,
    supply: s.supply ?? null,
    extract: s.extract ?? null,
    outdoor: s.outdoor ?? null,
    outdoorHumidity: s.outdoorHumidity ?? null,
  };
}
export function record(previous: Point[], s: State, time: number) {
  const points = previous.filter(
    (p) =>
      p.time >= time - 3600000 &&
      Math.floor(p.time / 5000) < Math.floor(time / 5000),
  );
  return [...points, point(s, time)];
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
    const supply = i < 12 ? 28 : i < 31 ? 54 : i < 49 ? 93 : 54;
    return point(
      {
        ...s,
        rooms,
        peak: Math.max(0, ...rooms.map((r) => r.co2 ?? 0)),
        supply,
        extract: supply + 3,
        outdoorHumidity: Math.round(
          78 - (60 - i) / 9 + Math.sin((60 - i) / 7) * 2,
        ),
        outdoor: 4.5 + (60 - i) / 40 + Math.sin((60 - i) / 8) * 0.25,
      },
      time - (60 - i) * 60000,
    );
  });
}
