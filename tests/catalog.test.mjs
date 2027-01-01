import { test } from "node:test";
import assert from "node:assert/strict";
import { writeProfile, readCatalog, unit } from "../pwa/catalog.ts";
test("unit model survives chunked storage separately from name and tags", async () => {
  for (const model of ["ca180", "", undefined]) {
    let bytes = [];
    const profile = { model, name: "Větrání", tags: ["Podkroví", "Dům"] };
    await writeProfile(
      async (req) => {
        bytes.push(...req.slice(5));
        return Uint8Array.of(2, bytes.length);
      },
      unit,
      profile,
    );
    const data = await readCatalog(async ([, index, offset]) =>
      index
        ? Uint8Array.of(0)
        : Uint8Array.of(
            1,
            254,
            255,
            bytes.length,
            offset,
            ...bytes.slice(offset, offset + 15),
          ),
    );
    assert.deepEqual(data[unit], profile);
  }
});
