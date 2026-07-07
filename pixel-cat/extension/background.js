"use strict";

var RETELL_API = "https://api.retellai.com";
var DEFAULT_AGENT_ID = "agent_2d5d84338c47c2186d36775a97";
var lastContextPatchAt = 0;
var MIN_PATCH_INTERVAL_MS = 3000;

chrome.runtime.onConnect.addListener(function (port) {
  if (!port || port.name !== "pixel-cat-lifecycle") return;
  port.onDisconnect.addListener(function () {});
});

function getConfig() {
  return new Promise(function (resolve) {
    chrome.storage.local.get(
      { retellApiKey: "", agentId: DEFAULT_AGENT_ID, disabledSites: [] },
      function (cfg) {
        resolve(normalizeConfig(cfg));
      }
    );
  });
}

function normalizeConfig(cfg) {
  cfg = cfg || {};
  return {
    retellApiKey: cfg.retellApiKey || "",
    agentId: cfg.agentId || DEFAULT_AGENT_ID,
    disabledSites: cfg.disabledSites || []
  };
}

function hostnameFromUrl(rawUrl) {
  try {
    return new URL(rawUrl).hostname;
  } catch (e) {
    return "";
  }
}

function requestHost(msg, sender) {
  var senderUrl = sender && sender.tab && sender.tab.url;
  var contextUrl = msg && msg.context && msg.context.page_url;
  return hostnameFromUrl(senderUrl || contextUrl || "");
}

function isDisabledHost(host, disabledSites) {
  return !!host && (disabledSites || []).indexOf(host) >= 0;
}

function retellFetch(apiKey, method, path, body) {
  return fetch(RETELL_API + path, {
    method: method,
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  }).then(function (res) {
    return res.text().then(function (text) {
      var data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        data = { raw: text };
      }
      if (!res.ok) {
        var msg = data.message || data.error || res.statusText || "Request failed";
        throw new Error(msg + " (" + res.status + ")");
      }
      return data;
    });
  });
}

function createWebCall(apiKey, agentId, context) {
  var vars = {
    page_title: String(context.page_title || ""),
    page_url: String(context.page_url || ""),
    visible_content: String(context.visible_content || ""),
    selected_text: String(context.selected_text || "none"),
    selection_rect: JSON.stringify(context.selection_rect || null),
    selection_anchor: JSON.stringify(context.selection_anchor || null),
    visible_images: JSON.stringify(context.visible_images || []),
    visible_items: JSON.stringify(context.visible_items || []),
    assistant_name: "Garfield"
  };
  return retellFetch(apiKey, "POST", "/v2/create-web-call", {
    agent_id: agentId,
    retell_llm_dynamic_variables: vars
  });
}

function updateLiveCall(apiKey, callId, additionalContext, triggerResponse) {
  return retellFetch(apiKey, "PATCH", "/v2/update-live-call/" + encodeURIComponent(callId), {
    call_control: {
      additional_context: additionalContext,
      trigger_response: !!triggerResponse
    }
  });
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !msg.type) return;

  if (msg.type === "PING") {
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === "TEST_CALL") {
    getConfig().then(function (cfg) {
      if (!cfg.retellApiKey) {
        sendResponse({
          ok: false,
          error_code: "MISSING_RETELL_API_KEY",
          error: "Open extension Options and save your Retell API key."
        });
        return;
      }
      return createWebCall(cfg.retellApiKey, cfg.agentId, {
        page_title: "PixelCat test",
        page_url: "https://example.com/test",
        visible_content: "Options page test call.",
        selected_text: "none"
      }).then(function (data) {
        sendResponse({
          ok: true,
          call_id: data.call_id,
          has_token: !!data.access_token
        });
      });
    }).catch(function (err) {
      sendResponse({ ok: false, error: err.message || String(err) });
    });
    return true;
  }

  if (msg.type === "START_CALL") {
    getConfig().then(function (cfg) {
      var host = requestHost(msg, sender);
      if (isDisabledHost(host, cfg.disabledSites)) {
        sendResponse({
          ok: false,
          error_code: "VOICE_DISABLED_SITE",
          host: host,
          error: "Voice is off on this site."
        });
        return;
      }
      if (!cfg.retellApiKey) {
        sendResponse({
          ok: false,
          error_code: "MISSING_RETELL_API_KEY",
          error: "Open extension Options and save your Retell API key."
        });
        return;
      }
      return createWebCall(cfg.retellApiKey, cfg.agentId, msg.context || {}).then(function (data) {
        sendResponse({
          ok: true,
          access_token: data.access_token,
          call_id: data.call_id
        });
      });
    }).catch(function (err) {
      sendResponse({ ok: false, error: err.message || String(err) });
    });
    return true;
  }

  if (msg.type === "CONTEXT_UPDATE") {
    var now = Date.now();
    if (!msg.force && now - lastContextPatchAt < MIN_PATCH_INTERVAL_MS) {
      sendResponse({ ok: true, skipped: true, reason: "rate_limit" });
      return true;
    }
    getConfig().then(function (cfg) {
      if (!cfg.retellApiKey || !msg.call_id || !msg.additional_context) {
        sendResponse({ ok: false, error: "Missing call_id or context." });
        return;
      }
      lastContextPatchAt = now;
      return updateLiveCall(
        cfg.retellApiKey,
        msg.call_id,
        msg.additional_context,
        !!msg.trigger_response
      ).then(function () {
        sendResponse({ ok: true });
      });
    }).catch(function (err) {
      sendResponse({ ok: false, error: err.message || String(err) });
    });
    return true;
  }

  if (msg.type === "GET_CONFIG") {
    getConfig().then(function (cfg) {
      sendResponse({
        ok: true,
        hasKey: !!cfg.retellApiKey,
        hasAgent: !!cfg.agentId,
        disabledSites: cfg.disabledSites || []
      });
    });
    return true;
  }
});
