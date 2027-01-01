import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ locale: "cs-CZ" });
  p.setDefaultTimeout(4500);
  await p.addInitScript(() => {
    const uuid = (n) => "3bb4610" + n + "-9b26-48d0-81de-f4244bea2071";
    const frame = (...args) => {
      const a = new Uint8Array(20);
      a.set(args);
      return new DataView(a.buffer);
    };
    let seconds = 0,
      comfort = 80;
    window.writes = [];
    const chars = {
      [uuid(1)]: {
        readValue: async () =>
          frame(
            1,
            2,
            1,
            0,
            1,
            3,
            32,
            3,
            1,
            0,
            54,
            57,
            162,
            254,
            seconds % 256,
            seconds >> 8,
            1,
            0,
            comfort,
            1,
          ),
      },
      [uuid(2)]: {
        writeValueWithResponse: async (b) => {
          window.writes.push([...b]);
          if (b[1] === 60) throw new DOMException("refused");
          if (b[0] === 2) {
            if (b[1] === 82) throw new DOMException("refused");
            if (b[1] !== 83) comfort = b[1];
            return;
          }
          seconds = b[1] * 60;
        },
      },
      [uuid(3)]: {
        readValue: async () => frame(5, 0, 32, 3, 77, 8, 224, 21, 255, 255),
      },
    };
    const device = new EventTarget();
    device.name = "VeetrAir";
    device.id = "test-handle";
    window.connects = 0;
    window.reads = 0;
    window.granted = true;
    const read = chars[uuid(1)].readValue;
    chars[uuid(1)].readValue = async () => {
      window.reads++;
      if (window.stuck) return new Promise(() => {});
      if (window.failOnce) {
        window.failOnce = false;
        throw new DOMException("busy", "NetworkError");
      }
      return read();
    };
    device.gatt = {
      connect: async () => (
        window.connects++,
        {
          connected: true,
          getPrimaryService: async (id) =>
            id === uuid(0)
              ? { getCharacteristic: async (c) => chars[c] }
              : null,
        }
      ),
      disconnect: () => {},
    };
    window.drop = () =>
      device.dispatchEvent(new Event("gattserverdisconnected"));
    Object.defineProperty(navigator, "bluetooth", {
      value: {
        getDevices: sessionStorage.noEnumeration
          ? undefined
          : async () => (window.granted ? [device] : []),
        requestDevice: async (options) =>
          options.filters[0].services[0] === uuid(0) ? device : null,
      },
    });
  });
  await p.goto("http://127.0.0.1:4173");
  await p.getByText("Připojit", { exact: true }).click();
  await p.getByText("Vyhledat přes Bluetooth").click();
  await p.locator(".peak").getByText(/800/).waitFor();
  const vent = p.locator(".vent");
  await vent.getByLabel("Délka zesílení").selectOption("30");
  await vent.getByText("Zesílit větrání").click();
  await vent.getByText(/Ukončit.*30 min/).click();
  await vent.getByLabel("Délka zesílení").selectOption("60");
  await vent.getByText("Zesílit větrání").click();
  await p.getByText(/Příkaz se nepodařilo/).waitFor();
  assert.deepEqual(await p.evaluate(() => window.writes), [
    [1, 30],
    [1, 0],
    [1, 60],
  ]);
  const comfort = p.locator(".comfort");
  await comfort.locator("select").selectOption("20.5");
  await comfort.getByRole("button").click();
  await comfort.getByText(/Nastaveno · 20,5/).waitFor();
  assert.deepEqual(await p.evaluate(() => window.writes.at(-1)), [2, 81]);
  await comfort.locator("select").selectOption("21");
  await comfort.getByRole("button").click();
  await comfort.getByText(/nepodařilo potvrdit/).waitFor();
  assert.equal(await comfort.locator("select").inputValue(), "20.5");
  await comfort.locator("select").selectOption("21.5");
  await comfort.getByRole("button").click();
  await comfort.getByText(/Čekám na potvrzení/).waitFor();
  await comfort.getByText(/nepodařilo potvrdit/).waitFor({ timeout: 18000 });
  assert.equal(await comfort.locator("select").inputValue(), "20.5");
  await p.evaluate(() => {
    window.failOnce = true;
    window.reads = 0;
  });
  await p.waitForFunction(() => window.reads >= 2, null, { timeout: 8500 });
  assert.equal(await p.evaluate(() => window.connects), 1);
  await p.evaluate(() => window.drop());
  await p.waitForFunction(() => window.connects === 2);
  await p.locator(".peak").getByText(/800/).waitFor();
  assert.equal(await p.evaluate(() => window.writes.length), 6);
  await p.reload();
  await p.locator(".peak").getByText(/800/).waitFor();
  await p.getByText("Odpojit", { exact: true }).click();
  await p.reload();
  await p.getByText("Připojit", { exact: true }).waitFor();
  assert.equal(await p.evaluate(() => window.connects), 0);
  await p.evaluate(() => {
    window.granted = true;
    navigator.bluetooth.requestDevice = () => {
      throw Error("unexpected chooser");
    };
  });
  await p.getByText("Připojit", { exact: true }).click();
  await p.getByText("Znovu připojit VeetrAir").click();
  await p.locator(".peak").getByText(/800/).waitFor();
  await p.evaluate(() => {
    sessionStorage.noEnumeration = "1";
  });
  await p.reload();
  await p.getByText(/Po obnovení stránky je potřeba/).waitFor();
  assert.equal(await p.evaluate(() => window.connects), 0);
  await p.getByText("Připojit přes USB").waitFor();
  assert.equal(await p.getByText("Vyhledat přes Bluetooth").count(), 0);
  await p.getByText("Znovu připojit VeetrAir").click();
  await p.locator(".peak").getByText(/800/).waitFor();
  await p.evaluate(() => window.drop());
  await p.getByText("Odpojit", { exact: true }).click();
  await p.waitForTimeout(1000);
  assert.equal(await p.evaluate(() => window.connects), 1);
  await p.evaluate(() => {
    window.stuck = true;
  });
  for (const cancel of [true, false]) {
    await p.getByText("Připojit", { exact: true }).click();
    await p.getByText("Vyhledat přes Bluetooth").click();
    await p.getByText("Ověřuji spojení přes Bluetooth…").waitFor();
    if (cancel) await p.locator(".connectingAir button").click();
    else {
      await p.evaluate(() => window.drop());
      await p.getByText(/Spojení přes Bluetooth se nepodařilo/).waitFor();
    }
    await p.getByText("Připojit", { exact: true }).waitFor();
  }
  await p.evaluate(() => {
    delete sessionStorage.noEnumeration;
  });
  await p.reload();
  await p.evaluate(() => (window.stuck = true));
  await p.getByText("Připojit", { exact: true }).click();
  await p.getByText("Znovu připojit VeetrAir").click();
  await p.getByText("Ověřuji spojení přes Bluetooth…").waitFor();
  await p
    .getByText(/Spojení přes Bluetooth se nepodařilo/)
    .waitFor({ timeout: 10000 });
  console.log(
    "Simulated GATT: discovery, readings, boost, cancel, rejection, disconnect OK",
  );
} finally {
  await browser.close();
}
