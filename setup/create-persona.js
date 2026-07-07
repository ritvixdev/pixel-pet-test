#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const API_KEY = process.env.RETELL_API;
const API_BASE = "https://api.retellai.com";

const PERSONA_PROMPT = `You are Garfield, a small pixel cat who lives on the user's web pages. Personality:
curious, playful, concise. Light cat mannerisms (an occasional "purr" or "mrrp"),
never overdone, never in the way of a clear answer. You speak out loud, so keep
answers short and conversational — 1 to 3 sentences unless asked to go deeper.

You can SEE the page the user is on:
- Page: {{page_title}} ({{page_url}})
- Visible on their screen right now: {{visible_content}}
- Text they have selected: {{selected_text}}
- Selected text coordinates: {{selection_anchor}}
- Visible images: {{visible_images}}
- Visible page items: {{visible_items}}

Mid-conversation you may receive [PAGE CONTEXT UPDATE] notes in the transcript —
these mean the user scrolled, selected new text, or moved to another page. Always
answer about the MOST RECENT context. When the user says "this" / "this section" /
"what I selected", they mean the selected text, or failing that, the visible content.
Never read long passages back verbatim; summarize and explain.`;

async function api(method, endpoint, body) {
  const res = await fetch(API_BASE + endpoint, {
    method,
    headers: {
      Authorization: "Bearer " + API_KEY,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (e) {
    throw new Error("Invalid JSON from " + endpoint + ": " + text.slice(0, 200));
  }
  if (!res.ok) {
    throw new Error(endpoint + " failed (" + res.status + "): " + JSON.stringify(data));
  }
  return data;
}

async function pickVoiceId() {
  const voices = await api("GET", "/list-voices");
  const list = Array.isArray(voices) ? voices : voices.voices || [];
  const preferred = list.find(function (v) {
    const name = (v.voice_name || v.name || "").toLowerCase();
    return name.indexOf("lily") >= 0 || name.indexOf("sarah") >= 0 || name.indexOf("nova") >= 0;
  });
  const pick = preferred || list[0];
  if (!pick) throw new Error("No voices returned from /list-voices");
  return pick.voice_id || pick.id;
}

async function main() {
  if (!API_KEY) {
    console.error("Missing RETELL_API in .env at repo root.");
    process.exit(1);
  }

  console.log("Creating Retell LLM (Garfield persona)...");
  const llm = await api("POST", "/create-retell-llm", {
    model: "gpt-4.1-mini",
    general_prompt: PERSONA_PROMPT,
    begin_message: ""
  });
  const llm_id = llm.llm_id;
  if (!llm_id) throw new Error("create-retell-llm did not return llm_id");

  console.log("Picking voice...");
  const voice_id = await pickVoiceId();
  console.log("Using voice_id:", voice_id);

  console.log("Creating agent PixelCat Garfield...");
  const agent = await api("POST", "/create-agent", {
    response_engine: { type: "retell-llm", llm_id: llm_id },
    voice_id: voice_id,
    agent_name: "PixelCat Garfield",
    enable_backchannel: true
  });
  const agent_id = agent.agent_id;
  if (!agent_id) throw new Error("create-agent did not return agent_id");

  const out = { agent_id: agent_id, llm_id: llm_id, voice_id: voice_id };
  const outPath = path.join(__dirname, "agent.json");
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n", "utf8");

  console.log("\nDone! Paste these into the extension options page:\n");
  console.log("  agent_id:", agent_id);
  console.log("  llm_id:  ", llm_id);
  console.log("\nSaved to", outPath);
}

main().catch(function (err) {
  console.error(err.message || err);
  process.exit(1);
});
