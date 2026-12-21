// Contact details shown in FeedFree. Replace every REPLACE_ME before publishing;
// `npm run check-config` (and the build) fail while any are left.
(function (root) {
  const FEEDFREE_CONFIG = {
    // Where problem reports go (Settings → "Something looks broken?")
    SUPPORT_EMAIL: "vaskurisandeep@gmail.com",
    WEBSITE: "https://sandeep12a7.github.io/feedfree/"
  };
  root.FEEDFREE_CONFIG = FEEDFREE_CONFIG;
  if (typeof module !== "undefined") module.exports = FEEDFREE_CONFIG;
})(globalThis);
