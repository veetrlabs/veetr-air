import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    locale: "cs-CZ",
    viewport: { width: 375, height: 812 },
  });
  page.setDefaultTimeout(15000);
  await page.goto(process.env.AIR_URL || "http://127.0.0.1:4173");
  await page.evaluate(() => {
    let push;
    Object.defineProperty(navigator, "serial", {
      value: {
        requestPort: async () => ({
          open: async () => {},
          close: async () => {},
          readable: new ReadableStream({
            start(c) {
              push = (s) => c.enqueue(new TextEncoder().encode(s + "\n"));
            },
          }),
          writable: new WritableStream({
            write(chunk) {
              const cmd = new TextDecoder().decode(chunk).trim();
              if (cmd.startsWith("clock ")) window.clockSet = true;
              if (cmd === "status")
                push(
                  "minutes v1 " +
                    Math.floor(Date.now() / 1000) +
                    " 1\ncaps 1 65\nair -1 -1 null\nreading 1 851 25.65 44.25 8\nlink 1 1858 -77\nthread 1 lan 0 rooms 1 mode 0 peak 851 requested 1 actual 0 RAM 33836",
                );
              if (cmd.startsWith("minutes ")) {
                const first = +cmd.split(" ")[1];
                for (let i = first; i < first + 32; i++)
                  push("minute " + i * 60 + " 800 2190 5500 50 -75");
                push("minutes end " + first + " 32 1");
              }
            },
          }),
        }),
      },
    });
  });
  await page.getByText("Připojit", { exact: true }).click();
  await page.getByText("Připojit přes USB").click();
  await page.getByText(/Minutové záznamy/).waitFor();
  assert.ok(await page.evaluate(() => window.clockSet));
  for (const n of [1, 6, 12, 24, 48]) {
    const button = page.getByRole("button", { name: n + " h", exact: true });
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  const result = page.waitForEvent("download");
  await page.getByRole("button", { name: /archiv CSV/ }).click();
  const file = await result;
  const csv = await (
    await import("node:fs/promises")
  ).readFile(await file.path(), "utf8");
  assert.ok(csv.trim().split("\n").length >= 2880);
  console.log("USB clock, 48 h archive, mobile layout, CSV OK");
} finally {
  await browser.close();
}
