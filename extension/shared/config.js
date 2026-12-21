// Store and seller details. Replace every REPLACE_ME before publishing;
// `npm run check-config` (and the build) fail while any are left.
(function (root) {
  const FEEDFREE_CONFIG = {
    PRICE: "$2.99",
    TRIAL_DAYS: 7,
    // Lemon Squeezy checkout link for the product (Products → Share)
    BUY_URL: "https://feedfree.lemonsqueezy.com/checkout/buy/6191f3fb-3e3f-49fd-a37e-2ee6757867e6",
    // Where customers find their key again (Lemon Squeezy's order lookup)
    MY_ORDERS_URL: "https://app.lemonsqueezy.com/my-orders",
    SUPPORT_EMAIL: "vaskurisandeep@gmail.com",
    // From the Lemon Squeezy dashboard. Keys from any other store or product are
    // refused, so a key bought for something else can't unlock FeedFree.
    // Numbers, e.g. 12345. While null the check is skipped (development only).
    LEMON_SQUEEZY_STORE_ID: 510141,
    LEMON_SQUEEZY_PRODUCT_ID: 1483505
  };
  root.FEEDFREE_CONFIG = FEEDFREE_CONFIG;
  if (typeof module !== "undefined") module.exports = FEEDFREE_CONFIG;
})(globalThis);
