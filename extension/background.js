// Service worker. Ends pauses on time and counts hidden feeds. Uses chrome.alarms,
// which survive the service worker being shut down and restarted (Chrome stops
// it when idle). FeedFree makes no network requests.
importScripts("shared/settings.js");

const FF = globalThis.FeedFree;
const PAUSE_ALARM = "pause-end";
// Left behind by versions before 1.5, when FeedFree had a trial and a paid license
const removeOldLicenseData = async () => {
  await chrome.storage.local.remove("license");
  await chrome.storage.local.remove("trial");
  await chrome.alarms.clear("license-check");
};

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
  await removeOldLicenseData();
  await endPauseIfDue();
  await syncPauseAlarm(await FF.load(chrome));
  // First install only (not updates): show the three-step welcome
  if (details.reason === "install") await chrome.tabs.create({ url: chrome.runtime.getURL("welcome/welcome.html") });
});

chrome.runtime.onStartup.addListener(async () => {
  await endPauseIfDue();
  await syncPauseAlarm(await FF.load(chrome));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === PAUSE_ALARM) endPauseIfDue();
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
  return false;
});
