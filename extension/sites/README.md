# Site rules

One file per site. Each file adds one entry to `FEEDFREE_SITES`. These are
plain JavaScript (not JSON) so they load instantly with the content script and
the feed never flashes before the rules arrive.

```js
{
  id: "reddit",                 // stable id, used in settings
  title: "Reddit",              // shown in the popup
  hosts: ["www.reddit.com"],    // must also be listed in manifest.json
  feedPaths: [/^\/$/],          // pages whose main feed is hidden
  feed: {
    selectors: ["shreddit-feed"],  // the main feed; first match gets the quote
    quote: "before",               // "before": quote goes just above the feed
                                   // "inside": hide everything inside the
                                   //           element and put the quote in it
    items: "[aria-posinset]"       // optional: when the list has no hook but
                                   // each post does. The list is found from the
                                   // posts; posts and what follows them are
                                   // hidden, what comes before (composer) stays
  },
  hide: [                       // other distracting parts
    { what: "Gallery carousels", where: "everywhere", selectors: ["shreddit-gallery-carousel"] }
    // where: "feed" = only on feedPaths, "everywhere" = every page of the site
  ],
  blockPaths: []                // optional: whole page replaced by a quote
}
```

Rules every selector must follow:

- Hide with CSS only. Nothing reads or changes page content.
- If a selector stops matching, nothing is hidden: the site must stay usable.
- Prefer stable hooks: custom tag names, `data-testid`, `role`, `id`.
  Avoid generated class names (`x1hc1fzr`) and text in a specific language.
- Path patterns must end with `$` or `(\/|$)` so `/r/all` doesn't also match
  `/r/allergies`. `tests/sites.test.js` checks the examples.

See `docs/fixing-selectors.md` for how to fix a broken one.
