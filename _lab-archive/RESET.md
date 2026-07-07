# RESET DIRECTIVE — PixelCat Classic (v1.0)

**This document supersedes the milestone roadmap in PLAN.md and the fix tiers in AUDIT.md.** Do not execute those anymore. Read this fully before touching code.

## Why (the owner's verdict, 2026-07-05)

The owner tested every iteration. His verdict: the **v0.1 original was perfect** in feel, and the **browser packaging** (extension, embedded skin, isolation) was perfect. Everything added in between — the 60Hz "game engine" behavior rework, the behavior arbiter, stalk/pounce phases, popup reactions, calm-mode tuning — made the cat worse in both directions: first hyperactive and erratic, then (after calm tuning) catatonic — "she just sits looking at me." He wants the original functionality back, made smooth, made browser-ready. Nothing more.

**Product definition, final:** PixelCat Classic = the v0.1 cat's exact behavior and liveliness + smooth 60fps rendering + the browser packaging that already works. Simplicity is the feature. Every line of behavior code you can't trace to the v0.1 spec below is a bug.

## The architecture: 10Hz brain, 60Hz body

This is the one structural idea to keep from the rework, because it gives smoothness WITHOUT re-deriving any behavior:

- **Brain & physics run at exactly 10Hz** (one "tick" = 100ms, driven by an accumulator inside a rAF loop). All v0.1 logic runs here, with v0.1's original per-tick units — do NOT convert to px/s. gravity is 5 px/tick², walk speed 12 px/tick, jump 30 px/tick, exactly as specified below.
- **Rendering runs every rAF frame**: interpolate the sprite's position between the previous tick position and the current tick position (`pos = prev + (curr − prev) · alpha`) and apply via `transform: translate3d(...) scale(s)`. Sprite frame selection stays on the 10Hz tick (the chunky animation IS the charm; only the *motion* is smoothed).
- Tab hidden → pause the loop. `prefers-reduced-motion` → don't start.

This reproduces the v0.1 feel one-for-one (same decisions per second, same speeds, same randomness cadence) while gliding instead of stuttering.

## The v0.1 behavior spec (authoritative — implement exactly this)

States: `idle | walk-to-target | jump | fall | drag`. No behavior arbiter, no phases, no moods, no percept bus.

**Physics (per 100ms tick):** gravity +5 px/tick² while airborne (cap 34); jump initial vy = −30 (≈90–100px apex over ~0.6s); walking 12 px/tick flat (no acceleration ramps); landing → idle, done (no squash, no dust, no bounce).

