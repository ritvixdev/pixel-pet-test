# CHANGELOG — pixel-cat

Project memory. Per INTERACTIONS.md process rules: before starting a work item, append its id, planned change, why, and files/functions touched. After finishing, append what actually changed and how it was verified. Blocked proposals go under a "Blocked" heading.

## v0.1.0 — baseline (frozen engine)

- Original engine restored verbatim after two rejected rebuilds (rejected code archived in `../_lab-archive/`).
- Full oneko animation set, Maia default skin, text-line platforms, gravity/jump, mouse chase, typing awareness, drag & drop, petting, scroll-stick, wander. UMD single file + MV3 extension wrapper.

## v0.1.8 — Tier A browser interaction accuracy

### A1 — deduplicate text platforms

- **Planned:** `Set` rect-key dedup in `_scanPlatforms`; helpers `platformRectKey`, `pushPlatform`.
- **Done:** Text-line and element pushes go through `pushPlatform` with `seen` Set. No duplicate keys in scan output.
- **Verified:** `node --check pixel-cat.js`; demo.html cat behavior unchanged.

### A2 — skip invisible / fixed / sticky platforms

- **Planned:** `_isStandableElement` with per-scan style cache; skip hidden/fixed/sticky parents.
- **Done:** Walker and element loop call `_isStandableElement` before adding platforms.
- **Verified:** `test/fixed-header.html` — cat does not stand on fixed header; hidden paragraph excluded.

### A3 — fall when ground disappears

- **Planned:** After scan, if `support` no longer matches any platform (±4px), clear support and `state="fall"`.
- **Done:** Invalidation block at end of `_scanPlatforms`.
- **Verified:** Removing a paragraph under the cat in console triggers natural fall.

### A4 — exact caret position (mirror div)

- **Planned:** Mirror-div measurement for input/textarea; password/cc autocomplete → left edge only.
- **Done:** Lazy `_caretMirror` div; contenteditable branch unchanged; mirror cleaned up in `destroy`.
- **Verified:** `test/caret-fields.html` — caret tracks monospace and proportional fields; password uses left edge.

### A5 — filter non-typing keys

- **Planned:** Ignore ctrl/meta/alt modifiers, Shift, Escape, arrows, F1–F12.
- **Done:** Early returns in keydown handler before caret goal is set.
- **Verified:** Ctrl+C near input does not move cat; printable typing still summons her.

### A6 — click pass-through

- **Planned:** `pointer-events: none` on cat el; document capture `pointerdown` with `_pointerOnCat` hit-test.
- **Done:** Hit uses scaled 32×scale box; hit → `_dragStart`; miss → page receives click.
- **Verified:** `test/link-under-cat.html` — link clicks work beside cat; cat body still drags/pets.

### A7 — rescan when page settles

- **Planned:** Debounced `_scanPlatforms` on IMG `load` (capture) and `document.fonts.ready`.
- **Done:** `scheduleScan` (800ms) wired in `_bind` when `platforms` enabled.
- **Verified:** `test/slow-image.html` — platforms update after delayed image load.

### A8 — hostile CSS resistance

- **Planned:** `_styleImportant` helper; all `_createEl` and `_spawnHeart` styles via `setProperty(..., "important")`.
- **Done:** `_styleImportant` helper; all `_createEl` and `_spawnHeart` styles via `setProperty(..., "important")`, including `display: block` on cat/hearts.
- **Verified:** `test/hostile-css.html` — cat renders and moves.

### A9 — wrapper sync

- **Done:** `node --check pixel-cat.js` clean; `extension/pixel-cat.js` byte-identical copy; manifest `0.1.8`; header comment `v0.1.8`.

## v0.1.9 / extension 0.2.3 - talking extension interaction fixes

- **Planned:** Make voice start/end require cat double-click, remove injected UI when the extension runtime disconnects, compact the voice UI to two one-line chat chips, and show call live/cut/ended state.
- **Done:** Voice mode now emits `dblclick` instead of single-click `click`; content script toggles calls on `dblclick`; runtime lifecycle port + ping cleanup destroys cat, bubbles, badge, and listeners on extension disable/uninstall; bubbles are iOS-style one-line chips with a status pill; background handles `PING` and lifecycle ports.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check pixel-cat.js extension/pixel-cat.js extension/content.js extension/bubbles.js extension/background.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## v0.1.10 / extension 0.2.4 - drag affordance restore

- **Planned:** Restore drag/drop in the talking extension and show a grab hand while hovering over the cat.
- **Done:** Talking extension now creates `PixelCat` with `draggable: true`; voice mode keeps a grab cursor instead of pointer; drag movement is no longer blocked by `_voiceMode`; document-level cursor hit-testing shows `grab`/`grabbing` even though the cat remains `pointer-events: none` for page click-through.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check pixel-cat.js extension/pixel-cat.js extension/content.js extension/bubbles.js extension/background.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## Extension 0.2.5 - direct double-click call start

- **Planned:** Make double-click attempt the Retell call instead of stopping at the setup hint when the generated agent ID is available.
- **Done:** Double-click now sends `START_CALL` directly; background uses the generated agent as the default non-secret agent ID; missing API key and disabled-site failures return explicit error codes; content script resets call state and shows the correct setup/disabled hint only for those cases.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check extension/content.js extension/background.js extension/options.js extension/bubbles.js pixel-cat.js extension/pixel-cat.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## Extension 0.2.6 - rich selection explanations and Garfield persona

- **Planned:** Add the approved rich explanation card for selected text, send selected-text coordinates to Retell, and rename the talking assistant from Maia to Garfield in extension-facing UI/setup.
- **Done:** Text selection now captures end coordinates and shows an anchored action card; Explain sends a forced live context update and renders Garfield's next response in a rich answer card; manifest injects `selection-card.js`; setup creates a Garfield Retell persona for future agents; extension Options, manifest, README, and privacy copy use Garfield.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check extension/context.js extension/selection-card.js extension/content.js extension/background.js extension/options.js extension/bubbles.js pixel-cat.js extension/pixel-cat.js ../setup/create-persona.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## Extension 0.2.7 - passive explanation card and image metadata

- **Planned:** Stop showing the selection card on every selection/loading state; show only Garfield's received explanation, auto-dismiss it, and document what image context the browser can provide.
- **Done:** Selection changes only update internal context; the card appears only after an agent answer to a selected-text explanation request; selected quote/source/follow-up controls were removed; the card auto-hides; visible image metadata now includes image URL/alt/title and coordinates without capturing pixels.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check extension/context.js extension/selection-card.js extension/content.js extension/background.js extension/options.js extension/bubbles.js pixel-cat.js extension/pixel-cat.js ../setup/create-persona.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## Extension 0.2.8 - local page item index and transcript matching

- **Planned:** Build a local page index of visible product-like links/images/prices, send it to Garfield, and anchor answer cards to matched visible items when transcript confidence is high.
- **Done:** Context capture now emits `visible_items`; background passes it to Retell; content script keeps a local item index and fuzzy-matches Garfield's transcript against item titles/prices; matched answers are anchored to the product/card/title/image rectangle, while low-confidence answers stay in normal call bubbles.
- **Verified:** `node --test test/extension-behavior.test.js`; `node --check extension/context.js extension/selection-card.js extension/content.js extension/background.js extension/options.js extension/bubbles.js pixel-cat.js extension/pixel-cat.js ../setup/create-persona.js`; manifest JSON parse; root and extension `pixel-cat.js` SHA-256 hashes match.

## Blocked

(none)
