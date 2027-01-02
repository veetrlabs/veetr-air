import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
let saved = "";
try {
  for (const first of [true, false]) {
    const page = await browser.newPage({ locale: "cs-CZ" });
    page.setDefaultTimeout(4000);
    await page.goto(process.env.AIR_URL || "http://127.0.0.1:4173");
    await page.evaluate((stored) => {
      Object.defineProperty(navigator, "bluetooth", {
        value: undefined,
        configurable: true,
      });
      let count = 0;
      Object.defineProperty(navigator, "serial", {
        value: {
          requestPort: async () => {
            if(window.cancelPort)throw new DOMException("Cancelled","NotFoundError");
            const legacy = count++ > 0;
            window.commands = [];
            let comfort = 80;
            let push,
              mask = 0;
            return {
              open: async () => {},
              close: async () => {
                window.usbClosed = true;
              },
              readable: new ReadableStream({
                start(c) {
                  push = (s) => c.enqueue(new TextEncoder().encode(s + "\n"));
                },
              }),
              writable: new WritableStream({
                write(chunk) {
                  const cmd = new TextDecoder().decode(chunk).trim();
                  window.commands.push(cmd);
                  if (count === 3) {
                    if (cmd === "ble-pin")
                      push(
                        window.confirmed
                          ? "BLE paired"
                          : window.askPin
                            ? "BLE 123456"
                            : "BLE waiting",
                      );
                    if (cmd === "tags 010000") push("tags 01ffff0000");
                    if (cmd === "tags 010100") push("tags 01000007004142430958595a");
                    if (cmd === "tags 010200") push("tags 00");
                    if (cmd === "status") {
                      setTimeout(() => push("tags v1"), 100);
                      push(
                        "info 0102000108000000100e00000000000000000100\ncaps 1 1\nair -1 -1 null\nreading 1 851 25.65 44.25 8\nlink 1 1858 -77\nthread 1 lan 0 rooms 1 mode 0 peak 851 requested 1 actual 0 RAM 33836",
                      );
                    }
                    return;
                  }
                  if (!legacy) {
                    if (cmd === "ble-pair") window.pairing = true;
                    if (cmd === "ble-cancel") window.pairing = false;
                    if (cmd === "ble-pin") {
                      if (window.pairing && !window.passkey)
                        push("BLE waiting");
                      window.pinRequests = (window.pinRequests || 0) + 1;
                      if (window.passkey) push("BLE " + window.passkey);
                    }
                    if (cmd === "api list")
                      push("api state " + mask + " " + "a".repeat(64) + " 0 rotate");
                    if (cmd === "api control 1") {
                      mask = 1;
                      push("api created 1 " + "b".repeat(64));
                    }
                    if(cmd==="api rotate 1")push("api created 1 "+"c".repeat(64));
                    if (cmd === "api revoke 1") {
                      mask = 0;
                      push("api revoked 1");
                    }
                    window.dropThread = () =>
                      push(
                        "air -1 -1 null\nreading 1 700 20 50 2\nlink 1 60000 -69\nthread 0 lan 0 rooms 1 mode 0 peak 700 requested 1 actual 0 RAM 50000",
                      );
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
                      "caps 1 127\nair 50 52 5\ncomfort " +
                        comfort +
                        " 1\nreading 1 700 20 50 2\nlink 1 5000 -69\nthread 1 lan 1 rooms 1 mode 2 peak 700 requested 1 actual 2 RAM 50000\npair/unpair 120s",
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
        await page.locator(".roomLink").getByText("-69 dBm").waitFor();
        await page
          .locator(".roomLink")
          .getByText(/Poslední měření/)
          .waitFor();
        await page
          .locator(".airChart")
          .getByText(/Síla signálu Thread/)
          .first()
          .waitFor();
        const control = page.locator(".comfort");
        await control.locator("select").selectOption("19.5");
        await control.getByRole("button").click();
        await control.getByText(/Nastaveno · 19,5/).waitFor();
        assert.equal(
          await page.evaluate(() => window.comfortCommand),
          "comfort 79",
        );
        await page.locator(".threadRoute").getByText("Thread · připojeno").waitFor();
        await page.evaluate(() => window.dropThread());
        await page.locator(".threadRoute").getByText("Thread · odpojeno").waitFor();
        await page.getByText("Spojení s čidlem přerušeno").waitFor();
        assert.doesNotMatch(await page.locator(".room").innerText(), /700|-69/);
      }
    };
    await connect();
    assert.equal(await page.getByText("Baterie Thumbtrolleru").count(), 0);
    await page.locator(".controllerCard").waitFor();
    if (first) {
      const pin = page.locator(".pairingPin");
      const show = pin.getByRole("button", { name: "Spustit párování" });
      assert.equal(await page.evaluate(() => window.pinRequests), undefined);
      await page.locator(".routeChip").click();
      await show.click();
      await pin.getByText(/do 2 minut/i).waitFor();
      await page.evaluate(() => (window.passkey = "345678"));
      await pin.getByText("345678").waitFor();
      assert.ok(
        !(await page.evaluate(() =>
          JSON.stringify([localStorage, sessionStorage]).includes("345678"),
        )),
      );
      await page.evaluate(() => (window.passkey = ""));
      await pin.locator("code").waitFor({ state: "detached" });
      assert.equal(await pin.locator("code").count(), 0);
      await page.evaluate(() => (window.passkey = "456789"));
      await page.locator(".routeChip").click();
      await show.click();
      await pin.getByText("456789").waitFor();
      await page.evaluate(() =>
        document.dispatchEvent(new Event("visibilitychange")),
      );
      await pin.locator("code").waitFor({ state: "detached" });
      assert.equal(await pin.locator("code").count(), 0);
      await page.getByText("Přidat zařízení").click();
      await page.getByPlaceholder("Čidlo 1").fill("Podkroví");
      await page.locator("input[type=password]").fill("12345678901");
      await page.getByText("Spárovat přes USB").click();
    }
    await page.locator(".sensorCards").getByText("Podkroví").waitFor();
    if (!first) {
      await page.locator(".controllerInfo > .apiPanel > summary").click();
      const keys = page.locator(".apiKeys");
      await keys.getByRole("checkbox").check();
      await keys.getByText("Vytvořit klíč").click();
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
        { slot: 1, fingerprint: "a".repeat(64), token: "b".repeat(64) },
      );
      await keys.getByText("Skrýt").click();
      await keys.getByText("Ovládání",{exact:true}).waitFor();
      assert.equal(await keys.getByText("b".repeat(64)).count(), 0);
      await page.evaluate(() => window.armKeys());
      page.once("dialog", (dialog) => dialog.accept());
      await keys.getByText("Vygenerovat nový klíč").click();
      await keys.getByText("c".repeat(64)).waitFor();
      await keys.getByText("Skrýt").click();
      await keys.getByText("Ovládání",{exact:true}).waitFor();
      await page.evaluate(() => window.armKeys());
      page.once("dialog", dialog=>dialog.accept());
      await keys.getByText("Odvolat").click();
      await keys.getByText("Vytvořit klíč").waitFor();
    }
    if (first) saved = await page.evaluate(() => window.saved);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("air.names")),
      null,
    );
    await page.getByText("Odpojit", { exact: true }).click();
    await connect();
    await page.locator(".controllerCard").waitFor();
    assert.equal(await page.getByText(/Podkroví/).count(), 0);
    await page.getByText("Odpojit", { exact: true }).click();
    await connect();
    await page.locator(".deviceRoute .routeChip").waitFor();
    await page.locator(".sensorCards").getByText("-77 dBm").waitFor();
    assert.doesNotMatch(
      await page.locator(".deviceList .deviceRoute").innerText(),
      /Thread/,
    );
    const info=page.locator(".controllerInfo");
    await info.getByText("Thumbtroller v8", { exact: true }).waitFor();
    assert.equal(await info.getByText("Hardware", { exact: true }).count(), 0);
    await info.getByText("01:00:00").waitFor();
    await info.getByText(/Thumbtroller se aktualizuje/).waitFor();
    assert.equal(await info.getByText("Baterie Thumbtrolleru").count(), 1);
    assert.equal(await page.locator(".apiKeys").count(), 0);
    assert.doesNotMatch(
      await page.locator("main").innerText(),
      /Ethernet|Názvy|Přidat zařízení/,
    );
    await page.locator("nav").getByText("Přehled").click();
    await page.locator(".room").getByText("-77 dBm").waitFor();
    assert.equal(await page.locator(".vent").count(), 0);
    await page.locator(".sensorCards h3").filter({ hasText: "ABC" }).waitFor();
    await page.locator(".filters").getByText("XYZ").waitFor();
    assert.deepEqual(await page.evaluate(() => [...new Set(window.commands)]), [
      "status", "tags 010000", "tags 010100", "tags 010200",
    ]);
    await page.locator("nav").getByText("Dokumentace").click();
    await page.evaluate(() => {
      window.usbClosed = false;
      window.connects = window.choices = 0;
      const device = new EventTarget();
      device.id = "test";
      device.name = "VeetrAir";
      const server = {
        connected: true,
        getPrimaryService: async () => {
          window.discovery = window.connects;
          return {
            getCharacteristic: async () => ({
              readValue: async () => {
                if (!window.bonded) {
                  window.readBeforePin = !!window.askPin;
                  window.delay = performance.now() - window.connectedAt;
                  window.earlyClose = window.usbClosed;
                }
                const bytes = new Uint8Array(20);
                bytes[0] = 1;
                bytes[2] = 1;
                bytes[18] = 129;
                return new DataView(bytes.buffer);
              },
            }),
          };
        },
      };
      device.gatt = {
        connect: async () => {
          window.connects++;
          window.connectedAt = performance.now();
          if (!window.bonded && !window.confirmed) window.askPin = true;
          return server;
        },
        disconnect: () =>
          device.dispatchEvent(new Event("gattserverdisconnected")),
      };
      Object.defineProperty(navigator, "bluetooth", {
        value: {
          getDevices: async () => (window.bonded ? [device] : []),
          requestDevice: async () => {
            window.choices++;
            if (window.bonded) throw Error("unexpected chooser");
            if (window.defer)
              await new Promise((resolve) => (window.releaseChooser = resolve));
            return device;
          },
        },
      });
    });

    await page.locator("nav").getByText("Přehled").click();
    if (first) {
      await page.setViewportSize({ width: 375, height: 800 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await page.setViewportSize({ width: 858, height: 900 });
      if (process.env.AIR_CAPTURE)
        await page
          .locator(".deviceList")
          .screenshot({ path: process.env.AIR_CAPTURE });
      await page.evaluate(() => (window.defer = true));
      const pairing = page.locator(".pairingPin");
      assert.equal(await pairing.locator("details, summary").count(), 0);
      assert.equal(await pairing.locator("button").count(), 1);
      await page.locator(".routeChip").click();
      await pairing.getByText("Přepnout na Bluetooth").click();
      await pairing.getByText(/V okně Bluetooth vyberte/).waitFor();
      assert.equal(await pairing.locator("details, summary").count(), 0);
      assert.equal(await pairing.locator("button").count(), 1);
      await pairing.getByText("Zrušit").click();
      await page.evaluate(() => {
        window.defer = false;
        window.releaseChooser();
      });
      await page.locator(".routeChip").click();
      await pairing
        .getByText("Přepnout na Bluetooth", { exact: true })
        .waitFor();
      assert.equal(
        await page.evaluate(() => !!window.askPin || window.usbClosed),
        false,
      );

      await page.getByText("Přepnout na Bluetooth").click();
      await page.locator(".pairingPin code").getByText("123456").waitFor();
      assert.equal(await page.evaluate(() => window.usbClosed), false);
      await page.waitForTimeout(2100);
      assert.equal(await page.evaluate(() => window.readBeforePin), undefined);
      await page.evaluate(() => {
        window.askPin = false;
        window.confirmed = true;
      });
      await pairing.getByText(/Spárováno/).waitFor();
      assert.equal(await page.evaluate(() => window.usbClosed), false);
    } else {
      await page.evaluate(() => (window.bonded = true));
      await page.locator("nav").getByText("Dokumentace").click();
      await page.locator("nav").getByText("Přehled").click();

      await page.locator(".routeChip").click();
      await page.getByText("Přepnout na Bluetooth", { exact: true }).click();
      assert.equal(
        await page.evaluate(() =>
          window.commands.some((cmd) => cmd.startsWith("ble-")),
        ),
        false,
      );
    }
    await page
      .getByText("Veetr Air · BLE", { exact: true })
      .waitFor({ timeout: 7000 });
    assert.deepEqual(
      await page.evaluate(() => [
        window.choices,
        window.connects,
        window.discovery,
      ]),
      first ? [2, 2, 2] : [0, 1, 1],
    );
    if (first)
      assert.equal(
        await page.evaluate(() => !window.earlyClose && window.delay >= 1950),
        true,
      );
    await page.waitForFunction(() => window.usbClosed);
    assert.equal(await page.locator(".pairingPin").count(), 0);
    await page.evaluate(()=>window.cancelPort=true);
    await page.locator(".routeChip").click();
    await page.getByText("Přepnout na USB").click();
    await page.getByText("Veetr Air · BLE",{exact:true}).waitFor();
    await page.evaluate(()=>window.cancelPort=false);
    await page.locator(".routeChip").click();
    await page.getByText("Přepnout na USB").click();
    await page.getByText("Veetr Air · USB",{exact:true}).waitFor();
    await page.close();
  }
  console.log("Mock USB pairing, fresh browser and legacy controller OK");
} finally {
  await browser.close();
}