**Platforms:** visible text-line boxes (via `Range.getClientRects()` on text nodes — **direct children of the scanned element only**, deduped by rounded rect key; this was v0.1's one real bug, keep it fixed) + top edges of img/button/input/textarea/select/video/canvas/hr/table. Floor = viewport bottom. Rescan on scroll-end/resize + every 3s + debounced MutationObserver(childList/characterData only). No IntersectionObserver, no live re-measure, no balconies/product-cards/sticky-footer semantics, cap 350.

**Mouse chase (the heart of the cat):** on mousemove, if the cursor moved >24px since the last goal AND is >110px from the cat → goal = cursor position. Pursue: same level → walk; below → walk to edge and drop; above → find one platform within jump reach (rise ≤100, horizontal ≤130) that makes progress and hop to it, repeat. **Plus the one v0.1 fix worth keeping:** if the target is above and NO hop exists, walk along the current platform toward `goal.x` first, then re-evaluate — never give up while horizontal progress is possible (prevents the "deaf cat at the page margin" failure). Reaching within 48px → idle facing the cursor. Truly unreachable → alert sprite, 4s give-up cooldown. No stalking, no pounce, no lead prediction, no "proud" phase.

**Idle life (v0.1 cadence — this is the liveliness the owner misses):** after ~1.2s idle, each tick rolls 1/160 for an idle animation: sleep (tired → sleeping loop, ~19s), scratchSelf, or scratchWall N/S/E/W when at the matching screen edge. After ~6s idle, each tick rolls 1/120 for a wander: pick any random visible platform (yes, anywhere on screen — that spontaneity was correct) and travel there by walking/hopping/dropping. Net effect: she relocates every ~15–25s and does something cute in between. Restore exactly these rates.

**Typing:** keydown in input/textarea/contenteditable → goal = caret (contenteditable via Selection ranges; input/textarea by the simple ~7px/char estimate — drop the mirror-div). Caret priority over mouse for 4s. No typing-speed moods, no Enter-hop, no password look-away theatrics (still never read values of password fields — just target the field's left edge).

**Drag & pet:** grab → directional scratch wiggle while dragging; release → fall from there (vx=vy=0 — no throw physics, no tumble, no bounce). Click without drag → 3 hearts + happy scratchSelf.

**Scroll:** cat lives in page coordinates (moves with content). After scroll settles (260ms): still visible → nothing (re-settle if on floor); above viewport → drop in from top edge at same x; below → leap up into view from bottom edge. Always spawn INSIDE the viewport x-bounds. Keep the per-tick viewport clamp (x within screen ±16·scale, y ≤ floor) — v0.1 had it and it's why she never got lost.

## Keep (the packaging that works)

Single UMD file `pixel-cat.js`, zero deps. Shadow-root isolation (closed root on documentElement, `all:initial`). Embedded Maia data-URI skin + `resolveSkin` + remote skin table. Options: `skin, scale, speed, zIndex, followMouse, watchTyping, draggable, petOnClick, scrollCatchup, wander, platforms, maxPlatforms, rescanMs, respectReducedMotion, seed, debug`. API: `start stop destroy setSkin pet moveTo` only. Seeded RNG + `_debugLog` under `debug` (needed for tests). Try/catch around the frame with the 10s-window self-disable. Extension folder as-is: manifest v3 (storage+tabs, background.js command relay, popup with skin/size/speed + per-site toggle) — but content.js drops `crossTab`/`persistence` flags and the B-key ball binding, and only re-boots when config actually changed.

## Delete (all of it — no flags, no mercy)

Behavior arbiter/`behavior` field, mousePhase machine (stalk/chase/pounce/proud), popup & cookie-banner detection, overlay platforms, Startled, AutoDodge, page semantics, Investigate, SPA watcher, scrollFeel tumble/comfort-walk, throw physics & tumble sprites, squash/dust/bounce, coyote time, acceleration/friction, ball toy & plugin system, care loop, colony, butterfly, achievements/counters/stats, persistence Store, TabSync, sprite-manifest renderer, mirror-div caret, personality knobs. Before deleting, copy the current engine to `archive/pixel-cat-v0.6.1-lab.js` (and the matching e2e specs to `archive/`) so nothing is lost if a feature is ever wanted back as an opt-in plugin.

Expected result: engine shrinks from ~3,400 lines back to **~800–900 lines**. If you end up over 1,100 lines, you kept something the spec doesn't mention — delete it.

## Acceptance (all must pass before showing the owner)

1. **Feel:** seeded 3-min run on `test/article.html`, no input: she wanders every 15–25s across text lines, naps/scratches between relocations, never leaves the viewport, never jumps except onto a platform, jump apex ≈90–100px in ~0.6s. Then with mouse: reacts within 1 tick of a >110px cursor move, crosses the page to reach it (including the walk-under-column case), no give-up while progress is possible.
2. **Smoothness:** motion is interpolated (no 100ms stepping) — assert per-frame rendered displacement is continuous while walking; sprite frames still change at 10Hz.
3. **Stability:** zero console errors over 5 min on article/shopping/modal/hostile fixtures; `_consecutiveErrors === 0`.
4. **Perf:** average frame scripting < 1ms idle (the classic engine is tiny — hold it to that).
5. **Suite:** rewrite `test/e2e/` down to one `classic.spec.js` covering: land-on-text, chase-across-page, caret-follow, drag-drop, scroll catch-up both directions, viewport containment, wander cadence (seeded), duplicate-platform check. Delete specs for removed features (archived). All green.
6. **Packaging:** demo.html works via `node serve.js`; extension loads unpacked with no manifest errors; popup toggle round-trips; README rewritten to describe Classic only (move the old changelog under a "Lab history" heading).

## One rule going forward

Any future feature must be OFF by default, implemented as an optional module that can't touch the classic behavior path, and approved by the owner after a live demo. The classic cat is done when this document is satisfied — she is not a platform for features; she is a cat.
