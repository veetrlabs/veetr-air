import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    locale: "cs-CZ",
    viewport: { width: 1125, height: 940 },
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 200));
  });
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const upload = gl.uniformMatrix4fv;
    gl.uniformMatrix4fv = function (...args) {
      const m = args[2];
      if (
        this.canvas.closest?.(".airViewer") &&
        this.getParameter(this.FRAMEBUFFER_BINDING) === null &&
        m[15] === 1 &&
        m[0] > 0 &&
        m[0] < 0.1 &&
        m[5] > 0 &&
        m[10] < 0 &&
        m[1] === 0 &&
        m[4] === 0
      )
        window.viewerScale = [m[0], m[5]];
      return upload.apply(this, args);
    };
  });
  await p.goto((process.env.AIR_URL || "http://127.0.0.1:4192") + "/#model");
  await p.getByText("Odmítnout", { exact: true }).first().click();
  const viewer = p.locator(".airViewer");
  await viewer.scrollIntoViewIfNeeded();
  await p.waitForSelector(".airViewer[data-state=ready]");
  await p.waitForTimeout(500);
  for (const width of [1125, 360]) {
    await p.setViewportSize({ width, height: 940 });
    for (const [i, name] of [
      "closed",
      "open",
      "exploded",

      "rails",
      "magnets",
      "antenna",
    ].entries()) {
      const b =
        i < 3
          ? viewer.locator(".viewerModes button").nth(i)
          : viewer.locator(".viewerPresets button").nth(i - 2);
      await b.click();
      await p.waitForTimeout(990);
      assert.equal(await viewer.getAttribute("data-view"), name);
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      if (i >= 3) {
        const seat = viewer.locator(".viewerAssembly button");
        await seat.click();
        assert.equal(
          await seat.innerText(),
          name === "antenna" ? "Rozložit" : "Nadzvednout",
        );
        await viewer.screenshot({
          path: "/tmp/fit-" + width + "-" + name + ".png",
        });
        await seat.click();
      }
      assert.equal(await viewer.locator(".viewerDesign").count(), 0);
      await viewer.screenshot({
        path: "/tmp/model-" + width + "-" + name + ".png",
      });
    }
    const canvas = viewer.locator("canvas");
    const scale = () => p.evaluate(() => window.viewerScale);
    const before = await scale();
    assert.ok(before);
    await canvas.hover();
    await p.mouse.down();
    await p.mouse.move(width / 2 + 110, 340, { steps: 4 });
    await p.mouse.up();
    assert.deepEqual(await scale(), before);
    await viewer.locator(".viewerTools button").first().click();
    assert.notDeepEqual(await scale(), before);
    const start = await scale();
    await canvas.hover();
    await p.mouse.wheel(0, -100);
    await p.waitForFunction((x) => window.viewerScale[0] > x, start[0]);
    const closer = await scale();
    await canvas.dispatchEvent("wheel", {
      ctrlKey: true,
      deltaY: 14,
      cancelable: true,
    });
    assert.ok((await scale())[0] < closer[0]);
    const boxes = viewer.getByRole("checkbox");
    const restore = viewer.locator(".viewerPresets button").first();
    await restore.click();
    assert.equal(await viewer.locator("input:checked").count(), 7);
    await boxes.nth(5).uncheck();
    await boxes.nth(4).uncheck();
    await boxes.nth(1).uncheck();
    assert.equal(await viewer.locator("input:checked").count(), 4);
    await viewer.locator(".viewerModes button").last().click();
    await p.waitForTimeout(900);
    assert.equal(await viewer.locator("input:checked").count(), 4);
    await viewer.screenshot({ path: "/tmp/air-filter-" + width + ".png" });
    for (const i of [0, 2, 3, 6]) await boxes.nth(i).uncheck();
    await viewer.locator(".viewerEmpty").click();
    assert.equal(await viewer.locator("input:checked").count(), 7);
    await viewer.locator(".viewerExpand").click();
    await p.keyboard.press("Escape");
    assert.equal(await p.locator(".expanded.airViewer").count(), 0);
  }
} finally {
  await browser.close();
}
