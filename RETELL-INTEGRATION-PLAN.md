# PixelCat × Retell AI — Build Plan for the App Builder

Instructions for building **"Talking PixelCat"**: a Chrome (MV3) browser extension where the existing pixel cat becomes a voice assistant. Click the cat → talk to it → it answers by voice (Retell AI) with a speech bubble above its head, and it knows what page you're on, what's visible in your viewport, and what text you've selected.

All Retell API facts below were verified against docs.retellai.com (July 2026).

---

## 1. What exists already (do not rebuild)

- `pixel-cat/pixel-cat.js` — self-contained UMD library (v0.1.8). Cat with oneko animations, platform physics, mouse chase, drag, petting. Public API: `start() / stop() / destroy() / setSkin(url) / pet() / moveTo(x,y)`. Internal helpers you can reuse: `_setSprite(name, frame)`, `_createEl()`, its element is `this.el`, position `this.x / this.y` (page coords).
- `pixel-cat/extension/` — working MV3 wrapper: `manifest.json`, `content.js` (instantiates PixelCat), `pixel-cat.js` copy, bundled `oneko-maia.gif` fallback.
- `.env` at repo root — contains `RETELL_API`, the Retell secret key. **Never commit or bundle this value into shipped JS. Never hardcode it anywhere in source.**

Build ON TOP of `pixel-cat/extension/`. Keep the cat library untouched except for the small hooks listed in §8.

## 2. What Retell AI provides (verified)

Retell is a voice-agent platform: you define an **agent** (voice + personality prompt = the "persona"), then open real-time voice calls to it. Relevant pieces:

| Piece | Endpoint / package | Use here |
|---|---|---|
| Persona brain | `POST https://api.retellai.com/create-retell-llm` | Prompt with `{{dynamic_variables}}` defining the cat's personality |
| Voice agent | `POST https://api.retellai.com/create-agent` | Binds the LLM to a voice (`voice_id`), returns `agent_id` |
| Start a browser call | `POST https://api.retellai.com/v2/create-web-call` (Bearer key) | Body: `{ agent_id, retell_llm_dynamic_variables }` → returns `access_token`, `call_id` |
| Browser audio (WebRTC) | npm `retell-client-js-sdk` → `new RetellWebClient()`, `startCall({ accessToken })`, `stopCall()` | Mic capture + agent voice playback |
| Live transcript + events | SDK events: `call_started`, `call_ended`, `update` (live transcript), `agent_start_talking`, `agent_stop_talking`, `error` | Speech bubbles + cat animation |
| **Mid-call context injection** | `PATCH https://api.retellai.com/v2/update-live-call/{call_id}` | Push new page context while the call is running |

### Key API details

**create-web-call** — dynamic variables must be a flat object of **strings only**:

```json
POST /v2/create-web-call
Authorization: Bearer <RETELL_API>
{
  "agent_id": "agent_xxx",
  "retell_llm_dynamic_variables": {
    "page_title": "Wikipedia — Photosynthesis",
    "page_url": "https://en.wikipedia.org/wiki/Photosynthesis",
    "visible_content": "<text visible in viewport, truncated>",
    "selected_text": "<current selection or 'none'>"
  }
}
→ 201 { "access_token": "...", "call_id": "..." }
```

**update-live-call** — this is how the cat stays aware while the user scrolls/selects/navigates during a call:

```json
PATCH /v2/update-live-call/{call_id}
Authorization: Bearer <RETELL_API>
{
  "call_control": {
    "additional_context": "[PAGE CONTEXT UPDATE] User selected: \"...\". Now visible: ...",
    "trigger_response": false
  }
}
```

- `additional_context` is appended to the transcript as role `"injected"` and included in the agent's next response context. Do NOT set `trigger_response: true` for passive context pushes — the cat would start talking unprompted. (Optionally use `trigger_response: true` for one deliberate feature: "explain what I just selected" via a dedicated UI action.)
- `fields_to_override.override_dynamic_variables` also exists here (delta only, strings) — use for slow-changing values like page URL on SPA navigation.
- Old `/v2/update-call` dynamic-variable override is **deprecated**; use update-live-call.

**SDK `update` event** — fires repeatedly with the live transcript; the payload's `transcript` is a list of utterances `{ role: "agent" | "user", content }` where the last entries update in place as speech is transcribed. Drive both bubbles from this single event.

