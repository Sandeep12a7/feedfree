// Renders the store images in store-assets/ to PNGs in store-assets/out/:
//   screenshot-1..5.png (1280x800), promo-tile.png (440x280),
//   lemon-squeezy-product.png (1600x1200)
//
// Run: node scripts/make-store-assets.js
// Needs Google Chrome or Microsoft Edge installed. Serves the repository on a
// local port for the duration, and uses a throwaway browser profile.
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
// Async on purpose: a synchronous call would block this process from serving the pages Chrome asks for
const run = promisify(execFile);

const root = path.join(__dirname, "..");
const out = path.join(root, "store-assets", "out");

const BROWSERS = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
];
const browser = BROWSERS.find((b) => fs.existsSync(b));
if (!browser) {
  console.error("No Chrome or Edge found; install one, or add its path to BROWSERS.");
  process.exit(1);
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const ASSETS = [
  ...[1, 2, 3, 4, 5].map((n) => ({ name: `screenshot-${n}.png`, page: `shot.html?n=${n}`, size: [1280, 800] })),
  { name: "promo-tile.png", page: "tile.html", size: [440, 280] },
  { name: "lemon-squeezy-product.png", page: "product.html", size: [1600, 1200] }
];

server.listen(0, "127.0.0.1", async () => {
  const port = server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "feedfree-shots-"));
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const asset of ASSETS) {
      const target = path.join(out, asset.name);
      await run(
        browser,
        [
          "--headless=new",
          "--disable-gpu",
          "--hide-scrollbars",
          "--no-first-run",
          "--force-device-scale-factor=1",
          `--user-data-dir=${profile}`,
          `--window-size=${asset.size.join(",")}`,
          "--virtual-time-budget=5000",
          `--screenshot=${target}`,
          `http://127.0.0.1:${port}/store-assets/${asset.page}`
        ],
        { timeout: 60_000 }
      );
      console.log(`wrote store-assets/out/${asset.name}`);
    }
  } finally {
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }
});
