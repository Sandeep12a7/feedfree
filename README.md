# FeedFree

FeedFree covers the endless feed on YouTube, Instagram, X, Reddit, LinkedIn and Facebook and puts a quote or a small challenge in its place. Search, messages, notifications and anything you open on purpose keep working. It comes as a Chrome extension and an Android app.

Website: https://sandeep12a7.github.io/feedfree/ · [Privacy policy](https://sandeep12a7.github.io/feedfree/privacy.html)

![A video site's home page before and with FeedFree](docs/screenshots/extension-before-after.webp)

## What it hides

| Site | Hidden |
| --- | --- |
| YouTube | Home page recommendations, Shorts shelves and the Shorts button, suggested videos next to and after a video |
| Instagram | Home feed and the Stories tray. Opening a story link shows a quote instead |
| X | Home timeline, Trending and the news panel |
| Reddit | Home feed, r/all and r/popular. Subreddits you visit stay as they are |
| LinkedIn | Main feed and the news panel |
| Facebook | News Feed |

## Features

- Turn it on or off per site, or everywhere at once.
- Pause for 5, 15 or 60 minutes. Feeds get covered again on their own.
- Schedules, so feeds are only hidden on the days and hours you pick.
- Keep specific pages visible, like one subreddit or channel.
- The card can show a quote, a tiny challenge, or a breathing or eye break. There are 100+ quotes, and you can add your own or leave an empty space.
- Finishing a challenge counts as a win, with confetti and a daily streak.
- A count of feed pages you skipped today.
- Export and import settings.
- No account, no ads, no analytics. Nothing about the pages you visit is read or sent anywhere.

## Chrome extension

`extension/` is a Manifest V3 extension. It only asks for `storage`, `alarms` and access to the six sites. Feeds are hidden with CSS.

Load it unpacked:

1. Open `chrome://extensions` and turn on Developer mode.
2. Click Load unpacked and pick the `extension` folder.
3. After editing a file, hit reload on the FeedFree card, then reload the site's tab.

Checks and build:

```bash
cd extension
npm install
npm run check   # ESLint, Prettier check and the unit tests
npm run build   # dist/feedfree-<version>.zip
```

More detail is in [extension/README.md](extension/README.md).

## Android app

`android/` is a Kotlin app. It uses an Accessibility service to look at the layout of the six apps (view ids and which tab is selected) and draws a card over the feed. It has no internet permission. A scroll guard also kicks in after a few minutes of non-stop scrolling.

Download the APK from the [latest release](https://github.com/Sandeep12a7/feedfree/releases/tag/android-latest). Install steps are in [android/README.md](android/README.md).

| Reels covered with a quote | The home screen |
| --- | --- |
| ![Reels covered with a quote](docs/screenshots/android-reels-covered.webp) | ![FeedFree home screen](docs/screenshots/android-home.webp) |

Build it with JDK 17 and the Android SDK:

```bash
cd android
./gradlew :core:test
./gradlew assembleRelease
```

GitHub Actions runs the Android and extension tests on pushes and pull requests.

## Repo layout

- `extension/`: the Chrome extension
- `android/`: the Android app
- repo root: the website (`index.html`, `privacy.html`, `terms.html`), published with GitHub Pages

## Tech

JavaScript for the extension, Kotlin and Jetpack Compose for Android, plain HTML and CSS for the site.