## 3. Architecture

```
┌────────────────────────────── Chrome MV3 extension ─────────────────────────────┐
│                                                                                  │
│  content script (per tab)              background service worker                 │
│  ┌──────────────────────────┐          ┌──────────────────────────────┐          │
│  │ pixel-cat.js (existing)  │ runtime  │ Retell REST client            │  HTTPS   │
│  │ bubble UI (new)          │ messages │  - create-web-call            │────────▶ │ api.retellai.com
│  │ context capturer (new)   │◀────────▶│  - update-live-call           │          │
│  │ RetellWebClient (WebRTC) │          │  - key in chrome.storage      │          │
│  └──────────────────────────┘          └──────────────────────────────┘          │
│  options page: API key + agent_id + persona settings                             │
└──────────────────────────────────────────────────────────────────────────────────┘
```

Decisions (already made — follow them):

1. **API key lives in the extension** (`chrome.storage.local`, entered once via options page). Personal-use trade-off, accepted by the owner. The key is never in source code; the options page reads user input. Background service worker is the ONLY component that touches the key or calls `api.retellai.com`.
2. **The voice call (RetellWebClient) runs in the content script**, not an offscreen document. Reason: mic capture and audio playback need a user-gesture context and the bubbles/cat live in the page anyway. Consequence: a call ends if the user navigates the tab — acceptable; the cat can say bubbles persist until dismissed. Document this limitation in the README.
3. **Persona is created by a one-time Node setup script** (`setup/create-persona.js`) run by the developer, reading `.env`. It prints an `agent_id` which the user pastes into the options page (or the script writes it to `setup/agent.json` and the options page offers an import).
4. Bundle `retell-client-js-sdk` into the content script with esbuild (single IIFE file, no CDN — CSP-safe). Add a minimal `package.json` + `npm run build` for this one bundle step.

## 4. One-time persona setup script (`setup/create-persona.js`)

Node script using `retell-sdk` (or raw fetch). Reads `RETELL_API` from `.env`. Steps:

