# Pixel Cat extension — privacy

Pixel Cat runs entirely in your browser. **No data is sent to any server.**

## What is stored locally

| Data | Where | Purpose |
|------|-------|---------|
| Extension settings (skin, speed, on/off) | `chrome.storage.sync` (your Chrome account) | Sync preferences across devices |
| Per-site disable list | `chrome.storage.sync` | Remember sites where you turned the cat off |

Classic v1.0 does **not** persist cat position or mood on the page.

## What is not collected

- No analytics or telemetry
- No page content, passwords, or form values
- No network requests for the default Maia skin (embedded in the engine)

## Permissions

- **storage** — save your settings and per-site enable/disable list
- **tabs** — read the active tab hostname only when you open the extension popup or use the keyboard shortcut, to toggle the cat on that site. The hostname is never transmitted off your device.

The content script matches all URLs so the cat can appear on any page you visit. You can disable her per site or globally from the extension popup.
