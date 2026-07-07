// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(500);
}

test.describe("M5 game layer", () => {
  test("achievements: jump counter increments", async ({ page }) => {
    await page.goto(FIXTURE("article.html"));
    await boot(page, { seed: 55, debug: true, crossTab: false });
    const jumps = await page.evaluate(() => {
      var c = window.__cat;
      for (var i = 0; i < 3; i++) {
        c._prevState = "walk";
        c.state = "jump";
        c._physicsStep(1 / 60);
      }
      return c.stats().counters.jumps;
    });
    expect(jumps).toBeGreaterThanOrEqual(3);
  });

  test("care loop: pet increases affection", async ({ page }) => {
    await page.goto(FIXTURE("care.html"));
    await boot(page);
    const after = await page.evaluate(() => {
      for (var i = 0; i < 5; i++) window.__cat.pet();
      return window.__cat.stats();
    });
    expect(after.affection).toBeGreaterThanOrEqual(5);
    expect(after.counters.pets).toBeGreaterThanOrEqual(5);
  });

  test("care loop: sleep sprite when energy low", async ({ page }) => {
    await page.goto(FIXTURE("care.html"));
    await boot(page);
    const slept = await page.evaluate(() => {
      window.__cat._affection = 30;
      window.__cat._carePlugin.energy = 0.3;
      window.__cat.state = "idle";
      window.__cat.support = { x1: 0, x2: 500, y: window.__cat.y };
      window.__cat._carePlugin.onTick(window.__cat, 0.1);
      return window.__cat.idleAnimation;
    });
    expect(slept).toBe("sleeping");
  });

  test("sprite manifest: walk uses run row offset", async ({ page }) => {
    await page.goto(FIXTURE("manifest-skin.html"));
    await page.evaluate(() => window.bootCat());
    await page.waitForTimeout(400);
    const positions = await page.evaluate(() => {
      var c = window.__cat;
      c.renderer.setSprite("idle", 0);
      var idle = c.renderer.catEl.style.backgroundPosition;
      c.renderer.setSprite("E", 0);
      var run = c.renderer.catEl.style.backgroundPosition;
      return { idle: idle, run: run };
    });
    expect(positions.run).not.toBe(positions.idle);
    expect(positions.run).toContain("-64px");
  });

  test("colony: two friend sprites present", async ({ page }) => {
    await page.goto(FIXTURE("colony.html"));
    await boot(page);
    await page.waitForTimeout(800);
    const result = await page.evaluate(() => {
      var c = window.__cat;
      var f0 = c._colony.friends[0];
      f0.support = { x1: 0, x2: 800, y: f0.y };
      f0.state = "idle";
      f0.walkTarget = f0.x + 80;
      c._colony.tick(0.5);
      return {
        friends: c._colony.friends.length,
        moved: Math.abs(f0.x - f0.prevX) > 0.5,
        rescan: c.world._rescanCount,
        sprites: c._colony.friends.filter(function (f) { return !!f.el; }).length
      };
    });
    expect(result.friends).toBe(2);
    expect(result.sprites).toBe(2);
    expect(result.moved).toBe(true);
    expect(result.rescan).toBeLessThan(5);
  });

  test("colony: pet friend via hit test", async ({ page }) => {
    await page.goto(FIXTURE("colony.html"));
    await boot(page, { petOnClick: true, draggable: false });
    const coords = await page.evaluate(() => {
      var f0 = window.__cat._colony.friends[0];
      f0.x = 300;
      f0.y = 400;
      f0.support = { x1: 0, x2: 800, y: 400 };
      f0.state = "idle";
      window.__cat.x = 100;
      window.__cat.y = 400;
      return { x: f0.x, y: f0.y - 16 };
    });
    const petsBefore = await page.evaluate(() => window.__cat.stats().counters.pets);
    await page.mouse.click(coords.x, coords.y);
    await page.waitForTimeout(150);
    const petsAfter = await page.evaluate(() => window.__cat.stats().counters.pets);
    expect(petsAfter).toBeGreaterThan(petsBefore);
  });

  test("colony: friend pounce when close", async ({ page }) => {
    await page.goto(FIXTURE("colony.html"));
    await boot(page, { seed: 99 });
    const jumped = await page.evaluate(() => {
      var c = window.__cat;
      var f0 = c._colony.friends[0];
      var f1 = c._colony.friends[1];
      f0.x = 200;
      f1.x = 218;
      f0.y = f1.y = 300;
      f0.support = f1.support = { x1: 0, x2: 800, y: 300 };
      f0.state = f1.state = "idle";
      f0.walkTarget = null;
      f1.walkTarget = null;
      f0.idleTime = 500;
      c._random = function () {
        return 0;
      };
      for (var i = 0; i < 120; i++) {
        c._colony.tick(1 / 60);
        if (f0.state === "jump" || f1.state === "jump") return true;
      }
      return false;
    });
    expect(jumped).toBe(true);
  });

  test("colony: sleep pile stacks +2px", async ({ page }) => {
    await page.goto(FIXTURE("colony.html"));
    await boot(page);
    const offset = await page.evaluate(() => {
      var c = window.__cat;
      var f0 = c._colony.friends[0];
      var f1 = c._colony.friends[1];
      f0.x = f1.x = 250;
      f0.y = f1.y = 300;
      f0.idleAnim = f1.idleAnim = "sleeping";
      f0.sprite = f1.sprite = "sleeping";
      c._colony.draw(1, 1);
      function yFromTransform(el) {
        var m = el.style.transform.match(/translate3d\([^,]+,\s*([^,]+)/);
        return m ? parseFloat(m[1]) : 0;
      }
      return yFromTransform(f1.el) - yFromTransform(f0.el);
    });
    expect(offset).toBe(2);
  });

  test("care loop: persistence restores meters", async ({ page }) => {
    await page.goto(FIXTURE("care.html"));
    await boot(page, { persistence: true, careLoop: true });
    await page.evaluate(() => {
      window.__cat._carePlugin.energy = 0.42;
      window.__cat._carePlugin.comfort = 0.67;
      window.__cat.store.flush();
    });
    await page.reload();
    await page.waitForTimeout(300);
    await boot(page, { persistence: true, careLoop: true });
    const meters = await page.evaluate(() => ({
      energy: window.__cat._carePlugin.energy,
      comfort: window.__cat._carePlugin.comfort
    }));
    expect(meters.energy).toBeCloseTo(0.42, 1);
    expect(meters.comfort).toBeCloseTo(0.67, 1);
  });

  test("butterfly: spawn percept and hunt behavior", async ({ page }) => {
    await page.goto(FIXTURE("butterfly.html"));
    await boot(page);
    await page.evaluate(() => window.forceButterfly());
    await page.waitForTimeout(300);
    const result = await page.evaluate(() => ({
      percept: window.__cat._perceptLog.some((p) => p.type === "butterfly-spawn"),
      behavior: window.__cat.behavior
    }));
    expect(result.percept).toBe(true);
    expect(result.behavior).toBe("hunt");
  });
});
