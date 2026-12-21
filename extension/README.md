# FeedFree

A Chrome extension (Manifest V3) that hides the endless feed on YouTube,
Instagram, X, Reddit, LinkedIn and Facebook and shows a short quote in its
place. Search, messages, notifications and pages you open on purpose keep
working.

**Launching?** See [NEXT-STEPS.md](NEXT-STEPS.md) for what's left.

## Load it in Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder (the one with `manifest.json`).
3. After changing any file, click **reload ↻** on FeedFree's card, then reload
   the site's tab.

## How it's built

| Path                 | What it does                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `manifest.json`      | Permissions: `storage`, `alarms`, and the six sites only                                               |
| `sites/*.js`         | One file per site: which parts to hide and on which pages. See `sites/README.md`                       |
| `shared/settings.js` | Settings shape, defaults and rules (used everywhere, and by the tests)                                 |
| `shared/quotes.js`   | Built-in quotes, written for FeedFree or public domain                                                 |
| `content/content.js` | Runs on the sites: writes the hiding CSS before the page draws, places the quote, follows page changes |
| `background.js`      | Service worker: ends pauses on time with `chrome.alarms`                                               |
| `popup/`             | Toolbar menu: master switch, site switches, pause with countdown, quote on/off                         |
| `tests/`             | Unit tests (Node's built-in test runner, no dependencies)                                              |
| `dev/`               | Test pages that run the real files in a normal browser tab; not shipped                                |

What it never does: read, store or send page content, posts or messages. It
hides elements with CSS and nothing else.

## Develop

```bash
npm install
npm run check
```

`npm run check` runs ESLint, Prettier's format check and the unit tests. Other
scripts: `npm test`, `npm run lint`, `npm run format` (rewrites files),
`npm run check-config` (fails while `shared/config.js` has placeholders).

To try the content script or extension pages without installing the extension,
serve this folder over HTTP (for example `python -m http.server 8766`) and open:

- `/dev/harness.html` (quote above the feed) or `/dev/harness.html?inside`
- `/dev/preview.html` (popup) or `/dev/preview.html?options`
- `/dev/harness.html?instrument`, then paste `dev/perf.js` into the console for a
  performance check (compare with `?instrument&nocontent`)

## Release

1. Fill in `shared/config.js` (Lemon Squeezy link and ids, support email).
2. Bump `version` in `manifest.json` and `package.json`.
3. `npm run build` → `dist/feedfree-<version>.zip`. It refuses to build while the
   config has placeholders or any check fails. (`npm run build:dev` skips the
   config check, for local testing only.)
4. Work through `docs/manual-test-checklist.md` on that zip.
5. Upload it to the Chrome Web Store with the text in `docs/store-listing.md`.

| Doc                             | For                                                    |
| ------------------------------- | ------------------------------------------------------ |
| `docs/manual-test-checklist.md` | Testing on the real sites before each release          |
| `docs/fixing-selectors.md`      | When a site changes and a feed comes back              |
| `docs/privacy-policy.md`        | Publish at a public URL for the store listing          |
| `docs/store-listing.md`         | Store text, screenshot plan, privacy-practices answers |
| `docs/support-replies.md`       | Replies to common support emails                       |
| `store-assets/out/`             | Store screenshots, promo tile, Lemon Squeezy image     |
| `site/`                         | The website, published to GitHub Pages                 |

Store images are rendered from `store-assets/*.html` by
`node scripts/make-store-assets.js` (needs Chrome or Edge).
