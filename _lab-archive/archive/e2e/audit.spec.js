// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(500);
}

test.describe("Audit Tier 1 regressions", () => {
  test("physics: jump apex height and time", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 42, debug: true, crossTab: false, wander: false });
    const result = await page.evaluate(() => {
      var c = window.__cat;
      c.x = 200;
      c.y = 400;
      c.support = { x1: 100, x2: 500, y: 400, kind: "element" };
      c.state = "idle";
      c.vy = -c.opts.jumpPower;
      c.vx = 0;
      c.support = null;
      c.state = "jump";
      var startY = 400;
      var apexY = c.y;
      var apexT = 0;
      for (var i = 0; i < 90; i++) {
        c._physicsStep(1 / 60);
        if (c.y < apexY) {
          apexY = c.y;
          apexT = (i + 1) / 60;
        }
      }
      return { rise: startY - apexY, apexT: apexT };
    });
    expect(result.rise).toBeGreaterThanOrEqual(80);
    expect(result.rise).toBeLessThanOrEqual(110);
    expect(result.apexT).toBeGreaterThanOrEqual(0.45);
    expect(result.apexT).toBeLessThanOrEqual(0.75);
  });

  test("longevity: no error death on article", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 7, pageSemantics: true, crossTab: false });
    await page.waitForTimeout(30000);
    const alive = await page.evaluate(() => ({
      running: window.__cat.running,
      errors: window.__cat._consecutiveErrors
    }));
    expect(alive.running).toBe(true);
    expect(alive.errors).toBe(0);
  });

  test("platform sync: no paragraph teleport", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 11, crossTab: false });
    const maxDy = await page.evaluate(async () => {
      var c = window.__cat;
      var plats = c.world.platforms.filter((p) => p.kind === "text");
      if (!plats.length) return 0;
      var p = plats[Math.floor(plats.length / 2)];
      c.x = (p.x1 + p.x2) / 2;
      c.y = p.y;
      c.support = p;
      c.state = "idle";
      var worst = 0;
      for (var i = 0; i < 600; i++) {
        var prevY = c.y;
        c._syncLivePlatform();
        worst = Math.max(worst, Math.abs(c.y - prevY));
        await new Promise((r) => setTimeout(r, 16));
      }
      return worst;
    });
    expect(maxDy).toBeLessThan(2);
  });

  test("perf: average frame cost under budget", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 3, crossTab: false });
    const avgMs = await page.evaluate(() => {
      var c = window.__cat;
      var samples = [];
      var t0 = performance.now();
      while (performance.now() - t0 < 10000) {
        var s = performance.now();
        c._frame(s);
        samples.push(performance.now() - s);
      }
      return samples.reduce((a, b) => a + b, 0) / samples.length;
    });
    expect(avgMs).toBeLessThan(1.5);
  });

  test("world: no duplicate platform rect keys", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 1, crossTab: false });
    const dups = await page.evaluate(() => {
      window.__cat.world.incrementalScan(true);
      var seen = {};
      var dup = 0;
      window.__cat.world.platforms.forEach((p) => {
        var k = Math.round(p.x1) + "|" + Math.round(p.x2) + "|" + Math.round(p.y);
        if (seen[k]) dup++;
        else seen[k] = true;
      });
      return dup;
    });
    expect(dups).toBe(0);
  });

  test("calm: mostly idle with few jumps when unattended", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 99, crossTab: false, wander: true });
    const calm = await page.evaluate(() => {
      var c = window.__cat;
      c.goal = null;
      c.walkTarget = null;
      var idle = 0;
      var jumps = 0;
      var prev = c.state;
      for (var i = 0; i < 3600; i++) {
        c._physicsStep(1 / 60);
        if (c.state === "idle" || c.idleAnimation === "sleeping") idle++;
        if (c.state === "jump" && prev !== "jump") jumps++;
        prev = c.state;
        var xb = c._viewportXBounds();
        if (c.x < xb.min - 2 || c.x > xb.max + 2) return { ok: false };
        if (c.y < window.scrollY + 4 || c.y > c._floorY() + 2) return { ok: false };
      }
      return {
        ok: true,
        idlePct: idle / 3600,
        jumps: jumps,
        relocations: c._relocations || 0
      };
    });
    expect(calm.ok).toBe(true);
    expect(calm.idlePct).toBeGreaterThanOrEqual(0.7);
    expect(calm.jumps).toBeLessThanOrEqual(3);
    expect(calm.relocations).toBeLessThanOrEqual(2);
  });
});
