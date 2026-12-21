const test = require("node:test");
const assert = require("node:assert/strict");
const FF = require("../shared/settings.js");
const { fakeChrome } = require("./helpers.js");

const NOW = Date.UTC(2026, 9, 29, 12, 0, 0);

test("defaults hide feeds on every site", () => {
  const s = FF.defaults();
  assert.equal(s.enabled, true);
  for (const id of FF.SITE_IDS) assert.equal(FF.isHidingOn(s, id, NOW), true);
});

test("normalize repairs missing and malformed fields", () => {
  assert.deepEqual(FF.normalize(null), FF.defaults());
  assert.deepEqual(FF.normalize("junk"), FF.defaults());
  const s = FF.normalize({ enabled: "yes", sites: { youtube: false, reddit: 1, myspace: false }, pausedUntil: -5, showQuotes: false });
  assert.equal(s.enabled, true, "non-boolean enabled falls back to default");
  assert.equal(s.sites.youtube, false);
  assert.equal(s.sites.reddit, true, "non-boolean site value falls back to default");
  assert.equal("myspace" in s.sites, false, "unknown sites are dropped");
  assert.equal(s.pausedUntil, 0);
  assert.equal(s.showQuotes, false);
});

test("master switch off stops hiding everywhere", () => {
  const s = { ...FF.defaults(), enabled: false };
  for (const id of FF.SITE_IDS) assert.equal(FF.isHidingOn(s, id, NOW), false);
});

test("a site switched off is the only one not hidden", () => {
  const s = FF.normalize({ sites: { reddit: false } });
  assert.equal(FF.isHidingOn(s, "reddit", NOW), false);
  assert.equal(FF.isHidingOn(s, "youtube", NOW), true);
});

test("pause shows feeds until the moment it ends", () => {
  const s = FF.pauseFor(FF.defaults(), 15, NOW);
  assert.equal(s.pausedUntil, NOW + 15 * 60_000);
  assert.equal(FF.isHidingOn(s, "youtube", NOW + 14 * 60_000), false);
  assert.equal(FF.isHidingOn(s, "youtube", NOW + 15 * 60_000), true, "hidden again exactly at the end");
  assert.equal(FF.isPaused(FF.resume(s), NOW), false);
});

test("countdown formatting", () => {
  assert.equal(FF.formatRemaining(5 * 60_000), "5:00");
  assert.equal(FF.formatRemaining(61_500), "1:02", "rounds up so it never shows 0:00 early");
  assert.equal(FF.formatRemaining(-1000), "0:00");
});

test("update runs changes one at a time so none are lost", async () => {
  const api = fakeChrome();
  await Promise.all([
    FF.update(api, (s) => ({ ...s, sites: { ...s.sites, youtube: false } })),
    FF.update(api, (s) => ({ ...s, sites: { ...s.sites, reddit: false } })),
    FF.update(api, (s) => ({ ...s, showQuotes: false }))
  ]);
  const saved = await FF.load(api);
  assert.equal(saved.sites.youtube, false);
  assert.equal(saved.sites.reddit, false);
  assert.equal(saved.showQuotes, false);
});
