# PixelCat Classic v1.0

A calm pixel cat (default skin: **Maia**) that lives on any web page. She walks along text lines, chases your cursor, watches you type, and wanders on her own — with smooth 60fps motion and chunky 10Hz sprite animation.

**Architecture:** 10Hz brain (physics + decisions), 60Hz body (interpolated `translate3d` rendering).

## Quick start

```html
<script src="pixel-cat.js"></script>
<script>
  new PixelCat({ seed: 42 }).start();
</script>
```

Demo: `node serve.js` → http://localhost:8137/demo.html

Chrome extension: load `extension/` unpacked in `chrome://extensions`.

## Options

| Option | Default | Description |
|--------|---------|-------------|
| `skin` | Maia (embedded) | Skin key or URL (`resolveSkin`) |
| `scale` | `1.25` | Sprite scale |
| `speed` | `12` | Walk speed in px per 100ms tick |
| `zIndex` | `2147483646` | Host z-index |
| `followMouse` | `true` | Chase cursor when far away |
| `watchTyping` | `true` | Run to caret in editable fields |
| `draggable` | `true` | Drag the cat; release to fall |
| `petOnClick` | `true` | Click without drag → hearts |
| `scrollCatchup` | `true` | Re-enter viewport after scroll |
| `wander` | `true` | Idle wander across platforms |
| `platforms` | `true` | Scan page for platforms |
| `maxPlatforms` | `350` | Platform cap |
| `rescanMs` | `3000` | Full rescan interval |
| `respectReducedMotion` | `true` | Do not start if reduced motion preferred |
| `seed` | random | RNG seed (deterministic with same seed) |
| `debug` | `false` | Log positions to `_debugLog` |

## API

- `start()` / `stop()` / `destroy()`
- `setSkin(url)` — change sprite sheet
- `pet()` — hearts + happy scratch
- `moveTo(pageX, pageY)` — teleport (tests / debug)

## Behavior (Classic)

- **Platforms:** text line boxes (direct-child text nodes, deduped) + element tops + viewport floor
- **Mouse chase:** goal updates when cursor moves >24px and is >110px away; walk, hop, or drop to reach it
- **Idle life:** sleep/scratch antics (~1/160 per tick after 1.2s idle); wander (~1/120 after 6s idle)
- **Typing:** caret at ~7px/char (inputs) or selection rects (contenteditable); password fields use left edge only
- **Scroll:** cat stays in page coordinates; drops in from top or leaps from bottom when off-screen

## Tests

```bash
npm test
```

Playwright suite: `test/e2e/classic.spec.js` (13 tests). Manual feel checklist: `test/CHECKLIST.md`.

## Lab history

v0.2–v0.6.x explored a 60Hz game-engine direction (stalk/pounce, popups, care loop, colony, achievements, cross-tab sync). That code is archived in `archive/pixel-cat-v0.6.1-lab.js` and `archive/e2e/`. Classic v1.0 resets to the original v0.1 feel + smooth rendering + browser packaging per `RESET.md`.

## License

MIT — engine based on [oneko.js](https://github.com/adryd325/oneko.js). Maia skin via community oneko packs.
