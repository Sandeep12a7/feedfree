// Trial, grace period and Lemon Squeezy response handling.
const test = require("node:test");
const assert = require("node:assert/strict");
const LIC = require("../shared/license.js");

const DAY = LIC.DAY;
const NOW = Date.UTC(2026, 9, 29, 12);
const TRIAL_DAYS = 7;
const config = { LEMON_SQUEEZY_STORE_ID: 111, LEMON_SQUEEZY_PRODUCT_ID: 222 };

// A fetch that answers like Lemon Squeezy and records what was sent
const fakeFetch = (respond) => {
  const calls = [];
  const fn = async (url, init) => {
    const fields = Object.fromEntries(new URLSearchParams(init.body));
    calls.push({ endpoint: url.split("/").pop(), fields, init });
    const answer = await respond(url.split("/").pop(), fields);
    if (answer instanceof Error) throw answer;
    return { status: answer.status ?? 200, json: async () => (answer.body === undefined ? JSON.parse("<html>") : answer.body) };
  };
  fn.calls = calls;
  return fn;
};
const meta = { store_id: 111, product_id: 222 };
const activeLicense = { key: "KEY-1234-ABCD", instanceId: "inst-1", status: "active", validatedAt: NOW, checkedAt: NOW };

// ------------------------------------------------------------ access

test("trial: full access for 7 days, counting down", () => {
  const trial = { startedAt: NOW };
  assert.deepEqual(LIC.access(undefined, trial, TRIAL_DAYS, NOW), { allowed: true, reason: "trial", daysLeft: 7 });
  assert.equal(LIC.access(undefined, trial, TRIAL_DAYS, NOW + 6.5 * DAY).daysLeft, 1);
  assert.deepEqual(LIC.access(undefined, trial, TRIAL_DAYS, NOW + 7 * DAY), { allowed: false, reason: "trial-ended" });
});

test("no trial record yet counts as a trial that just started", () => {
  assert.equal(LIC.access(undefined, undefined, TRIAL_DAYS, NOW).reason, "trial");
});

test("active license: allowed through the 30-day offline grace, then needs a check", () => {
  const old = { startedAt: NOW - 100 * DAY };
  assert.equal(LIC.access(activeLicense, old, TRIAL_DAYS, NOW + 29 * DAY).reason, "licensed");
  assert.deepEqual(LIC.access(activeLicense, old, TRIAL_DAYS, NOW + 31 * DAY), { allowed: false, reason: "check-needed" });
});

test("invalid license: falls back to the trial if it's still running, otherwise blocked", () => {
  const invalid = { ...activeLicense, status: "invalid" };
  assert.equal(LIC.access(invalid, { startedAt: NOW }, TRIAL_DAYS, NOW).reason, "trial");
  assert.deepEqual(LIC.access(invalid, { startedAt: NOW - 30 * DAY }, TRIAL_DAYS, NOW), { allowed: false, reason: "license-invalid" });
});

test("re-check is weekly, and waits 6 hours after a failed attempt", () => {
  assert.equal(LIC.isCheckDue(activeLicense, NOW + 6 * DAY), false);
  assert.equal(LIC.isCheckDue(activeLicense, NOW + 7 * DAY), true);
  const triedRecently = { ...activeLicense, checkedAt: NOW + 7 * DAY };
  assert.equal(LIC.isCheckDue(triedRecently, NOW + 7 * DAY + 60 * 60 * 1000), false);
  assert.equal(LIC.isCheckDue(triedRecently, NOW + 7 * DAY + 6 * 60 * 60 * 1000), true);
  assert.equal(LIC.isCheckDue(undefined, NOW), false);
});

// ------------------------------------------------------------ activate

test("activate: success stores key and instance, sends only key and instance name", async () => {
  const fetch = fakeFetch(() => ({ body: { activated: true, license_key: { status: "active" }, instance: { id: "inst-9" }, meta } }));
  const r = await LIC.activate(fetch, config, "  KEY-1  ", NOW);
  assert.equal(r.ok, true);
  assert.deepEqual(r.license, { key: "KEY-1", instanceId: "inst-9", status: "active", validatedAt: NOW, checkedAt: NOW });
  assert.equal(fetch.calls.length, 1);
  assert.equal(fetch.calls[0].endpoint, "activate");
  assert.deepEqual(fetch.calls[0].fields, { license_key: "KEY-1", instance_name: "FeedFree on Chrome" });
  assert.equal(fetch.calls[0].init.method, "POST");
});

