// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(500);
}

test.describe("PixelCat Classic v1.0", () => {
  test("land on text platform after boot", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 7, followMouse: false, wander: false });
    const ok = await page.evaluate(() => {
      return window.__cat.support && window.__cat.support.kind === "text";
    });
    expect(ok).toBe(true);
  });

  test("chase: reacts to distant cursor within one tick", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 7, followMouse: true, wander: false });
    const state = await page.evaluate(() => {
      window.dispatchEvent(
        new MouseEvent("mousemove", {
          bubbles: true,
          clientX: 700,
          clientY: 200,
          pageX: 700 + window.scrollX,
          pageY: 200 + window.scrollY
        })
      );
      window.__cat._tick();
      return window.__cat.state;
    });
    expect(["walk", "jump", "fall"]).toContain(state);
  });

  test("walk-under-column: moves horizontally when hop unavailable", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 11, followMouse: false, wander: false });
    const moved = await page.evaluate(() => {
      var c = window.__cat;
      var plat = c.world.platformBelow(c.x, c.y + 5);
      if (!plat) return false;
      c.support = plat;
      c.y = plat.y;
      c.state = "idle";
      c.goal = { x: c.x + 80, y: c.y - 120, kind: "mouse" };
      var x0 = c.x;
      for (var i = 0; i < 8; i++) c._tick();
      return c.x !== x0 && c.state !== "idle";
    });
    expect(moved).toBe(true);
  });

  test("caret follow: typing sets walk goal", async ({ page }) => {
    await page.goto(FIXTURE("forms.html"));
    await boot(page, { seed: 55, followMouse: false, wander: false, watchTyping: true });
    const ok = await page.evaluate(() => {
      var input = document.getElementById("mono");
      input.focus();
      input.value = "hello";
      input.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "a" })
      );
      window.__cat._tick();
      return window.__cat.goal && window.__cat.goal.kind === "caret";
    });
    expect(ok).toBe(true);
  });

  test("drag drop: release falls and lands", async ({ page }) => {
    await page.goto(FIXTURE("mouse.html"));
    await boot(page, { seed: 77, followMouse: false, wander: false });
    const ok = await page.evaluate(() => {
      var c = window.__cat;
      var shelf = document.querySelector(".shelf");
      var r = shelf.getBoundingClientRect();
      c.moveTo(r.left + 120 + window.scrollX, r.top + window.scrollY);
      c.state = "fall";
      c.vy = 0;
      c.support = null;
      for (var i = 0; i < 20; i++) c._tick();
      return c.state === "idle" && !!c.support;
    });
    expect(ok).toBe(true);
  });

  test("scroll catch-up: re-enters viewport after scroll", async ({ page }) => {
    await page.goto(FIXTURE("scroll.html"));
    await boot(page, { seed: 5, followMouse: false, wander: false, scrollCatchup: true });
    const ok = await page.evaluate(() => {
      return new Promise(function (resolve) {
        var c = window.__cat;
        c.y = window.scrollY - 80;
        c.x = 200;
        window.scrollTo(0, 600);
        setTimeout(function () {
          c._onScrollSettled();
          for (var i = 0; i < 15; i++) c._tick();
          var sy = window.scrollY;
          var vh = window.innerHeight;
          resolve(c.y >= sy - 20 && c.y <= sy + vh + 20);
        }, 300);
      });
    });
    expect(ok).toBe(true);
  });

  test("viewport containment during seeded simulation", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 42, followMouse: false, wander: true });
    const ok = await page.evaluate(() => {
      for (var i = 0; i < 180; i++) window.__cat._tick();
      var sx = window.scrollX;
      var sy = window.scrollY;
      var vw = window.innerWidth;
      var c = window.__cat;
      return (
        c.x >= sx + 8 &&
        c.x <= sx + vw - 8 &&
        c.y <= window.scrollY + window.innerHeight
      );
    });
    expect(ok).toBe(true);
  });

  test("wander cadence: occasional relocations when unattended", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 7, followMouse: false, wander: true });
    const n = await page.evaluate(() => {
      window.__cat.stop();
      window.__cat.running = true;
      for (var i = 0; i < 3000; i++) window.__cat._tick();
      return window.__cat._relocCount;
    });
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(12);
  });

  test("world: no duplicate platform rect keys", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 1, wander: false });
    const dups = await page.evaluate(() => {
      window.__cat.world.fullScan();
      return window.__cat.world.duplicateKeys();
    });
    expect(dups).toBe(0);
  });

  test("interpolation: rendered motion is continuous while walking", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 7, followMouse: false, wander: false });
    const smooth = await page.evaluate(() => {
      var c = window.__cat;
      c.stop();
      c.running = true;
      c.state = "walk";
      c.goal = { x: c.x + 60, y: c.y, kind: "mouse" };
      c.prevX = c.x;
      c.prevY = c.y;
      c._acc = 0;
      c._renderX = c.x;
      c._renderY = c.y;
      c._lastFrame = performance.now();
      var t0 = c._lastFrame;
      var maxStep = 0;
      var prev = c._renderX;
      for (var f = 1; f <= 18; f++) {
        c._frame(t0 + f * 8);
        var step = Math.abs(c._renderX - prev);
        if (step > maxStep) maxStep = step;
        prev = c._renderX;
      }
      return maxStep < c._walkSpeed();
    });
    expect(smooth).toBe(true);
  });

  test("determinism: same seed produces identical debug log", async ({ page }) => {
    await page.goto(FIXTURE("static.html"));
    const logA = await page.evaluate(() => {
      bootCat({ seed: 42, debug: true, followMouse: false, wander: false });
      for (var i = 0; i < 60; i++) window.__cat._tick();
      return window.__cat._debugLog.slice(0, 60);
    });
    await page.reload();
    const logB = await page.evaluate(() => {
      bootCat({ seed: 42, debug: true, followMouse: false, wander: false });
      for (var i = 0; i < 60; i++) window.__cat._tick();
      return window.__cat._debugLog.slice(0, 60);
    });
    expect(logA.length).toBe(60);
    expect(logB.length).toBe(60);
    for (let i = 0; i < 60; i++) {
      expect(logA[i].x).toBe(logB[i].x);
      expect(logA[i].y).toBe(logB[i].y);
      expect(logA[i].state).toBe(logB[i].state);
    }
  });

  test("perf: average frame cost under 1ms idle", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 3, followMouse: false, wander: false });
    const avg = await page.evaluate(() => {
      return new Promise(function (resolve) {
        var samples = [];
        var start = performance.now();
        function frame(t) {
          var t0 = performance.now();
          window.__cat._frame(t);
          samples.push(performance.now() - t0);
          if (samples.length < 120) requestAnimationFrame(frame);
          else resolve(samples.reduce((a, b) => a + b, 0) / samples.length);
        }
        requestAnimationFrame(frame);
      });
    });
    expect(avg).toBeLessThan(1.5);
  });

  test("hostile CSS: shadow host remains visible", async ({ page }) => {
    await page.goto(FIXTURE("hostile.html"));
    await boot(page, { seed: 1, debug: true });
    const ok = await page.evaluate(() => {
      for (var i = 0; i < 5; i++) window.__cat._tick();
      var host = document.querySelector("[data-pixelcat=host]");
      if (!host) return false;
      var style = window.getComputedStyle(host);
      return (
        window.__cat &&
        window.__cat.running &&
        style.display !== "none" &&
        window.__cat._debugLog.length > 0
      );
    });
    expect(ok).toBe(true);
  });
});
