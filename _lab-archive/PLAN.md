# PixelCat — Build Plan for AI Agents

> ⚠️ **SUPERSEDED (2026-07-05): Do not execute this plan. Read `RESET.md` instead.** The owner rejected the game-engine direction after live testing; the project has been reset to "v0.1 behavior + smooth rendering + browser packaging." This file is kept as design history only.

> **Read this first.** This document is the source of truth for evolving PixelCat from v0.1 (a working oneko-based platformer cat) into a browser-ready "the page is the game" pet engine. It is written for AI agents: each milestone has scoped tasks, technical specs, and acceptance criteria. Do not skip the Principles or the Constraints sections — they overrule any individual task.

> **THE PRIME DIRECTIVE — the cat IS the product.** The deliverable of every milestone is the engine file `pixel-cat.js`, never a page. 100% of the cat's capability (perception, physics, AI, interactions, effects, persistence) must live inside that one embeddable engine and work on **any arbitrary web page** — a news article, a shopping site, a web app, a page the engine has never seen. The demo pages and the Chrome extension are thin consumers used for testing and packaging; they contain zero cat logic. If a feature only works on our own demo/test pages, it is not done. The engine drives the cat **autonomously**: dropped onto any page with `new PixelCat().start()`, she must immediately perceive the page, build her platform world, and start living on it with no page cooperation, no configuration, and no human input required.

---

## 1. Vision

The browser is a game engine. Every web page is a level: text lines are platforms, images are furniture, popups are events, the cursor is prey, the keyboard is a stage. PixelCat (default skin: **Maia**) is the player character with a mind of her own — she perceives the page, obeys gravity, and reacts to the human like a real cat: curious, lazy, occasionally dramatic.

**Product goals, in priority order:**
1. Feels alive and fluid (smooth motion, believable physics, cat-like decisions).
2. Never breaks or annoys the page (performance, clicks pass through, no layout shift).
3. Works everywhere (shopping sites, SPAs, popup-heavy pages, strict CSP).
4. Portable & extensible (one file, zero deps, plugin API so anyone can grow it).

## 2. Current state (v0.1) — what exists

```
pixel-cat/
├── pixel-cat.js        # the whole engine (UMD, ~700 lines, zero deps)
├── demo.html           # scrollable article demo
├── README.md           # user docs
├── PLAN.md             # this file
└── extension/          # Chrome MV3 wrapper
    ├── manifest.json
    ├── content.js      # instantiates PixelCat, uses bundled gif if present
    └── pixel-cat.js    # copy — keep in sync with root file
```

Implemented: oneko sprite set (idle/alert/tired/sleep/scratch-self/4 wall scratches/8 directions); 10fps `setInterval` tick; gravity + jump + fall; platform scan (text line boxes via `Range.getClientRects()` + element top edges) throttled by interval/scroll/resize/MutationObserver; mouse chase; caret watching (estimated for input/textarea, exact for contenteditable); drag & drop with wiggle; click-to-pet hearts; scroll catch-up (drop in from top / leap from bottom); wander; viewport-bottom floor; reduced-motion opt-out.

