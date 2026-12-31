import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const photo = process.argv[2];
if (!photo) throw Error("Provide a local Matter QR photo");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ locale: "cs-CZ" });
  page.setDefaultTimeout(6000);
  await page.goto("http://127.0.0.1:4173");
  await page.getByText("Vyzkoušet demo").click();
  await page.getByText("Přidat zařízení").click();
  await page.evaluate(
    async ([data, rect]) => {
      const image = new Image();
      image.src = "data:image/jpeg;base64," + data;
      await image.decode();
      navigator.mediaDevices.getUserMedia = async ({ video }) => {
        const w = Math.min(1920, video.width?.ideal || 640),
          h = (w * 9) / 16;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, w, h);
        if (rect) {
          ctx.drawImage(image, ...rect, 0, 0, w, h);
        } else {
          const scale = h / image.height;
          ctx.drawImage(
            image,
            (w - image.width * scale) / 2,
            0,
            image.width * scale,
            h,
          );
        }
        const stream = c.captureStream(5);
        window.track = stream.getVideoTracks()[0];
        return stream;
      };
    },
    [
      readFileSync(process.argv[3] || photo).toString("base64"),
      process.argv[4]?.split(",").map(Number),
    ],
  );
  await page.getByText("Načíst QR kód", { exact: true }).click();
  await page.waitForFunction(() =>
    document.querySelector("input[type=password]").value.startsWith("MT:"),
  );
  await page.waitForFunction(() => window.track.readyState === "ended");
  console.log("Camera stream decoded and stopped");
  const file = page.locator("input[type=file]");
  if (await file.count()) {
    const input = page.locator("input[type=password]");
    const first = await input.inputValue();
    await input.fill("");
    await file.setInputFiles(photo);
    await page.waitForFunction(() =>
      document.querySelector("input[type=password]").value.startsWith("MT:"),
    );
    assert.ok(first === (await input.inputValue()));
    console.log("Photo matches camera");
  }
} finally {
  await browser.close();
}
