// Page context capture for Talking PixelCat (content script).
(function (global) {
  "use strict";

  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, NAV: 1, FOOTER: 1
  };

  function isVisibleElement(el, styleCache) {
    if (!el || el.nodeType !== 1) return false;
    if (el.getAttribute && el.getAttribute("data-pixelcat")) return false;
    if (el.getAttribute && el.getAttribute("aria-hidden") === "true") return false;
    if (!el.offsetParent && el.tagName !== "BODY" && el.tagName !== "HTML") {
      var pos = (styleCache[el] || (styleCache[el] = window.getComputedStyle(el))).position;
      if (pos !== "fixed" && pos !== "sticky") return false;
    }
    var st = styleCache[el] || (styleCache[el] = window.getComputedStyle(el));
    if (st.visibility === "hidden" || st.display === "none" || st.opacity === "0") return false;
    return true;
  }

  function intersectsViewport(rect, top, bottom) {
    return rect.bottom >= top && rect.top <= bottom && rect.width > 0 && rect.height > 0;
  }

  function collapseWs(s) {
    return s.replace(/\s+/g, " ").trim();
  }

  function headingPrefix(el) {
    if (!el || !el.tagName) return "";
    var tag = el.tagName;
    if (tag === "H1" || tag === "H2" || tag === "H3") return "## ";
    return "";
  }

  function captureVisibleText() {
    var vh = window.innerHeight;
    var pad = vh;
    var top = -pad;
    var bottom = vh + pad;
    var styleCache = {};
    var parts = [];
    var range = document.createRange();

    try {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var p = n.parentElement;
          if (!p) return NodeFilter.FILTER_REJECT;
          if (SKIP_TAGS[p.tagName]) return NodeFilter.FILTER_REJECT;
          if (p.closest && p.closest("nav,footer,[aria-hidden='true']")) return NodeFilter.FILTER_REJECT;
          if (!isVisibleElement(p, styleCache)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      var node;
      while ((node = walker.nextNode())) {
        var parent = node.parentElement;
        range.selectNodeContents(node);
        var rect = range.getBoundingClientRect();
        if (!intersectsViewport(rect, top, bottom)) continue;
        var text = collapseWs(node.nodeValue);
        if (!text) continue;
        parts.push(headingPrefix(parent) + text);
      }
    } catch (err) { /* partial capture ok */ }

    var joined = parts.join(" ");
    if (joined.length > 6000) {
      joined = joined.slice(0, 5990) + "…[truncated]";
    }
    return joined;
  }

  function captureVisibleImages() {
    var styleCache = {};
    var images = [];
    var vh = window.innerHeight;
    var top = -vh;
    var bottom = vh * 2;
    try {
      var nodes = Array.prototype.slice.call(document.querySelectorAll("img"));
      for (var i = 0; i < nodes.length && images.length < 12; i++) {
        var img = nodes[i];
        if (!isVisibleElement(img, styleCache)) continue;
        var rect = img.getBoundingClientRect();
        if (!intersectsViewport(rect, top, bottom)) continue;
        var src = img.currentSrc || img.src || img.getAttribute("src") || "";
        var label = img.alt || img.title || img.getAttribute("aria-label") || "";
        images.push({
          index: images.length + 1,
          alt: collapseWs(label || "").slice(0, 240),
          src: String(src || "").slice(0, 500),
          image_rect: rectData(rect)
        });
      }
    } catch (e) { /* image metadata is optional */ }
    return images;
  }

  function trimItemText(text) {
    return collapseWs(String(text || "").replace(/[|•]+/g, " ")).slice(0, 260);
  }

  function findItemContainer(link) {
    var best = link;
    var node = link;
    for (var depth = 0; node && depth < 6; depth++) {
      if (node.nodeType !== 1) break;
      var rect = node.getBoundingClientRect();
      var hasImage = !!(node.querySelector && node.querySelector("img"));
      var text = trimItemText(node.innerText || node.textContent || "");
      if (rect.width >= 180 && rect.height >= 80 && text.length >= 20) {
        best = node;
        if (hasImage || rect.height >= 140) break;
      }
      node = node.parentElement;
    }
    return best;
  }

  function firstImageIn(node) {
    if (!node || !node.querySelector) return null;
    return node.querySelector("img");
  }

  function extractPrice(text) {
    var m = String(text || "").match(/(?:₹|\$|€|£)\s?[\d,.]+/);
    return m ? m[0] : "";
  }

  function captureVisibleItems() {
    var styleCache = {};
    var items = [];
    var seenHref = {};
    var vh = window.innerHeight;
    var top = -vh;
    var bottom = vh * 2;
    try {
      var links = Array.prototype.slice.call(document.querySelectorAll("a[href]"));
      for (var i = 0; i < links.length && items.length < 12; i++) {
        var link = links[i];
        if (!isVisibleElement(link, styleCache)) continue;
        var linkRect = link.getBoundingClientRect();
        if (!intersectsViewport(linkRect, top, bottom)) continue;
        var title = trimItemText(link.innerText || link.textContent || link.getAttribute("aria-label") || link.title || "");
        if (title.length < 12) continue;
        var href = link.href || link.getAttribute("href") || "";
        var seenKey = href || title;
        if (seenHref[seenKey]) continue;
        seenHref[seenKey] = true;

        var container = findItemContainer(link);
        var containerRect = container.getBoundingClientRect();
        var image = firstImageIn(container);
        var imageRect = image ? image.getBoundingClientRect() : null;
        var body = trimItemText(container.innerText || container.textContent || "");
        items.push({
          item_id: "item_" + (items.length + 1),
          title: title,
          href: String(href || "").slice(0, 500),
          price: extractPrice(body),
          snippet: body.slice(0, 500),
          link_rect: rectData(linkRect),
          card_rect: rectData(containerRect),
          image_src: image ? String(image.currentSrc || image.src || image.getAttribute("src") || "").slice(0, 500) : "",
          image_alt: image ? trimItemText(image.alt || image.title || image.getAttribute("aria-label") || "") : "",
          image_rect: rectData(imageRect)
        });
      }
    } catch (e) { /* item index is optional */ }
    return items;
  }

  function rectData(rect) {
    if (!rect || (!rect.width && !rect.height)) return null;
    return {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      right: Math.round(rect.right),
      bottom: Math.round(rect.bottom),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      page_left: Math.round(rect.left + window.scrollX),
      page_top: Math.round(rect.top + window.scrollY),
      page_right: Math.round(rect.right + window.scrollX),
      page_bottom: Math.round(rect.bottom + window.scrollY)
    };
  }

  function anchorFromRect(rect) {
    if (!rect) return null;
    return {
      viewport_x: Math.round(rect.right),
      viewport_y: Math.round(rect.bottom),
      page_x: Math.round(rect.right + window.scrollX),
      page_y: Math.round(rect.bottom + window.scrollY)
    };
  }

  function captureSelection() {
    var selectedText = "";
    var rect = null;
    try {
      var sel = window.getSelection ? window.getSelection() : null;
      if (!sel || sel.rangeCount < 1) {
        return { text: "", selection_rect: null, selection_anchor: null };
      }
      selectedText = sel.toString();
      if (!selectedText || !selectedText.trim()) {
        return { text: "", selection_rect: null, selection_anchor: null };
      }
      var range = sel.getRangeAt(0);
      var rects = range.getClientRects();
      rect = rects && rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    } catch (e) {
      return { text: "", selection_rect: null, selection_anchor: null };
    }
    return {
      text: collapseWs(selectedText).slice(0, 2000),
      selection_rect: rectData(rect),
      selection_anchor: anchorFromRect(rect)
    };
  }

  function captureContext() {
    var selection = captureSelection();
    return {
      page_title: document.title.slice(0, 200),
      page_url: location.href.slice(0, 500),
      selected_text: (selection.text || "none").slice(0, 2000),
      selection_rect: selection.selection_rect,
      selection_anchor: selection.selection_anchor,
      visible_images: captureVisibleImages(),
      visible_items: captureVisibleItems(),
      visible_content: captureVisibleText()
    };
  }

  function formatContextUpdate(ctx, reason) {
    var visible = (ctx.visible_content || "").slice(0, 3000);
    return (
      "[PAGE CONTEXT UPDATE — " + reason + "]\n" +
      "Selected: \"" + (ctx.selected_text || "none") + "\"\n" +
      "Selection anchor: " + JSON.stringify(ctx.selection_anchor || null) + "\n" +
      "Visible images: " + JSON.stringify(ctx.visible_images || []) + "\n" +
      "Visible page items: " + JSON.stringify(ctx.visible_items || []) + "\n" +
      "Page: " + (ctx.page_title || "") + " (" + (ctx.page_url || "") + ")\n" +
      "Visible now: " + visible
    );
  }

  function formatSelectionExplanationRequest(selection) {
    selection = selection || captureSelection();
    return (
      "[SELECTION EXPLANATION REQUEST]\n" +
      "Selected text: \"" + (selection.text || "none") + "\"\n" +
      "Selection anchor: " + JSON.stringify(selection.selection_anchor || null) + "\n" +
      "Explain the selected text clearly in 1 to 3 short sentences."
    );
  }

  function payloadHash(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) {
      h = ((h << 5) - h + text.charCodeAt(i)) | 0;
    }
    return "h" + h;
  }

  function startWatcher(onUpdate) {
    var debounceTimer = null;
    var lastSentHash = "";
    var lastScrollY = window.scrollY;
    var lastUrl = location.href;
    var lastSelection = "";
    var stopped = false;
    var DEBOUNCE_MS = 1500;
    var MIN_SEND_MS = 3000;
    var lastSendAt = 0;

    function schedule(reason) {
      if (stopped) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function () {
        debounceTimer = null;
        if (stopped) return;
        var now = Date.now();
        if (now - lastSendAt < MIN_SEND_MS) return;
        var ctx = captureContext();
        var payload = formatContextUpdate(ctx, reason);
        var hash = payloadHash(payload);
        if (hash === lastSentHash) return;
        lastSentHash = hash;
        lastSendAt = now;
        onUpdate(payload, ctx);
      }, DEBOUNCE_MS);
    }

    function onSelectionChange() {
      var sel = "";
      try { sel = window.getSelection().toString(); } catch (e) { /* ignore */ }
      if (sel.length >= 10 && sel !== lastSelection) {
        lastSelection = sel;
        schedule("user selected text");
      }
    }

    function onScroll() {
      var dy = Math.abs(window.scrollY - lastScrollY);
      if (dy > window.innerHeight * 0.6) {
        lastScrollY = window.scrollY;
        schedule("user scrolled");
      }
    }

    function onUrlMaybeChanged() {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        schedule("page navigation");
      }
    }

    document.addEventListener("selectionchange", onSelectionChange, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onUrlMaybeChanged, { passive: true });

    var origPush = history.pushState;
    var origReplace = history.replaceState;
    history.pushState = function () {
      var r = origPush.apply(this, arguments);
      onUrlMaybeChanged();
      return r;
    };
    history.replaceState = function () {
      var r = origReplace.apply(this, arguments);
      onUrlMaybeChanged();
      return r;
    };
    var urlPoll = setInterval(onUrlMaybeChanged, 2000);

    return function stopWatcher() {
      stopped = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener("selectionchange", onSelectionChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onUrlMaybeChanged);
      history.pushState = origPush;
      history.replaceState = origReplace;
      clearInterval(urlPoll);
    };
  }

  global.PixelCatContext = {
    captureContext: captureContext,
    captureSelection: captureSelection,
    formatContextUpdate: formatContextUpdate,
    formatSelectionExplanationRequest: formatSelectionExplanationRequest,
    startWatcher: startWatcher,
    payloadHash: payloadHash
  };
})(typeof window !== "undefined" ? window : this);
