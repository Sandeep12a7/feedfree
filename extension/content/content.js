// Runs at document_start on the six supported sites, after shared/settings.js,
// shared/quotes.js, sites/*.js and content/card.js.
//
// Hides feed parts with one generated stylesheet (CSS only: it never reads or
// sends page content) and puts a card (content/card.js) or the optional intent
// prompt where the main feed was.
//
// Fail-safe: a selector that matches nothing hides nothing, a login page is never
// hidden, and any error clears the stylesheet so the site stays usable.
(() => {
  if (window.top !== window || window.__feedfree) return;
  window.__feedfree = true;

  const api = globalThis.chrome;
  const FF = globalThis.FeedFree;
  const site = (globalThis.FEEDFREE_SITES ?? []).find((s) => s.hosts.includes(location.hostname));
  if (!site || !FF) return;

  let settings = FF.defaults(); // until storage answers: hide by default so nothing flashes
  let loaded = false; // true once real settings arrived (the counter waits for this)
  // Trial and license records (see shared/license.js). After the trial, without an
  // active license, nothing is hidden: the site simply works as normal.
  let licenseRecord;
  let trialRecord;
  const hasAccess = (now) =>
    !loaded ||
    !globalThis.FeedFreeLicense ||
    globalThis.FeedFreeLicense.access(licenseRecord, trialRecord, globalThis.FEEDFREE_CONFIG.TRIAL_DAYS, now).allowed;

  const matchesAny = (patterns) => (patterns ?? []).some((re) => re.test(location.pathname));
  // A login form means there's no feed to hide, and hiding could lock the user out.
  // Searching the whole page on every render costs time on big pages, so the page
  // is searched once per route, and after that only the nodes each change adds
  // (see watchForPassword). Removals trigger a fresh search, but only while a
  // password field is known to be there, which is rare.
  const PASSWORD = 'input[type="password"]';
  let passwordOnPage = false;
  let passwordCheckedPath = null;
  const onLoginPage = () => {
    if (passwordCheckedPath !== location.pathname) {
      passwordCheckedPath = location.pathname;
      passwordOnPage = document.querySelector(PASSWORD) != null;
    }
    return passwordOnPage;
  };
  const watchForPassword = (records) => {
    for (const record of records) {
      if (passwordOnPage) {
        if (record.removedNodes.length) passwordOnPage = document.querySelector(PASSWORD) != null;
      } else {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 && (node.matches(PASSWORD) || node.querySelector(PASSWORD))) passwordOnPage = true;
        }
      }
    }
  };

  // ------------------------------------------------------------ cards

  const DATA = { quotes: globalThis.FEEDFREE_QUOTES ?? [], challenges: globalThis.FEEDFREE_CHALLENGES ?? [] };
  const FALLBACK = { key: "fallback", kind: "quote", text: "The feed is gone. What did you come here to do?", source: "FeedFree" };
  const RECENT_MAX = 40;
  let deck = [];
  let card = null;
  let recent = []; // cards shown lately, kept across pages so they don't repeat soon
  let stats = {};
  let intention = null; // { date, text, done }: today's one thing, local only

  const pickNext = () => {
    const next = FF.pickCard(deck, { recent, favorites: settings.favorites, exceptKey: card?.key }) ?? FALLBACK;
    if (next !== FALLBACK) {
      recent = [next.key, ...recent.filter((k) => k !== next.key)].slice(0, RECENT_MAX);
      if (loaded) Promise.resolve(api.storage.local.set({ recentCards: recent })).catch(() => {});
    }
    return next;
  };
  const refreshDeck = () => {
    deck = FF.buildDeck(settings, DATA);
    if (!card || !deck.some((c) => c.key === card.key)) card = pickNext();
  };

  // ------------------------------------------------------------ stylesheet

  const style = document.createElement("style");
  style.id = "feedfree-style";

  const writeCss = (selectors) => {
    // One rule per selector: one the browser can't parse drops only itself
    const css = selectors.map((s) => `${s} { display: none !important; }`).join("\n");
    // Only touch the DOM when something changed, or the MutationObserver would loop
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) (document.head ?? document.documentElement).appendChild(style);
  };

  const findFeed = () => {
    for (const selector of site.feed.selectors) {
      try {
        const el = document.querySelector(selector);
        if (el) return el;
      } catch (e) {
        // Selector this browser doesn't support; try the next one
      }
    }
    return null;
  };

  // For sites whose feed list has no stable hook but whose posts do (Facebook:
  // feed.items). The list is the nearest ancestor of the first post that holds
  // two or more posts. Its children from the first post onward (the posts and
  // the "loading more" spinner) are tagged and hidden; children before the posts,
  // such as the composer and stories, stay visible. Returns the element the quote
  // goes before: the first tagged child, or the first post while only one exists.
  const HIDE_ATTR = "data-feedfree-hide";
  const markFeedItems = () => {
    const selector = site.feed.items;
    if (!selector) return null;
    let first;
    try {
      first = document.querySelector(selector);
    } catch (e) {
      return null;
    }
    if (!first) return null;
    const holdsPost = (child) => child.matches(selector) || child.querySelector(selector) != null;
    for (
      let list = first.parentElement;
      list && list !== document.body && list.getAttribute("role") !== "main";
      list = list.parentElement
    ) {
      const children = [...list.children].filter((child) => child !== box);
      const withPosts = children.filter(holdsPost);
      if (withPosts.length < 2) continue;
      const start = children.indexOf(withPosts[0]);
      for (const child of children.slice(start)) if (!child.hasAttribute(HIDE_ATTR)) child.setAttribute(HIDE_ATTR, "");
      return withPosts[0];
    }
    return first;
  };

  // ------------------------------------------------------------ the card
  // content/card.js draws it (in a shadow root, so the site's CSS can't restyle
  // it); this part decides what it shows.

  let box = null; // the card's host element on the page
  let cardView = null;
  let cardMode = "card"; // "card", "intent" or "page" (blocked page, with a way out)
  let lastShown = "";

  const ensureCard = () => {
    if (cardView) return;
    cardView = globalThis.FeedFreeCard.create({
      onNext: () => {
        card = pickNext();
        showCard();
      },
      onFavorite: (c) => c && FF.update(api, (s) => FF.toggleFavorite(s, c.key)).catch(() => {}),
      // 🎨 on the card: the next style after the one on screen, saved as the setting
      onSetIntention: (text) => {
        const next = text ? { date: FF.dayKey(new Date()), text, done: false } : null;
        Promise.resolve(next ? api.storage.local.set({ intention: next }) : api.storage.local.remove("intention")).catch(() => {});
      },
      onIntentionDone: () => {
        if (!todaysIntention() || todaysIntention().done) return;
        Promise.resolve(api.storage.local.set({ intention: { ...todaysIntention(), done: true } })).catch(() => {});
        Promise.resolve(api.runtime.sendMessage({ type: "win" })).catch(() => {});
        cardView?.celebrateGoal();
      },
      onLook: (current) => {
        const looks = FF.CARD_LOOKS.filter((l) => l !== "mix");
        const next = looks[(looks.indexOf(current) + 1) % looks.length];
        FF.update(api, (s) => ({ ...s, look: next })).catch(() => {});
      },
      onWin: () => Promise.resolve(api.runtime.sendMessage({ type: "win" })).catch(() => {}),
      onDismissIntent: () => dismissIntent(),
      onBack: () => (history.length > 1 ? history.back() : location.assign("/"))
    });
    box = cardView.host;
    lastShown = "";
  };

  // Yesterday's goal doesn't carry over
  const todaysIntention = () => (intention?.date === FF.dayKey(new Date()) ? intention : null);

  // Sends the card its state, only when something in it changed (renders run often)
  const showCard = () => {
    if (!cardView) return;
    const next = {
      mode: cardMode,
      card,
      favorite: settings.favorites.includes(card?.key),
      stats: { count: FF.countToday(stats), streak: FF.currentStreak(stats) },
      motion: settings.motion,
      look: settings.look,
      quickLinks: site.quickLinks ?? [],
      intention: todaysIntention()
    };
    const signature = JSON.stringify([next.mode, card?.key, next.favorite, next.stats, next.motion, next.look, next.intention]);
    if (signature === lastShown) return;
    lastShown = signature;
    cardView.update(next);
  };

  const removeCard = () => {
    cardView?.destroy();
    cardView = null;
    box = null;
  };

  // ------------------------------------------------------------ theme

  // Light or dark, from the first opaque background behind where the box sits.
  // Text colour isn't reliable: YouTube's dark theme keeps <body> text dark.
  const parseRgb = (color) => {
    const m = color.match(/rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/);
    if (!m || (m[4] != null && Number(m[4]) < 0.5)) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  };
  const isDarkBehind = (node) => {
    for (; node; node = node.parentElement) {
      const rgb = parseRgb(getComputedStyle(node).backgroundColor);
      if (rgb) return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 < 0.5;
    }
    // No background anywhere: the page is white unless it opted into dark colours
    const scheme = getComputedStyle(document.documentElement).colorScheme;
    if (!scheme.includes("dark")) return false;
    return !scheme.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches;
  };

  let lastThemeCheck = 0;
  const applyTheme = (force = false) => {
    if (!box?.isConnected) return;
    const now = Date.now();
    if (!force && now - lastThemeCheck < 2000) return; // sites switch themes rarely
    lastThemeCheck = now;
    const theme = isDarkBehind(box.parentElement) ? "dark" : "light";
    if (box.dataset.theme !== theme) box.dataset.theme = theme;
  };

  // ------------------------------------------------------------ placing the box

  // kind: null (no card), "card" / "intent" (with the hidden feed), "page" (blocked page)
  // feed: the element the card goes with (see render)
  const placeBox = (kind, feed) => {
    if (!kind) return removeCard();
    ensureCard();
    cardMode = kind;
    showCard();
    if (kind === "page") {
      if (!document.body) return;
      if (box.parentElement !== document.body) document.body.append(box);
      return applyTheme(box.dataset.theme == null);
    }
    if (!feed) return box.remove(); // Not rendered yet; the observer calls again
    const inside = site.feed.quote === "inside";
    const placed = inside ? feed.firstElementChild === box : box.isConnected && box.nextElementSibling === feed;
    if (placed) return applyTheme();
    if (inside) feed.prepend(box);
    else feed.before(box);
    applyTheme(true);
  };

  // ------------------------------------------------------------ intent prompt

  // Shown once per page load, on the first feed page, when intent mode is on
  let intentDone = false;
  const dismissIntent = () => {
    intentDone = true;
    safeRender();
  };

  // ------------------------------------------------------------ counter

  // Counts arriving on a hidden feed page, once per visit (not per re-render)
  let wasOnFeed = false;
  const countVisit = (onFeed) => {
    if (onFeed && !wasOnFeed && loaded) Promise.resolve(api.runtime.sendMessage({ type: "feed-avoided" })).catch(() => {});
    if (loaded) wasOnFeed = onFeed;
  };

  // ------------------------------------------------------------ render

  let timer = null;

  const render = () => {
    const now = Date.now();
    const hiding =
      hasAccess(now) && FF.isHidingOn(settings, site.id, now) && !FF.isNeverHide(settings, location.hostname, location.pathname);
    const blocked = hiding && matchesAny(site.blockPaths);
    const onFeed = hiding && !blocked && matchesAny(site.feedPaths) && !onLoginPage();

    const selectors = [];
    if (blocked) {
      selectors.push("body > *:not(feedfree-quote)");
    } else if (hiding) {
      for (const part of site.hide) if (part.where === "everywhere" || onFeed) selectors.push(...part.selectors);
      if (onFeed) {
        const inside = site.feed.quote === "inside";
        for (const s of site.feed.selectors) selectors.push(inside ? `${s} > *:not(feedfree-quote)` : s);
        // Posts are hidden straight away; their list is tagged by markFeedItems
        if (site.feed.items) selectors.push(site.feed.items, `[${HIDE_ATTR}]`);
      }
    }
    writeCss(selectors);
    const feed = onFeed ? (findFeed() ?? markFeedItems()) : null;

    let kind = null;
    if (blocked)
      kind = "page"; // always, even with quotes off: it holds the way out
    else if (onFeed && settings.intentMode && !intentDone) kind = "intent";
    else if (onFeed && settings.showQuotes) kind = "card";
    placeBox(kind, feed);
    if (!onFeed) intentDone = intentDone || wasOnFeed; // leaving the feed counts as answered
    countVisit(onFeed);

    // Re-check when a pause ends, and at the next minute while a schedule is on.
    // The service worker also ends pauses; this makes the page change on time.
    clearTimeout(timer);
    let wait = Infinity;
    if (FF.isPaused(settings, now)) wait = settings.pausedUntil - now + 50;
    if (settings.schedule.enabled) wait = Math.min(wait, FF.MINUTE - (now % FF.MINUTE) + 50);
    if (wait < Infinity) timer = setTimeout(safeRender, Math.min(wait, FF.MINUTE));
  };

  // Any error: show the site as it is rather than risk a broken page
  const safeRender = () => {
    try {
      render();
    } catch (e) {
      style.textContent = "";
      removeCard();
    }
  };

  const applySettings = (next) => {
    settings = next;
    refreshDeck();
    safeRender();
  };

  refreshDeck();
  safeRender(); // Defaults first, so the feed never flashes while storage loads
  Promise.all([FF.load(api), api.storage.local.get(["license", "trial", "stats", "recentCards", "intention"])]).then(([s, records]) => {
    licenseRecord = records.license;
    trialRecord = records.trial;
    stats = records.stats ?? {};
    intention = records.intention ?? null;
    if (Array.isArray(records.recentCards)) recent = records.recentCards.slice(0, RECENT_MAX);
    loaded = true;
    applySettings(s);
  });
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.license) licenseRecord = changes.license.newValue;
    if (changes.trial) trialRecord = changes.trial.newValue;
    if (changes.intention) {
      intention = changes.intention.newValue ?? null;
      showCard();
    }
    if (changes.stats) {
      stats = changes.stats.newValue ?? {};
      showCard();
    }
    if (changes.settings) applySettings(FF.normalize(changes.settings.newValue));
    else if (changes.license || changes.trial) safeRender();
  });

  // ------------------------------------------------------------ page changes

  // Feeds re-render often and these sites change pages without reloading.
  // One throttled render covers both; it does nothing if nothing changed.
  let queued = false;
  const queueRender = () => {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      safeRender();
    }, 100);
  };
  new MutationObserver((records) => {
    watchForPassword(records);
    queueRender();
  }).observe(document.documentElement, { childList: true, subtree: true });
  // Route changes that don't touch the DOM right away (opening a story, say).
  // The Navigation API reports pushState/replaceState and back/forward.
  if (window.navigation) navigation.addEventListener("currententrychange", queueRender);
  window.addEventListener("popstate", queueRender);
  // A pause or schedule may have changed while the tab was asleep
  document.addEventListener("visibilitychange", () => !document.hidden && safeRender());
})();
