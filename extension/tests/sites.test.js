// Checks the site rule files: their shape, that every host is in the manifest,
// and that feed paths match the pages they should and no others.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
globalThis.FEEDFREE_SITES = [];
for (const file of fs.readdirSync(path.join(root, "sites")).filter((f) => f.endsWith(".js"))) {
  require(path.join(root, "sites", file));
}
const sites = Object.fromEntries(globalThis.FEEDFREE_SITES.map((s) => [s.id, s]));
const { SITE_IDS } = require("../shared/settings.js");

const hidesFeed = (id, p) => sites[id].feedPaths.some((re) => re.test(p));
const blocks = (id, p) => (sites[id].blockPaths ?? []).some((re) => re.test(p));

test("every site in settings has a rule file, and the reverse", () => {
  assert.deepEqual(Object.keys(sites).sort(), [...SITE_IDS].sort());
});

test("each rule file has the expected shape", () => {
  for (const s of Object.values(sites)) {
    assert.ok(s.title && s.hosts.length && s.feedPaths.length, s.id);
    assert.ok(["before", "inside"].includes(s.feed.quote), `${s.id} feed.quote`);
    assert.ok(s.feed.selectors.length > 0, `${s.id} feed.selectors`);
    for (const part of s.hide) {
      assert.ok(part.what && part.selectors.length, `${s.id} hide entry needs what and selectors`);
      assert.ok(["feed", "everywhere"].includes(part.where), `${s.id} "${part.what}" where`);
    }
    // Intent prompt links stay on the same site
    for (const link of s.quickLinks ?? []) {
      assert.ok(link.label && /^\/[^/]/.test(link.href), `${s.id} quick link ${link.href} must be a path on the site`);
    }
    // Selectors go inside a stylesheet; braces or semicolons would break out of the rule
    for (const sel of [...s.feed.selectors, ...(s.feed.items ? [s.feed.items] : []), ...s.hide.flatMap((p) => p.selectors)]) {
      assert.doesNotMatch(sel, /[{};]/, `${s.id}: ${sel}`);
    }
  }
});

test("every site host is covered by the manifest and its content script", () => {
  const matches = manifest.content_scripts[0].matches;
  for (const s of Object.values(sites)) {
    for (const host of s.hosts) {
      assert.ok(manifest.host_permissions.includes(`*://${host}/*`), `host_permissions: ${host}`);
      assert.ok(matches.includes(`*://${host}/*`), `content script matches: ${host}`);
    }
  }
});

test("every rule file is loaded by the content script", () => {
  const js = manifest.content_scripts[0].js;
  for (const id of SITE_IDS) assert.ok(js.includes(`sites/${id}.js`), id);
  assert.equal(js.at(-1), "content/content.js", "content.js must load after the rules");
});

const cases = {
  youtube: { hide: ["/"], keep: ["/feed/subscriptions", "/results", "/watch", "/@channel"] },
  instagram: { hide: ["/"], keep: ["/explore/", "/direct/inbox/", "/someone/"] },
  x: { hide: ["/home", "/home/"], keep: ["/", "/explore", "/messages", "/someone/status/1"] },
  reddit: {
    hide: ["/", "/best/", "/hot", "/r/all", "/r/all/", "/r/popular/top/"],
    keep: ["/r/allergies/", "/r/popularmechanics", "/r/askreddit/", "/r/all/comments/abc", "/search/"]
  },
  linkedin: { hide: ["/feed/", "/feed"], keep: ["/", "/messaging/", "/in/someone/", "/jobs/"] },
  facebook: { hide: ["/", "/home.php"], keep: ["/messages/t/1", "/groups/feed/", "/someone"] }
};

for (const [id, { hide, keep }] of Object.entries(cases)) {
  test(`${id}: feed hidden only on feed pages`, () => {
    for (const p of hide) assert.equal(hidesFeed(id, p), true, `should hide on ${p}`);
    for (const p of keep) assert.equal(hidesFeed(id, p), false, `should keep ${p}`);
  });
}

test("instagram: stories blocked, highlights kept", () => {
  assert.equal(blocks("instagram", "/stories/alice/3456/"), true);
  assert.equal(blocks("instagram", "/stories/highlights/1789/"), false);
  assert.equal(blocks("instagram", "/"), false);
});
