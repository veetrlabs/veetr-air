import test from "node:test";
import assert from "node:assert/strict";
import { bleHeader, bleRoom, boostCommand } from "../pwa/protocol.ts";
const frame = (...args) => {
  const a = new Uint8Array(20);
  a.set(args);
  return new DataView(a.buffer);
};
test("BLE v1 firmware vectors, missing samples and negative temperatures", () => {
  const { state, count } = bleHeader(
    frame(1, 2, 1, 0, 1, 3, 32, 3, 1, 0, 54, 57, 162, 254, 132, 3, 1),
  );
  assert.equal(count, 1);
  assert.deepEqual(state, {
    thread: 1,
    lan: 0,
    rooms: [],
    peak: 800,
    mode: 2,
    requested: 1,
    level_raw: 3,
    buttons: 0,
    supply: 54,
    extract: 57,
    outdoor: -3.5,
    boostSeconds: 900,
    canControl: true,
  });
  assert.deepEqual(bleRoom(frame(5, 0, 32, 3, 77, 8, 224, 21, 255, 255), 0), {
    room: 5,
    co2: 800,
    temperature: 21.25,
    humidity: 56,
    pm25: null,
  });
  assert.deepEqual(bleRoom(frame(9, 0, 0, 0, 0, 128, 255, 255, 0, 0), 5), {
    room: 9,
    co2: null,
    temperature: null,
    humidity: null,
    pm25: 0,
  });
});
test("BLE rejects malformed frames, duplicate rooms and unsafe durations", () => {
  for (const v of [
    frame(2),
    frame(1, 3),
    new DataView(new ArrayBuffer(19)),
    frame(1, 2, 1, 0, 1, 3, 0, 0, 91),
  ])
    assert.throws(() => bleHeader(v));
  assert.throws(() => bleRoom(frame(1), 1));
  for (const m of [0, 15, 30, 60])
    assert.deepEqual([...boostCommand(m)], [1, m]);
  for (const m of [1, -1, 90, NaN, 15.2, 256])
    assert.throws(() => boostCommand(m));
});
test("BLE heater flag distinguishes off, on and unavailable", () => {
  const header = frame(1);
  for (const [flag, expected] of [
    [0, undefined],
    [1, false],
    [2, true],
    [3, undefined],
  ]) {
    header.setUint8(17, flag);
    assert.equal(bleHeader(header).state.preheating, expected);
  }
});
