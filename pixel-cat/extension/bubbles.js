// iOS-style chat bubbles + call status pill for Talking PixelCat.
// Layout above the cat's head (max TWO one-line bubbles):
//
//        [ ● On call · 0:42  ✕ ]   <- status pill
//                 [ you said... ]  <- user bubble (blue, right)
//        [ cat's reply ]           <- agent bubble (gray, left, tail to cat)
//                 🐱
(function (global) {
  "use strict";

  var Z_BASE = 2147483647;
  var MAX_BUBBLE_WORDS = 4;

  function styleImportant(el, prop, value) {
    el.style.setProperty(prop, value, "important");
  }

  function reducedMotion() {
    return typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // Show the LAST few words (live-caption style) so the bubble follows speech.
  function tailWords(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    var words = clean.split(" ");
    if (words.length <= MAX_BUBBLE_WORDS) return clean;
    return "…" + words.slice(-MAX_BUBBLE_WORDS).join(" ");
  }

  var PHONE_SVG =
    '<svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor" aria-hidden="true">' +
    '<path d="M3.7 1.3c.4-.4 1-.4 1.4 0l1.8 1.8c.4.4.4 1 0 1.4l-.9.9c-.2.2-.2.5-.1.7.7 1.4 1.9 2.6 3.3 3.3.2.1.5.1.7-.1l.9-.9c.4-.4 1-.4 1.4 0l1.8 1.8c.4.4.4 1 0 1.4l-.8.8c-.7.7-1.8 1-2.8.7C7.1 12.9 3.1 8.9 1.9 5.5c-.3-1-.1-2.1.7-2.8l1.1-1.4z"/>' +
    "</svg>";

  function createBubbles(cat, opts) {
    opts = opts || {};
    var onClose = opts.onClose || function () {};

    var host = document.createElement("div");
    host.setAttribute("data-pixelcat", "bubbles-host");
    var shadow = host.attachShadow({ mode: "closed" });
    document.documentElement.appendChild(host);

    styleImportant(host, "position", "absolute");
    styleImportant(host, "left", "0");
    styleImportant(host, "top", "0");
    styleImportant(host, "width", "0");
    styleImportant(host, "height", "0");
    styleImportant(host, "z-index", String(Z_BASE));
    styleImportant(host, "pointer-events", "none");

    var style = document.createElement("style");
    style.textContent = [
      ":host { all: initial; }",
      ".anchor { position: absolute; pointer-events: none; }",
      ".stack {",
      "  position: absolute; left: 0; bottom: 6px;",
      "  transform: translateX(-50%);",
      "  display: flex; flex-direction: column; align-items: center; gap: 4px;",
      "  pointer-events: none;",
      "  filter: drop-shadow(0 4px 10px rgba(0,0,0,0.18));",
      "}",
      ".stack.below { bottom: auto; top: 14px; }",
      ".row { width: 100%; display: flex; }",
      ".row.left { justify-content: flex-start; }",
      ".row.right { justify-content: flex-end; }",
      ".bubble {",
      "  pointer-events: auto; box-sizing: border-box; position: relative;",
      "  max-width: 190px; padding: 6px 11px; border-radius: 17px;",
      "  font: 500 13px/1.25 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;",
      "  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;",
      "  -webkit-font-smoothing: antialiased;",
      "}",
      // iMessage gray (received / cat)
      ".agent { background: #e9e9eb; color: #111; }",
      ".agent::after {",  // tail: small circle cluster, iMessage style
      "  content: ''; position: absolute; left: -2px; bottom: -4px;",
      "  width: 9px; height: 9px; border-radius: 50%; background: #e9e9eb;",
      "}",
      ".stack.below .agent::after { bottom: auto; top: -4px; }",
      // iMessage blue (sent / you)
      ".user { background: #0a84ff; color: #fff; }",
      ".user::after {",
      "  content: ''; position: absolute; right: -2px; bottom: -4px;",
      "  width: 9px; height: 9px; border-radius: 50%; background: #0a84ff;",
      "}",
      ".agent.hidden, .user.hidden, .pill.hidden { display: none; }",
      // notice mode: full text allowed to wrap (setup hints, errors)
      ".bubble.notice {",
      "  white-space: normal; text-overflow: clip; max-width: 240px;",
      "  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical;",
      "}",
      // typing indicator (cat listening) — three animated iOS dots
      ".dots { display: inline-flex; gap: 3px; align-items: center; height: 13px; }",
      ".dots i { width: 6px; height: 6px; border-radius: 50%; background: #8e8e93; display: inline-block; }",
      reducedMotion()
        ? ".dots i { opacity: 0.6; }"
        : [
            ".dots i { animation: blink 1.2s infinite ease-in-out; }",
            ".dots i:nth-child(2) { animation-delay: 0.2s; }",
            ".dots i:nth-child(3) { animation-delay: 0.4s; }",
            "@keyframes blink { 0%, 60%, 100% { opacity: 0.25; transform: translateY(0); } 30% { opacity: 1; transform: translateY(-2px); } }"
          ].join("\n"),
      // call status pill — iOS call-banner look
      ".pill {",
      "  pointer-events: auto; box-sizing: border-box;",
      "  display: inline-flex; align-items: center; gap: 5px;",
      "  padding: 3px 8px; border-radius: 999px;",
      "  font: 700 10px/1.4 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;",
      "  color: #fff; background: rgba(60,60,67,0.92); white-space: nowrap;",
      "}",
      ".pill .dot { width: 6px; height: 6px; border-radius: 50%; background: #98989d; flex: none; }",
      ".pill[data-state='connecting'] { background: #ff9f0a; }",
      ".pill[data-state='connecting'] .dot { background: #fff; " + (reducedMotion() ? "" : "animation: pulse 1s ease-in-out infinite;") + " }",
      ".pill[data-state='live'] { background: #30d158; color: #fff; }",
      ".pill[data-state='live'] .dot { background: #fff; " + (reducedMotion() ? "" : "animation: pulse 1s ease-in-out infinite;") + " }",
      ".pill[data-state='cut'], .pill[data-state='ended'] { background: #ff453a; }",
      ".pill[data-state='cut'] .dot, .pill[data-state='ended'] .dot { background: #fff; animation: none; }",
      "@keyframes pulse { 0%, 100% { opacity: 0.4; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.15); } }",
      ".pill .icon { display: inline-flex; }",
      ".pill[data-state='cut'] .icon svg, .pill[data-state='ended'] .icon svg { transform: rotate(135deg); }",
      ".pill .end {",
      "  all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;",
      "  width: 14px; height: 14px; border-radius: 50%; margin-left: 2px;",
      "  background: rgba(255,255,255,0.28); color: #fff; font: 700 9px/1 system-ui, sans-serif;",
      "}",
      ".pill .end:hover { background: rgba(255,255,255,0.45); }",
      reducedMotion() ? ".pop { opacity: 1; }" : ".pop { animation: pop 0.18s ease-out; }",
      "@keyframes pop { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }"
    ].join("\n");
    shadow.appendChild(style);

    var anchor = document.createElement("div");
    anchor.className = "anchor";
    shadow.appendChild(anchor);

    var stack = document.createElement("div");
    stack.className = "stack";
    anchor.appendChild(stack);

    // --- status pill
    var pill = document.createElement("div");
    pill.className = "pill hidden";
    pill.setAttribute("data-state", "idle");
    var pillDot = document.createElement("span");
    pillDot.className = "dot";
    var pillIcon = document.createElement("span");
    pillIcon.className = "icon";
    pillIcon.innerHTML = PHONE_SVG;
    var pillLabel = document.createElement("span");
    pillLabel.textContent = "Ready";
    var endBtn = document.createElement("button");
    endBtn.className = "end";
    endBtn.type = "button";
    endBtn.setAttribute("aria-label", "End call");
    endBtn.textContent = "✕";
    endBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      onClose();
    });
    pill.appendChild(pillDot);
    pill.appendChild(pillIcon);
    pill.appendChild(pillLabel);
    pill.appendChild(endBtn);

    // --- the two chat bubbles (max shown at once)
    var userRow = document.createElement("div");
    userRow.className = "row right";
    var userEl = document.createElement("div");
    userEl.className = "bubble user hidden";
    userRow.appendChild(userEl);

    var agentRow = document.createElement("div");
    agentRow.className = "row left";
    var agentEl = document.createElement("div");
    agentEl.className = "bubble agent hidden";
    agentRow.appendChild(agentEl);

    var pillRow = document.createElement("div");
    pillRow.className = "row left";
    pillRow.appendChild(pill);

    stack.appendChild(pillRow);
    stack.appendChild(userRow);
    stack.appendChild(agentRow);

    var visible = false;
    var callTimer = null;
    var callStartedAt = 0;

    function fmtDuration(ms) {
      var s = Math.max(0, Math.floor(ms / 1000));
      var m = Math.floor(s / 60);
      return m + ":" + String(s % 60).padStart(2, "0");
    }

    function stopTimer() {
      if (callTimer) {
        clearInterval(callTimer);
        callTimer = null;
      }
    }

    function startTimer() {
      stopTimer();
      callStartedAt = Date.now();
      callTimer = setInterval(function () {
        if (pill.getAttribute("data-state") === "live") {
          pillLabel.textContent = "On call · " + fmtDuration(Date.now() - callStartedAt);
        }
      }, 1000);
    }

    function showTyping() {
      agentEl.classList.remove("hidden");
      agentEl.innerHTML = "";
      var dots = document.createElement("span");
      dots.className = "dots";
      dots.innerHTML = "<i></i><i></i><i></i>";
      agentEl.appendChild(dots);
    }

    function position() {
      if (!visible || !cat.el) return;
      var head = cat.headAnchor();
      anchor.style.left = head.x + "px";
      anchor.style.top = head.y + "px";

      // flip below the cat when there's no room above
      var stackH = stack.offsetHeight || 60;
      var viewTopPage = window.scrollY + 8;
      stack.classList.toggle("below", head.y - stackH - 10 < viewTopPage);

      // clamp horizontally into the viewport
      stack.style.marginLeft = "0px";
      var r = stack.getBoundingClientRect();
      var dx = 0;
      if (r.left < 8) dx = 8 - r.left;
      else if (r.right > window.innerWidth - 8) dx = (window.innerWidth - 8) - r.right;
      if (dx) stack.style.marginLeft = dx + "px";
    }

    cat.on("tick", position);

    function show() {
      visible = true;
      host.style.display = "block";
      position();
    }

    function hide() {
      visible = false;
      host.style.display = "none";
    }

    function setCallState(state, label) {
      pill.classList.remove("hidden");
      pill.setAttribute("data-state", state || "idle");
      endBtn.style.display = (state === "connecting" || state === "live") ? "inline-flex" : "none";
      if (state === "live") {
        if (!callTimer) startTimer();
        pillLabel.textContent = label || "On call";
      } else {
        stopTimer();
        pillLabel.textContent = label || "Ready";
      }
      position();
    }

    function setConnecting() {
      show();
      setCallState("connecting", "Calling…");
      agentEl.classList.add("hidden");
      userEl.classList.add("hidden");
      position();
    }

    function setListening() {
      show();
      setCallState("live");
      showTyping();
      position();
    }

    function setAgentText(text) {
      var t = tailWords(text);
      if (!t) return;
      show();
      agentEl.classList.remove("hidden", "notice");
      agentEl.classList.add("pop");
      agentEl.textContent = t;
      position();
    }

    // Full, wrapping text — for setup hints and error details.
    function setNotice(text) {
      show();
      userEl.classList.add("hidden");
      agentEl.classList.remove("hidden");
      agentEl.classList.add("notice");
      agentEl.textContent = String(text || "");
      position();
    }

    function setUserText(text) {
      var t = tailWords(text);
      if (!t) {
        userEl.classList.add("hidden");
        return;
      }
      show();
      userEl.classList.remove("hidden");
      userEl.textContent = t;
      position();
    }

    function setError(msg) {
      setCallState("cut", "Call cut");
      setNotice(msg || "Voice broke");
    }

    function setEnded(label) {
      show();
      setCallState(label === "Call cut" ? "cut" : "ended", label || "Call ended");
      agentEl.classList.add("hidden");
      userEl.classList.add("hidden");
      position();
    }

    function dismissNow() {
      hide();
      styleImportant(host, "opacity", "1");
      styleImportant(host, "transition", "");
    }

    function fadeOut(delayMs, cb) {
      setTimeout(function () {
        styleImportant(host, "opacity", "0");
        styleImportant(host, "transition", "opacity 0.5s");
        setTimeout(function () {
          hide();
          styleImportant(host, "opacity", "1");
          styleImportant(host, "transition", "");
          if (cb) cb();
        }, 500);
      }, delayMs || 0);
    }

    function destroy() {
      stopTimer();
      hide();
      if (host.parentNode) host.parentNode.removeChild(host);
    }

    function showCutoffMessage() {
      show();
      setCallState("cut", "Call cut");
      agentEl.classList.add("hidden");
      userEl.classList.add("hidden");
      fadeOut(8000);
    }

    return {
      show: show,
      hide: hide,
      setConnecting: setConnecting,
      setListening: setListening,
      setAgentText: setAgentText,
      setNotice: setNotice,
      setUserText: setUserText,
      setError: setError,
      setCallState: setCallState,
      setEnded: setEnded,
      fadeOut: fadeOut,
      dismissNow: dismissNow,
      destroy: destroy,
      showCutoffMessage: showCutoffMessage,
      position: position
    };
  }

  global.PixelCatBubbles = { create: createBubbles };
})(typeof window !== "undefined" ? window : this);
