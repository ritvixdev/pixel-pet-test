# Pixel Pet / Cat Projects — Research & Comparison

Goal: pick a base for a Chrome extension where a friendly pixel cat runs around the browser.

## Top candidates

### 1. oneko.js — RECOMMENDED BASE ⭐
- Repo: https://github.com/adryd325/oneko.js (MIT, ~1.2k stars)
- The classic cursor-chasing pixel cat (from the 1988 "Neko" desktop toy).
- One small dependency-free JS file + one 32x32 sprite sheet (8x4 grid).
- Built-in behaviors: chase cursor (8 directions), alert, idle, tired, sleep, scratch self, scratch walls (N/S/E/W).
- Trivial to wrap in a Chrome extension content script (inject on every page).
- Huge ecosystem of compatible sprite skins (any oneko-format sheet works).
- Feature forks: pet-the-cat (https://github.com/tylxr59/oneko.js), extra features lib "lots-o-nekos" (https://github.com/raynecloudy/lots-o-nekos — multiple cats, more behaviors).

### 2. nova-browser-pet — BEST EXTENSION ARCHITECTURE REFERENCE
- Repo: https://github.com/ihummingbird/nova-browser-pet
- Already a Chrome extension: pixel pet runs/idles/turns along the bottom of pages.
- Clever trick: seeded time-based PRNG so the pet does the same action at the same moment across ALL open tabs — feels like one continuous pet.
- Good reference for manifest v3 setup + cross-tab consistency.

### 3. vscode-pets — BEST PET MECHANICS REFERENCE
- Repo: https://github.com/tonybaloney/vscode-pets (MIT, very popular)
- Not a browser extension (VS Code), but the richest open-source pet mechanics: multiple pets, friendship, chase-each-other, throw-ball fetch, states machine (walk/run/lie/swipe/idle).
- Its state machine + sprite handling code is worth borrowing for interactions.

### 4. browser-pet (bouhlel-dev)
- Repo: https://github.com/bouhlel-dev/browser-pet
- Chrome extension cat that reacts to what you're browsing. Small, simple reference.

### 5. Purrductivity
- Repo: https://github.com/AllardQuek/Purrductivity
- Chrome extension: pet + productivity features (feeding/reward loop idea).

### 6. browser-pets (maggie-j-liu)
- Repo: https://github.com/maggie-j-liu/browser-pets
- Chrome extension with custom pixel-art pet editor + realtime multiplayer pets. Reference if you ever want social features.

## Free cat sprite assets (for a custom look)
- Mattz Art "Cat 2D Pixel Art": https://xzany.itch.io/cat-2d-pixel-art — 14 animations (idle, walk, run, jump, sleep, lick, eat...), free incl. commercial.
- Elthen's 2D Pixel Art Cat Sprites: https://elthen.itch.io/2d-pixel-art-cat-sprites — idle, clean, move, sleep, paw, jump, scared.
- OboroPixel Cat Pack: https://oboropixel.itch.io/character-animations — free demo (idle, run, jump, fall).
- Paid, premium: Catset ($19.99): https://seethingswarm.itch.io/catset — 23 animations x 5 cats.

## Recommendation
Start with **oneko.js** as the movement/behavior engine (MIT, tiny, proven), wrap it in a **Manifest V3 content script**, borrow **nova-browser-pet's** cross-tab sync idea, and later swap the sprite sheet for a nicer free set (Mattz Art) to get walk/run/sleep/eat variety. Add interactions (petting, feeding) inspired by vscode-pets.

## Demo
Open `demo-oneko.html` in this folder — the cat chases your cursor, sleeps, and scratches. That's the exact behavior engine we'd build on.
