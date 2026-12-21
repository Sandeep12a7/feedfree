(globalThis.FEEDFREE_SITES ??= []).push({
  id: "instagram",
  title: "Instagram",
  hosts: ["www.instagram.com"],
  feedPaths: [/^\/$/],
  // Shown by the optional intent prompt: places people usually come for
  quickLinks: [
    { label: "Messages", href: "/direct/inbox/" },
    { label: "Search", href: "/explore/search/" },
    { label: "Notifications", href: "/notifications/" }
  ],
  feed: {
    // The whole home column: Stories tray and its arrows, posts, the loading
    // spinner and suggestions. Hiding the column (not each part) keeps working
    // when Instagram renames the parts, and works in every language.
    // When logged out this column holds the login form; content.js skips
    // hiding whenever a password field is on the page.
    selectors: ["main"],
    quote: "inside"
  },
  hide: [],
  // Opening someone's story from a link or profile shows a quote instead.
  // Highlights (saved stories on a profile) stay viewable.
  blockPaths: [/^\/stories\/(?!highlights\/)/]
});
