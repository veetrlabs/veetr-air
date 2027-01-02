import test from "node:test";
import assert from "node:assert/strict";
import { mergeMinutes, minuteReader, archiveCsv } from "../pwa/archive.ts";

test("Minute archive paginates, retries incomplete pages, preserves gaps and refreshes after sleep", (t) => {
  const queue = [];
  let archive;
  const receive = minuteReader(
    async (line) => queue.push(+line.split(" ")[1]),
    (a) => (archive = a),
  );
  let now = Math.floor(Date.now() / 60000);
  t.mock.method(Date, "now", () => now * 60000);
  const poll = () => receive("minutes v1 " + now * 60 + " 1");
  receive("minutes v1 0 1");
  assert.equal(archive.state, "loading");
  poll();
  const first = queue.shift();
  receive("minutes end " + first + " 1 1");
  assert.equal(queue[0], first);
  const missing = now - 67;
  function pump() {
    for (let n = 0; queue.length; n++) {
      assert.ok(n < 100);
      const m = queue.shift();
      for (let j = m; j < m + 32; j++)
        if (j !== missing)
          receive("minute " + j * 60 + " 760 -238 5100 75 -82");
      receive(
        "minutes end " +
          m +
          " " +
          (m <= missing && missing < m + 32 ? 31 : 32) +
          " 1",
      );
    }
  }
  pump();
  assert.equal(archive.state, "ready");
  assert.equal(archive.points.length, 2880);
  assert.equal(archive.points[0].time, (now - 2880) * 60000);
  assert.ok(!archive.points.some((p) => p.time === missing * 60000));
  assert.match(archiveCsv(archive.points), /Z,760,-2.38,51,7.5,-82/);
  poll();
  assert.equal(queue.length, 0);
  now += 120;
  poll();
  pump();
  assert.equal(archive.points.length, 2880);
  assert.equal(archive.points.at(-1).time, now * 60000);
  receive("minutes v1 0 0");
  assert.equal(archive.state, "error");
});
test("Fill gaps during sleep without duplicating live samples", () => {
  const pts = (times) => times.map((time) => ({ time }));
  assert.deepEqual(
    mergeMinutes(
      pts([0, 60000, 120000, 180000]),
      pts([59000, 63000, 181000]),
      10000,
    ),
    pts([59000, 63000, 120000, 181000]),
  );
});

test("Two independent sensors share a minute, preserve timestamps and gaps in CSV", (t) => {
  const queue = [];
  let archive;
  const receive = minuteReader(
    async (s) => queue.push(+s.split(" ")[1]),
    (a) => (archive = a),
  );
  const now = 30000000;
  t.mock.method(Date, "now", () => now * 60000);
  receive("minutes v1 " + now * 60 + " 1");
  while (queue.length) {
    const first = queue.shift();
    const latest = first === now - 31;
    if (latest) {
      receive("minute " + (now * 60 - 60) + " 978 2100 4000 12 -84 2");
      receive("minute " + (now * 60 + 2) + " 1100 2100 4000 12 -84 2");
      receive("minute " + now * 60 + " 793 2150 4200 13 -81");
    }
    receive("minutes end " + first + " " + (latest ? 3 : 0) + " 1");
  }
  assert.equal(archive.state, "ready");
  const [a, b] = archive.points;
  assert.equal(a.rooms[1], undefined);
  assert.equal(a.rooms[2].co2, 978);
  assert.equal(b.peak, 1100);
  assert.equal(b.rooms[1].co2, 793);
  const csv = archiveCsv(archive.points);
  assert.match(csv, /thread_dBm,sensor/);
  assert.ok(
    csv.includes(
      new Date(now * 60000 + 2000).toISOString() + ",1100,21,40,1.2,-84,2",
    ),
  );
});