test("activate: unknown key (Lemon Squeezy's real 404 reply) gives a clear message", async () => {
  const fetch = fakeFetch(() => ({ status: 404, body: { activated: false, error: "license_key not found." } }));
  const r = await LIC.activate(fetch, config, "nope", NOW);
  assert.equal(r.ok, false);
  assert.match(r.message, /wasn't recognised/);
});

test("activate: activation limit reached", async () => {
  const fetch = fakeFetch(() => ({ status: 400, body: { activated: false, error: "This license key has reached the activation limit." } }));
  assert.match((await LIC.activate(fetch, config, "k", NOW)).message, /maximum number of computers/);
});

test("activate: a key for another product is refused and its activation released", async () => {
  const fetch = fakeFetch((endpoint) =>
    endpoint === "activate"
      ? {
          body: { activated: true, license_key: { status: "active" }, instance: { id: "inst-x" }, meta: { store_id: 111, product_id: 999 } }
        }
      : { body: { deactivated: true } }
  );
  const r = await LIC.activate(fetch, config, "other", NOW);
  assert.equal(r.ok, false);
  assert.match(r.message, /different product/);
  assert.deepEqual(
    fetch.calls.map((c) => c.endpoint),
    ["activate", "deactivate"]
  );
  assert.equal(fetch.calls[1].fields.instance_id, "inst-x");
});

test("activate: offline or server error is not blamed on the key", async () => {
  for (const answer of [new TypeError("Failed to fetch"), { status: 502, body: {} }, { status: 200, body: undefined }]) {
    const r = await LIC.activate(
      fakeFetch(() => answer),
      config,
      "k",
      NOW
    );
    assert.equal(r.ok, false);
    assert.match(r.message, /Couldn't reach Lemon Squeezy/);
  }
});

test("activate: empty key never calls the network", async () => {
  const fetch = fakeFetch(() => ({ body: {} }));
  assert.equal((await LIC.activate(fetch, config, "   ", NOW)).ok, false);
  assert.equal(fetch.calls.length, 0);
});

test("product check is skipped while store and product ids aren't configured", async () => {
  const fetch = fakeFetch(() => ({
    body: { activated: true, license_key: { status: "active" }, instance: { id: "i" }, meta: { store_id: 5, product_id: 6 } }
  }));
  assert.equal((await LIC.activate(fetch, { LEMON_SQUEEZY_STORE_ID: null, LEMON_SQUEEZY_PRODUCT_ID: null }, "k", NOW)).ok, true);
});

// ------------------------------------------------------------ validate

test("validate: still valid refreshes the check date", async () => {
  const fetch = fakeFetch(() => ({ body: { valid: true, license_key: { status: "active" }, meta } }));
  const r = await LIC.validate(fetch, config, activeLicense, NOW + 8 * DAY);
  assert.equal(r.ok, true);
  assert.equal(r.license.validatedAt, NOW + 8 * DAY);
  assert.deepEqual(fetch.calls[0].fields, { license_key: "KEY-1234-ABCD", instance_id: "inst-1" });
});

test("validate: refunded or disabled key becomes invalid", async () => {
  const fetch = fakeFetch(() => ({ body: { valid: false, license_key: { status: "disabled" }, meta } }));
  const r = await LIC.validate(fetch, config, activeLicense, NOW + 8 * DAY);
  assert.equal(r.license.status, "invalid");
  assert.match(r.message, /disabled/);
});

test("validate: offline keeps the license active and only records the attempt", async () => {
  const r = await LIC.validate(
    fakeFetch(() => new TypeError("offline")),
    config,
    activeLicense,
    NOW + 8 * DAY
  );
  assert.equal(r.license.status, "active");
  assert.equal(r.license.validatedAt, NOW);
  assert.equal(r.license.checkedAt, NOW + 8 * DAY);
});

// ------------------------------------------------------------ deactivate

test("deactivate: success, already gone, and offline", async () => {
  assert.equal(
    (
      await LIC.deactivate(
        fakeFetch(() => ({ body: { deactivated: true } })),
        activeLicense
      )
    ).ok,
    true
  );
  const gone = await LIC.deactivate(
    fakeFetch(() => ({ status: 404, body: { deactivated: false, error: "license_key not found." } })),
    activeLicense
  );
  assert.equal(gone.ok, true);
  assert.equal(gone.message, "This computer is deactivated.");
  const offline = await LIC.deactivate(
    fakeFetch(() => new TypeError("offline")),
    activeLicense
  );
  assert.equal(offline.ok, false);
  assert.match(offline.message, /couldn't be reached/);
});

test("keys are masked for display", () => {
  assert.equal(LIC.maskKey("ABCD-1234-5678-WXYZ"), "ABCD…WXYZ");
});
