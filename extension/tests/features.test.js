// Phase 2 logic: schedule, never-hide pages, quotes, backup and the daily counter.
const test = require("node:test");
const assert = require("node:assert/strict");
const FF = require("../shared/settings.js");

// Local-time dates, since the schedule and counter use the user's own clock.
// 2026-10-26 is a Monday.
const at = (day, hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2026, 9, 25 + day, h, m); // day 0 = Sunday 25 Oct
};
const MON = 1,
  FRI = 5,
  SAT = 6,
  SUN = 0;

// ------------------------------------------------------------ schedule

test("schedule off: always inside", () => {
  assert.equal(FF.inSchedule(FF.defaults().schedule, at(SUN, "03:00")), true);
});

test("daytime schedule: weekdays 09:00 to 18:00", () => {
  const s = { enabled: true, days: [1, 2, 3, 4, 5], start: "09:00", end: "18:00" };
  assert.equal(FF.inSchedule(s, at(MON, "08:59")), false);
  assert.equal(FF.inSchedule(s, at(MON, "09:00")), true, "start is inclusive");
  assert.equal(FF.inSchedule(s, at(MON, "17:59")), true);
  assert.equal(FF.inSchedule(s, at(MON, "18:00")), false, "end is exclusive");
  assert.equal(FF.inSchedule(s, at(SAT, "12:00")), false, "weekend not chosen");
});

test("overnight schedule: early hours belong to the day it started", () => {
  const s = { enabled: true, days: [FRI], start: "22:00", end: "06:00" };
  assert.equal(FF.inSchedule(s, at(FRI, "23:30")), true);
  assert.equal(FF.inSchedule(s, at(SAT, "05:59")), true, "Friday night runs into Saturday morning");
  assert.equal(FF.inSchedule(s, at(SAT, "06:00")), false);
  assert.equal(FF.inSchedule(s, at(SAT, "23:00")), false, "Saturday not chosen");
  assert.equal(FF.inSchedule(s, at(FRI, "05:00")), false, "Thursday night not chosen");
});

test("start equal to end means all day on chosen days; no days means never", () => {
  assert.equal(FF.inSchedule({ enabled: true, days: [MON], start: "00:00", end: "00:00" }, at(MON, "13:00")), true);
  assert.equal(FF.inSchedule({ enabled: true, days: [], start: "09:00", end: "18:00" }, at(MON, "10:00")), false);
});

test("isHidingOn respects the schedule", () => {
  const s = FF.normalize({ schedule: { enabled: true, days: [MON], start: "09:00", end: "10:00" } });
  assert.equal(FF.isHidingOn(s, "youtube", at(MON, "09:30").getTime()), true);
  assert.equal(FF.isHidingOn(s, "youtube", at(MON, "11:00").getTime()), false);
});

test("normalize rejects bad schedule values", () => {
  const s = FF.normalize({ schedule: { enabled: true, days: [1, 1, 9, -1, "2", 3], start: "25:00", end: "7:5" } });
  assert.deepEqual(s.schedule.days, [1, 3]);
  assert.equal(s.schedule.start, "09:00");
  assert.equal(s.schedule.end, "18:00");
});

// ------------------------------------------------------------ never hide

test("addresses are tidied into host/path", () => {
  assert.equal(FF.normalizePlace("https://www.Reddit.com/r/LearnProgramming/?sort=new#top"), "reddit.com/r/learnprogramming");
  assert.equal(FF.normalizePlace("youtube.com/@SomeChannel/"), "youtube.com/@somechannel");
  assert.equal(FF.normalizePlace("not a site"), null);
  assert.equal(FF.normalizePlace("/r/foo"), null);
});

test("a never-hide place covers itself and pages under it, nothing else", () => {
  const s = FF.normalize({ neverHide: ["reddit.com/r/learnprogramming", "youtube.com/@chan"] });
  assert.equal(FF.isNeverHide(s, "www.reddit.com", "/r/learnprogramming/"), true);
  assert.equal(FF.isNeverHide(s, "old.reddit.com", "/r/learnprogramming"), false, "old.reddit is a different host");
  assert.equal(FF.isNeverHide(s, "www.reddit.com", "/r/learnprogramming/comments/abc/x"), true);
  assert.equal(FF.isNeverHide(s, "www.reddit.com", "/r/learnprogrammingmemes"), false);
  assert.equal(FF.isNeverHide(s, "www.youtube.com", "/@Chan/videos"), true);
  assert.equal(FF.isNeverHide(s, "www.youtube.com", "/"), false);
});

