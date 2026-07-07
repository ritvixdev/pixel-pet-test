/*!
 * PixelCat v0.1.10 — a portable pixel cat pet for any web page.
 * Engine based on oneko.js (MIT, https://github.com/adryd325/oneko.js)
 * Default skin: "Maia" community skin from the oneko ecosystem
 * (compiled in https://github.com/kyrie25/spicetify-oneko).
 *
 * Features:
 *  - Full oneko animation set: idle, alert, tired, sleeping, scratch self,
 *    scratch walls (N/S/E/W), 8-direction walk/run.
 *  - Platformer physics: gravity, jumping, falling. The cat detects text
 *    lines and elements on the page and uses them as platforms.
 *  - Chases your mouse, watches where you type (inputs, textareas,
 *    contenteditable), can be dragged & dropped, petted with a click.
 *  - Page-anchored: scrolls with the page, but catches back up into view
 *    if you scroll it away.
 *
 * Usage:
 *   <script src="pixel-cat.js"></script>
 *   <script> new PixelCat().start(); </script>
 * or with options:
 *   new PixelCat({ skin: "my-oneko-sheet.gif", scale: 1.5 }).start();
 *
 * License: MIT
 */
(function (global, factory) {
  if (typeof module === "object" && typeof module.exports === "object") {
    module.exports = factory();
  } else {
    global.PixelCat = factory();
  }
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  // ------------------------------------------------------------------ sprites
  // Positions in the standard oneko 8x4 sprite sheet (32x32 tiles).
  var SPRITES = {
    idle: [[-3, -3]],
    alert: [[-7, -3]],
    scratchSelf: [[-5, 0], [-6, 0], [-7, 0]],
    scratchWallN: [[0, 0], [0, -1]],
    scratchWallS: [[-7, -1], [-6, -2]],
    scratchWallE: [[-2, -2], [-2, -3]],
    scratchWallW: [[-4, 0], [-4, -1]],
    tired: [[-3, -2]],
    sleeping: [[-2, 0], [-2, -1]],
    N: [[-1, -2], [-1, -3]],
    NE: [[0, -2], [0, -3]],
    E: [[-3, 0], [-3, -1]],
    SE: [[-5, -1], [-5, -2]],
    S: [[-6, -3], [-7, -2]],
    SW: [[-5, -3], [-6, -1]],
    W: [[-4, -2], [-4, -3]],
    NW: [[-1, 0], [-1, -1]]
  };

  var SKIN_BASE =
    "https://raw.githubusercontent.com/kyrie25/spicetify-oneko/main/assets/oneko/oneko-";

  var SKINS = {
    maia: SKIN_BASE + "maia.gif",
    classic: "https://raw.githubusercontent.com/adryd325/oneko.js/main/oneko.gif",
    tora: SKIN_BASE + "tora.gif",
    vaporwave: SKIN_BASE + "vaporwave.gif",
    dog: SKIN_BASE + "dog.gif"
  };

  var DEFAULTS = {
    skin: SKINS.maia,       // sprite sheet URL (oneko 8x4 format)
    scale: 1.25,            // visual size multiplier
    speed: 12,              // walk speed, px per tick
    tickMs: 100,            // engine tick (10 fps, authentic oneko feel)
    gravity: 5,             // px/tick^2
    jumpPower: 30,          // initial upward velocity
    maxFall: 34,            // terminal velocity
    maxJumpHeight: 100,     // max reachable height in one jump
    zIndex: 2147483646,
    platforms: true,        // detect text lines & elements as platforms
    followMouse: true,      // chase the cursor
    watchTyping: true,      // run to where you're typing
    draggable: true,        // drag & drop the cat
    scrollCatchup: true,    // re-enter viewport after scrolling away
    petOnClick: true,       // click => hearts
    wander: true,           // explore the page on its own
    maxPlatforms: 350,
    rescanMs: 3000,
    respectReducedMotion: true
  };

  // ------------------------------------------------------------------ helpers
  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function now() { return Date.now(); }

  function platformRectKey(x1, x2, y) {
    return Math.round(x1) + "|" + Math.round(x2) + "|" + Math.round(y);
  }

  function pushPlatform(plats, seen, x1, x2, y) {
    var key = platformRectKey(x1, x2, y);
    if (seen.has(key)) return;
    seen.add(key);
    plats.push({ x1: x1, x2: x2, y: y });
  }

  // =================================================================== PixelCat
  function PixelCat(options) {
    this.opts = assign({}, DEFAULTS, options || {});
    this.el = null;
    this.running = false;

    // position: page coordinates of the cat's FEET (bottom-center)
    this.x = 60;
    this.y = 60;
    this.vx = 0;
    this.vy = 0;

    // "idle" | "walk" | "jump" | "fall" | "drag"
    this.state = "fall";
    this.facing = 1; // 1 = east, -1 = west

    this.frame = 0;
    this.idleTime = 0;
    this.idleAnimation = null;
    this.idleAnimationFrame = 0;

    this.support = null;       // platform currently stood on
    this.platforms = [];
    this.walkTarget = null;    // x to walk to on current platform
    this.goal = null;          // {x, y, kind} — where the cat wants to go
    this.giveUpUntil = 0;      // ignore mouse goals until this time
    this.caretUntil = 0;       // typing has priority until this time

    this.mousePage = { x: 0, y: 0 };
    this._lastGoalMouse = { x: -9999, y: -9999 };

    this._timers = [];
    this._listeners = [];
    this._emitter = {};
    this._talking = false;
    this._voiceMode = false;
    this._lastClickTime = 0;
    this._observer = null;
    this._lastScrollHandled = 0;
    this._caretMirror = null;
  }

  PixelCat.SKINS = SKINS;
  PixelCat.SPRITES = SPRITES;

  // ------------------------------------------------------------------ lifecycle
  PixelCat.prototype.start = function () {
    if (this.running) return this;
    if (
      this.opts.respectReducedMotion &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return this;
    }
    this.running = true;
    this._createEl();
    this._bind();
    if (this.opts.platforms) this._scanPlatforms();
    this._placeInViewport();

    var self = this;
    this._timers.push(setInterval(function () { self._tick(); }, this.opts.tickMs));
    if (this.opts.platforms) {
      this._timers.push(setInterval(function () { self._scanPlatforms(); }, this.opts.rescanMs));
    }
    return this;
  };

  PixelCat.prototype.stop = function () {
    this._timers.forEach(clearInterval);
    this._timers = [];
    this._listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    this._listeners = [];
    if (this._observer) { this._observer.disconnect(); this._observer = null; }
    this._setPageCursor("");
    this.running = false;
    return this;
  };

  PixelCat.prototype.destroy = function () {
    this.stop();
    if (this.el && this.el.parentNode) this.el.parentNode.removeChild(this.el);
    this.el = null;
    if (this._caretMirror && this._caretMirror.parentNode) {
      this._caretMirror.parentNode.removeChild(this._caretMirror);
    }
    this._caretMirror = null;
    return this;
  };

  PixelCat.prototype.setSkin = function (url) {
    this.opts.skin = url;
    if (this.el) this.el.style.backgroundImage = "url(" + url + ")";
    return this;
  };

  PixelCat.prototype.moveTo = function (pageX, pageY) {
    this.x = pageX; this.y = pageY;
    this.state = "fall"; this.vy = 0;
    return this;
  };

  PixelCat.prototype.on = function (event, fn) {
    if (!this._emitter[event]) this._emitter[event] = [];
    this._emitter[event].push(fn);
    return this;
  };

  PixelCat.prototype._emit = function (event, data) {
    var list = this._emitter[event];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      try { list[i](data); } catch (err) { /* ignore listener errors */ }
    }
  };

  PixelCat.prototype.setTalking = function (talking) {
    this._talking = !!talking;
    if (this._talking) {
      this.idleAnimation = null;
      this.idleAnimationFrame = 0;
      this.goal = null;
    }
    return this;
  };

  PixelCat.prototype.setVoiceMode = function (enabled) {
    this._voiceMode = !!enabled;
    if (this.el) {
      this._styleImportant(this.el, "cursor", this.opts.draggable ? "grab" : "default");
    }
    return this;
  };

  // While a voice call is open the cat stays put (no mouse chase, no wander)
  // so it remains an easy double-click target to hang up.
  PixelCat.prototype.setOnCall = function (onCall) {
    this._onCall = !!onCall;
    if (this._onCall) {
      this.goal = null;
      this.walkTarget = null;
      this.idleAnimation = null;
      this.idleAnimationFrame = 0;
    }
    return this;
  };

  PixelCat.prototype._emitDblclick = function (x, y) {
    var t = now();
    if (t - (this._lastDblEmit || 0) < 350) return; // dedupe manual + native paths
    this._lastDblEmit = t;
    this._emit("dblclick", { x: x, y: y });
  };

  PixelCat.prototype.headAnchor = function () {
    var sc = this.opts.scale;
    return { x: this.x + 16, y: this.y - 32 * sc };
  };

  // ------------------------------------------------------------------ element
  PixelCat.prototype._styleImportant = function (el, prop, value) {
    el.style.setProperty(prop, value, "important");
  };

  PixelCat.prototype._createEl = function () {
    var el = document.createElement("div");
    el.setAttribute("data-pixelcat", "cat");
    el.setAttribute("aria-hidden", "true");
    this._styleImportant(el, "width", "32px");
    this._styleImportant(el, "height", "32px");
    this._styleImportant(el, "display", "block");
    this._styleImportant(el, "position", "absolute");
    this._styleImportant(el, "image-rendering", "pixelated");
    this._styleImportant(el, "z-index", String(this.opts.zIndex));
    this._styleImportant(el, "background-image", "url(" + this.opts.skin + ")");
    this._styleImportant(el, "transform", "scale(" + this.opts.scale + ")");
    this._styleImportant(el, "transform-origin", "50% 100%");
    this._styleImportant(el, "cursor", this.opts.draggable ? "grab" : "default");
    this._styleImportant(el, "pointer-events", "none");
    this._styleImportant(el, "will-change", "left, top");
    document.body.appendChild(el);
    this.el = el;
  };

  PixelCat.prototype._setSprite = function (name, frame) {
    var set = SPRITES[name] || SPRITES.idle;
    var sp = set[frame % set.length];
    this.el.style.backgroundPosition = sp[0] * 32 + "px " + sp[1] * 32 + "px";
    this._currentSprite = name;
  };

  PixelCat.prototype._render = function () {
    this.el.style.left = (this.x - 16) + "px";
    this.el.style.top = (this.y - 32) + "px";
  };

  PixelCat.prototype._placeInViewport = function () {
    this.x = window.scrollX + Math.min(120, window.innerWidth / 3);
    this.y = window.scrollY + 40;
    this.state = "fall";
    this.vy = 0;
    this._render();
  };

  // ------------------------------------------------------------------ events
  PixelCat.prototype._on = function (target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this._listeners.push([target, type, fn, opts]);
  };

  PixelCat.prototype._pointerOnCat = function (pageX, pageY) {
    var sc = this.opts.scale;
    var w = 32 * sc;
    var h = 32 * sc;
    var left = this.x - 16 * sc;
    var top = this.y - 32 * sc;
    return pageX >= left && pageX <= left + w && pageY >= top && pageY <= top + h;
  };

  PixelCat.prototype._setPageCursor = function (cursor) {
    if (!document.documentElement) return;
    if (cursor) {
      if (!this._pageCursorPrev) {
        this._pageCursorPrev = {
          value: document.documentElement.style.getPropertyValue("cursor"),
          priority: document.documentElement.style.getPropertyPriority("cursor")
        };
      }
      document.documentElement.style.setProperty("cursor", cursor, "important");
      return;
    }
    if (!this._pageCursorPrev) return;
    if (this._pageCursorPrev.value) {
      document.documentElement.style.setProperty(
        "cursor",
        this._pageCursorPrev.value,
        this._pageCursorPrev.priority || ""
      );
    } else {
      document.documentElement.style.removeProperty("cursor");
    }
    this._pageCursorPrev = null;
  };

  PixelCat.prototype._updateHoverCursor = function (pageX, pageY) {
    if (!this.opts.draggable || this.state === "drag") return;
    this._setPageCursor(this._pointerOnCat(pageX, pageY) ? "grab" : "");
  };

  PixelCat.prototype._bind = function () {
    var self = this;

    this._on(document, "pointermove", function (e) {
      self._updateHoverCursor(e.pageX, e.pageY);
    }, { capture: true, passive: true });

    this._on(document, "pointerleave", function () {
      self._setPageCursor("");
    }, { capture: true, passive: true });

    if (this.opts.followMouse) {
      this._on(window, "mousemove", function (e) {
        self.mousePage.x = e.pageX;
        self.mousePage.y = e.pageY;
        if (self.state === "drag") return;
        if (self._talking || self._onCall) return;
        if (now() < self.caretUntil || now() < self.giveUpUntil) return;
        var moved =
          Math.abs(e.pageX - self._lastGoalMouse.x) > 24 ||
          Math.abs(e.pageY - self._lastGoalMouse.y) > 24;
        var dx = e.pageX - self.x, dy = e.pageY - (self.y - 16);
        var far = Math.sqrt(dx * dx + dy * dy) > 110;
        if (moved && far) {
          self._lastGoalMouse = { x: e.pageX, y: e.pageY };
          self.goal = { x: e.pageX, y: e.pageY, kind: "mouse" };
        }
      }, { passive: true });
    }

    if (this.opts.watchTyping) {
      this._on(window, "keydown", function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var key = e.key;
        if (key === "Shift" || key === "Escape" || key.indexOf("Arrow") === 0) return;
        if (/^F([1-9]|1[0-2])$/.test(key)) return;
        if (key !== "Backspace" && key !== "Delete" && key !== "Enter" && key !== " " && key.length !== 1) return;
        var t = e.target;
        if (!t) return;
        var editable =
          t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
        if (!editable) return;
        var pt = self._caretPagePoint(t);
        if (pt) {
          self.caretUntil = now() + 4000;
          self.goal = { x: pt.x, y: pt.y, kind: "caret" };
        }
      }, { capture: true, passive: true });
    }

    this._on(document, "pointerdown", function (e) {
        if (e.button !== 0) return;
        if (!self._pointerOnCat(e.pageX, e.pageY)) return;
        if (!self.opts.draggable && !self.opts.petOnClick && !self._voiceMode) return;
        e.preventDefault();
        e.stopPropagation();
        self._dragStart(e);
      }, { capture: true });

    // Native double-click fallback (covers pointer-event edge cases;
    // _emitDblclick dedupes against the manual detection above).
    this._on(document, "dblclick", function (e) {
        if (!self._pointerOnCat(e.pageX, e.pageY)) return;
        if (!self.opts.petOnClick && !self._voiceMode) return;
        e.preventDefault();
        e.stopPropagation();
        self._emitDblclick(e.pageX, e.pageY);
      }, { capture: true });

    if (this.opts.scrollCatchup) {
      var scrollTimer = null;
      this._on(window, "scroll", function () {
        if (scrollTimer) clearTimeout(scrollTimer);
        scrollTimer = setTimeout(function () { self._afterScroll(); }, 260);
      }, { passive: true });
    }

    this._on(window, "resize", function () {
      if (self.opts.platforms) self._scanPlatforms();
    }, { passive: true });

    if (this.opts.platforms) {
      var scanDebounceTimer = null;
      function scheduleScan() {
        if (scanDebounceTimer) clearTimeout(scanDebounceTimer);
        scanDebounceTimer = setTimeout(function () { self._scanPlatforms(); }, 800);
      }

      if (typeof MutationObserver === "function") {
        var moTimer = null;
        this._observer = new MutationObserver(function () {
          if (moTimer) clearTimeout(moTimer);
          moTimer = setTimeout(function () { self._scanPlatforms(); }, 800);
        });
        this._observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }

      this._on(window, "load", function (e) {
        if (e.target && e.target.tagName === "IMG") scheduleScan();
      }, true);

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () { scheduleScan(); });
      }
    }
  };

  // ------------------------------------------------------------------ dragging
  PixelCat.prototype._dragStart = function (e) {
    var self = this;
    var startX = e.pageX, startY = e.pageY, startT = now();
    var lastX = e.pageX, lastY = e.pageY;
    var moved = false;
    var prevState = this.state;

    function onMove(ev) {
      var dx = ev.pageX - startX, dy = ev.pageY - startY;
      var threshold = self._voiceMode ? 20 : 6;
      if (!moved && (Math.abs(dx) > threshold || Math.abs(dy) > threshold)) {
        moved = true;
        if (self.opts.draggable) {
          self.state = "drag";
          self._styleImportant(self.el, "cursor", "grabbing");
          self._setPageCursor("grabbing");
        }
      }
      if (self.state === "drag") {
        // wiggle: scratch away from the drag direction, like spicetify-oneko
        var adx = Math.abs(ev.pageX - lastX), ady = Math.abs(ev.pageY - lastY);
        if (adx > ady && adx > 8) {
          self._setSprite(ev.pageX > lastX ? "scratchWallW" : "scratchWallE", self.frame);
        } else if (ady > adx && ady > 8) {
          self._setSprite(ev.pageY > lastY ? "scratchWallN" : "scratchWallS", self.frame);
        } else {
          self._setSprite("alert", 0);
        }
        lastX = ev.pageX; lastY = ev.pageY;
        self.x = ev.pageX;
        self.y = ev.pageY + 10;
        self._render();
      }
    }

    function onUp(ev) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      self._styleImportant(self.el, "cursor", self.opts.draggable ? "grab" : "default");
      self._setPageCursor(self.opts.draggable && self._pointerOnCat(ev.pageX, ev.pageY) ? "grab" : "");
      if (!moved && now() - startT < 400) {
        self.state = prevState === "drag" ? "idle" : prevState;
        var t = now();
        if (t - self._lastClickTime < 600) {
          self._lastClickTime = 0;
          self._emitDblclick(ev.pageX, ev.pageY);
        } else {
          self._lastClickTime = t;
          // hold still briefly so the second click of a double-click
          // lands on a stationary cat
          self.goal = null;
          self.walkTarget = null;
          self.giveUpUntil = now() + 800;
          if (!self._voiceMode && self.opts.petOnClick) self.pet();
        }
        return;
      }
      if (self.state === "drag") {
        self.state = "fall";
        self.vy = 0;
        self.vx = 0;
        self.goal = null;
        self.walkTarget = null;
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  PixelCat.prototype.pet = function () {
    var self = this;
    this.idleAnimation = "scratchSelf"; // happy wiggle
    this.idleAnimationFrame = 0;
    this.state = "idle";
    for (var i = 0; i < 3; i++) {
      (function (i) {
        setTimeout(function () { self._spawnHeart(); }, i * 160);
      })(i);
    }
    return this;
  };

  PixelCat.prototype._spawnHeart = function () {
    if (!this.el || !this.el.parentNode) return;
    var h = document.createElement("div");
    h.setAttribute("data-pixelcat", "heart");
    h.textContent = "❤";
    this._styleImportant(h, "position", "absolute");
    this._styleImportant(h, "display", "block");
    this._styleImportant(h, "left", (this.x - 8 + (Math.random() * 24 - 12)) + "px");
    this._styleImportant(h, "top", (this.y - 44) + "px");
    this._styleImportant(h, "color", "#f38ba8");
    this._styleImportant(h, "font-size", "14px");
    this._styleImportant(h, "z-index", String(this.opts.zIndex));
    this._styleImportant(h, "pointer-events", "none");
    this._styleImportant(h, "transition", "transform 0.9s ease-out, opacity 0.9s ease-out");
    this._styleImportant(h, "opacity", "1");
    document.body.appendChild(h);
    requestAnimationFrame(function () {
      h.style.setProperty("transform", "translateY(-30px)", "important");
      h.style.setProperty("opacity", "0", "important");
    });
    setTimeout(function () {
      if (h.parentNode) h.parentNode.removeChild(h);
    }, 950);
  };

  // ------------------------------------------------------------------ typing / caret
  PixelCat.prototype._caretPagePoint = function (el) {
    var rect, x, y;
    try {
      if (el.isContentEditable) {
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          var r = sel.getRangeAt(0).cloneRange();
          var rects = r.getClientRects();
          if (rects.length > 0) {
            rect = rects[rects.length - 1];
            return { x: rect.right + window.scrollX, y: rect.top + window.scrollY };
          }
        }
        rect = el.getBoundingClientRect();
        return { x: rect.left + 20 + window.scrollX, y: rect.top + window.scrollY };
      }
      rect = el.getBoundingClientRect();
      var ac = el.autocomplete || "";
      if (el.type === "password" || ac.indexOf("cc-") >= 0) {
        return { x: rect.left + window.scrollX, y: rect.top + window.scrollY };
      }
      var mirror = this._caretMirror;
      if (!mirror) {
        mirror = document.createElement("div");
        mirror.setAttribute("data-pixelcat", "mirror");
        this._styleImportant(mirror, "position", "absolute");
        this._styleImportant(mirror, "visibility", "hidden");
        this._styleImportant(mirror, "white-space", "pre");
        this._styleImportant(mirror, "top", "0");
        this._styleImportant(mirror, "left", "-9999px");
        document.body.appendChild(mirror);
        this._caretMirror = mirror;
      }
      var cs = window.getComputedStyle(el);
      this._styleImportant(mirror, "font", cs.font);
      this._styleImportant(mirror, "letter-spacing", cs.letterSpacing);
      this._styleImportant(mirror, "padding", cs.padding);
      this._styleImportant(mirror, "border", cs.border);
      this._styleImportant(mirror, "width", cs.width);
      this._styleImportant(mirror, "box-sizing", cs.boxSizing);
      var start = el.selectionStart != null ? el.selectionStart : (el.value || "").length;
      mirror.textContent = (el.value || "").slice(0, start);
      x = rect.left + mirror.offsetWidth;
      y = rect.top;
      return { x: x + window.scrollX, y: y + window.scrollY };
    } catch (err) {
      return null;
    }
  };

  // ------------------------------------------------------------------ platforms
  PixelCat.prototype._isStandableElement = function (el, styleCache) {
    var node = el;
    while (node && node !== document.body) {
      var st = styleCache[node];
      if (!st) {
        st = window.getComputedStyle(node);
        styleCache[node] = st;
      }
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) < 0.1) {
        return false;
      }
      node = node.parentElement;
    }
    var pst = styleCache[el];
    if (!pst) {
      pst = window.getComputedStyle(el);
      styleCache[el] = pst;
    }
    if (pst.position === "fixed" || pst.position === "sticky") return false;
    return true;
  };

  PixelCat.prototype._scanPlatforms = function () {
    var plats = [];
    var seen = new Set();
    var styleCache = {};
    var sx = window.scrollX, sy = window.scrollY;
    var vh = window.innerHeight;
    var pad = 260;
    var maxP = this.opts.maxPlatforms;
    var self = this;

    // 1. text lines (each rendered line box becomes a platform)
    try {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var p = n.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          var tag = p.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "TEXTAREA" || tag === "OPTION") {
            return NodeFilter.FILTER_REJECT;
          }
          if (p.getAttribute && p.getAttribute("data-pixelcat")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var range = document.createRange();
      var node, iter = 0;
      while ((node = walker.nextNode()) && plats.length < maxP && iter < 4000) {
        iter++;
        var parent = node.parentElement;
        if (!self._isStandableElement(parent, styleCache)) continue;
        var pr = parent.getBoundingClientRect();
        if (pr.width === 0 || pr.bottom < -pad || pr.top > vh + pad) continue;
        range.selectNodeContents(node);
        var rects = range.getClientRects();
        for (var i = 0; i < rects.length && plats.length < maxP; i++) {
          var r = rects[i];
          if (r.width < 30 || r.height < 8 || r.height > 90) continue;
          if (r.bottom < -pad || r.top > vh + pad) continue;
          pushPlatform(plats, seen, r.left + sx, r.right + sx, r.top + sy);
        }
      }
    } catch (err) { /* keep whatever we found */ }

    // 2. element top edges (images, buttons, inputs, media, rules)
    try {
      var els = document.querySelectorAll("img,button,input,textarea,select,video,canvas,hr,table");
      for (var j = 0; j < els.length && plats.length < maxP; j++) {
        var el = els[j];
        if (el.getAttribute("data-pixelcat")) continue;
        if (!self._isStandableElement(el, styleCache)) continue;
        var er = el.getBoundingClientRect();
        if (er.width < 30 || er.height < 4) continue;
        if (er.bottom < -pad || er.top > vh + pad) continue;
        pushPlatform(plats, seen, er.left + sx, er.right + sx, er.top + sy);
      }
    } catch (err) { /* ignore */ }

    plats.sort(function (a, b) { return a.y - b.y; });
    this.platforms = plats;

    if (this.support && !this.support.isFloor) {
      var sup = this.support;
      var found = false;
      for (var k = 0; k < plats.length; k++) {
        var pk = plats[k];
        if (
          Math.abs(pk.x1 - sup.x1) <= 4 &&
          Math.abs(pk.x2 - sup.x2) <= 4 &&
          Math.abs(pk.y - sup.y) <= 4
        ) {
          found = true;
          break;
        }
      }
      if (!found) {
        this.support = null;
        this.state = "fall";
      }
    }
  };

  // The always-present floor: bottom of the current viewport.
  PixelCat.prototype._floorY = function () {
    return window.scrollY + window.innerHeight - 10;
  };

  // Topmost platform below a point (or the floor).
  PixelCat.prototype._platformBelow = function (x, y) {
    var best = null;
    for (var i = 0; i < this.platforms.length; i++) {
      var p = this.platforms[i];
      if (p.y < y - 2) continue;
      if (x < p.x1 - 4 || x > p.x2 + 4) continue;
      if (!best || p.y < best.y) best = p;
    }
    var floorY = this._floorY();
    if (!best || best.y > floorY) {
      best = { x1: window.scrollX, x2: window.scrollX + window.innerWidth, y: floorY, isFloor: true };
    }
    return best;
  };

  // ------------------------------------------------------------------ scroll catch-up
  PixelCat.prototype._afterScroll = function () {
    if (!this.running) return;
    if (this.opts.platforms) this._scanPlatforms();
    if (this.state === "drag") return;
    var top = window.scrollY, bottom = window.scrollY + window.innerHeight;
    if (this.y >= top - 4 && this.y <= bottom + 4) {
      // still visible; if standing on the floor platform, re-settle
      if (this.support && this.support.isFloor) { this.state = "fall"; this.vy = 0; this.support = null; }
      return;
    }
    this.goal = null;
    this.walkTarget = null;
    this.support = null;
    this.x = clamp(this.x, window.scrollX + 24, window.scrollX + window.innerWidth - 24);
    if (this.y < top) {
      // cat is above the viewport -> drop in from the top edge
      this.y = top + 4;
      this.vy = 0;
      this.state = "fall";
    } else {
      // cat is below -> leap up into view from the bottom edge
      this.y = bottom + 20;
      this.vy = -Math.round(this.opts.jumpPower * 1.2);
      this.vx = 0;
      this.state = "jump";
    }
    this._setSprite("alert", 0);
  };

  // ------------------------------------------------------------------ main tick
  PixelCat.prototype._tick = function () {
    if (!this.el || !this.el.isConnected) return;
    this.frame++;

    switch (this.state) {
      case "drag":
        return; // sprite handled in the drag handler
      case "fall":
        this._tickFall();
        break;
      case "jump":
        this._tickJump();
        break;
      case "walk":
        this._tickWalk();
        break;
      default:
        this._tickIdle();
    }
    this._render();
    this._emit("tick");
  };

  // --- falling -------------------------------------------------------------
  PixelCat.prototype._tickFall = function () {
    var prevY = this.y;
    this.vy = Math.min(this.vy + this.opts.gravity, this.opts.maxFall);
    this.y += this.vy;
    this.x += this.vx;

    // land?
    var landed = null;
    for (var i = 0; i < this.platforms.length; i++) {
      var p = this.platforms[i];
      if (p.y >= prevY - 1 && p.y <= this.y && this.x >= p.x1 - 4 && this.x <= p.x2 + 4) {
        if (!landed || p.y < landed.y) landed = p;
      }
    }
    var floorY = this._floorY();
    if (!landed && this.y >= floorY) {
      landed = { x1: window.scrollX, x2: window.scrollX + window.innerWidth, y: floorY, isFloor: true };
    }
    if (landed) {
      this.y = landed.y;
      this.support = landed;
      this.vy = 0;
      this.vx = 0;
      this.state = "idle";
      this.idleTime = 0;
      this._setSprite("idle", 0);
      return;
    }
    var dir = this.vx > 2 ? "SE" : this.vx < -2 ? "SW" : "S";
    this._setSprite(dir, this.frame);
  };

  // --- jumping ---------------------------------------------------------------
  PixelCat.prototype._tickJump = function () {
    this.vy += this.opts.gravity;
    this.y += this.vy;
    this.x += this.vx;
    if (this.vy >= 0) {
      // apex passed -> becomes a fall (keeps horizontal motion)
      this.state = "fall";
      return;
    }
    var dir = this.vx > 2 ? "NE" : this.vx < -2 ? "NW" : "N";
    this._setSprite(dir, this.frame);
  };

  // --- walking ---------------------------------------------------------------
  PixelCat.prototype._tickWalk = function () {
    if (!this.support) { this.state = "fall"; this.vy = 0; return; }

    // walked off the edge?
    if (this.x < this.support.x1 - 2 || this.x > this.support.x2 + 2) {
      this.support = null;
      this.state = "fall";
      this.vy = 0;
      this.vx = this.facing * 4;
      return;
    }
    // floor platform moves with the viewport; make sure we're still on it
    if (this.support.isFloor) this.y = this._floorY();

    if (this.walkTarget == null) { this.state = "idle"; return; }

    var dx = this.walkTarget - this.x;
    if (Math.abs(dx) <= this.opts.speed) {
      this.x = this.walkTarget;
      this.walkTarget = null;
      this.state = "idle";
      this.idleTime = 0;
      this._setSprite("idle", 0);
      this._pursue(); // maybe the next step is a jump or a drop
      return;
    }
    this.facing = dx > 0 ? 1 : -1;
    this.x += this.facing * this.opts.speed;
    this._setSprite(this.facing > 0 ? "E" : "W", this.frame);
  };

  // --- idle ------------------------------------------------------------------
  PixelCat.prototype._tickIdle = function () {
    if (!this.support) { this.state = "fall"; this.vy = 0; return; }
    if (this.support.isFloor) this.y = this._floorY();

    if (this._talking) {
      this._setSprite(this.frame % 20 < 10 ? "alert" : "idle", this.frame);
      return;
    }

    // on a call but not talking: sit attentively, don't wander off
    if (this._onCall) {
      this._setSprite("idle", 0);
      return;
    }

    // a goal? go get it
    if (this.goal && this._pursue()) return;

    this.idleTime++;

    // wander every so often
    if (
      this.opts.wander &&
      this.idleTime > 60 &&
      this.idleAnimation == null &&
      Math.floor(Math.random() * 120) === 0
    ) {
      var pick = this._randomVisiblePlatform();
      if (pick) {
        this.goal = { x: (pick.x1 + pick.x2) / 2, y: pick.y - 4, kind: "wander" };
        return;
      }
    }

    // oneko idle animations
    if (this.idleTime > 12 && Math.floor(Math.random() * 160) === 0 && this.idleAnimation == null) {
      var options = ["sleeping", "scratchSelf"];
      var vx1 = window.scrollX, vx2 = window.scrollX + window.innerWidth;
      if (this.x < vx1 + 34) options.push("scratchWallW");
      if (this.x > vx2 - 34) options.push("scratchWallE");
      if (this.y > this._floorY() - 6) options.push("scratchWallS");
      if (this.y < window.scrollY + 40) options.push("scratchWallN");
      this.idleAnimation = options[Math.floor(Math.random() * options.length)];
    }

    switch (this.idleAnimation) {
      case "sleeping":
        if (this.idleAnimationFrame < 8) { this._setSprite("tired", 0); break; }
        this._setSprite("sleeping", Math.floor(this.idleAnimationFrame / 4));
        if (this.idleAnimationFrame > 192) this._resetIdleAnimation();
        break;
      case "scratchWallN":
      case "scratchWallS":
      case "scratchWallE":
      case "scratchWallW":
      case "scratchSelf":
        this._setSprite(this.idleAnimation, this.idleAnimationFrame);
        if (this.idleAnimationFrame > 9) this._resetIdleAnimation();
        break;
      default:
        this._setSprite("idle", 0);
        this.idleAnimationFrame = 0;
        return;
    }
    this.idleAnimationFrame++;
  };

  PixelCat.prototype._resetIdleAnimation = function () {
    this.idleAnimation = null;
    this.idleAnimationFrame = 0;
  };

  PixelCat.prototype._randomVisiblePlatform = function () {
    var top = window.scrollY + 30, bottom = window.scrollY + window.innerHeight - 30;
    var visible = [];
    for (var i = 0; i < this.platforms.length; i++) {
      var p = this.platforms[i];
      if (p.y > top && p.y < bottom && p.x2 - p.x1 > 60) visible.push(p);
    }
    if (visible.length === 0) return null;
    return visible[Math.floor(Math.random() * visible.length)];
  };

  // ------------------------------------------------------------------ pursuit AI
  // Decide how to move toward this.goal. Returns true if it acted.
  PixelCat.prototype._pursue = function () {
    var goal = this.goal;
    if (!goal || !this.support) return false;

    // caret goals expire
    if (goal.kind === "caret" && now() > this.caretUntil) { this.goal = null; return false; }

    // where would the goal point rest? (platform underneath it)
    var dest = this._platformBelow(goal.x, goal.y - 4);
    var destY = dest.y;
    var destX = clamp(goal.x, dest.x1 + 6, dest.x2 - 6);

    var dx = destX - this.x;
    var dy = destY - this.y; // negative = destination is above

    // arrived?
    if (Math.abs(dx) < 24 && Math.abs(dy) < 14) {
      this.goal = null;
      this.idleTime = 0;
      // face the goal
      this.facing = goal.x >= this.x ? 1 : -1;
      this._setSprite("idle", 0);
      return false;
    }

    this._resetIdleAnimation();

    // same level -> walk
    if (Math.abs(dy) < 14) {
      this.walkTarget = destX;
      this.state = "walk";
      return true;
    }

    // destination below -> walk toward it; step off the edge if needed
    if (dy > 0) {
      if (destX >= this.support.x1 - 4 && destX <= this.support.x2 + 4) {
        // it's below our own platform -> head to the nearest edge and drop
        var leftGap = Math.abs(this.x - this.support.x1);
        var rightGap = Math.abs(this.support.x2 - this.x);
        this.walkTarget = leftGap < rightGap ? this.support.x1 - 8 : this.support.x2 + 8;
      } else {
        this.walkTarget = destX; // walking there will carry us off the edge
      }
      this.state = "walk";
      return true;
    }

    // destination above -> find a platform we can jump to
    var hop = this._findHop(destX, destY);
    if (hop) {
      var launchX1 = hop.x1 - 50, launchX2 = hop.x2 + 50;
      if (this.x >= launchX1 && this.x <= launchX2) {
        // jump!
        var landX = clamp(destX, hop.x1 + 8, hop.x2 - 8);
        var flightTicks = 10;
        this.vx = clamp((landX - this.x) / flightTicks, -22, 22);
        this.vy = -this.opts.jumpPower;
        this.state = "jump";
        this.support = null;
        this.walkTarget = null;
        return true;
      }
      // move under the hop platform first
      this.walkTarget = clamp(this.x < hop.x1 ? hop.x1 - 20 : hop.x2 + 20,
        this.support.x1 + 4, this.support.x2 - 4);
      this.state = "walk";
      return true;
    }

    // unreachable -> look up at it, then give up for a while
    this._setSprite("alert", 0);
    this.goal = null;
    this.giveUpUntil = now() + 4000;
    return true;
  };

  // A platform above us, within one jump, that gets us closer to (gx, gy).
  PixelCat.prototype._findHop = function (gx, gy) {
    var best = null, bestScore = Infinity;
    var curDist = Math.abs(gx - this.x) + Math.abs(gy - this.y);
    for (var i = 0; i < this.platforms.length; i++) {
      var p = this.platforms[i];
      var rise = this.y - p.y;
      if (rise < 12 || rise > this.opts.maxJumpHeight) continue;
      var nearX = clamp(this.x, p.x1, p.x2);
      if (Math.abs(nearX - this.x) > 130) continue;
      var pDist = Math.abs(gx - nearX) + Math.abs(gy - p.y);
      if (pDist > curDist - 6) continue; // must make progress
      var score = pDist + rise * 0.3;
      if (score < bestScore) { bestScore = score; best = p; }
    }
    return best;
  };

  return PixelCat;
});
