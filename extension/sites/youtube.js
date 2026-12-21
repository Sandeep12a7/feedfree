(globalThis.FEEDFREE_SITES ??= []).push({
  id: "youtube",
  title: "YouTube",
  hosts: ["www.youtube.com"],
  // Home page only. Subscriptions, search, channels and videos stay as they are.
  feedPaths: [/^\/$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Subscriptions", href: "/feed/subscriptions" },
    { label: "Watch later", href: "/playlist?list=WL" },
    { label: "History", href: "/feed/history" }
  ],
  feed: {
    // The home page grid of recommended videos
    selectors: ['ytd-browse[page-subtype="home"]'],
    quote: "before"
  },
  hide: [
    {
      what: "Shorts button in the side menu",
      where: "everywhere",
      selectors: [
        // By the English title, and by the link (any language) where YouTube gives it one
        'ytd-guide-entry-renderer:has(a[title="Shorts"])',
        'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
        'ytd-guide-entry-renderer:has(a[href^="/shorts"])',
        'ytd-mini-guide-entry-renderer:has(a[href^="/shorts"])'
      ]
    },
    {
      what: "Shorts shelves in search results and on channel pages",
      where: "everywhere",
      selectors: ["ytd-reel-shelf-renderer", "ytd-rich-shelf-renderer[is-shorts]"]
    },
    {
      what: "Suggested videos beside a video",
      where: "everywhere",
      selectors: ["ytd-watch-next-secondary-results-renderer"]
    },
    {
      what: "Suggestions shown when a video ends",
      where: "everywhere",
      selectors: [".ytp-endscreen-content", ".ytp-fullscreen-grid"]
    }
  ]
});
