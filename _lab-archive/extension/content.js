// Pixel Cat Pet — content script (instantiation only)
(function () {
  if (window.top !== window) return;

  var DEFAULT_CFG = {
    enabled: true,
    disabledSites: [],
    skin: "maia",
    scale: 1.4,
    speed: 12
  };

  var lastCfgKey = "";

  function mapCfg(cfg) {
    var skinKey = cfg.skin || "maia";
    var skin =
      typeof PixelCat.resolveSkin === "function"
        ? PixelCat.resolveSkin(skinKey)
        : PixelCat.SKINS[skinKey] || PixelCat.SKINS.maia;
    return {
      skin: skin,
      scale: cfg.scale != null ? cfg.scale : 1.4,
      speed: cfg.speed != null ? cfg.speed : 12
    };
  }

  function cfgKey(cfg) {
    var host = location.hostname;
    var disabled =
      !cfg.enabled || (cfg.disabledSites && cfg.disabledSites.indexOf(host) >= 0);
    return JSON.stringify({
      disabled: disabled,
      skin: cfg.skin,
      scale: cfg.scale,
      speed: cfg.speed
    });
  }

  function destroyCat() {
    if (window.__pixelCatInstance) {
      window.__pixelCatInstance.destroy();
      window.__pixelCatInstance = null;
    }
  }

  function boot(cfg) {
    destroyCat();
    var cat = new PixelCat(mapCfg(cfg)).start();
    if (cat.running) window.__pixelCatInstance = cat;
  }

  function apply(cfg) {
    var key = cfgKey(cfg);
    if (key === lastCfgKey && window.__pixelCatInstance) return;
    lastCfgKey = key;
    var host = location.hostname;
    if (!cfg.enabled || (cfg.disabledSites && cfg.disabledSites.indexOf(host) >= 0)) {
      destroyCat();
      return;
    }
    boot(cfg);
  }

  function loadAndApply() {
    try {
      chrome.storage.sync.get(DEFAULT_CFG, function (cfg) {
        apply(cfg || DEFAULT_CFG);
      });
    } catch (e) {
      boot(DEFAULT_CFG);
    }
  }

  loadAndApply();

  try {
    chrome.storage.onChanged.addListener(function (_changes, area) {
      if (area === "sync") loadAndApply();
    });
  } catch (e) { /* not in extension context */ }
})();
