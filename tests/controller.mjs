import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
let saved = "";
try {
  for (const first of [true, false]) {
    const page = await browser.newPage({ locale: "cs-CZ" });
    page.setDefaultTimeout(4000);
    await page.goto("http://127.0.0.1:4173");
    await page.evaluate((stored) => {
      let count = 0;
      Object.defineProperty(navigator, "serial", {
        value: {
          requestPort: async () => {
            const legacy = count++ > 0;
            let comfort = 80;
            let push,
              mask = 0;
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
                  if (!legacy) {
                    if (cmd === "ble-pin") {
                      window.pinRequests = (window.pinRequests || 0) + 1;
                      if (window.passkey) push("BLE " + window.passkey);
                    }
                    if (cmd === "api list")
                      push("api state " + mask + " " + "a".repeat(64) + " 0");
                    if (cmd === "api control 2") {
                      mask = 2;
                      push("api created 2 " + "b".repeat(64));
                    }
                    if (cmd === "api revoke 2") {
                      mask = 0;
                      push("api revoked 2");
                    }
                    window.armKeys = () => push("pair/unpair 120s");
                  }
                  if (
                    !legacy &&
                    (cmd === "status" || cmd.startsWith("comfort "))
                  ) {
                    if (cmd.startsWith("comfort ")) {
                      window.comfortCommand = cmd;
                      comfort = Number(cmd.split(" ")[1]);
                    }
                    push(
                      "air 50 52 5\ncomfort " +
                        comfort +
                        " 1\nreading 1 700 20 50 2\nthread 1 lan 1 rooms 1 mode 2 peak 700 requested 1 actual 2 RAM 50000\npair/unpair 120s",
                    );
                  } else if (cmd === "status")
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
    let connections = 0;
    const connect = async () => {
      await page.getByText("Připojit", { exact: true }).click();
      await page.getByText("Připojit přes USB").click();
      if (!connections++) {
        const control = page.locator(".comfort");
        await control.locator("select").selectOption("19.5");
        await control.getByRole("button").click();
        await control.getByText(/Nastaveno · 19,5/).waitFor();
        assert.equal(
          await page.evaluate(() => window.comfortCommand),
          "comfort 79",
        );
      }
      await page.locator("nav").getByText("Zařízení").click();
    };
    await connect();
    await page.getByText(/uložené v centrále/).waitFor();
    if (first) {
      const pin = page.locator(".pairingPin");
      const show = pin.getByText("Zobrazit párovací PIN");
      assert.equal(await page.evaluate(() => window.pinRequests), undefined);
      await show.click();
      await pin.getByText(/PIN není k dispozici/).waitFor();
      await page.evaluate(() => (window.passkey = "345678"));
      await show.click();
      await pin.getByText("345678").waitFor();
      assert.ok(
        !(await page.evaluate(() =>
          JSON.stringify([localStorage, sessionStorage]).includes("345678"),
        )),
      );
      await page.evaluate(() => (window.passkey = ""));
      await show.waitFor();
      assert.equal(await pin.locator("code").count(), 0);
      await page.evaluate(() => (window.passkey = "456789"));
      await show.click();
      await pin.getByText("456789").waitFor();
      await page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
      await show.waitFor();
      assert.equal(await pin.locator("code").count(), 0);
      await page.getByText("Přidat zařízení").click();
      await page.getByPlaceholder("Ložnice").fill("Podkroví");
      await page.locator("input[type=password]").fill("12345678901");
      await page.getByText("Spárovat přes USB").click();
    }
    await page.getByText("Čidlo 1 · Podkroví").waitFor();
    if (!first) {
      const keys = page.locator(".apiKeys");
      await keys.getByRole("checkbox").check();
      await keys.getByText("Vytvořit").nth(1).click();
      await keys.getByText("b".repeat(64)).waitFor();
      assert.ok(
        !(await page.evaluate(() => JSON.stringify(localStorage))).includes(
          "b".repeat(64),
        ),
      );
      const download = page.waitForEvent("download");
      await keys.getByText(/Uložit veetr-air/).click();
      const file = await import("node:fs/promises");
      assert.deepEqual(
        JSON.parse(await file.readFile(await (await download).path(), "utf8")),
        { slot: 2, fingerprint: "a".repeat(64), token: "b".repeat(64) },
      );
      await keys.getByText("Skrýt").click();
      await keys.getByText("Klíč 2 · Ovládání").waitFor();
      assert.equal(await keys.getByText("b".repeat(64)).count(), 0);
      await page.evaluate(() => window.armKeys());
      page.once("dialog", (dialog) => dialog.accept());
      await keys.getByText("Odvolat").click();
      await keys.getByText("Klíč 2 · Volný").waitFor();
    }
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
