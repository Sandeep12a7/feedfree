// In-memory stand-in for chrome.storage and chrome.alarms, so the content script
// and popup can run on an ordinary web page for testing. Not part of the extension.
(() => {
  const listeners = [];
  const store = {};
  window.chrome = {
    storage: {
      local: {
        // Like Chrome: one key, a list of keys, or everything
        get: async (keys) => {
          if (keys == null) return structuredClone(store);
          const list = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, structuredClone(store[k])]));
        },
        set: async (items) => {
          const changes = {};
          for (const [k, v] of Object.entries(items)) {
            changes[k] = { oldValue: store[k], newValue: structuredClone(v) };
            store[k] = structuredClone(v);
          }
          // Like Chrome: other listeners hear about it after the write resolves
          setTimeout(() => listeners.forEach((fn) => fn(changes, "local")), 0);
        },
        remove: async (key) => {
          const changes = { [key]: { oldValue: store[key], newValue: undefined } };
          delete store[key];
          setTimeout(() => listeners.forEach((fn) => fn(changes, "local")), 0);
        }
      },
      onChanged: { addListener: (fn) => listeners.push(fn) }
    },
    alarms: { create: async () => {}, clear: async () => {}, onAlarm: { addListener() {} } },
    runtime: {
      // Messages a content script sends are kept here for tests to inspect
      sent: [],
      // Tests can set `reply` to answer requests the way the service worker would
      reply: null,
      sendMessage: async (message) => {
        window.chrome.runtime.sent.push(message);
        return window.chrome.runtime.reply?.(message);
      },
      openOptionsPage: () => {},
      getManifest: () => ({ version: "dev" }),
      getURL: (path) => new URL(`../${path}`, location.href).href
    },
    tabs: { create: async () => {} }
  };
})();
