// Builds dist/feedfree-<version>.zip for the Chrome Web Store.
//
//   npm run build        checks config, lint, format and tests first; fails on any problem
//   npm run build:dev    skips the config check (placeholders allowed) for local testing;
//                        the zip is named feedfree-<version>-dev.zip
//
// No dependencies: the zip is written with Node's zlib. Only the files the
// extension uses are included (no docs, tests, dev pages or tooling).
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { execSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const dev = process.argv.includes("--dev");
const fail = (message) => {
  console.error(`Build failed: ${message}`);
  process.exit(1);
};

// ------------------------------------------------------------ checks

const run = (command) => {
  try {
    execSync(command, { cwd: root, stdio: "inherit" });
  } catch (e) {
    fail(`"${command}" did not pass`);
  }
};
if (!dev) run("node scripts/check-config.js");
run("npm run --silent check");

// ------------------------------------------------------------ what ships

const SHIP_DIRS = ["shared", "sites", "content", "popup", "options", "welcome", "icons"];
const SHIP_EXTENSIONS = new Set([".js", ".css", ".html", ".png"]);
const files = ["manifest.json", "background.js"];
for (const dir of SHIP_DIRS) {
  for (const name of fs.readdirSync(path.join(root, dir)).sort()) {
    if (SHIP_EXTENSIONS.has(path.extname(name))) files.push(`${dir}/${name}`);
  }
}

// Every file the manifest and pages point to must be in the zip
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const referenced = new Set([
  ...manifest.content_scripts.flatMap((c) => c.js),
  manifest.background.service_worker,
  manifest.action.default_popup,
  manifest.options_ui.page,
  ...Object.values(manifest.icons),
  ...Object.values(manifest.action.default_icon),
  "welcome/welcome.html"
]);
for (const page of ["popup/popup.html", "options/options.html", "welcome/welcome.html"]) {
  const html = fs.readFileSync(path.join(root, page), "utf8");
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    referenced.add(path.posix.normalize(path.posix.join(path.posix.dirname(page), ref)));
  }
}
const background = fs.readFileSync(path.join(root, "background.js"), "utf8");
for (const [, list] of background.matchAll(/importScripts\(([^)]*)\)/g)) {
  for (const f of list.split(",")) referenced.add(f.trim().replace(/^"|"$/g, ""));
}
const missing = [...referenced].filter((f) => !files.includes(f));
if (missing.length) fail(`referenced but not shipped: ${missing.join(", ")}`);

// ------------------------------------------------------------ zip (stored as deflate)

const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
const dosDate = (d) => (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
// A fixed timestamp keeps builds of the same source byte-identical
const stamp = new Date(2026, 0, 1, 0, 0, 0);

const locals = [];
const centrals = [];
let offset = 0;
for (const name of files) {
  const data = fs.readFileSync(path.join(root, name));
  const packed = zlib.deflateRawSync(data, { level: 9 });
  const crc = zlib.crc32(data);
  const nameBytes = Buffer.from(name, "utf8");

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4); // version needed
  local.writeUInt16LE(0x0800, 6); // UTF-8 names
  local.writeUInt16LE(8, 8); // deflate
  local.writeUInt16LE(dosTime(stamp), 10);
  local.writeUInt16LE(dosDate(stamp), 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBytes.length, 26);
  locals.push(local, nameBytes, packed);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4); // made by
  central.writeUInt16LE(20, 6); // version needed
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(dosTime(stamp), 12);
  central.writeUInt16LE(dosDate(stamp), 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(packed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBytes.length, 28);
  central.writeUInt32LE(offset, 42);
  centrals.push(central, nameBytes);

  offset += local.length + nameBytes.length + packed.length;
}
const centralSize = centrals.reduce((n, b) => n + b.length, 0);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(files.length, 8);
end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(centralSize, 12);
end.writeUInt32LE(offset, 16);

const out = path.join(root, "dist", `feedfree-${manifest.version}${dev ? "-dev" : ""}.zip`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([...locals, ...centrals, end]));
const kb = (fs.statSync(out).size / 1024).toFixed(1);
console.log(`\nBuilt ${path.relative(root, out)}: ${files.length} files, ${kb} KB`);
if (dev) console.log("Development build: shared/config.js may still contain placeholders. Don't upload this one.");
