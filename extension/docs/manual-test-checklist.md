# Manual test checklist

Run this before every release, on exactly what you'll upload: run
`npm run build`, unzip `dist/feedfree-<version>.zip` into a new folder, and load
that folder from `chrome://extensions` (Developer mode → Load unpacked). Tick
each box. Anything that fails: note the site, page and what you saw, then see
`docs/fixing-selectors.md`.

Automated checks cover the logic (`npm run check`); this list covers what only a
real browser on the real sites can show.

**Before you start**

- [ ] `chrome://extensions` → FeedFree card shows **no Errors** button
- [ ] Settings → License shows the trial, or your test license
- [ ] Open DevTools (F12) → Console on each site, and keep an eye on it: FeedFree
      should add no errors. Filter by "feedfree" if the site itself is noisy.

## Per site

Do each block logged in, and the "logged out" line in a private window with
FeedFree allowed in incognito (`chrome://extensions` → FeedFree → Details →
Allow in Incognito).

### YouTube (www.youtube.com)

- [ ] **Home feed** `/`: no recommendations; a quote in their place; header,
      search box and side menu still there
- [ ] **Shorts button** gone from the side menu (and the collapsed mini menu)
- [ ] **Search** a term: results show; no Shorts shelf in results
- [ ] **A video** `/watch?v=…`: plays; no suggested videos beside it; no
      suggestions grid at the end; comments still there
- [ ] **Subscriptions** `/feed/subscriptions` and a channel page: shown normally
- [ ] **SPA navigation**: home → video → home with the logo, no reload: home stays
      hidden, quote comes back, the video page has no quote
- [ ] **Dark theme** (avatar → Appearance → Dark): quote text is light and readable
- [ ] **Logged out**: home is hidden; signing in still works
- [ ] **Non-English** (Settings → Language): Shorts button still hidden? If not,
      the selector needs a second entry (`sites/youtube.js`)

### Instagram (www.instagram.com)

- [ ] **Home** `/`: posts, Stories tray and its arrows, loading spinner and
      suggestions all gone; a quote in their place; left menu still there
- [ ] **Search** and **Explore** open normally
- [ ] **A post** `/p/…` opened from a profile: shown normally
- [ ] **Messages** `/direct/inbox/`: work normally
- [ ] **A story link** `/stories/<name>/…`: replaced by a quote with **Go back**,
      which works
- [ ] **Highlights** on a profile open normally
- [ ] **SPA navigation**: home → profile → home: home hidden again
- [ ] **Dark mode** (More → Switch appearance): quote readable
- [ ] **Logged out** `/`: the **login form is visible and usable**

### X (x.com)

- [ ] **Home** `/home`: For you / Following timeline gone; quote in its place;
      the post composer above it still works
- [ ] **Trending** and **Today's News** panels gone from the right column
- [ ] **Search** `/explore` and a search result: work normally
- [ ] **A post** `/<user>/status/…`: shown with replies
- [ ] **Messages** and **Notifications**: work normally
- [ ] **SPA navigation**: home → profile → home: timeline hidden again
- [ ] **Dark / Lights out** (Settings → Display): quote readable
- [ ] **Logged out**: the login page works

### Reddit (www.reddit.com and old.reddit.com)

- [ ] **Home** `/` and `/best/`: post list gone; quote in its place
- [ ] **r/all** and **r/popular**: hidden
- [ ] **A normal subreddit** (try `/r/allergies/`, which once matched by mistake): shown normally
- [ ] **A post** with comments: shown, comments scroll
- [ ] **Search**: works
- [ ] **old.reddit.com** `/`: post list hidden; a subreddit shown
- [ ] **SPA navigation**: home → subreddit → home: hidden again
- [ ] **Dark mode**: quote readable
- [ ] **Logged out**: home hidden; logging in works

### LinkedIn (www.linkedin.com) — confirmed working live, Oct 2026

- [ ] **Feed** `/feed/`: post list gone; quote in its place; "Start a post" box
      and left profile card still there
