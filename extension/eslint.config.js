// ESLint: recommended rules plus a few that catch real mistakes in this code.
// Globals are listed by hand (instead of the `globals` package) to keep
// dependencies to eslint and prettier only. @eslint/js ships with eslint.
const js = require("@eslint/js");

const readonly = (names) => Object.fromEntries(names.map((n) => [n, "readonly"]));

const browser = readonly([
  "window",
  "document",
  "location",
  "history",
  "navigator",
  "navigation",
  "console",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "requestAnimationFrame",
  "getComputedStyle",
  "matchMedia",
  "MutationObserver",
  "Event",
  "URL",
  "URLSearchParams",
  "Blob",
  "fetch",
  "confirm",
  "structuredClone",
  "globalThis",
  "performance",
  "PerformanceObserver"
]);
const extension = readonly(["chrome", "importScripts"]);
const node = readonly(["require", "module", "__dirname", "process", "Buffer", "console", "structuredClone", "fetch", "URLSearchParams"]);

module.exports = [
  { ignores: ["node_modules/**", "dist/**"] },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: { ecmaVersion: 2023, sourceType: "script", globals: { ...browser, ...extension, module: "readonly" } },
    rules: {
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-var": "error",
      "prefer-const": "error",
      "no-implicit-globals": "error"
    }
  },
  {
    files: ["tests/**/*.js", "scripts/**/*.js", "eslint.config.js"],
    languageOptions: { globals: node }
  }
];
