import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ hasTouch: true });
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:4173");
  const notice = page.locator(".cookieNotice");
  await notice.getByText("Odmítnout").click();
  await page.reload();
  await page.getByText("Spočítat úsporu").waitFor();
  assert.equal(await notice.count(), 0);
  assert.equal(await page.locator(".airForm form").count(), 0);
  const fresh = await browser.newPage({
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
  await currency.selectOption("EUR");
  assert.match(await page.locator(".equipment").innerText(), /28\s*€/);
  assert.equal(await page.getByLabel("Cena elektřiny").inputValue(), "0.24");
  await currency.selectOption("USD");
  assert.match(await page.locator(".equipment").innerText(), /32/);
  assert.match(await page.locator(".goal").innerText(), /^179\s/);
  await page.getByLabel("Switch to English").click();
  assert.equal(
    await page.getByLabel("Currency", { exact: true }).inputValue(),
    "USD",
  );
  await page.reload();
  await page.getByLabel("Přepnout do češtiny").click();
  assert.equal(await currency.inputValue(), "USD");
  for (const width of [320, 390, 768, 1125]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  await currency.selectOption("CZK");
  await page.getByText("Spočítat úsporu").click();
  const benefits = page.locator(".localPwa + .reasons");
  assert.equal(await benefits.locator("article").count(), 13);
  await benefits.getByText(/Aktualizace firmwaru po domácí síti/).waitFor();
  await benefits.getByText("Vývoj a montáž v EU").waitFor();
  await benefits.getByText(/šestimístným PINem/).waitFor();
  await benefits.getByText("Bezpečnost na prvním místě").waitFor();
  await benefits.getByText(/HTTP bez hesla a šifrování/).waitFor();
  await benefits.getByText(/Spojení je šifrované/).waitFor();
  assert.match(
    await benefits.getByText("Více o CRA").getAttribute("href"),
    /ec\.europa\.eu\/en\/policies\/cyber-resilience-act$/,
  );
  await page
    .getByRole("heading", { name: "Soukromí na prvním místě" })
    .waitFor();
  for (const width of [1125, 390, 320]) {
    await page.setViewportSize({ width, height: 1300 });
    for (const key of [
      "reasons",
      "compatibility",
      "estimate",
      "buildAir",
      "partnersAir",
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
  assert.doesNotMatch(await page.locator(".priceAir").innerText(), /\d,\d/);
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
  assert.equal(await pricing.locator("details, input, button").count(), 0);
  assert.match(await pricing.innerText(), /Ceny jsou orientační/);
  await page.getByLabel("Příkon dnes").fill("5");
  await page.getByText("Nevrátí se").waitFor();
  await page.getByText("Obnovit příklad").click();
  assert.equal(await total(), "7690");
  await page.getByText("Upravit scénář financování").click();
  assert.match(await page.locator(".goal").innerText(), /^179\s/);
  assert.doesNotMatch(await page.locator(".fund").innerText(), /\d\s*zájemc/i);
  await page.getByLabel("Nevratná podpora").fill("150000");
  assert.match(await page.locator(".goal").innerText(), /^100\s/);
  await page.getByLabel("Rozpočet zkoušek").fill("150000");
  assert.match(await page.locator(".goal").innerText(), /^0\s/);
  for (const link of await page.locator("a[download]").all()) {
    const res = await page.request.get(await link.evaluate((a) => a.href));
    assert.equal(res.status(), 200);
    assert.ok(!res.headers()["content-type"].includes("text/html"));
  }
  assert.equal(await page.locator("iframe").count(), 0);
  const support = page.locator(".compatibility .supportUnit a");
  assert.match(await support.innerText(), /Napište nám/);
  assert.equal(
    await support.getAttribute("href"),
    "https://m.veetr.com/form/5",
  );
  await page.getByRole("button", { name: "Probrat spolupráci" }).click();
  assert.ok(
    await page
      .locator("footer #contact")
      .evaluate((el) => el === document.activeElement),
  );
  const newsletter = page.locator(".subscribe");
  await page.getByRole("button", { name: "Mám zájem" }).click();
  assert.ok(await newsletter.evaluate((el) => el === document.activeElement));
  await page.locator("nav").getByText("Kontakt").click();
  const contact = page.locator("footer #contact");
  await contact.getByText("Napište nám").waitFor();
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
  await page.getByLabel("Switch to English").click();
  await page.locator("nav").getByText("Contact us").waitFor();
  await page.getByRole("heading", { name: "Privacy first" }).waitFor();
  await benefits.getByText("Designed and assembled in the EU").waitFor();
  await benefits.getByText("Bluetooth access with a PIN").waitFor();
  await benefits.getByText(/Firmware updates over the local network/).waitFor();
  await benefits.getByText("Security comes first").waitFor();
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
