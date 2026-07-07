// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(500);
}

test.describe("M1 engine core", () => {
  test("determinism: same seed produces identical debug log", async ({ page }) => {
    await page.goto(FIXTURE("static.html"));
    const logA = await page.evaluate(() => {
      bootCat({ seed: 42, debug: true, followMouse: false });
      return new Promise((resolve) => {
        setTimeout(() => resolve(window.__cat._debugLog.slice(0, 120)), 2500);
      });
    });
    await page.reload();
    const logB = await page.evaluate(() => {
      bootCat({ seed: 42, debug: true, followMouse: false });
      return new Promise((resolve) => {
        setTimeout(() => resolve(window.__cat._debugLog.slice(0, 120)), 2500);
      });
    });
    expect(logA.length).toBeGreaterThan(10);
    expect(logA.length).toBe(logB.length);
    for (let i = 0; i < logA.length; i++) {
      expect(logA[i].x).toBeCloseTo(logB[i].x, 0);
      expect(logA[i].y).toBeCloseTo(logB[i].y, 0);
      expect(logA[i].state).toBe(logB[i].state);
    }
  });

  test("hostile CSS: shadow host remains visible", async ({ page }) => {
    await page.goto(FIXTURE("hostile.html"));
    await boot(page, { seed: 1, debug: true });
    const ok = await page.evaluate(() => {
      var host = document.querySelector("[data-pixelcat=host]");
      if (!host) return false;
      var style = window.getComputedStyle(host);
      return (
        window.__cat &&
        window.__cat.running &&
        style.display !== "none" &&
        window.__cat._debugLog.length > 5
      );
    });
    expect(ok).toBe(true);
  });

  test("carousel: cat tracks moving platform", async ({ page }) => {
    await page.goto(FIXTURE("carousel.html"));
    await boot(page, { seed: 99, debug: true, followMouse: false, wander: false });
    await page.waitForTimeout(800);
    const samples = await page.evaluate(() => {
      return new Promise((resolve) => {
        const xs = [];
        const iv = setInterval(() => {
          if (window.__cat) xs.push(window.__cat.x);
        }, 200);
        setTimeout(() => {
          clearInterval(iv);
          resolve(xs);
        }, 3000);
      });
    });
    expect(samples.length).toBeGreaterThan(5);
    const minX = Math.min(...samples);
    const maxX = Math.max(...samples);
    expect(maxX - minX).toBeGreaterThan(15);
    const onPlatform = await page.evaluate(() => {
      const cat = window.__cat;
      return cat && cat.support && cat.support.el && cat.state !== "fall";
    });
    expect(onPlatform).toBe(true);
  });

  test("rescan budget: fewer than 1 full rescan per 5s on infinite scroll", async ({ page }) => {
    await page.goto(FIXTURE("infinite-scroll.html"));
    await boot(page, { seed: 11, debug: true, followMouse: false });
    const count = await page.evaluate(() => {
      return new Promise((resolve) => {
        const start = window.__cat.world._rescanCount;
        let scrolled = 0;
        const iv = setInterval(() => {
          window.scrollBy(0, 300);
          scrolled++;
        }, 400);
        setTimeout(() => {
          clearInterval(iv);
          resolve(window.__cat.world._rescanCount - start);
        }, 5500);
      });
    });
    expect(count).toBeLessThan(2);
  });

  test("error guard: faulty hook self-disables without page errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(FIXTURE("static.html"));
    await page.evaluate(() => {
      bootCat({ seed: 1, debug: true, followMouse: false });
      window.__cat.use({
        onTick: function () {
          throw new Error("test-boom");
        }
      });
    });
    await page.waitForTimeout(2000);
    const running = await page.evaluate(() => window.__cat.running);
    expect(running).toBe(false);
    const pixelCatErrors = errors.filter((m) => m.includes("test-boom"));
    expect(pixelCatErrors.length).toBe(0);
  });
});
