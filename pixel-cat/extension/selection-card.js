// Rich selected-text explanation card for Talking PixelCat.
(function (global) {
  "use strict";

  var Z_BASE = 2147483647;
  var ANSWER_AUTO_HIDE_MS = 9000;

  function styleImportant(el, prop, value) {
    el.style.setProperty(prop, value, "important");
  }

  function cleanText(text, max) {
    var s = String(text || "").replace(/\s+/g, " ").trim();
    if (max && s.length > max) return s.slice(0, max - 1) + "...";
    return s;
  }

  function escapeHtml(text) {
    return cleanText(text).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  function createSelectionCard(opts) {
    opts = opts || {};

    var host = document.createElement("div");
    host.setAttribute("data-pixelcat", "selection-card-host");
    var shadow = host.attachShadow({ mode: "closed" });
    document.documentElement.appendChild(host);

    styleImportant(host, "position", "absolute");
    styleImportant(host, "left", "0");
    styleImportant(host, "top", "0");
    styleImportant(host, "z-index", String(Z_BASE));
    styleImportant(host, "pointer-events", "none");
    styleImportant(host, "display", "none");

    var style = document.createElement("style");
    style.textContent = [
      ":host { all: initial; }",
      ".card {",
      "  width: min(320px, calc(100vw - 24px)); box-sizing: border-box;",
      "  background: rgba(255,255,255,0.98); color: #111827;",
      "  border: 1px solid rgba(148,163,184,0.55); border-radius: 16px;",
      "  box-shadow: 0 16px 44px rgba(15,23,42,0.22); overflow: hidden;",
      "  font: 500 13px/1.45 -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', system-ui, sans-serif;",
      "  pointer-events: auto;",
      "}",
      ".head {",
      "  display: flex; align-items: center; justify-content: space-between; gap: 8px;",
      "  padding: 10px 12px; background: #f9fafb; border-bottom: 1px solid #e5e7eb;",
      "}",
      ".title { font-weight: 750; font-size: 13px; }",
      ".close {",
      "  all: unset; cursor: pointer; width: 22px; height: 22px; border-radius: 999px;",
      "  display: inline-flex; align-items: center; justify-content: center;",
      "  color: #64748b; font: 700 14px/1 system-ui, sans-serif;",
      "}",
      ".close:hover { background: #e5e7eb; color: #111827; }",
      ".body { padding: 12px; }",
      ".answer { margin: 0; color: #1f2937; }"
    ].join("\n");
    shadow.appendChild(style);

    var card = document.createElement("div");
    card.className = "card";
    shadow.appendChild(card);

    var currentSelection = null;
    var hideTimer = null;
    var onScroll = function () { position(currentSelection); };
    var onResize = function () { position(currentSelection); };

    function anchor(selection) {
      return selection && selection.selection_anchor ? selection.selection_anchor : null;
    }

    function position(selection) {
      var a = anchor(selection || currentSelection);
      if (!a) return;
      var x = a.page_x + 10;
      var y = a.page_y + 8;
      host.style.left = x + "px";
      host.style.top = y + "px";

      requestAnimationFrame(function () {
        var rect = card.getBoundingClientRect();
        var dx = 0;
        if (rect.right > window.innerWidth - 10) dx = (window.innerWidth - 10) - rect.right;
        if (rect.left + dx < 10) dx += 10 - (rect.left + dx);
        if (dx) host.style.left = (x + dx) + "px";

        var dy = 0;
        if (rect.bottom > window.innerHeight - 10) dy = -rect.height - 18;
        if (rect.top + dy < 10) dy = 10 - rect.top;
        if (dy) host.style.top = (y + dy) + "px";
      });
    }

    function show(selection) {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      currentSelection = selection || currentSelection;
      host.style.display = "block";
      position(currentSelection);
    }

    function hide() {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      host.style.display = "none";
      currentSelection = null;
    }

    function header(title) {
      return (
        '<div class="head">' +
          '<div class="title">' + title + '</div>' +
          '<button class="close" type="button" aria-label="Close">x</button>' +
        '</div>'
      );
    }

    function bindClose() {
      var close = card.querySelector(".close");
      if (close) close.addEventListener("click", hide);
    }

    function showAnswer(selection, answer) {
      if (!selection || !selection.selection_anchor) return;
      card.innerHTML = header("Garfield explanation") +
        '<div class="body">' +
          '<p class="answer">' + escapeHtml(cleanText(answer || "I could not hear an explanation yet.", 700)) + '</p>' +
        '</div>';
      bindClose();
      show(selection);
      hideTimer = setTimeout(hide, ANSWER_AUTO_HIDE_MS);
    }

    function destroy() {
      hide();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (host.parentNode) host.parentNode.removeChild(host);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return {
      showAnswer: showAnswer,
      hide: hide,
      destroy: destroy,
      position: position
    };
  }

  global.PixelCatSelectionCard = { create: createSelectionCard };
})(typeof window !== "undefined" ? window : this);