1. `POST /create-retell-llm` with:
   - `model`: a low-latency model (use Retell's current default, e.g. gpt-4.1-mini class),
   - `general_prompt`: the persona below,
   - `begin_message`: `""` (empty → agent waits; the USER speaks first after clicking the cat).
2. `POST /create-agent` with `response_engine: { type: "retell-llm", llm_id }`, a playful `voice_id` (pick from `GET /list-voices`; prefer a light, friendly voice), `agent_name: "PixelCat Maia"`, and enable backchanneling for cat-like "mhm" reactions if available.
3. Save `{ agent_id, llm_id }` to `setup/agent.json` and print them.

Persona prompt (template — refine freely, keep the variables):

```
You are Maia, a small pixel cat who lives on the user's web pages. Personality:
curious, playful, concise. Light cat mannerisms (an occasional "purr" or "mrrp"),
never overdone, never in the way of a clear answer. You speak out loud, so keep
answers short and conversational — 1 to 3 sentences unless asked to go deeper.

You can SEE the page the user is on:
- Page: {{page_title}} ({{page_url}})
- Visible on their screen right now: {{visible_content}}
- Text they have selected: {{selected_text}}

Mid-conversation you may receive [PAGE CONTEXT UPDATE] notes in the transcript —
these mean the user scrolled, selected new text, or moved to another page. Always
answer about the MOST RECENT context. When the user says "this" / "this section" /
"what I selected", they mean the selected text, or failing that, the visible content.
Never read long passages back verbatim; summarize and explain.
```

## 5. Runtime flow

1. **Idle**: cat behaves exactly as today. New affordance: a small mic hint on hover (e.g. tiny 🎤 badge) so users learn that click-and-hold (or double-click — see §8) starts a conversation. Single-click stays "pet".
2. **Start call**: user double-clicks the cat →
   a. content script captures context (§6) →
   b. sends `{type:"START_CALL", context}` to background →
   c. background reads key + agent_id from storage, calls create-web-call with context as `retell_llm_dynamic_variables`, replies `{access_token, call_id}` →
   d. content script `retellWebClient.startCall({ accessToken })`. Cat plays "alert" sprite while connecting; on `call_started` show a "listening" indicator bubble ("...🎧").
3. **Conversation**: on every SDK `update`, render/refresh bubbles (§7). On `agent_start_talking` → cat mouth/active animation loop; `agent_stop_talking` → back to idle-listening pose.
4. **Live context**: while call is active, the context capturer watches selection changes, significant scrolls, and URL changes (SPA). Debounced 1.5 s, it sends `{type:"CONTEXT_UPDATE", call_id, context}` → background PATCHes update-live-call with `additional_context` (no trigger_response). Skip if content hash unchanged. Rate-limit: ≥3 s between PATCHes.
5. **End call**: double-click again, click an ✕ on the bubble, or 30 s of mutual silence → `stopCall()`. On `call_ended`, fade bubbles after 5 s. On `error`, show the error text in the cat's bubble ("mrrp… my voice broke: <short message>") and clean up.
6. **Tab navigation during call**: content script unload → call drops. On next page load, cat shows a brief "we got cut off — click me to keep chatting" bubble if a call was active <10 s ago (flag in `chrome.storage.session`).

## 6. Context capture spec (content script, `context.js`)

Produce this object (all values strings; hard caps to respect Retell limits and latency):

```js
{
  page_title:      document.title.slice(0, 200),
  page_url:        location.href.slice(0, 500),
  selected_text:   (window.getSelection()?.toString() || "none").slice(0, 2000),
  visible_content: captureVisibleText()   // ≤ 6000 chars
}
```

`captureVisibleText()`:
- Walk text nodes with `TreeWalker`; include a node if its range's `getBoundingClientRect()` intersects the viewport and the element is visible (reuse the same visibility approach `pixel-cat.js` uses in `_scanPlatforms` — offsetParent/computed-style checks).
- Skip: `script, style, noscript, nav, footer, [aria-hidden="true"]`, and the cat/bubble's own elements.
- Join with single spaces, collapse whitespace, prioritize headings (`h1–h3` prefixed like `## `) so structure survives truncation. Truncate at 6000 chars ending with `…[truncated]`.
- Also grab ±1 viewport height above/below ONLY if under the cap — mimics "the section I'm reading", helps on long Amazon/Wikipedia pages.

For mid-call updates, `formatContextUpdate(ctx, reason)` returns e.g.:

```
[PAGE CONTEXT UPDATE — user selected text]
Selected: "..."
Page: <title> (<url>)
Visible now: <first 3000 chars>
```

Triggers while call active: `selectionchange` (selection ≥ 10 chars), scroll that moves viewport > 60% of its height, `history.pushState`/`popstate`/URL poll for SPAs. Debounce 1.5 s, min 3 s between sends, skip if SHA-1 of payload equals last sent.

## 7. Speech bubble UI (`bubbles.js`, content script)

- One bubble container per role, positioned above the cat's head, following the cat every animation tick (`left = cat.x + 16 - width/2`, `bottom` anchored to `cat.y`; clamp inside viewport; flip below the cat when it's at the top edge).
- **Cat bubble** (agent): rounded pixel-art-style bubble with a little tail pointing at the cat. Filled progressively from `update` events — always render the LAST agent utterance (it mutates as the agent speaks). Max-width 320 px, max 5 lines then inner scroll.
- **User bubble**: smaller, dimmer, above/right of the cat bubble, shows the last user utterance live (great feedback that the mic works).
- States: "🎧 …" while connected-and-silent, spinner while connecting, error text on failure. ✕ button ends the call.
- Styling: inline styles with `!important` via the same `_styleImportant` technique pixel-cat uses (hostile-CSS pages are already a test suite here — see `test/hostile-css.html`). `z-index` one above the cat's. Use a Shadow DOM host `<div>` to isolate styles.
- `prefers-reduced-motion`: no bounce-in animation, simple fade.

## 8. Cat library hooks (minimal edits to `pixel-cat.js`)

Add, without breaking existing API:

