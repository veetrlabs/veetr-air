import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [
    locale,
    currency,
    language,
    demo,
    reject,
    period,
    week,
    previous,
    bedroom,
  ] of [
    [
      "de-AT",
      "Währung",
      "Sprache",
      "Demo starten",
      "Ablehnen",
      "Zeitraum",
      "Woche",
      "Vorheriger Zeitraum",
      "Schlafzimmer",
    ],
    [
      "fr-BE",
      "Devise",
      "Langue",
      "Voir la démo",
      "Refuser",
      "Période",
      "Semaine",
      "Période précédente",
      "Chambre",
    ],
    [
      "nl-NL",
      "Valuta",
      "Taal",
      "Demo starten",
      "Weigeren",
      "Periode",
      "Week",
      "Vorige periode",
      "Slaapkamer",
    ],
  ]) {
    const code = locale.split("-")[0];
    const page = await browser.newPage({ locale });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const root = "http://127.0.0.1:4173";
    for (const path of ["/", "/demo", "/demo/devices", "/docs"]) {
      await page.goto(root + path);
      await page.locator(`html[lang=${code}]`).waitFor();
      assert.equal(await page.getByLabel(currency).inputValue(), "EUR");
      assert.equal(await page.getByLabel(language, { exact: true }).inputValue(), code);
      if (path === "/") {
        await page.getByText(demo, { exact: true }).first().waitFor();
        assert.match(await page.locator(".goal").innerText(), /90\s/);
        await page.getByRole("button", { name: reject, exact: true }).click();
      }
      if (path === "/demo") {
        await page.getByLabel(period, { exact: true }).getByText(week).click();
        await page.getByLabel(previous).click();
        await page.getByText(bedroom, { exact: true }).first().waitFor();
      }
      for (const width of [320, 390, 768, 891, 1125, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        const issues = await page.evaluate(() =>
          Array.from(
            document.querySelectorAll("nav, nav button, .tools, h1, h2"),
          )
            .filter(
              (el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2,
            )
            .map((el) => [
              el.className,
              el.innerText.slice(0, 30),
              el.scrollWidth - el.clientWidth,
            ]),
        );
        assert.deepEqual(
          issues,
          [],
          path + " at " + width + "px: " + JSON.stringify(issues),
        );
        assert.equal(
          await page.evaluate(() => document.body.scrollWidth),
          width,
        );
      }
      const body = await page.locator("body").innerText();
      assert.doesNotMatch(body, /[řěčůšž]|Overview|Connect controller/);
    }
    await page.getByLabel(currency).selectOption("USD");
    await page.getByLabel(language, { exact: true }).selectOption("cs");
    await page.reload();
    await page.getByLabel("Jazyk").selectOption(code);
    await page.reload();
    assert.equal(await page.getByLabel(currency).inputValue(), "USD");
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
