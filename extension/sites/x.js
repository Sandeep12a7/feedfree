(globalThis.FEEDFREE_SITES ??= []).push({
  id: "x",
  title: "X",
  hosts: ["x.com"],
  feedPaths: [/^\/home\/?$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Messages", href: "/messages" },
    { label: "Notifications", href: "/notifications" },
    { label: "Search", href: "/explore" }
  ],
  feed: {
    // The For you / Following timeline in the middle column
    selectors: ['div[data-testid="primaryColumn"] section[role="region"]'],
    quote: "before"
  },
  hide: [
    {
      what: "Trending panel in the right column",
      where: "everywhere",
      selectors: ['div[data-testid="sidebarColumn"] section:has([data-testid="trend"])']
    },
    {
      what: "Today's News panel in the right column",
      where: "everywhere",
      selectors: ['div:has(> div[data-testid="news_sidebar"])']
    }
  ]
});
