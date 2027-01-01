import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    locale: "cs-CZ",
    timezoneId: "Europe/Prague",
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(5000);
  const image = Buffer.alloc(500, 1);
  const r = {
    profile: "C28-H4",
    version: 9,
    sha256: createHash("sha256").update(image).digest("hex"),
    size: image.length,
    signature: "b".repeat(96),
  };
  await p.route("**/firmware/latest.json", (route) =>
    route.fulfill({ json: [r] }),
  );
  await p.route("**/firmware/C28-H4-9.bin", (route) =>
    route.fulfill({ body: image }),
  );
  await p.goto("http://127.0.0.1:4173");
  await p.evaluate(() => {
    let installed = false;
    Object.defineProperty(navigator, "serial", {
      value: {
        requestPort: async () => {
          let push,
            offset = 0;
          return {
            open: async () => {},
            close: async () => {},
            readable: new ReadableStream({
              start(c) {
                push = (line) =>
                  c.enqueue(new TextEncoder().encode(line + "\n"));
              },
            }),
            writable: new WritableStream({
              write(chunk) {
                const cmd = new TextDecoder().decode(chunk).trim();
                if (cmd === "status")
                  push(
                    "info 0203000b0" +
                      (installed ? "9" : "8") +
                      "000000100e00000000000000080020\ncaps 1 16\nair -1 -1 null\nthread 1 lan 0 rooms 0 mode 0 peak 0 requested 0 actual 0 RAM 32768",
                  );
                if (cmd.startsWith("fw begin ")) push("fw next 0");
                if (cmd.startsWith("fw data ")) {
                  const parts = cmd.split(" ");
                  if (+parts[2] !== offset) throw Error();
                  offset += atob(parts[3]).length;
                  push("fw next " + offset);
                }
                if (cmd === "fw end" && offset === 500) {
                  installed = true;
                  push("fw reboot");
                }
              },
            }),
          };
        },
      },
    });
  });
  const connect = async () => {
    await p.getByText("Připojit", { exact: true }).click();
    await p.getByText("Připojit přes USB").click();
  };
  await connect();
  await p.getByText("Diagnostika a správa").click();
  await p.getByText("C28 v8", { exact: true }).waitFor();
  await p.getByText("Restart přes USB").waitFor();
  await p.getByText("Poslední restart").waitFor();
  const boot = Date.parse(
    await p.locator(".controllerInfo time").getAttribute("datetime"),
  );
  assert.ok(Math.abs(Date.now() - boot - 3600000) < 6000);
  const zone = p.locator(".controllerInfo time small");
  assert.equal(await zone.getAttribute("title"), "Europe/Prague");
  const offset = await p.evaluate(
    (ms) => -new Date(ms).getTimezoneOffset() / 60,
    boot,
  );
  assert.equal(await zone.innerText(), "UTC+" + offset);
  await p.getByText("32 / 128 KiB").waitFor();
  await p.getByText("Záznam pro podporu").click();
  assert.match(await p.locator(".supportLog pre").innerText(), /reset=11/);
  assert.equal(await p.locator(".supportLog button").count(), 1);
  const download = p.waitForEvent("download");
  await p.getByText("Stáhnout záznam").click();
  assert.equal((await download).suggestedFilename(), "veetr-air-log.txt");
  p.once("dialog", (d) => d.accept());
  await p.getByText("Aktualizovat přes USB").click();
  await p.getByText(/Přenos dokončen/).waitFor();
  await connect();
  await p.getByText(/Centrála potvrdila nový firmware/).waitFor();
  console.log(
    "Simulated offline controller, USB update, reboot, diagnostic export OK",
  );
} finally {
  await browser.close();
}
