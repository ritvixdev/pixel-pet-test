// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

test.describe("M4 browser-ready extension", () => {
  test("embedded skin: data URI on img-src none CSP page", async ({ page }) => {
    await page.goto(FIXTURE("hostile-csp.html"));
    await page.evaluate(() => window.bootCat());
    await page.waitForTimeout(500);
    const skin = await page.evaluate(() => {
      return window.__cat && window.__cat.opts.skin;
    });
    expect(skin.indexOf("data:image/gif;base64,")).toBe(0);
  });

  test("persistence: reload restores position within 16px", async ({ page }) => {
    await page.goto(FIXTURE("persistence.html"));
    await page.evaluate(() => window.bootCat());
    await page.waitForTimeout(400);
    const saved = await page.evaluate(() => window.savePos(280, 140));
    await page.reload();
    await page.evaluate(() => window.bootCat());
    await page.waitForTimeout(400);
    const pos = await page.evaluate(() => ({ x: window.__cat.x, y: window.__cat.y }));
    expect(Math.abs(pos.x - saved.x)).toBeLessThanOrEqual(16);
    expect(Math.abs(pos.y - saved.y)).toBeLessThanOrEqual(52);
  });

  test("stats: affection increments on pet", async ({ page }) => {
    await page.goto(FIXTURE("persistence.html"));
    await page.evaluate(() => window.bootCat());
    await page.waitForTimeout(300);
    const before = await page.evaluate(() => window.__cat.stats().affection);
    await page.evaluate(() => window.__cat.pet());
    const after = await page.evaluate(() => window.__cat.stats().affection);
    expect(after).toBe(before + 1);
  });

  test("cross-tab: only one cat host across three tabs", async ({ context }) => {
    const url = "http://127.0.0.1:4173/test/cross-tab.html";
    const pages = await Promise.all([
      context.newPage(),
      context.newPage(),
      context.newPage()
    ]);
    for (var i = 0; i < pages.length; i++) {
      await pages[i].goto(url);
      await pages[i].evaluate(() => localStorage.clear());
    }
    await pages[0].evaluate(() => window.bootCat());
    await pages[0].waitForTimeout(200);
    await pages[1].evaluate(() => window.bootCat());
    await pages[1].waitForTimeout(200);
    await pages[2].evaluate(() => window.bootCat());
    await pages[0].bringToFront();
    await pages[0].evaluate(() => {
      if (!window.__pixelCatInstance || !window.__pixelCatInstance.running) {
        window.bootCat();
      }
    });
    await pages[0].waitForTimeout(800);
    var count = 0;
    for (var j = 0; j < pages.length; j++) {
      count += await pages[j].evaluate(
        () => document.querySelectorAll("[data-pixelcat=host]").length
      );
    }
    expect(count).toBe(1);
    for (var k = 0; k < pages.length; k++) await pages[k].close();
  });
});
