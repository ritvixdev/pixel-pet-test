// @ts-check
const { test, expect } = require("@playwright/test");
const path = require("path");

const FIXTURE = (name) =>
  "file://" + path.join(__dirname, "..", name).replace(/\\/g, "/");

async function boot(page, opts) {
  await page.evaluate((o) => window.bootCat(o), opts);
  await page.waitForTimeout(600);
}

test.describe("M2 interaction pack", () => {
  test("caret mirror: monospace within 6px", async ({ page }) => {
    await page.goto(FIXTURE("forms.html"));
    await boot(page, { seed: 55, debug: true });
    const err = await page.evaluate(() => {
      var el = document.getElementById("mono");
      el.focus();
      el.value = "Hello World";
      el.setSelectionRange(5, 5);
      var pt = window.measureCaret("mono");
      var rect = el.getBoundingClientRect();
      var mirror = window.__cat.renderer.measureCaretInInput(el);
      var expectedX = mirror.x;
      return Math.abs(pt.x - expectedX);
    });
    expect(err).toBeLessThanOrEqual(6);
  });

  test("caret mirror: proportional within 6px", async ({ page }) => {
    await page.goto(FIXTURE("forms.html"));
    await boot(page, { seed: 55, debug: true });
    const err = await page.evaluate(() => {
      var el = document.getElementById("prop");
      el.focus();
      el.value = "The quick brown";
      el.setSelectionRange(9, 9);
      var pt = window.measureCaret("prop");
      var mirror = window.__cat.renderer.measureCaretInInput(el);
      return Math.abs(pt.x - mirror.x);
    });
    expect(err).toBeLessThanOrEqual(6);
  });

  test("password field: lookAway, no value in mirror", async ({ page }) => {
    await page.goto(FIXTURE("forms.html"));
    await boot(page, { seed: 55, debug: true });
    const result = await page.evaluate(() => {
      var el = document.getElementById("pwd");
      el.focus();
      el.value = "secret123";
      var pt = window.__cat._caretPagePoint(el);
      return { lookAway: pt.lookAway, atEdge: pt.x < el.getBoundingClientRect().right };
    });
    expect(result.lookAway).toBe(true);
    expect(result.atEdge).toBe(true);
  });

  test("typing energy: alert then curled", async ({ page }) => {
    await page.goto(FIXTURE("forms.html"));
    await boot(page, { seed: 55, debug: true });
    const modes = await page.evaluate(async () => {
      var el = document.getElementById("mono");
      el.focus();
      for (var i = 0; i < 12; i++) {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
        window.__cat._onTypingKey(el);
        await new Promise((r) => setTimeout(r, 40));
      }
      var alert = window.__cat.caretMode;
      window.__cat._typing.lastKey = Date.now() - 11000;
      window.__cat._tickCaretEnergy(0.1);
      var curled = window.__cat.caretMode;
      return { alert, curled };
    });
    expect(modes.alert).toBe("alert");
    expect(modes.curled).toBe("curled");
  });

  test("pounce: FSM triggers leap when cursor is in range", async ({ page }) => {
    await page.goto(FIXTURE("mouse.html"));
    const jumped = await page.evaluate(async () => {
      bootCat({ seed: 77, pounceEnabled: true, wander: false, followMouse: false });
      await new Promise((r) => setTimeout(r, 400));
      var shelf = document.querySelector(".shelf");
      var r = shelf.getBoundingClientRect();
      var ty = r.top + window.scrollY;
      var tx = r.left + 300 + window.scrollX;
      window.__cat.x = tx - 50;
      window.__cat.y = ty;
      window.__cat.state = "idle";
      window.__cat.support = {
        x1: r.left + window.scrollX,
        x2: r.right + window.scrollX,
        y: ty,
        kind: "element"
      };
      window.__cat.goal = { x: tx, y: ty, kind: "mouse" };
      window.__cat._mouseVel = { vx: 0, vy: 0 };
      window.__cat._setMousePhase("chase");
      window.__cat._tickMouseBehavior(1 / 60);
      return window.__cat.state === "jump" && window.__cat.mousePhase === "pounce";
    });
    expect(jumped).toBe(true);
  });

  test("pounce: arc lands near stationary cursor", async ({ page }) => {
    await page.goto(FIXTURE("mouse.html"));
    const result = await page.evaluate(async () => {
      bootCat({ seed: 77, pounceEnabled: true, wander: false, followMouse: false });
      await new Promise((r) => setTimeout(r, 300));
      var shelf = document.querySelector(".shelf");
      var r = shelf.getBoundingClientRect();
      var ty = r.top + window.scrollY;
      var tx = r.left + 350 + window.scrollX;
      window.__cat.x = tx - 55;
      window.__cat.y = ty;
      window.__cat.support = {
        x1: r.left + window.scrollX,
        x2: r.right + window.scrollX,
        y: ty,
        kind: "element"
      };
      var jump = window.__cat._computePounceJump(tx, ty);
      window.__cat.vx = jump.vx;
      window.__cat.vy = jump.vy;
      window.__cat.state = "jump";
      window.__cat.mousePhase = "pounce";
      await new Promise((r) => setTimeout(r, 1200));
      return { dist: Math.abs(window.__cat.x - tx) };
    });
    expect(result.dist).toBeLessThan(60);
  });

  test("throw physics: release imparts velocity", async ({ page }) => {
    await page.goto(FIXTURE("static.html"));
    await boot(page, { seed: 1, debug: true, followMouse: false });
    const thrown = await page.evaluate(() => {
      return new Promise((resolve) => {
        var cat = window.__cat;
        cat.moveTo(200, 200);
        cat.state = "idle";
        cat.support = { x1: 0, x2: 900, y: 200, kind: "floor", isFloor: true };
        var samples = [{ x: 200, y: 200, t: Date.now() }];
        for (var i = 1; i <= 5; i++) {
          samples.push({ x: 200 + i * 30, y: 200 - i * 10, t: Date.now() + i * 16 });
        }
        cat._releaseThrow(samples);
        var vx = cat.vx;
        var vy = cat.vy;
        setTimeout(() => {
          resolve({
            vx: vx,
            vy: vy,
            moved: Math.abs(cat.x - 200) > 20 || Math.abs(cat.y - 200) > 10
          });
        }, 600);
      });
    });
    expect(Math.abs(thrown.vx) + Math.abs(thrown.vy)).toBeGreaterThan(50);
    expect(thrown.moved).toBe(true);
  });

  test("toy: ball spawns and cat interacts 15s", async ({ page }) => {
    await page.goto(FIXTURE("toy.html"));
    const result = await page.evaluate(() => window.spawnBallAndPlay());
    expect(result.hasBall).toBe(true);
    expect(result.interactions).toBeGreaterThan(3);
  });
});
