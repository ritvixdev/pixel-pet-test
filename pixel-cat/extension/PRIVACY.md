# Pixel Cat extension — privacy (Talking Garfield)

This extension runs in your browser. **Voice conversations send data to Retell AI.**

## What is sent to Retell AI

When you double-click the cat and start a voice call:

| Data | Purpose |
|------|---------|
| Microphone audio | Real-time voice conversation |
| Page title and URL | So Garfield knows what site you're on |
| Visible page text (viewport) | So Garfield can answer questions about what you see |
| Selected text | So Garfield can explain what you highlight |
| Selected text coordinates | So the extension can anchor the explanation card where your selection ended |
| Visible image metadata | Image URLs, alt/title text, and coordinates so Garfield can refer to visible images when the page exposes that information |
| Visible page item index | Link text, link URLs, nearby image metadata, rough prices, snippets, and coordinates for visible product-like cards |
| Live context updates | Scroll, selection, and navigation updates during a call |

Retell processes this data per [their privacy policy](https://retellai.com). This is a personal-use extension; the API key is stored only on your device.

## What is stored locally

| Data | Where | Purpose |
|------|-------|---------|
| Retell API key | `chrome.storage.local` | Authenticate API calls from the background worker |
| Agent ID | `chrome.storage.local` | Which Retell voice agent to call |
| Disabled sites list | `chrome.storage.local` | Hostnames where voice is off |
| Call drop timestamp | `chrome.storage.session` | Brief "we got cut off" message after navigation |

The API key is **never** embedded in extension source code. Enter it once on the options page.

## Microphone permission

Chrome prompts for microphone access **per website origin** the first time you start a conversation on that site. The extension does not declare a blanket mic permission in the manifest.

## Call limitations

- Voice calls run in the page content script. **Navigating away ends the call.**
- Calls are metered by Retell; the extension auto-hangs up after 30 seconds of silence.
- Content scripts do not run on `chrome://` pages, the Web Store, or some restricted viewers.

## Permissions

- **storage** — save API key, agent ID, and per-site disable list
- **host_permissions: api.retellai.com** — background service worker creates and updates calls (your key never leaves the device except to Retell's API)

The content script matches all URLs so the cat can appear on any page. You can disable voice per site from the options page.

## What is not collected by this extension

- No analytics or telemetry beyond what Retell receives during an active call
- No passwords or form field values (unless you speak them or they appear in visible page text sent as context)
