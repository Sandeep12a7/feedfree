// First-run page, opened by the service worker on install.
(() => {
  const CONFIG = globalThis.FEEDFREE_CONFIG;
  const $ = (id) => document.getElementById(id);

  $("trial-text").textContent =
    `Your ${CONFIG.TRIAL_DAYS}-day free trial has started, with everything included. After that, FeedFree is ${CONFIG.PRICE} once: no subscription.`;
  $("buy").href = CONFIG.BUY_URL;
  $("buy").textContent = `Buy now for ${CONFIG.PRICE}`;
  $("open-settings").addEventListener("click", () => globalThis.chrome?.runtime?.openOptionsPage());
})();
