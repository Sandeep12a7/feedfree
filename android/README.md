# FeedFree for Android

FeedFree covers Reels, Shorts and endless home feeds in YouTube, Instagram, X,
Reddit, LinkedIn and Facebook with a quote or a tiny challenge. Messages,
search and everything you open on purpose keep working. It has no internet
access and collects nothing.

## Install

1. On your phone, open the [latest release](https://github.com/Sandeep12a7/feedfree/releases/tag/android-latest)
   and download `FeedFree-1.0.0.apk`.
2. Open the file and allow your browser to install apps when Android asks.
3. Open FeedFree and tap **Agree and turn on**.
4. On Android 13 and later, Accessibility may show FeedFree as a restricted
   setting. Open **Settings > Apps > FeedFree**, tap the ⋮ menu, choose
   **Allow restricted settings**, then turn FeedFree on in Accessibility.

Each new APK installs over the old one and keeps your settings and streak.

## How it works

- `core/`: plain Kotlin with no Android code. Feed rules, schedule, pause,
  scroll guard, cards and streak. Tested with `./gradlew :core:test`.
- `app/`: the app. An Accessibility service reads only the layout of the six
  apps (view ids and the selected tab) and shows the FeedFree card above the
  feed, stopping above the app's tab bar so you can still switch tabs.
- The scroll guard steps in after a few minutes of non-stop scrolling, which
  also catches feeds the rules miss.

## Build

GitHub Actions tests, lints and builds every push (`.github/workflows/android.yml`).
The APK goes to the `android-latest` release, and the newest screen pictures
drawn by the tests go to the `android-build` branch.

Locally: JDK 17 and the Android SDK, then `./gradlew assembleRelease`.

APKs are signed with `app/sideload.keystore`, a shared non-secret key that
lets each APK update the last one. A Play Store upload needs its own key.
