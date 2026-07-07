# PixelCat 🐱 — a portable pixel cat for any web page

A single-file, zero-dependency JavaScript library. Drop it into any project and a pixel cat (default: the **Maia** community skin) lives on the page: it runs along text lines, jumps between them with real gravity, chases your mouse, watches where you type, can be dragged and petted, and stays with the page when you scroll.

Engine and full animation set from [oneko.js](https://github.com/adryd325/oneko.js) (MIT). Skins from the oneko ecosystem via [spicetify-oneko](https://github.com/kyrie25/spicetify-oneko).

## Quick start

```html
<script src="pixel-cat.js"></script>
<script>
  const cat = new PixelCat();   // Maia by default
  cat.start();
</script>
```

Node/bundler: `const PixelCat = require("./pixel-cat.js")` (UMD — works with import too).

Try it now: open `demo.html` in a browser (or run `node serve.js` → http://localhost:8137/demo.html).

## What the cat does

| Behavior | How it works |
|---|---|
| Runs on text | Scans visible text-line boxes + element edges (images, buttons, inputs, tables) and turns them into platforms |
| Gravity & jumping | Falls, lands, jumps up to ~100px; stair-steps up paragraphs to reach high goals; gives up (alert stare) if unreachable |
| Mouse chase | Chases the cursor when it moves far away; walks, drops off edges, or jumps to reach it |
| Typing awareness | Keystrokes in input/textarea/contenteditable send the cat to the caret position (priority over mouse for 4s) |
| Drag & drop | Grab the cat, it wiggles (directional scratch), release and it falls to the nearest platform |
| Petting | Click = hearts + happy wiggle |
| Scroll-stick | Positioned in page coordinates so it moves with content; if scrolled off-screen it drops in from the top or leaps up from the bottom |
| Full oneko idle set | idle, tired, sleep, scratch self, scratch walls at screen edges |
| Wandering | Picks a random visible text line every so often and travels there |

## Options

```js
new PixelCat({
  skin: PixelCat.SKINS.maia, // any oneko-format sheet (8x4 grid of 32px tiles)
  scale: 1.25,        // visual size
  speed: 12,          // walk px/tick
  tickMs: 100,        // 10 fps, authentic oneko cadence
  gravity: 5,
  jumpPower: 30,
  maxJumpHeight: 100,
  platforms: true,    // text-line platform detection
  followMouse: true,
  watchTyping: true,
  draggable: true,
  petOnClick: true,
  scrollCatchup: true,
  wander: true,
  zIndex: 2147483646,
  respectReducedMotion: true,
});
```

Built-in skins: `PixelCat.SKINS.maia | classic | tora | vaporwave | dog` (loaded from GitHub; pass your own URL/path to go fully offline).

## API

- `cat.start()` / `cat.stop()` / `cat.destroy()`
- `cat.setSkin(url)` — switch skins live
- `cat.pet()` — hearts
- `cat.moveTo(pageX, pageY)` — teleport (it falls from there)
- `cat.on("dblclick" | "tick", fn)` — extension hooks for voice UI
- `cat.setTalking(bool)` — attentive pose during agent speech
- `cat.headAnchor()` — `{ x, y }` page coords for bubble placement

## Chrome extension (Talking Garfield)

The `extension/` folder is a Manifest V3 wrapper with optional **voice AI** via [Retell](https://retellai.com).

### Setup

1. At the **repo root**, copy `.env.example` to `.env` and set `RETELL_API` (or use an existing `.env`).
2. Install and build the voice SDK bundle:
   ```bash
   npm install
   npm run build
   ```
3. Create the Garfield persona (one-time):
   ```bash
   npm run setup
   ```
   This writes `setup/agent.json` with your `agent_id`.
4. Chrome → `chrome://extensions` → Developer mode → **Load unpacked** → select `pixel-cat/extension/`.
5. Open extension **Options** → paste your Retell API key and `agent_id` → **Save** → **Test create-web-call** to verify.

Optional: download the Maia sheet into `extension/oneko-maia.gif` for offline/CSP-safe skins:
https://raw.githubusercontent.com/kyrie25/spicetify-oneko/main/assets/oneko/oneko-maia.gif

### Using voice

- In the standalone cat, **single-click** pets the cat (hearts).
- In the talking extension, **double-click** the cat to start voice and **double-click** again to end it.
- First conversation on each website may prompt for **microphone** permission.
- Garfield sees the page title, visible text, selected text, selected-text coordinates, and visible image metadata. See [`extension/PRIVACY.md`](extension/PRIVACY.md).
- Select text during a call and ask Garfield to explain it. When Garfield answers, a small card appears near the selection with only the explanation, then dismisses itself.
- On shopping/results pages, the extension also builds a local index of visible product-like links/images/prices. If Garfield names a visible item with high confidence, the answer card anchors to that product/card area.

### Limitations

- Calls end if you **navigate** to another page (content script unloads).
- After a sudden disconnect, Garfield may show a brief "we got cut off" bubble on the next page.
- Disable voice on specific hostnames from the options page (cat still appears).

### Development

After changing Retell SDK dependencies, run `npm run build` again to refresh `extension/retell-web-client.js`.

Keep `pixel-cat.js` in sync between the repo root and `extension/` when editing the cat library.

## License

MIT. Sprite art belongs to the oneko ecosystem / respective skin authors.