Known weaknesses (fix targets): choppy 10fps movement; `left/top` positioning (layout thrash); full rescans instead of incremental; platforms are static snapshots (carousels/animations drift); no popup awareness; cat can sit "over" clickable UI (pointer events only pass through where the div isn't, but the sprite visually blocks); no persistence; no settings UI in the extension; RNG unseeded (untestable).

## 3. Principles (never violate)

- **P0 — Engine-first, page-agnostic.** All functionality ships inside `pixel-cat.js`. No site-specific code, no selectors tuned to particular websites, no logic in demo pages or the extension's `content.js` beyond instantiation. Heuristics must be generic (e.g., "large fixed high-z element" = popup — never ".amazon-modal"). The same file must serve three consumers unchanged: (a) a `<script>` tag on any website, (b) the Chrome extension, (c) any future embedding (Electron, userscript, other projects). The cat runs **autonomously** — wandering, exploring, and reacting on her own even if the user never touches mouse or keyboard.
- **P1 — The page wins.** The cat must never: steal focus, intercept clicks meant for the page (except on her own sprite), cause scrolling/layout shift, break forms, or obscure a control the user is trying to click (see Auto-Dodge, M3).
- **P2 — Performance budget.** Idle: < 0.5% CPU, zero long tasks. Active: < 2% CPU, scripting < 3ms per frame. No per-frame `getBoundingClientRect` storms; batch all reads, then all writes.
- **P3 — Zero dependencies, one file.** The library stays a single UMD file (`pixel-cat.js`). Internal modules are sections/closures, not npm packages. A build step is acceptable only if it emits one file.
- **P4 — Degrade gracefully.** No platforms found → patrol the floor. API missing → feature silently off. Sprite fails to load → destroy quietly. Errors must never reach the page's console as uncaught.
- **P5 — Respect the human.** `prefers-reduced-motion` honored; tab hidden → engine pauses (Page Visibility API); typing passwords (`input[type=password]`) → cat looks away (cute AND private: never read values, only geometry).
- **P6 — Determinism for tests.** All randomness through one seedable RNG (`opts.seed`). Same seed + same inputs = same behavior.

## 4. Target architecture (M1 refactor)

Reorganize `pixel-cat.js` into internal modules (still one file):

```
Engine      — rAF loop, fixed-timestep physics (60Hz), interpolated render,
              10Hz sprite-frame cadence preserved for the retro look
World       — platform store + spatial index; incremental updates;
              tracked "live" platforms (elements re-measured cheaply)
Senses      — event intake: mouse, keyboard/caret, scroll, DOM mutations,
              popup detector, visibility; emits normalized Percepts
Brain       — priority arbiter + behavior states (see §5); consumes Percepts,
              owns goals; cat-personality parameters live here
Body        — physics integration (position, velocity, collision vs World)
Renderer    — sprite atlas abstraction + DOM node (translate3d), effects
              layer (hearts, dust, zzz), optional shadow-root isolation
Interact    — drag, pet, toys; hit-testing on the cat only
Store       — persistence (localStorage namespaced per-origin), settings
Plugin API  — cat.use(fn) lifecycle hooks: onTick, onPercept, onStateChange
```

**Key data structures**
- `Platform { x1, x2, y, el?, kind: "text"|"element"|"floor"|"overlay", liveUntil }` — when `el` is set, the platform can be re-measured in O(1) for moving elements (carousels!).
- Spatial index: y-sorted array + 256px x-buckets. Queries needed: `platformBelow(x,y)`, `platformsInRect(r)`, `hopsFrom(x,y,maxRise,maxDx)`.
- `Percept { type: "mouse"|"caret"|"popup"|"scroll"|"platform-lost"|..., data, t }`.

**Render pipeline:** physics at fixed 60Hz accumulator; render each rAF with interpolation `pos = prev + (curr-prev)*alpha`; move the DOM node via `transform: translate3d()` (compositor-only). Sprite frame selection stays at 10Hz so the pixel art keeps its chunky oneko charm while motion is butter-smooth.

## 5. Behavior system (Brain)

Replace the ad-hoc state switch with a priority arbiter. Highest active priority wins; states are small classes with `enter/tick/exit`.

| Priority | State | Trigger | Behavior |
|---|---|---|---|
| 100 | **Dragged** | pointerdown+move on cat | wiggle sprite; on release → Falling with throw velocity (inherit pointer velocity!) |
| 90 | **Startled** | popup opened, platform vanished underfoot, loud DOM change | jump + alert sprite, then reassess |
| 80 | **AutoDodge** | cursor lingers ≥300ms within 48px of cat over an interactive element | scoot aside politely (never block the page — P1) |
| 70 | **ToyChase** | active toy (ball/laser) | pursue toy; pounce; bat it (toy gets its own physics) |
| 60 | **CaretWatch** | keystrokes in editable | sit on the field's top edge near the caret; paw-tap occasionally; look away on password fields |
| 50 | **Pounce/Chase** | cursor far & moving | stalk → chase → pounce (see Mouse spec, M2) |
| 40 | **Investigate** | new element appeared in view (image loaded, card rendered) | walk over, sniff (scratchSelf frames), lose interest |
| 30 | **Wander** | idle a while | travel to random platform; prefer wide, sunny (high-contrast) ones |
| 20 | **Groom/Sleep** | long idle | oneko idle set; zzz effect; sleep longer if user inactive |
| 10 | **Idle** | default | stand, face last interest point |

Personality knobs (all in `opts.personality`): `curiosity`, `laziness`, `clinginess`, `skittishness` (0..1). Agents implementing states must read these instead of hard-coding probabilities.

## 6. Milestones

Work top to bottom. Each milestone must land green on the Test Plan (§8) before the next begins. Keep `extension/pixel-cat.js` in sync (copy step).

**Global Definition of Done (applies to every task, enforces P0):** the feature works via plain `new PixelCat().start()` on (a) all fixture pages in `test/` AND (b) the "unknown page" smoke set — 5 real-world pages of different types (article, shopping, web app, docs, social) loaded through the extension, where the agent has written no code specific to any of them. The cat must live autonomously on each for 3 minutes: no console errors, no page breakage, visible platform use (walk/jump/idle on page content), performance within P2.

### M1 — Engine core: smooth & solid (foundation, do first)
1. rAF loop + fixed-timestep physics + interpolation; translate3d rendering; visibility pause. *(Accept: cursor chase at 60fps visually smooth; sprite still animates at 10Hz; CPU within P2 budget on demo.html.)*
2. Seedable RNG (mulberry32) behind `rng()`; thread through all randomness. *(Accept: two runs with same seed on the static test page produce identical position logs.)*
3. Spatial index + incremental platform updates: IntersectionObserver to add/remove candidate elements; re-measure only dirty regions; `el`-tracked live platforms re-measured on their own rAF cadence when cat stands on or targets them. *(Accept: cat rides a CSS-animated carousel platform without falling; full-page rescan count on infinite-scroll test < 1 per 5s.)*
4. Physics upgrades: acceleration/friction (walk ramps to run — use the run-speed sprite cadence), coyote time (4 ticks), variable jump (arc computed to land on target, capped), one-way platforms (jump up through text lines from below), landing squash (1-tick S sprite + dust puff effect). *(Accept: stair-stepping up a paragraph looks intentional, no mid-air direction flips.)*
5. Shadow-root isolation: cat container in a closed ShadowRoot appended to `document.documentElement`, so page CSS can't restyle her and platform scanner ignores her permanently. *(Accept: demo page with hostile `div { display:none !important }` rule still shows the cat.)*
6. Error containment: whole tick in try/catch with exponential backoff self-disable after 5 consecutive errors. *(Accept: injected faulty plugin doesn't break the host page.)*

### M2 — Interaction pack: mouse & keyboard feel magical
1. **Stalk→chase→pounce.** Cursor far: stalk (slow, crouched — reuse `tired` sprite as crouch). Cursor moving fast: full chase with prediction (lead target = cursor + velocity×0.3s). Within 90px and cursor slow: **pounce** — ballistic leap onto cursor point, then sit proudly. Cursor touches cat: she bats at it (scratchSelf 2 frames) and hearts 10% of the time. *(Accept: pounce lands within 24px of a stationary cursor ≥ 70% of attempts on the test page.)*
2. **Exact caret everywhere.** Mirror-div technique for input/textarea (clone computed font/padding into hidden div, measure text width up to `selectionStart`); contenteditable via Selection ranges (already exact). Never read values on `type=password` / `autocomplete~="cc-"` fields — CaretWatch sits at field edge and pointedly looks away. *(Accept: caret x within 6px in a monospace and a proportional font test.)*
3. **Typing energy.** Typing speed drives cat alertness: fast typing → she sits up and watches (alert), pauses > 10s → she curls near the field; Enter → little hop. *(Accept: visible state transitions in typing test.)*
4. **Throw physics on drag release.** Inherit pointer velocity (sampled over last 80ms), tumble sprite while spinning fast (cycle N/E/S/W), bounce once with 0.4 restitution on landing if |vy| high. *(Accept: flinging the cat feels like vscode-pets ball physics.)*
5. **Toy module (plugin #1).** `cat.spawnToy("ball", x, y)` + extension keybinding. Ball: circle physics on the same platform world; cat chases, bats it (impulse), loses interest per `laziness`. Ships as the reference plugin proving the Plugin API. *(Accept: ball and cat interact for ≥ 15s on demo page without manual input.)*

### M3 — Page smarts: popups, shopping sites, real-world DOM
1. **Popup/modal detector.** Heuristic: element appears with (fixed|absolute) position, z-index ≥ 100, area ≥ 15% of viewport, or `role=dialog`/`aria-modal`/`.modal`-ish class. Emit `popup-open`/`popup-close` Percepts. Reactions: Startled hop → then treat the modal's top edge as a premium platform (she sits on the popup's titlebar). On close: platform-lost handling (fall gracefully). Cookie banners (bottom-fixed, "cookie|consent" text): she walks to it and paws at it — pure theater, never clicks (P1). *(Accept: modal test page — startle fires within 300ms of open; cat never occludes the modal's buttons, i.e., AutoDodge cooperates.)*
2. **AutoDodge.** If cursor dwells near the cat above an interactive element (`a, button, input, select, [role=button], [onclick]` via `elementsFromPoint`), she scoots 80px aside with an apologetic look (alert 1 frame → walk). *(Accept: automated click-through test — 100 random clicks on links under/near the cat, 0 misclicks caused, cat dodged in ≥ 95% of dwell cases.)*
3. **Element semantics for richer play** (shopping-site mode): product `img` cards = perches (Investigate state targets fresh ones); `nav`/header bottom edge = balcony; sticky footers = ground level 2; horizontal scrollers = moving platforms (uses M1.3 live platforms). Selector heuristics only — no site-specific code. *(Accept: on the shopping-grid test page the cat visits ≥ 3 product cards in 2 min of wander, rides the carousel, never triggers a click.)*
4. **SPA navigation.** Listen to `popstate` + History API monkeypatch-free detection (compare `location.href` each second); on route change: soft reset (rescan, keep position if still valid, else scroll catch-up entrance). *(Accept: SPA test page — no duplicate cats, no orphaned effects after 10 route swaps.)*
5. **Scroll feel.** During fast scrolls (>1500px/s) she tumbles/slides with the page (fun), then the existing catch-up. Slow scrolls: she walks to stay comfortable. Replace the current teleport-to-edge with an entrance run/leap from the nearest screen edge. *(Accept: no teleport visible in slow-scroll test.)*

### M4 — Browser-ready extension
1. Bundle the Maia gif as base64 data URI inside `pixel-cat.js` (≈10–15KB) → zero network, CSP-proof, offline. Keep remote skins as options. *(Accept: works on a `img-src 'none'` CSP test page.)*
2. Extension popup UI: skin picker (live oneko-format preview), size/speed sliders, personality knobs, per-site on/off (persisted via `chrome.storage.sync`), master toggle + keyboard shortcut (`commands`). *(Accept: toggling on a site takes effect without reload via storage listener.)*
3. Per-origin memory: position, mood, accumulated "affection" (petting count) in `localStorage` (`pixelcat:v1:*` keys). Returning to a site: she wakes up where you left her. *(Accept: reload test restores position ±16px.)*
4. Cross-tab presence (Nova-inspired): BroadcastChannel election — exactly one "real" cat across same-origin tabs; background tabs show nothing; focused tab adopts the cat with a scroll-catch-up entrance. *(Accept: 3-tab test, exactly one cat ever visible, handoff < 500ms on tab switch.)*
5. Store-readiness pass: MV3 review checklist, no remote code, minimal permissions (none beyond content script matches), privacy note (nothing leaves the page — P5).

### M5 — Game layer (stretch, only after M1–M4 are green)
- Multi-cat: N cats with friendship (chase each other, sleep in piles) — lots-o-nekos energy on the platform world.
- Care loop (optional module, off by default): affection meter from petting/play; she gets sleepy-clingy per meters. NO guilt mechanics — she thrives on neglect like a real cat (wellbeing-positive design).
- Achievements as console Easter eggs (`cat.stats()`), e.g., "climbed 100 paragraphs".
- Richer sprite support: animation-manifest JSON for non-oneko sheets (e.g., Mattz Art 14-animation cat: real run, lick, eat) with oneko fallback mapping. Renderer must keep working with plain oneko sheets.
- Seasonal effects layer: rare butterfly flies across page; she hunts it.

## 7. Constraints & conventions for agents

- Language: ES5-compatible style currently; agents MAY move to ES2019 (class syntax, const/let) in M1 — but the file must run un-transpiled in evergreen Chrome/Firefox/Safari and load via plain `<script>`.
- Public API is frozen unless this PLAN changes: `start stop destroy setSkin pet moveTo` + new `use(plugin) spawnToy(type,x,y) stats()`. Options are additive-only (never rename existing keys).
- Every feature behind an option flag with a sensible default (see README table — keep it updated).
- Comments: explain the *cat logic* ("coyote time so edge-jumps feel fair"), not the syntax.
- Commit hygiene per task: one milestone-task per change, update README + demo when user-visible, always re-run the copy step to `extension/`.
- Skins are oneko-format (8×4 grid of 32×32) unless M5 manifest support lands. Never hotlink skins in shipped extension builds (M4.1).

## 8. Test plan

Create `test/` with static fixture pages (no build tooling): `article.html` (current demo), `shopping.html` (grid of cards + carousel + sticky header/footer + cookie banner), `modal.html` (timed popups, dialogs, toasts), `spa.html` (hash-router with 3 views), `hostile.html` (aggressive CSS resets, high z-index wars, `img-src 'none'` CSP), `forms.html` (mono+proportional inputs, textarea, contenteditable, password field).

Automation: Playwright specs (`test/e2e/`) using `opts.seed` for determinism; assertions on the position log exposed by `cat._debugLog` (add in M1, gated behind `opts.debug`). Manual checklist in `test/CHECKLIST.md` for feel-tests that can't be asserted (smoothness, charm).

Unknown-page smoke suite (P0 gate): Playwright loads saved snapshots of 5 real-world pages (article, shopping, web app, docs, social — stored in `test/snapshots/`, refreshed occasionally), injects the engine exactly as the extension would, and asserts the Global Definition of Done: 3 min autonomous run, zero uncaught errors, ≥ N platform interactions, budgets met. Fixture pages verify features; snapshot pages verify page-agnosticism.

Perf gate: Chrome tracing on `shopping.html` while wandering — scripting ≤ 3ms/frame, no layout thrash (verify reads/writes batched), memory flat over 10 min.

## 9. Task board seed (copy into your tracker)

M1: engine-loop, rng, spatial-index, physics-feel, shadow-root, error-guard
M2: pounce-ai, caret-mirror, typing-energy, throw-physics, toy-plugin
M3: popup-detector, auto-dodge, shopping-semantics, spa-nav, scroll-feel
M4: sprite-embed, popup-ui, persistence, cross-tab, store-pass
M5: multi-cat, care-loop, achievements, sprite-manifest, butterflies

---
*v0.1 plan authored 2026-07-05. Engine lineage: oneko.js (adryd325, MIT). Skin: Maia (community). Inspirations: vscode-pets (mechanics), nova-browser-pet (cross-tab), Purrductivity (care loop), lots-o-nekos (multi-cat).*
