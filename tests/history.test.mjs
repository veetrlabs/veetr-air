import test from "node:test";
import assert from "node:assert/strict";
import { record, example, demoUnit } from "../pwa/history.ts";
const state = {
  peak: 900,
  rooms: [
    { room: 1, co2: 900 },
    { room: 2, co2: 500 },
  ],
};
test("Keep one current sample per five seconds and expire old readings", () => {
  let p = record([], state, 0);
  p = record(p, { peak: 0, rooms: [] }, 1000);
  assert.equal(p.length, 1);
  assert.equal(p[0].peak, null);
  assert.deepEqual(p[0].rooms, {});
  p = record(p, state, 6000);
  assert.equal(p[1].rooms[2].co2, 500);
  assert.equal(record(p, state, 3605001).length, 2);
});
test("Demo ends at the displayed readings", () => {
  const points = example(state, 3600000);
  assert.equal(points.length, 61);
  assert.equal(points.at(-1).rooms[1].co2, 900);
  for (const p of points)
    assert.equal(p.peak, Math.max(p.rooms[1].co2, p.rooms[2].co2));
});
test("All four sensor values, fan percentages and frost survive", () => {
  const room = { room: 1, co2: 620, temperature: 21.2, humidity: 43, pm25: 0 };
  const [p] = record(
    [],
    { ...state, rooms: [room], supply: 0, extract: 47, outdoor: -7.5 },
    123,
  );
  assert.deepEqual(p.rooms[1], room);
  assert.deepEqual([p.supply, p.extract, p.outdoor], [0, 47, -7.5]);
});
test("Demo excludes electric preheating from the heat recovered by the core", () => {
  const mild = demoUnit(2, 4.5);
  assert.deepEqual(mild.humidity, [78, 30, 49, 100]);
  assert.deepEqual(mild.temperatures, [4.5, 19, 21.5, 7]);
  assert.equal(mild.preheat, 0);
  const frost = demoUnit(2, -8);
  assert.deepEqual(frost.humidity, [78, 12, 49, 100]);
  assert.equal(frost.preheat, 8);
  assert.equal(frost.inlet, 0);
  const [, supply, extract, exhaust] = frost.temperatures;
  assert.equal(supply - frost.inlet, extract - exhaust);
  const efficiency = (supply - frost.inlet) / (extract - frost.inlet);
  assert.ok(Math.abs(efficiency - 14.5 / 17) < 1e-12);
  assert.ok(demoUnit(3, -8).rpm[0] > frost.rpm[0]);
});
test("Only the demo assumes preheating in frost", () => {
  const points = example(state, 3600000);
  assert.equal(points[0].preheating, true);
  assert.equal(points.at(-1).preheating, false);
  for (const p of points) assert.equal(p.preheating, p.temperatures[0] < 0);
  assert.equal(
    record([], { ...state, outdoor: -8 }, 0)[0].preheating,
    undefined,
  );
  assert.equal(
    record([], { ...state, outdoor: -8, preheating: false }, 0)[0].preheating,
    false,
  );
});

import { demoPage, periods } from "../pwa/history.ts";
test("Demo pages share endpoints and respect the twelve-year limit", () => {
  const live = example(state, Date.UTC(2028, 1, 29, 12));
  for (const unit of periods) {
    const current = demoPage(live, unit, 0);
    const previous = demoPage(live, unit, 1);
    assert.deepEqual(current.data.at(-1), live.at(-1));
    assert.deepEqual(previous.data.at(-1), current.data[0]);
    assert.ok(previous.data.every((p, i, a) => !i || p.time > a[i - 1].time));
  }
  assert.equal(demoPage(live, "year", 11).oldest, true);
  assert.equal(demoPage(live, "month", 143).oldest, true);
});

import { demoDemand } from "../pwa/history.ts";
test("Demand respects sustained CO2 thresholds and slower step-down", () => {
  const tick = demoDemand();
  assert.equal(tick(900, 0), 1);
  assert.equal(tick(899, 1), 1);
  assert.equal(tick(900, 2), 1);
  assert.equal(tick(900, 4), 2);
  assert.equal(tick(750, 14), 2);
  assert.equal(tick(1200, 15), 2);
  assert.equal(tick(1200, 17), 3);
  assert.equal(tick(1000, 27), 3);
  assert.equal(tick(999, 28), 3);
  assert.equal(tick(999, 38), 2);
  assert.equal(tick(749, 39), 2);
  assert.equal(tick(749, 49), 1);
});
test("Weekly demand follows a quiet weekday, occupied bedroom and evening visitors", () => {
  const rooms = [728, 1072, 682, 812, 622, 516].map((co2, i) => ({
    co2,
    room: i + 1,
  }));
  const live = example({ rooms }, new Date(2026, 0, 11, 12).getTime());
  const week = demoPage(live, "week", 0).data;
  const at = (date, hour) =>
    week.find((p) => p.time === new Date(2026, 0, date, hour).getTime());
  assert.equal(at(6, 12).supply, 28);
  assert.equal(at(6, 4).supply, 54);
  assert.equal(at(9, 19).supply, 93);
  assert.ok(at(9, 19).rooms[4].co2 >= 1200);
  assert.ok(at(6, 12).peak < 750);
  for (const p of week)
    assert.equal(p.peak, Math.max(...Object.values(p.rooms).map((r) => r.co2)));
});
