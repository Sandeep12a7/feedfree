// Service worker. Ends pauses on time, counts hidden feeds, starts the trial and
// talks to Lemon Squeezy for licenses. Uses chrome.alarms, which survive the
// service worker being shut down and restarted (Chrome stops it when idle).
importScripts("shared/config.js", "shared/settings.js", "shared/license.js");

const FF = globalThis.FeedFree;
const LIC = globalThis.FeedFreeLicense;
const CONFIG = globalThis.FEEDFREE_CONFIG;
const PAUSE_ALARM = "pause-end";
const LICENSE_ALARM = "license-check";

// ------------------------------------------------------------ pause

// Make the alarm match the stored pause: one alarm at pausedUntil, or none
const syncPauseAlarm = async (settings) => {
  if (FF.isPaused(settings)) {
    await chrome.alarms.create(PAUSE_ALARM, { when: settings.pausedUntil });
  } else {
    await chrome.alarms.clear(PAUSE_ALARM);
  }
};

// A pause that ran out (alarm fired, or the browser was closed through it)
const endPauseIfDue = async () => {
  const settings = await FF.load(chrome);
  if (settings.pausedUntil === 0) return;
  if (!FF.isPaused(settings)) await FF.update(chrome, FF.resume);
  else await syncPauseAlarm(settings); // fired a moment early: set it again
};

// The popup only writes settings; this keeps the alarm in step with them
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.settings) return;
  const before = FF.normalize(changes.settings.oldValue);
  const after = FF.normalize(changes.settings.newValue);
  if (before.pausedUntil !== after.pausedUntil) syncPauseAlarm(after);
});

// ------------------------------------------------------------ license

// Re-validates an active license when it's due (about weekly). Offline is fine:
// the license keeps working for the grace period.
const checkLicenseIfDue = async ({ force = false } = {}) => {
  const { license } = await chrome.storage.local.get("license");
  if (!license || (!force && !LIC.isCheckDue(license))) return { ok: true };
  const result = await LIC.validate(fetch, CONFIG, license);
  await chrome.storage.local.set({ license: result.license });
  return result;
};

const ensureLicenseAlarm = () => chrome.alarms.create(LICENSE_ALARM, { periodInMinutes: 24 * 60, delayInMinutes: 1 });

// Requests from the options page and popup. Returns a promise of the reply.
const handleLicenseMessage = async (message) => {
  if (message.type === "license-activate") {
    const result = await LIC.activate(fetch, CONFIG, message.key);
    if (result.ok) await chrome.storage.local.set({ license: result.license });
    return { ok: result.ok, message: result.ok ? "Thank you! FeedFree is activated on this computer." : result.message };
  }
  if (message.type === "license-deactivate") {
    const { license } = await chrome.storage.local.get("license");
    if (!license) return { ok: true, message: "No license on this computer." };
    const result = await LIC.deactivate(fetch, license);
    await chrome.storage.local.remove("license");
    return result;
  }
  if (message.type === "license-check") {
    const result = await checkLicenseIfDue({ force: true });
    return {
      ok: result.ok,
      message: result.ok ? "Your license is active." : (result.message ?? "Couldn't reach Lemon Squeezy. Try again later.")
    };
  }
  return null;
};

// ------------------------------------------------------------ daily counter
// Content scripts report each feed page they hide. Counting happens here, one
// report at a time, so tabs reporting together can't lose counts. Only today's
// date and a number are stored, on this device.
// Wins (finished challenges, breathing, eye breaks, "I'm out") and the day streak
// are counted the same way.
let counting = Promise.resolve();
const updateStats = (change) => {
  counting = counting
    .then(async () => {
      const { stats } = await chrome.storage.local.get("stats");
      await chrome.storage.local.set({ stats: change(stats) });
    })
    .catch(() => {});
  return counting;
};
const countFeedAvoided = () => updateStats(FF.addOne);

// ------------------------------------------------------------ events

chrome.runtime.onInstalled.addListener(async (details) => {
  // Writes defaults on first install, and fills in new fields after an update
  await FF.save(chrome, await FF.load(chrome));
  const { trial } = await chrome.storage.local.get("trial");
  if (!trial) await chrome.storage.local.set({ trial: { startedAt: Date.now() } });
  await endPauseIfDue();
  await syncPauseAlarm(await FF.load(chrome));
  await ensureLicenseAlarm();
  // First install only (not updates): show the three-step welcome
  if (details.reason === "install") await chrome.tabs.create({ url: chrome.runtime.getURL("welcome/welcome.html") });
});

chrome.runtime.onStartup.addListener(async () => {
  await endPauseIfDue();
  await syncPauseAlarm(await FF.load(chrome));
  await ensureLicenseAlarm();
  await checkLicenseIfDue();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === PAUSE_ALARM) endPauseIfDue();
  if (alarm.name === LICENSE_ALARM) checkLicenseIfDue();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "feed-avoided") {
    countFeedAvoided();
    return false;
  }
  if (message?.type === "win") {
    updateStats(FF.addWin);
    return false;
  }
  if (typeof message?.type === "string" && message.type.startsWith("license-")) {
    handleLicenseMessage(message)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, message: "Something went wrong. Please try again." }));
    return true; // reply comes later
  }
  return false;
});
