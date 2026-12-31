import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

for (const source of [
  "firmware/air_client.py",
  "pcb/order/Veetr-Air.zip",
  "pcb/order/Veetr-Air-BOM.csv",
  "pcb/order/Veetr-Air-CPL.csv",
  "pcb/assembly-note.txt",
  "pcb/review/top.jpg",
  "enclosure/Air-SMA-full.stl",
  "enclosure/Air-SMA-test.stl",
]) {
  test(`Website download matches ${source}`, () => {
    const download = readFileSync(`public/build/${basename(source)}`);
    assert.ok(download.equals(readFileSync(source)));
  });
}
