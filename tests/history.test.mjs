import test from "node:test";
import assert from "node:assert/strict";
import { record, example } from "../pwa/history.ts";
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
