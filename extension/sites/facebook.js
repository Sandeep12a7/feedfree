(globalThis.FEEDFREE_SITES ??= []).push({
  id: "facebook",
  title: "Facebook",
  hosts: ["www.facebook.com"],
  feedPaths: [/^\/$/, /^\/home\.php$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Messages", href: "/messages/" },
    { label: "Notifications", href: "/notifications/" },
    { label: "Events", href: "/events/" }
  ],
  feed: {
    // An older layout marked the post list role="feed"
    selectors: ['div[role="main"] div[role="feed"]'],
    // The current layout (confirmed working live, October 2026) has no hook on the list,
    // but numbers each post with aria-posinset. content.js finds the list from
    // the posts and hides the posts and what follows them, keeping the
    // "What's on your mind?" box and stories above them.
    items: 'div[role="main"] [aria-posinset]',
    quote: "before"
  },
  hide: []
});
