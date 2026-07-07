/*!
 * PixelCat v1.0 — Classic (10Hz brain, 60Hz body)
 * Engine based on oneko.js (MIT, https://github.com/adryd325/oneko.js)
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

  var TICK = 0.1;
  var GRAVITY = 5;
  var JUMP_VY = -30;
  var VY_MAX = 34;
  var WALK_BASE = 12;
  var MOUSE_MIN_DIST = 110;
  var MOUSE_MIN_MOVE = 24;
  var GOAL_REACH = 48;
  var GIVEUP_MS = 4000;
  var CARET_PRIORITY_MS = 4000;
  var SCROLL_SETTLE_MS = 260;
  var BUCKET_SIZE = 256;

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

  /*__SKINS_EMBEDDED_START__*/
  var SKINS_EMBEDDED = { maia: "data:image/gif;base64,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" };
  /*__SKINS_EMBEDDED_END__*/

  function resolveSkin(skin) {
    if (skin == null || skin === "") skin = "maia";
    if (typeof skin === "string" && skin.indexOf("embedded:") === 0) {
      var ek = skin.slice(9);
      return SKINS_EMBEDDED[ek] || SKINS[ek] || SKINS.maia;
    }
    if (typeof skin === "string" && skin.indexOf("data:") === 0) return skin;
    if (typeof skin === "string" && skin.indexOf("http") === 0) return skin;
    if (SKINS_EMBEDDED[skin]) return SKINS_EMBEDDED[skin];
    if (skin === "maia" && SKINS_EMBEDDED.maia) return SKINS_EMBEDDED.maia;
    return SKINS[skin] || SKINS.maia;
  }

  var DEFAULTS = {
    skin: SKINS.maia,
    scale: 1.25,
    speed: 70,
    gravity: 500,
    jumpPower: 300,
    maxFall: 340,
    maxRunSpeed: 170,
    maxJumpHeight: 100,
    zIndex: 2147483646,
    platforms: true,
    followMouse: true,
    watchTyping: true,
    draggable: true,
    petOnClick: true,
    scrollCatchup: true,
    wander: true,
    maxPlatforms: 350,
    rescanMs: 3000,
    respectReducedMotion: true,
    seed: null,
    debug: false,
    pounceEnabled: true,
    stalkSpeed: 40,
    pounceRange: 90,
    cursorSlowThreshold: 80,
    toys: true,
    personality: { curiosity: 0.6, laziness: 0.7, clinginess: 0.4, skittishness: 0.3 },
    popups: true,
    autoDodge: true,
    pageSemantics: true,
    spaWatch: true,
    scrollFeel: true,
    startleMs: 400,
    autoDodgeDwellMs: 300,
    autoDodgeRange: 48,
    autoDodgeDistance: 80,
    persistence: false,
    crossTab: false,
    colonySize: 0,
    careLoop: false,
    seasonalEffects: false,
    spriteManifest: null
  };

  var ACHIEVEMENT_DEFS = [
    { id: "climber", field: "paragraphsClimbed", threshold: 100, label: "climbed 100 paragraphs" },
    { id: "jumper", field: "jumps", threshold: 50, label: "made 50 jumps" },
    { id: "pouncer", field: "pounces", threshold: 25, label: "pounced 25 times" },
    { id: "beloved", field: "pets", threshold: 20, label: "received 20 pets" },
    { id: "explorer", field: "platformsVisited", threshold: 30, label: "visited 30 platforms" }
  ];

  var DEFAULTS = {
    skin: null,
    scale: 1.25,
    speed: 12,
    zIndex: 2147483646,
    platforms: true,
    followMouse: true,
    watchTyping: true,
    draggable: true,
    petOnClick: true,
    scrollCatchup: true,
    wander: true,
    maxPlatforms: 350,
    rescanMs: 3000,
    respectReducedMotion: true,
    seed: null,
    debug: false
  };

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
      }
    }
    return target;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function now() {
    return Date.now();
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isPixelCatNode(el) {
    if (!el || !el.getAttribute) return false;
    if (el.getAttribute("data-pixelcat")) return true;
    if (el.closest && el.closest("[data-pixelcat]")) return true;
    return false;
  }

  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return true;
    if (el.isContentEditable) return true;
    return false;
  }

  function isPasswordField(el) {
    return el && el.tagName === "INPUT" && el.type === "password";
  }

  function createWorld(cat) {
    var world = {
      platforms: [],
      _buckets: {},
      _rectSeen: null,
      _mo: null,
      _scanTimer: null,
      _scrollTimer: null,
      _rescanCount: 0
    };

    function floorY() {
      return window.scrollY + window.innerHeight - 10;
    }

    function floorPlatform() {
      return {
        x1: window.scrollX,
        x2: window.scrollX + window.innerWidth,
        y: floorY(),
        kind: "floor",
        isFloor: true
      };
    }

    function rebuildBuckets() {
      var buckets = {};
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        var b0 = Math.floor(p.x1 / BUCKET_SIZE);
        var b1 = Math.floor(p.x2 / BUCKET_SIZE);
        for (var b = b0; b <= b1; b++) {
          if (!buckets[b]) buckets[b] = [];
          buckets[b].push(p);
        }
      }
      world._buckets = buckets;
    }

    function addPlatform(plat) {
      if (!world._rectSeen) world._rectSeen = new Set();
      var key =
        Math.round(plat.x1) + "|" + Math.round(plat.x2) + "|" + Math.round(plat.y);
      if (world._rectSeen.has(key)) return;
      world._rectSeen.add(key);
      world.platforms.push(plat);
    }

    function sortPlatforms() {
      world.platforms.sort(function (a, b) {
        return a.y - b.y;
      });
      rebuildBuckets();
    }

    function scanTextInElement(el) {
      if (!el || isPixelCatNode(el)) return;
      var sx = window.scrollX;
      var sy = window.scrollY;
      var vh = window.innerHeight;
      var pad = 260;
      var range = document.createRange();
      try {
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode: function (n) {
            if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            var p = n.parentElement;
            if (!p || isPixelCatNode(p)) return NodeFilter.FILTER_REJECT;
            var tag = p.tagName;
            if (
              tag === "SCRIPT" ||
              tag === "STYLE" ||
              tag === "NOSCRIPT" ||
              tag === "TEXTAREA" ||
              tag === "OPTION"
            ) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        });
        var node;
        while ((node = walker.nextNode()) && world.platforms.length < cat.opts.maxPlatforms) {
          if (node.parentElement !== el) continue;
          var pr = node.parentElement.getBoundingClientRect();
          if (pr.width === 0 || pr.bottom < -pad || pr.top > vh + pad) continue;
          range.selectNodeContents(node);
          var rects = range.getClientRects();
          for (var i = 0; i < rects.length && world.platforms.length < cat.opts.maxPlatforms; i++) {
            var r = rects[i];
            if (r.width < 30 || r.height < 8 || r.height > 90) continue;
            if (r.bottom < -pad || r.top > vh + pad) continue;
            addPlatform({
              x1: r.left + sx,
              x2: r.right + sx,
              y: r.top + sy,
              el: el,
              kind: "text"
            });
          }
        }
      } catch (err) { /* ignore */ }
    }

    function scanElementTop(el) {
      if (!el || isPixelCatNode(el)) return;
      var tag = el.tagName;
      if (
        tag !== "IMG" &&
        tag !== "BUTTON" &&
        tag !== "INPUT" &&
        tag !== "TEXTAREA" &&
        tag !== "SELECT" &&
        tag !== "VIDEO" &&
        tag !== "CANVAS" &&
        tag !== "HR" &&
        tag !== "TABLE"
      ) {
        return;
      }
      try {
        var r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 8) return;
        var sx = window.scrollX;
        var sy = window.scrollY;
        addPlatform({
          x1: r.left + sx,
          x2: r.right + sx,
          y: r.top + sy,
          el: el,
          kind: "element"
        });
      } catch (err) { /* ignore */ }
    }

    world.fullScan = function () {
      world.platforms = [];
      world._rectSeen = new Set();
      world._rescanCount++;
      if (!cat.opts.platforms) {
        world.platforms = [floorPlatform()];
        sortPlatforms();
        return;
      }
      var roots = document.body ? [document.body] : [];
      var elSel =
        "img,button,input,textarea,select,video,canvas,hr,table,p,h1,h2,h3,h4,h5,h6,li,blockquote,div";
      for (var ri = 0; ri < roots.length; ri++) {
        var root = roots[ri];
        scanTextInElement(root);
        var els = root.querySelectorAll(elSel);
        for (var j = 0; j < els.length && world.platforms.length < cat.opts.maxPlatforms; j++) {
          scanElementTop(els[j]);
          if (els[j].tagName === "P" || els[j].tagName === "DIV") {
            scanTextInElement(els[j]);
          }
        }
      }
      world.platforms.push(floorPlatform());
      sortPlatforms();
    };

    world.platformBelow = function (x, y, excludeFloor) {
      var best = null;
      var bucket = Math.floor(x / BUCKET_SIZE);
      var list = world._buckets[bucket] || world.platforms;
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        if (excludeFloor && p.isFloor) continue;
        if (x < p.x1 - 4 || x > p.x2 + 4) continue;
        if (p.y > y + 2) continue;
        if (!best || p.y > best.y) best = p;
      }
      if (!best) {
        for (var k = 0; k < world.platforms.length; k++) {
          var q = world.platforms[k];
          if (excludeFloor && q.isFloor) continue;
          if (x < q.x1 - 4 || x > q.x2 + 4) continue;
          if (q.y > y + 2) continue;
          if (!best || q.y > best.y) best = q;
        }
      }
      return best;
    };

    world.findHop = function (fromX, fromY, goalX) {
      var best = null;
      var bestScore = Infinity;
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        if (p.isFloor) continue;
        var rise = fromY - p.y;
        if (rise < 8 || rise > 100) continue;
        var landX = clamp(goalX, p.x1 + 8, p.x2 - 8);
        var dx = Math.abs(landX - fromX);
        if (dx > 130) continue;
        if (!world.platformBelow(fromX, fromY - 2, true)) continue;
        var progress = Math.abs(goalX - landX);
        var score = rise * 2 + dx + progress;
        if (score < bestScore) {
          bestScore = score;
          best = { plat: p, landX: landX, landY: p.y };
        }
      }
      return best;
    };

    world.randomVisiblePlatform = function () {
      var sx = window.scrollX;
      var sy = window.scrollY;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var candidates = [];
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        if (p.isFloor) continue;
        if (p.x2 < sx || p.x1 > sx + vw) continue;
        if (p.y < sy - 40 || p.y > sy + vh + 40) continue;
        candidates.push(p);
      }
      if (!candidates.length) return floorPlatform();
      return candidates[Math.floor(cat._random() * candidates.length)];
    };

    world.duplicateKeys = function () {
      var seen = {};
      var dups = 0;
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        var key =
          Math.round(p.x1) + "|" + Math.round(p.x2) + "|" + Math.round(p.y);
        if (seen[key]) dups++;
        else seen[key] = true;
      }
      return dups;
    };

    world.bind = function () {
      var moTimer = null;
      world._mo = new MutationObserver(function () {
        if (moTimer) clearTimeout(moTimer);
        moTimer = setTimeout(function () {
          world.fullScan();
        }, 400);
      });
      if (document.body) {
        world._mo.observe(document.body, { childList: true, characterData: true, subtree: true });
      }
      window.addEventListener("resize", function () {
        world.fullScan();
      });
      window.addEventListener(
        "scroll",
        function () {
          if (world._scrollTimer) clearTimeout(world._scrollTimer);
          world._scrollTimer = setTimeout(function () {
            world.fullScan();
            if (cat.opts.scrollCatchup) cat._onScrollSettled();
          }, SCROLL_SETTLE_MS);
        },
        { passive: true }
      );
      world._scanTimer = setInterval(function () {
        world.fullScan();
      }, cat.opts.rescanMs);
    };

    world.destroy = function () {
      if (world._mo) world._mo.disconnect();
      if (world._scanTimer) clearInterval(world._scanTimer);
      if (world._scrollTimer) clearTimeout(world._scrollTimer);
    };

    return world;
  }

  function createRenderer(cat) {
    var renderer = {
      host: null,
      catEl: null,
      effectsEl: null,
      _shadow: null,
      sprite: "idle",
      frame: 0
    };

    renderer.mount = function () {
      var host = document.createElement("div");
      host.setAttribute("data-pixelcat", "host");
      host.style.cssText =
        "position:absolute;left:0;top:0;width:0;height:0;z-index:" +
        cat.opts.zIndex +
        ";pointer-events:none;visibility:visible!important;display:block!important;";

      var shadow = host.attachShadow({ mode: "closed" });
      renderer._shadow = shadow;

      var style = document.createElement("style");
      style.textContent =
        ".pc-root{all:initial;font-family:system-ui,sans-serif}" +
        ".pc-cat{width:32px;height:32px;position:absolute;left:0;top:0;" +
        "image-rendering:pixelated;transform-origin:50% 100%;will-change:transform;" +
        "pointer-events:auto;background-repeat:no-repeat}" +
        ".pc-effects{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}" +
        ".pc-heart{position:absolute;color:#f38ba8;font-size:14px;pointer-events:none;transition:transform .9s ease-out,opacity .9s ease-out}";
      shadow.appendChild(style);

      var root = document.createElement("div");
      root.className = "pc-root";

      var effects = document.createElement("div");
      effects.className = "pc-effects";
      renderer.effectsEl = effects;

      var el = document.createElement("div");
      el.className = "pc-cat";
      el.setAttribute("data-pixelcat", "cat");
      el.setAttribute("aria-hidden", "true");
      el.style.backgroundImage = "url(" + cat.opts.skin + ")";
      el.style.cursor = cat.opts.draggable ? "grab" : "default";
      renderer.catEl = el;

      root.appendChild(effects);
      root.appendChild(el);
      shadow.appendChild(root);
      document.documentElement.appendChild(host);
      renderer.host = host;
    };

    renderer.setSprite = function (name, frame) {
      if (!renderer.catEl) return;
      renderer.sprite = name;
      renderer.frame = frame || 0;
      var set = SPRITES[name] || SPRITES.idle;
      var sp = set[renderer.frame % set.length];
      renderer.catEl.style.backgroundPosition = sp[0] * 32 + "px " + sp[1] * 32 + "px";
    };

    renderer.draw = function (prev, curr, alpha, scale) {
      if (!renderer.catEl) return;
      var x = prev.x + (curr.x - prev.x) * alpha;
      var y = prev.y + (curr.y - prev.y) * alpha;
      renderer.catEl.style.transform =
        "translate3d(" + (x - 16) + "px," + (y - 32) + "px,0) scale(" + scale + ")";
      cat._renderX = x;
      cat._renderY = y;
    };

    renderer.setSkin = function (url) {
      if (renderer.catEl) renderer.catEl.style.backgroundImage = "url(" + url + ")";
    };

    renderer.spawnHeart = function (x, y, jitter) {
      if (!renderer.effectsEl) return;
      var h = document.createElement("div");
      h.className = "pc-heart";
      h.textContent = "\u2665";
      h.style.left = x - 8 + (jitter || 0) + "px";
      h.style.top = y - 40 + "px";
      renderer.effectsEl.appendChild(h);
      requestAnimationFrame(function () {
        h.style.transform = "translateY(-28px)";
        h.style.opacity = "0";
      });
      setTimeout(function () {
        if (h.parentNode) h.parentNode.removeChild(h);
      }, 1000);
    };

    renderer.destroy = function () {
      if (renderer.host && renderer.host.parentNode) {
        renderer.host.parentNode.removeChild(renderer.host);
      }
      renderer.host = null;
      renderer.catEl = null;
    };

    return renderer;
  }

  function PixelCat(options) {
    this.opts = assign({}, DEFAULTS, options || {});
    if (this.opts.skin) this.opts.skin = resolveSkin(this.opts.skin);
    else this.opts.skin = resolveSkin("maia");
    this._rng = mulberry32(this.opts.seed != null ? this.opts.seed : Date.now() & 0xffffffff);
    this.running = false;
    this.state = "idle";
    this.x = 0;
    this.y = 0;
    this.prevX = 0;
    this.prevY = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = "E";
    this.support = null;
    this.goal = null;
    this._renderX = 0;
    this._renderY = 0;
    this.idleTime = 0;
    this._spriteTimer = 0;
    this._spriteFrame = 0;
    this._anticTicks = 0;
    this._sleepTicks = 0;
    this._pendingSleepTicks = 0;
    this._giveUpTicks = 0;
    this._caretTicks = 0;
    this._lastGoalPos = null;
    this._lastMouse = { x: 0, y: 0 };
    this._drag = null;
    this._acc = 0;
    this._lastFrame = 0;
    this._raf = 0;
    this._debugLog = [];
    this._consecutiveErrors = 0;
    this._errorWindowStart = 0;
    this._relocCount = 0;
    this._lastRelocX = 0;
    this._lastRelocY = 0;
    this.world = null;
    this.renderer = null;
    this._bound = {};
  }

  DEFAULTS.skin = resolveSkin("maia");
  PixelCat.SKINS = SKINS;
  PixelCat.SKINS_EMBEDDED = SKINS_EMBEDDED;
  PixelCat.resolveSkin = resolveSkin;

  PixelCat.prototype._random = function () {
    return this._rng();
  };

  PixelCat.prototype._walkSpeed = function () {
    return WALK_BASE * (this.opts.speed / WALK_BASE);
  };

  PixelCat.prototype._floorY = function () {
    return window.scrollY + window.innerHeight - 10;
  };

  PixelCat.prototype._clampViewport = function () {
    var s = this.opts.scale;
    var sx = window.scrollX;
    var vw = window.innerWidth;
    this.x = clamp(this.x, sx + 16 * s, sx + vw - 16 * s);
    this.y = Math.min(this.y, this._floorY());
  };

  PixelCat.prototype._logDebug = function () {
    if (!this.opts.debug) return;
    this._debugLog.push({
      t: now(),
      x: this.x,
      y: this.y,
      state: this.state,
      sprite: this.renderer ? this.renderer.sprite : "idle"
    });
  };

  PixelCat.prototype._handleError = function () {
    this._consecutiveErrors++;
    var t = now();
    if (!this._errorWindowStart) this._errorWindowStart = t;
    if (t - this._errorWindowStart > 10000) {
      this._consecutiveErrors = 1;
      this._errorWindowStart = t;
    }
    if (this._consecutiveErrors >= 5) this.stop();
  };

  PixelCat.prototype._caretPagePoint = function (el) {
    if (!el) return null;
    var sx = window.scrollX;
    var sy = window.scrollY;
    if (isPasswordField(el)) {
      var pr = el.getBoundingClientRect();
      return { x: pr.left + sx + 8, y: pr.top + sy };
    }
    if (el.isContentEditable) {
      var sel = window.getSelection();
      if (sel && sel.rangeCount) {
        var range = sel.getRangeAt(0);
        var rects = range.getClientRects();
        if (rects.length) {
          var r = rects[rects.length - 1];
          return { x: r.left + sx, y: r.top + sy };
        }
      }
      var er = el.getBoundingClientRect();
      return { x: er.left + sx + 8, y: er.top + sy };
    }
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      var br = el.getBoundingClientRect();
      var len = (el.value || "").length;
      return { x: br.left + sx + 7 * len + 4, y: br.top + sy };
    }
    return null;
  };

  PixelCat.prototype._setGoal = function (x, y, kind) {
    if (this._giveUpTicks > 0) return;
    this.goal = { x: x, y: y, kind: kind || "mouse" };
    if (this.state === "idle" || this.state === "walk") this.state = "walk";
    this._anticTicks = 0;
    this._sleepTicks = 0;
    this._pendingSleepTicks = 0;
  };

  PixelCat.prototype._clearGoal = function () {
    this.goal = null;
  };

  PixelCat.prototype._faceToward = function (tx) {
    this.facing = tx >= this.x ? "E" : "W";
  };

  PixelCat.prototype._landOn = function (plat) {
    this.support = plat;
    this.y = plat.y;
    this.vy = 0;
    this.vx = 0;
    this.state = "idle";
    this.idleTime = 0;
    this._setSprite("idle", 0);
  };

  PixelCat.prototype._setSprite = function (name, frame) {
    if (this.renderer) this.renderer.setSprite(name, frame);
  };

  PixelCat.prototype._startJump = function (landX, landY, plat) {
    this.state = "jump";
    this.vy = JUMP_VY;
    var dir = landX > this.x ? 1 : landX < this.x ? -1 : 0;
    this.vx = dir * Math.min(this._walkSpeed(), Math.abs(landX - this.x) / 6);
    this.support = null;
    this._jumpTarget = { x: landX, y: landY, plat: plat };
    this._faceToward(landX);
    this._setSprite(this.facing, 0);
  };

  PixelCat.prototype._walkToward = function (tx) {
    var spd = this._walkSpeed();
    this.state = "walk";
    this._faceToward(tx);
    this._setSprite(this.facing, this._spriteFrame);
    if (tx > this.x) this.x = Math.min(this.x + spd, tx);
    else this.x = Math.max(this.x - spd, tx);
    if (this.support) this.y = this.support.y;
  };

  PixelCat.prototype._walkToEdgeAndDrop = function (tx) {
    if (!this.support) {
      this.state = "fall";
      return;
    }
    var edge = tx >= this.x ? this.support.x2 - 8 : this.support.x1 + 8;
    if (Math.abs(this.x - edge) <= this._walkSpeed() + 1) {
      this.x = edge;
      this.support = null;
      this.state = "fall";
      this.vy = 0;
      return;
    }
    this._walkToward(edge);
  };

  PixelCat.prototype._pursueGoal = function () {
    if (!this.goal) return;
    var g = this.goal;
    var dx = g.x - this.x;
    var dy = g.y - this.y;
    if (Math.abs(dx) < GOAL_REACH && Math.abs(dy) < GOAL_REACH) {
      this._clearGoal();
      this.state = "idle";
      this.idleTime = 0;
      this._faceToward(g.x);
      this._setSprite("idle", 0);
      return;
    }

    if (dy < -20) {
      var hop = this.world.findHop(this.x, this.y, g.x);
      if (hop) {
        this._startJump(hop.landX, hop.landY, hop.plat);
        return;
      }
      if (this.support) {
        this._walkToward(g.x);
        return;
      }
      this._setSprite("alert", 0);
      this._giveUpTicks = 40;
      return;
    }

    if (dy > 20) {
      this._walkToEdgeAndDrop(g.x);
      return;
    }

    this._walkToward(g.x);
  };

  PixelCat.prototype._tickPhysics = function () {
    if (this.state === "drag") return;

    if (this.state === "jump") {
      this.vy = Math.min(this.vy + GRAVITY, VY_MAX);
      this.y += this.vy;
      this.x += this.vx;
      var jt = this._jumpTarget;
      if (this.vy >= 0 && jt) {
        var plat = this.world.platformBelow(this.x, this.y + 2);
        if (plat && Math.abs(plat.y - this.y) < 20) {
          this.x = clamp(this.x, plat.x1 + 4, plat.x2 - 4);
          this._landOn(plat);
          this._jumpTarget = null;
        }
      }
      if (this.y > this._floorY() + 200) {
        var floor = this.world.platformBelow(this.x, this._floorY());
        if (floor) this._landOn(floor);
      }
      return;
    }

    if (this.state === "fall") {
      this.vy = Math.min(this.vy + GRAVITY, VY_MAX);
      this.y += this.vy;
      var floorY = this._floorY();
      if (this.y >= floorY - 1) {
        var floorPlat = this.world.platforms[this.world.platforms.length - 1];
        if (floorPlat) {
          this.x = clamp(this.x, floorPlat.x1 + 4, floorPlat.x2 - 4);
          this.y = floorPlat.y;
          this._landOn(floorPlat);
        }
        return;
      }
      var land = this.world.platformBelow(this.x, this.y + 2);
      if (land && this.y >= land.y - 2) {
        this.x = clamp(this.x, land.x1 + 4, land.x2 - 4);
        this._landOn(land);
        if (this._wanderTarget) {
          var wt = this._wanderTarget;
          if (Math.abs(this.x - wt.x) < 28 && Math.abs(this.y - wt.y) < 16) {
            this._wanderTarget = null;
            this._wanderAge = 0;
          }
        }
      }
      return;
    }

    if (this.state === "walk" && this.goal) {
      this._pursueGoal();
      return;
    }

    if (this.state === "walk" && this._wanderTarget) {
      var wt = this._wanderTarget;
      if (Math.abs(this.x - wt.x) < this._walkSpeed() + 2 && Math.abs(this.y - wt.y) < 16) {
        this._wanderTarget = null;
        this._wanderAge = 0;
        this.state = "idle";
        this.idleTime = 0;
        return;
      }
      if (wt.y < this.y - 15) {
        var wh = this.world.findHop(this.x, this.y, wt.x);
        if (wh) {
          this._startJump(wh.landX, wh.landY, wh.plat);
          return;
        }
      }
      if (wt.y > this.y + 15) {
        this._walkToEdgeAndDrop(wt.x);
        return;
      }
      this._walkToward(wt.x);
      return;
    }
  };

  PixelCat.prototype._tickIdle = function () {
    if (this.state !== "idle" || this.goal || this._wanderTarget) return;
    this.idleTime++;

    if (this._sleepTicks > 0) {
      this._setSprite("sleeping", Math.floor(this.idleTime / 3) % 2);
      this._sleepTicks--;
      return;
    }

    if (this._anticTicks > 0) {
      this._anticTicks--;
      if (this._anticTicks === 0 && this._pendingSleepTicks > 0) {
        this._sleepTicks = this._pendingSleepTicks;
        this._pendingSleepTicks = 0;
        this._setSprite("sleeping", 0);
      }
      return;
    }

    if (this.idleTime >= 12 && this._random() < 1 / 160) {
      var roll = this._random();
      var sx = window.scrollX;
      var sy = window.scrollY;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var edge = 24;
      if (roll < 0.5) {
        this._setSprite("tired", 0);
        this._anticTicks = 4;
        this._pendingSleepTicks = 190;
      } else if (roll < 0.7) {
        this._anticTicks = 9;
        this._setSprite("scratchSelf", 0);
      } else if (this.x < sx + edge) {
        this._anticTicks = 8;
        this._setSprite("scratchWallW", 0);
      } else if (this.x > sx + vw - edge) {
        this._anticTicks = 8;
        this._setSprite("scratchWallE", 0);
      } else if (this.y < sy + edge) {
        this._anticTicks = 8;
        this._setSprite("scratchWallN", 0);
      } else if (this.y > sy + vh - edge) {
        this._anticTicks = 8;
        this._setSprite("scratchWallS", 0);
      } else {
        this._anticTicks = 9;
        this._setSprite("scratchSelf", 0);
      }
      return;
    }

    if (this.opts.wander && this.idleTime >= 60 && this._random() < 1 / 120) {
      var plat = this.world.randomVisiblePlatform();
      var tx = plat.x1 + (plat.x2 - plat.x1) * this._random();
      this._wanderTarget = { x: tx, y: plat.y, plat: plat };
      this._wanderAge = 0;
      this.state = "walk";
      this._relocCount++;
    }
  };

  PixelCat.prototype._tick = function () {
    try {
      if (this._caretTicks > 0) this._caretTicks--;
      if (this._giveUpTicks > 0) this._giveUpTicks--;

      if (this._wanderTarget) {
        this._wanderAge = (this._wanderAge || 0) + 1;
        if (this._wanderAge > 120) {
          this._wanderTarget = null;
          this._wanderAge = 0;
          if (this.state === "walk" || this.state === "fall") {
            this.state = "idle";
            this.idleTime = 0;
          }
        }
      }

      if (this.state === "drag") {
        this._tickDrag();
        this._clampViewport();
        this._logDebug();
        return;
      }

      if (this.goal && (this.state === "idle" || this.state === "walk")) {
        this.state = "walk";
        this._pursueGoal();
      } else if (!this.goal && !this._wanderTarget) {
        this._tickIdle();
      } else if (this._wanderTarget && this.state === "idle") {
        this.state = "walk";
      }

      if (this.state === "jump" || this.state === "fall") {
        this._tickPhysics();
      } else if (this.state === "walk") {
        this._tickPhysics();
      }

      this._spriteTimer += TICK;
      if (this._spriteTimer >= TICK) {
        this._spriteTimer = 0;
        if (this.state === "walk") {
          this._spriteFrame++;
          this._setSprite(this.facing, this._spriteFrame);
        }
      }

      this._clampViewport();
      this._logDebug();
      this._consecutiveErrors = 0;
    } catch (err) {
      this._handleError();
    }
  };

  PixelCat.prototype._tickDrag = function () {
    if (!this._drag) return;
    var d = this._drag;
    var names = ["scratchWallE", "scratchWallW", "scratchSelf"];
    this._setSprite(names[d.frame % names.length], 0);
    d.frame++;
  };

  PixelCat.prototype._onScrollSettled = function () {
    var sx = window.scrollX;
    var sy = window.scrollY;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var vis =
      this.x >= sx - 20 &&
      this.x <= sx + vw + 20 &&
      this.y >= sy - 40 &&
      this.y <= sy + vh + 40;
    if (vis) {
      if (this.support && this.support.isFloor) {
        var land = this.world.platformBelow(this.x, this.y + 5);
        if (land && !land.isFloor) this._landOn(land);
      }
      return;
    }
    var nx = clamp(this.x, sx + 16 * this.opts.scale, sx + vw - 16 * this.opts.scale);
    if (this.y < sy - 20) {
      this.x = nx;
      this.y = sy + 30;
      this.state = "fall";
      this.vy = 0;
      this.support = null;
    } else if (this.y > sy + vh + 20) {
      this.x = nx;
      this.y = sy + vh - 40;
      this.state = "jump";
      this.vy = JUMP_VY;
      this.support = null;
    }
  };

  PixelCat.prototype._loop = function (t) {
    if (!this.running) return;
    this._raf = requestAnimationFrame(this._loop);
    this._frame(t);
  };

  PixelCat.prototype._bindEvents = function () {
    var self = this;
    self._bound.onMove = function (e) {
      if (!self.running || !self.opts.followMouse) return;
      if (self._caretTicks > 0) return;
      var px = e.pageX != null ? e.pageX : e.clientX + window.scrollX;
      var py = e.pageY != null ? e.pageY : e.clientY + window.scrollY;
      self._lastMouse.x = px;
      self._lastMouse.y = py;
      var moved = !self._lastGoalPos
        ? MOUSE_MIN_MOVE + 1
        : Math.sqrt(
            (px - self._lastGoalPos.x) * (px - self._lastGoalPos.x) +
              (py - self._lastGoalPos.y) * (py - self._lastGoalPos.y)
          );
      var dist = Math.sqrt((px - self.x) * (px - self.x) + (py - self.y) * (py - self.y));
      if (moved > MOUSE_MIN_MOVE && dist > MOUSE_MIN_DIST) {
        self._lastGoalPos = { x: px, y: py };
        self._setGoal(px, py, "mouse");
      }
    };
    self._bound.onKey = function (e) {
      if (!self.running || !self.opts.watchTyping) return;
      var t = e.target;
      if (!isEditable(t)) t = document.activeElement;
      if (!isEditable(t)) return;
      var pt = self._caretPagePoint(t);
      if (pt) {
        self._caretTicks = 40;
        self._setGoal(pt.x, pt.y, "caret");
      }
    };
    self._bound.onVis = function () {
      if (document.hidden) {
        if (self._raf) {
          cancelAnimationFrame(self._raf);
          self._raf = 0;
        }
      } else if (self.running && !self._raf) {
        self._lastFrame = performance.now();
        self._raf = requestAnimationFrame(self._loop.bind(self));
      }
    };

    window.addEventListener("mousemove", self._bound.onMove, { passive: true });
    window.addEventListener("keydown", self._bound.onKey, { passive: true });
    document.addEventListener("visibilitychange", self._bound.onVis);

    if (self.opts.draggable && self.renderer && self.renderer.catEl) {
      var el = self.renderer.catEl;
      var down = false;
      var sx = 0;
      var sy = 0;
      var dragged = false;
      el.style.pointerEvents = "auto";
      el.addEventListener("pointerdown", function (e) {
        if (!self.opts.draggable) return;
        down = true;
        dragged = false;
        sx = e.pageX;
        sy = e.pageY;
        self._drag = { frame: 0, ox: e.pageX - self.x, oy: e.pageY - self.y };
        self.state = "drag";
        self._clearGoal();
        self._wanderTarget = null;
        self.support = null;
        el.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      el.addEventListener("pointermove", function (e) {
        if (!down) return;
        if (Math.abs(e.pageX - sx) + Math.abs(e.pageY - sy) > 4) dragged = true;
        self.x = e.pageX - self._drag.ox;
        self.y = e.pageY - self._drag.oy;
      });
      el.addEventListener("pointerup", function (e) {
        if (!down) return;
        down = false;
        try {
          el.releasePointerCapture(e.pointerId);
        } catch (err) { /* ignore */ }
        if (dragged) {
          self._drag = null;
          self.state = "fall";
          self.vx = 0;
          self.vy = 0;
          self.support = null;
        } else if (self.opts.petOnClick) {
          self.pet();
        }
        self._drag = null;
      });
    }
  };

  PixelCat.prototype._unbindEvents = function () {
    if (this._bound.onMove) window.removeEventListener("mousemove", this._bound.onMove);
    if (this._bound.onKey) window.removeEventListener("keydown", this._bound.onKey);
    if (this._bound.onVis) document.removeEventListener("visibilitychange", this._bound.onVis);
    this._bound = {};
  };

  PixelCat.prototype.start = function () {
    if (this.running) return this;
    if (
      this.opts.respectReducedMotion &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return this;
    }
    this.world = createWorld(this);
    this.renderer = createRenderer(this);
    this.renderer.mount();
    this.world.fullScan();
    this.world.bind();
    this._placeStart();
    this._bindEvents();
    this.running = true;
    this._lastFrame = performance.now();
    this._acc = 0;
    this._raf = requestAnimationFrame(this._loop.bind(this));
    return this;
  };

  PixelCat.prototype._placeStart = function () {
    var sx = window.scrollX + window.innerWidth * 0.35;
    var sy = window.scrollY + 180;
    var textPlat = null;
    for (var i = 0; i < this.world.platforms.length; i++) {
      var p = this.world.platforms[i];
      if (
        p.kind === "text" &&
        p.y >= window.scrollY + 40 &&
        p.y <= window.scrollY + window.innerHeight - 40
      ) {
        textPlat = p;
        break;
      }
    }
    var plat =
      textPlat ||
      this.world.platformBelow(sx, sy + 80) ||
      this.world.platformBelow(sx, this._floorY());
    if (plat) {
      this.x = clamp(sx, plat.x1 + 8, plat.x2 - 8);
      this.y = plat.y;
      this.support = plat;
    } else {
      this.x = sx;
      this.y = this._floorY();
      this.support = this.world.platformBelow(this.x, this.y + 5);
    }
    this.prevX = this.x;
    this.prevY = this.y;
    this._setSprite("idle", 0);
  };

  PixelCat.prototype._frame = function (t) {
    if (!this.running) return;
    var dt = (t - this._lastFrame) / 1000;
    if (dt > 0.25) dt = 0.25;
    this._lastFrame = t;
    this._acc += dt;
    var ticked = false;
    while (this._acc >= TICK) {
      this.prevX = this.x;
      this.prevY = this.y;
      this._tick();
      this._acc -= TICK;
      ticked = true;
    }
    if (!ticked && this.prevX === this.x && this.prevY === this.y) {
      this.prevX = this.x;
      this.prevY = this.y;
    }
    var alpha = this._acc / TICK;
    if (this.renderer) {
      this.renderer.draw(
        { x: this.prevX, y: this.prevY },
        { x: this.x, y: this.y },
        alpha,
        this.opts.scale
      );
      if (this.state === "idle" && !this._anticTicks && !this._sleepTicks) {
        this._setSprite("idle", 0);
      }
    }
  };

  PixelCat.prototype.stop = function () {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  };

  PixelCat.prototype.destroy = function () {
    this.stop();
    this._unbindEvents();
    if (this.world) this.world.destroy();
    if (this.renderer) this.renderer.destroy();
    this.world = null;
    this.renderer = null;
  };

  PixelCat.prototype.setSkin = function (url) {
    this.opts.skin = resolveSkin(url);
    if (this.renderer) this.renderer.setSkin(this.opts.skin);
  };

  PixelCat.prototype.pet = function () {
    if (!this.renderer) return;
    for (var i = 0; i < 3; i++) {
      this.renderer.spawnHeart(this.x, this.y, (i - 1) * 10);
    }
    this._anticTicks = 9;
    this._setSprite("scratchSelf", 0);
  };

  PixelCat.prototype.moveTo = function (pageX, pageY) {
    this.x = pageX;
    this.y = pageY;
    this.prevX = pageX;
    this.prevY = pageY;
    var plat = this.world && this.world.platformBelow(pageX, pageY + 5);
    if (plat) {
      this.support = plat;
      this.y = plat.y;
    }
    this.state = "idle";
    this.idleTime = 0;
  };

  return PixelCat;

});
