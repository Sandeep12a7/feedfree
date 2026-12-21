// Toolbar popup. Writes settings to storage; content scripts and the service
// worker pick them up from there.
(async () => {
  const FF = globalThis.FeedFree;
  const api = globalThis.chrome;
  const $ = (id) => document.getElementById(id);

  let settings = await FF.load(api);
  const change = async (fn) => {
    settings = await FF.update(api, fn);
    render();
  };

  // ------------------------------------------------------------ build

  const siteList = $("sites");
  const siteBoxes = {};
  for (const site of globalThis.FEEDFREE_SITES) {
    const li = document.createElement("li");
    const label = document.createElement("label");
    label.className = "item";
    label.htmlFor = `site-${site.id}`;
    const name = document.createElement("span");
    name.textContent = site.title;
    const box = document.createElement("input");
    box.type = "checkbox";
    box.id = `site-${site.id}`;
    box.addEventListener("change", () => change((s) => ({ ...s, sites: { ...s.sites, [site.id]: box.checked } })));
    label.append(name, box);
    li.append(label);
    siteList.append(li);
    siteBoxes[site.id] = box;
  }

  $("enabled").addEventListener("change", (e) => change((s) => ({ ...s, enabled: e.target.checked })));
  // Mindful pause: with the setting on, a 10-second breath before feeds come back.
  // The urge to check usually passes in that time; closing the popup cancels.
  const BREATH_SECONDS = 10;
  let breathTimer = null;
  const stopBreath = () => {
    clearInterval(breathTimer);
    breathTimer = null;
    $("breath").hidden = true;
    renderStatus();
  };
  const startPause = (minutes) => {
    if (!settings.pauseDelay) return change((s) => FF.pauseFor(s, minutes));
    let left = BREATH_SECONDS;
    $("breath").hidden = false;
    $("pause-buttons").hidden = true;
    const tick = () => ($("breath-text").textContent = `Take a breath… ${left}`);
    tick();
    breathTimer = setInterval(() => {
      left -= 1;
      if (left > 0) return tick();
      stopBreath();
      change((s) => FF.pauseFor(s, minutes));
    }, 1000);
  };
  $("breath-cancel").addEventListener("click", stopBreath);
  for (const button of $("pause-buttons").querySelectorAll("button")) {
    button.addEventListener("click", () => startPause(Number(button.dataset.minutes)));
  }
  $("resume").addEventListener("click", () => change(FF.resume));
  $("settings").addEventListener("click", () => {
    api.runtime.openOptionsPage();
    window.close();
  });

  // ------------------------------------------------------------ counter

  const renderWeek = (stats) => {
    const days = FF.weekSeries(stats);
    const max = Math.max(1, ...days.map((d) => d.count));
    $("week").replaceChildren(
      ...days.map((d) => {
        const day = document.createElement("div");
        day.className = `day${d.count ? " has" : ""}${d.today ? " today" : ""}`;
        day.title = `${d.key}: ${d.count} dodged, ${d.wins} wins`;
        const bar = document.createElement("span");
        bar.className = "bar";
        bar.style.height = `${Math.round((d.count / max) * 30)}px`;
        day.append(bar, d.letter);
        return day;
      })
    );
    $("week").setAttribute("aria-label", `Feeds dodged, last 7 days: ${days.map((d) => d.count).join(", ")}`);
  };

  const renderCount = (stats) => {
    renderWeek(stats);
    const n = FF.countToday(stats);
    const streak = FF.currentStreak(stats);
    const dodged = n === 0 ? "No feeds dodged yet today" : `${n} feed${n === 1 ? "" : "s"} dodged today`;
    $("count").textContent = streak > 0 ? `🔥 ${streak}-day streak · ${dodged}` : dodged;
  };
  renderCount((await api.storage.local.get("stats")).stats);

  // ------------------------------------------------------------ trial and license

  const LIC = globalThis.FeedFreeLicense;
  const CONFIG = globalThis.FEEDFREE_CONFIG;
  let { license, trial } = await api.storage.local.get(["license", "trial"]);
  const currentAccess = () => LIC.access(license, trial, CONFIG.TRIAL_DAYS);

  const openLicensePage = () => {
    api.tabs.create({ url: api.runtime.getURL("options/options.html#license") });
    window.close();
  };
  $("buy").textContent = `Buy for ${CONFIG.PRICE}`;
  $("buy").href = CONFIG.BUY_URL;
  $("have-key").addEventListener("click", openLicensePage);
  $("trial-buy").href = CONFIG.BUY_URL;
  $("trial-buy").textContent = `Buy for ${CONFIG.PRICE}`;
  $("check-now").addEventListener("click", async () => {
    $("check-now").disabled = true;
    const reply = await api.runtime.sendMessage({ type: "license-check" }).catch(() => null);
    $("check-now").disabled = false;
    if (!reply?.ok) $("notice-text").textContent = reply?.message ?? "Still couldn't reach Lemon Squeezy.";
  });

  // Shown only in the popup and options page, never on the sites themselves
  const renderLicense = () => {
    const a = currentAccess();
    $("trial-note").hidden = a.reason !== "trial";
    if (a.reason === "trial") $("trial-days").textContent = `${a.daysLeft} day${a.daysLeft === 1 ? "" : "s"} left`;
    const blocked = !a.allowed;
    $("notice").hidden = !blocked;
    $("check-now").hidden = a.reason !== "check-needed";
    $("buy").hidden = $("have-key").hidden = a.reason === "check-needed";
    if (a.reason === "trial-ended") $("notice-text").textContent = "Your free trial has ended, so feeds are showing again.";
    if (a.reason === "license-invalid") $("notice-text").textContent = "Your license is no longer active, so feeds are showing again.";
    if (a.reason === "check-needed")
      $("notice-text").textContent =
        "FeedFree hasn't been able to check your license for a month. Connect to the internet and check again.";
    document.body.classList.toggle("blocked", blocked);
    // Keeps the popup under Chrome's 600px limit while a notice is showing
    $("week").hidden = blocked;
  };

  // ------------------------------------------------------------ render

  const status = $("status");
  let lastStatus = "";

  const renderStatus = () => {
    const paused = FF.isPaused(settings);
    let html;
    if (!currentAccess().allowed) html = "Feeds are showing.";
    else if (!settings.enabled) html = "FeedFree is off. Feeds show everywhere.";
    else if (paused) html = `Feeds are showing. Hidden again in <strong>${FF.formatRemaining(settings.pausedUntil - Date.now())}</strong>`;
    else if (!FF.inSchedule(settings.schedule, new Date())) html = "Outside your hiding hours. Feeds show for now.";
    else html = "Feeds are hidden.";
    // Rewriting the live region every second would make screen readers chatter;
    // only announce when the sentence itself changes, not each tick
    const sentence = html.replace(/<strong>.*<\/strong>/, "");
    if (sentence !== lastStatus) {
      lastStatus = sentence;
      status.setAttribute("aria-live", "polite");
    } else {
      status.setAttribute("aria-live", "off");
    }
    status.innerHTML = html;
    $("resume").hidden = !paused || !settings.enabled;
    $("pause-buttons").hidden = paused || !settings.enabled || breathTimer != null;
  };

  const render = () => {
    $("enabled").checked = settings.enabled;
    document.body.classList.toggle("off", !settings.enabled);
    for (const [id, box] of Object.entries(siteBoxes)) {
      box.checked = settings.sites[id] !== false;
      box.disabled = !settings.enabled;
    }
    renderLicense();
    renderStatus();
  };

  render();
  // Countdown, and catching the moment the service worker ends the pause
  setInterval(renderStatus, 1000);
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.settings) {
      settings = FF.normalize(changes.settings.newValue);
      render();
    }
    if (changes.stats) renderCount(changes.stats.newValue);
    if (changes.license || changes.trial) {
      if (changes.license) license = changes.license.newValue;
      if (changes.trial) trial = changes.trial.newValue;
      render();
    }
  });
})();
