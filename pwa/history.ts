import type { State, Room } from "./protocol";
// Illustrative winter conditions. These profiles are never applied to device readings.
export const fanProfiles = [
  { supply: 15, extract: 15, rpm: [640, 660], gain: 15.5 },
  { supply: 28, extract: 30, rpm: [980, 1030], gain: 15 },
  { supply: 54, extract: 57, rpm: [1650, 1720], gain: 14.5 },
  { supply: 93, extract: 96, rpm: [2740, 2810], gain: 13 },
];

export const demoOutdoorHumidity = 78;

// Sensible heat exchanger at constant pressure. Excess moisture condenses at saturation.
// Saturation pressure over water (hPa), https://www.weather.gov/media/epz/wxcalc/rhTdFromWetBulb.pdf
function outletHumidity(from: number, to: number, rh: number) {
  const saturation = (t: number) => 6.112 * Math.exp((17.67 * t) / (243.5 + t));
  return Math.min(100, Math.round((rh * saturation(from)) / saturation(to)));
}

export function demoUnit(level: number, outdoor: number) {
  const { supply, extract, rpm, gain } = fanProfiles[level];
  const returnAir = 21.5;
  const returnHumidity = 49;
  // Illustrative balanced flows. Separate electric heat from heat recovered by the core.
  const preheat = Math.max(0, -outdoor);
  const inlet = outdoor + preheat;
  const recovered = (returnAir - inlet) * (gain / (returnAir - 4.5));
  return {
    supply,
    extract,
    rpm,
    preheat,
    inlet,
    humidity: [
      demoOutdoorHumidity,
      outletHumidity(outdoor, inlet + recovered, demoOutdoorHumidity),
      returnHumidity,
      outletHumidity(returnAir, returnAir - recovered, returnHumidity),
    ],
    temperatures: [
      outdoor,
      inlet + recovered,
      returnAir,
      returnAir - recovered,
    ],
  };
}

export type Point = {
  preheating?: boolean;
  temperatures?: number[];
  time: number;
  rooms: Record<number, Room & { recordedAt?: number }>;
  peak: number | null;
  supply: number | null;
  extract: number | null;
  outdoor: number | null;
  outdoorHumidity: number | null;
};
function point(s: State, time: number, temperatures?: number[]): Point {
  return {
    time,
    preheating: s.preheating,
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
// Mirror firmware/core/demand.h at one-minute intervals, before chart sampling.
export function demoDemand() {
  let level = 1,
    candidate = 0,
    since = 0;
  return (peak: number, minute: number) => {
    const next =
      peak >= 1200 || (level === 3 && peak >= 1000)
        ? 3
        : peak >= 900 || (level >= 2 && peak >= 750)
          ? 2
          : 1;
    if (candidate !== next) {
      candidate = next;
      since = minute;
    }
    if (minute - since >= (next > level ? 2 : 10)) level = next;
    return level;
  };
}

// A fictional household, not measured behaviour or a prediction of savings.
// Bedroom overnight, empty weekdays, weekend lunch and Friday/Saturday guests.
function occupancy(minute: number) {
  const d = Math.floor(minute / 1440);
  const h = (minute % 1440) / 60;
  const weekend = d === 0 || d === 6;
  const guests = d === 5 || d === 6;
  const pulse = (centre: number, width: number) => {
    const distance = Math.abs(h - centre);
    return Math.exp(-((Math.min(distance, 24 - distance) / width) ** 2));
  };
  const morning = pulse(weekend ? 9 : 7, 1);
  const dinner = pulse(19 + 0.3 * Math.sin(d), 1.65);
  return [
    510 + 500 * pulse(4, 3.55) + 60 * morning,
    490 + 360 * pulse(2, 4.4) + 465 * pulse(weekend ? 16 : 17, 1.15),
    465 + (guests ? 450 * dinner : 0),
    485 +
      440 * morning +
      (weekend ? 540 * pulse(13, 1.6) : 0) +
      (guests ? 935 : 550) * dinner,
    475 + 260 * morning + 120 * dinner,
    455 + 35 * dinner,
  ].map(Math.round);
}

const weekMinutes = 7 * 1440;
function localMinute(time: number) {
  const date = new Date(time);
  return date.getDay() * 1440 + date.getHours() * 60 + date.getMinutes();
}

// Warm up across Sunday midnight so pagination never resets hysteresis.
let schedule: { co2: number[]; level: number }[] | undefined;
function household(time: number) {
  if (!schedule) {
    const tick = demoDemand();
    schedule = [];
    for (let m = -360; m < weekMinutes; m++) {
      const co2 = occupancy((m + weekMinutes) % weekMinutes);
      const level = tick(Math.max(...co2), m);
      if (m >= 0) schedule.push({ co2, level });
    }
  }
  return schedule[localMinute(time)];
}

export function example(s: State, time: number): Point[] {
  const tick = demoDemand();
  const start = time - 3600000;
  for (let m = -360; m < 0; m++)
    tick(Math.max(...household(start + m * 60000).co2), m);
  const initial = household(start).co2;
  return Array.from({ length: 61 }, (_, i) => {
    const rooms = s.rooms.map((r) => {
      const wave = (x: number) =>
        Math.sin(x / 6 + r.room) * 0.09 +
        Math.cos(x / 3 + r.room) * 0.035 +
        Math.sin(x / 16) * 0.14;
      const delta = wave(i) - wave(60);
      // Transition from the weekly scenario to the dashboard readings.
      const from = initial[r.room - 1] ?? 500;
      const progress = i / 60;
      const blend = progress * progress * (3 - 2 * progress);
      return {
        ...r,
        rssi: r.rssi == null ? undefined : Math.round(r.rssi + delta * 23),
        co2: r.co2 == null ? null : Math.round(from + (r.co2 - from) * blend),
        temperature: r.temperature == null ? null : r.temperature + delta * 3,
        humidity:
          r.humidity == null ? null : Math.round(r.humidity + delta * 12),
        pm25:
          r.pm25 == null ? null : Math.max(0, Math.round(r.pm25 + delta * 10)),
      };
    });
    const peak = Math.max(0, ...rooms.map((r) => r.co2 ?? 0));
    const level = tick(peak, i);
    const outdoor =
      (s.outdoor ?? 4.5) - (60 - i) / 9 + Math.sin((60 - i) / 8) * 0.25;
    const { supply, extract, temperatures, preheat } = demoUnit(level, outdoor);
    return point(
      {
        ...s,
        rooms,
        peak,
        supply,
        extract,
        preheating: preheat > 0,
        outdoorHumidity: Math.round(
          demoOutdoorHumidity - (60 - i) / 9 + Math.sin((60 - i) / 7) * 2,
        ),
        outdoor,
      },
      time - (60 - i) * 60000,
      temperatures,
    );
  });
}

// Generate only the visible page. The live connection never uses synthetic data.
export const periods = ["hour", "day", "week", "month", "year"] as const;
export type Period = (typeof periods)[number];
const hour = 3600000,
  day = 24 * hour;

function earlier(anchor: number, period: Period, n: number) {
  if (period === "hour") return anchor - n * hour;
  const d = new Date(anchor);
  if (period === "day" || period === "week")
    d.setDate(d.getDate() - n * (period === "week" ? 7 : 1));
  else {
    const date = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() - n * (period === "year" ? 12 : 1));
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(date, last));
  }
  return d.getTime();
}

