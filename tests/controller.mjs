import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
let saved = "";
try {
  for (const first of [true, false]) {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    await page.goto("http://127.0.0.1:4173");
    await page.evaluate((stored) => {
      let count = 0;
      Object.defineProperty(navigator, "serial", {
        value: {
          requestPort: async () => {
            const legacy = count++ > 0;
            let push;
            return {
              open: async () => {},
              close: async () => {},
              readable: new ReadableStream({
                start(c) {
                  push = (s) => c.enqueue(new TextEncoder().encode(s + "\n"));
                },
              }),
              writable: new WritableStream({
                write(chunk) {
                  const cmd = new TextDecoder().decode(chunk).trim();
                  if (cmd === "status")
                    push(
                      "thread 1 lan 1 rooms 1 mode 0 peak 700 requested 1 actual 1 RAM 50000\npair/unpair 120s",
                    );
                  if (cmd === "labels" && !legacy) {
                    push("labels begin");
                    if (stored) push("label room 1 " + stored);
                    push("labels end");
                  }
                  if (cmd.startsWith("pair 1 ")) {
                    window.saved = stored = cmd.split(" ")[3];
                    push("paired room 1");
                  }
                },
              }),
            };
          },
        },
      });
    }, saved);
    const connect = async () => {
      await page.getByText("Připojit", { exact: true }).click();
      await page.getByText("Připojit přes USB").click();
      await page.locator("nav").getByText("Zařízení").click();
    };
    await connect();
    await page.getByText(/uložené v centrále/).waitFor();
    if (first) {
      await page.getByText("Přidat zařízení").click();
      await page.getByPlaceholder("Ložnice").fill("Podkroví");
      await page.locator("input[type=password]").fill("12345678901");
      await page.getByText("Spárovat přes USB").click();
    }
    await page.getByText("Čidlo 1 · Podkroví").waitFor();
    if (first) saved = await page.evaluate(() => window.saved);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("air.names")),
      null,
    );
    await page.getByText("Odpojit", { exact: true }).click();
    await connect();
    await page.getByText(/Názvy nejsou dostupné/).waitFor();
    assert.equal(await page.getByText(/Podkroví/).count(), 0);
    await page.close();
  }
  console.log("Mock USB pairing, fresh browser and legacy controller OK");
} finally {
  await browser.close();
}
