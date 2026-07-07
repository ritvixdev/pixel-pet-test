# PixelCat v0.6 — Code Audit & Fix Instructions for AI Agents

> ⚠️ **SUPERSEDED (2026-07-05): Do not execute these fix tiers. Read `RESET.md` instead.** The owner chose to reset to the v0.1 classic behavior rather than continue patching v0.6.x. This audit remains useful as a bug reference for anything carried over (viewport clamp, platform dedup, gravity units, extension packaging fixes).

*Audited 2026-07-05 against PLAN.md. Read this top to bottom; fix in the order given. Every fix must respect PLAN.md principles P0–P6 and ship inside `pixel-cat.js` (copy to `extension/pixel-cat.js` after).*

## Verdict in one paragraph

The architecture is good: all planned modules (Engine/World/Senses/Brain-ish/Renderer/Store/TabSync/plugins) exist in one zero-dependency UMD file (~3,400 lines, ~120KB with the embedded Maia skin — acceptable; minified would be ~45KB). The cat is feature-complete on paper for M1–M5. But there are **2 bugs that mis-tune the entire physics feel, 1 that silently kills the cat over time, 2 that violate the performance budget on real pages, 1 that breaks cross-tab, and 2 dead extension features**. Playwright reports "passed" — the suite is not catching any of these, so it needs the regression tests listed at the end. Fix Tier 1 before touching anything else.

---

## ⭐ USER FEEDBACK (2026-07-05) — THE CALM CAT DIRECTIVE

The owner tested v0.6 and rejected the current feel. His words, distilled: *the cat is hyperactive and distracting; motion is too fast; she runs off the edges of the screen and flails there continuously; she leaps upward in blank space and floats slowly down for no reason; she roams anywhere on the page instead of living on the words; v0.1 felt more natural.* **This is now a product requirement that outranks every personality feature:**

> **The cat is calm by default.** She mostly sits, naps, and slowly strolls along text lines. She initiates very little on her own — she *responds* when the user does something (moves the mouse near her, types, drags, clicks). She never leaves the visible screen. She never jumps except from one platform to another platform. Slow is the baseline; speed is reserved for rare, brief, user-triggered moments (a pounce, a fling recovery).

Every reported symptom traces to a specific defect. Fix them as Tier 1 items B19–B21 (same priority as B1–B8) plus the Calm Defaults table:

### B19. All random behaviors fire ~6× too often — the hyperactivity root cause
When the engine went from 10Hz ticks (v0.1) to 60Hz physics steps, per-tick probabilities were copied unchanged. `_tickIdle` rolls `random()*120` for wander and `random()*160` for idle antics **60 times a second** instead of 10 — so wandering triggers roughly every ~2s and antics constantly, where v0.1 wandered rarely. Same class of error anywhere `_random()` is rolled per physics step (colony friend decisions, cookie theater 0.02/scan, investigate curiosity roll).
**Fix:** convert every probabilistic trigger to a *rate per second* evaluated with dt: `if (this._random() < ratePerSecond * dt)`. Set calm rates: wander ≈ once per 3–5 **minutes** (`ratePerSecond ≈ 0.004`), idle antic (sleep/scratch) ≈ once per 45–90s, and multiply wander rate by `(1 - laziness)`. After the fix, a 5-minute seeded run on article.html must show ≤ 2 self-initiated relocations.

### B20. She walks off the screen — the viewport clamp was lost in the rewrite
v0.1 clamped position every tick (`x = clamp(x, 16, innerWidth-16)`, same for y). v0.6 has **no viewport clamping anywhere**, and worse, `_scrollEntrance` deliberately places her off-screen (`x = scrollX - 20` / `scrollX + vw + 20`) to "walk in"; combined with `_afterScroll` re-firing this loops her at the edge — the "continuously waving at the edge at great speed" the owner saw. Mouse-lead prediction (`cursor + vel*0.3`) also produces off-viewport goals she chases past the edge.
**Fix:** (1) hard-clamp `this.x` to `[scrollX+16·scale, scrollX+vw−16·scale]` and `this.y` to `[scrollY+8, floorY]` at the end of every physics step, all states except `drag`; (2) clamp every goal/walkTarget into the same bounds when set (including mouse-lead); (3) scroll entrance spawns *inside* the viewport at the nearest edge (x clamped in-bounds) and simply falls/walks — never spawn out of bounds; (4) at a viewport edge with nowhere to go, she sits and does `scratchWallE/W` once, then idles — the classic oneko wall behavior, not flailing.

