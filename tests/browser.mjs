import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ locale: "cs-CZ" });
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  const url = process.env.AIR_URL || "http://127.0.0.1:4173";
  await page.goto(url);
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
  const budget = page.locator("#purchase + #budget");
  assert.equal(await page.locator("#budget + .priceAir").count(), 1);
  const share = budget.locator("output");
  const total = async () =>
    (await budget.locator(".shareTotal b").innerText()).replace(/\D/g, "");
  assert.equal(await total(), "206990");
  assert.match(await share.innerText(), /3,4\s*%/);
  await budget.locator("#budget-labour").press("Home");
  assert.equal(await total(), "176990");
  await budget.locator("#budget-ducts").press("Home");
  assert.equal(await total(), "96990");
  assert.match(await share.innerText(), /7,2\s*%/);
  await budget.locator("#budget-unit").press("End");
  assert.match(await share.innerText(), /1,7\s*%/);
  const gallery = page.locator(".caseGallery");
  for (const width of [320, 1125]) {
    await page.setViewportSize({ width, height: 900 });
    await gallery.scrollIntoViewIfNeeded();
    const viewer = gallery.locator(".airViewer");
    await viewer.scrollIntoViewIfNeeded();
    await gallery.locator(".airViewer:not([data-state=loading])").waitFor({timeout:15000});
    if (await viewer.getAttribute("data-state") === "ready") {
      assert.equal(await viewer.locator(".viewerParts input[type=checkbox]").count(), 7);
      await viewer.locator(".viewerModes button").last().click();
      assert.equal(await viewer.getAttribute("data-view"), "exploded");
    } else {
      await viewer.locator("img").evaluate(img => img.decode());
    }
    assert.ok(await viewer.evaluate(el => el.scrollWidth <= el.clientWidth));
    await gallery.screenshot({ path: "/tmp/air-case-" + width + ".png" });
  }
  await gallery.getByRole("link", { name: "Jak spárovat centrálu" }).click();
  await page.waitForURL("**/docs");
  await page.locator(".bluetoothGuide code").getByText("ble-pin").waitFor();
  assert.equal(await page.locator(".bluetoothGuide li").count(), 3);
  await page.locator(".bluetoothGuide").getByText(/Přehled → USB → Přepnout na Bluetooth/).waitFor();
  await page.getByText("Přehled zařízení a tagy").waitFor();
  await page.getByText(/Záloha veetr-air-settings.json/).waitFor();
  await page.getByText(/U Veetr Air od verze 8/).waitFor();
  await page.goBack();
  await gallery.waitFor();
  const sources = page.locator(".compatibility details a");
  assert.equal(await sources.count(), 0);
  const verifyLinks = async () => {
    const links = await page.locator("a[href]").evaluateAll((nodes) =>
      nodes.map((a) => ({
        external: a.protocol !== "mailto:" && a.origin !== location.origin,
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
  await page.getByLabel("Jazyk").selectOption("en");
  await page.getByLabel("Time of night").waitFor();
  await page.getByText("Air quality sensors and wireless buttons").waitFor();
  await page.locator("nav").getByText("Documentation").click();
  await page.waitForURL("**/docs");
  await page.getByText("Command Line ↗").waitFor();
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
  await page.getByText("Command Line ↗").waitFor();
  await page.goForward();
  await page.waitForURL("**/demo");
  await page.locator(".peak").waitFor();
  await page.getByText("Exit demo").click();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.goto(url + "/#docs");
  await page.waitForURL("**/docs");
  await page.locator("nav").getByText("Home", { exact: true }).click();
  await page.getByLabel("Language").selectOption("cs");
  await page.getByText("Připojit", { exact: true }).click();
  const connection = page.locator("dialog[open]");
  assert.equal(await connection.getByText(/Thumbtroller/).count(), 0);
  await connection.getByText("Vyzkoušet demo").click();
  await page.waitForURL("**/demo");
  await page.locator(".peak").waitFor();
  const unit = page.locator(".demoUnit");
  assert.equal(await page.locator("article.exterior").count(), 0);
  assert.deepEqual(await unit.locator(".airTemps strong").allTextContents(), [
    "4,5 °C",
    "19 °C",
    "21,5 °C",
    "7 °C",
  ]);
  assert.deepEqual(await unit.locator(".portHumidity").allTextContents(), [
    "78 % RH",
    "30 % RH",
    "49 % RH",
    "100 % RH",
  ]);
  const efficiency = unit.locator(".unitEfficiency strong");
  assert.equal(await efficiency.innerText(), "85,3 %");
  const frost = unit.getByRole("button", { name: "Ukázka mrazu" });
  await frost.click();
  await page.locator(".heaterHistory").getByText("Zapnuto").waitFor();
  assert.equal(
    await unit.locator(".heatCoil").getAttribute("data-active"),
    "true",
  );
  assert.equal(await unit.locator(".port0 strong").innerText(), "-8 °C");
  assert.equal(
    await unit.locator(".port1 .portHumidity").innerText(),
    "12 % RH",
  );
  assert.equal(await efficiency.innerText(), "85,3 %");
  await unit.getByLabel("Pozastavit animaci").click();
  assert.equal(
    await unit
      .locator(".rotor")
      .first()
      .evaluate((el) => getComputedStyle(el).animationPlayState),
    "paused",
  );
  for (const width of [1125, 320, 820]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok((await unit.locator(".airFlow").boundingBox()).height > 60);
    await unit.screenshot({ path: "/tmp/airflow-" + width + ".png" });
  }
  await unit.getByLabel("Spustit animaci").click();
  await frost.click();
  assert.equal(
    await unit.locator(".heatCoil").getAttribute("data-active"),
    "false",
  );
  await unit.locator("summary").click();
  await unit.getByLabel("Komfortní teplota").selectOption("21.5");
  await unit.getByRole("button", { name: "Nastavit", exact: true }).click();
  await unit.getByText(/Nastaveno · 21,5/).waitFor();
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
  assert.deepEqual(await counts(), [6, 7, 7, 6, 6, 4, 2]);
  await page.locator(".switches").getByText("Exteriér").click();
  assert.deepEqual(await counts(), [6, 6, 6, 6, 6, 4, 2]);
  await page.locator(".switches").getByText("Ložnice", { exact: true }).click();
  assert.deepEqual(await counts(), [5, 5, 5, 5, 5, 4, 2]);
  await page.getByText("Zobrazit vše").click();
  assert.deepEqual(await counts(), [6, 7, 7, 6, 6, 4, 2]);
  assert.equal(await page.locator(".trend select").count(), 0);
  const periods = page.locator(".historyPeriods");
  const range = page.locator(".historyPage strong");
  const earlier = page.getByLabel("Předchozí období");
  const later = page.getByLabel("Další období");
  for (const unit of ["Den", "Týden", "Měsíc", "Rok", "Hodina"]) {
    await periods.getByText(unit, { exact: true }).click();
    if (unit === "Týden") {
      const mix = page.locator(".fanMix");
      assert.match(await mix.innerText(), /Nízký.*%/);
      assert.equal(await mix.locator("strong").count(), 3);
      await page
        .locator(".axis")
        .filter({ has: mix })
        .screenshot({ path: "/tmp/air-fan-week.png" });
    }
    const latest = await range.innerText();
    assert.ok(await later.isDisabled());
    await earlier.click();
    assert.notEqual(await range.innerText(), latest);
    await later.click();
    assert.equal(await range.innerText(), latest);
    assert.deepEqual(await counts(), [6, 7, 7, 6, 6, 4, 2]);
  }
  await plots.first().locator("input").press("Home");
  await page.locator(".heaterHistory").getByText("Zapnuto").waitFor();
  assert.equal(
    new Set(await page.locator(".axisTitle time").allTextContents()).size,
    1,
  );
  await plots.first().locator("input").press("End");
  await page.locator(".heaterHistory").getByText("Vypnuto").waitFor();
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
  await page.waitForURL("**/demo");
  await page.getByRole("link", { name: "Veetr Air – Přehled" }).click();
  await page.locator(".peak").waitFor();
  await page.getByRole("button", { name: /Ukončit ·/ }).waitFor();
  await page.getByText("Připojit", { exact: true }).click();
  await connection
    .getByText(/podržte PAIR.*USB.*Přehled → USB → Přepnout na Bluetooth/)
    .waitFor();
  await connection.getByText("Zpět do dema").click();
  await connection.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: /Ukončit ·/ }).waitFor();
  if (process.env.AIR_DEV === "1") {
    console.log("Development server: online checks passed, offline reload requires a production build");
  } else {
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {timeout: 15000});
    await page.context().setOffline(true);
    await page.reload();
    await page.locator(".peak").waitFor();
    await page.goto(url + "/docs");
    await page.getByText("Command Line ↗").waitFor();
    await page.getByText("Vyzkoušet demo").click();
    await page.locator(".peak").waitFor();
    console.log(
      "Desktop and mobile layouts, boost, pairing demo, connection dialog and offline reload OK",
    );
  }
} finally {
  await browser.close();
}
