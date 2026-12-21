# FeedFree: what's left before launch

FeedFree is free (version 1.5.0): no trial, no license and no network requests.
Everything that can be done without your Google account is done. These steps
need you.

## Done already

- [x] Extension finished: `npm run build` makes **`dist/feedfree-1.5.0.zip`** (all checks pass)
- [x] Website live and updated for a free FeedFree: https://sandeep12a7.github.io/feedfree/
      (home, privacy, terms)
- [x] Store screenshots and promo tile: **`store-assets/out/`**
- [x] Store listing text and privacy answers: **`docs/store-listing.md`**

## 1. Try the zip in your own Chrome (15 min)

1. [ ] Unzip `dist/feedfree-1.5.0.zip` into a new folder. In `chrome://extensions`, remove
       any older FeedFree, turn on **Developer mode**, then **Load unpacked** the new folder
2. [ ] The welcome page opens. Visit each site you use and check the feed is gone
3. [ ] Optional full pass: `docs/manual-test-checklist.md`

## 2. Chrome Web Store (1 hour, then a few days of review)

1. [ ] Register as a developer: https://chrome.google.com/webstore/devconsole (one-time $5 fee)
2. [ ] **New item** → upload **`dist/feedfree-1.5.0.zip`**
3. [ ] **Store listing**: copy the summary, description and category from `docs/store-listing.md`
4. [ ] **Graphics**: upload `store-assets/out/screenshot-1.png` … `screenshot-5.png` and
       `promo-tile.png` (the icon comes from the zip)
5. [ ] **Privacy practices**: copy the single purpose, permission justifications and data
       answers from `docs/store-listing.md`. Privacy policy URL:
       https://sandeep12a7.github.io/feedfree/privacy.html
6. [ ] **Submit for review**

## 3. After Chrome approves it

- [ ] Send Claude the Chrome Web Store link: it goes on the website as an **Add to Chrome** button
- [ ] Your Lemon Squeezy FeedFree product is no longer used; you can archive it there
- [ ] Keep `docs/support-replies.md` handy for emails

## When something breaks later

A site changes its layout and a feed comes back: tell Claude which site and page
(or follow `docs/fixing-selectors.md`), then bump the version, `npm run build`,
and upload the new zip in the developer dashboard.
