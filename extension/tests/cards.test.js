// Cards: the built-in content, the deck, picking without quick repeats,
// favourites, and wins with day streaks.
const test = require("node:test");
const assert = require("node:assert/strict");
const FF = require("../shared/settings.js");
require("../shared/quotes.js");

const QUOTES = globalThis.FEEDFREE_QUOTES;
const CHALLENGES = globalThis.FEEDFREE_CHALLENGES;
const DATA = { quotes: QUOTES, challenges: CHALLENGES };

// ------------------------------------------------------------ content

test("built-in quotes: unique ids, an author on every one, known categories", () => {
  const ids = QUOTES.map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate quote id");
  for (const q of QUOTES) {
    assert.ok(q.text.trim() && q.text.length <= 170, `quote ${q.id} text length`);
    assert.ok(q.source && q.source.trim(), `quote ${q.id} needs an author`);
    assert.ok(FF.QUOTE_CATEGORIES.includes(q.category), `quote ${q.id} category ${q.category}`);
  }
  assert.ok(QUOTES.length >= 90, `expected at least 90 quotes, have ${QUOTES.length}`);
});

test("challenges: unique ids, a label on every one", () => {
  const ids = CHALLENGES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const c of CHALLENGES) assert.ok(c.text.trim() && c.source.trim(), `challenge ${c.id}`);
  assert.ok(CHALLENGES.length >= 20);
});

// ------------------------------------------------------------ settings

test("new settings have safe defaults and repair bad values", () => {
  const d = FF.defaults();
  assert.deepEqual(d.cardKinds, { quote: true, challenge: true, breathe: true, eyes: true });
  assert.equal(d.motion, true);
  assert.deepEqual(d.favorites, []);
  const s = FF.normalize({ cardKinds: { quote: false, bogus: true, eyes: "no" }, motion: 0, favorites: ["b12", "b12", "x1", 5, "cabc"] });
  assert.equal(s.cardKinds.quote, false);
  assert.equal(s.cardKinds.eyes, true, "non-boolean falls back");
  assert.equal("bogus" in s.cardKinds, false);
  assert.equal(s.motion, true);
  assert.deepEqual(s.favorites, ["b12", "cabc"], "duplicates and bad keys dropped");
});

test("toggling a favourite adds then removes it", () => {
  let s = FF.defaults();
  s = FF.toggleFavorite(s, "b12");
  assert.deepEqual(s.favorites, ["b12"]);
  s = FF.toggleFavorite(s, "b12");
  assert.deepEqual(s.favorites, []);
});

// ------------------------------------------------------------ deck

test("deck follows the card kinds the user picked", () => {
  const all = FF.buildDeck(FF.defaults(), DATA);
  const kinds = new Set(all.map((c) => c.kind));
  assert.deepEqual([...kinds].sort(), ["breathe", "challenge", "eyes", "quote"]);
  assert.equal(all.filter((c) => c.kind === "quote").length, QUOTES.length);
  assert.equal(all.filter((c) => c.kind === "challenge").length, CHALLENGES.length);

  const onlyChallenges = FF.buildDeck(FF.normalize({ cardKinds: { quote: false, breathe: false, eyes: false } }), DATA);
  assert.ok(onlyChallenges.every((c) => c.kind === "challenge"));
  assert.deepEqual(FF.buildDeck(FF.normalize({ cardKinds: { quote: false, challenge: false, breathe: false, eyes: false } }), DATA), []);
});

test("every card in the deck has text and a credit line", () => {
  for (const c of FF.buildDeck(FF.defaults(), DATA)) {
    assert.ok(c.key && c.text && c.source, `card ${c.key}`);
  }
});

// A predictable stand-in for Math.random
const sequence = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

test("pickCard never repeats the card on screen and avoids recent ones while it can", () => {
  const deck = FF.buildDeck(FF.normalize({ cardKinds: { challenge: false, breathe: false, eyes: false } }), DATA);
  const recent = deck.slice(0, deck.length - 2).map((c) => c.key);
  for (let i = 0; i < 200; i++) {
    const card = FF.pickCard(deck, { recent, exceptKey: deck.at(-1).key });
    assert.equal(card.key, deck.at(-2).key, "only one card is neither recent nor on screen");
  }
});

test("pickCard falls back gracefully when everything was shown recently", () => {
  const deck = FF.buildDeck(FF.normalize({ cardKinds: { quote: false, challenge: false, eyes: false } }), DATA);
  assert.equal(deck.length, 1);
  assert.equal(FF.pickCard(deck, { recent: ["breathe"], exceptKey: "breathe" }).key, "breathe", "single card still shows");
  assert.equal(FF.pickCard([], {}), null);
});

test("quotes come up most, then challenges, then breathing and eye breaks", () => {
  const deck = FF.buildDeck(FF.defaults(), DATA);
  const counts = { quote: 0, challenge: 0, breathe: 0, eyes: 0 };
  for (let i = 0; i < 6000; i++) counts[FF.pickCard(deck).kind]++;
  assert.ok(counts.quote > counts.challenge && counts.challenge > counts.breathe, JSON.stringify(counts));
  assert.ok(counts.eyes > 0 && counts.breathe > 0);
  // Weights 6:3:1:1 of 11
  assert.ok(Math.abs(counts.quote / 6000 - 6 / 11) < 0.04, JSON.stringify(counts));
});

