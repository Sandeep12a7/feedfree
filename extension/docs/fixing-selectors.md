# Fixing a broken selector in under 10 minutes

Sites change their markup without warning. When a feed (or a panel) comes back,
the CSS selector in `sites/<site>.js` no longer matches. Nothing breaks: the site
just shows the part again. Here's how to fix it.

## 1. Find which rule broke (1 minute)

Open the site file, for example `sites/x.js`. Each part has a comment saying what
it hides:

- the **main feed** is `feed.selectors`
- **other parts** (Shorts button, Trending, news panels…) are in `hide`, each
  with a `what` label

If the whole feed came back, it's `feed.selectors`. If one panel came back, find
its `what`.

## 2. Inspect the element (3 minutes)

1. On the page, right-click the thing that should be hidden → **Inspect**.
2. In the Elements panel, move up the tree with the ← key or by clicking parents
   until the highlighted box covers **exactly** the part to hide. Not more: the
   search box, composer or menu must stay outside it.
3. Look for a **stable hook** on that element or a close parent. Best first:

   | Good (rarely changes)                           | Avoid (changes often)                        |
   | ----------------------------------------------- | -------------------------------------------- |
   | custom tag names: `ytd-browse`, `shreddit-feed` | generated classes: `x1hc1fzr`, `css-1dbjc4n` |
   | `data-testid="primaryColumn"`                   | position: `div:nth-child(3)`                 |
   | `role="feed"`, `role="main"`                    | visible text, which changes by language      |
   | `id="feed-news-module"`                         | `aria-label` text, for the same reason       |

4. If the element itself has no hook, describe it from a parent that has one:
   `div[data-testid="primaryColumn"] section[role="region"]`, or by what it
   contains: `section:has([data-testid="trend"])`.

## 3. Test the selector in the console (2 minutes)

In DevTools → **Console** on that page:

```js
document.querySelectorAll("YOUR SELECTOR").length;
```

- `1` (or the number you expect): good.
- `0`: it doesn't match; try again.
- many more than expected: too broad; it would hide other things too.

Then preview the hiding without changing any files:

```js
document.querySelectorAll("YOUR SELECTOR").forEach((el) => (el.style.outline = "3px solid red"));
```

Everything outlined in red is what FeedFree would hide. Make sure the search box,
composer, menus and messages are **not** outlined.

## 4. Update the rule (1 minute)

Add the new selector to the list. Keep the old one: sites sometimes roll changes
out to only some users, so both layouts may be live at once.

```js
feed: {
  // The For you / Following timeline in the middle column
  selectors: [
    'div[data-testid="primaryColumn"] section[role="region"]',
    'main div[data-testid="timeline"]' // new layout, Nov 2026
  ],
  quote: "before"
}
```

Rules every selector must follow (the tests check some of these):

- no `{`, `}` or `;` (selectors go straight into a stylesheet)
- if you change `feedPaths`, end each pattern with `$` so `/r/all` doesn't also
  match `/r/allergies`, and add the page to the cases in `tests/sites.test.js`

## 5. Check and ship (2 minutes)

1. `npm run check`: lint, format and tests must pass.
2. `chrome://extensions` → **reload ↻** on FeedFree → reload the site's tab:
   the part is hidden, and that site's block in `docs/manual-test-checklist.md`
   still passes (especially search, messages and logged out).
3. Bump `version` in `manifest.json`, commit, build and upload.

## If the page structure is hard to target

Hide a bigger container and put the quote inside it, the way Instagram's rule
hides all of `main` (`quote: "inside"`). That's more robust, but only use it when
the container holds nothing people need. FeedFree doesn't hide the feed (or
its container) on a page with a password field, so a logged-out login form
inside the container stays usable.
