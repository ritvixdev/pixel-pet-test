chrome.commands.onCommand.addListener(function (cmd) {
  if (cmd !== "toggle-cat") return;
  chrome.storage.sync.get(
    { enabled: true, disabledSites: [] },
    function (cfg) {
      cfg = cfg || { enabled: true, disabledSites: [] };
      chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        var tab = tabs && tabs[0];
        if (!tab || !tab.url) return;
        try {
          var host = new URL(tab.url).hostname;
          var sites = (cfg.disabledSites || []).slice();
          var idx = sites.indexOf(host);
          if (idx >= 0) sites.splice(idx, 1);
          else sites.push(host);
          chrome.storage.sync.set({ disabledSites: sites });
        } catch (e) { /* ignore */ }
      });
    }
  );
});
