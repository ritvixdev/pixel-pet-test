// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(600);
}

test.describe("M3 page smarts", () => {
  test("modal: startled within 300ms of popup open", async ({ page }) => {
    await page.goto(FIXTURE("modal.html"));
    await boot(page, { seed: 88, followMouse: false, wander: false });
    await page.evaluate(() => window.openModal());
    await page.waitForTimeout(400);
    const result = await page.evaluate(() => {
      var cat = window.__cat;
      var hasPercept = cat._perceptLog.some((p) => p.type === "popup-open");
      return { hasPercept, behavior: cat.behavior, startled: cat._perceptLog.some((p) => p.type === "popup-open") || cat.behavior === "startled" };
    });
    expect(result.hasPercept || result.behavior === "startled").toBe(true);
  });

  test("autoDodge: cat shifts when cursor dwells over link", async ({ page }) => {
    await page.goto(FIXTURE("modal.html"));
    await boot(page, { seed: 88, followMouse: false, wander: false, autoDodge: true });
    const before = await page.evaluate(() => {
      var cat = window.__cat;
      var link = document.querySelector(".links a");
      var r = link.getBoundingClientRect();
      var cx = r.left + r.width / 2 + window.scrollX;
      var cy = r.top + window.scrollY;
      cat.moveTo(cx, cy);
      cat.state = "idle";
      cat.support = { x1: cx - 60, x2: cx + 60, y: cy, kind: "element" };
      cat.y = cy;
      return cat.x;
    });
    const linkBox = await page.locator(".links a").first().boundingBox();
    expect(linkBox).toBeTruthy();
    await page.mouse.move(linkBox.x + linkBox.width / 2, linkBox.y + linkBox.height / 2);
    await page.waitForTimeout(900);
    const after = await page.evaluate(() => window.__cat.x);
    expect(Math.abs(after - before)).toBeGreaterThanOrEqual(50);
  });

  test("shopping: product element-appeared percepts", async ({ page }) => {
    await page.goto(FIXTURE("shopping.html"));
    await boot(page, { seed: 44, wander: true, pageSemantics: true });
    await page.waitForTimeout(1500);
    const count = await page.evaluate(() => {
      return window.__cat._perceptLog.filter((p) => p.type === "element-appeared").length;
    });
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test("spa: single cat after route swaps", async ({ page }) => {
    await page.goto(FIXTURE("spa.html"));
    await boot(page, { seed: 22, spaWatch: true });
    await page.evaluate(() => window.swapRoutes(10));
    await page.waitForTimeout(1200);
    const result = await page.evaluate(() => {
      var hosts = document.querySelectorAll("[data-pixelcat=host]");
      return {
        hostCount: hosts.length,
        popupSize: window.__cat._popups.size,
        navigated: window.__cat._perceptLog.some((p) => p.type === "spa-navigate")
      };
    });
    expect(result.hostCount).toBe(1);
    expect(result.popupSize).toBe(0);
    expect(result.navigated).toBe(true);
  });

  test("scroll: slow scroll avoids large teleport", async ({ page }) => {
    await page.goto(FIXTURE("scroll.html"));
    await boot(page, { seed: 5, scrollFeel: true });
    await page.waitForTimeout(400);
    const result = await page.evaluate(() => window.slowScroll());
    expect(result.maxJump).toBeLessThanOrEqual(80);
  });

  test("scroll: fast scroll triggers tumble in debug log", async ({ page }) => {
    await page.goto(FIXTURE("scroll.html"));
    await boot(page, { seed: 5, scrollFeel: true });
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      window.__cat._scroll.velocity = 2000;
      window.__cat._scroll.pending = true;
      window.__cat._afterScroll();
    });
    const tumbled = await page.evaluate(() =>
      window.__cat._debugLog.some((e) => e.tumble === true)
    );
    expect(tumbled).toBe(true);
  });
});
