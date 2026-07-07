# INTERACTIONS PLAN — better browser senses, same cat

**Instruction document for AI agents. Read every word before editing anything.**

## Context you must respect

This project was reset twice. Agents previously rebuilt the cat's behavior into a "game engine" — the owner rejected all of it and we restored the original v0.1 engine verbatim (current `pixel-cat.js`). The owner's standing order: **the cat's personality, movement, timing, and liveliness are perfect and FROZEN. Only her interaction with the browser — page elements, mouse, keyboard, clicks, scrolling — should get better.** The rejected code lives in `..\_lab-archive\` — treat it as a reference for *ideas that were over-engineered*, not as code to restore. Portability stays law: one zero-dependency UMD file, same public API (`start stop destroy setSkin pet moveTo`), works as a `<script>` tag, in the extension, and in any future project.

## Current status (audited 2026-07-05)

**Already built and working (v0.1.0, do not rebuild):** single-file UMD `pixel-cat.js` (812 lines, syntax-clean, identical copy in `extension/`); Maia community skin as default plus classic/tora/vaporwave/dog; the FULL classic oneko animation set (idle, alert, tired, sleeping, scratchSelf, scratchWall N/S/E/W, 8-direction walk) — all of it is used; text-line platform scanning; gravity/jump/fall; mouse chase; caret/typing awareness; drag & drop; click-to-pet with hearts; page-anchored scroll behavior with catch-up; wandering; Manifest V3 extension wrapper. This satisfies the owner's core wishlist. Your job is ONLY the accuracy and interaction upgrades below.

**Not yet done — the actual work queue:**

- Tier A items A1–A9: none started (verified: no platform dedup Set, no ctrl/meta key filtering, no `pointer-events:none` hit-test, no mirror-div caret, no `setProperty(..., "important")`, no `fonts.ready` rescan in current `pixel-cat.js`).
- Tier B items B1–B3: not started; each needs owner demo approval.
- `test/` fixture folder: does not exist yet — create on first need (plain HTML only).
- `extension/oneko-maia.gif`: not downloaded — extension currently falls back to the remote URL; fetch it per README step 2 so the extension works offline/strict-CSP.
- `CHANGELOG.md`: created empty alongside this doc — append to it per the process rules.

## THE FROZEN ZONE — never modify

These functions and values define the cat. Any diff touching them is an automatic failure:

- `DEFAULTS` values: `speed:12, tickMs:100, gravity:5, jumpPower:30, maxFall:34, maxJumpHeight:100, scale, rescanMs, maxPlatforms` (you may ADD new option keys, never change existing values or meanings).
- The 10Hz `setInterval` tick architecture. No rAF loops, no interpolation, no 60Hz anything.
- `_tick, _tickFall, _tickJump, _tickWalk, _tickIdle, _pursue, _findHop, _resetIdleAnimation, _randomVisiblePlatform, pet, _spawnHeart, _dragStart, _afterScroll, _placeInViewport, _platformBelow, _floorY` — logic, constants, and random rates (`>60 & 1/120` wander, `>12 & 1/160` antics, 4s give-up, 110px chase trigger, 24px mouse delta) stay byte-identical unless a work item below explicitly names the function AND the exact permitted change.
- The sprite set and which sprites play when. No new visual states.

If an improvement seems to require touching the frozen zone — stop, write the proposal in CHANGELOG.md under "Blocked", and leave the code alone.

## THE OPEN ZONE — where you work

`_scanPlatforms` (world accuracy), `_caretPagePoint` (caret accuracy), `_createEl` (styling robustness only — same look), `_bind` (event sensing only — what reaches the frozen brain must keep the same shape: goals of kind `mouse|caret|wander`), plus new small private helpers. The brain stays the same; you are upgrading her eyes and ears.

---

## TIER A — accuracy fixes (invisible upgrades; do these first, in order)

**A1. Deduplicate text platforms.** `_scanPlatforms` walks all text nodes; nested containers can yield duplicate line boxes. During a scan, keep a `Set` of rounded rect keys (`Math.round(x1)+'|'+Math.round(x2)+'|'+Math.round(y)`) and skip duplicates. *Verify:* on demo.html, log platform count before/after — no duplicate keys; cat behavior unchanged.

**A2. Don't stand on the invisible or the un-stand-able.** In `_scanPlatforms`, skip: elements/parents with `visibility:hidden`, `opacity < 0.1`, or `display:none` ancestors (one `getComputedStyle` on the *parent element* per text node group, cached per scan); and skip elements whose computed `position` is `fixed` or `sticky` — they don't move with the page, so a page-anchored cat standing on them drifts wrongly on scroll. *Verify:* fixed-header test page — she never lands on the header; hidden-text page — no floating in blank space.

**A3. Fall when the ground disappears.** After each `_scanPlatforms`, if `this.support` exists, isn't the floor, and no freshly scanned platform matches it (same rect key within ±4px), clear `support` and set `state="fall"`. Today she can keep standing mid-air where deleted text used to be. This produces only an existing behavior (falling). *Verify:* remove a paragraph she's standing on via console — she falls and lands naturally.

