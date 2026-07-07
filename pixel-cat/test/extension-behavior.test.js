const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const content = fs.readFileSync(path.join(root, "extension", "content.js"), "utf8");
const bubbles = fs.readFileSync(path.join(root, "extension", "bubbles.js"), "utf8");
const context = fs.readFileSync(path.join(root, "extension", "context.js"), "utf8");
const cat = fs.readFileSync(path.join(root, "pixel-cat.js"), "utf8");
const background = fs.readFileSync(path.join(root, "extension", "background.js"), "utf8");
const manifest = fs.readFileSync(path.join(root, "extension", "manifest.json"), "utf8");
const optionsHtml = fs.readFileSync(path.join(root, "extension", "options.html"), "utf8");
const setupPersona = fs.readFileSync(path.join(root, "..", "setup", "create-persona.js"), "utf8");

test("voice calls are toggled by double click, not single click", () => {
  assert.match(content, /instance\.on\("dblclick",\s*function/);
  assert.doesNotMatch(content, /instance\.on\("click",\s*function\s*\(\)\s*\{\s*toggleCall\(\)/);
  assert.match(cat, /_emitDblclick\(ev\.pageX,\s*ev\.pageY\)/);
});

test("content script tears down injected UI when extension disconnects", () => {
  assert.match(content, /chrome\.runtime\.connect/);
  assert.match(content, /onDisconnect\.addListener/);
  assert.match(content, /destroyOverlay/);
});

test("bubbles are compact iOS-style one-line chat chips", () => {
  assert.match(bubbles, /MAX_BUBBLE_WORDS\s*=\s*4/);
  assert.match(bubbles, /tailWords/);
  assert.match(bubbles, /white-space:\s*nowrap/);
  assert.match(bubbles, /text-overflow:\s*ellipsis/);
  assert.match(bubbles, /setCallState/);
});

test("talking extension keeps cat draggable with grab cursor", () => {
  assert.match(content, /draggable:\s*true/);
  assert.doesNotMatch(content, /draggable:\s*false/);
  assert.doesNotMatch(cat, /enabled\s*\?\s*"pointer"/);
  assert.match(cat, /"cursor",\s*this\.opts\.draggable\s*\?\s*"grab"\s*:\s*"default"/);
  assert.match(cat, /_updateHoverCursor/);
  assert.match(cat, /_setPageCursor\("grabbing"\)/);
  assert.doesNotMatch(cat, /if \(self\._voiceMode\) return;\s*\n\s*moved = true;/);
});

test("double click attempts Retell call instead of stopping at config preflight", () => {
  const toggleCall = content.match(/function toggleCall\(\) \{[\s\S]*?\n  \}/)[0];
  assert.match(toggleCall, /startCall\(\);/);
  assert.doesNotMatch(toggleCall, /checkConfig\(function \(cfg\)/);
  assert.match(background, /DEFAULT_AGENT_ID\s*=\s*"agent_[^"]+"/);
  assert.match(background, /agentId:\s*DEFAULT_AGENT_ID/);
  assert.match(background, /MISSING_RETELL_API_KEY/);
});

test("selected text context includes coordinates for anchored explanation cards", () => {
  assert.match(context, /function captureSelection\(\)/);
  assert.match(context, /getRangeAt\(0\)/);
  assert.match(context, /getBoundingClientRect\(\)/);
  assert.match(context, /selection_rect:/);
  assert.match(context, /selection_anchor:/);
  assert.match(background, /selection_rect:\s*JSON\.stringify/);
});

test("page context includes visible image metadata but not image pixels", () => {
  assert.match(context, /function captureVisibleImages\(\)/);
  assert.match(context, /querySelectorAll\("img"\)/);
  assert.match(context, /image_rect:/);
  assert.match(context, /visible_images:/);
  assert.match(background, /visible_images:\s*JSON\.stringify/);
  assert.match(setupPersona, /Visible images/);
  assert.doesNotMatch(context, /toDataURL|captureVisibleTab|getDisplayMedia/);
});

test("page context indexes visible link and image items for product matching", () => {
  assert.match(context, /function captureVisibleItems\(\)/);
  assert.match(context, /querySelectorAll\("a\[href\]"\)/);
  assert.match(context, /item_id:\s*"item_"/);
  assert.match(context, /link_rect:/);
  assert.match(context, /card_rect:/);
  assert.match(context, /image_rect:/);
  assert.match(context, /visible_items:/);
  assert.match(background, /visible_items:\s*JSON\.stringify/);
  assert.match(setupPersona, /Visible page items/);
});

test("content script matches Garfield transcript to visible page items", () => {
  assert.match(content, /var currentPageItems = \[\]/);
  assert.match(content, /function refreshPageItemIndex\(\)/);
  assert.match(content, /function matchTranscriptToPageItem\(text\)/);
  assert.match(content, /ITEM_MATCH_MIN_SCORE/);
  assert.match(content, /showAnswer\(selectionForPageItem\(matchedItem\), agent\)/);
  assert.match(content, /card_rect/);
});

test("extension injects passive rich selection explanation card before content script", () => {
  const parsed = JSON.parse(manifest);
  const scripts = parsed.content_scripts[0].js;
  assert.ok(scripts.indexOf("selection-card.js") >= 0);
  assert.ok(scripts.indexOf("selection-card.js") < scripts.indexOf("content.js"));
  assert.match(content, /PixelCatSelectionCard\.create/);
  assert.match(content, /showAnswer/);
  assert.match(content, /selectionExplanationPending/);
  assert.doesNotMatch(content, /showAction/);
  assert.doesNotMatch(content, /setLoading/);
});

test("selection explanation card shows only the answer and auto dismisses", () => {
  const selectionCard = fs.readFileSync(path.join(root, "extension", "selection-card.js"), "utf8");
  assert.match(selectionCard, /ANSWER_AUTO_HIDE_MS/);
  assert.match(selectionCard, /function showAnswer\(selection, answer\)/);
  assert.match(selectionCard, /setTimeout\(hide,\s*ANSWER_AUTO_HIDE_MS\)/);
  assert.doesNotMatch(selectionCard, /Explain this\?/);
  assert.doesNotMatch(selectionCard, /Ask more/);
  assert.doesNotMatch(selectionCard, /Source:/);
  assert.doesNotMatch(selectionCard, /selectedQuote/);
});

test("extension-facing assistant name is Garfield", () => {
  assert.match(manifest, /Garfield/);
  assert.match(optionsHtml, /Garfield/);
  assert.match(setupPersona, /You are Garfield/);
  assert.match(setupPersona, /PixelCat Garfield/);
});