### B21. Jumping and drifting in blank space — jumps must be platform-to-platform only
She leaps upward over empty page and floats down (the owner is right that it looks senseless — it's partly B1's moon gravity making every hop a balloon ride, and partly jumps fired without a landing platform): `_triggerStartled` launches a `jumpPower*0.8` leap with **no target**, the Enter-key hop jumps in place from anywhere, `_scrollEntrance` top-entry uses an untargeted leap, and pounce can fire at a cursor hovering over blank space.
**Fix:** (1) fix B1 first (gravity 500) so any airtime is short; (2) rule: `state="jump"` may only be entered via `_computeJump/_computePounceJump` toward a platform destination that exists (`_platformBelow` at the target resolves to a non-floor platform, or the floor itself for pounce landings) — enforce in one place, a `_jumpTo(dest)` helper all callers must use; (3) Startled becomes a small in-place hop (`jumpPower*0.25`, lands back on the same support, support preserved) + alert sprite; (4) Enter-hop likewise a tiny in-place hop; (5) when a goal sits over blank space (mouse in the void), she walks along her current platform to the nearest x under the cursor, looks up (`alert`), and waits — cats don't leap into voids.

### Calm Defaults table (change `DEFAULTS` + extension `DEFAULT_CFG` to match)

| Option | Now | Calm default | Why |
|---|---|---|---|
| `speed` (walk) | 120 | **70** | leisurely stroll is the baseline |
| `maxRunSpeed` | 220 | **170**, used only in `chase`/`pounce`/fling recovery | speed = rare and user-triggered |
| `stalkSpeed` | 45 | 40 | fine, keep slow |
| wander trigger | ~every 2s (bug B19) | once per 3–5 min | she lives on her paragraph, not the whole map |
| wander destination | any platform on page | platform within **300px** of current position, prefer same/adjacent line | short strolls, not cross-page treks |
| mouse-chase trigger distance | >110px, any movement | >140px **and** cursor active in the last 2s | react to the user, don't hunt idle cursors |
| pounce | every close+slow cursor | + **10s cooldown**, skip roll vs `laziness` | pouncing is a treat, not a tic |
| idle antics (sleep/scratch) | ~constant (B19) | every 45–90s; sleeping favored 2:1 | naps are the brand |
| `personality.laziness` | 0.5 | **0.7** | calm bias everywhere it's consulted |
| zoomies / butterfly / cookie theater | as shipped | keep, but ≤ once per 10 min combined, never within 60s of page load | rare theater delights; frequent theater distracts |

**Calm acceptance test (add to e2e):** seeded 5-minute run on `test/article.html` with NO user input: cat must spend ≥ 70% of physics steps in `idle` (incl. sleeping), make ≤ 2 relocations, `state="jump"` entered ≤ 3 times total, and x/y never outside the viewport bounds. A second run WITH scripted mouse/typing events must show her responding within 1.5s of each event — responsive, not restless.

---

## TIER 1 — Critical bugs (fix first, in this order)

### B1. Gravity is 10× too weak — the whole game feels like the moon
`DEFAULTS.gravity: 50` (px/s²). The v0.1→v0.2 unit conversion was wrong: old value was 5 px/tick² at 10fps → 5/(0.1²) = **500 px/s²**. Proof of regression: with jumpPower 300 and g=500, jump apex = 300²/(2·500) = 90px ≈ `maxJumpHeight: 100` (consistent); with g=50 the apex math implies 900px and 6-second flights, and `_computeJump` produces absurd flight times (tUp = 300/50 = 6s).
**Fix:** set `gravity: 500`. Re-verify: jump apex ≈ 90–100px reached in ~0.6s; falls feel snappy; ball toy arcs look right (it shares `opts.gravity`). Add the regression test in §Tests.

### B2. Intermittent ReferenceError that eventually kills the cat
`_tickIdle` wander fallback (`pageSemantics` IMG branch): `wp.y > top && wp.y < bottom` — `top` and `bottom` are **undefined in this scope** (`top` silently resolves to `window.top`, `bottom` throws ReferenceError). Each throw is caught by `_frame`'s try/catch and bumps `_consecutiveErrors`; after 5 the engine calls `stop()` — the cat silently disappears mid-session.
**Fix:** define `var top = window.scrollY + 30, bottom = window.scrollY + window.innerHeight - 30;` in that block (mirror `_randomVisiblePlatform`). Also change `_handleError`: only hard-stop on 5 errors *within 10 seconds*, not 5 over a whole session — transient errors shouldn't be a death sentence.

