import test from "node:test";
import assert from "node:assert/strict";
import {
  supports,
  bleHeader,
  pair,
  status,
  telemetry,
  lines,
} from "../pwa/protocol.ts";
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
test("USB rejects duplicate rooms in a complete batch", () => {
  const read = telemetry();
  read("air -1 -1 null");
  read("reading 1 null 21 null 2");
  read("reading 1 null 21 null 2");
  assert.deepEqual(
    read("thread 1 lan 0 rooms 2 mode 2 peak 0 requested 1 actual 0 RAM 10240")
      .rooms,
    [],
  );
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
test("USB signal belongs to its room and cannot leak into subsequent polls", () => {
  const read = telemetry();
  const status =
    "thread 1 lan 0 rooms 2 mode 0 peak 700 requested 1 actual 0 RAM 30000";
  const start = Date.now();
  read("air -1 -1 null");
  read("reading 1 700 21 51 3");
  read("link 1 12500 -65");
  read("reading 2 null null null null");
  read("link 2 194000 127");
  const [a, b] = read(status).rooms;
  assert.equal(a.rssi, -65);
  assert.ok(
    a.measuredAt >= start - 12500 && a.measuredAt <= Date.now() - 12500,
  );
  assert.equal(b.rssi, undefined);
  read("air -1 -1 null");
  read("reading 1 700 21 51 3");
  read("link 2 0 -50");
  read("reading 2 null null null null");
  assert.ok(
    read(status).rooms.every((r) => r.rssi == null && r.measuredAt == null),
  );
});

test("Capabilities are scoped to a connection and unknown versions disable optional commands", () => {
  const line =
    "thread 1 lan 0 rooms 1 mode 0 peak 851 requested 1 actual 0 RAM 33836";
  const read = telemetry();
  read("caps 1 1");
  assert.equal(supports(read(line), "blePair"), true);
  assert.equal(supports(read(line), "apiKeys"), false);
  assert.equal(supports(telemetry()(line), "apiKeys"), true);
  read("caps 2 127");
  assert.equal(supports(read(line), "apiKeys"), false);
  const frame = new DataView(new ArrayBuffer(20));
  frame.setUint8(0, 1);
  frame.setUint8(18, 129);
  const { state } = bleHeader(frame);
  assert.equal(state.comfort, undefined);
  assert.equal(supports(state, "ventilation"), false);
  assert.equal(supports(state, "ethernet"), false);
});
test("USB diagnostic information is limited to one valid snapshot", () => {
  const parse = telemetry();
  const line =
    "thread 1 lan 1 rooms 0 mode 0 peak 0 requested 0 actual 0 RAM 42000";
  parse("info 0101010308000000100e0000c0a8010200000100");
  assert.deepEqual(parse(line).info, {
    model: "C28",
    flags: 1,
    reason: 3,
    version: 8,
    uptime: 3600,
    ip: "192.168.1.2",
    heap: 65536,
  });
  assert.equal(parse(line).info, undefined);
  for (const hex of ["ffff", "ff".repeat(20), "01" + "00".repeat(19)]) {
    parse("info " + hex);
    assert.equal(parse(line).info, undefined);
  }
});
test("v2 device diagnostic packet identifies layout and both heap values", () => {
  const read = telemetry();
  read("info 0204000b08000000100e0000c0a8010200080020");
  const state = read(
    "thread 1 lan 1 rooms 0 mode 0 peak 0 requested 0 actual 0 RAM 32768",
  );
  assert.equal(state.info.heap, 32768);
  assert.equal(state.info.total, 131072);
  assert.equal(state.info.profile, "C28-H8");
  assert.equal(state.info.reason, 11);
});