- [ ] **LinkedIn News** panel gone from the right column
- [ ] **Messaging**, **Notifications**, **Jobs**, **My Network**: normal
- [ ] **A profile** and **a single post**: normal
- [ ] **SPA navigation**: feed → jobs → feed: hidden again
- [ ] **Dark mode** (Me → Settings → Display): quote readable
- [ ] **Logged out** `/`: the sign-in page works

### Facebook (www.facebook.com) — rule rebuilt from the live page, confirmed Oct 2026

- [ ] **Home** `/`: News Feed posts gone; quote in their place; "What's on your
      mind?" box and the left menu still there
- [ ] **Messenger** `/messages/`, **Notifications**, **Groups**, **Marketplace**: normal
- [ ] **A profile** and **a single post**: normal
- [ ] **SPA navigation**: home → a group → home: hidden again
- [ ] **Dark mode**: quote readable
- [ ] **Logged out** `/`: the login form is visible and works

## The extension itself

**First run**

- [ ] Remove FeedFree, load it again: the welcome page opens once, in light and
      dark mode (switch Windows/macOS theme), at narrow and wide window sizes
- [ ] Toolbar icon is crisp at normal and high display scaling

**Popup** (click the toolbar icon)

- [ ] Master switch off → every feed comes back without reloading; on → hidden again
- [ ] Each site switch affects only that site
- [ ] **5 min**: countdown ticks; feeds show; after 5 minutes feeds hide again on
      their own, even with the popup closed
- [ ] Start a 15-minute pause, **quit Chrome**, reopen after it would have ended:
      feeds are hidden and the popup shows no pause
- [ ] **Hide feeds now** ends a pause
- [ ] "N feeds hidden today" goes up by one per visit to a feed page, not per scroll
- [ ] **Keyboard only**: Tab reaches every control with a visible focus ring;
      Space toggles; Enter presses buttons
- [ ] No scrollbar in any state (trial, trial ended, licensed, paused)

**Settings**

- [ ] Intent prompt on → open a feed page in a new tab: the prompt and links show;
      each link goes to the right page; **Just looking** shows a quote
- [ ] Schedule: set a window that excludes now → feeds show; includes now →
      hidden; changes within a minute when the window starts or ends
- [ ] Never hide on `reddit.com/r/<something>` → that subreddit shows its
      sidebars too; other pages unchanged
- [ ] Quotes: categories, your own quote, **Another quote** on a site, "Leave an
      empty space"
- [ ] Export, change something, import the file → restored; importing a random
      JSON file is refused with a message
- [ ] **Write a report** opens your email app with only the site and version

**License** (use a Lemon Squeezy **test mode** product and key first, then a real one)

- [ ] During the trial the popup shows "Free trial · N days left"
- [ ] Wrong key → "That key wasn't recognised…"
- [ ] Real key → "Thank you…"; Settings shows `ABCD…WXYZ` and today's date
- [ ] Activate the same key on more computers than the product allows → the
      activation-limit message
- [ ] **Deactivate this computer** → back to the trial or trial-ended state, and
      the seat is free again in Lemon Squeezy
- [ ] Refund or disable the key in Lemon Squeezy, then Settings → License →
      **Check now** → "no longer active"; feeds show again
- [ ] To test the trial ending without waiting 7 days: in the service worker
      console (`chrome://extensions` → FeedFree → "service worker"), run
      `chrome.storage.local.set({ trial: { startedAt: Date.now() - 8 * 864e5 } })`

## Performance (once per release, on the heaviest site you use)

- [ ] DevTools → **Performance** → record 20 seconds on a feed page and on a video
      page. Search the flame chart for `content.js`: its total should be a few
      milliseconds, with no long task (red corner) caused by it
- [ ] Compare the same recording with FeedFree switched off (master switch): no
      noticeable difference in long tasks or layout shift
- [ ] DevTools → **Memory** → heap snapshot after 10 minutes on a site: FeedFree
      adds no growing list of detached nodes

Known open question from the automated check: in a hidden browser tab, runs with
the quote on screen showed some long tasks (50–90 ms) that FeedFree's own code
didn't account for (it measured ~13 ms total). Confirm with the recording above
whether they appear in a visible tab.