### B3. `_syncLivePlatform` teleports the cat to the top of paragraphs
For `kind: "text"` platforms, `support.el` is the *container* element, but `_syncLivePlatform` overwrites the platform with `el.getBoundingClientRect()` — the container's box, not the line box. Standing on line 3 of a paragraph snaps the cat to the paragraph's top edge and recenters her x.
**Fix:** only live-sync platforms whose rect IS the element box (`kind === "element" | "overlay" | "floor"`). For text platforms, re-derive the *specific line* by re-running `range.getClientRects()` and matching the rect nearest the stored y (tolerance ±8px); if no match, emit `platform-lost` and let her fall.

### B4. Per-frame full rescan of the support element — performance budget blown
`_frame` calls `world.remeasureLive(this._liveEls())` **every rAF frame**; `remeasureLive → scanElement` does removePlatformsForEl (full array filter) + a TreeWalker text scan + `sortPlatforms` (sort + bucket rebuild) — every frame, forever, whenever the cat stands on anything with an `el`. This alone violates P2 on any real page.
**Fix:** re-measure live elements at most every 250ms, and only when cheap change detection fires first: compare `el.getBoundingClientRect().top/left` (2 reads, no writes) against cached values; only run the full scanElement when they moved. Keep the every-frame path for nothing.

### B5. Platform list is mostly duplicates; cap starves real content
`_elementSelector` includes container tags (`div,p,li,blockquote,h1..`) and `scanTextInElement(el)` walks the **entire subtree** of each. A text line inside `p` inside `div` inside `div#app` gets added once per ancestor — and since `fullScan` iterates in document order, the first body-level `div` consumes the whole `maxPlatforms: 350` budget before individual elements are reached. Real pages end up with a duplicate-riddled, incomplete world.
**Fix:** in `scanTextInElement`, only accept text nodes whose `parentElement === el` (direct children), OR dedupe globally by rounded rect key (`round(x1)|round(x2)|round(y)`) in a Set during a scan. Prefer both. After fixing, assert on test/article.html that no two platforms share a rect key and that platforms exist below the fold boundary of the initial cap.

### B6. Cross-tab election is backwards — opening a tab kills the cat everywhere
`tabSync.canStart()` *always* returns true and **writes itself as leader even when a live leader exists**. Sequence: open background tab → it steals leadership → focused tab sees storage change and destroys its cat → background tab's heartbeat notices it isn't focused and yields too → zero cats until a refocus. Additionally `blur` → destroy is churn-heavy.
**Fix:** invert the rules: (1) a tab may only claim leadership when `document.hasFocus()`; (2) `canStart()` returns false (and does NOT write) when a live leader exists and we're not focused; (3) on losing leadership, `stop()` + hide rather than `destroy()`, and re-`start()` on focus — no full teardown; (4) debounce blur-yield by ≥1s to survive devtools/iframe focus flickers.

### B7. Extension keyboard shortcut is dead code
`chrome.commands.onCommand` is registered in **content.js** — the commands API only fires in the extension's background context, so Alt+Shift+C does nothing.
**Fix:** add a minimal `background.js` service worker (`"background": {"service_worker": "background.js"}` in manifest) that listens for the command and flips `disabledSites` in `chrome.storage.sync`; content.js already reacts to storage changes. Delete the dead listener from content.js.

### B8. Extension per-site toggle silently no-ops
popup.js reads the active tab's URL via `chrome.tabs.query`, but manifest permissions are `["storage"]` only — `tab.url` is undefined without the `"tabs"` permission, so `host` is always `""` and the site toggle never stores anything.
**Fix:** add `"tabs"` to permissions (update PRIVACY.md: hostname of active tab read only when the popup is open, never transmitted). Verify the toggle round-trips on a real site.

---

## TIER 1b — v0.6.1 live-test regressions (found running the demo in Chrome, 2026-07-05; fix with Tier 1)