// Daily occupancy, short fluctuations and seasonal weather share a time base
// across pages. Long views sample less often to keep the SVG small.
function simulatedPoint(base: Point, time: number): Point {
  const age = (base.time - time) / day;
  const daily = age * 2 * Math.PI;
  const season = Math.sin(daily / 365.25);
  const outdoor =
    4.5 +
    10 * (1 - Math.cos(daily / 365.25)) -
    5 * Math.sin(daily) +
    3 * Math.sin(daily / 6.4) -
    4 * season;
  const profile = household(time);
  const rooms: Point["rooms"] = {};
  let peak = 0;
  for (const r of Object.values(base.rooms)) {
    const wave = Math.sin(daily + r.room) - Math.sin(r.room);
    const delta =
      0.16 * wave +
      0.07 * Math.sin(daily * 4 + r.room * age) +
      0.04 * Math.sin(daily / 6);
    const co2 = r.co2 == null ? null : (profile.co2[r.room - 1] ?? 500);
    peak = Math.max(peak, co2 ?? 0);
    rooms[r.room] = {
      ...r,
      rssi: r.rssi == null ? undefined : Math.round(r.rssi + delta * 23),
      co2,
      temperature:
        r.temperature == null
          ? null
          : r.temperature + delta * 3 + (outdoor - 4.5) * 0.1,
      humidity:
        r.humidity == null
          ? null
          : Math.round(r.humidity + delta * 15 + season * 6),
      pm25:
        r.pm25 == null ? null : Math.max(0, Math.round(r.pm25 + delta * 11)),
    };
  }
  const unit = demoUnit(profile.level, outdoor);
  return {
    time,
    rooms,
    peak,
    outdoor,
    outdoorHumidity: Math.round(
      78 + 10 * Math.sin(daily / 8) - 0.6 * (outdoor - 4.5),
    ),
    temperatures: unit.temperatures,
    supply: unit.supply,
    extract: unit.extract,
    preheating: unit.preheat > 0,
  };
}

export function demoPage(live: Point[], period: Period, page: number) {
  const base = live.at(-1)!;
  const limit = earlier(base.time, "year", 12);
  const end = earlier(base.time, period, page);
  const start = Math.max(limit, earlier(base.time, period, page + 1));
  const step = { hour: 60000, day: 600000, week: hour, month: hour, year: day }[
    period
  ];
  if (period === "hour" && page === 0)
    return { data: live, step, oldest: false };
  const data: Point[] = [];
  for (let t = start; t < end; t += step) {
    data.push(
      t >= live[0].time
        ? (live.find((p) => p.time >= t) ?? base)
        : simulatedPoint(base, t),
    );
  }
  data.push(
    page === 0
      ? base
      : end >= live[0].time
        ? live[0]
        : simulatedPoint(base, end),
  );
  return { data, step, oldest: start === limit };
}
