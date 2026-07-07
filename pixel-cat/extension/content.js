// Pixel Cat Pet — content script (cat + Retell voice assistant)
(function () {
  "use strict";

  if (window.top !== window) return;
  if (window.__pixelCatBooted) return;
  window.__pixelCatBooted = true;

  var SILENCE_HANGUP_MS = 30000;
  var CUTOFF_WINDOW_MS = 10000;

  var cat = null;
  var bubbles = null;
  var retellClient = null;
  var callActive = false;
  var connecting = false;
  var callId = null;
  var stopWatcher = null;
  var silenceTimer = null;
  var lastSpeechAt = 0;
  var lastTranscriptSig = "";
  var voiceEnabled = false;
  var micBadge = null;
  var selectionCard = null;
  var currentSelection = null;
  var selectionExplanationPending = null;
  var selectionChangeTimer = null;
  var lastSelectionText = "";
  var currentPageItems = [];
  var ITEM_MATCH_MIN_SCORE = 0.58;
  var runtimePort = null;
  var overlayDestroyed = false;
  var storageChangeHandler = null;

  function skinUrl() {
    try {
      return chrome.runtime.getURL("oneko-maia.gif");
    } catch (e) {
      return null;
    }
  }

  function ensureBubbles() {
    if (!bubbles && cat) {
      bubbles = PixelCatBubbles.create(cat, { onClose: function () { endCall("close"); } });
    }
    return bubbles;
  }

  function setBubbleState(state, label) {
    var b = ensureBubbles();
    if (b && b.setCallState) b.setCallState(state, label);
    return b;
  }

  function ensureSelectionCard() {
    if (!selectionCard && typeof PixelCatSelectionCard !== "undefined") {
      selectionCard = PixelCatSelectionCard.create();
    }
    return selectionCard;
  }

  function selectionLooksUseful(selection) {
    return !!(selection && selection.text && selection.text.length >= 8 && selection.selection_anchor);
  }

  function sendSelectionExplanation(selection, triggerResponse) {
    if (!selectionLooksUseful(selection) || !callId) return;
    chrome.runtime.sendMessage({
      type: "CONTEXT_UPDATE",
      call_id: callId,
      additional_context: PixelCatContext.formatSelectionExplanationRequest(selection),
      trigger_response: !!triggerResponse,
      force: true
    });
  }

  function userAskedForSelectionExplanation(text) {
    return /\b(explain|what is|what's|meaning|summari[sz]e|selected|this)\b/i.test(text || "");
  }

  function refreshPageItemIndex() {
    if (!PixelCatContext || !PixelCatContext.captureVisibleItems) return [];
    currentPageItems = PixelCatContext.captureVisibleItems();
    return currentPageItems;
  }

  function normalizeMatchText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenSet(text) {
    var words = normalizeMatchText(text).split(" ").filter(function (w) {
      return w.length >= 3 && !/^(the|and|with|for|this|that|best|phone|mobile|buy|one|you|can|should)$/.test(w);
    });
    var set = {};
    words.forEach(function (w) { set[w] = true; });
    return Object.keys(set);
  }

  function scoreItemAgainstText(item, text) {
    var haystack = normalizeMatchText(text);
    var title = normalizeMatchText(item.title || "");
    if (!haystack || !title) return 0;
    if (haystack.indexOf(title) >= 0) return 1;
    var titleTokens = tokenSet(title);
    if (!titleTokens.length) return 0;
    var hits = 0;
    titleTokens.forEach(function (tok) {
      if (haystack.indexOf(tok) >= 0) hits++;
    });
    var score = hits / Math.min(titleTokens.length, 8);
    if (item.price && haystack.indexOf(normalizeMatchText(item.price)) >= 0) score += 0.15;
    return Math.min(score, 1);
  }

  function matchTranscriptToPageItem(text) {
    var items = currentPageItems.length ? currentPageItems : refreshPageItemIndex();
    var best = null;
    var bestScore = 0;
    for (var i = 0; i < items.length; i++) {
      var score = scoreItemAgainstText(items[i], text);
      if (score > bestScore) {
        bestScore = score;
        best = items[i];
      }
    }
    return best && bestScore >= ITEM_MATCH_MIN_SCORE ? best : null;
  }

  function anchorFromItemRect(rect) {
    if (!rect) return null;
    var pageX = rect.page_right || (rect.page_left + rect.width);
    var pageY = rect.page_top || rect.page_bottom;
    return {
      viewport_x: rect.right || pageX - window.scrollX,
      viewport_y: rect.top || pageY - window.scrollY,
      page_x: pageX,
      page_y: pageY
    };
  }

  function selectionForPageItem(item) {
    var rect = item.card_rect || item.link_rect || item.image_rect;
    return {
      text: item.title || item.snippet || "",
      selection_rect: rect,
      selection_anchor: anchorFromItemRect(rect)
    };
  }

  function updateSelectionCardFromPage() {
    if (overlayDestroyed || !PixelCatContext || !PixelCatContext.captureSelection) return;
    var selection = PixelCatContext.captureSelection();
    if (!selectionLooksUseful(selection)) return;
    if (selection.text === lastSelectionText) return;
    lastSelectionText = selection.text;
    currentSelection = selection;
  }

  function onPageSelectionChange() {
    if (selectionChangeTimer) clearTimeout(selectionChangeTimer);
    selectionChangeTimer = setTimeout(updateSelectionCardFromPage, 180);
  }

  function bootCat(skin) {
    if (window.__pixelCatInstance) {
      window.__pixelCatInstance.destroy();
      window.__pixelCatInstance = null;
    }
    cat = new PixelCat({
      skin: skin,
      scale: 1.4,
      petOnClick: false,
      draggable: true
    }).start();
    cat.setVoiceMode(true);
    window.__pixelCatInstance = cat;
    wireCat(cat);
  }

  function isSiteDisabled(disabledSites) {
    var host = location.hostname;
    return (disabledSites || []).indexOf(host) >= 0;
  }

  function checkConfig(cb) {
    chrome.runtime.sendMessage({ type: "GET_CONFIG" }, function (res) {
      if (chrome.runtime.lastError || !res) {
        cb({ voiceEnabled: false, disabledSites: [], hasKey: false, hasAgent: false });
        return;
      }
      var enabled = res.hasKey && res.hasAgent && !isSiteDisabled(res.disabledSites);
      cb({
        voiceEnabled: enabled,
        disabledSites: res.disabledSites || [],
        hasKey: res.hasKey,
        hasAgent: res.hasAgent
      });
    });
  }

  function resetSilenceTimer() {
    lastSpeechAt = Date.now();
    if (silenceTimer) clearTimeout(silenceTimer);
    silenceTimer = setTimeout(function () {
      if (isCallOpen() && Date.now() - lastSpeechAt >= SILENCE_HANGUP_MS) {
        endCall("silence");
      }
    }, SILENCE_HANGUP_MS + 50);
  }

  function lastUtterance(transcript, role) {
    if (!transcript || !transcript.length) return "";
    for (var i = transcript.length - 1; i >= 0; i--) {
      if (transcript[i].role === role) return transcript[i].content || "";
    }
    return "";
  }

  function cleanupCall() {
    callActive = false;
    connecting = false;
    callId = null;
    lastTranscriptSig = "";
    if (silenceTimer) { clearTimeout(silenceTimer); silenceTimer = null; }
    if (stopWatcher) { stopWatcher(); stopWatcher = null; }
    if (retellClient) {
      try { retellClient.removeAllListeners(); } catch (e) { /* ignore */ }
      try { retellClient.stopCall(); } catch (e) { /* ignore */ }
      retellClient = null;
    }
    if (cat) {
      cat.setTalking(false);
      cat.setOnCall(false);
    }
    document.removeEventListener("keydown", onEscapeKey, true);
  }

  function isCallOpen() {
    return callActive || connecting || !!retellClient;
  }

  function endCall(reason) {
    if (!isCallOpen()) return;
    var wasActive = callActive || connecting || !!retellClient;
    cleanupCall();
    if (reason !== "navigation") clearCutoffFlag();
    if (bubbles) {
      if (reason === "toggle" || reason === "close" || reason === "escape") {
        bubbles.setEnded(reason === "toggle" ? "Call ended" : "Call closed");
        bubbles.fadeOut(1400);
      } else if (wasActive) {
        if (reason === "error") bubbles.setEnded("Call cut");
        else bubbles.setEnded("Call ended");
        bubbles.fadeOut(reason === "error" ? 2500 : 5000);
      }
    }
  }

  function clearCutoffFlag() {
    try {
      chrome.storage.session.set({ wasInCall: false, callDroppedAt: 0 });
    } catch (e) { /* ignore */ }
  }

  function showConfigHint(cfg) {
    var b = ensureBubbles();
    if (!b) return;
    if (!cfg.hasKey) {
      b.setNotice("mrrp - open extension Options and save your Retell API key.");
    } else if (!cfg.hasAgent) {
      b.setNotice("mrrp - open extension Options and save Retell setup.");
    } else if (!cfg.voiceEnabled) {
      b.setNotice("Voice is off on this site. Remove " + location.hostname + " from disabled sites in Options.");
    }
    b.fadeOut(6000);
  }

  function startCall(opts) {
    opts = opts || {};
    if (connecting || callActive) return;

    if (typeof RetellWebClient === "undefined") {
      ensureBubbles().setError("voice SDK not loaded — run npm run build and reload extension");
      return;
    }

    connecting = true;
    if (cat) cat.setOnCall(true);
    setBubbleState("connecting", "Calling");
    ensureBubbles().setConnecting();
    cat._setSprite("alert", 0);

    var context = PixelCatContext.captureContext();
    chrome.runtime.sendMessage({ type: "START_CALL", context: context }, function (res) {
      if (chrome.runtime.lastError || !res || !res.ok) {
        connecting = false;
        if (cat) cat.setOnCall(false);
        if (res && res.error_code === "MISSING_RETELL_API_KEY") {
          showConfigHint({ voiceEnabled: false, disabledSites: [], hasKey: false, hasAgent: true });
          return;
        }
        if (res && res.error_code === "VOICE_DISABLED_SITE") {
          showConfigHint({
            voiceEnabled: false,
            disabledSites: [location.hostname],
            hasKey: true,
            hasAgent: true
          });
          return;
        }
        var errMsg = (res && res.error) ||
          (chrome.runtime.lastError && chrome.runtime.lastError.message) ||
          "Could not start call";
        setBubbleState("cut", "Call cut");
        ensureBubbles().setError(errMsg);
        return;
      }

      callId = res.call_id;
      retellClient = new RetellWebClient();

      retellClient.on("call_started", function () {
        connecting = false;
        callActive = true;
        resetSilenceTimer();
        setBubbleState("live", "On call");
        ensureBubbles().setListening();
        document.addEventListener("keydown", onEscapeKey, true);
      });

      retellClient.on("call_ended", function () {
        endCall("ended");
      });

      retellClient.on("update", function (update) {
        var transcript = update && update.transcript;
        if (!transcript) return;
        var sig = JSON.stringify(transcript);
        if (sig === lastTranscriptSig) return;
        lastTranscriptSig = sig;
        var agent = lastUtterance(transcript, "agent");
        var user = lastUtterance(transcript, "user");
        if (agent || user) resetSilenceTimer();
        if (user && currentSelection && userAskedForSelectionExplanation(user)) {
          selectionExplanationPending = currentSelection;
          sendSelectionExplanation(currentSelection, false);
        }
        if (agent && selectionExplanationPending) {
          var answerCard = ensureSelectionCard();
          if (answerCard) answerCard.showAnswer(selectionExplanationPending, agent);
          selectionExplanationPending = null;
        } else if (agent) {
          var matchedItem = matchTranscriptToPageItem(agent);
          if (matchedItem) {
            var itemCard = ensureSelectionCard();
            if (itemCard) itemCard.showAnswer(selectionForPageItem(matchedItem), agent);
          }
        }
        if (agent) ensureBubbles().setAgentText(agent);
        else if (callActive) ensureBubbles().setListening();
        ensureBubbles().setUserText(user);
      });

      retellClient.on("agent_start_talking", function () {
        if (cat) cat.setTalking(true);
        resetSilenceTimer();
      });

      retellClient.on("agent_stop_talking", function () {
        if (cat) cat.setTalking(false);
        resetSilenceTimer();
      });

      retellClient.on("error", function (err) {
        connecting = false;
        setBubbleState("cut", "Call cut");
        ensureBubbles().setError((err && err.message) || String(err));
        endCall("error");
      });

      stopWatcher = PixelCatContext.startWatcher(function (additionalContext) {
        refreshPageItemIndex();
        chrome.runtime.sendMessage({
          type: "CONTEXT_UPDATE",
          call_id: callId,
          additional_context: additionalContext
        });
      });

      retellClient.startCall({ accessToken: res.access_token }).catch(function (err) {
        connecting = false;
        setBubbleState("cut", "Call cut");
        ensureBubbles().setError(err.message || String(err));
        endCall("error");
      });
    });
  }

  function toggleCall() {
    if (isCallOpen()) {
      endCall("toggle");
      return;
    }
    startCall();
  }

  function onEscapeKey(e) {
    if (e.key === "Escape" && isCallOpen()) {
      e.preventDefault();
      endCall("escape");
    }
  }

  function createMicBadge() {
    if (!cat || !cat.el || micBadge) return;
    micBadge = document.createElement("div");
    micBadge.setAttribute("data-pixelcat", "mic-hint");
    micBadge.textContent = "🎤";
    micBadge.title = "Double-click the cat to talk";
    cat.el.addEventListener("mouseenter", function () {
      if (!voiceEnabled) return;
      var sc = cat.opts.scale;
      micBadge.style.cssText = [
        "position:absolute !important",
        "left:" + (cat.x - 4) + "px !important",
        "top:" + (cat.y - 38 * sc) + "px !important",
        "font-size:11px !important",
        "pointer-events:none !important",
        "z-index:" + (cat.opts.zIndex + 1) + " !important",
        "opacity:0.9 !important"
      ].join(";");
      if (!micBadge.parentNode) document.documentElement.appendChild(micBadge);
    });
    cat.el.addEventListener("mouseleave", function () {
      if (micBadge.parentNode) micBadge.parentNode.removeChild(micBadge);
    });
    cat.on("tick", function () {
      if (!micBadge.parentNode || !voiceEnabled) return;
      var sc = cat.opts.scale;
      micBadge.style.setProperty("left", (cat.x - 4) + "px", "important");
      micBadge.style.setProperty("top", (cat.y - 38 * sc) + "px", "important");
    });
  }

  function wireCat(instance) {
    instance.on("dblclick", function () {
      toggleCall();
    });
    createMicBadge();
  }

  function destroyOverlay() {
    if (overlayDestroyed) return;
    overlayDestroyed = true;
    if (typeof heartbeatTimer !== "undefined" && heartbeatTimer) clearInterval(heartbeatTimer);
    cleanupCall();
    if (runtimePort) {
      try { runtimePort.disconnect(); } catch (e) { /* ignore */ }
      runtimePort = null;
    }
    if (storageChangeHandler) {
      try {
        if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
          chrome.storage.onChanged.removeListener(storageChangeHandler);
        }
      } catch (e) { /* ignore */ }
    }
    storageChangeHandler = null;
    if (selectionChangeTimer) {
      clearTimeout(selectionChangeTimer);
      selectionChangeTimer = null;
    }
    document.removeEventListener("selectionchange", onPageSelectionChange);
    if (selectionCard) {
      try { selectionCard.destroy(); } catch (e) { /* ignore */ }
      selectionCard = null;
    }
    currentSelection = null;
    selectionExplanationPending = null;
    currentPageItems = [];
    if (bubbles) {
      try { bubbles.destroy(); } catch (e) { /* ignore */ }
      bubbles = null;
    }
    if (micBadge && micBadge.parentNode) micBadge.parentNode.removeChild(micBadge);
    micBadge = null;
    if (cat) {
      try { cat.destroy(); } catch (e) { /* ignore */ }
      cat = null;
    }
    if (window.__pixelCatInstance) window.__pixelCatInstance = null;
    window.__pixelCatBooted = false;
  }

  function extensionAlive() {
    // chrome.runtime.id becomes undefined the moment the extension is
    // uninstalled, disabled, or reloaded ("context invalidated").
    try {
      return !!(chrome.runtime && chrome.runtime.id);
    } catch (e) {
      return false;
    }
  }

  function verifyExtensionStillAlive() {
    if (overlayDestroyed) return;
    if (!extensionAlive()) {
      destroyOverlay();
      return;
    }
    try {
      var answered = false;
      // If the background never answers (uninstall race), don't hang forever.
      var deadline = setTimeout(function () {
        if (!answered && !extensionAlive()) destroyOverlay();
        else if (!answered) connectLifecycle();
      }, 3000);
      chrome.runtime.sendMessage({ type: "PING" }, function (res) {
        answered = true;
        clearTimeout(deadline);
        if (chrome.runtime.lastError || !res || !res.ok) {
          if (!extensionAlive()) destroyOverlay();
          else connectLifecycle(); // service worker was just waking up
          return;
        }
        connectLifecycle();
      });
    } catch (e) {
      destroyOverlay();
    }
  }

  // Belt-and-braces: even if the lifecycle port misbehaves, a cheap
  // heartbeat notices a dead extension context within seconds.
  var heartbeatTimer = setInterval(function () {
    if (overlayDestroyed) {
      clearInterval(heartbeatTimer);
      return;
    }
    if (!extensionAlive()) destroyOverlay();
  }, 3000);

  function connectLifecycle() {
    if (overlayDestroyed || runtimePort) return;
    try {
      runtimePort = chrome.runtime.connect({ name: "pixel-cat-lifecycle" });
      runtimePort.onDisconnect.addListener(function () {
        runtimePort = null;
        setTimeout(verifyExtensionStillAlive, 250);
      });
    } catch (e) {
      setTimeout(verifyExtensionStillAlive, 250);
    }
  }

  function checkCutoffMessage() {
    try {
      chrome.storage.session.get({ callDroppedAt: 0, wasInCall: false }, function (data) {
        if (!data.wasInCall || !data.callDroppedAt) return;
        if (Date.now() - data.callDroppedAt > CUTOFF_WINDOW_MS) return;
        ensureBubbles().showCutoffMessage();
        chrome.storage.session.set({ wasInCall: false, callDroppedAt: 0 });
      });
    } catch (e) { /* ignore */ }
  }

  window.addEventListener("pagehide", function () {
    if (isCallOpen()) {
      try {
        chrome.storage.session.set({ callDroppedAt: Date.now(), wasInCall: true });
      } catch (e) { /* ignore */ }
      cleanupCall();
    }
  });

  function initWithSkin(skin) {
    bootCat(skin);
    connectLifecycle();
    refreshPageItemIndex();
    document.addEventListener("selectionchange", onPageSelectionChange, { passive: true });
    checkConfig(function (cfg) {
      voiceEnabled = cfg.voiceEnabled;
      if (voiceEnabled) checkCutoffMessage();
    });
    storageChangeHandler = function (changes, area) {
      if (area !== "local") return;
      checkConfig(function (cfg) {
        voiceEnabled = cfg.voiceEnabled;
      });
    };
    chrome.storage.onChanged.addListener(storageChangeHandler);
  }

  var bundled = skinUrl();
  if (bundled) {
    var img = new Image();
    img.onload = function () { initWithSkin(bundled); };
    img.onerror = function () { initWithSkin(PixelCat.SKINS.maia); };
    img.src = bundled;
  } else {
    initWithSkin(PixelCat.SKINS.maia);
  }
})();
