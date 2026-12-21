// Trial and license rules, plus the Lemon Squeezy license API calls.
//
// Be clear-eyed about what this is: every check here runs on the user's own
// computer, so anyone determined can bypass it (edit storage, patch the code,
// reinstall to restart the trial). That's accepted. The goal is an honest nudge
// for honest people, not DRM. Don't add obfuscation or extra servers for it.
//
// What leaves the computer, and only when activating, re-checking (about weekly)
// or deactivating: the license key, the instance id Lemon Squeezy gave us, and the
// instance name "FeedFree on Chrome". Nothing about browsing.
(function (root) {
  const DAY = 24 * 60 * 60 * 1000;
  const RECHECK_EVERY = 7 * DAY; // re-validate an active license this often
  const OFFLINE_GRACE = 30 * DAY; // keep working this long without a successful check
  const RETRY_AFTER = 6 * 60 * 60 * 1000; // after a failed (offline) check, wait this long
  const API = "https://api.lemonsqueezy.com/v1/licenses";
  const INSTANCE_NAME = "FeedFree on Chrome";

  // ------------------------------------------------------------ access rules

  // license: { key, instanceId, status, validatedAt, checkedAt } or undefined
  // trial:   { startedAt } or undefined
  // Returns { allowed, reason, daysLeft? } where reason is one of:
  //   "licensed", "trial", "trial-ended", "check-needed" (offline too long), "license-invalid"
  const access = (license, trial, trialDays, now = Date.now()) => {
    if (license?.status === "active") {
      if (now - license.validatedAt <= OFFLINE_GRACE) return { allowed: true, reason: "licensed" };
      return { allowed: false, reason: "check-needed" };
    }
    const startedAt = trial?.startedAt ?? now; // no record yet: the trial starts now
    const left = startedAt + trialDays * DAY - now;
    if (left > 0) return { allowed: true, reason: "trial", daysLeft: Math.ceil(left / DAY) };
    // A key that was refunded or disabled ends access the same way a finished trial does
    return { allowed: false, reason: license ? "license-invalid" : "trial-ended" };
  };

  const isCheckDue = (license, now = Date.now()) =>
    license?.status === "active" && now - license.validatedAt >= RECHECK_EVERY && now - (license.checkedAt ?? 0) >= RETRY_AFTER;

  // ------------------------------------------------------------ API responses

  // Lemon Squeezy answers with JSON even for errors (404 for an unknown key).
  // Anything else (no network, a 500 page) is "offline": not the key's fault.
  const post = async (fetchFn, endpoint, fields) => {
    let res;
    try {
      res = await fetchFn(`${API}/${endpoint}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(fields).toString()
      });
    } catch (e) {
      return { offline: true };
    }
    if (res.status >= 500) return { offline: true };
    try {
      return { data: await res.json() };
    } catch (e) {
      return { offline: true };
    }
  };

  // The key must belong to this store and product (when configured)
  const isOurProduct = (meta, config) =>
    (config.LEMON_SQUEEZY_STORE_ID == null || meta?.store_id === config.LEMON_SQUEEZY_STORE_ID) &&
    (config.LEMON_SQUEEZY_PRODUCT_ID == null || meta?.product_id === config.LEMON_SQUEEZY_PRODUCT_ID);

  // Turns Lemon Squeezy's error text into something a customer can act on
  const friendlyError = (error) => {
    const text = String(error ?? "").toLowerCase();
    if (text.includes("not found")) return "That key wasn't recognised. Check it against your receipt email.";
    if (text.includes("activation limit"))
      return "This key is already active on its maximum number of computers. Deactivate it on one of them first, or contact support.";
    if (text.includes("expired")) return "This key has expired.";
    if (text.includes("disabled")) return "This key has been disabled. If you think that's a mistake, contact support.";
    return error ? `Lemon Squeezy said: ${error}` : "That key couldn't be activated.";
  };

  // Each returns { ok, license?, message? }. `license` is the record to store.
  const activate = async (fetchFn, config, rawKey, now = Date.now()) => {
    const key = String(rawKey ?? "").trim();
    if (!key) return { ok: false, message: "Paste your license key first." };
    const { offline, data } = await post(fetchFn, "activate", { license_key: key, instance_name: INSTANCE_NAME });
    if (offline) return { ok: false, message: "Couldn't reach Lemon Squeezy. Check your connection and try again." };
    if (!data.activated) return { ok: false, message: friendlyError(data.error) };
    if (!isOurProduct(data.meta, config)) {
      // Release the activation we just used up on someone else's product key
      await post(fetchFn, "deactivate", { license_key: key, instance_id: data.instance?.id ?? "" });
      return { ok: false, message: "That key is for a different product." };
    }
    return {
      ok: true,
      license: { key, instanceId: data.instance.id, status: "active", validatedAt: now, checkedAt: now }
    };
  };

  // Re-check an active license. Offline keeps the old record (grace period applies).
  const validate = async (fetchFn, config, license, now = Date.now()) => {
    const { offline, data } = await post(fetchFn, "validate", { license_key: license.key, instance_id: license.instanceId });
    if (offline) return { ok: false, license: { ...license, checkedAt: now } };
    if (data.valid && data.license_key?.status === "active" && isOurProduct(data.meta, config)) {
      return { ok: true, license: { ...license, status: "active", validatedAt: now, checkedAt: now } };
    }
    // Refunded, disabled, expired, deactivated elsewhere, or not our product
    return {
      ok: false,
      license: { ...license, status: "invalid", checkedAt: now },
      message: friendlyError(data.error ?? data.license_key?.status)
    };
  };

  // Frees this computer's seat. The local record is removed whatever the answer.
  const deactivate = async (fetchFn, license) => {
    const { offline, data } = await post(fetchFn, "deactivate", { license_key: license.key, instance_id: license.instanceId });
    if (offline)
      return {
        ok: false,
        message: "Removed from this computer, but Lemon Squeezy couldn't be reached to free the seat. Contact support if you need it freed."
      };
    // An unknown key or instance is already gone, which is what was asked for
    const ok = Boolean(data.deactivated) || /not found/i.test(data.error ?? "");
    return { ok, message: ok ? "This computer is deactivated." : friendlyError(data.error) };
  };

  // "ABCD-…-WXYZ" for display, so the full key isn't on screen
  const maskKey = (key) => (key && key.length > 8 ? `${key.slice(0, 4)}…${key.slice(-4)}` : (key ?? ""));

  const License = {
    DAY,
    access,
    isCheckDue,
    activate,
    validate,
    deactivate,
    maskKey
  };
  root.FeedFreeLicense = License;
  if (typeof module !== "undefined") module.exports = License;
})(globalThis);
