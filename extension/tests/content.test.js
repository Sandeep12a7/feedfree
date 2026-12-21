// Runs the real content script stack (the files and order in manifest.json) in
// jsdom, against small copies of each site's page structure. Checks what gets
// hidden, where the card goes, single-page navigation, pausing, switching a site
// off, and that login pages are never hidden.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const { fakeChrome } = require("./helpers.js");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const scripts = manifest.content_scripts[0].js.map((f) => fs.readFileSync(path.join(root, f), "utf8"));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TICK = 160; // content.js batches DOM changes into one render every 100 ms

// Opens `url` with `html` in <body> and runs the content scripts, like Chrome at document_start
const open = async (url, html, stored = {}) => {
  // Page errors fail the test, except jsdom's own noise while a test closes its window
  let closing = false;
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => {
    if (!closing) throw e;
  });
  const dom = new JSDOM(`<!doctype html><html><head></head><body>${html}</body></html>`, {
    url,
    virtualConsole,
    runScripts: "outside-only",
    pretendToBeVisual: true
  });
  const { window } = dom;
  const chrome = fakeChrome(stored);
  chrome.runtime.sendMessage = async () => {};
  chrome.runtime.getManifest = () => ({ version: "test" });
  window.chrome = chrome;
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
  for (const src of scripts) window.eval(src);
  await wait(TICK);
  const css = () => window.document.getElementById("feedfree-style")?.textContent ?? "";
  // True when the generated stylesheet hides this element (or it's tagged for hiding)
  const hidden = (selector) => {
    const el = window.document.querySelector(selector);
    assert.ok(el, `page has ${selector}`);
    return css()
      .split("\n")
      .map((line) => line.replace(/ \{ display: none !important; \}$/, ""))
      .filter(Boolean)
      .some((rule) => {
        try {
          return el.matches(rule);
        } catch (e) {
          return false; // a selector jsdom can't parse; Chrome would
        }
      });
  };
  const card = () => window.document.querySelector("feedfree-quote");
  // A single-page app changing route: new address, then new content
  const go = async (pathname, html) => {
    window.history.pushState({}, "", pathname);
    window.document.body.innerHTML = html;
    await wait(TICK);
  };
  const setSettings = async (change) => {
    const { settings } = await chrome.storage.local.get("settings");
    await chrome.storage.local.set({ settings: { ...(settings ?? window.FeedFree.defaults()), ...change } });
    await wait(TICK);
  };
  return {
    window,
    chrome,
    css,
    hidden,
    card,
    go,
    setSettings,
    close: () => {
      closing = true;
      window.close();
    }
  };
};

const YT_HOME = `
  <ytd-app>
    <ytd-guide-entry-renderer><a title="Home" href="/">Home</a></ytd-guide-entry-renderer>
    <ytd-guide-entry-renderer id="shorts"><a title="Shorts">Shorts</a></ytd-guide-entry-renderer>
    <ytd-guide-entry-renderer><a title="Subscriptions" href="/feed/subscriptions">Subscriptions</a></ytd-guide-entry-renderer>
    <ytd-page-manager><ytd-browse page-subtype="home"><div id="grid">videos</div></ytd-browse></ytd-page-manager>
  </ytd-app>`;
const YT_WATCH = `
  <ytd-app>
    <ytd-guide-entry-renderer id="shorts"><a title="Shorts">Shorts</a></ytd-guide-entry-renderer>
    <ytd-page-manager><ytd-watch-flexy><div id="player">video</div>
      <ytd-watch-next-secondary-results-renderer>up next</ytd-watch-next-secondary-results-renderer>
    </ytd-watch-flexy></ytd-page-manager>
  </ytd-app>`;

test("youtube: home feed hidden with a card before it; follows navigation to a video and back", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME);
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'), "home grid hidden");
  assert.ok(p.hidden("#shorts"), "Shorts button hidden");
  assert.ok(!p.hidden('a[href="/feed/subscriptions"]'), "Subscriptions stays");
  assert.ok(p.card(), "card shown");
  assert.equal(p.card().nextElementSibling, p.window.document.querySelector("ytd-browse"), "card sits just above the feed");

  await p.go("/watch?v=abc", YT_WATCH);
  assert.ok(p.hidden("ytd-watch-next-secondary-results-renderer"), "suggested videos hidden");
  assert.ok(!p.hidden("#player"), "the video itself stays");
  assert.equal(p.card(), null, "no card on a video page");

  await p.go("/", YT_HOME);
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'), "home hidden again after navigating back");
  assert.ok(p.card(), "card back");
  p.close();
});

test("youtube: pausing shows the feed, and it hides again when the pause ends", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME);
  await p.setSettings({ pausedUntil: Date.now() + 300 });
  assert.ok(!p.hidden('ytd-browse[page-subtype="home"]'), "shown during the pause");
  assert.equal(p.card(), null);
  await wait(500);
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'), "hidden once the pause is over");
  p.close();
});

test("a site switched off is left alone; switching it on hides again without a reload", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME);
  await p.setSettings({ sites: { ...p.window.FeedFree.defaults().sites, youtube: false } });
  assert.equal(p.css(), "");
  assert.equal(p.card(), null);
  await p.setSettings({ sites: p.window.FeedFree.defaults().sites });
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'));
  p.close();
});

