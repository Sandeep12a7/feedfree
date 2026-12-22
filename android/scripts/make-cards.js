// Writes app/src/main/assets/cards.json from the extension's shared/quotes.js,
// so the Android app and the extension share one list of quotes and
// challenges. Lines written for a browser ("this tab") are reworded for a phone.
// Run from android/: node scripts/make-cards.js
const fs = require("node:fs");
const path = require("node:path");

require(path.join(__dirname, "../../extension/shared/quotes.js"));
const phone = (text) =>
  text
    .replace(/\bthis tab\b/g, "this app")
    .replace(/\bThis tab\b/g, "This app")
    .replace(/^Close the tab\./, "Close the app.")
    .replace(/Close five tabs you don.t need\./, "Close five apps you don't need.");

const out = {
  quotes: globalThis.FEEDFREE_QUOTES.map((q) => ({ id: q.id, category: q.category, text: phone(q.text), source: q.source })),
  challenges: globalThis.FEEDFREE_CHALLENGES.map((c) => ({ id: c.id, text: phone(c.text), source: c.source }))
};
for (const item of [...out.quotes, ...out.challenges]) {
  if (/\btabs?\b/i.test(item.text)) throw new Error(`Still mentions tabs: ${item.text}`);
}
fs.writeFileSync(path.join(__dirname, "../app/src/main/assets/cards.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`cards.json: ${out.quotes.length} quotes, ${out.challenges.length} challenges`);
