# AGENTS.md

FeedFree covers the endless feed on YouTube, Instagram, X, Reddit, LinkedIn and Facebook and puts a quote or a small challenge in its place. Search, messages, notifications and pages opened on purpose keep working. It ships as a Chrome Manifest V3 extension (`extension/`), a Kotlin Android app (`android/`), and a static website at the repo root, live at https://sandeep12a7.github.io/feedfree/. No account, ads, analytics, or network calls from the extension or app.

## Stack and folders

- Repo root: `index.html`, `privacy.html`, `terms.html`, `style.css` (GitHub Pages). No website build, test, or lint step.
- `extension/`: plain JS. Rules in `sites/`, content script in `content/`, tests in `tests/`, harness in `dev/`.
- `android/`: Kotlin + Compose. `core/` is feed-rule logic; `app/` is the Accessibility service and UI.
- `.github/workflows/android.yml`: CI when `android/**`, `extension/**`, or that workflow changes.

## Commands

Extension (Node 24, matching CI):

```bash
cd extension
npm ci --no-audit --no-fund
npm run lint && npm run format:check && npm test   # same as npm run check
npm run check-config
npm run build   # dist/feedfree-<version>.zip
```

Prefer `npm ci`. `npm install` works but rewrites `package-lock.json` (lockfile still says 1.4.1). `npm run format` rewrites files; verify with `format:check`.

Android (CI: JDK 17, SDK 36). App tasks need `ANDROID_HOME` or gitignored `android/local.properties`:

```bash
cd android
./gradlew :core:test
./gradlew assembleRelease
./gradlew --no-daemon --stacktrace :core:test :app:testDebugUnitTest :app:lintDebug :app:assembleDebug :app:assembleRelease
```

`:core:test` runs without the SDK. `assembleRelease` and the CI Gradle line fail with "SDK location not found" until the SDK is configured.

Local servers: `python3 -m http.server 8765 --bind 127.0.0.1` at the repo root; `python3 -m http.server 8766 --bind 127.0.0.1` in `extension/`. Load unpacked from `extension/` in Chrome. More detail: `README.md`, `extension/README.md`, `android/README.md`.

## Verify before saying done

Paste the output. Do not claim done without it.

1. **Build:** `cd extension && npm run build` prints `Built dist/feedfree-….zip`. If you touched Android and the SDK is present, `./gradlew assembleRelease` succeeds.
2. **Tests:** `cd extension && npm test` (use `npm run check` after JS edits). If you touched Android, `./gradlew :core:test`, plus the CI Gradle line when the SDK is present.
3. **Page loads locally:** serve the repo root; `curl` `/`, `/privacy.html`, `/terms.html` must return 200. `/` must contain `Break the scroll.`
4. **Main feature smoke:** `cd extension && node --test tests/content.test.js` must pass (feed hidden, quote card placed, login pages left alone). Serve `extension/` and confirm `/dev/harness.html` returns 200. Selector changes: `extension/docs/fixing-selectors.md`.

If a required command fails, report it. Do not skip it.

## Deploy

GitHub Pages publishes `main` `/` to https://sandeep12a7.github.io/feedfree/. On `main`, matching CI also updates the Android `android-latest` release. The extension zip is uploaded to the Chrome Web Store by hand (`extension/NEXT-STEPS.md`).

Never push or merge to `main` without the owner's OK. After an approved deploy, check the live `/`, `/privacy.html`, and `/terms.html` (and the Android release if that workflow ran).

## Rules

- Keep diffs small and limited to the task.
- Do not edit tests or CI to make them pass.
- Never commit secrets or `.env` files.
- Do not add dependencies without asking.
- Do not bump versions, publish, or upload to a store unless asked.

## Gotchas

- CI skips website-only and root-only changes (`AGENTS.md`, HTML, CSS). Still curl the local pages.
- CI runs extension `npm test` only. Locally also run lint and Prettier (`printWidth` 140).
- `harness.html` says serve the repo root and open `/dev/harness.html`; that URL 404s. Serve `extension/`, or open `/extension/dev/harness.html` from the root server.
- Keep `privacy.html` in step with `extension/docs/privacy-policy.md`. After quote edits, run `cd android && node scripts/make-cards.js`.
- Hide with CSS only. A miss must leave the site usable. Path regexes need `$` or `(\\/|$)`.
- `android/app/sideload.keystore` is a shared non-secret sideload key. Do not replace it or commit other keystores.
- Headless `google-chrome --dump-dom` can print the DOM and hang. Prefer curl plus the Node tests.
