import test from "node:test";
import assert from "node:assert/strict";
import { pair, status, parseState, lines } from "../pwa/protocol.ts";
test("USB console and incomplete lines", () => {
  const received = [],
    feed = lines((s) => received.push(s));
  for (const part of [
    "thread 1 lan 0 rooms 2 mode 2 peak 956 requested 2 act",
    "ual 3 RAM 10240\r\npaired room 2\n",
  ])
    feed(new TextEncoder().encode(part));
  assert.equal(status(received[0]).peak, 956);
  assert.equal(status(received[1]), null);
  assert.equal(received[1], "paired room 2");
});
test("Commissioning arguments do not allow additional commands", () => {
  assert.equal(pair(10, true, "1234-567-8901"), "pair-button 10 12345678901");
  assert.equal(
    pair(1, false, "MT:0123456789012345678"),
    "pair 1 MT:0123456789012345678",
  );
  for (const x of ["MT:foo\nprobe", "https://air.veetr.org", "1234"])
    assert.throws(() => pair(1, false, x));
  assert.throws(() => pair(8192, false, "12345678901"));
});
test("Validate sensor stream", () => {
  const state = {
    mode: 2,
    thread: 1,
    lan: 0,
    peak: 0,
    level_raw: 0,
    requested: 1,
    rooms: [{ room: 1, co2: null, temperature: 21, humidity: null, pm25: 2 }],
  };
  assert.deepEqual(parseState(JSON.stringify(state)), state);
  state.rooms.push(state.rooms[0]);
  assert.throws(() => parseState(JSON.stringify(state)));
});

import { encodeLabel, parseLabel } from "../pwa/protocol.ts";
test("controller names use distinct slots and bounded UTF-8", () => {
  const value = "Dětský pokoj 🦊";
  for (const key of ["room 1", "button 1"]) {
    assert.deepEqual(parseLabel("label " + key + " " + encodeLabel(value)), {
      key,
      name: value,
    });
  }
  assert.throws(() => encodeLabel("a\nlisten"));
  assert.throws(() => encodeLabel("🦊".repeat(19)));
  for (const bad of ["ff", "0a", "01", "f", "aa".repeat(73)])
    assert.equal(parseLabel("label room 1 " + bad), undefined);
});
import { telemetry } from "../pwa/protocol.ts";
test("USB telemetry is scoped to one complete status batch", () => {
  const read = telemetry();
  const end =
    "thread 1 lan 1 rooms 1 mode 2 peak 620 requested 2 actual 3 RAM 5000";
  read("air 43 50 -5.5");
  read("reading 1 620 20.25 56.75 0");
  assert.deepEqual(read(end), {
    ...status(end),
    supply: 43,
    extract: 50,
    outdoor: -5.5,
    rooms: [
      { room: 1, co2: 620, temperature: 20.25, humidity: 56.75, pm25: 0 },
    ],
  });
  assert.deepEqual(read(end), status(end));
  read("air 43 50 -5.5");
  assert.deepEqual(read(end), status(end));
  read("air -1 -1 null");
  read("reading 1 null null null null");
  assert.equal(read(end).outdoor, null);
});
test("T1 alone never implies outdoor humidity", () => {
  const read = telemetry();
  const end =
    "thread 1 lan 1 rooms 0 mode 1 peak 0 requested 0 actual 3 RAM 5000";
  read("air 43 50 -5.5 81.5");
  assert.equal(read(end).outdoorHumidity, 81.5);
  read("air 43 50 -5.5");
  assert.equal(read(end).outdoorHumidity, undefined);
  read("air 43 50 -5.5 101");
  assert.equal(read(end).outdoorHumidity, undefined);
});
test("USB heater state belongs only to its own telemetry batch", () => {
  const read = telemetry();
  const end =
    "thread 1 lan 1 rooms 0 mode 1 peak 0 requested 0 actual 3 RAM 5000";
  for (const [line, expected] of [
    ["heater 1", true],
    ["heater 0", false],
    ["heater 2", undefined],
    ["", undefined],
  ]) {
    read("air 43 50 -5.5");
    read(line);
    assert.equal(read(end).preheating, expected);
  }
});

test("USB comfort readings and permissions are scoped to one batch", () => {
  const read = telemetry();
  const end =
    "thread 1 lan 0 rooms 0 mode 2 peak 0 requested 0 actual 3 RAM 1024";
  read("air 50 55 5");
  read("comfort 81 1");
  const state = read(end);
  assert.equal(state.comfort, 20.5);
  assert.equal(state.canSetComfort, true);
  for (const line of [
    "comfort 62 1",
    "comfort 97 1",
    "comfort 81 2",
    "comfort 80 1 extra",
    "",
  ]) {
    read("air 50 55 5");
    read(line);
    assert.equal(read(end).comfort, undefined);
  }
});
