"use strict";

var DEFAULT_AGENT_ID = "agent_2d5d84338c47c2186d36775a97";
var apiKeyEl = document.getElementById("apiKey");
var agentIdEl = document.getElementById("agentId");
var disabledEl = document.getElementById("disabledSites");
var statusEl = document.getElementById("status");

function setStatus(text, kind) {
  statusEl.textContent = text;
  statusEl.className = kind || "";
}

function load() {
  chrome.storage.local.get(
    { retellApiKey: "", agentId: DEFAULT_AGENT_ID, disabledSites: [] },
    function (cfg) {
      var agentId = cfg.agentId || DEFAULT_AGENT_ID;
      apiKeyEl.value = cfg.retellApiKey || "";
      agentIdEl.value = agentId;
      disabledEl.value = (cfg.disabledSites || []).join("\n");
      if (cfg.retellApiKey && agentId) {
        setStatus("Ready - double-click the cat on any page to talk.", "ok");
      } else {
        setStatus("Enter API key, then Save.", "");
      }
    }
  );
}

function save() {
  var sites = disabledEl.value
    .split(/\r?\n/)
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
  chrome.storage.local.set({
    retellApiKey: apiKeyEl.value.trim(),
    agentId: agentIdEl.value.trim() || DEFAULT_AGENT_ID,
    disabledSites: sites
  }, function () {
    setStatus("Saved.", "ok");
  });
}

document.getElementById("save").addEventListener("click", save);

document.getElementById("test").addEventListener("click", function () {
  save();
  setStatus("Testing create-web-call…", "");
  chrome.runtime.sendMessage({ type: "TEST_CALL" }, function (res) {
    if (chrome.runtime.lastError) {
      setStatus(chrome.runtime.lastError.message, "err");
      return;
    }
    if (!res || !res.ok) {
      setStatus((res && res.error) || "Test failed.", "err");
      return;
    }
    setStatus("Success! call_id=" + res.call_id + (res.has_token ? " (token received)" : ""), "ok");
  });
});

load();
