(globalThis.FEEDFREE_SITES ??= []).push({
  id: "linkedin",
  title: "LinkedIn",
  hosts: ["www.linkedin.com"],
  feedPaths: [/^\/feed\/?$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Messages", href: "/messaging/" },
    { label: "Notifications", href: "/notifications/" },
    { label: "Jobs", href: "/jobs/" }
  ],
  feed: {
    // The post list on /feed. LinkedIn has shipped two layouts; one selector each.
    // Confirmed working on the live site, October 2026.
    selectors: ["main .scaffold-finite-scroll", "div[componentkey^='container-update-list_mainFeed']"],
    quote: "before"
  },
  hide: [
    {
      what: "LinkedIn News panel in the right column",
      where: "feed",
      selectors: ["#feed-news-module"]
    }
  ]
});
