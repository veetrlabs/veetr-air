import test from "node:test";
import assert from "node:assert/strict";
import { diagnostics } from "../pwa/diagnostics.ts";
import { manifest, transfer } from "../pwa/release.ts";
test("support log keeps a limited list of technical events, no raw device data", () => {
  const j = diagnostics();
  const state = {
    thread: 1,
    lan: 1,
    rooms: [
      { room: 1, co2: 987, rssi: -88, name: "private-room", tags: ["family"] },
    ],
    info: {
      ip: "192.168.1.1",
      model: "C28",
      version: 8,
      uptime: 10,
      heap: 512,
      reason: 11,
      flags: 0,
    },
    token: "secret",
  };
  j.snapshot(state);
  j.snapshot(state);
  j.snapshot({ ...state, thread: 0 });
  assert.equal(j.text().split("\n").length, 2);
  assert.doesNotMatch(j.text(), /secret|192\.168|private-room|family|co2=/);
  for (let i = 0; i < 130; i++) j.event("lost");
  assert.equal(j.text().split("\n").length, 120);
  for (const line of j.text().split("\n"))
    assert.ok(Number.isFinite(Date.parse(line.split(" ")[0])));
});
test("release targets and USB transfer framing", async () => {
  const r = {
    profile: "C28-H4",
    version: 9,
    sha256: "a".repeat(64),
    signature: "b".repeat(96),
    size: 365,
  };
  assert.deepEqual(manifest([r], r.profile), r);
  for (const profile of ["Thumbtroller", "C28-H8"])
    assert.throws(() => manifest([r], profile));
  assert.throws(() => manifest([{ ...r, signature: "a\nstatus" }], r.profile));
  const writes = [];
  await transfer(
    r,
    new Uint8Array(365),
    (line, expected) => {
      assert.ok(line.length < 272);
      writes.push(expected);
    },
    () => {},
  );
  assert.deepEqual(writes, [
    "fw next 0",
    "fw next 180",
    "fw next 360",
    "fw next 365",
    "fw reboot",
  ]);
  await assert.rejects(
    transfer(
      r,
      new Uint8Array(365),
      async () => {
        throw Error("rejected");
      },
      () => {},
    ),
  );
});
