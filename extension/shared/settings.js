// Settings shared by the content script, service worker, popup, options page and
// tests. Classic script so it loads everywhere: content scripts, importScripts()
// in the service worker, a <script> tag in pages, and require() in Node tests.
(function (root) {
  const SITE_IDS = ["youtube", "instagram", "x", "reddit", "linkedin", "facebook"];
  const QUOTE_CATEGORIES = ["vibes", "time", "focus", "calm", "outside"];
  // What can appear where the feed was: a quote, a small challenge, a breathing
  // exercise, or a 20-second eye break
  const CARD_KINDS = ["quote", "challenge", "breathe", "eyes"];
  // Card styles; "mix" shows a different one for each card
  const CARD_LOOKS = ["mix", "datamosh", "blob", "flashlight", "receipt", "crt", "dither", "phosphor"];
  const MINUTE = 60_000;
  const MAX_CUSTOM_QUOTES = 200;
  const MAX_NEVER_HIDE = 200;
  const MAX_FAVORITES = 500;

  const defaults = () => ({
    version: 1,
    enabled: true, // master switch
    sites: Object.fromEntries(SITE_IDS.map((id) => [id, true])),
    pausedUntil: 0, // ms timestamp; feeds show until then
    showQuotes: true, // show a card where the feed was; false leaves an empty space
    builtinQuotes: true,
    quoteCategories: Object.fromEntries(QUOTE_CATEGORIES.map((c) => [c, true])),
    customQuotes: [], // [{ id, text, source }]
    intentMode: false, // ask "what did you come here for?" on the first feed page
    // Hide feeds only on these days (0 = Sunday) between start and end, local time.
    // end before start runs overnight; start equal to end means all day.
    schedule: { enabled: false, days: [1, 2, 3, 4, 5], start: "09:00", end: "18:00" },
    neverHide: [], // "reddit.com/r/learnprogramming": nothing is hidden there or below it
    cardKinds: Object.fromEntries(CARD_KINDS.map((k) => [k, true])),
    look: "mix",
    pauseDelay: true, // wait 10 seconds before a pause starts: impulses usually pass
    motion: true, // animated card; false is a still card (reduced-motion systems are always still)
    favorites: [] // quote keys ("b12", "cabc") the user hearted; shown more often
  });

  // ------------------------------------------------------------ normalize

  const bool = (value, fallback) => (typeof value === "boolean" ? value : fallback);
  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

  const normalizeSchedule = (raw, base) => {
    if (raw == null || typeof raw !== "object") return base;
    const days = Array.isArray(raw.days) ? [...new Set(raw.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : base.days;
    return {
      enabled: bool(raw.enabled, base.enabled),
      days,
      start: TIME_RE.test(raw.start) ? raw.start : base.start,
      end: TIME_RE.test(raw.end) ? raw.end : base.end
    };
  };

  const normalizeCustomQuotes = (raw) =>
    (Array.isArray(raw) ? raw : [])
      .filter((q) => q && typeof q.text === "string" && q.text.trim())
      .slice(0, MAX_CUSTOM_QUOTES)
      .map((q, i) => ({
        id: typeof q.id === "string" && q.id ? q.id.slice(0, 40) : `q${i}`,
        text: q.text.trim().slice(0, 300),
        source: typeof q.source === "string" ? q.source.trim().slice(0, 100) : ""
      }));

  // Fills in anything missing or malformed so callers can trust the shape
  const normalize = (raw) => {
    const base = defaults();
    if (raw == null || typeof raw !== "object") return base;
    const sites = { ...base.sites };
    for (const id of SITE_IDS) sites[id] = bool(raw.sites?.[id], sites[id]);
    const quoteCategories = { ...base.quoteCategories };
    for (const c of QUOTE_CATEGORIES) quoteCategories[c] = bool(raw.quoteCategories?.[c], quoteCategories[c]);
    const neverHide = [...new Set((Array.isArray(raw.neverHide) ? raw.neverHide : []).map(normalizePlace).filter(Boolean))];
    const cardKinds = { ...base.cardKinds };
    for (const k of CARD_KINDS) cardKinds[k] = bool(raw.cardKinds?.[k], cardKinds[k]);
    const favorites = [
      ...new Set((Array.isArray(raw.favorites) ? raw.favorites : []).filter((f) => typeof f === "string" && /^[bc][\w-]{1,40}$/.test(f)))
    ];
    return {
      version: 1,
      enabled: bool(raw.enabled, base.enabled),
      sites,
      pausedUntil: Number.isFinite(raw.pausedUntil) && raw.pausedUntil > 0 ? raw.pausedUntil : 0,
      showQuotes: bool(raw.showQuotes, base.showQuotes),
      builtinQuotes: bool(raw.builtinQuotes, base.builtinQuotes),
      quoteCategories,
      customQuotes: normalizeCustomQuotes(raw.customQuotes),
      intentMode: bool(raw.intentMode, base.intentMode),
      schedule: normalizeSchedule(raw.schedule, base.schedule),
      neverHide: neverHide.slice(0, MAX_NEVER_HIDE),
      cardKinds,
      look: CARD_LOOKS.includes(raw.look) ? raw.look : base.look,
      pauseDelay: bool(raw.pauseDelay, base.pauseDelay),
      motion: bool(raw.motion, base.motion),
      favorites: favorites.slice(0, MAX_FAVORITES)
    };
  };

  // ------------------------------------------------------------ when to hide

  const isPaused = (settings, now = Date.now()) => settings.pausedUntil > now;

  const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

  // Is `date` (local time) inside the hiding hours?
  const inSchedule = (schedule, date) => {
    if (!schedule.enabled) return true;
    const minute = date.getHours() * 60 + date.getMinutes();
    const day = date.getDay();
    const start = toMinutes(schedule.start);
    const end = toMinutes(schedule.end);
    const on = (d) => schedule.days.includes(d);
    if (start === end) return on(day);
    if (start < end) return on(day) && minute >= start && minute < end;
    // Overnight, e.g. 22:00-06:00: the early hours belong to the day it started
    return (on(day) && minute >= start) || (on((day + 6) % 7) && minute < end);
  };

  // Should feeds be hidden on this site right now? (Never-hide pages are checked
  // separately because they depend on the page, not just the site.)
  const isHidingOn = (settings, siteId, now = Date.now()) =>
    settings.enabled && settings.sites[siteId] !== false && !isPaused(settings, now) && inSchedule(settings.schedule, new Date(now));

  const pauseFor = (settings, minutes, now = Date.now()) => ({ ...settings, pausedUntil: now + minutes * MINUTE });

  const resume = (settings) => ({ ...settings, pausedUntil: 0 });

  // ------------------------------------------------------------ never-hide places

  // "https://www.Reddit.com/r/Foo/?x=1" -> "reddit.com/r/foo". null if it isn't a web address.
  const normalizePlace = (input) => {
    if (typeof input !== "string") return null;
    let s = input
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "");
    s = s.replace(/[?#].*$/, "").replace(/\/+$/, "");
    const host = s.split("/")[0];
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null;
    return s.slice(0, 300);
  };

  // A place covers itself and everything below it: "reddit.com/r/foo" covers
  // "/r/foo/comments/1" but not "/r/foobar"
  const isNeverHide = (settings, hostname, pathname) => {
    const here = normalizePlace(hostname + pathname);
    return here != null && settings.neverHide.some((place) => here === place || here.startsWith(place + "/"));
  };

  // ------------------------------------------------------------ quotes

  const availableQuotes = (settings, builtins) => [
    ...(settings.builtinQuotes ? builtins.filter((q) => settings.quoteCategories[q.category] !== false) : []).map((q) => ({
      key: `b${q.id}`,
      text: q.text,
      source: q.source
    })),
    ...settings.customQuotes.map((q) => ({ key: `c${q.id}`, text: q.text, source: q.source }))
  ];

  // A random quote, different from `exceptKey` when there's a choice
  const pickQuote = (quotes, exceptKey = null, random = Math.random) => {
    const pool = quotes.length > 1 ? quotes.filter((q) => q.key !== exceptKey) : quotes;
    return pool.length ? pool[Math.floor(random() * pool.length)] : null;
  };

  const toggleFavorite = (settings, key) => ({
    ...settings,
    favorites: settings.favorites.includes(key) ? settings.favorites.filter((f) => f !== key) : [...settings.favorites, key]
  });

  // ------------------------------------------------------------ cards

  // Everything that can appear where the feed was, given the user's choices.
  // data: { quotes, challenges } from shared/quotes.js
  const buildDeck = (settings, data) => {
    const deck = [];
    if (settings.cardKinds.quote) {
      for (const q of availableQuotes(settings, data.quotes ?? [])) deck.push({ ...q, kind: "quote" });
    }
    if (settings.cardKinds.challenge) {
      for (const c of data.challenges ?? []) deck.push({ key: `h${c.id}`, kind: "challenge", text: c.text, source: c.source });
    }
    if (settings.cardKinds.breathe)
      deck.push({ key: "breathe", kind: "breathe", text: "Breathe with the circle.", source: "4 rounds · about a minute" });
    if (settings.cardKinds.eyes) {
      deck.push({ key: "eyes", kind: "eyes", text: "Look at something far away for 20 seconds.", source: "20-20-20 eye break" });
    }
    return deck;
  };

  // How often each kind comes up, relative to the others
  const KIND_WEIGHTS = { quote: 6, challenge: 3, breathe: 1, eyes: 1 };
  const FAVORITE_CHANCE = 0.3;

  // A random card, avoiding the one on screen and recently shown ones while
  // there's a choice. Hearted quotes come up more often.
  const pickCard = (deck, { recent = [], favorites = [], exceptKey = null, random = Math.random } = {}) => {
    if (!deck.length) return null;
    const kinds = [...new Set(deck.map((c) => c.kind))];
    const total = kinds.reduce((sum, k) => sum + (KIND_WEIGHTS[k] ?? 1), 0);
    let roll = random() * total;
    let kind = kinds[kinds.length - 1];
    for (const k of kinds) {
      roll -= KIND_WEIGHTS[k] ?? 1;
      if (roll < 0) {
        kind = k;
        break;
      }
    }
    const ofKind = deck.filter((c) => c.kind === kind);
    const fresh = ofKind.filter((c) => c.key !== exceptKey && !recent.includes(c.key));
    const notCurrent = ofKind.filter((c) => c.key !== exceptKey);
    let pool = fresh.length ? fresh : notCurrent.length ? notCurrent : ofKind;
    const faves = pool.filter((c) => favorites.includes(c.key));
    if (faves.length && random() < FAVORITE_CHANCE) pool = faves;
    return pool[Math.floor(random() * pool.length)];
  };

  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ------------------------------------------------------------ backup

  const exportText = (settings, now = new Date()) =>
    JSON.stringify({ app: "FeedFree", exportedAt: now.toISOString(), settings: { ...normalize(settings), pausedUntil: 0 } }, null, 2);

  // Throws an Error with a message fit to show the user
  const importText = (text) => {
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error("That file isn't a FeedFree backup (it isn't valid JSON).");
    }
    if (data?.app !== "FeedFree" || typeof data.settings !== "object") throw new Error("That file isn't a FeedFree backup.");
    return { ...normalize(data.settings), pausedUntil: 0 };
  };

  // ------------------------------------------------------------ daily counter

  // "2026-10-29" in local time, so the count resets at the user's midnight
  const dayKey = (date) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };
  // stats: { date, count, wins, streak, lastWinDate }. count and wins are today's;
  // a "win" is finishing a challenge, breathing or eye break, or clicking "I'm out".
  // The streak counts consecutive days with at least one win.
  const HISTORY_DAYS = 14;
  const todayStats = (stats, date = new Date()) => {
    const today = dayKey(date);
    const s = stats && typeof stats === "object" ? stats : {};
    const same = s.date === today;
    // history: { "2026-10-29": { count, wins } } for recent days, oldest dropped
    const oldest = dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - (HISTORY_DAYS - 1)));
    const history = {};
    for (const [day, v] of Object.entries(s.history && typeof s.history === "object" ? s.history : {})) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && day >= oldest && day <= today && v && typeof v === "object") {
        history[day] = { count: Number.isInteger(v.count) ? v.count : 0, wins: Number.isInteger(v.wins) ? v.wins : 0 };
      }
    }
    return {
      date: today,
      count: same && Number.isInteger(s.count) ? s.count : 0,
      wins: same && Number.isInteger(s.wins) ? s.wins : 0,
      streak: Number.isInteger(s.streak) ? s.streak : 0,
      lastWinDate: typeof s.lastWinDate === "string" ? s.lastWinDate : null,
      history
    };
  };
  const withToday = (s) => ({ ...s, history: { ...s.history, [s.date]: { count: s.count, wins: s.wins } } });
  const countToday = (stats, date = new Date()) => todayStats(stats, date).count;
  const addOne = (stats, date = new Date()) => {
    const s = todayStats(stats, date);
    return withToday({ ...s, count: s.count + 1 });
  };
  const yesterdayKey = (date) => dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  const addWin = (stats, date = new Date()) => {
    const s = todayStats(stats, date);
    if (s.lastWinDate === s.date) return withToday({ ...s, wins: s.wins + 1 });
    return withToday({ ...s, wins: s.wins + 1, streak: s.lastWinDate === yesterdayKey(date) ? s.streak + 1 : 1, lastWinDate: s.date });
  };
  // The last 7 days, oldest first, for the popup's bars
  const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
  const weekSeries = (stats, date = new Date()) => {
    const s = todayStats(stats, date);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (6 - i));
      const key = dayKey(d);
      const v = key === s.date ? { count: s.count, wins: s.wins } : (s.history[key] ?? { count: 0, wins: 0 });
      return { key, letter: DAY_LETTERS[d.getDay()], today: key === s.date, ...v };
    });
  };
  // The streak still counts today if the last win was yesterday; older ones have lapsed
  const currentStreak = (stats, date = new Date()) => {
    const s = todayStats(stats, date);
    return s.lastWinDate === s.date || s.lastWinDate === yesterdayKey(date) ? s.streak : 0;
  };

  // ------------------------------------------------------------ problem reports

  // A mailto: link with the site and version filled in. Deliberately nothing from
  // the page: the user describes the problem in their own words.
  const reportLink = (email, siteTitle, version) => {
    const subject = `FeedFree ${version}: something looks broken on ${siteTitle}`;
    const body = [
      `Site: ${siteTitle}`,
      `FeedFree version: ${version}`,
      "",
      "Which page (for example: home page, a video, search results):",
      "",
      "What you expected, and what happened instead:",
      ""
    ].join("\n");
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // ------------------------------------------------------------ display

  // "4:05" for the popup countdown
  const formatRemaining = (ms) => {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
  };

  // ------------------------------------------------------------ storage
  // `api` is chrome (or a fake in tests)

  const load = async (api) => normalize((await api.storage.local.get("settings")).settings);

  const save = (api, settings) => api.storage.local.set({ settings: normalize(settings) });

  // Read-modify-write, one at a time, so two quick clicks can't overwrite each other
  let queue = Promise.resolve();
  const update = (api, change) => {
    const run = queue.then(async () => {
      const next = normalize(change(await load(api)));
      await save(api, next);
      return next;
    });
    queue = run.catch(() => {});
    return run;
  };

  const FeedFree = {
    SITE_IDS,
    QUOTE_CATEGORIES,
    CARD_KINDS,
    CARD_LOOKS,
    MINUTE,
    defaults,
    normalize,
    isPaused,
    inSchedule,
    isHidingOn,
    pauseFor,
    resume,
    normalizePlace,
    isNeverHide,
    availableQuotes,
    pickQuote,
    toggleFavorite,
    buildDeck,
    pickCard,
    newId,
    exportText,
    importText,
    dayKey,
    todayStats,
    countToday,
    addOne,
    addWin,
    currentStreak,
    weekSeries,
    reportLink,
    formatRemaining,
    load,
    save,
    update
  };
  root.FeedFree = Object.assign(root.FeedFree ?? {}, FeedFree);
  if (typeof module !== "undefined") module.exports = FeedFree;
})(globalThis);
