// Fakes for the parts of the chrome.* API the extension uses.
const fakeChrome = (initial = {}) => {
  const store = structuredClone(initial);
  const storageListeners = [];
  const alarms = new Map();
  const alarmListeners = [];
  const on = (list) => ({ addListener: (fn) => list.push(fn) });

  return {
    store: () => store,
    alarms: {
      create: async (name, info) => void alarms.set(name, info),
      clear: async (name) => alarms.delete(name),
      get: async (name) => alarms.get(name),
      all: () => alarms,
      onAlarm: on(alarmListeners),
      fire: async (name) => {
        alarms.delete(name);
        for (const fn of alarmListeners) await fn({ name });
      }
    },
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
          for (const fn of storageListeners) await fn(changes, "local");
        },
        remove: async (key) => {
          const changes = { [key]: { oldValue: store[key], newValue: undefined } };
          delete store[key];
          for (const fn of storageListeners) await fn(changes, "local");
        }
      },
      onChanged: on(storageListeners)
    },
    tabs: {
      opened: [],
      create: async function (info) {
        this.opened.push(info.url);
      }
    },
    runtime: {
      getURL: (path) => `chrome-extension://test/${path}`,
      onInstalled: {
        listeners: [],
        addListener(fn) {
          this.listeners.push(fn);
        }
      },
      onStartup: {
        listeners: [],
        addListener(fn) {
          this.listeners.push(fn);
        }
      },
      onMessage: {
        listeners: [],
        addListener(fn) {
          this.listeners.push(fn);
        }
      }
    }
  };
};

// Lets queued promise callbacks (the storage listener's async work) finish
const settle = () => new Promise((r) => setTimeout(r, 0));

module.exports = { fakeChrome, settle };
