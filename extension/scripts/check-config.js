// Fails while shared/config.js still has placeholder values, so an unfinished
// config can't be published by accident. Run: npm run check-config
const config = require("../shared/config.js");

const problems = [];
for (const [name, value] of Object.entries(config)) {
  if (typeof value === "string" && value.includes("REPLACE_ME")) problems.push(`${name} is still a placeholder`);
}

if (problems.length) {
  console.error("shared/config.js isn't ready to publish:\n  - " + problems.join("\n  - "));
  process.exit(1);
}
console.log("shared/config.js looks ready.");
