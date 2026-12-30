import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4173");
  await page.locator(".peak").waitFor();
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    await page.screenshot({
      path: "/tmp/air-test-" + width + ".png",
      fullPage: true,
    });
  }
  await page.getByText("Zesílit na 15 min").click();
  await page
    .getByText("Stupeň 3", { exact: true })
    .filter({ visible: true })
    .waitFor();
  await page.getByText("Přidat zařízení").click();
  await page.locator("input[type=password]").fill("12345678901");
  await page.getByText("Vyzkoušet přiřazení").click();
  await page.getByText(/Ukázkové přiřazení/).waitFor();
  await page.getByText("Připojit", { exact: true }).click();
  await page.getByText(/Bluetooth vyžaduje/).waitFor();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".peak").waitFor();
  console.log(
    "Desktop and mobile layouts, boost, pairing demo, connection dialog and offline reload OK",
  );
} finally {
  await browser.close();
}
