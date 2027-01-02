import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ locale: "cs-CZ", hasTouch: true });
  page.setDefaultTimeout(5000);
  await page.goto(process.env.AIR_URL || "http://127.0.0.1:4173");
  for (const section of [".offerAir", ".investment", "#purchase", "#budget"]) {
    const terms = page.locator(section + " .controllerTerms");
    assert.ok(await terms.isVisible());
    assert.match(await terms.innerText(), /české DPH.*5\s?776,86\s*Kč bez DPH/s);
  }
  assert.match(await page.locator(".deliveryTerms").innerText(), /zemí EU zdarma/);
  const smart = page.locator("#purchase h2 em");
  assert.equal(await smart.innerText(), "chytré");
  const color = (element) => getComputedStyle(element).color;
  assert.equal(
    await smart.evaluate(color),
    await page.locator("h1 em").evaluate(color),
  );
  await page.getByText("Kolik můžete ušetřit na provozu?").waitFor();
  await page.getByText("12 let měření přímo v centrále").waitFor();
  const notice = page.locator(".cookieNotice");
  await notice.getByText("Odmítnout").click();
  await page.reload();
  await page.getByText("Spočítat úsporu").waitFor();
  assert.equal(await notice.count(), 0);
  assert.equal(await page.locator(".airForm form").count(), 0);
  const fresh = await browser.newPage({
    locale: "cs-CZ",
    viewport: { width: 320, height: 600 },
  });
  await fresh.goto(page.url());
  await fresh
    .locator(".cookieNotice")
    .screenshot({ path: "/tmp/air-cookie.png" });
  assert.equal(await fresh.evaluate(() => document.body.scrollWidth), 320);
  await fresh.getByRole("button", { name: "Povolit", exact: true }).click();
  assert.equal(await fresh.locator(".airForm form").count(), 2);
  assert.equal(await fresh.locator(".cookieNotice").count(), 0);
  await fresh.close();
  const currency = page.getByLabel("Měna", { exact: true });
  const comfoWayTotal = page.locator("#purchase .sensorTotal td:last-child");
  await currency.selectOption("EUR");
  assert.match(await comfoWayTotal.innerText(), /1\s?647/);
  assert.match(
    await page.locator("#purchase .controlPrices").innerText(),
    /280\s*€.*60\s*€.*629\s*€/s,
  );
  assert.match(await page.locator(".equipment").innerText(), /28\s*€/);
  assert.equal(await page.getByLabel("Cena elektřiny").inputValue(), "0.24");
  await currency.selectOption("USD");
  assert.match(await comfoWayTotal.innerText(), /1\s?872/);
  assert.match(await page.locator(".equipment").innerText(), /32/);
  assert.match(await page.locator(".goal").innerText(), /^90\s/);
  await page.getByLabel("Jazyk").selectOption("en");
  assert.match(await page.locator(".goal").innerText(), /^90\s+pre-orders/);
  assert.equal(
    await page.getByLabel("Currency", { exact: true }).inputValue(),
    "USD",
  );
  await page.reload();
  await page.getByLabel("Language").selectOption("cs");
  assert.equal(await currency.inputValue(), "USD");
  for (const width of [320, 390, 768, 1125]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  await currency.selectOption("CZK");
  await page.getByText("Porovnat možnosti řízení").click();
  const quotes = page.locator("#purchase");
  assert.ok(await quotes.evaluate((el) => document.activeElement === el));
  assert.equal(await quotes.locator("input").count(), 0);
  const choices = quotes.locator("thead th[scope=col]");
  assert.equal(await choices.count(), 4);
  assert.deepEqual(
    await choices.evaluateAll((nodes) =>
      nodes.slice(1).map((n) => n.firstChild.textContent),
    ),
    ["Veetr Air", "Svenar ComfoAir", "ComfoWay V3"],
  );
  assert.match(
    await quotes.locator("thead").innerText(),
    /6\s?990.*1\s?499.*15\s?730/s,
  );
  const expand = quotes.getByRole("button", {
    name: "Porovnat všechny funkce",
  });
  assert.equal(await quotes.locator("tbody tr").count(), 7);
  assert.equal(
    await quotes.locator("tbody tr:first-child .featureNote").innerText(),
    "Bez Home Assistantu a cloudu",
  );
  for (const benefit of [
    /při výpadku internetu/,
    /12 let bez předplatného/,
    /e-paper displeji bez telefonu/,
    /před pořízením rekuperace/,
    /opravy a vlastní výrobu/,
  ]) {
    assert.equal(await quotes.getByRole("row", { name: benefit }).count(), 1);
  }
  await expand.click();
  assert.equal(await quotes.locator("tbody tr").count(), 16);
  const states = async (label) =>
    quotes
      .getByRole("row", { name: label })
      .locator("[role=img]")
      .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("aria-label")));
  for (const label of [
    /Ruční ovládání bez Home Assistantu/,
    /bez cloudu výrobce/,
  ]) {
    assert.deepEqual(await states(label), ["Ano", "Ano", "Ano"]);
  }
  assert.match(
    await quotes.getByRole("row", { name: /Otevřený hardware/ }).innerText(),
    /Jen firmware/,
  );
  assert.deepEqual(await states(/Otevřený hardware/), ["Ano", "Ne"]);
  assert.deepEqual(await states(/komfortní teploty/), ["Ano", "Ano", "Ano"]);
  for (const label of [
    /Autonomní řízení podle CO₂/,
    /Matter over Thread/,
    /více místností bez nastavování pravidel/,
    /ALPSTUGA/,
    /e-paper displeji/,
    /Bezdrátové tlačítko/,
    /až 12 let/,
    /před pořízením rekuperace/,
  ]) {
    assert.deepEqual(await states(label), ["Ano", "Ne", "Ne"]);
  }
  assert.deepEqual(await states(/Vlastní grafy/), ["Ano", "Ne", "Ano"]);
  assert.doesNotMatch(
    await quotes.locator("tbody").innerText(),
    /\?|Nepotvrzeno/,
  );
  assert.match(
    await quotes.locator("tbody").innerText(),
    /ComfoAir 180 \(návrh\)/,
  );
  await quotes.getByRole("button", { name: "Zobrazit méně" }).click();
  assert.equal(await quotes.locator("tbody tr").count(), 7);
  assert.doesNotMatch(await quotes.locator("tbody").innerText(), /KNX/);
  await quotes.locator("summary").click();
  await quotes.getByText("Přímé rozhraní KNX").waitFor();
  await quotes.getByText(/vylučuje souběh/).waitFor();
  await quotes.locator("summary").click();
  for (const [label, expected] of [
    [/ALPSTUGA/, ["2097Kč", "2097Kč", "—"]],
    [/Theben AMUN 716 S KNX/, ["—", "—", "25454Kč"]],
    [/Green/, ["—", "4999Kč", "—"]],
    [/ZBT-2/, ["—", "1349Kč", "—"]],
  ]) {
    const row = quotes.locator("tfoot tr").filter({ hasText: label });
    assert.deepEqual(
      (await row.locator("td").allInnerTexts()).map((v) =>
        v.replace(/\s/g, ""),
      ),
      expected,
    );
  }
  assert.match(
    await quotes.locator(".sensorTotal").innerText(),
    /9\s?087.*9\s?944.*41\s?184/s,
  );
  assert.doesNotMatch(await quotes.innerText(), /Q350/);
  await page.getByText("Spočítat úsporu").click();
  assert.match(await page.locator(".offerAir").innerText(), /6\s?990.*699/s);
  assert.equal(
    await page.locator(".scenarios h2").first().innerText(),
    "Rekuperaci už mám",
  );
  assert.deepEqual(
    await page
      .locator(".project > section")
      .evaluateAll((nodes) => nodes.map((el) => el.className)),
    ["fund", "estimate", "purchase", "installationShare", "priceAir", "buildAir"],
  );
  const breakdown = page.locator(".priceAir details");
  assert.equal(await breakdown.evaluate((el) => el.open), false);
  await breakdown.locator("summary").click();
  const benefits = page.locator(".reasons");
  assert.equal(await benefits.locator("article").count(), 7);
  await benefits.getByText(/Aktualizace firmwaru po domácí síti/).waitFor();
  await benefits.getByText("Vývoj a montáž v EU").waitFor();
  await benefits.getByText(/šestimístný PIN/).waitFor();
  await benefits
    .getByText("Šifrované spojení a podepsané aktualizace")
    .waitFor();
  await benefits.getByText(/HTTPS s vlastním API klíčem/).waitFor();
  await benefits.getByText(/Spojení je šifrované/).waitFor();
  assert.match(
    await benefits.getByText("Více o CRA").getAttribute("href"),
    /ec\.europa\.eu\/en\/policies\/cyber-resilience-act$/,
  );
  await page
    .getByRole("heading", { name: "Vaše data zůstávají u vás" })
    .waitFor();
  for (const width of [1125, 390, 320]) {
    await page.setViewportSize({ width, height: 1300 });
    const board = page.locator(".boardTour");
    const pins = board.locator(".partPin");
    assert.equal(await pins.count(), 12);
    await pins.nth(1).tap();
    assert.match(
      await board.locator(".boardInfo").innerText(),
      /Přehled → USB → Přepnout na Bluetooth/,
    );
    await pins.nth(2).tap();
    const info = board.locator(".boardInfo");
    assert.match(await info.innerText(), /W25Q128JVSIQ/);
    await info.getByRole("button", { name: "Další součástka" }).press("Enter");
    assert.match(await info.innerText(), /DS3231MZ/);
    if (width > 1000) {
      await board.locator(".partName").filter({ hasText: "Ethernet" }).click();
      assert.match(await info.innerText(), /HR911105A/);
    }
    await board.locator('[aria-label^="J6"] .partPin').tap();
    assert.match(await info.innerText(), /CR1220/);
    assert.match(await info.innerText(), /BS12B3AA005/);
    await board.screenshot({ path: "/tmp/pcb-tour-" + width + ".png" });
    for (const key of [
      "scenarios",
      "purchase",
      "installationShare",
      "trustAir",
      "compatibility",
      "estimate",
      "buildAir",
      "priceAir",
      "fund",
    ]) {
      await page
        .locator("." + key)
        .screenshot({ path: "/tmp/air-" + key + width + ".png" });
    }
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  assert.equal(await page.getByLabel("Zdroj tepla").count(), 0);
  const heat = page.getByLabel("Cena dodaného tepla");
  assert.equal(await heat.inputValue(), "6");
  assert.match(await page.locator("aside").innerText(), /1\s?560/);
  await heat.fill("2");
  assert.match(await page.locator("aside").innerText(), /980/);
  await page.getByLabel("Cena elektřiny").fill("9");
  assert.equal(await heat.inputValue(), "2");
  await page.getByText("Obnovit příklad").click();
  assert.equal(await heat.inputValue(), "6");
  assert.match(await page.locator(".thirds").innerText(), /1\s?890\s*Kč/);
  assert.doesNotMatch(
    await page.locator(".priceAir .costLines").first().innerText(),
    /\d,\d/,
  );
  const total = async () =>
    (await page.locator(".investment strong").innerText())
      .replace(/[^0-9,]/g, "")
      .replace(",", ".");
  const calculator = page.locator("#savings");
  const power = calculator.locator(".setupPower output");
  assert.match(await power.innerText(), /1 × 1 W = 4 W/);
  assert.equal(await total(), "7690");
  assert.doesNotMatch(
    await calculator.locator(".investment").innerText(),
    /BILRESA/,
  );
  assert.equal(await calculator.getByLabel("Tlačítka").count(), 0);
  const count = calculator.getByLabel("Čidla", { exact: true });
  assert.equal(await count.getAttribute("type"), "number");
  for (const bad of ["", "-1", "1.5", "13"]) {
    await count.fill(bad);
    assert.equal(await calculator.locator(".investment").count(), 0);
  }
  await count.fill("12");
  assert.equal(await calculator.locator(".investment").count(), 1);
  await calculator.getByText("Obnovit příklad").click();
  assert.equal(await total(), "7690");
  await calculator.getByLabel("Čidla", { exact: true }).fill("3");
  assert.match(await power.innerText(), /3 × 1 W = 6 W/);
  assert.match(await page.locator("aside").innerText(), /96,4 kWh/);
  assert.equal(await total(), "9090");
  await calculator.getByLabel("Čidla", { exact: true }).fill("0");
  assert.equal(await power.innerText(), "Centrála 3 W");
  assert.equal(await total(), "6990");
  await calculator.getByLabel("Čidla", { exact: true }).fill("3");
  assert.equal(await calculator.getByLabel("Jak pořídíte centrálu").count(), 0);
  assert.equal(await calculator.getByLabel("Další náklady").count(), 0);
  assert.equal(await total(), "9090");
  const pricing = page.locator(".priceAir");
  assert.match(await pricing.innerText(), /Rezerva na dopravu po EU\s+250\s*Kč/);
  assert.equal(await pricing.locator("input, button").count(), 0);
  assert.match(await pricing.innerText(), /Ceny jsou orientační/);
  await page.getByLabel("Příkon dnes").fill("5");
  await page.getByText("Nevrátí se").waitFor();
  await page.getByText("Obnovit příklad").click();
  assert.equal(await total(), "7690");
  await page.getByText("Upravit scénář financování").click();
  assert.match(await page.locator(".goal").innerText(), /^90\s/);
  assert.doesNotMatch(await page.locator(".fund").innerText(), /\d\s*zájemc/i);
  await page.getByLabel("Nevratná podpora").fill("150000");
  assert.match(await page.locator(".scenario").innerText(), /\b50\b.*\b100\b/s);
  await page.getByLabel("Rozpočet zkoušek").fill("150000");
  assert.match(await page.locator(".scenario").innerText(), /\b0\b.*\b0\b/s);
  assert.match(await page.locator(".goal").innerText(), /^90\s/);
  for (const link of await page.locator("a[download]").all()) {
    const res = await page.request.get(await link.evaluate((a) => a.href));
    assert.equal(res.status(), 200);
    assert.ok(!res.headers()["content-type"].includes("text/html"));
  }
  assert.equal(await page.locator("iframe").count(), 0);
  const support = page.locator(".compatibility .supportUnit a");
  assert.match(await support.innerText(), /Napište nám/);
  assert.equal(await support.getAttribute("href"), "#contact");
  await page.locator("footer #contact + .founderAir").waitFor();
  const stages = page.locator("#progress li");
  assert.equal(await stages.count(), 5);
  assert.match(await stages.nth(3).innerText(), /Certifikace.*90 centrál/s);
  assert.match(
    await stages.nth(4).innerText(),
    /První série.*po dokončení certifikace/s,
  );
  assert.match(await page.locator(".airIdentity").innerText(), /75412551/);
  await page.locator("#contact a[href='mailto:hello@veetr.org']").waitFor();
  await page.locator(".airIdentity .airPrivacyLink").click();
  assert.match(
    await page.locator("#privacyAir[open]").innerText(),
    /m.veetr.com/,
  );
  await page.keyboard.press("Escape");
  const newsletter = page.locator(".subscribe");
  await page.getByRole("button", { name: "Mám zájem" }).click();
  assert.ok(await newsletter.evaluate((el) => el === document.activeElement));
  await page.locator("nav").getByText("Kontakt").click();
  const contact = page.locator("footer #contact");
  await contact.getByText("Napište nám").waitFor();
  assert.ok(await contact.evaluate((el) => el === document.activeElement));
  await page.waitForFunction(
    () =>
      document.getElementById("contact").getBoundingClientRect().top <
      innerHeight,
  );
  const forms = page.locator(".airForm form");
  const consent = "Povolit cookies pro načtení formuláře";
  assert.equal(await forms.count(), 0);
  await contact.getByText(consent).click();
  assert.equal(await forms.count(), 2);
  await page.reload();
  await newsletter.getByLabel("E-mail").waitFor();

  await page.locator(".airForm textarea").waitFor();
  assert.equal(await forms.count(), 2);
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 320);
  await page.setViewportSize({ width: 1125, height: 1050 });
  await page.locator(".fund").screenshot({ path: "/tmp/air-forms.png" });
  await page.getByLabel("Jazyk").selectOption("en");
  await page.locator("nav").getByText("Contact us").waitFor();
  await page
    .getByRole("heading", { name: "Your data stays with you" })
    .waitFor();
  await benefits.getByText("Designed and assembled in the EU").waitFor();
  await benefits.getByText(/Bluetooth uses a fresh six-digit PIN/).waitFor();
  await benefits.getByText(/Firmware updates over the local network/).waitFor();
  await benefits
    .getByText("Encrypted connections and signed updates")
    .waitFor();
  await page.getByText("Estimate savings").waitFor();
  assert.match(await support.innerText(), /Contact us/);
  await newsletter.getByText("Notify me when pre-orders open").waitFor();
  for (const id of [5, 6]) {
    const form = page.locator(
      'form[action="https://m.veetr.com/form/submit?formId=' + id + '"]',
    );
    assert.equal(await form.getAttribute("method"), "post");
    assert.equal(
      await form.locator('input[name="mauticform[formId]"]').inputValue(),
      String(id),
    );
    assert.equal(
      await form.locator('input[name="mauticform[formName]"]').inputValue(),
      id === 5 ? "contactformairveetrorg" : "newsletterairveetrorg",
    );
    assert.equal(await form.evaluate((f) => f.checkValidity()), false);
    await form.getByLabel("Email").fill("test@example.invalid");
    if (id === 5) await form.getByLabel("Message").fill("Test");
    assert.equal(await form.evaluate((f) => f.checkValidity()), true);
  }
  await newsletter.getByText("Withdraw consent").click();
  await page.reload();
  await newsletter.getByText("Allow cookies to load the form").waitFor();
  assert.equal(await forms.count(), 0);
  await newsletter.getByText("Allow cookies to load the form").click();
  assert.equal(await forms.count(), 2);
  await page.getByText("Withdraw consent").first().click();
  assert.equal(await forms.count(), 0);
  console.log(
    "Passed calculator, funding, downloads, responsive layouts and Mautic forms and consent (no submit)",
  );
} finally {
  await browser.close();
}
