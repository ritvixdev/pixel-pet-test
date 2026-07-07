/*!
 * PixelCat v0.6.1 — calm defaults, audit Tier 1 fixes.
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

  var PHYSICS_DT = 1 / 60;
  var SPRITE_DT = 0.1;
  var BUCKET_SIZE = 256;
  var COYOTE_TICKS = 4;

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

  function isSensitiveField(el) {
    if (!el) return false;
    if (el.type === "password") return true;
    var ac = (el.autocomplete || "").toLowerCase();
    return /cc-|credit|cvv/.test(ac);
  }

  function pointerVelocity(samples) {
    if (!samples || samples.length < 2) return { vx: 0, vy: 0 };
    var a = samples[0];
    var b = samples[samples.length - 1];
    var dt = (b.t - a.t) / 1000;
    if (dt < 0.008) dt = 0.008;
    return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
  }

  var TUMBLE_SPRITES = ["N", "E", "S", "W"];
  var INTERACTIVE_SEL =
    "a, button, input, select, textarea, [role=button], [onclick], [tabindex]";

  function isInteractiveEl(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (
      tag === "A" ||
      tag === "BUTTON" ||
      tag === "INPUT" ||
      tag === "SELECT" ||
      tag === "TEXTAREA"
    )
      return true;
    var role = el.getAttribute && el.getAttribute("role");
    if (role === "button") return true;
    if (el.hasAttribute && el.hasAttribute("onclick")) return true;
    var ti = el.getAttribute && el.getAttribute("tabindex");
    if (ti != null && ti !== "-1") return true;
    return false;
  }

  function interactiveUnderPoint(cx, cy) {
    var stack;
    try {
      stack = document.elementsFromPoint(cx, cy);
    } catch (err) {
      return null;
    }
    if (!stack) return null;
    for (var i = 0; i < stack.length; i++) {
      var el = stack[i];
      if (isPixelCatNode(el)) continue;
      if (isInteractiveEl(el)) return el;
      if (el.closest) {
        var parent = el.closest(INTERACTIVE_SEL);
        if (parent && !isPixelCatNode(parent)) return parent;
      }
    }
    return null;
  }

  function isPopupCandidate(el) {
    if (!el || !el.isConnected || isPixelCatNode(el)) return false;
    var tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return false;
    var role = el.getAttribute && el.getAttribute("role");
    var ariaModal = el.getAttribute && el.getAttribute("aria-modal");
    if (role === "dialog" || ariaModal === "true") return true;
    var id = (el.id || "").toLowerCase();
    var cls =
      el.className && typeof el.className === "string" ? el.className.toLowerCase() : "";
    if (/modal|dialog|popup|overlay/.test(id + " " + cls)) {
      var er0 = el.getBoundingClientRect();
      if (er0.width * er0.height >= window.innerWidth * window.innerHeight * 0.08) return true;
    }
    try {
      var st = window.getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) < 0.1)
        return false;
      var pos = st.position;
      var z = parseInt(st.zIndex, 10) || 0;
      if ((pos === "fixed" || pos === "absolute") && z >= 100) {
        var er = el.getBoundingClientRect();
        if (er.width * er.height >= window.innerWidth * window.innerHeight * 0.15) {
          if ((tag === "HEADER" || tag === "NAV") && role !== "dialog") return false;
          return true;
        }
      }
    } catch (err) { /* ignore */ }
    return false;
  }

  function isCookieBanner(el) {
    if (!el || !el.isConnected) return false;
    try {
      var st = window.getComputedStyle(el);
      if (st.position !== "fixed" && st.position !== "sticky") return false;
      var er = el.getBoundingClientRect();
      if (er.top < window.innerHeight * 0.5) return false;
      return /cookie|consent/i.test(el.textContent || "");
    } catch (err) {
      return false;
    }
  }

  function isProductCardContainer(el) {
    if (!el) return false;
    if (el.tagName === "ARTICLE") return true;
    var cls =
      el.className && typeof el.className === "string" ? el.className.toLowerCase() : "";
    if (/card|product/.test(cls)) return true;
    return !!(el.closest && el.closest("a") && el.querySelector && el.querySelector("img"));
  }

  // ------------------------------------------------------------------ World
  function createWorld(cat) {
    var world = {
      platforms: [],
      _buckets: {},
      _rescanCount: 0,
      _dirty: null,
      _visibleEls: null,
      _io: null,
      _mo: null,
      _lastFullScan: 0,
      _scanTimer: null,
      _elementSelector: "img,button,input,textarea,select,video,canvas,hr,table,p,h1,h2,h3,h4,h5,h6,li,blockquote,div"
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

    function removePlatformsForEl(el) {
      world.platforms = world.platforms.filter(function (p) {
        return p.el !== el;
      });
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
        var added = 0;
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
            added++;
          }
        }
        return added > 0;
      } catch (err) {
        return false;
      }
    }

    function scanElementTop(el) {
      if (!el || isPixelCatNode(el)) return;
      var tag = el.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;
      var sx = window.scrollX;
      var sy = window.scrollY;
      var vh = window.innerHeight;
      var pad = 260;
      var er = el.getBoundingClientRect();
      if (er.width < 30 || er.height < 4) return;
      if (er.bottom < -pad || er.top > vh + pad) return;
      addPlatform({
        x1: er.left + sx,
        x2: er.right + sx,
        y: er.top + sy,
        el: el,
        kind: "element"
      });
    }

    function scanBalcony(el) {
      if (!el || isPixelCatNode(el)) return;
      var er = el.getBoundingClientRect();
      if (er.height < 20 || er.width < 40) return;
      addPlatform({
        x1: er.left + window.scrollX,
        x2: er.right + window.scrollX,
        y: er.bottom + window.scrollY,
        el: el,
        kind: "element",
        isBalcony: true
      });
    }

    function scanStickyFooter(el) {
      if (!el || isPixelCatNode(el)) return;
      try {
        var st = window.getComputedStyle(el);
        if (st.position !== "fixed" && st.position !== "sticky") return;
        var er = el.getBoundingClientRect();
        addPlatform({
          x1: er.left + window.scrollX,
          x2: er.right + window.scrollX,
          y: er.top + window.scrollY,
          el: el,
          kind: "floor",
          isStickyFooter: true
        });
      } catch (err) { /* ignore */ }
    }

    function scanHorizontalScroller(el) {
      if (!el || isPixelCatNode(el)) return;
      try {
        var st = window.getComputedStyle(el);
        if (st.overflowX !== "auto" && st.overflowX !== "scroll") return;
        var er = el.getBoundingClientRect();
        if (er.width < 80) return;
        var wide = el.scrollWidth > er.width + 40;
        if (!wide) return;
        addPlatform({
          x1: er.left + window.scrollX,
          x2: er.right + window.scrollX,
          y: er.top + window.scrollY,
          el: el,
          kind: "element"
        });
      } catch (err) { /* ignore */ }
    }

    function scanSemantics(el) {
      if (!cat.opts.pageSemantics || !el || isPixelCatNode(el)) return;
      var tag = el.tagName;
      if (tag === "NAV" || tag === "HEADER") scanBalcony(el);
      if (tag === "FOOTER") scanStickyFooter(el);
      scanHorizontalScroller(el);
      if (tag === "IMG") {
        var parent = el.parentElement;
        if (parent && isProductCardContainer(parent)) {
          if (!cat._seenElements.has(el)) {
            cat._seenElements.add(el);
            cat._emitPercept("element-appeared", { el: el, type: "product" });
            if (cat._random() < cat.opts.personality.curiosity * 0.01) {
              var er = el.getBoundingClientRect();
              cat._investigateTarget = {
                x: (er.left + er.right) / 2 + window.scrollX,
                y: er.top + window.scrollY - 4,
                el: el
              };
            }
          }
        }
      }
    }

    function scanElement(el) {
      removePlatformsForEl(el);
      scanTextInElement(el);
      scanSemantics(el);
      var tag = el.tagName;
      var er = el.getBoundingClientRect();
      var isFurniture =
        tag === "IMG" ||
        tag === "BUTTON" ||
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        tag === "VIDEO" ||
        tag === "CANVAS" ||
        tag === "HR" ||
        tag === "TABLE" ||
        ((tag === "DIV" || tag === "P") && er.height >= 40 && er.width >= 60);
      if (isFurniture) scanElementTop(el);
    }

    function fullScan() {
      world._rescanCount++;
      world._lastFullScan = now();
      world.platforms = [];
      world._rectSeen = new Set();
      var root = document.body || document.documentElement;
      if (!root) return;
      try {
        var els = root.querySelectorAll(world._elementSelector);
        for (var i = 0; i < els.length && world.platforms.length < cat.opts.maxPlatforms; i++) {
          if (!isPixelCatNode(els[i])) scanElement(els[i]);
        }
      } catch (err) { /* ignore */ }
      sortPlatforms();
    }

    function incrementalScan(forceFull) {
      var t = now();
      if (forceFull || t - world._lastFullScan > 5000) {
        fullScan();
        return;
      }
      if (world._dirty && world._dirty.size) {
        world._dirty.forEach(function (el) {
          if (el && el.isConnected && !isPixelCatNode(el)) scanElement(el);
        });
        world._dirty.clear();
        sortPlatforms();
      }
    }

    world.platformBelow = function (x, y) {
      var best = null;
      var b = Math.floor(x / BUCKET_SIZE);
      var candidates = world._buckets[b] || world.platforms;
      for (var i = 0; i < candidates.length; i++) {
        var p = candidates[i];
        if (p.y < y - 2) continue;
        if (x < p.x1 - 4 || x > p.x2 + 4) continue;
        if (!best || p.y < best.y) best = p;
      }
      if (!best) {
        for (var j = 0; j < world.platforms.length; j++) {
          var q = world.platforms[j];
          if (q.y < y - 2) continue;
          if (x < q.x1 - 4 || x > q.x2 + 4) continue;
          if (!best || q.y < best.y) best = q;
        }
      }
      var fy = floorY();
      if (!best || best.y > fy) best = floorPlatform();
      return best;
    };

    world.platformsInRect = function (r) {
      var out = [];
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        if (p.x2 < r.x1 || p.x1 > r.x2 || p.y < r.y1 - 2 || p.y > r.y2 + 2) continue;
        out.push(p);
      }
      return out;
    };

    world.hopsFrom = function (x, y, maxRise, maxDx) {
      var best = null;
      var bestScore = Infinity;
      for (var i = 0; i < world.platforms.length; i++) {
        var p = world.platforms[i];
        var rise = y - p.y;
        if (rise < 12 || rise > maxRise) continue;
        var nearX = clamp(x, p.x1, p.x2);
        if (Math.abs(nearX - x) > maxDx) continue;
        var score = rise + Math.abs(nearX - x) * 0.3;
        if (score < bestScore) {
          bestScore = score;
          best = p;
        }
      }
      return best;
    };

    world._liveCache = typeof WeakMap === "function" ? new WeakMap() : null;

    world.remeasureLive = function (els) {
      if (!els || !els.length) return;
      var changed = false;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el || !el.isConnected) continue;
        try {
          var er = el.getBoundingClientRect();
          var cached = world._liveCache ? world._liveCache.get(el) : null;
          if (cached && cached.top === er.top && cached.left === er.left) continue;
          if (world._liveCache) world._liveCache.set(el, { top: er.top, left: er.left });
          scanElement(el);
          changed = true;
        } catch (err) { /* ignore */ }
      }
      if (changed) sortPlatforms();
    };

    world.start = function () {
      world._dirty = new Set();
      world._visibleEls = new Set();
      fullScan();

      if (typeof IntersectionObserver === "function") {
        world._io = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              var el = entry.target;
              if (entry.isIntersecting) {
                world._visibleEls.add(el);
                scanElement(el);
                sortPlatforms();
              } else {
                world._visibleEls.delete(el);
                removePlatformsForEl(el);
                sortPlatforms();
              }
            });
          },
          { root: null, rootMargin: "260px", threshold: 0 }
        );
        try {
          var root = document.body || document.documentElement;
          var nodes = root.querySelectorAll(world._elementSelector);
          for (var i = 0; i < nodes.length; i++) {
            if (!isPixelCatNode(nodes[i])) world._io.observe(nodes[i]);
          }
        } catch (err) { /* ignore */ }
      }

      if (typeof MutationObserver === "function") {
        world._mo = new MutationObserver(function (mutations) {
          mutations.forEach(function (m) {
            if (m.type === "childList") {
              m.addedNodes.forEach(function (node) {
                if (node.nodeType !== 1 || isPixelCatNode(node)) return;
                world._dirty.add(node);
                if (cat.senses && cat.senses.onMutation) cat.senses.onMutation(node);
                if (world._io && node.querySelectorAll) {
                  try {
                    world._io.observe(node);
                    var kids = node.querySelectorAll(world._elementSelector);
                    for (var k = 0; k < kids.length; k++) {
                      if (!isPixelCatNode(kids[k])) world._io.observe(kids[k]);
                    }
                  } catch (err) { /* ignore */ }
                }
              });
              if (m.target && m.target.nodeType === 1) world._dirty.add(m.target);
            } else if (m.type === "characterData" && m.target.parentElement) {
              world._dirty.add(m.target.parentElement);
            } else if (m.type === "attributes" && m.target.nodeType === 1) {
              world._dirty.add(m.target);
              if (cat.senses && cat.senses.onMutation) cat.senses.onMutation(m.target);
            }
          });
        });
        var observeRoot = document.body || document.documentElement;
        if (observeRoot) {
          world._mo.observe(observeRoot, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ["style", "class", "aria-hidden", "hidden", "open"]
          });
        }
      }

      world._scanTimer = setInterval(function () {
        incrementalScan(false);
      }, cat.opts.rescanMs);
    };

    world._overlays = new Map();

    world.addOverlay = function (el) {
      if (!el || world._overlays.has(el)) return;
      var er = el.getBoundingClientRect();
      var plat = {
        x1: er.left + window.scrollX,
        x2: er.right + window.scrollX,
        y: er.top + window.scrollY,
        el: el,
        kind: "overlay"
      };
      world._overlays.set(el, plat);
      addPlatform(plat);
      sortPlatforms();
    };

    world.removeOverlay = function (el) {
      if (!world._overlays.has(el)) return;
      world._overlays.delete(el);
      removePlatformsForEl(el);
      sortPlatforms();
    };

    world.incrementalScan = incrementalScan;

    world.stop = function () {
      if (world._io) {
        world._io.disconnect();
        world._io = null;
      }
      if (world._mo) {
        world._mo.disconnect();
        world._mo = null;
      }
      if (world._scanTimer) {
        clearInterval(world._scanTimer);
        world._scanTimer = null;
      }
    };

    return world;
  }

  // ------------------------------------------------------------------ Renderer
  function createRenderer(cat) {
    var renderer = {
      host: null,
      catEl: null,
      effectsEl: null,
      _shadow: null,
      _currentSprite: "idle"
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
        ".pc-heart{position:absolute;color:#f38ba8;font-size:14px;pointer-events:none;transition:transform .9s ease-out,opacity .9s ease-out}" +
        ".pc-dust{position:absolute;width:6px;height:6px;border-radius:50%;background:#ccc;opacity:.7;pointer-events:none}" +
        ".pc-mirror{position:absolute;visibility:hidden;white-space:pre;pointer-events:none;top:-9999px;left:-9999px}" +
        ".pc-ball{position:absolute;border-radius:50%;background:#f9e64f;border:2px solid #d4a017;pointer-events:none}";
      shadow.appendChild(style);

      var root = document.createElement("div");
      root.className = "pc-root";

      var effects = document.createElement("div");
      effects.className = "pc-effects";
      renderer.effectsEl = effects;

      var mirror = document.createElement("div");
      mirror.className = "pc-mirror";
      mirror.setAttribute("aria-hidden", "true");
      renderer.mirrorEl = mirror;
      root.appendChild(mirror);

      var el = document.createElement("div");
      el.className = "pc-cat";
      el.setAttribute("data-pixelcat", "cat");
      el.setAttribute("aria-hidden", "true");
      el.style.backgroundImage = "url(" + cat.opts.skin + ")";
      el.style.cursor = cat.opts.draggable ? "grab" : "default";
      el.style.pointerEvents = "none";
      renderer.catEl = el;

      root.appendChild(effects);
      root.appendChild(el);
      shadow.appendChild(root);
      document.documentElement.appendChild(host);
      renderer.host = host;
    };

    renderer.setSprite = function (name, frame) {
      if (!renderer.catEl) return;
      var mf = resolveManifestFrame(cat.opts.spriteManifest, name, frame || 0);
      if (!mf && (name === "E" || name === "W")) {
        mf = resolveManifestFrame(cat.opts.spriteManifest, "run", frame || 0);
      }
      if (mf) {
        renderer.catEl.style.backgroundPosition = -mf.x + "px " + -mf.y + "px";
        renderer.catEl.style.backgroundSize = "auto";
        renderer._currentSprite = name;
        return;
      }
      mf = resolveManifestFrame(cat.opts.spriteManifest, "idle", frame || 0);
      if (mf) {
        renderer.catEl.style.backgroundPosition = -mf.x + "px " + -mf.y + "px";
        renderer.catEl.style.backgroundSize = "auto";
        renderer._currentSprite = name;
        return;
      }
      var set = SPRITES[name] || SPRITES.idle;
      var sp = set[frame % set.length];
      renderer.catEl.style.backgroundPosition = sp[0] * 32 + "px " + sp[1] * 32 + "px";
      renderer._currentSprite = name;
    };

    renderer.setSpriteOn = function (el, name, frame) {
      if (!el) return;
      var mf = resolveManifestFrame(cat.opts.spriteManifest, name, frame || 0);
      if (!mf && (name === "E" || name === "W")) {
        mf = resolveManifestFrame(cat.opts.spriteManifest, "run", frame || 0);
      }
      if (mf) {
        el.style.backgroundPosition = -mf.x + "px " + -mf.y + "px";
        return;
      }
      mf = resolveManifestFrame(cat.opts.spriteManifest, "idle", frame || 0);
      if (mf) {
        el.style.backgroundPosition = -mf.x + "px " + -mf.y + "px";
        return;
      }
      var set = SPRITES[name] || SPRITES.idle;
      var sp = set[frame % set.length];
      el.style.backgroundPosition = sp[0] * 32 + "px " + sp[1] * 32 + "px";
    };

    renderer.addColonyCat = function (id) {
      if (!renderer._shadow) return null;
      var root = renderer._shadow.querySelector(".pc-root");
      if (!root) return null;
      var el = document.createElement("div");
      el.className = "pc-cat";
      el.setAttribute("data-pixelcat-id", id);
      el.setAttribute("aria-hidden", "true");
      el.style.backgroundImage = "url(" + cat.opts.skin + ")";
      el.style.pointerEvents = "none";
      root.appendChild(el);
      if (!renderer._colonyEls) renderer._colonyEls = [];
      renderer._colonyEls.push(el);
      return el;
    };

    renderer.drawColonyCat = function (el, prev, curr, alpha, scale, sprite, frame, yOffset) {
      if (!el) return;
      var x = prev.x + (curr.x - prev.x) * alpha;
      var y = prev.y + (curr.y - prev.y) * alpha;
      var stack = yOffset || 0;
      el.style.transform =
        "translate3d(" + (x - 16) + "px," + (y - 32 + stack) + "px,0) scale(" + scale + ")";
      renderer.setSpriteOn(el, sprite || "idle", frame || 0);
    };

    renderer.pickCatAt = function (pageX, pageY) {
      var best = null;
      var bestD = Infinity;
      function testBody(kind, body, x, y) {
        var left = x - 16;
        var top = y - 32;
        if (pageX < left || pageX > left + 32 || pageY < top || pageY > top + 32) return;
        var cx = x;
        var cy = y - 16;
        var d = (pageX - cx) * (pageX - cx) + (pageY - cy) * (pageY - cy);
        if (d < bestD) {
          bestD = d;
          best = { kind: kind, body: body, x: x, y: y };
        }
      }
      testBody("primary", cat, cat.x, cat.y);
      if (cat._colony && cat._colony.friends) {
        for (var i = 0; i < cat._colony.friends.length; i++) {
          var f = cat._colony.friends[i];
          testBody("friend", f, f.x, f.y);
        }
      }
      return best;
    };

    renderer.removeColonyCats = function () {
      if (!renderer._colonyEls) return;
      for (var i = 0; i < renderer._colonyEls.length; i++) {
        if (renderer._colonyEls[i].parentNode) {
          renderer._colonyEls[i].parentNode.removeChild(renderer._colonyEls[i]);
        }
      }
      renderer._colonyEls = [];
    };

    renderer.setButterfly = function (fly) {
      if (!renderer.effectsEl) return;
      if (!renderer._butterflyEl) {
        renderer._butterflyEl = document.createElement("div");
        renderer._butterflyEl.style.cssText =
          "position:absolute;width:12px;height:12px;pointer-events:none;font-size:12px;line-height:12px;";
        renderer._butterflyEl.textContent = "\u273F";
        renderer._butterflyEl.setAttribute("aria-hidden", "true");
        renderer.effectsEl.appendChild(renderer._butterflyEl);
      }
      if (!fly) {
        renderer._butterflyEl.style.display = "none";
        return;
      }
      renderer._butterflyEl.style.display = "block";
      renderer._butterflyEl.style.left = fly.x - 6 + "px";
      renderer._butterflyEl.style.top = fly.y - 20 + "px";
    };

    renderer.draw = function (prev, curr, alpha, scale) {
      if (!renderer.catEl) return;
      var x = prev.x + (curr.x - prev.x) * alpha;
      var y = prev.y + (curr.y - prev.y) * alpha;
      renderer.catEl.style.transform =
        "translate3d(" + (x - 16) + "px," + (y - 32) + "px,0) scale(" + scale + ")";
    };

    renderer.setSkin = function (url) {
      if (renderer.catEl) renderer.catEl.style.backgroundImage = "url(" + url + ")";
    };

    renderer.spawnHeart = function (x, y, jitter) {
      if (!renderer.effectsEl) return;
      var h = document.createElement("div");
      h.className = "pc-heart";
      h.textContent = "\u2764";
      h.style.left = x - 8 + jitter + "px";
      h.style.top = y - 44 + "px";
      h.style.opacity = "1";
      renderer.effectsEl.appendChild(h);
      requestAnimationFrame(function () {
        h.style.transform = "translateY(-30px)";
        h.style.opacity = "0";
      });
      setTimeout(function () {
        if (h.parentNode) h.parentNode.removeChild(h);
      }, 950);
    };

    renderer.spawnDust = function (x, y) {
      if (!renderer.effectsEl) return;
      for (var i = 0; i < 4; i++) {
        (function (idx) {
          var d = document.createElement("div");
          d.className = "pc-dust";
          d.style.left = x - 8 + idx * 5 + "px";
          d.style.top = y - 4 + "px";
          renderer.effectsEl.appendChild(d);
          requestAnimationFrame(function () {
            d.style.transform = "translateY(8px)";
            d.style.opacity = "0";
          });
          setTimeout(function () {
            if (d.parentNode) d.parentNode.removeChild(d);
          }, 400);
        })(i);
      }
    };

    renderer.copyInputStyles = function (input, mirror) {
      var cs = window.getComputedStyle(input);
      mirror.style.font = cs.font;
      mirror.style.fontSize = cs.fontSize;
      mirror.style.fontFamily = cs.fontFamily;
      mirror.style.fontWeight = cs.fontWeight;
      mirror.style.letterSpacing = cs.letterSpacing;
      mirror.style.padding = cs.padding;
      mirror.style.border = cs.border;
      mirror.style.boxSizing = cs.boxSizing;
      mirror.style.width = cs.width;
    };

    renderer.measureCaretInInput = function (input) {
      if (!renderer.mirrorEl || !input) return null;
      var rect = input.getBoundingClientRect();
      if (isSensitiveField(input)) {
        return {
          x: rect.left + 8 + window.scrollX,
          y: rect.top + window.scrollY,
          lookAway: true
        };
      }
      var mirror = renderer.mirrorEl;
      renderer.copyInputStyles(input, mirror);
      var start = input.selectionStart != null ? input.selectionStart : 0;
      mirror.textContent = (input.value || "").substring(0, start);
      var caretLocal = mirror.scrollWidth;
      var padL = parseFloat(window.getComputedStyle(input).paddingLeft) || 0;
      return {
        x: rect.left + padL + caretLocal + window.scrollX,
        y: rect.top + window.scrollY,
        lookAway: false
      };
    };

    renderer.setBall = function (ball) {
      if (!renderer.effectsEl) return;
      if (!renderer._ballEl) {
        renderer._ballEl = document.createElement("div");
        renderer._ballEl.className = "pc-ball";
        renderer.effectsEl.appendChild(renderer._ballEl);
      }
      if (!ball) {
        renderer._ballEl.style.display = "none";
        return;
      }
      var r = ball.r || 10;
      renderer._ballEl.style.display = "block";
      renderer._ballEl.style.width = r * 2 + "px";
      renderer._ballEl.style.height = r * 2 + "px";
      renderer._ballEl.style.left = ball.x - r + "px";
      renderer._ballEl.style.top = ball.y - r * 2 + "px";
    };

    renderer.destroy = function () {
      renderer.removeColonyCats();
      if (renderer.host && renderer.host.parentNode) {
        renderer.host.parentNode.removeChild(renderer.host);
      }
      renderer.host = null;
      renderer.catEl = null;
      renderer.effectsEl = null;
    };

    return renderer;
  }

  // ------------------------------------------------------------------ Ball toy plugin
  function createBallToyPlugin() {
    var plugin = { ball: null, loseAt: 0, id: 1 };

    plugin.onInit = function (cat) {
      cat._toyPlugin = plugin;
    };

    plugin.onTick = function (cat, dt) {
      if (!cat.opts.toys || !plugin.ball) return;
      var b = plugin.ball;
      b.vy = Math.min(b.vy + cat.opts.gravity * dt, cat.opts.maxFall);
      b.y += b.vy * dt;
      b.x += b.vx * dt;

      var floorY = cat._floorY();
      var landed = null;
      if (cat.world) {
        var plats = cat.world.platforms;
        for (var i = 0; i < plats.length; i++) {
          var p = plats[i];
          if (p.y >= b.y - 4 && p.y <= b.y + b.r && b.x >= p.x1 && b.x <= p.x2) {
            if (!landed || p.y < landed.y) landed = p;
          }
        }
      }
      if (!landed && b.y + b.r >= floorY) {
        landed = { y: floorY, kind: "floor" };
      }
      if (landed) {
        b.y = landed.y - 0.5;
        b.vy = 0;
        b.vx *= 0.92;
      }

      if (cat.renderer) cat.renderer.setBall(b);

      var dx = b.x - cat.x;
      var dy = b.y - cat.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < b.r + 18) {
        var nx = dx / (dist || 1);
        var ny = dy / (dist || 1);
        b.vx = nx * 220;
        b.vy = ny * 120 - 80;
        cat.idleAnimation = "scratchSelf";
        cat.idleAnimationFrame = 0;
        plugin.loseAt = now() + 4000 + cat.opts.personality.laziness * 8000;
      } else if (dist < 300 && now() < plugin.loseAt) {
        cat.goal = { x: b.x, y: b.y, kind: "toy" };
        cat.caretUntil = 0;
      } else if (now() >= plugin.loseAt && plugin.loseAt > 0) {
        plugin.ball = null;
        plugin.loseAt = 0;
        if (cat.renderer) cat.renderer.setBall(null);
        if (cat.goal && cat.goal.kind === "toy") cat.goal = null;
      }
    };

    return plugin;
  }

  // ------------------------------------------------------------------ Senses
  function createSenses(cat) {
    var senses = {
      _popups: new Map(),
      _lastPopupScan: 0,
      _hrefTimer: null,
      _cookieTarget: null
    };

    senses._closePopup = function (el) {
      if (!senses._popups.has(el)) return;
      senses._popups.delete(el);
      cat._emitPercept("popup-close", { el: el });
      if (cat.world) cat.world.removeOverlay(el);
      if (cat.support && cat.support.el === el) {
        cat._emitPercept("platform-lost", { el: el });
        cat.support = null;
        cat.state = "fall";
        cat.vy = 0;
      }
    };

    senses._checkPopup = function (el) {
      if (!cat.opts.popups || !isPopupCandidate(el)) return;
      if (senses._popups.has(el)) return;
      senses._popups.set(el, { openedAt: now() });
      cat._emitPercept("popup-open", { el: el });
      if (cat.world) cat.world.addOverlay(el);
      cat._triggerStartled(el);
    };

    senses.onMutation = function (node) {
      if (!cat.opts.popups) return;
      senses._checkPopup(node);
      if (node.querySelectorAll) {
        try {
          var kids = node.querySelectorAll(
            "dialog, [role=dialog], [aria-modal=true], [aria-modal='true']"
          );
          for (var i = 0; i < kids.length; i++) senses._checkPopup(kids[i]);
        } catch (err) { /* ignore */ }
      }
    };

    senses._scanPopups = function () {
      if (!cat.opts.popups) return;
      var t = now();
      if (t - senses._lastPopupScan < 2000) return;
      senses._lastPopupScan = t;
      try {
        var root = document.body;
        if (!root) return;
        var candidates = root.querySelectorAll(
          "dialog, [role=dialog], [aria-modal=true], [aria-modal='true']"
        );
        for (var i = 0; i < candidates.length; i++) {
          if (!isPixelCatNode(candidates[i])) senses._checkPopup(candidates[i]);
        }
        var topKids = root.children;
        for (var j = 0; j < topKids.length; j++) {
          if (!isPixelCatNode(topKids[j])) senses._checkPopup(topKids[j]);
        }
        senses._popups.forEach(function (_meta, el) {
          if (!el.isConnected || !isPopupCandidate(el)) senses._closePopup(el);
        });
      } catch (err) { /* ignore */ }
      senses.scanCookieBanners();
    };

    senses.scanCookieBanners = function () {
      if (!cat.opts.popups) return;
      try {
        var nodes = document.querySelectorAll("div, section, aside, footer");
        for (var i = 0; i < nodes.length; i++) {
          if (isCookieBanner(nodes[i])) {
            senses._cookieTarget = nodes[i];
            if (cat._random() < 0.002 * (1 / 60)) {
              cat.behavior = "cookieTheater";
              var er = nodes[i].getBoundingClientRect();
              cat.goal = {
                x: (er.left + er.right) / 2 + window.scrollX,
                y: er.top + window.scrollY - 4,
                kind: "cookie"
              };
            }
            return;
          }
        }
      } catch (err) { /* ignore */ }
    };

    senses.onScroll = function () {
      var t = now();
      var y = window.scrollY;
      var dt = (t - cat._scroll.lastT) / 1000;
      if (dt > 0.001) cat._scroll.velocity = (y - cat._scroll.lastY) / dt;
      cat._scroll.lastY = y;
      cat._scroll.lastT = t;
      cat._scroll.pending = true;
    };

    senses.trackDwell = function (pageX, pageY, clientX, clientY) {
      if (!cat.opts.autoDodge || cat.state === "drag") return;
      var dx = pageX - cat.x;
      var dy = pageY - (cat.y - 16);
      var dist = Math.sqrt(dx * dx + dy * dy);
      var interactive = interactiveUnderPoint(clientX, clientY);
      if (dist <= cat.opts.autoDodgeRange && interactive) {
        if (cat._cursorDwell.target !== interactive) {
          cat._cursorDwell = { x: pageX, y: pageY, since: now(), target: interactive };
        }
      } else {
        cat._cursorDwell.target = null;
        cat._cursorDwell.since = 0;
      }
    };

    senses.start = function () {
      cat._lastHref = location.href;
      if (cat.opts.spaWatch !== false) {
        senses._hrefTimer = setInterval(function () {
          if (!cat.running) return;
          if (location.href !== cat._lastHref) {
            cat._lastHref = location.href;
            cat._emitPercept("spa-navigate", { href: location.href });
            cat._softReset();
          }
        }, 1000);
      }
      senses.scanCookieBanners();
    };

    senses.stop = function () {
      if (senses._hrefTimer) {
        clearInterval(senses._hrefTimer);
        senses._hrefTimer = null;
      }
    };

    return senses;
  }

  // ------------------------------------------------------------------ Store
  function createStore(cat) {
    var store = { _lastSave: 0, _saveInterval: 5000 };

    function origin() {
      try {
        return location.origin || "null";
      } catch (err) {
        return "null";
      }
    }

    function key(suffix) {
      return "pixelcat:v1:" + origin() + ":" + suffix;
    }

    function readLS(k) {
      try {
        return localStorage.getItem(k);
      } catch (err) {
        return null;
      }
    }

    function writeLS(k, v) {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (err) {
        return false;
      }
    }

    store.load = function () {
      var xs = readLS(key("x"));
      var ys = readLS(key("y"));
      if (xs == null || ys == null) return false;
      var x = parseFloat(xs);
      var y = parseFloat(ys);
      if (!isFinite(x) || !isFinite(y)) return false;
      var top = window.scrollY;
      var bottom = window.scrollY + window.innerHeight;
      var left = window.scrollX;
      var right = window.scrollX + window.innerWidth;
      if (x < left - 80 || x > right + 80 || y < top - 80 || y > bottom + 80) return false;
      cat.moveTo(x, y);
      cat.state = "fall";
      var aff = readLS(key("affection"));
      if (aff != null) cat._affection = parseInt(aff, 10) || 0;
      var mood = readLS(key("mood"));
      if (mood) cat._mood = mood;
      var ctr = readLS(key("counters"));
      if (ctr && cat._counters) {
        try {
          cat._counters.load(JSON.parse(ctr));
        } catch (err) { /* ignore */ }
      }
      var care = readLS(key("care"));
      if (care && cat._carePlugin) {
        try {
          var c = JSON.parse(care);
          cat._carePlugin.energy = c.energy != null ? c.energy : cat._carePlugin.energy;
          cat._carePlugin.comfort = c.comfort != null ? c.comfort : cat._carePlugin.comfort;
        } catch (err) { /* ignore */ }
      }
      return true;
    };

    store.save = function () {
      writeLS(key("x"), String(Math.round(cat.x)));
      writeLS(key("y"), String(Math.round(cat.y)));
      writeLS(key("affection"), String(cat._affection || 0));
      writeLS(key("mood"), cat._mood || "happy");
      writeLS(key("t"), String(now()));
      if (cat._counters) {
        writeLS(key("counters"), JSON.stringify(cat._counters.export()));
      }
      if (cat._carePlugin) {
        writeLS(
          key("care"),
          JSON.stringify({ energy: cat._carePlugin.energy, comfort: cat._carePlugin.comfort })
        );
      }
      store._lastSave = now();
    };

    store.maybeSave = function () {
      if (now() - store._lastSave >= store._saveInterval) store.save();
    };

    store.flush = function () {
      store.save();
    };

    return store;
  }

  // ------------------------------------------------------------------ TabSync
  function createTabSync(cat) {
    var channel =
      typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("pixelcat-v1") : null;
    var myId = Math.random().toString(36).slice(2, 11);
    var remoteId = null;
    var remoteBeat = 0;
    var hbTimer = null;
    var LS_LEADER = "pixelcat:v1:tab-leader";
    var LS_LEADER_T = "pixelcat:v1:tab-leader-t";

    var sync = {};

    function readLS(k) {
      try {
        return localStorage.getItem(k);
      } catch (err) {
        return null;
      }
    }

    function writeLS(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (err) { /* ignore */ }
    }

    function readLeader() {
      return {
        id: readLS(LS_LEADER),
        t: parseInt(readLS(LS_LEADER_T) || "0", 10)
      };
    }

    function writeLeader() {
      writeLS(LS_LEADER, myId);
      writeLS(LS_LEADER_T, String(now()));
    }

    function focused() {
      return !document.hidden && document.hasFocus();
    }

    sync.canStart = function () {
      if (!channel) return true;
      if (!focused()) {
        var Lbg = readLeader();
        if (Lbg.id && Lbg.id !== myId && now() - Lbg.t < 4000) return false;
        return false;
      }
      var L = readLeader();
      var leaderAlive = L.id && now() - L.t < 4000;
      if (leaderAlive && L.id !== myId) return false;
      writeLeader();
      return true;
    };

    sync.announce = function () {
      if (!channel) return;
      try {
        channel.postMessage({ type: focused() ? "claim" : "ping", id: myId, t: now() });
      } catch (err) { /* ignore */ }
    };

    sync.yieldCat = function () {
      if (!cat.running) return;
      var L = readLeader();
      if (L.id === myId) {
        writeLS(LS_LEADER, "");
        writeLS(LS_LEADER_T, "0");
      }
      cat._pause();
      cat._emitPercept("tab-yield", { id: myId });
    };

    sync.start = function () {
      if (!channel) return;
      writeLeader();
      sync.announce();
      channel.onmessage = function (e) {
        var m = e.data;
        if (!m || m.id === myId) return;
        if (m.type === "claim" || m.type === "heartbeat") {
          remoteBeat = m.t;
          remoteId = m.id;
          if (m.type === "claim" && m.id !== myId && cat.running && !focused()) {
            sync.yieldCat();
          } else if (m.type === "claim" && focused() && cat.running) {
            writeLeader();
            try {
              channel.postMessage({ type: "claim", id: myId, t: now() });
            } catch (err) { /* ignore */ }
            remoteId = myId;
          } else if (m.type === "claim" && !focused() && cat.running) {
            sync.yieldCat();
          }
        }
      };
      hbTimer = setInterval(function () {
        if (!cat.running) return;
        if (focused()) {
          remoteId = myId;
          writeLeader();
          try {
            channel.postMessage({ type: "heartbeat", id: myId, t: now() });
          } catch (err) { /* ignore */ }
        } else if (remoteId === myId || readLeader().id === myId) {
          sync.yieldCat();
        }
      }, 500);

      cat._on(window, "blur", function () {
        setTimeout(function () {
          if (!document.hasFocus() && cat.running) sync.yieldCat();
        }, 1000);
      });

      cat._on(window, "focus", function () {
        setTimeout(function () {
          if (!focused()) return;
          var L = readLeader();
          var leaderAlive = L.id && now() - L.t < 4000;
          if (!leaderAlive || L.id !== myId) writeLeader();
          sync.announce();
          if (!cat.running && cat.renderer) cat._resume();
        }, 50);
      });

      cat._on(window, "storage", function (e) {
        if (e.key !== LS_LEADER && e.key !== LS_LEADER_T) return;
        var L = readLeader();
        if (L.id && L.id !== myId && cat.running) {
          sync.yieldCat();
        }
      });
    };

    sync.tick = function () {
      if (!channel || !cat.running) return;
      var L = readLeader();
      if (L.id && L.id !== myId && now() - L.t < 4000) {
        sync.yieldCat();
      }
    };

    sync.stop = function () {
      if (hbTimer) {
        clearInterval(hbTimer);
        hbTimer = null;
      }
      if (channel) {
        try {
          channel.close();
        } catch (err) { /* ignore */ }
        channel = null;
      }
    };

    sync.onFocus = function () {
      sync.announce();
      return focused();
    };

    return sync;
  }

  // ------------------------------------------------------------------ Counters
  function createCounters(cat) {
    var data = {
      paragraphsClimbed: 0,
      jumps: 0,
      pounces: 0,
      pets: 0,
      platformsVisited: 0
    };
    var unlocked = {};
    var platSeen = {};

    function check() {
      for (var i = 0; i < ACHIEVEMENT_DEFS.length; i++) {
        var a = ACHIEVEMENT_DEFS[i];
        if (unlocked[a.id]) continue;
        if ((data[a.field] || 0) >= a.threshold) {
          unlocked[a.id] = true;
          try {
            console.info("[PixelCat]", a.label);
          } catch (err) { /* ignore */ }
        }
      }
    }

    return {
      bump: function (field, n) {
        data[field] = (data[field] || 0) + (n || 1);
        check();
      },
      get: function () {
        return assign({}, data);
      },
      achievements: function () {
        return Object.keys(unlocked);
      },
      onLand: function (plat) {
        if (!plat) return;
        var h = Math.round(plat.x1) + ":" + Math.round(plat.y) + ":" + (plat.kind || "");
        if (!platSeen[h]) {
          platSeen[h] = true;
          data.platformsVisited++;
          check();
        }
        if (plat.kind === "text") {
          data.paragraphsClimbed++;
          check();
        }
      },
      load: function (saved) {
        if (!saved) return;
        if (saved.counters) assign(data, saved.counters);
        if (saved.unlocked) unlocked = assign({}, saved.unlocked);
      },
      export: function () {
        return { counters: assign({}, data), unlocked: assign({}, unlocked) };
      }
    };
  }

  // ------------------------------------------------------------------ Care loop
  function createCareLoopPlugin() {
    var plugin = { energy: 0.75, comfort: 0.55, _lastUser: 0 };

    plugin.onInit = function (cat) {
      plugin._lastUser = now();
    };

    plugin.onTick = function (cat, dt) {
      if (!cat.opts.careLoop) return;
      plugin.energy = clamp(plugin.energy - dt * 0.002, 0.35, 1);
      if (cat.state === "idle" && cat.support) {
        plugin.comfort = clamp(plugin.comfort + dt * 0.01, 0.35, 1);
      }
      if (cat.mousePage.x || cat._typing.lastKey) {
        plugin._lastUser = now();
      }
      var aff = (cat._affection || 0) / 40;
      if (aff > 0.5 && plugin.energy < 0.45 && cat.state === "idle" && !cat.idleAnimation) {
        cat.idleAnimation = "sleeping";
        cat.idleAnimationFrame = 0;
        cat._mood = "sleepy";
      }
      if (
        cat.opts.personality.clinginess > 0.55 &&
        now() - plugin._lastUser > 30000 &&
        cat.state === "idle" &&
        !cat.goal &&
        cat._mouseHistory.length > 0
      ) {
        var gp = cat._clampPagePoint(cat.mousePage.x, cat.mousePage.y);
        cat.goal = { x: gp.x, y: gp.y, kind: "mouse" };
      }
      plugin.energy = Math.max(plugin.energy, 0.35);
      plugin.comfort = Math.max(plugin.comfort, 0.35);
    };

    return plugin;
  }

  // ------------------------------------------------------------------ Butterfly
  function createButterflyPlugin() {
    var plugin = { fly: null, nextSpawn: 0 };

    plugin.spawn = function (cat) {
      if (plugin.fly) return;
      var top = window.scrollY + 60 + cat._random() * (window.innerHeight - 120);
      var sx = window.scrollX - 20;
      var ex = window.scrollX + window.innerWidth + 20;
      plugin.fly = {
        x: sx,
        y: top,
        vx: 90 + cat._random() * 40,
        ex: ex,
        t: now()
      };
      cat._emitPercept("butterfly-spawn", { y: top });
      cat._setBehavior("hunt");
      cat.goal = { x: sx + 80, y: top, kind: "butterfly" };
      if (cat.renderer) cat.renderer.setButterfly(plugin.fly);
    };

    plugin.onInit = function (cat) {
      plugin.nextSpawn = now() + 90000 + cat._random() * 90000;
      if (cat.opts.debug && cat.opts.seasonalEffects) {
        plugin.nextSpawn = now() + 800;
      }
    };

    plugin.onTick = function (cat, dt) {
      if (!cat.opts.seasonalEffects) return;
      if (!plugin.fly && now() >= plugin.nextSpawn) {
        plugin.spawn(cat);
        plugin.nextSpawn = now() + 90000 + cat._random() * 90000;
      }
      if (plugin.fly) {
        plugin.fly.x += plugin.fly.vx * dt;
        if (cat.goal && cat.goal.kind === "butterfly") {
          cat.goal.x = plugin.fly.x;
          cat.goal.y = plugin.fly.y;
        }
        var dx = plugin.fly.x - cat.x;
        var dy = plugin.fly.y - cat.y;
        if (Math.sqrt(dx * dx + dy * dy) < 28) {
          cat.idleAnimation = "scratchSelf";
          cat.idleAnimationFrame = 0;
          plugin.fly = null;
          if (cat.renderer) cat.renderer.setButterfly(null);
          cat.goal = null;
          cat._setBehavior("none");
        } else if (plugin.fly.x > plugin.fly.ex) {
          plugin.fly = null;
          if (cat.renderer) cat.renderer.setButterfly(null);
          if (cat.goal && cat.goal.kind === "butterfly") cat.goal = null;
          cat._setBehavior("none");
        } else if (cat.renderer) {
          cat.renderer.setButterfly(plugin.fly);
        }
      }
    };

    return plugin;
  }

  // ------------------------------------------------------------------ Colony
  function createColony(cat) {
    var n = Math.min(5, Math.max(0, cat.opts.colonySize | 0));
    var colony = { friends: [] };

    function makeFriend(i) {
      var el = null;
      if (cat.renderer && cat.renderer.addColonyCat) {
        el = cat.renderer.addColonyCat("f" + i);
      }
      return {
        id: i,
        el: el,
        x: cat.x + 40 + i * 36,
        y: cat.y,
        prevX: cat.x + 40 + i * 36,
        prevY: cat.y,
        vx: 0,
        vy: 0,
        state: "fall",
        support: null,
        facing: i % 2 ? 1 : -1,
        walkTarget: null,
        idleTime: 0,
        idleAnim: null,
        sprite: "idle",
        frame: 0
      };
    }

    for (var i = 0; i < n; i++) colony.friends.push(makeFriend(i));

    colony.tick = function (dt) {
      for (var fi = 0; fi < colony.friends.length; fi++) {
        var f = colony.friends[fi];
        f.prevX = f.x;
        f.prevY = f.y;
        colony._tickFriend(cat, f, dt);
        for (var fj = fi + 1; fj < colony.friends.length; fj++) {
          var g = colony.friends[fj];
          var dx = g.x - f.x;
          var dy = g.y - f.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < 24 && d > 0.1) {
            var push = (24 - d) * 0.5;
            f.x -= (dx / d) * push;
            g.x += (dx / d) * push;
          }
        }
        var pdx = cat.x - f.x;
        var pdy = cat.y - f.y;
        var pd = Math.sqrt(pdx * pdx + pdy * pdy);
        if (pd < 20 && pd > 0.1) {
          f.x -= (pdx / pd) * 8;
        }
      }
    };

    colony._tickFriend = function (cat, f, dt) {
      if (f.state === "jump") {
        f.vy = Math.min(f.vy + cat.opts.gravity * dt, cat.opts.maxFall);
        f.y += f.vy * dt;
        f.x += f.vx * dt;
        f.sprite = Math.abs(f.vx) > 20 ? (f.vx > 0 ? "E" : "W") : "idle";
        var floorY = cat._floorY();
        var jLand = cat.world ? cat.world.platformBelow(f.x, f.y + 2) : null;
        if ((jLand && f.y >= jLand.y - 2) || f.y >= floorY) {
          f.y = jLand ? jLand.y : floorY;
          f.support = jLand || { isFloor: true, y: floorY };
          f.vy = 0;
          f.vx = 0;
          f.state = "idle";
        }
        return;
      }
      if (!f.support && f.state !== "jump") {
        f.state = "fall";
        f.vy = Math.min(f.vy + cat.opts.gravity * dt, cat.opts.maxFall);
        f.y += f.vy * dt;
        var floorY = cat._floorY();
        var landed = cat.world ? cat.world.platformBelow(f.x, f.y + 2) : null;
        if (landed && f.y >= landed.y - 2) {
          f.y = landed.y;
          f.support = landed;
          f.vy = 0;
          f.state = "idle";
        } else if (f.y >= floorY) {
          f.y = floorY;
          f.support = { isFloor: true, y: floorY };
          f.vy = 0;
          f.state = "idle";
        }
      }
      if (f.state === "idle" || f.state === "walk") {
        f.idleTime++;
        if (f.walkTarget != null) {
          var dx = f.walkTarget - f.x;
          if (Math.abs(dx) < 28 && Math.abs(dx) >= 4 && cat._random() < 0.04 * dt && f.support) {
            f.state = "jump";
            f.vy = -cat.opts.jumpPower * 0.45;
            f.vx = (dx > 0 ? 1 : -1) * cat.opts.speed * 0.8;
            f.walkTarget = null;
            f.sprite = dx > 0 ? "E" : "W";
          } else if (Math.abs(dx) < 4) {
            f.walkTarget = null;
            f.state = "idle";
          } else {
            f.state = "walk";
            f.x += (dx > 0 ? 1 : -1) * cat.opts.speed * 0.6 * dt;
            f.facing = dx > 0 ? 1 : -1;
            f.sprite = f.facing > 0 ? "E" : "W";
            f.idleAnim = null;
          }
        } else if (f.idleTime > (cat.opts.debug ? 30 : 200) && cat._random() < 0.003 * dt) {
          var pick = cat._randomVisiblePlatform();
          if (pick) {
            f.walkTarget = (pick.x1 + pick.x2) / 2;
            f.idleTime = 0;
            f.idleAnim = null;
          }
        }
        if (cat._random() < 0.003 * dt && f.state === "idle") {
          for (var k = 0; k < colony.friends.length; k++) {
            if (colony.friends[k] === f) continue;
            var tdx = colony.friends[k].x - f.x;
            var tdy = colony.friends[k].y - f.y;
            if (
              Math.abs(tdx) < 28 &&
              Math.abs(tdy) < 12 &&
              cat._random() < 0.04 * dt &&
              f.support
            ) {
              f.state = "jump";
              f.vy = -cat.opts.jumpPower * 0.45;
              f.vx = (tdx > 0 ? 1 : -1) * cat.opts.speed * 0.8;
              f.sprite = tdx > 0 ? "E" : "W";
              break;
            }
            if (Math.abs(tdx) < 120) {
              f.walkTarget = colony.friends[k].x;
              break;
            }
          }
        }
        if (f.state === "idle" && !f.walkTarget && f.idleTime > 400 && cat._random() < 0.002 * dt) {
          f.idleAnim = "sleeping";
          f.sprite = "sleeping";
          f.frame = 0;
        }
      }
    };

    colony._computeSleepOffsets = function () {
      var offsets = {};
      var nodes = [];
      if (cat.idleAnimation === "sleeping") {
        nodes.push({ key: "primary", x: cat.x, y: cat.y, order: -1 });
      }
      for (var i = 0; i < colony.friends.length; i++) {
        var sf = colony.friends[i];
        if (sf.idleAnim === "sleeping") {
          nodes.push({ key: "f" + sf.id, x: sf.x, y: sf.y, order: sf.id });
        }
      }
      for (var a = 0; a < nodes.length; a++) {
        if (offsets[nodes[a].key] != null) continue;
        var cluster = [nodes[a]];
        for (var b = a + 1; b < nodes.length; b++) {
          var cdx = nodes[b].x - nodes[a].x;
          var cdy = nodes[b].y - nodes[a].y;
          if (Math.sqrt(cdx * cdx + cdy * cdy) < 20) cluster.push(nodes[b]);
        }
        cluster.sort(function (u, v) {
          return u.order - v.order;
        });
        for (var c = 0; c < cluster.length; c++) {
          offsets[cluster[c].key] = c * 2;
        }
      }
      colony._sleepOffsets = offsets;
    };

    colony.draw = function (alpha, scale) {
      if (!cat.renderer || !cat.renderer.drawColonyCat) return;
      colony._computeSleepOffsets();
      var sorted = colony.friends.slice().sort(function (a, b) {
        return a.y - b.y;
      });
      for (var i = 0; i < sorted.length; i++) {
        var f = sorted[i];
        var yOff = (colony._sleepOffsets && colony._sleepOffsets["f" + f.id]) || 0;
        cat.renderer.drawColonyCat(
          f.el,
          { x: f.prevX, y: f.prevY },
          { x: f.x, y: f.y },
          alpha,
          scale,
          f.sprite,
          f.frame,
          yOff
        );
      }
    };

    colony.destroy = function () {
      if (cat.renderer && cat.renderer.removeColonyCats) cat.renderer.removeColonyCats();
      colony.friends = [];
    };

    return colony;
  }

  function resolveManifestFrame(manifest, name, frame) {
    if (!manifest || !manifest.animations) return null;
    var anim = manifest.animations[name];
    if (!anim) return null;
    var cols = manifest.cols || 8;
    var fw = manifest.frameW || 32;
    var fh = manifest.frameH || 32;
    var fi = frame % (anim.frames || 1);
    var col = (anim.col != null ? anim.col : 0) + fi;
    var row = anim.row != null ? anim.row : 0;
    return { x: col * fw, y: row * fh, w: fw, h: fh };
  }

  // =================================================================== PixelCat
  function PixelCat(options) {
    this.opts = assign({}, DEFAULTS, options || {});
    if (this.opts.skin) this.opts.skin = resolveSkin(this.opts.skin);
    this.el = null;
    this.running = false;
    this.world = null;
    this.renderer = null;

    this.x = 60;
    this.y = 60;
    this.prevX = 60;
    this.prevY = 60;
    this.vx = 0;
    this.vy = 0;

    this.state = "fall";
    this.facing = 1;
    this.frame = 0;
    this.idleTime = 0;
    this.idleAnimation = null;
    this.idleAnimationFrame = 0;
    this.squashFrames = 0;

    this.support = null;
    this.coyoteLeft = 0;
    this.walkTarget = null;
    this.goal = null;
    this.giveUpUntil = 0;
    this.caretUntil = 0;

    this.mousePhase = "none";
    this.caretMode = "none";
    this.proudUntil = 0;
    this._walkSpeedOverride = null;
    this.tumbleFrame = 0;
    this._bounceLeft = 0;
    this._toyPlugin = null;

    this.mousePage = { x: 0, y: 0 };
    this._mouseHistory = [];
    this._mouseVel = { vx: 0, vy: 0 };
    this._typing = { lastKey: 0, keys: [], field: null };
    this._caretField = null;
    this._lastGoalMouse = { x: -9999, y: -9999 };

    this._rng = null;
    this._debugLog = [];
    this._plugins = [];
    this._listeners = [];
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;
    this._spriteTimer = 0;
    this._consecutiveErrors = 0;
    this._errorSkip = 0;
    this._loopFn = null;
    this._platformOffsetX = 0;

    this.behavior = "none";
    this.senses = null;
    this._popups = null;
    this._cursorDwell = { x: 0, y: 0, since: 0, target: null };
    this._scroll = { lastY: 0, lastT: now(), velocity: 0, pending: false };
    this._seenElements = typeof WeakSet === "function" ? new WeakSet() : { has: function () { return false; }, add: function () {} };
    this._lastHref = typeof location !== "undefined" ? location.href : "";
    this._perceptLog = [];
    this._startledUntil = 0;
    this._startledGoal = null;
    this._investigateTarget = null;
    this._investigateUntil = 0;
    this._investigateScratch = 0;
    this._popupScanTick = 0;
    this._liveRemeasureAt = 0;
    this._errorWindowStart = 0;
    this._pounceCooldownUntil = 0;
    this._lastMouseActive = 0;
    this._relocations = 0;
    this._paused = false;

    this.store = null;
    this.tabSync = null;
    this._affection = 0;
    this._mood = "happy";
    this._lastStoreSave = 0;
    this._counters = createCounters(this);
    this._colony = null;
    this._carePlugin = null;
    this._butterflyPlugin = null;
    this._prevState = "fall";
  }

  DEFAULTS.skin = resolveSkin("maia");

  PixelCat.SKINS = SKINS;
  PixelCat.SKINS_EMBEDDED = SKINS_EMBEDDED;
  PixelCat.SPRITES = SPRITES;
  PixelCat.resolveSkin = resolveSkin;
  PixelCat.createCareLoopPlugin = createCareLoopPlugin;
  PixelCat.createButterflyPlugin = createButterflyPlugin;

  PixelCat.prototype._random = function () {
    return this._rng();
  };

  PixelCat.prototype._emitPercept = function (type, data) {
    var p = { type: type, data: data || {}, t: now() };
    this._perceptLog.push(p);
    if (this._perceptLog.length > 200) this._perceptLog.shift();
    if (this.opts.debug) {
      this._debugLog.push({ t: p.t, percept: type, data: p.data });
    }
    for (var i = 0; i < this._plugins.length; i++) {
      if (this._plugins[i].onPercept) {
        try {
          this._plugins[i].onPercept(this, p);
        } catch (err) { /* contained */ }
      }
    }
  };

  PixelCat.prototype._emitStateChange = function (field, value) {
    for (var i = 0; i < this._plugins.length; i++) {
      if (this._plugins[i].onStateChange) {
        try {
          this._plugins[i].onStateChange(this, field, value);
        } catch (err) { /* contained */ }
      }
    }
  };

  PixelCat.prototype._setCaretMode = function (mode) {
    if (this.caretMode === mode) return;
    this.caretMode = mode;
    this._emitStateChange("caretMode", mode);
  };

  PixelCat.prototype._setMousePhase = function (phase) {
    if (this.mousePhase === phase) return;
    this.mousePhase = phase;
    if (phase === "pounce" && this._counters) this._counters.bump("pounces");
    this._emitStateChange("mousePhase", phase);
  };

  PixelCat.prototype._setBehavior = function (b) {
    if (this.behavior === b) return;
    this.behavior = b;
    this._emitStateChange("behavior", b);
  };

  PixelCat.prototype._recordMouse = function (x, y) {
    var t = now();
    this._mouseHistory.push({ x: x, y: y, t: t });
    var cutoff = t - 80;
    while (this._mouseHistory.length && this._mouseHistory[0].t < cutoff) {
      this._mouseHistory.shift();
    }
    this._mouseVel = pointerVelocity(this._mouseHistory);
  };

  PixelCat.prototype._mouseLead = function () {
    var p = {
      x: this.mousePage.x + this._mouseVel.vx * 0.3,
      y: this.mousePage.y + this._mouseVel.vy * 0.3
    };
    return this._clampPagePoint(p.x, p.y);
  };

  PixelCat.prototype._onTypingKey = function (el, key) {
    var t = now();
    this._typing.field = el;
    this._typing.lastKey = t;
    this._typing.keys.push(t);
    var cutoff = t - 2000;
    this._typing.keys = this._typing.keys.filter(function (kt) {
      return kt >= cutoff;
    });
    this._caretField = el;
    if (key === "Enter") {
      if (this.support) {
        this._jumpTo({ inPlace: true, powerScale: 0.25, preserveSupport: true });
      }
      this._emitPercept("caret", { rate: this._typingRate(), key: "Enter" });
      return;
    }
    var pt = this._caretPagePoint(el);
    if (pt) {
      this.caretUntil = now() + 4000;
      this.goal = { x: pt.x, y: pt.y, kind: "caret", lookAway: pt.lookAway };
      this._emitPercept("caret", { rate: this._typingRate(), field: el });
    }
  };

  PixelCat.prototype._typingRate = function () {
    if (!this._typing.keys.length) return 0;
    var span = (now() - this._typing.keys[0]) / 1000;
    if (span < 0.1) span = 0.1;
    return this._typing.keys.length / span;
  };

  PixelCat.prototype.spawnToy = function (type, pageX, pageY) {
    if (!this.opts.toys || type !== "ball") return null;
    if (!this._toyPlugin) this.use(createBallToyPlugin());
    var id = this._toyPlugin.id++;
    this._toyPlugin.ball = { id: id, x: pageX, y: pageY, vx: 0, vy: 0, r: 10 };
    this._toyPlugin.loseAt = now() + 20000;
    if (this.renderer) this.renderer.setBall(this._toyPlugin.ball);
    return id;
  };

  PixelCat.prototype._releaseThrow = function (samples) {
    var vel = pointerVelocity(samples);
    this.vx = vel.vx;
    this.vy = vel.vy;
    this.state = vel.vy < -40 ? "jump" : "fall";
    this.support = null;
    this.tumbleFrame = 0;
    this.goal = null;
    this.walkTarget = null;
  };

  PixelCat.prototype.use = function (plugin) {
    this._plugins.push(plugin);
    if (plugin && plugin.onInit) {
      try {
        plugin.onInit(this);
      } catch (err) { /* contained */ }
    }
    return this;
  };

  PixelCat.prototype.start = function () {
    if (this.running) return this;
    if (
      this.opts.respectReducedMotion &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return this;
    }

    if (this.opts.crossTab) {
      this.tabSync = createTabSync(this);
      this.tabSync.announce();
      if (!this.tabSync.canStart()) {
        return this;
      }
    }

    var seed = this.opts.seed != null ? this.opts.seed : (now() & 0xffffffff);
    this._rng = mulberry32(seed);
    this._debugLog = [];

    this.renderer = createRenderer(this);
    this.renderer.mount();
    this.el = this.renderer.catEl;

    this.world = createWorld(this);
    if (this.opts.platforms) this.world.start();

    this.senses = createSenses(this);
    this._popups = this.senses._popups;
    this.senses.start();

    if (this.opts.toys) this.use(createBallToyPlugin());

    if (this.opts.careLoop) {
      this._carePlugin = createCareLoopPlugin();
      this.use(this._carePlugin);
    }
    if (this.opts.seasonalEffects) {
      this._butterflyPlugin = createButterflyPlugin();
      this.use(this._butterflyPlugin);
    }

    if (this.opts.persistence) {
      this.store = createStore(this);
    }

    this.running = true;
    this._bind();

    var restored = false;
    if (this.store) restored = this.store.load();
    if (!restored) this._placeInViewport();

    if (this.opts.colonySize > 0) {
      this._colony = createColony(this);
    }

    if (this.tabSync) this.tabSync.start();

    if (this.store) {
      var self = this;
      this._on(window, "pagehide", function () {
        self.store.flush();
      });
    }

    var self = this;
    this._loopFn = function (t) {
      self._frame(t);
    };
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loopFn);
    return this;
  };

  PixelCat.prototype.stop = function () {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._listeners.forEach(function (l) {
      l[0].removeEventListener(l[1], l[2], l[3]);
    });
    this._listeners = [];
    if (this.world) {
      this.world.stop();
      this.world = null;
    }
    if (this.senses) {
      this.senses.stop();
      this.senses = null;
      this._popups = null;
    }
    if (this.tabSync) {
      this.tabSync.stop();
      this.tabSync = null;
    }
    if (this.store) {
      this.store.flush();
    }
    this.running = false;
    return this;
  };

  PixelCat.prototype.destroy = function () {
    this.stop();
    if (this._colony) {
      this._colony.destroy();
      this._colony = null;
    }
    if (this.renderer) {
      this.renderer.destroy();
      this.renderer = null;
    }
    this.el = null;
    return this;
  };

  PixelCat.prototype.setSkin = function (url) {
    this.opts.skin = resolveSkin(url);
    if (this.renderer) this.renderer.setSkin(this.opts.skin);
    return this;
  };

  PixelCat.prototype.stats = function () {
    return {
      affection: this._affection || 0,
      mood: this._mood || "happy",
      x: Math.round(this.x),
      y: Math.round(this.y),
      counters: this._counters ? this._counters.get() : {},
      achievements: this._counters ? this._counters.achievements() : []
    };
  };

  PixelCat.prototype.moveTo = function (pageX, pageY) {
    this.prevX = this.x = pageX;
    this.prevY = this.y = pageY;
    this.state = "fall";
    this.vy = 0;
    return this;
  };

  PixelCat.prototype._pause = function () {
    if (!this.running) return this;
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.running = false;
    this._paused = true;
    return this;
  };

  PixelCat.prototype._resume = function () {
    if (this.running || !this.renderer) return this;
    this.running = true;
    this._paused = false;
    this._lastTime = performance.now();
    var self = this;
    this._loopFn = function (t) {
      self._frame(t);
    };
    this._rafId = requestAnimationFrame(this._loopFn);
    return this;
  };

  PixelCat.prototype._handleError = function () {
    var t = now();
    if (!this._errorWindowStart || t - this._errorWindowStart > 10000) {
      this._errorWindowStart = t;
      this._consecutiveErrors = 0;
    }
    this._consecutiveErrors++;
    if (this._consecutiveErrors >= 5) {
      this.stop();
      return;
    }
    this._errorSkip = Math.pow(2, this._consecutiveErrors);
  };

  PixelCat.prototype._frame = function (t) {
    if (!this.running) return;
    if (document.hidden) {
      this._rafId = requestAnimationFrame(this._loopFn);
      return;
    }

    if (this._errorSkip > 0) {
      this._errorSkip--;
      this._rafId = requestAnimationFrame(this._loopFn);
      return;
    }

    var delta = Math.min((t - this._lastTime) / 1000, 0.1);
    this._lastTime = t;

    try {
      this._accumulator += delta;
      while (this._accumulator >= PHYSICS_DT) {
        for (var pi = 0; pi < this._plugins.length; pi++) {
          if (this._plugins[pi].onTick) this._plugins[pi].onTick(this, PHYSICS_DT);
        }
        this._physicsStep(PHYSICS_DT);
        if (this._colony) this._colony.tick(PHYSICS_DT);
        this._accumulator -= PHYSICS_DT;
      }

      var alpha = this._accumulator / PHYSICS_DT;
      if (this.renderer) {
        this.renderer.draw(
          { x: this.prevX, y: this.prevY },
          { x: this.x, y: this.y },
          alpha,
          this.opts.scale
        );
        if (this._colony) this._colony.draw(alpha, this.opts.scale);
      }

      this._spriteTimer += delta;
      if (this._spriteTimer >= SPRITE_DT) {
        this._spriteTimer -= SPRITE_DT;
        this.frame++;
        this._advanceSprite();
      }

      if (this.world && now() - this._liveRemeasureAt >= 250) {
        this.world.remeasureLive(this._liveEls());
        this._liveRemeasureAt = now();
      }
      this._syncLivePlatform();

      this._consecutiveErrors = 0;
      if (this.store) this.store.maybeSave();
    } catch (err) {
      this._handleError();
    }

    this._rafId = requestAnimationFrame(this._loopFn);
  };

  PixelCat.prototype._syncLivePlatform = function () {
    if (!this.support || !this.support.el) return;
    if (this.state === "fall" || this.state === "jump" || this.state === "drag") return;
    var el = this.support.el;
    if (!el.isConnected) {
      this._emitPercept("platform-lost", { el: el });
      this.support = null;
      this.state = "fall";
      return;
    }
    var kind = this.support.kind || "element";
    var sx = window.scrollX;
    var sy = window.scrollY;
    var prevCx = (this.support.x1 + this.support.x2) / 2;
  if (kind === "text") {
      try {
        var range = document.createRange();
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode: function (n) {
            if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            if (n.parentElement !== el) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
        });
        var best = null;
        var bestDy = Infinity;
        var node;
        while ((node = walker.nextNode())) {
          range.selectNodeContents(node);
          var rects = range.getClientRects();
          for (var i = 0; i < rects.length; i++) {
            var r = rects[i];
            var ry = r.top + sy;
            var dy = Math.abs(ry - this.support.y);
            if (dy < bestDy) {
              bestDy = dy;
              best = {
                x1: r.left + sx,
                x2: r.right + sx,
                y: ry,
                el: el,
                kind: "text"
              };
            }
          }
        }
        if (!best || bestDy > 8) {
          this._emitPercept("platform-lost", { el: el });
          this.support = null;
          this.state = "fall";
          return;
        }
        this.support = best;
        var cx = (this.support.x1 + this.support.x2) / 2;
        this.x += cx - prevCx;
        this.y = this.support.y;
        return;
      } catch (err) {
        return;
      }
    }
    if (kind === "element" || kind === "overlay" || kind === "floor") {
      var er = el.getBoundingClientRect();
      this.support.x1 = er.left + sx;
      this.support.x2 = er.right + sx;
      this.support.y = er.top + sy;
      var cx2 = (this.support.x1 + this.support.x2) / 2;
      this.x += cx2 - prevCx;
      this.y = this.support.y;
    }
  };

  PixelCat.prototype._liveEls = function () {
    var els = [];
    if (this.support && this.support.el) els.push(this.support.el);
    if (this.goal && this.goal.el) els.push(this.goal.el);
    return els;
  };

  PixelCat.prototype._physicsStep = function (dt) {
    this.prevX = this.x;
    this.prevY = this.y;

    var enteredJump = this.state === "jump" && this._prevState !== "jump";

    if (this.opts.debug) {
      this._debugLog.push({
        t: now(),
        x: Math.round(this.x),
        y: Math.round(this.y),
        state: this.state,
        behavior: this.behavior
      });
    }

    this._popupScanTick++;
    if (this.senses && this._popupScanTick % 120 === 0) this.senses._scanPopups();

    if (this.state === "drag") return;

    if (this._tickBehaviorPriority(dt)) return;

    if (this.tabSync) this.tabSync.tick();

    if (this.squashFrames > 0) {
      this.squashFrames--;
      this._setSprite("S", 0);
      return;
    }

    switch (this.state) {
      case "fall":
        this._tickFall(dt);
        break;
      case "jump":
        this._tickJump(dt);
        break;
      case "walk":
        this._tickWalk(dt);
        break;
      default:
        this._tickIdle(dt);
    }

    if (this.goal && this.goal.kind === "caret") this._tickCaretEnergy(dt);
    if (this.goal && this.goal.kind === "mouse") this._tickMouseBehavior(dt);
    if (this.behavior === "investigate" && this.goal && this.goal.kind === "investigate") {
      this._pursue();
    }
    if (this.behavior === "hunt" && this.goal && this.goal.kind === "butterfly") {
      this._pursue();
    }

    if (enteredJump && this._counters) {
      this._counters.bump("jumps");
    }
    if (this.state !== "drag") {
      this._clampToViewport();
    }
    this._prevState = this.state;
  };

  PixelCat.prototype._advanceSprite = function () {
    if (this.state === "drag") return;
    if (this.squashFrames > 0) return;
    if (this.state === "fall" || this.state === "jump") {
      if (Math.abs(this.vx) + Math.abs(this.vy) > 180) {
        this.tumbleFrame++;
        this._setSprite(TUMBLE_SPRITES[this.tumbleFrame % TUMBLE_SPRITES.length], 0);
        return;
      }
    }
    if (this.state === "idle" && this.idleAnimation) {
      this._tickIdleAnimation();
    }
  };

  PixelCat.prototype._setSprite = function (name, frame) {
    if (this.renderer) this.renderer.setSprite(name, frame || this.frame);
  };

  PixelCat.prototype._placeInViewport = function () {
    this.x = window.scrollX + Math.min(120, window.innerWidth / 3);
    this.y = window.scrollY + 40;
    this.prevX = this.x;
    this.prevY = this.y;
    this.state = "fall";
    this.vy = 0;
  };

  PixelCat.prototype._floorY = function () {
    return window.scrollY + window.innerHeight - 10;
  };

  PixelCat.prototype._viewportXBounds = function () {
    var s = this.opts.scale || 1;
    var pad = 16 * s;
    return {
      min: window.scrollX + pad,
      max: window.scrollX + window.innerWidth - pad
    };
  };

  PixelCat.prototype._clampToViewport = function () {
    var xb = this._viewportXBounds();
    var floorY = this._floorY();
    var prevX = this.x;
    this.x = clamp(this.x, xb.min, xb.max);
    this.y = clamp(this.y, window.scrollY + 8, floorY);
    if (this.walkTarget != null) {
      this.walkTarget = clamp(this.walkTarget, xb.min, xb.max);
    }
    if (this.goal) {
      this.goal.x = clamp(this.goal.x, xb.min, xb.max);
      this.goal.y = clamp(this.goal.y, window.scrollY + 8, floorY);
    }
    var atEdge =
      this.x <= xb.min + 1 ||
      this.x >= xb.max - 1;
    if (
      atEdge &&
      this.state === "walk" &&
      !this.goal &&
      this.walkTarget == null &&
      !this.idleAnimation
    ) {
      this.state = "idle";
      this._setSprite(this.x <= xb.min + 1 ? "scratchWallW" : "scratchWallE", 0);
      this.idleAnimation = null;
    }
    if (Math.abs(this.x - prevX) > 40 && this.goal && this.goal.kind === "wander") {
      this._relocations = (this._relocations || 0) + 1;
    }
  };

  PixelCat.prototype._clampPagePoint = function (x, y) {
    var xb = this._viewportXBounds();
    return {
      x: clamp(x, xb.min, xb.max),
      y: clamp(y, window.scrollY + 8, this._floorY())
    };
  };

  PixelCat.prototype._jumpTo = function (opts) {
    opts = opts || {};
    var landX = opts.landX != null ? opts.landX : this.x;
    var power = opts.powerScale != null ? opts.powerScale : 1;
    var savedSupport = this.support;

    if (opts.inPlace && savedSupport) {
      landX = this.x;
      var vy0 = -this.opts.jumpPower * power;
      this.vx = 0;
      this.vy = vy0;
      this.state = "jump";
      this.walkTarget = null;
      this.coyoteLeft = 0;
      return true;
    }

    var dest = this._platformBelow(landX, (opts.landY != null ? opts.landY : this.y) + 4);
    if (!dest && opts.allowFloor) {
      dest = {
        x1: window.scrollX,
        x2: window.scrollX + window.innerWidth,
        y: this._floorY(),
        kind: "floor",
        isFloor: true
      };
    }
    if (!dest || (dest.isFloor && !opts.allowFloor)) return false;
    if (dest.kind === "floor" && !opts.allowFloor) return false;

    var rise = this.y - dest.y;
    var jump = null;
    if (rise >= 8) {
      jump = this._computeJump(clamp(landX, dest.x1 + 6, dest.x2 - 6), dest.y);
    } else if (opts.allowFloor || rise >= 0) {
      jump = this._computePounceJump(landX, dest.y);
    }
    if (!jump && power < 1) {
      jump = { vx: 0, vy: -this.opts.jumpPower * power };
    }
    if (!jump) return false;

    this.vx = jump.vx;
    this.vy = jump.vy;
    this.state = "jump";
    if (!opts.preserveSupport) this.support = null;
    this.walkTarget = null;
    this.coyoteLeft = 0;
    return true;
  };

  PixelCat.prototype._platformBelow = function (x, y) {
    return this.world ? this.world.platformBelow(x, y) : null;
  };

  PixelCat.prototype._canLandOn = function (p, prevY, vy) {
    if (p.kind !== "text") return true;
    if (vy <= 0) return false;
    return prevY <= p.y + 1;
  };

  PixelCat.prototype._on = function (target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this._listeners.push([target, type, fn, opts]);
  };

  PixelCat.prototype._bind = function () {
    var self = this;

    this._on(document, "visibilitychange", function () {
      if (!document.hidden && self.running && !self._rafId) {
        self._lastTime = performance.now();
        self._rafId = requestAnimationFrame(self._loopFn);
      }
    });

    if (this.opts.followMouse) {
      this._on(
        window,
        "mousemove",
        function (e) {
          self._lastMouseActive = now();
          self.mousePage.x = e.pageX;
          self.mousePage.y = e.pageY;
          self._recordMouse(e.pageX, e.pageY);
          if (self.state === "drag") return;

          var touchDx = e.pageX - self.x;
          var touchDy = e.pageY - (self.y - 16);
          if (Math.sqrt(touchDx * touchDx + touchDy * touchDy) < 32) {
            self.idleAnimation = "scratchSelf";
            self.idleAnimationFrame = 0;
            if (self._random() < 0.1) self._spawnHeart();
          }

          if (now() < self.caretUntil || now() < self.giveUpUntil) return;
          if (self.goal && self.goal.kind === "toy") return;

          var moved =
            Math.abs(e.pageX - self._lastGoalMouse.x) > 24 ||
            Math.abs(e.pageY - self._lastGoalMouse.y) > 24;
          var dx = e.pageX - self.x;
          var dy = e.pageY - (self.y - 16);
          var far = Math.sqrt(dx * dx + dy * dy) > 140;
          var active = now() - self._lastMouseActive < 2000;
          if (moved && far && active) {
            var gp = self._clampPagePoint(e.pageX, e.pageY);
            self._lastGoalMouse = { x: gp.x, y: gp.y };
            self.goal = { x: gp.x, y: gp.y, kind: "mouse" };
            if (self.opts.pounceEnabled && self.mousePhase === "none") {
              self._setMousePhase("stalk");
            }
            self._emitPercept("mouse", { x: e.pageX, y: e.pageY, vel: self._mouseVel });
          }
        },
        { passive: true }
      );
    }

    if (this.opts.watchTyping) {
      this._on(
        window,
        "keydown",
        function (e) {
          var t = e.target;
          if (!t) return;
          var editable =
            t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
          if (!editable) return;
          self._onTypingKey(t, e.key);
        },
        { capture: true, passive: true }
      );
    }

    if (this.opts.draggable || this.opts.petOnClick) {
      this._on(
        window,
        "pointerdown",
        function (e) {
          if (e.button !== 0) return;
          if (!self.renderer || !self.renderer.pickCatAt) return;
          var pick = self.renderer.pickCatAt(e.pageX, e.pageY);
          if (!pick) return;
          e.preventDefault();
          e.stopPropagation();
          if (pick.kind === "primary") {
            self._dragStart(e);
          } else {
            self._friendDragStart(pick.body, e);
          }
        },
        { capture: true }
      );
    }

    if (this.opts.scrollCatchup) {
      var scrollTimer = null;
      this._on(
        window,
        "scroll",
        function () {
          if (self.senses) self.senses.onScroll();
          if (scrollTimer) clearTimeout(scrollTimer);
          scrollTimer = setTimeout(function () {
            self._afterScroll();
          }, 260);
        },
        { passive: true }
      );
    }

    this._on(
      window,
      "mousemove",
      function (e) {
        self.mousePage.x = e.pageX;
        self.mousePage.y = e.pageY;
        if (self.senses) self.senses.trackDwell(e.pageX, e.pageY, e.clientX, e.clientY);
      },
      { passive: true }
    );

    this._on(
      window,
      "resize",
      function () {
        if (self.world) self.world.incrementalScan(true);
      },
      { passive: true }
    );
  };

  PixelCat.prototype._dragStart = function (e) {
    var self = this;
    var startX = e.pageX;
    var startY = e.pageY;
    var startT = now();
    var lastX = e.pageX;
    var lastY = e.pageY;
    var moved = false;
    var prevState = this.state;
    var dragSamples = [{ x: e.pageX, y: e.pageY, t: startT }];

    function onMove(ev) {
      var dx = ev.pageX - startX;
      var dy = ev.pageY - startY;
      dragSamples.push({ x: ev.pageX, y: ev.pageY, t: now() });
      var cutoff = now() - 80;
      while (dragSamples.length && dragSamples[0].t < cutoff) dragSamples.shift();

      if (!moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        moved = true;
        if (self.opts.draggable) {
          self.state = "drag";
          if (self.renderer && self.renderer.catEl) {
            self.renderer.catEl.style.cursor = "grabbing";
          }
        }
      }
      if (self.state === "drag") {
        var adx = Math.abs(ev.pageX - lastX);
        var ady = Math.abs(ev.pageY - lastY);
        if (adx > ady && adx > 8) {
          self._setSprite(ev.pageX > lastX ? "scratchWallW" : "scratchWallE", self.frame);
        } else if (ady > adx && ady > 8) {
          self._setSprite(ev.pageY > lastY ? "scratchWallN" : "scratchWallS", self.frame);
        } else {
          self._setSprite("alert", 0);
        }
        lastX = ev.pageX;
        lastY = ev.pageY;
        self.prevX = self.x = ev.pageX;
        self.prevY = self.y = ev.pageY + 10;
      }
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (self.renderer && self.renderer.catEl) {
        self.renderer.catEl.style.cursor = self.opts.draggable ? "grab" : "default";
      }
      if (!moved && now() - startT < 400) {
        self.state = prevState === "drag" ? "idle" : prevState;
        if (self.opts.petOnClick) self.pet();
        return;
      }
      if (self.state === "drag") {
        self._releaseThrow(dragSamples);
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  PixelCat.prototype._friendDragStart = function (friend, e) {
    var self = this;
    var startX = e.pageX;
    var startY = e.pageY;
    var startT = now();
    var moved = false;
    var prevState = friend.state;

    function onMove(ev) {
      var dx = ev.pageX - startX;
      var dy = ev.pageY - startY;
      if (!moved && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        moved = true;
        if (self.opts.draggable) {
          friend.state = "drag";
          friend.support = null;
          friend.idleAnim = null;
        }
      }
      if (friend.state === "drag") {
        friend.prevX = friend.x = ev.pageX;
        friend.prevY = friend.y = ev.pageY + 10;
        friend.sprite = "alert";
      }
    }

    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!moved && now() - startT < 400) {
        friend.state = prevState === "drag" ? "idle" : prevState;
        if (self.opts.petOnClick) self.pet();
        return;
      }
      if (friend.state === "drag") {
        friend.state = "fall";
        friend.vy = 0;
        friend.vx = 0;
        friend.support = null;
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  PixelCat.prototype.pet = function () {
    var self = this;
    this._affection = (this._affection || 0) + 1;
    this._mood = "happy";
    if (this._counters) this._counters.bump("pets");
    if (this.store) this.store.save();
    this.idleAnimation = "scratchSelf";
    this.idleAnimationFrame = 0;
    this.state = "idle";
    for (var i = 0; i < 3; i++) {
      (function (idx) {
        setTimeout(function () {
          self._spawnHeart();
        }, idx * 160);
      })(i);
    }
    return this;
  };

  PixelCat.prototype._spawnHeart = function () {
    if (!this.renderer) return;
    this.renderer.spawnHeart(this.x, this.y, this._random() * 24 - 12);
  };

  PixelCat.prototype._caretPagePoint = function (el) {
    try {
      if (isSensitiveField(el)) {
        var sr = el.getBoundingClientRect();
        return {
          x: sr.left + 8 + window.scrollX,
          y: sr.top + window.scrollY,
          lookAway: true
        };
      }
      if (el.isContentEditable) {
        var sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          var r = sel.getRangeAt(0).cloneRange();
          var rects = r.getClientRects();
          if (rects.length > 0) {
            var rect = rects[rects.length - 1];
            return { x: rect.right + window.scrollX, y: rect.top + window.scrollY, lookAway: false };
          }
        }
        var er = el.getBoundingClientRect();
        return { x: er.left + 20 + window.scrollX, y: er.top + window.scrollY, lookAway: false };
      }
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        if (this.renderer) {
          return this.renderer.measureCaretInInput(el);
        }
      }
      var rect = el.getBoundingClientRect();
      var len = (el.value || "").length;
      var x = rect.left + 12 + Math.min(len * 7, Math.max(0, rect.width - 24));
      return { x: x + window.scrollX, y: rect.top + window.scrollY, lookAway: false };
    } catch (err) {
      return null;
    }
  };

  PixelCat.prototype._tickCaretEnergy = function (dt) {
    if (!this.goal || this.goal.kind !== "caret") {
      if (this.caretMode !== "none") this._setCaretMode("none");
      return;
    }
    if (this.goal.lookAway) {
      this._setCaretMode("lookaway");
      this.facing = -1;
      this._setSprite("idle", 0);
      return;
    }
    var rate = this._typingRate();
    var idleMs = now() - this._typing.lastKey;
    if (idleMs > 10000) {
      this._setCaretMode("curled");
      this._setSprite("sleeping", Math.floor(this.frame / 4) % 2);
    } else if (rate > 4) {
      this._setCaretMode("alert");
      this._setSprite("alert", 0);
    } else {
      this._setCaretMode("watch");
    }
  };

  PixelCat.prototype._tickMouseBehavior = function (dt) {
    if (!this.opts.pounceEnabled || !this.goal || this.goal.kind !== "mouse") return;

    var gx = this.goal.x;
    var gy = this.goal.y;
    if (this._mouseHistory.length > 0) {
      var lead = this._mouseLead();
      gx = lead.x;
      gy = lead.y;
      this.goal.x = gx;
      this.goal.y = gy;
    }

    var dx = gx - this.x;
    var dy = gy - (this.y - 16);
    var dist = Math.sqrt(dx * dx + dy * dy);
    var speed = Math.sqrt(this._mouseVel.vx * this._mouseVel.vx + this._mouseVel.vy * this._mouseVel.vy);

    if (this.mousePhase === "proud") {
      if (now() > this.proudUntil) {
        this._setMousePhase("none");
        this.goal = null;
      }
      return;
    }

    if (this.mousePhase === "pounce" && this.state !== "jump" && this.state !== "fall") {
      this._setMousePhase("proud");
      this.proudUntil = now() + 1000;
      this._setSprite("alert", 0);
      return;
    }

    if (dist <= this.opts.pounceRange && speed < this.opts.cursorSlowThreshold) {
      if (this.mousePhase !== "pounce" && this.support && (this.state === "idle" || this.state === "walk")) {
        if (now() < this._pounceCooldownUntil) return;
        var plat = this._platformBelow(gx, gy + 24);
        if (plat && (plat.kind !== "floor" || plat.isFloor)) {
          if (
            this._jumpTo({
              landX: gx,
              landY: plat.y,
              allowFloor: true
            })
          ) {
            this._setMousePhase("pounce");
            this._pounceCooldownUntil = now() + 10000;
            return;
          }
        }
      }
    } else if (speed > this.opts.cursorSlowThreshold || dist < 200) {
      this._setMousePhase("chase");
      this._walkSpeedOverride = null;
    } else if (dist > 140) {
      this._setMousePhase("stalk");
      this._walkSpeedOverride = this.opts.stalkSpeed;
      this._setSprite("tired", 0);
    }
  };

  PixelCat.prototype._afterScroll = function () {
    if (!this.running) return;
    if (this.world) this.world.incrementalScan(false);
    if (this.state === "drag") return;

    var vel = Math.abs(this._scroll.velocity);
    var top = window.scrollY;
    var bottom = window.scrollY + window.innerHeight;
    var inView = this.y >= top - 4 && this.y <= bottom + 4;

    if (this.opts.scrollFeel && this._scroll.pending) {
      this._scroll.pending = false;
      if (vel > 1500) {
        this.vx += this._scroll.velocity > 0 ? 50 : -50;
        this.vy = Math.min(this.vy, -60);
        if (this.state === "idle" || this.state === "walk") {
          this.state = "fall";
          this.support = null;
        }
        this.tumbleFrame++;
        this._setSprite(TUMBLE_SPRITES[this.tumbleFrame % TUMBLE_SPRITES.length], 0);
        if (this.opts.debug) {
          this._debugLog.push({ t: now(), tumble: true, velocity: vel });
        }
        return;
      }
      if (inView && vel > 0 && vel <= 1500) {
        var comfortY = top + window.innerHeight / 3;
        var comfortX = clamp(
          this.x,
          window.scrollX + window.innerWidth / 3,
          window.scrollX + (window.innerWidth * 2) / 3
        );
        this.goal = { x: comfortX, y: comfortY, kind: "scroll" };
        if (this.support) this._pursue();
        return;
      }
    }

    if (inView) {
      if (this.support && this.support.isFloor) {
        this.state = "fall";
        this.vy = 0;
        this.support = null;
      }
      return;
    }

    this.goal = null;
    this.walkTarget = null;
    this.support = null;
    this._scrollEntrance(top, bottom);
  };

  PixelCat.prototype._scrollEntrance = function (top, bottom) {
    var sx = window.scrollX;
    var vw = window.innerWidth;
    var xb = this._viewportXBounds();
    if (this.y < top) {
      this.x = clamp(this.x, xb.min, xb.max);
      this.y = top + 8;
      this.state = "fall";
      this.vy = 0;
    } else {
      var fromLeft = this.x < sx + vw / 2;
      this.x = fromLeft ? xb.min + 8 : xb.max - 8;
      this.y = bottom - 40;
      this.walkTarget = clamp(this.x + (fromLeft ? 80 : -80), xb.min, xb.max);
      this.state = "walk";
      this.vx = fromLeft ? this.opts.speed : -this.opts.speed;
    }
    this._setSprite("alert", 0);
  };

  PixelCat.prototype._softReset = function () {
    if (this.world) this.world.incrementalScan(true);
    this.goal = null;
    this.walkTarget = null;
    this._setBehavior("none");
    this._investigateTarget = null;
    this._startledGoal = null;
    if (this.senses) {
      this.senses._popups.forEach(function (_meta, el) {
        if (this.world) this.world.removeOverlay(el);
      }, this);
      this.senses._popups.clear();
    }
    var top = window.scrollY;
    var bottom = window.scrollY + window.innerHeight;
    var inView =
      this.x >= window.scrollX &&
      this.x <= window.scrollX + window.innerWidth &&
      this.y >= top &&
      this.y <= bottom;
    var platValid =
      this.support &&
      (this.support.isFloor || (this.support.el && this.support.el.isConnected));
    if (!inView || !platValid) this._scrollEntrance(top, bottom);
  };

  PixelCat.prototype._triggerStartled = function (el) {
    if (this.behavior === "startled" && now() < this._startledUntil) return;
    this._setBehavior("startled");
    this._startledUntil = now() + this.opts.startleMs;
    this._jumpTo({ inPlace: true, powerScale: 0.25, preserveSupport: true });
    this.goal = null;
    this.walkTarget = null;
    this._setSprite("alert", 0);
    if (el) {
      var er = el.getBoundingClientRect();
      this._startledGoal = {
        x: (er.left + er.right) / 2 + window.scrollX,
        y: er.top + window.scrollY - 4
      };
    }
  };

  PixelCat.prototype._triggerAutoDodge = function () {
    var cx = this._cursorDwell.x;
    var away = this.x < cx ? -1 : 1;
    var target = this.x + away * this.opts.autoDodgeDistance;
    var minX = window.scrollX + 24;
    var maxX = window.scrollX + window.innerWidth - 24;
    if (target < minX || target > maxX) target = this.x - away * this.opts.autoDodgeDistance;
    target = clamp(target, minX, maxX);
    this._setBehavior("autoDodge");
    this.walkTarget = target;
    this.state = "walk";
    this.goal = null;
    this._walkSpeedOverride = this.opts.speed * 1.8;
    this._setSprite("alert", 0);
    this._cursorDwell.since = 0;
    this._cursorDwell.target = null;
  };

  PixelCat.prototype._startInvestigate = function () {
    if (!this._investigateTarget) return;
    this._setBehavior("investigate");
    this.goal = {
      x: this._investigateTarget.x,
      y: this._investigateTarget.y,
      kind: "investigate",
      el: this._investigateTarget.el
    };
    this._investigateUntil = now() + 8000;
  };

  PixelCat.prototype._tickBehaviorPriority = function (dt) {
    if (this.behavior === "startled") {
      if (this._startledGoal && this.support && (this.state === "idle" || this.state === "walk")) {
        var sdx = this._startledGoal.x - this.x;
        var sdy = this._startledGoal.y - this.y;
        if (Math.abs(sdx) > 20 || Math.abs(sdy) > 14) {
          this.goal = { x: this._startledGoal.x, y: this._startledGoal.y, kind: "startled" };
        } else {
          this._startledGoal = null;
          this.goal = null;
          this._setBehavior("none");
        }
      } else if (now() >= this._startledUntil && this.state !== "jump" && this.state !== "fall") {
        this._setBehavior("none");
      }
    }

    if (
      this.behavior !== "autoDodge" &&
      this.opts.autoDodge &&
      this._cursorDwell.since &&
      now() - this._cursorDwell.since >= this.opts.autoDodgeDwellMs &&
      this.behavior !== "startled" &&
      this.state !== "drag"
    ) {
      this._triggerAutoDodge();
    }

    if (
      this.behavior !== "investigate" &&
      this.opts.pageSemantics &&
      this._investigateTarget &&
      this.behavior !== "startled" &&
      this.behavior !== "autoDodge"
    ) {
      this._startInvestigate();
    }

    if (this.behavior === "investigate" && this._investigateScratch > 0) {
      this.idleAnimation = "scratchSelf";
      this._setSprite("scratchSelf", this._investigateScratch % 3);
      this._investigateScratch++;
      if (this._investigateScratch >= 6) {
        this._investigateScratch = 0;
        this._resetIdleAnimation();
        this._investigateTarget = null;
        this.goal = null;
        this._setBehavior("none");
      }
      return true;
    }

    if (this.behavior === "investigate" && this.goal && this.goal.kind === "investigate" && this.support) {
      var dest = this._platformBelow(this.goal.x, this.goal.y);
      var idx = this.goal.x - this.x;
      var idy = dest.y - this.y;
      if (Math.abs(idx) < 28 && Math.abs(idy) < 16) {
        this._investigateScratch = 1;
        return true;
      }
    }

    if (this.behavior === "cookieTheater" && this.goal && this.goal.kind === "cookie") {
      if (this.support && Math.abs(this.x - this.goal.x) < 30) {
        this.idleAnimation = "scratchSelf";
        this.idleAnimationFrame = 0;
      }
    }

    return false;
  };

  PixelCat.prototype._tickInvestigate = function (dt) {
    return false;
  };

  PixelCat.prototype._tickFall = function (dt) {
    var prevY = this.y;
    this.vy = Math.min(this.vy + this.opts.gravity * dt, this.opts.maxFall);
    this.y += this.vy * dt;
    this.x += this.vx * dt;

    if (this.coyoteLeft > 0) this.coyoteLeft--;

    var landed = null;
    var plats = this.world ? this.world.platforms : [];
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (!this._canLandOn(p, prevY, this.vy)) continue;
      if (p.y >= prevY - 1 && p.y <= this.y && this.x >= p.x1 - 4 && this.x <= p.x2 + 4) {
        if (!landed || p.y < landed.y) landed = p;
      }
    }
    var floorY = this._floorY();
    if (!landed && this.y >= floorY) {
      landed = {
        x1: window.scrollX,
        x2: window.scrollX + window.innerWidth,
        y: floorY,
        kind: "floor",
        isFloor: true
      };
    }
    if (landed) {
      var impactVy = Math.abs(this.vy);
      this.y = landed.y;
      this.support = landed;
      if (this._counters) this._counters.onLand(landed);
      this.coyoteLeft = 0;
      if (landed.el) this._syncLivePlatform();

      if (this._bounceLeft > 0 && impactVy > 120) {
        this.vy = -this.vy * 0.4;
        this.vx *= 0.6;
        this._bounceLeft = 0;
        this.state = "fall";
        return;
      }

      this.vy = 0;
      this.vx = 0;
      this.state = "idle";
      this.idleTime = 0;

      if (this.mousePhase === "pounce") {
        this._setMousePhase("proud");
        this.proudUntil = now() + 1000;
        this._setSprite("alert", 0);
        return;
      }

      if (impactVy > 120) {
        this.squashFrames = 1;
        if (impactVy > 200) this._bounceLeft = 1;
        if (this.renderer) this.renderer.spawnDust(this.x, this.y);
      } else {
        this._setSprite("idle", 0);
      }
      return;
    }
    var dir = this.vx > 40 ? "SE" : this.vx < -40 ? "SW" : "S";
    this._setSprite(dir, this.frame);
  };

  PixelCat.prototype._tickJump = function (dt) {
    this.vy += this.opts.gravity * dt;
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    if (this.vy >= 0) {
      this.state = "fall";
      return;
    }
    var dir = this.vx > 40 ? "NE" : this.vx < -40 ? "NW" : "N";
    this._setSprite(dir, this.frame);
  };

  PixelCat.prototype._tickWalk = function (dt) {
    if (!this.support) {
      this.state = "fall";
      this.vy = 0;
      return;
    }

    if (this.x < this.support.x1 - 2 || this.x > this.support.x2 + 2) {
      this.support = null;
      this.state = "fall";
      this.vy = 0;
      this.vx = this.facing * 80;
      this.coyoteLeft = COYOTE_TICKS;
      return;
    }
    if (this.support.isFloor) this.y = this._floorY();

    if (this.walkTarget == null) {
      this.state = "idle";
      this.vx *= 0.85;
      return;
    }

    var dx = this.walkTarget - this.x;
    var maxSpeed = this._walkSpeedOverride != null ? this._walkSpeedOverride : this.opts.speed;
    if (this.mousePhase === "chase" || this.mousePhase === "pounce") {
      maxSpeed = this.opts.maxRunSpeed;
    }
    var targetVx = dx > 0 ? maxSpeed : -maxSpeed;
    var accel = maxSpeed * 10;
    if (Math.abs(dx) < 4) {
      this.x = this.walkTarget;
      this.walkTarget = null;
      this.vx = 0;
      this.state = "idle";
      this.idleTime = 0;
      this._setSprite("idle", 0);
      if (this.behavior === "autoDodge") {
        this._setBehavior("none");
        this._walkSpeedOverride = null;
      }
      this._pursue();
      return;
    }
    this.facing = dx > 0 ? 1 : -1;
    if (this.vx < targetVx) this.vx = Math.min(this.vx + accel * dt, targetVx);
    else if (this.vx > targetVx) this.vx = Math.max(this.vx - accel * dt, targetVx);
    this.x += this.vx * dt;
    if (this.mousePhase === "stalk") {
      this._setSprite("tired", 0);
    } else {
      this._setSprite(this.facing > 0 ? "E" : "W", this.frame);
    }
  };

  PixelCat.prototype._tickIdle = function (dt) {
    if (!this.support) {
      this.state = "fall";
      this.vy = 0;
      return;
    }
    if (this.support.isFloor) this.y = this._floorY();

    if (this._toyPlugin && this._toyPlugin.ball && this.opts.toys) {
      var b = this._toyPlugin.ball;
      var tdx = b.x - this.x;
      var tdy = b.y - this.y;
      if (Math.sqrt(tdx * tdx + tdy * tdy) < 300 && now() < this._toyPlugin.loseAt) {
        this.goal = { x: b.x, y: b.y, kind: "toy" };
      }
    }

    if (this.goal && this.goal.kind === "mouse" && this.mousePhase === "proud") {
      /* stay proud */
    } else if (this.goal && this._pursue()) return;

    this.idleTime++;
    this.vx *= Math.pow(0.5, dt * 10);

    if (
      this.opts.wander &&
      this.idleTime > 360 &&
      this.idleAnimation == null &&
      this._random() < 0.004 * (1 - (this.opts.personality.laziness || 0.5)) * dt
    ) {
      var pick = this._randomVisiblePlatform();
      if (!pick && this.opts.pageSemantics) {
        var vTop = window.scrollY + 30;
        var vBottom = window.scrollY + window.innerHeight - 30;
        var plats = this.world ? this.world.platforms : [];
        for (var wi = 0; wi < plats.length; wi++) {
          var wp = plats[wi];
          if (wp.el && wp.el.tagName === "IMG" && wp.y > vTop && wp.y < vBottom) {
            pick = wp;
            break;
          }
        }
      }
      if (pick) {
        var gp = this._clampPagePoint((pick.x1 + pick.x2) / 2, pick.y - 4);
        this.goal = {
          x: gp.x,
          y: gp.y,
          kind: "wander"
        };
        return;
      }
    }

    if (
      this.idleTime > 72 &&
      this.idleAnimation == null &&
      this._random() < 0.015 * dt
    ) {
      var options = ["sleeping", "sleeping", "scratchSelf"];
      var vx1 = window.scrollX;
      var vx2 = window.scrollX + window.innerWidth;
      if (this.x < vx1 + 34) options.push("scratchWallW");
      if (this.x > vx2 - 34) options.push("scratchWallE");
      if (this.y > this._floorY() - 6) options.push("scratchWallS");
      if (this.y < window.scrollY + 40) options.push("scratchWallN");
      this.idleAnimation = options[Math.floor(this._random() * options.length)];
    }

    if (!this.idleAnimation) this._setSprite("idle", 0);
  };

  PixelCat.prototype._tickIdleAnimation = function () {
    switch (this.idleAnimation) {
      case "sleeping":
        if (this.idleAnimationFrame < 8) {
          this._setSprite("tired", 0);
          break;
        }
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
    var top = window.scrollY + 30;
    var bottom = window.scrollY + window.innerHeight - 30;
    var visible = [];
    var plats = this.world ? this.world.platforms : [];
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (p.y > top && p.y < bottom && p.x2 - p.x1 > 60) {
        var cx = (p.x1 + p.x2) / 2;
        var dist = Math.abs(cx - this.x) + Math.abs(p.y - this.y);
        if (dist <= 300) {
          visible.push({ p: p, dist: dist, dy: Math.abs(p.y - this.y) });
        }
      }
    }
    if (visible.length === 0) return null;
    visible.sort(function (a, b) {
      if (a.dy !== b.dy) return a.dy - b.dy;
      return a.dist - b.dist;
    });
    var pickN = Math.min(3, visible.length);
    return visible[Math.floor(this._random() * pickN)].p;
  };

  PixelCat.prototype._computeJump = function (landX, landY) {
    var dx = landX - this.x;
    var rise = this.y - landY;
    if (rise < 8 || rise > this.opts.maxJumpHeight) return null;
    var g = this.opts.gravity;
    var vy0 = -this.opts.jumpPower;
    var tUp = -vy0 / g;
    var tDown = Math.sqrt((2 * rise) / g);
    var flight = tUp + tDown;
    if (flight < 0.15) flight = 0.35;
    return {
      vx: clamp(dx / flight, -this.opts.maxRunSpeed, this.opts.maxRunSpeed),
      vy: vy0
    };
  };

  PixelCat.prototype._computePounceJump = function (tx, ty) {
    var dx = tx - this.x;
    var rise = Math.max(0, this.y - ty);
    if (rise > this.opts.maxJumpHeight) return null;
    var g = this.opts.gravity;
    var vy0 = -this.opts.jumpPower;
    var tUp = -vy0 / g;
    var tDown = rise > 4 ? Math.sqrt((2 * rise) / g) : 0;
    var flight = tUp + tDown;
    if (flight < 0.15) flight = 0.3;
    return {
      vx: clamp(dx / flight, -this.opts.maxRunSpeed, this.opts.maxRunSpeed),
      vy: vy0
    };
  };

  PixelCat.prototype._pursue = function () {
    var goal = this.goal;
    if (!goal || !this.support) return false;

    if (goal.kind === "caret" && now() > this.caretUntil) {
      this.goal = null;
      this._setCaretMode("none");
      return false;
    }

    if (goal.kind === "mouse" && this.mousePhase === "proud") return false;

    if (goal.kind === "toy") {
      var dest = this._platformBelow(goal.x, goal.y);
      var destX = clamp(goal.x, dest.x1 + 6, dest.x2 - 6);
      var tdx = destX - this.x;
      var tdy = dest.y - this.y;
      if (Math.abs(tdx) < 28 && Math.abs(tdy) < 16) return false;
      if (Math.abs(tdy) < 14) {
        this.walkTarget = destX;
        this._walkSpeedOverride = null;
        this.state = "walk";
        return true;
      }
    }

    var dest = this._platformBelow(goal.x, goal.y - 4);
    if (
      goal.kind === "mouse" &&
      this.support &&
      dest &&
      dest.isFloor &&
      Math.abs(dest.y - this.support.y) > 20
    ) {
      var alongX = clamp(goal.x, this.support.x1 + 4, this.support.x2 - 4);
      this.walkTarget = alongX;
      this.state = "walk";
      this._setSprite("alert", 0);
      return true;
    }
    var destY = dest.y;
    var destX = clamp(goal.x, dest.x1 + 6, dest.x2 - 6);
    var dx = destX - this.x;
    var dy = destY - this.y;

    if (Math.abs(dx) < 24 && Math.abs(dy) < 14) {
      this.goal = null;
      this.idleTime = 0;
      this.facing = goal.x >= this.x ? 1 : -1;
      this._setSprite("idle", 0);
      return false;
    }

    this._resetIdleAnimation();

    if (Math.abs(dy) < 14) {
      this.walkTarget = destX;
      this.state = "walk";
      return true;
    }

    if (dy > 0) {
      if (destX >= this.support.x1 - 4 && destX <= this.support.x2 + 4) {
        var leftGap = Math.abs(this.x - this.support.x1);
        var rightGap = Math.abs(this.support.x2 - this.x);
        this.walkTarget = leftGap < rightGap ? this.support.x1 - 8 : this.support.x2 + 8;
      } else {
        this.walkTarget = destX;
      }
      this.state = "walk";
      return true;
    }

    var hop = this._findHop(destX, destY);
    if (hop) {
      var launchX1 = hop.x1 - 50;
      var launchX2 = hop.x2 + 50;
      if (this.x >= launchX1 && this.x <= launchX2) {
        var landX = clamp(destX, hop.x1 + 8, hop.x2 - 8);
        if (this._jumpTo({ landX: landX, landY: hop.y })) {
          return true;
        }
      }
      this.walkTarget = clamp(
        this.x < hop.x1 ? hop.x1 - 20 : hop.x2 + 20,
        this.support.x1 + 4,
        this.support.x2 - 4
      );
      this.state = "walk";
      return true;
    }

    this._setSprite("alert", 0);
    this.goal = null;
    this.giveUpUntil = now() + 4000;
    return true;
  };

  PixelCat.prototype._findHop = function (gx, gy) {
    if (!this.world) return null;
    var best = null;
    var bestScore = Infinity;
    var curDist = Math.abs(gx - this.x) + Math.abs(gy - this.y);
    var plats = this.world.platforms;
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      var rise = this.y - p.y;
      if (rise < 12 || rise > this.opts.maxJumpHeight) continue;
      var nearX = clamp(this.x, p.x1, p.x2);
      if (Math.abs(nearX - this.x) > 130) continue;
      var pDist = Math.abs(gx - nearX) + Math.abs(gy - p.y);
      if (pDist > curDist - 6) continue;
      var score = pDist + rise * 0.3;
      if (score < bestScore) {
        bestScore = score;
        best = p;
      }
    }
    return best;
  };

  return PixelCat;
});
