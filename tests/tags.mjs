import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    locale: "cs-CZ",
    viewport: { width: 921, height: 1100 },
  });
  p.setDefaultTimeout(4500);
  await p.goto("http://127.0.0.1:4173/demo");
  const list = p.locator(".deviceList");
  await list.waitFor();
  for (const selector of [
    ".controllerCard",
    ".servHeader",
    ".room",
    ".sensorCards > article:not(.room)",
  ]) {
    const card = list.locator(selector).first();
    await card.click({ position: { x: 4, y: 32 } });
    assert.equal(await p.locator(".tagEditor:visible").count(), 0, selector);
    await card.locator(".editDevice").click();
    await p.locator(".tagEditor").waitFor();
    await p.keyboard.press("Escape");
    await p.locator(".tagEditor").waitFor({ state: "hidden" });
  }
  const route = list.locator(".deviceRoute");
  assert.equal(await list.locator(".controllerCard .deviceRoute").count(), 0);
  await route.locator(".servRoute").waitFor();
  const thread = list.locator(".threadRoute");
  await thread.getByText("Thread · připojeno").waitFor();
  assert.equal(
    await list
      .locator(".controllerInfo")
      .getByText("Síť čidel a tlačítek")
      .count(),
    0,
  );
  const chip = list.locator(".routeChip");
  await chip.click();
  await p.keyboard.press("Escape");
  assert.equal(await chip.getAttribute("aria-expanded"), "false");
  await chip.click();
  await list.getByText("Přepnout na Bluetooth").click();
  assert.equal(await chip.innerText(), "Bluetooth");
  await p.setViewportSize({ width: 360, height: 800 });
  await route.screenshot({ path: "/tmp/air-route-mobile.png" });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await chip.click();
  await list.getByText("Přepnout na USB").click();
  await p.setViewportSize({ width: 921, height: 1100 });
  const hubInfo = list.locator(".controllerInfo");
  await hubInfo.getByText("Zkontrolovat aktualizace").click();
  await hubInfo.getByText("Simulovat aktualizaci").click();
  await hubInfo.getByText(/Firmware v8 je nainstalovaný/).waitFor();
  await hubInfo.getByText("Zkontrolovat aktualizace").click();
  await list
    .locator(".controllerCard")
    .screenshot({ path: "/tmp/veetr-controller.png" });
  assert.equal(await p.locator("nav").getByText("Zařízení").count(), 0);
  const details = hubInfo.getByText("Klíč místního API");
  await details.click();
  assert.equal(await hubInfo.locator("details[open]").count(), 1);
  const keys = hubInfo.locator(".apiKeys");
  assert.ok(
    await keys.evaluate(
      (el) => parseFloat(getComputedStyle(el).paddingLeft) >= 14,
    ),
  );
  await keys.getByText("Vytvořit klíč").click();
  await keys.getByText("DEMO-VEETR-AIR-1").waitFor();
  await keys.getByText("Skrýt").click();
  assert.equal(await keys.getByText("Přidat další klíč").count(), 0);
  await hubInfo.screenshot({ path: "/tmp/air-api-panel.png" });
  await p.setViewportSize({ width: 360, height: 800 });
  await hubInfo
    .locator(".apiPanel")
    .screenshot({ path: "/tmp/air-api-mobile.png" });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 921, height: 1100 });
  const rotate = keys.getByText("Vygenerovat nový klíč");
  p.once("dialog", (dialog) => dialog.dismiss());
  await rotate.click();
  assert.equal(await keys.locator("[role=status]").count(), 0);
  p.once("dialog", (dialog) => dialog.accept());
  await rotate.click();
  await keys.getByText("DEMO-VEETR-AIR-2").waitFor();
  await keys.getByText("Skrýt").click();
  await keys.getByText("Pouze čtení").waitFor();
  p.once("dialog", (dialog) => dialog.accept());
  await keys.getByText("Odvolat").click();
  await keys.getByText("Vytvořit klíč").waitFor();
  await details.click();
  const peak = await p.locator(".peak").innerText();
  const unit = list.locator(".servCard");
  assert.equal(
    await p.getByText("Zehnder ComfoAir 180", { exact: true }).count(),
    1,
  );
  await unit.locator(".demoUnit .airTemps").waitFor();
  assert.equal(await unit.locator(".badge").count(), 0);
  await unit.locator(".controls button").click();
  await unit.locator(".badge").getByText("Intenzivní").waitFor();
  await unit.locator(".controls button").click();
  await unit.locator(".vent select").selectOption("3");
  assert.equal(await unit.locator(".badge").count(), 0);
  assert.ok(
    await list.locator(".deviceTitle").evaluateAll((titles) =>
      titles.every((title) => {
        const photo = title
          .closest("section,article")
          .querySelector(".devicePhoto,.servFan");
        return (
          photo.getBoundingClientRect().right <=
          title.getBoundingClientRect().left
        );
      }),
    ),
  );
  await unit.locator(".speed").getByText("Stupeň 3").waitFor();
  await unit.locator(".vent select").selectOption("0");
  assert.equal(await p.locator(".tagEditor").count(), 0);
  await route.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const top = await unit.boundingBox();
  const person = await route.locator(".routePerson").boundingBox();
  const hub = await list.locator(".controllerCard").boundingBox();
  assert.equal(top.width, hub.width);
  assert.ok(
    person.width <= hub.width / 2 &&
      person.y > top.y + top.height &&
      person.y + person.height < hub.y,
  );
  await p.screenshot({
    path: "/tmp/air-route-overview.png",
    clip: {
      x: hub.x - 4,
      y: person.y - 110,
      width: hub.width + 8,
      height: hub.y + hub.height - person.y + 130,
    },
  });
  await thread.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const branch = await thread.boundingBox();
  await p.screenshot({
    path: "/tmp/air-thread.png",
    clip: {
      x: branch.x - 4,
      y: branch.y - 135,
      width: branch.width + 8,
      height: 360,
    },
  });
  await unit.screenshot({ path: "/tmp/veetr-unified.png" });
  await list.screenshot({ path: "/tmp/veetr-tag-cards.png" });
  await list.locator(".servCard").getByText("Zehnder ComfoAir 180").waitFor();
  await list.locator(".filters").getByText("Technická místnost").click();
  assert.equal(await list.locator(".room").count(), 1);
  assert.equal(await list.locator(".servCard:visible").count(), 1);
  await list.locator(".filters").getByText("Vše", { exact: true }).click();
  await list.locator(".servCard .editDevice").click();
  const picker = p.getByLabel("Model jednotky");
  assert.equal(await picker.inputValue(), "ca180");
  await p.locator(".tagEditor").screenshot({ path: "/tmp/veetr-model.png" });
  assert.equal(await picker.locator("option").count(), 15);
  for (const id of await picker
    .locator("option")
    .evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean))) {
    await picker.selectOption(id);
    const photo = p.locator(".modelPicker img");
    await photo.evaluate((img) => img.decode());
    assert.equal(await photo.getAttribute("src"), "/units/" + id + ".webp");
  }
  await picker.selectOption("ca350");
  assert.equal(
    await p.locator(".tagEditor input").first().inputValue(),
    "Zehnder ComfoAir 350",
  );
  await p.locator(".modelPicker small").waitFor();
  await picker.selectOption("");
  await p.locator(".modelPicker .servFan").waitFor();
  await p.locator(".tagEditor input").first().fill("Rekuperace v dílně");
  await picker.selectOption("ca180");
  assert.ok(
    await p.locator(".modelPicker img").evaluate((img) => img.naturalWidth > 0),
  );
  await p.locator(".tagEditor input").last().fill("Dílna");
  await p.getByText("Uložit", { exact: true }).click();
  await list.locator(".filters").getByText("Dílna", { exact: true }).click();
  await list.locator(".servCard").getByText("Rekuperace v dílně").waitFor();
  assert.equal(await list.locator(".controllerCard,article").count(), 0);
  assert.equal(await thread.count(), 0);
  await list.locator(".filters").getByText("Vše", { exact: true }).click();
  await list.locator(".room .editDevice").first().click();
  await p.locator(".tagEditor input").first().fill("Čidlo u okna");
  await p.locator(".tagEditor input").last().fill("Chata, Chata, Patro");
  await p.getByText("Uložit", { exact: true }).click();
  const select = async (name) =>
    list.locator(".filters").getByRole("button", { name, exact: true }).click();
  await select("Chata");
  assert.equal(await list.locator("article").count(), 1);
  assert.equal(await p.locator(".peak").innerText(), peak);
  await p.locator(".airChart").getByText("Čidlo u okna").first().waitFor();
  assert.equal(
    await p.locator(".airChart").getByText("Dětský pokoj").count(),
    0,
  );
  await select("Tlačítka");
  assert.equal(await list.locator(".servCard:visible").count(), 0);
  assert.equal(await list.locator("article").count(), 1);
  assert.equal(await p.locator(".airChart").count(), 0);
  await select("Vše");
  await p.setViewportSize({ width: 360, height: 800 });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
  );
  await list.screenshot({ path: "/tmp/veetr-mobile-tree.png" });
  await list
    .locator(".room")
    .first()
    .screenshot({ path: "/tmp/veetr-tag-card.png" });
  console.log("Device tags, peak, charts, buttons and mobile OK");
  // Persist the mock controller outside the page, like the real device.
  let record = "",
    picks = 0;
  await p.exposeFunction("pickUsb", () => ++picks);
  await p.exposeFunction("catalogReply", (hex) => {
    const req = Buffer.from(hex, "hex");
    if (req[0] === 2) {
      if (!req[4]) record = "";
      record += hex.slice(10);
      return Buffer.from([2, record.length / 2]).toString("hex");
    }
    if (!req[1]) return "01ffff0000";
    if (req[1] > 1) return "00";
    return (
      Buffer.from([1, 0, 0, record.length / 2, req[2]]).toString("hex") +
      record.slice(req[2] * 2, req[2] * 2 + 30)
    );
  });
  await p.addInitScript(() => {
    const make = () => {
      let input;
      const push = (line) =>
        input.enqueue(new TextEncoder().encode(line + "\n"));
      return {
        getInfo: () => ({ usbVendorId: 0x303a, usbProductId: 0x1001 }),
        open: async () => {},
        close: async () => {},
        readable: new ReadableStream({
          start(c) {
            input = c;
          },
        }),
        writable: new WritableStream({
          async write(chunk) {
            const cmd = new TextDecoder().decode(chunk).trim();
            if (cmd === "status")
              setTimeout(
                () =>
                  push(
                    "tags v1\ncaps 1 1\nair -1 -1 null\nreading 1 851 25.65 44.25 8\nlink 1 1858 -77\nthread 1 lan 0 rooms 1 mode 0 peak 851 requested 1 actual 0 RAM 33836",
                  ),
                80,
              );
            if (cmd.startsWith("tags "))
              push("tags " + (await window.catalogReply(cmd.slice(5))));
          },
        }),
      };
    };
    Object.defineProperty(navigator, "serial", {
      value: {
        requestPort: async () => {
          await window.pickUsb();
          return make();
        },
        getPorts: async () => [make()],
      },
    });
  });
  await p.goto("http://127.0.0.1:4173/");
  const connect = async () => {
    await p.getByText("Připojit", { exact: true }).click();
    await p.getByText("Připojit přes USB").click();
  };
  await connect();
  await list.locator(".room .editDevice").first().click();
  await p.locator(".tagEditor input").first().fill("Čidlo u okna");
  await p.locator(".tagEditor input").last().fill("Chata, Horní patro");
  await p.getByText("Uložit", { exact: true }).click();
  const verify = async () => {
    for (const text of ["Čidlo u okna", "Chata", "Horní patro"])
      await list.locator(".room").getByText(text, { exact: true }).waitFor();
  };
  await verify();
  assert.equal(
    Buffer.from(record, "hex").toString(),
    "Čidlo u okna\tChata\tHorní patro",
  );
  await p.reload();
  await verify();
  assert.equal(await route.locator(".servRoute:visible").count(), 0);
  await list.locator(".measurementHealth").getByText("1 / 1").waitFor();
  await list.getByText("Diagnostika a správa").click();
  await list.getByText("Záloha a obnova nastavení").click();
  const file = p.waitForEvent("download");
  await list.getByText("Stáhnout zálohu").click();
  const backup = await (await file).path();
  await list.locator(".room .editDevice").click();
  await p.locator(".tagEditor input").first().fill("Čidlo dočasné");
  await p.locator(".tagEditor input").last().fill("Test");
  await p.getByText("Uložit", { exact: true }).click();
  await list.locator(".room").getByText("Čidlo dočasné").waitFor();
  const settings = list.locator(".settingsBackup");
  await settings.locator("input").setInputFiles(backup);
  await settings.locator('select:has(option[value="65535"])').selectOption("");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await settings.getByText("Obnovit vybrané (1)").click();
  await settings.getByText("Nastavení obnoveno.").waitFor();
  await verify();
  await list.getByText("Diagnostika a správa").click();
  await p.setViewportSize({ width: 921, height: 1100 });
  await list.screenshot({ path: "/tmp/veetr-single.png" });
  assert.equal(
    await list
      .locator(".room")
      .evaluate((el) => getComputedStyle(el, "::before").content),
    '""',
  );
  await list.locator(".room .editDevice").click();
  await p.locator(".tagEditor").waitFor();
  await p.keyboard.press("Escape");
  assert.equal(await list.locator(".servCard:visible").count(), 0);
  assert.equal(picks, 1);
  await p.getByText("Odpojit", { exact: true }).click();
  await p.reload();
  await connect();
  await verify();
  assert.equal(picks, 2);
  console.log("USB save, readback, refresh and manual reconnect OK");
} finally {
  await browser.close();
}