- `cat.on(event, fn)` — tiny emitter. Emit `"dblclick"` (from the existing pointer handling; suppress the second click's `pet()`), and `"tick"` (end of `_tick`, for bubble positioning).
- `cat.setTalking(bool)` — while true, override idle behavior with an "attentive/talking" loop (reuse `alert` + `idle` frames; do NOT wander, sleep, or chase the mouse mid-conversation; keep drag working).
- Expose `cat.headAnchor()` → `{x, y}` page coords of the top-center of the sprite for bubble placement.

Everything else (bubbles, SDK, context) lives in new files so `pixel-cat.js` stays a clean library.

## 9. File plan

```
extension/
  manifest.json          (update: see below)
  pixel-cat.js           (existing + §8 hooks)
  content.js             (existing boot + call orchestration, event wiring)
  bubbles.js             (new — §7)
  context.js             (new — §6)
  retell-web-client.js   (new — esbuild IIFE bundle of retell-client-js-sdk)
  background.js          (new — service worker: Retell REST, key/agent storage)
  options.html/.js       (new — API key, agent_id, cat on/off per-site allowlist)
  oneko-maia.gif
setup/
  create-persona.js      (new — §4, run with `node setup/create-persona.js`)
package.json             (esbuild + retell-client-js-sdk + retell-sdk devDeps)
```

`manifest.json` changes:
- `"permissions": ["storage"]`
- `"host_permissions": ["https://api.retellai.com/*"]` (background fetch)
- `"background": { "service_worker": "background.js" }`
- `"options_page": "options.html"`
- content_scripts js order: `pixel-cat.js, retell-web-client.js, context.js, bubbles.js, content.js`
- Mic: content script calls `navigator.mediaDevices.getUserMedia` implicitly via the SDK — Chrome will prompt per-origin the first time. No manifest entry grants mic to content scripts; document this UX (first conversation on each site asks for mic).

## 10. Build order & acceptance tests

**Phase 1 — Persona + plumbing**: setup script creates LLM+agent; options page stores key/agent_id; background can mint a web call (log access_token). ✅ `node setup/create-persona.js` prints agent_id; a test button in options creates a call successfully.

**Phase 2 — Voice loop**: double-click cat → call starts → speak → cat answers audibly; double-click ends. ✅ On `demo.html` served via `node serve.js`, full voice round-trip; `agent_start_talking` toggles cat animation.

**Phase 3 — Bubbles**: live user + agent bubbles above the cat, following it, surviving `test/hostile-css.html` and `test/fixed-header.html`. ✅ Bubble text matches spoken words; ✕ ends call; bubbles never trap clicks meant for the page outside their box.

**Phase 4 — Context**: initial context vars populated; ask "what page am I on?" and "summarize what I can see" on a Wikipedia article → correct answers. Select a paragraph mid-call, ask "explain what I selected" → correct. Scroll far, ask "what's on screen now?" → reflects new viewport. ✅ Also verify update-live-call PATCHes are debounced/rate-limited in the network log.

**Phase 5 — Polish**: silence auto-hangup, navigation-drop recovery message, per-site disable list, README + PRIVACY update (mic use, page text sent to Retell, key storage).

**Final verification**: run through `pixel-cat/test/*.html` to confirm zero regressions in cat behavior with the extension loaded; test on one long Amazon product page and one long Wikipedia article.

## 11. Constraints, risks, gotchas

- **Dynamic variables are strings only**; keep total payload small (metadata-style fields cap at 50 kB — stay far below; caps in §6 do this).
- **Latency**: huge `visible_content` slows first response. 6000 chars is the ceiling, not the target.
- **Don't set `trigger_response: true`** on passive updates or the cat interrupts/babbles. Only the explicit "explain my selection" action may use it.
- **Restricted pages**: content scripts don't run on `chrome://`, Web Store, or PDFs viewer — cat simply won't appear; no special handling.
- **iframes**: keep `all_frames: false` (already set); context capture is top-frame only, matching the cat.
- **Privacy**: visible page text and mic audio go to Retell's cloud. Options page must show a clear notice; per-site allowlist mitigates (e.g., exclude banking sites by default pattern list).
- **Key security**: shipped code must never contain the key; `.env` stays server-side for the setup script only. If this extension is ever distributed, switch to the backend-proxy pattern before publishing.
- **Call cost**: every conversation is a metered Retell call — auto-hangup on silence (§5.5) matters.

## 12. Reference links (for the builder)

- Web call SDK guide: https://docs.retellai.com/make-calls/web-call
- Create web call: https://docs.retellai.com/api-references/create-web-call
- Update live call (context injection): https://docs.retellai.com/api-references/update-live-call
- Dynamic variables: https://docs.retellai.com/build/dynamic-variables
- Create agent / Create Retell LLM: https://docs.retellai.com/api-references/create-agent , https://docs.retellai.com/api-references/create-retell-llm
- Client SDK repo: https://github.com/RetellAI/retell-client-js-sdk
