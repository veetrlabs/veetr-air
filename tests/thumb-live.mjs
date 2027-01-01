// Opt-in real-device test. Use a disposable Chrome profile and never record PINs.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
let bridge;
const browser = await chromium.launch({ channel: "chrome", headless: false });
let stage = "start";
try {
  const page = await browser.newPage({ locale: "cs-CZ" });
  page.setDefaultTimeout(15000);
  const cdp = await page.context().newCDPSession(page);
  const selected = new Set();
  await cdp.send("DeviceAccess.enable");
  cdp.on("DeviceAccess.deviceRequestPrompted", async ({ id, devices }) => {
    if (selected.has(id)) return;
    const matches = devices.filter((d) => d.name === "VeetrAir");
    if (matches.length !== 1) return;
    selected.add(id);
    await cdp
      .send("DeviceAccess.selectPrompt", { id, deviceId: matches[0].id })
      .catch(() => console.log("Picker closed"));
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("http://127.0.0.1:4173/");
  await button("Připojit").click();
  if (process.argv.includes("--bonded")) {
    stage = "Bluetooth";
    await button("Vyhledat přes Bluetooth").click();
  } else {
    stage = "USB";
    // Chrome's serial chooser may not support DeviceAccess. An opt-in local
    // helper can supply real 115200 baud lines. Web Bluetooth stays native.
    if (process.env.AIR_SERIAL_HELPER) {
      if (page.url() !== "http://127.0.0.1:4173/") throw Error();
      bridge = spawn(process.env.AIR_SERIAL_HELPER, [], {
        stdio: ["pipe", "pipe", "inherit"],
      });
      bridge.on("error", () => console.error("USB helper unavailable"));
      bridge.stdin.on("error", () => {});
      await page.exposeFunction("writeThumb", (cmd) => {
        if (!["status", "ble-pair", "ble-pin", "ble-cancel"].includes(cmd))
          throw Error();
        bridge.stdin.write(cmd + "\n");
      });
      await page.evaluate(() => {
        let input;
        const port = {
          open: async () => {},
          close: async () => {},
          readable: new ReadableStream({
            start(c) {
              input = c;
            },
          }),
          writable: new WritableStream({
            write(bytes) {
              return window.writeThumb(new TextDecoder().decode(bytes).trim());
            },
          }),
        };
        window.receiveThumb = (line) =>
          input.enqueue(new TextEncoder().encode(line + "\n"));
        Object.defineProperty(navigator, "serial", {
          value: { requestPort: async () => port },
        });
      });
      createInterface({ input: bridge.stdout }).on("line", (line) => {
        if (page.url() === "http://127.0.0.1:4173/")
          void page
            .evaluate((s) => window.receiveThumb(s), line)
            .catch(() => {});
      });
    }
    await button("Připojit přes USB").click();
    await page.getByText("Veetr Air · USB", { exact: true }).waitFor();
    console.log("USB connected");

    stage = "Bluetooth";
    await page.locator(".routeChip").click();
    await button("Přepnout na Bluetooth").click();
    await page
      .locator(".pairingPin code")
      .waitFor({ timeout: 15000 })
      .then(
        () => console.log("System PIN requested"),
        () => {},
      );
  }
  let assisted = 0;
  for (let i = 0; i < 3; i++) {
    stage = "Bluetooth " + i;
    const connected = page.getByText("Veetr Air · BLE", { exact: true });
    const failed = page
      .getByText(/Bluetooth se nepodařilo|Spojení přes Bluetooth se nepodařilo/)
      .first();
    const restore = button("Znovu připojit VeetrAir");
    if (i) {
      await page.reload();
      await connected
        .or(failed)
        .or(restore)
        .first()
        .waitFor({ timeout: 75000 });
      if (await restore.isVisible()) {
        assisted++;
        console.log("Reload required a user gesture and device selection");
        await restore.click();
      }
    }
    await connected.or(failed).first().waitFor({ timeout: 75000 });
    if (!(await connected.isVisible())) throw Error();
    await page.locator("nav").getByText("Přehled").click();
    await page
      .locator(".room")
      .getByText(/\d+\s*ppm|^\d{3,5}$/)
      .first()
      .waitFor();
    console.log("BLE room reading OK", i);
  }
  console.log(
    "Automatic reloads:",
    2 - assisted,
    "Assisted reloads:",
    assisted,
  );
  if (assisted && process.argv.includes("--require-auto")) throw Error();
} catch {
  console.error("Failed at", stage);
  process.exitCode = 1;
} finally {
  bridge?.stdin.end();
  await browser.close();
}