test("favourites come up more often than other quotes", () => {
  const deck = FF.buildDeck(FF.normalize({ cardKinds: { challenge: false, breathe: false, eyes: false } }), DATA);
  const fav = deck[5].key;
  let hits = 0;
  for (let i = 0; i < 4000; i++) if (FF.pickCard(deck, { favorites: [fav] }).key === fav) hits++;
  // Without favouring: about 4000 / ~95 quotes, so ~40. With it: about 30% of picks.
  assert.ok(hits > 900, `favourite picked ${hits} times`);
});

test("pickCard uses the random source it's given", () => {
  const deck = FF.buildDeck(FF.defaults(), DATA);
  // First roll picks the kind (0 = first kind, quote), second picks within it
  const card = FF.pickCard(deck, { random: sequence(0, 0, 0) });
  assert.equal(card.kind, "quote");
});

// ------------------------------------------------------------ wins and streaks

const day = (d, h = 12) => new Date(2026, 9, d, h, 0); // October 2026, local time

test("wins count per day and build a streak on consecutive days", () => {
  let stats = FF.addWin(undefined, day(10));
  assert.equal(stats.wins, 1);
  assert.equal(stats.streak, 1);
  stats = FF.addWin(stats, day(10, 18));
  assert.equal(stats.wins, 2, "second win the same day");
  assert.equal(stats.streak, 1, "streak counts days, not wins");
  stats = FF.addWin(stats, day(11));
  assert.equal(stats.wins, 1, "wins reset on a new day");
  assert.equal(stats.streak, 2);
  stats = FF.addWin(stats, day(12));
  assert.equal(stats.streak, 3);
});

test("a missed day restarts the streak; it still shows the day after a win", () => {
  let stats = FF.addWin(FF.addWin(undefined, day(10)), day(11));
  assert.equal(FF.currentStreak(stats, day(11)), 2);
  assert.equal(FF.currentStreak(stats, day(12)), 2, "not lapsed until a full day is missed");
  assert.equal(FF.currentStreak(stats, day(13)), 0, "lapsed");
  stats = FF.addWin(stats, day(13));
  assert.equal(stats.streak, 1, "starts again");
});

test("feed counts and wins live together and both reset at midnight", () => {
  let stats = FF.addOne(undefined, day(10));
  stats = FF.addWin(stats, day(10));
  stats = FF.addOne(stats, day(10));
  assert.equal(stats.count, 2);
  assert.equal(stats.wins, 1);
  const next = FF.todayStats(stats, day(11));
  assert.equal(next.count, 0);
  assert.equal(next.wins, 0);
  assert.equal(next.streak, 1, "streak survives the day change");
});

test("streaks work across month ends", () => {
  const oct31 = new Date(2026, 9, 31, 20);
  const nov1 = new Date(2026, 10, 1, 9);
  const stats = FF.addWin(FF.addWin(undefined, oct31), nov1);
  assert.equal(stats.streak, 2);
});

test("card style setting: mix by default, known styles only", () => {
  assert.equal(FF.defaults().look, "mix");
  assert.equal(FF.normalize({ look: "crt" }).look, "crt");
  assert.equal(FF.normalize({ look: "neon" }).look, "mix", "older style names fall back to mix");
  assert.equal(FF.normalize({ look: "comic-sans" }).look, "mix");
  assert.deepEqual(FF.CARD_LOOKS, ["mix", "datamosh", "blob", "flashlight", "receipt", "crt", "dither", "phosphor"]);
});

test("FeedFree's own lines are the only quotes credited to FeedFree", () => {
  const originals = QUOTES.filter((q) => q.source === "FeedFree");
  assert.ok(originals.length > 50);
  assert.ok(originals.every((q) => q.category === "vibes" || q.category === "outside"));
});

// ------------------------------------------------------------ week history and mindful pause

test("daily counts are kept for 14 days and shown as the last 7", () => {
  let stats;
  for (let d = 1; d <= 20; d++) {
    for (let i = 0; i < d % 4; i++) stats = FF.addOne(stats, day(d));
    if (d % 3 === 0) stats = FF.addWin(stats, day(d));
  }
  const kept = Object.keys(FF.todayStats(stats, day(20)).history);
  assert.equal(kept.length <= 14, true, `kept ${kept.length} days`);
  assert.ok(!kept.includes(FF.dayKey(day(6))), "older than 14 days dropped");
  const week = FF.weekSeries(stats, day(20));
  assert.equal(week.length, 7);
  assert.equal(week[6].today, true);
  assert.equal(week[6].key, FF.dayKey(day(20)));
  assert.deepEqual(
    week.map((w) => w.count),
    [14, 15, 16, 17, 18, 19, 20].map((d) => d % 4)
  );
  assert.equal(week[4].wins, 1, "day 18 had a win");
});

test("a week with no activity shows zeros", () => {
  const week = FF.weekSeries(undefined, day(20));
  assert.ok(week.every((w) => w.count === 0 && w.wins === 0));
});

test("mindful pause is on by default and can be turned off", () => {
  assert.equal(FF.defaults().pauseDelay, true);
  assert.equal(FF.normalize({ pauseDelay: false }).pauseDelay, false);
  assert.equal(FF.normalize({ pauseDelay: "no" }).pauseDelay, true);
});
