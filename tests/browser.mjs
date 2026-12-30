import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:4173");
  await page.getByText("Vyzkoušet demo").waitFor();
  assert.equal(await page.locator(".peak").count(), 0);
  assert.equal(await page.getByText("Připojit", { exact: true }).count(), 1);
  for (const width of [1125, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page
      .locator(".night")
      .screenshot({ path: "/tmp/previewNight" + width + ".png" });
    await page.screenshot({
      path: "/tmp/landing" + width + ".png",
      fullPage: true,
    });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  await page.getByRole("button", { name: "Odmítnout" }).click();
  const gallery = page.locator(".caseGallery");
  for (const width of [320, 1125]) {
    await page.setViewportSize({ width, height: 900 });
    await gallery.scrollIntoViewIfNeeded();
    assert.ok(
      await gallery
        .locator(".caseViews button")
        .evaluateAll((nodes) =>
          nodes.every((el) => el.scrollWidth <= el.clientWidth),
        ),
    );
    for (const state of ["closed", "open", "bottom"]) {
      const src = "/build/air-" + state + ".webp";
      await gallery.locator('.caseViews img[src="' + src + '"]').click();
      const zoom = gallery.locator('dialog[open] img[src="' + src + '"]');
      await zoom.evaluate((img) => img.decode());
      assert.equal(await zoom.getAttribute("src"), src);
      await gallery.getByRole("button", { name: "Zavřít" }).click();
    }
    await gallery.screenshot({ path: "/tmp/air-case-" + width + ".png" });
  }
  await gallery.getByRole("link", { name: "Jak spárovat centrálu" }).click();
  await page.waitForURL("**/docs");
  await page.locator(".bluetoothGuide code").getByText("ble-pin").waitFor();
  assert.equal(await page.locator(".bluetoothGuide li").count(), 3);
  await page.goBack();
  await gallery.waitFor();
  const sources = page.locator(".compatibility details a");
  assert.equal(await sources.count(), 0);
  const verifyLinks = async () => {
    const links = await page.locator("a[href]").evaluateAll((nodes) =>
      nodes.map((a) => ({
        external: a.origin !== location.origin,
        target: a.target,
        rel: a.rel,
        href: a.href,
      })),
    );
    assert.ok(links.some((link) => link.external));
    for (const link of links) {
      assert.equal(link.target, link.external ? "_blank" : "", link.href);
      if (link.external) assert.equal(link.rel, "noopener noreferrer");
    }
  };
  await verifyLinks();
  assert.equal(await page.locator(".equipment :is(input, select)").count(), 0);
  assert.equal(
    await page.locator('.gearGrid a[href^="https://www.ikea.com/cz/"]').count(),
    2,
  );
  await page.setViewportSize({ width: 1125, height: 1100 });
  await page.locator(".equipment").screenshot({ path: "/tmp/air-gear.png" });
  const scrub = page.getByLabel("Čas během noci");
  await scrub.press("ArrowLeft");
  assert.match(await scrub.getAttribute("aria-valuetext"), /větrání 28 %/);
  await scrub.press("ArrowRight");
  await scrub.press("ArrowRight");
  assert.equal(
    await scrub.getAttribute("aria-valuetext"),
    "00:30, 1070 ppm CO₂, větrání 93 %",
  );
  await page.getByLabel("Switch to English").click();
  await page.getByLabel("Time of night").waitFor();
  await page.getByText("Air quality sensors and wireless buttons").waitFor();
  await page.locator("nav").getByText("Documentation").click();
  await page.waitForURL("**/docs");
  await page.getByText("REST ↗").waitFor();
  assert.equal(await sources.count(), 3);
  assert.match(await sources.first().getAttribute("href"), /pdf#page=10$/);
  await verifyLinks();
  await page.reload();
  await page.getByText("Try the demo").click();
  await page.locator(".peak").waitFor();
  await page.waitForURL("**/demo");
  await page.reload();
  await page.locator(".peak").waitFor();
  await page.goBack();
  await page.waitForURL("**/docs");
  await page.getByText("REST ↗").waitFor();
  await page.goForward();
  await page.waitForURL("**/demo");
  await page.locator(".peak").waitFor();
  await page.getByText("Exit demo").click();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.goto("http://127.0.0.1:4173/#docs");
  await page.waitForURL("**/docs");
  await page.locator("nav").getByText("Home", { exact: true }).click();
  await page.getByLabel("Přepnout do češtiny").click();
  await page.getByText("Vyzkoušet demo").click();
  await page.locator(".peak").waitFor();
  const unit = page.locator(".demoUnit");
  assert.deepEqual(await unit.locator(".airTemps strong").allTextContents(), [
    "4,5 °C",
    "19 °C",
    "21,5 °C",
    "7 °C",
  ]);
  const efficiency = unit.locator(".unitEfficiency strong");
  assert.equal(await efficiency.innerText(), "85,3 %");
  await unit.locator("summary").click();
  await unit.getByText("Komfortní teplota").waitFor();
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    await page.screenshot({
      path: "/tmp/air-test-" + width + ".png",
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 1125, height: 1400 });
  await page.locator(".trend").screenshot({ path: "/tmp/air-trend.png" });
  const plots = page.locator(".trend .plot");
  const counts = () =>
    plots.evaluateAll((nodes) =>
      nodes.map((el) => el.querySelectorAll("path").length),
    );
  assert.equal(await page.locator(".switches").count(), 1);
  assert.deepEqual(await counts(), [6, 7, 7, 6, 4, 2]);
  await page.locator(".switches").getByText("Exteriér").click();
  assert.deepEqual(await counts(), [6, 6, 6, 6, 4, 2]);
  await page.locator(".switches").getByText("Ložnice", { exact: true }).click();
  assert.deepEqual(await counts(), [5, 5, 5, 5, 4, 2]);
  await page.getByText("Zobrazit vše").click();
  assert.deepEqual(await counts(), [6, 7, 7, 6, 4, 2]);
  assert.equal(await page.locator(".trend select").count(), 0);
  await plots.first().locator("input").press("Home");
  assert.equal(
    new Set(await page.locator(".axisTitle time").allTextContents()).size,
    1,
  );
  await plots.first().locator("input").press("End");
  await page.getByText("Přívod 54", { exact: true }).waitFor();
  await page.getByText("Zesílit na 15 min").click();
  await page
    .getByText("Stupeň 3", { exact: true })
    .filter({ visible: true })
    .waitFor();
  await page.getByText("Přívod 93", { exact: true }).waitFor();
  assert.equal(await efficiency.innerText(), "76,5 %");
  assert.match(await unit.innerText(), /93 %/);
  assert.match(await unit.innerText(), /96 %/);
  await page.getByText("T2 17,5", { exact: true }).waitFor();
  assert.equal(
    await unit.locator(".airTemps strong").nth(1).innerText(),
    "17,5 °C",
  );
  await page.getByText("Přidat zařízení").click();
  await page.locator("input[type=password]").fill("12345678901");
  await page.getByText("Vyzkoušet přiřazení").click();
  await page.getByText(/Ukázkové přiřazení/).waitFor();
  await page.waitForURL("**/demo/devices");
  await page.getByRole("link", { name: "Veetr Air – Přehled" }).click();
  await page.locator(".peak").waitFor();
  await page.getByRole("button", { name: /Ukončit ·/ }).waitFor();
  await page.getByText("Připojit", { exact: true }).click();
  await page.getByText(/Pro Bluetooth podrž PAIR/).waitFor();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".peak").waitFor();
  await page.goto("http://127.0.0.1:4173/docs");
  await page.getByText("REST ↗").waitFor();
  await page.getByText("Vyzkoušet demo").click();
  await page.locator(".peak").waitFor();
  console.log(
    "Desktop and mobile layouts, boost, pairing demo, connection dialog and offline reload OK",
  );
} finally {
  await browser.close();
}