**A4. Exact caret position.** Replace the ~7px/char estimate in `_caretPagePoint` (input/textarea branch only) with the mirror-div technique: hidden div, copy font/letter-spacing/padding/border/width from the field, fill with value up to `selectionStart`, measured width = caret x. Div is created lazily, reused, tagged `data-pixelcat`. For `type=password` or `autocomplete` containing `cc-`: skip measurement entirely, return the field's left edge (never read the value). contenteditable branch unchanged. *Verify:* type in monospace + proportional test fields — she sits within ~6px of the real caret; passwords → field edge.

**A5. Only real typing calls her.** The keydown handler currently fires on every key, including Ctrl+C, Alt+Tab, F5. Ignore events where `ctrlKey||metaKey||altKey` is true, and ignore non-input keys (`Shift`, `Escape`, arrows, `F1..F12`). Printable keys, Backspace, Delete, Enter, Space still count. *Verify:* Ctrl+C near a form doesn't move her; typing does.

**A6. Never block the page's clicks.** Today the cat div has `pointer-events:auto` — she can swallow clicks meant for links under her. Change: set the element `pointer-events:none` permanently; move drag/pet detection to a document-level `pointerdown` listener (capture) that hit-tests the pointer against her box (32×`scale` wide, 32×`scale` tall above her feet). Hit → `preventDefault/stopPropagation` and run the existing `_dragStart` unchanged; miss → do nothing, the page gets its click. *Verify:* place her over a link (moveTo) — clicking the link's visible text next to her works; clicking her body still drags/pets. This is the single most important item for real-site politeness.*

**A7. Rescan when the page settles.** Add capture-phase `load` listeners for images (`window.addEventListener('load', ..., true)` filtered to IMG) and `document.fonts.ready.then(...)` — each schedules the existing debounced `_scanPlatforms`. Late-loading images shift text; her world should shift with it. *Verify:* slow-image test page — platforms match final layout without waiting for the 3s interval.

**A8. Survive hostile page CSS.** Pages with aggressive resets (`div{display:none!important}`, transforms on body) can hide or distort her. In `_createEl` and `_spawnHeart`, apply every style via `el.style.setProperty(name, value, "important")`. No shadow DOM, no structural change — same div, same look, just resistant. *Verify:* hostile-CSS test page (write a minimal one in `test/`) — she renders and moves.

**A9. Keep the wrapper honest.** After every accepted change: `node --check pixel-cat.js`, copy to `extension/pixel-cat.js`, bump the patch version in both file header and `extension/manifest.json`.

## TIER B — new interaction responses (OPT-IN; one at a time; owner sees a live demo before the next one starts)

Each item: new option key, **default `false`**, demo.html enables it for the owner to judge. Each uses ONLY existing states/sprites and existing goal plumbing — they are new *senses*, routed into the same old brain.

**B1. Glance at clicks.** Page click (not on her, not a drag) → she faces the click side and plays `alert` for ~0.6s if idle (set `facing`, `_setSprite("alert",0)`, small timeout back to idle — do not touch `idleTime` logic). Option: `glanceAtClicks`. No movement.

**B2. Come when called.** Double-click on empty page space (not on links/buttons/inputs — reuse the A6 hit-test discipline: only when the double-click target is non-interactive) → set `goal = {x,y,kind:"mouse"}` exactly as a mousemove would. She travels using 100% existing pursuit. Option: `callOnDblClick`.

**B3. Hover purr.** Cursor resting over her for >600ms → one heart (reuse `_spawnHeart`), at most once per 5s. No sprite change, no state change. Option: `hoverHearts`.

Nothing else. No popup detectors, no auto-dodge, no page semantics, no scroll tumble, no personality knobs, no persistence, no cross-tab, no plugins, no toys — all of that was built once and rejected; it's in `_lab-archive` if anyone doubts this.

## Process rules (how to work)

1. One work item per change set. Never batch A-items with B-items.
2. Before starting an item, append to `CHANGELOG.md`: item id, what will change, why, files/functions touched. After finishing: what actually changed and how it was verified. This file is the project's memory — the owner asked for it explicitly.
3. Verify each item live: `node serve.js` → http://localhost:8137/demo.html, watch her for 2 minutes. **The bar: if you can tell the cat feels different, you failed the item** (Tier A) or it goes behind its flag awaiting owner judgment (Tier B).
4. Total engine growth budget for ALL of Tier A+B: ≤ 250 lines. Over budget = simplify, don't split files.
5. Any test pages you need go in `test/` as plain HTML fixtures (no tooling, no npm, no playwright — keep the project as simple as it is now).

## Definition of done

Tier A complete when: demo.html feels identical to today; on a real article site she stands only on truly visible, page-anchored text; clicks under her always reach the page; caret tracking is exact; Ctrl-shortcuts don't summon her; hostile-CSS fixture renders her. Tier B is done when the owner has personally approved or rejected each of the three toggles after a live demo — rejected toggles are removed, not left as dead code.
