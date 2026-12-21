// First-run page, opened by the service worker on install.
(() => {
  document.getElementById("open-settings").addEventListener("click", () => globalThis.chrome?.runtime?.openOptionsPage());
})();