**B22. `behavior:"startled"` gets stuck forever after page load.** Observed live: `_startledUntil` expired 3+ minutes earlier, state `idle`, yet behavior stayed `"startled"` indefinitely. The v0.6.1 rework of `_tickBehaviorPriority` lost the exit path (the old `now() >= _startledUntil && state !== jump/fall → setBehavior("none")` branch no longer fires). Restore an unconditional expiry check at the top of the startled branch; add a regression assert (behavior returns to `"none"` within `startleMs + 2s` of any startle).

**B23. Pursuit gives up instead of repositioning — she camps at the page margin.** Observed live: cat on the floor at x≈120 (left of the text column, which starts at x≈483). Cursor over text → goal set → `_pursue` finds the destination *above*, `_findHop` finds no platform within 130px of her x → immediate give-up + 4s `giveUpUntil`. Every subsequent mouse move lands inside the give-up window, so she appears deaf to the user and never leaves the margin. Fix: when the destination is above and no hop exists, first WALK toward `goal.x` along the current platform (this brings her under the text column), then re-evaluate hops on arrival; only give up if still unreachable from below the target x. This also fixes the cold-start case since spawn x (120) is left of most content columns — alternatively spawn her under the main text column (use the widest text platform's center x instead of the fixed 120).

## TIER 2 — Feel & correctness bugs (fix after Tier 1)

**B9. Petting spam.** The mousemove-over-cat branch sets `idleAnimation="scratchSelf"; idleAnimationFrame=0` and rolls a 10% heart on *every* mousemove event (~60–120/s): animation locks at frame 0 and hearts machine-gun. Rate-limit: purr trigger at most every 600ms; hearts at most 1 per 1.5s from hover (petting via click stays as is).

**B10. Cookie theater never ends.** `behavior="cookieTheater"` has no exit and re-zeroes the scratch frame every physics tick once near the banner — she scratches at frame 0 forever and the behavior flag never clears. Give it a 4–6s duration, play the scratch animation via the normal idle path (set once, don't reset), then `_setBehavior("none")` + 60s cooldown per banner element.

**B11. Popup scanning is O(page) too often.** `_scanPopups` runs `document.body.querySelectorAll("*")` every 2s, and `senses.onMutation` runs `node.querySelectorAll("*")` per added subtree. On busy pages (the shopping fixture, real SPAs) this is the biggest CPU line item after B4. Fix: (1) periodic sweep only over cheap candidates: `dialog, [role=dialog], [aria-modal=true], body > *` — never `*`; (2) in onMutation, check the added root and only its `:scope dialog, :scope [role=dialog], …` descendants; (3) keep the 2s throttle.

**B12. Clinginess goal to (0,0).** Care-loop plugin sets `cat.goal = {x: cat.mousePage.x, …}` even if the mouse has never moved (mousePage is 0,0) — cat walks to the page corner. Guard: only if `_mouseHistory.length > 0`.

**B13. Hit-box ignores scale.** `pickCatAt` tests a 32×32 box, but the sprite renders at `scale` (1.4 in the extension) from origin 50%/100% — the visual cat is bigger than the grab area; edge clicks/drags miss. Multiply the box by `opts.scale` (width 32·s centered, height 32·s upward from feet).

**B14. Colony cats' legs are frozen.** Friend `frame` never increments, so walk sprites stay on frame 0. Bump `f.frame++` on the 10Hz sprite cadence (mirror the primary). Also delete the unreachable second friend-jump branch inside the `Math.abs(tdx) < 120` loop (dead code — the first `if` breaks before it can run).

**B15. Achievement inflation.** The floor platform gets a new hash at every scroll position (`platformsVisited` climbs by scrolling); `paragraphsClimbed` counts every text landing including same-line hops. Fix: hash floor as constant `"floor"`; count a climb only when landing on a text platform *higher* than the launch point (track `y` at jump start).

**B16. Solid paragraph roofs fight one-way text lines.** Any P/DIV ≥40px tall gets a *solid* top-edge platform overlapping its own first text line: jumping up through a paragraph hits the invisible roof (element kind lands from any direction while text is one-way). Make `element`-kind platforms one-way too (land only when falling from above), except `floor`/`overlay`.

**B17. Cleanups.** Remove unused `world.hopsFrom` (duplicates `_findHop`), remove `_tickInvestigate` stub, merge the two window mousemove listeners into one, and make content.js re-boot on `focus` only when there's no live instance or the config hash changed (currently destroys/recreates the cat on every window focus).

---

## TIER 3 — Make her feel more alive (the fun list; after Tiers 1–2)

These are cheap, high-charm behaviors built from the existing sprite set. All go through personality knobs and the RNG (P6).

1. **Head tracking:** while idle, face the cursor's side (facing = sign(mouse.x − cat.x)) with a 300ms lag — she watches you.
2. **Wake-up stretch:** on leaving `sleeping`, play `tired` 3 frames → `scratchSelf` 2 frames before moving. Cats never move straight from sleep.
3. **Landing recovery by height:** big falls (impact > 250) get squash + a 500ms sit (`tired`) before standing — sells weight.
4. **Arrival greeting:** on first spawn, alert → look left → look right (W/E frames) → idle. One-shot, 1.2s.
5. **Post-pounce pride upgrade:** on successful pounce (landed within 24px of cursor), spawn 1 heart + hold `alert` 1s facing the user's last cursor direction. On a *missed* pounce, `scratchSelf` immediately — cats pretend they meant to do that.
6. **Purr loop while petted:** during repeated clicks within 3s, alternate `scratchSelf` frames slowly and emit hearts on each click (already rate-limited per B9).
7. **Typing companionship:** while `caretMode="watch"`, sit 40–80px left of the caret, not on it, and do a slow blink (`tired` 1 frame every ~4s). On `Enter`, the existing hop; on 20s+ typing streaks, curl up next to the field.
8. **Zoomies:** rare (once per ~10 min, scaled by `curiosity`), sprint across the current platform at `maxRunSpeed` with tumble frames, end in scratchSelf. Pure joy, no goal.
9. **Edge peek:** when standing near a platform edge above a long drop, look down (`S` frame 1s) before deciding to jump — telegraphs intent, feels deliberate.
10. **Scroll surfing polish:** while the user scrolls slowly, walk in the scroll direction so she seems to ride the page rather than snap-correct afterward (hook `senses.onScroll` velocity, not just `_afterScroll`).

## Architecture & weight assessment (for the record)

Single-file UMD, zero deps, embedded skin — P0/P3 hold. Module factoring is clean and pluggable; the weak point is that "Brain" arbitration is scattered across `_tickBehaviorPriority`, `_tickMouseBehavior`, goal-kind checks in `_physicsStep`, and inline branches in `_tickIdle`. After Tier 2, consolidate into one `arbitrate()` that returns the winning behavior per PLAN §5's priority table — this is a refactor, not a rewrite; keep external behavior identical (seeded-RNG position logs before/after must match on test/static.html).

## Required new regression tests (add to test/e2e/, all seeded)

1. **Physics tuning:** from standstill jump, assert apex height 80–110px and apex time 0.45–0.75s (catches B1 forever).
2. **Longevity:** 3 min autonomous on article.html with pageSemantics on: assert `cat.running === true` and `_consecutiveErrors === 0` at the end (catches B2-class bugs).
3. **No teleport:** cat standing on a mid-paragraph line for 10s — max per-frame |Δy| < 2px (catches B3).
4. **Perf smoke:** average `_frame` scripting time over 10s idle-on-text < 1.5ms (Playwright `page.evaluate` with performance marks; catches B4/B11 regressions).
5. **World integrity:** after fullScan on article.html, zero duplicate rect keys (catches B5).
6. **Cross-tab:** 3 contexts same origin: exactly one running instance at all times; open/close/background transitions never yield zero cats for > 1s while a focused tab exists (catches B6).
7. **Extension:** background command toggles `disabledSites`; popup site-toggle round-trips with `"tabs"` permission (catches B7/B8).

## Ground rules for whoever picks this up

Do Tier 1 in order (B1→B8, then B19→B21 + Calm Defaults — treat the Calm Cat directive as non-negotiable product law), run the FULL existing suite plus new tests 1–5 and the Calm acceptance test after each fix, then Tier 2, then tests 6–7, then Tier 3 freely. When any Tier 3 personality feature conflicts with calmness, calmness wins — every self-initiated behavior must pass the "would a sleepy real cat bother?" test. Never mark a tier done with a red test. After every engine change: copy to `extension/pixel-cat.js`. Update README's options/behavior tables if defaults change (B1 changes `gravity` — document it). PLAN.md stays the constitution; this audit is the current work order.
