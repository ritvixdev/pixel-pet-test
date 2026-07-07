(function () {
  var DEFAULTS = typeof PIXELCAT_DEFAULTS !== "undefined" ? PIXELCAT_DEFAULTS : {
    enabled: true,
    disabledSites: [],
    skin: "maia",
    scale: 1.4,
    speed: 12
  };

  function $(id) {
    return document.getElementById(id);
  }

  function readForm() {
    return {
      enabled: $("masterEnabled").checked,
      skin: $("skin").value,
      scale: parseFloat($("scale").value),
      speed: parseInt($("speed").value, 10),
      _siteEnabled: $("siteEnabled").checked
    };
  }

  function getActiveHost(cb) {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var tab = tabs && tabs[0];
      cb(tab && tab.url ? new URL(tab.url).hostname : "");
    });
  }

  var activeHost = "";

  function fillForm(cfg, host) {
    activeHost = host;
    $("masterEnabled").checked = cfg.enabled !== false;
    var siteOn = !cfg.disabledSites || cfg.disabledSites.indexOf(host) < 0;
    $("siteEnabled").checked = siteOn;
    $("skin").value = cfg.skin || "maia";
    $("scale").value = cfg.scale != null ? cfg.scale : 1.4;
    $("scaleVal").textContent = $("scale").value;
    $("speed").value = cfg.speed != null ? cfg.speed : 12;
    $("speedVal").textContent = $("speed").value;
  }

  function save() {
    getActiveHost(function (host) {
      chrome.storage.sync.get(DEFAULTS, function (prev) {
        var next = readForm();
        if (host) {
          var sites = (prev.disabledSites || []).slice();
          var idx = sites.indexOf(host);
          if (!next._siteEnabled && idx < 0) sites.push(host);
          if (next._siteEnabled && idx >= 0) sites.splice(idx, 1);
          next.disabledSites = sites;
        } else {
          next.disabledSites = prev.disabledSites || [];
        }
        delete next._siteEnabled;
        chrome.storage.sync.set(next);
      });
    });
  }

  getActiveHost(function (host) {
    chrome.storage.sync.get(DEFAULTS, function (cfg) {
      fillForm(cfg, host);
    });
  });

  ["scale", "speed"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      if (id === "scale") $("scaleVal").textContent = $("scale").value;
      if (id === "speed") $("speedVal").textContent = $("speed").value;
      save();
    });
  });

  ["masterEnabled", "siteEnabled", "skin"].forEach(function (id) {
    $(id).addEventListener("change", save);
  });
})();
