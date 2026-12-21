# FeedFree: what's left before launch

Everything that can be done without your accounts, ID or payment details is
done. These steps need you. Do them roughly in order; each says how long it
takes.

## Done already

- [x] Extension finished: **`dist/feedfree-1.4.1.zip`** (store build, all checks pass)
- [x] Your Lemon Squeezy store, product and checkout link are built in; price **$2.99**
- [x] Website live: https://sandeep12a7.github.io/feedfree/ (home, privacy, terms, refunds)
- [x] Store screenshots, promo tile and product image: **`store-assets/out/`**
- [x] Store listing text: **`docs/store-listing.md`**

## 1. Lemon Squeezy: finish the product (5 min)

- [ ] Upload **`store-assets/out/lemon-squeezy-product.png`** under the product's **Media**
- [ ] Check **Generate license keys** is on, with **activation limit 3** and **unlimited** length
- [ ] Check the price is **$2.99**, single payment

## 2. Lemon Squeezy: activate your store (15 min, then a few days of review)

- [ ] Complete **identity verification** when the dashboard asks
- [ ] Add **payout details** (Settings → Payouts)
- [ ] When approved, switch **Test mode off**. Until then, real customers can't pay.

## 3. Test purchase and real-browser test (30–60 min)

1. [ ] With **Test mode on**, open your checkout:
       https://feedfree.lemonsqueezy.com/checkout/buy/6191f3fb-3e3f-49fd-a37e-2ee6757867e6
       and pay with card **4242 4242 4242 4242**, any future date, any CVC
2. [ ] You'll get an email with a **test license key**
3. [ ] Unzip `dist/feedfree-1.4.1.zip` into a new folder. In `chrome://extensions`, remove
       the old FeedFree, turn on Developer mode, **Load unpacked** the new folder
4. [ ] The welcome page should open. Go to FeedFree → **Settings → License**, paste the
       test key → **Activate**. Expect: "Thank you! FeedFree is activated on this computer."
5. [x] All six sites checked live (Facebook and LinkedIn confirmed October 2026)
6. [ ] Optional full pass: `docs/manual-test-checklist.md`

If activation says "That key is for a different product", tell Claude: the store or
product ID would need correcting (it's set to store 510141, product 1483505).

## 4. Chrome Web Store (1 hour, then review of a few days)

1. [ ] Register as a developer: https://chrome.google.com/webstore/devconsole (one-time $5)
2. [ ] **New item** → upload **`dist/feedfree-1.4.1.zip`**
3. [ ] **Store listing**: copy the summary, description and category from `docs/store-listing.md`
4. [ ] **Graphics**: upload `store-assets/out/screenshot-1.png` … `screenshot-5.png` and
       `promo-tile.png` (the icon comes from the zip)
5. [ ] **Privacy practices**: copy the single purpose, permission justifications and data
       answers from `docs/store-listing.md`. Privacy policy URL:
       https://sandeep12a7.github.io/feedfree/privacy.html
6. [ ] **Submit for review**

## 5. After Chrome approves it

- [ ] Send Claude the Chrome Web Store link: it goes on the website as an **Add to Chrome** button
- [ ] Make sure Lemon Squeezy **Test mode is off**
- [ ] Keep `docs/support-replies.md` handy for customer emails

## When something breaks later

A site changes its layout and a feed comes back: tell Claude which site and page
(or follow `docs/fixing-selectors.md`), then bump the version, `npm run build`,
and upload the new zip in the developer dashboard.
