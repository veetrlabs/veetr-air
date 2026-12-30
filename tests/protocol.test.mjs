import test from "node:test";
import assert from "node:assert/strict";
import { pair, status, parseState, lines } from "../src/protocol.ts";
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
