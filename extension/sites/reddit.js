(globalThis.FEEDFREE_SITES ??= []).push({
  id: "reddit",
  title: "Reddit",
  hosts: ["www.reddit.com", "old.reddit.com"],
  // Home, its sort tabs, r/all and r/popular. Ordinary subreddits stay visible:
  // every pattern ends at $ so /r/all doesn't also match /r/allergies.
  feedPaths: [/^\/$/, /^\/(best|hot|new|top|rising)\/?$/, /^\/r\/(all|popular)(\/(best|hot|new|top|rising))?\/?$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Inbox", href: "/message/inbox/" },
    { label: "Saved", href: "/user/me/saved/" },
    { label: "Search", href: "/search/" }
  ],
  feed: {
    // New Reddit's post list, and old Reddit's
    selectors: ["shreddit-feed", "#siteTable"],
    quote: "before"
  },
  hide: [
    {
      what: "Gallery carousels on the home page",
      where: "feed",
      selectors: ["shreddit-gallery-carousel"]
    },
    {
      what: "Recently viewed posts in the sidebar",
      where: "everywhere",
      selectors: ["recent-posts"]
    }
  ]
});