test("master switch off hides nothing anywhere", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME);
  await p.setSettings({ enabled: false });
  assert.equal(p.css(), "");
  p.close();
});

const REDDIT = `<shreddit-app><main><shreddit-feed><article>post</article></shreddit-feed></main><recent-posts>recent</recent-posts></shreddit-app>`;

test("reddit: home, r/all and r/popular hidden; an ordinary subreddit is not", async () => {
  const p = await open("https://www.reddit.com/", REDDIT);
  assert.ok(p.hidden("shreddit-feed"));
  assert.ok(p.card());
  await p.go("/r/allergies/", REDDIT);
  assert.ok(!p.hidden("shreddit-feed"), "a subreddit someone chose stays");
  assert.ok(p.hidden("recent-posts"), "recently viewed is hidden everywhere");
  await p.go("/r/popular/", REDDIT);
  assert.ok(p.hidden("shreddit-feed"));
  p.close();
});

test("old reddit: the front page list is hidden", async () => {
  const p = await open("https://old.reddit.com/", `<div class="content"><div id="siteTable"><div class="thing">post</div></div></div>`);
  assert.ok(p.hidden("#siteTable"));
  p.close();
});

test("never-hide pages stay visible", async () => {
  const p = await open("https://www.reddit.com/", REDDIT, {
    settings: { neverHide: ["www.reddit.com/r/popular"] }
  });
  await p.go("/r/popular/", REDDIT);
  assert.equal(p.css(), "");
  p.close();
});

test("x: timeline and trending hidden on /home; a profile isn't", async () => {
  const html = `<main><div data-testid="primaryColumn"><section role="region"><article>tweet</article></section></div>
    <div data-testid="sidebarColumn"><section id="trends"><div data-testid="trend">#topic</div></section></div></main>`;
  const p = await open("https://x.com/home", html);
  assert.ok(p.hidden('div[data-testid="primaryColumn"] section'), "timeline hidden");
  assert.ok(p.hidden("#trends"), "trending panel hidden");
  assert.ok(p.card());
  await p.go("/someone", html);
  assert.ok(!p.hidden('div[data-testid="primaryColumn"] section'), "profile timeline stays");
  p.close();
});

test("linkedin: feed hidden on /feed/, messaging untouched", async () => {
  const html = `<main><div class="share-box">Start a post</div><div class="scaffold-finite-scroll">posts</div></main><aside><div id="feed-news-module">news</div></aside>`;
  const p = await open("https://www.linkedin.com/feed/", html);
  assert.ok(p.hidden("main .scaffold-finite-scroll"));
  assert.ok(p.hidden("#feed-news-module"));
  assert.ok(!p.hidden(".share-box"), "the post box stays");
  await p.go("/messaging/", `<main><div class="msg">chat</div></main>`);
  assert.equal(p.css(), "");
  p.close();
});

test("facebook: posts found by aria-posinset are hidden, the composer above them stays", async () => {
  const html = `<div role="main"><div><div class="composer">What's on your mind?</div><div class="stories">stories</div>
    <div class="list"><div class="p"><div aria-posinset="1">post 1</div></div><div class="p"><div aria-posinset="2">post 2</div></div>
    <div class="spinner">loading</div></div></div></div>`;
  const p = await open("https://www.facebook.com/", html);
  assert.ok(p.hidden('[aria-posinset="1"]'));
  assert.ok(p.hidden(".spinner"), "the loading spinner after the posts is hidden too");
  assert.ok(!p.hidden(".composer"), "composer stays");
  assert.ok(p.card(), "card shown");
  p.close();
});

test("instagram: home column hidden, story links blocked, highlights kept", async () => {
  const p = await open("https://www.instagram.com/", `<main><div class="tray">stories</div><div class="posts">posts</div></main>`);
  assert.ok(p.hidden(".tray"));
  assert.ok(p.card(), "card shown inside the column");
  assert.equal(p.card().parentElement.tagName, "MAIN");
  await p.go("/stories/someone/123/", `<div class="viewer">story</div>`);
  assert.ok(p.hidden(".viewer"), "story page replaced");
  assert.ok(p.card(), "with a way back");
  await p.go("/stories/highlights/123/", `<div class="viewer">highlight</div>`);
  assert.ok(!p.hidden(".viewer"), "highlights stay viewable");
  p.close();
});

test("a login page is never hidden, even on a feed address", async () => {
  const p = await open("https://www.instagram.com/", `<main><form><input name="u"><input type="password"></form></main>`);
  assert.ok(!p.hidden("form"));
  assert.equal(p.css(), "");
  assert.equal(p.card(), null);
  p.close();
});

test("showing no card leaves an empty space where the feed was", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME, { settings: { showQuotes: false } });
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'));
  assert.equal(p.card(), null);
  p.close();
});

test("FeedFree is free: a trial or license left from an old version changes nothing", async () => {
  const p = await open("https://www.youtube.com/", YT_HOME, { trial: { startedAt: Date.now() - 30 * 86_400_000 } });
  assert.ok(p.hidden('ytd-browse[page-subtype="home"]'));
  p.close();
});