test("normalize drops invalid and duplicate never-hide entries", () => {
  const s = FF.normalize({ neverHide: ["reddit.com/r/a", "https://www.reddit.com/r/a/", "nope", 42] });
  assert.deepEqual(s.neverHide, ["reddit.com/r/a"]);
});

// ------------------------------------------------------------ quotes

const builtins = [
  { id: 1, category: "time", text: "A", source: "" },
  { id: 2, category: "calm", text: "B", source: "" },
  { id: 3, category: "calm", text: "C", source: "" }
];

test("quote pool follows built-in switch, categories and custom quotes", () => {
  let s = FF.normalize({ customQuotes: [{ id: "x", text: "Mine", source: "Me" }] });
  assert.deepEqual(
    FF.availableQuotes(s, builtins).map((q) => q.key),
    ["b1", "b2", "b3", "cx"]
  );
  s = FF.normalize({ ...s, quoteCategories: { calm: false } });
  assert.deepEqual(
    FF.availableQuotes(s, builtins).map((q) => q.key),
    ["b1", "cx"]
  );
  s = FF.normalize({ ...s, builtinQuotes: false });
  assert.deepEqual(
    FF.availableQuotes(s, builtins).map((q) => q.key),
    ["cx"]
  );
});

test("another quote never repeats the current one when there's a choice", () => {
  const pool = FF.availableQuotes(FF.defaults(), builtins);
  for (let i = 0; i < 50; i++) assert.notEqual(FF.pickQuote(pool, "b2").key, "b2");
  assert.equal(FF.pickQuote([pool[0]], pool[0].key).key, pool[0].key, "only one quote: keep it");
  assert.equal(FF.pickQuote([]), null);
});

test("custom quotes are trimmed, capped and blank ones dropped", () => {
  const s = FF.normalize({ customQuotes: [{ text: "  hi  ", source: " me " }, { text: "   " }, { text: "x".repeat(500) }, "junk"] });
  assert.equal(s.customQuotes.length, 2);
  assert.equal(s.customQuotes[0].text, "hi");
  assert.equal(s.customQuotes[0].source, "me");
  assert.equal(s.customQuotes[1].text.length, 300);
});

// ------------------------------------------------------------ backup

test("export then import gives the same settings, without an active pause", () => {
  const s = FF.normalize({
    sites: { reddit: false },
    pausedUntil: Date.now() + 60_000,
    intentMode: true,
    neverHide: ["reddit.com/r/a"],
    customQuotes: [{ id: "a", text: "Q", source: "" }],
    schedule: { enabled: true, days: [2], start: "08:00", end: "12:00" }
  });
  const back = FF.importText(FF.exportText(s));
  assert.deepEqual(back, { ...s, pausedUntil: 0 });
});

test("import rejects files that aren't FeedFree backups", () => {
  assert.throws(() => FF.importText("not json"), /isn't valid JSON/);
  assert.throws(() => FF.importText('{"foo":1}'), /isn't a FeedFree backup/);
  assert.throws(() => FF.importText('{"app":"FeedFree"}'), /isn't a FeedFree backup/);
});

test("import repairs bad values instead of failing", () => {
  const s = FF.importText(JSON.stringify({ app: "FeedFree", settings: { enabled: "maybe", neverHide: ["ok.com", "bad"] } }));
  assert.equal(s.enabled, true);
  assert.deepEqual(s.neverHide, ["ok.com"]);
});

// ------------------------------------------------------------ problem report

test("report link carries only the site and version", () => {
  const link = FF.reportLink("help@example.com", "Reddit", "0.5.0");
  assert.ok(link.startsWith("mailto:help@example.com?subject="));
  const params = new URLSearchParams(link.split("?")[1]);
  assert.equal(params.get("subject"), "FeedFree 0.5.0: something looks broken on Reddit");
  const body = params.get("body");
  assert.match(body, /^Site: Reddit\nFeedFree version: 0\.5\.0\n/);
  assert.doesNotMatch(body, /http|Mozilla|Chrome\//, "no addresses or browser details");
});

// ------------------------------------------------------------ counter

test("daily counter adds up and resets on a new local day", () => {
  const mon = at(MON, "23:59");
  const tue = at(MON + 1, "00:01");
  let stats = FF.addOne(undefined, mon);
  stats = FF.addOne(stats, mon);
  assert.equal(FF.countToday(stats, mon), 2);
  assert.equal(FF.countToday(stats, tue), 0, "a new day starts at zero");
  const next = FF.addOne(stats, tue);
  assert.equal(next.date, FF.dayKey(tue));
  assert.equal(next.count, 1);
});
