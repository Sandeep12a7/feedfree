// Runs background.js in a sandbox with a fake chrome API and checks the pause
// alarm follows the stored settings, including across a restart.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { fakeChrome, settle } = require("./helpers.js");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// Starts a fresh service worker on top of `api` (its storage persists between starts)
const startWorker = (
  api,
  fetch = async () => {
    throw new TypeError("no network in tests");
  }
) => {
  const sandbox = { chrome: api, console, fetch, URLSearchParams };
  sandbox.globalThis = sandbox;
  sandbox.importScripts = (...files) => files.forEach((f) => vm.runInContext(read(f), sandbox));
  vm.createContext(sandbox);
  vm.runInContext(read("background.js"), sandbox);
  return sandbox;
};
const FF = require("../shared/settings.js");
const CONFIG = require("../shared/config.js");
// What Lemon Squeezy returns for a key bought for this store and product
const ourMeta = { store_id: CONFIG.LEMON_SQUEEZY_STORE_ID, product_id: CONFIG.LEMON_SQUEEZY_PRODUCT_ID };

test("install writes default settings and starts the trial once", async () => {
  const api = fakeChrome();
  startWorker(api);
  const before = Date.now();
  for (const fn of api.runtime.onInstalled.listeners) await fn({ reason: "install" });
  assert.deepEqual(api.store().settings, FF.defaults());
  const started = api.store().trial.startedAt;
  assert.ok(started >= before && started <= Date.now());
  assert.ok(api.alarms.all().has("license-check"), "daily license check alarm");
  assert.deepEqual(api.tabs.opened, ["chrome-extension://test/welcome/welcome.html"], "welcome page on first install");
  // An update later must not restart the trial or reopen the welcome page
  for (const fn of api.runtime.onInstalled.listeners) await fn({ reason: "update" });
  assert.equal(api.store().trial.startedAt, started);
  assert.equal(api.tabs.opened.length, 1);
});

// Sends a message the way chrome.runtime.sendMessage would and waits for the reply
const ask = (api, message) =>
  new Promise((resolve) => {
    for (const fn of api.runtime.onMessage.listeners) fn(message, {}, resolve);
  });

test("activate message stores the license; deactivate removes it", async () => {
  const api = fakeChrome({ settings: FF.defaults() });
  const fetch = async (url) => ({
    status: 200,
    json: async () =>
      url.endsWith("/activate")
        ? { activated: true, license_key: { status: "active" }, instance: { id: "inst-1" }, meta: ourMeta }
        : { deactivated: true }
  });
  startWorker(api, fetch);
  const reply = await ask(api, { type: "license-activate", key: "KEY-1" });
  assert.equal(reply.ok, true);
  assert.equal(api.store().license.key, "KEY-1");
  assert.equal(api.store().license.instanceId, "inst-1");
  const off = await ask(api, { type: "license-deactivate" });
  assert.equal(off.ok, true);
  assert.equal(api.store().license, undefined);
});

test("a failed activation stores nothing", async () => {
  const api = fakeChrome({ settings: FF.defaults() });
  startWorker(api, async () => ({ status: 404, json: async () => ({ activated: false, error: "license_key not found." }) }));
  const reply = await ask(api, { type: "license-activate", key: "bad" });
  assert.equal(reply.ok, false);
  assert.equal(api.store().license, undefined);
});

test("the daily alarm re-checks a license only when due", async () => {
  let calls = 0;
  const fetch = async () => (
    calls++,
    { status: 200, json: async () => ({ valid: true, license_key: { status: "active" }, meta: ourMeta }) }
  );
  const fresh = { key: "K", instanceId: "i", status: "active", validatedAt: Date.now(), checkedAt: Date.now() };
  const api = fakeChrome({ settings: FF.defaults(), license: fresh });
  startWorker(api, fetch);
  await api.alarms.fire("license-check");
  await settle();
  assert.equal(calls, 0, "checked today: not due");
  await api.storage.local.set({ license: { ...fresh, validatedAt: Date.now() - 8 * 86_400_000, checkedAt: 0 } });
  await api.alarms.fire("license-check");
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls, 1);
  assert.ok(Date.now() - api.store().license.validatedAt < 1000);
});

test("pausing creates an alarm at the end time; resuming clears it", async () => {
  const api = fakeChrome({ settings: FF.defaults() });
  startWorker(api);
  const until = Date.now() + 15 * 60_000;
  await FF.update(api, (s) => ({ ...s, pausedUntil: until }));
  await settle();
  assert.equal(api.alarms.all().get("pause-end")?.when, until);
  await FF.update(api, FF.resume);
  await settle();
  assert.equal(api.alarms.all().has("pause-end"), false);
});

test("the alarm ending a pause hides feeds again", async () => {
  const api = fakeChrome({ settings: { ...FF.defaults(), pausedUntil: Date.now() - 10 } });
  startWorker(api);
  await api.alarms.fire("pause-end");
  await settle();
  assert.equal(api.store().settings.pausedUntil, 0);
});

test("an alarm that fires early doesn't end the pause; it's set again", async () => {
  const until = Date.now() + 60_000;
  const api = fakeChrome({ settings: { ...FF.defaults(), pausedUntil: until } });
  startWorker(api);
  await api.alarms.fire("pause-end");
  await settle();
  assert.equal(api.store().settings.pausedUntil, until);
  assert.equal(api.alarms.all().get("pause-end")?.when, until);
});

test("feed-avoided reports from many tabs at once are all counted", async () => {
  const api = fakeChrome({ settings: FF.defaults() });
  startWorker(api);
  for (let i = 0; i < 5; i++) for (const fn of api.runtime.onMessage.listeners) fn({ type: "feed-avoided" });
  for (const fn of api.runtime.onMessage.listeners) fn({ type: "something-else" });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(FF.countToday(api.store().stats), 5);
});

test("win messages count today's wins and start a streak", async () => {
  const api = fakeChrome({ settings: FF.defaults() });
  startWorker(api);
  for (let i = 0; i < 3; i++) for (const fn of api.runtime.onMessage.listeners) fn({ type: "win" });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(api.store().stats.wins, 3);
  assert.equal(api.store().stats.streak, 1);
});

test("after a browser restart: an expired pause ends, a running one keeps its alarm", async () => {
  const expired = fakeChrome({ settings: { ...FF.defaults(), pausedUntil: Date.now() - 1000 } });
  startWorker(expired);
  for (const fn of expired.runtime.onStartup.listeners) await fn();
  await settle();
  assert.equal(expired.store().settings.pausedUntil, 0);
  assert.equal(expired.alarms.all().has("pause-end"), false);

  const until = Date.now() + 5 * 60_000;
  const running = fakeChrome({ settings: { ...FF.defaults(), pausedUntil: until } });
  startWorker(running);
  for (const fn of running.runtime.onStartup.listeners) await fn();
  await settle();
  assert.equal(running.alarms.all().get("pause-end")?.when, until);
});
