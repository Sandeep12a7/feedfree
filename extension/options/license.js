// License section of the options page. The service worker does the network
// calls (see background.js); this page only shows the state and sends requests.
(async () => {
  const LIC = globalThis.FeedFreeLicense;
  const CONFIG = globalThis.FEEDFREE_CONFIG;
  const api = globalThis.chrome;
  const $ = (id) => document.getElementById(id);

  let { license, trial } = await api.storage.local.get(["license", "trial"]);

  $("license-buy").href = CONFIG.BUY_URL;
  $("license-buy").textContent = `Buy FeedFree for ${CONFIG.PRICE}`;
  $("license-orders").href = CONFIG.MY_ORDERS_URL;
  $("license-support").href = `mailto:${CONFIG.SUPPORT_EMAIL}`;
  $("license-support").textContent = CONFIG.SUPPORT_EMAIL;

  const say = (text, bad = false) => {
    $("license-message").textContent = text ?? "";
    $("license-message").classList.toggle("bad", bad);
  };

  const formatDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  const render = () => {
    const a = LIC.access(license, trial, CONFIG.TRIAL_DAYS);
    const active = license?.status === "active";
    $("license-active").hidden = !active;
    $("license-inactive").hidden = active;
    let text;
    if (a.reason === "licensed")
      text = `Active on this computer. Key ${LIC.maskKey(license.key)}, last checked ${formatDate(license.validatedAt)}.`;
    else if (a.reason === "check-needed")
      text = `Your license hasn't been checked since ${formatDate(license.validatedAt)}. Connect to the internet and click Check now; feeds are showing until then.`;
    else if (a.reason === "trial")
      text = `Free trial: ${a.daysLeft} day${a.daysLeft === 1 ? "" : "s"} left. Everything works during the trial.`;
    else if (a.reason === "license-invalid")
      text = "Your license is no longer active (it may have been refunded or deactivated). Feeds are showing again.";
    else text = "Your free trial has ended, so feeds are showing again. Enter a license key to keep hiding them.";
    $("license-status").textContent = text;
  };

  // Sends a request to the service worker with the button disabled meanwhile
  const request = async (button, message) => {
    button.disabled = true;
    say("Working…");
    const reply = await api.runtime.sendMessage(message).catch(() => null);
    button.disabled = false;
    say(reply?.message ?? "Something went wrong. Please try again.", !reply?.ok);
    return reply;
  };

  $("license-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const reply = await request($("license-activate"), { type: "license-activate", key: $("license-key").value });
    if (reply?.ok) $("license-key").value = "";
  });
  $("license-check").addEventListener("click", () => request($("license-check"), { type: "license-check" }));
  $("license-deactivate").addEventListener("click", () => {
    if (confirm("Deactivate FeedFree on this computer? You can enter the same key again later, here or on another computer.")) {
      request($("license-deactivate"), { type: "license-deactivate" });
    }
  });

  render();
  if (location.hash === "#license") $("license-key").focus();
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !(changes.license || changes.trial)) return;
    if (changes.license) license = changes.license.newValue;
    if (changes.trial) trial = changes.trial.newValue;
    render();
  });
})();
