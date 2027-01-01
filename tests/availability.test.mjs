import test from "node:test";
import assert from "node:assert/strict";
import { monitor, reporting } from "../pwa/availability.ts";
import { health } from "../pwa/protocol.ts";
import {
  parseSettings,
  exportSettings,
  hub,
  unit,
  sameType,
  buttonBase,
} from "../pwa/catalog.ts";
test("reporting gaps exclude unobserved time and a single outage counts once", () => {
  const m = monitor();
  const online = {
    thread: 1,
    rooms: [{ co2: 600 }, { co2: 777 }],
    info: { uptime: 5, heap: 100 },
  };
  const partial = {
    ...online,
    rooms: [{ co2: 600 }, { co2: null }],
    info: { uptime: 6, heap: 90 },
  };
  assert.equal(reporting({ ...online, thread: 0 }), 0);
  m.observe(online, 0);
  m.observe(partial, 5000);
  m.observe(partial, 10000);
  m.observe({ ...online, info: { uptime: 8, heap: 120 } }, 15000);
  m.observe(partial, 50000);
  assert.deepEqual(m.summary(50000), {
    seconds: 15,
    percent: 100 / 3,
    drops: 1,
    minHeap: 90,
  });
  m.gap();
  m.observe(online, 51000);
  assert.equal(m.summary(51000).seconds, 15);
  assert.equal(m.summary(51000 + 86400000).seconds, 0);
});
test("health data cannot report more good intervals than samples", () => {
  const v = new DataView(Uint32Array.of(1, 100, 95, 2, 18888).buffer);
  assert.deepEqual(health(v), {
    samples: 100,
    good: 95,
    drops: 2,
    minHeap: 18888,
  });
  v.setUint32(8, 101, true);
  assert.equal(health(v), undefined);
});
test("backup contains only portable fields and validates imported slots", () => {
  const file = exportSettings([hub, unit, 0], (id) => ({
    name: "A",
    model: "ca180",
    tags: ["Tag"],
    token: "secret",
  }));
  assert.ok(!file.includes("secret"));
  assert.equal(parseSettings(file)[unit].model, "ca180");
  assert.equal(sameType(1, buttonBase), false);
  assert.equal(sameType(hub, unit), false);
  assert.equal(sameType(1, 3), true);
  const invalid = JSON.parse(file);
  invalid.devices.push(invalid.devices[0]);
  assert.throws(() => parseSettings(JSON.stringify(invalid)));
  assert.throws(() => parseSettings(file.replace("Tag", "x".repeat(300))));
});
