// Options page: intent prompt, schedule, never-hide pages, quotes and backup.
// Every change is saved straight away.
(async () => {
  const FF = globalThis.FeedFree;
  const api = globalThis.chrome;
  const $ = (id) => document.getElementById(id);
  const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const CATEGORY_NAMES = { vibes: "FeedFree vibes", time: "Time", focus: "Focus", calm: "Calm", outside: "Go outside" };
  const KIND_NAMES = {
    quote: "Quotes",
    challenge: "Tiny challenges (do one, get a win)",
    breathe: "One-minute breathing",
    eyes: "20-second eye breaks"
  };

  let settings = await FF.load(api);

  // ------------------------------------------------------------ saving

  let savedTimer = null;
  const showSaved = (text = "Saved") => {
    const note = $("saved");
    note.textContent = text;
    note.classList.add("show");
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => note.classList.remove("show"), 1500);
  };

  const change = async (fn) => {
    settings = await FF.update(api, fn);
    render();
    showSaved();
  };

  const el = (tag, props = {}, children = []) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  // ------------------------------------------------------------ build once

  $("intent").addEventListener("change", (e) => change((s) => ({ ...s, intentMode: e.target.checked })));

  $("schedule-on").addEventListener("change", (e) => change((s) => ({ ...s, schedule: { ...s.schedule, enabled: e.target.checked } })));
  // Monday first, the way most weeks are planned
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const box = el("input", { type: "checkbox", value: String(day) });
    box.addEventListener("change", () =>
      change((s) => {
        const days = new Set(s.schedule.days);
        if (box.checked) days.add(day);
        else days.delete(day);
        return { ...s, schedule: { ...s.schedule, days: [...days] } };
      })
    );
    $("days").append(el("label", {}, [box, DAY_NAMES[day]]));
  }
  for (const id of ["start", "end"]) {
    $(id).addEventListener("change", (e) => {
      if (e.target.value) change((s) => ({ ...s, schedule: { ...s.schedule, [id]: e.target.value } }));
    });
  }

  $("never-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const place = FF.normalizePlace($("never-input").value);
    if (!place) {
      $("never-error").textContent = "Enter a web address, like reddit.com/r/learnprogramming";
      return;
    }
    $("never-error").textContent = "";
    $("never-input").value = "";
    change((s) => ({ ...s, neverHide: [...s.neverHide, place] }));
  });

  for (const radio of document.querySelectorAll('input[name="show"]')) {
    radio.addEventListener("change", () => change((s) => ({ ...s, showQuotes: radio.value === "quote" })));
  }
  for (const kind of FF.CARD_KINDS) {
    const box = el("input", { type: "checkbox", id: `kind-${kind}` });
    box.addEventListener("change", () => change((s) => ({ ...s, cardKinds: { ...s.cardKinds, [kind]: box.checked } })));
    $("card-kinds").append(el("label", { className: "check" }, [box, el("span", { textContent: KIND_NAMES[kind] })]));
  }
  $("motion").addEventListener("change", (e) => change((s) => ({ ...s, motion: e.target.checked })));
  $("look").addEventListener("change", (e) => change((s) => ({ ...s, look: e.target.value })));
  $("pause-delay").addEventListener("change", (e) => change((s) => ({ ...s, pauseDelay: e.target.checked })));
  $("builtin").addEventListener("change", (e) => change((s) => ({ ...s, builtinQuotes: e.target.checked })));
  for (const category of FF.QUOTE_CATEGORIES) {
    const count = globalThis.FEEDFREE_QUOTES.filter((q) => q.category === category).length;
    const box = el("input", { type: "checkbox", id: `cat-${category}` });
    box.addEventListener("change", () => change((s) => ({ ...s, quoteCategories: { ...s.quoteCategories, [category]: box.checked } })));
    $("categories").append(
      el("label", { className: "check" }, [box, el("span", { textContent: `${CATEGORY_NAMES[category]} (${count})` })])
    );
  }
  $("quote-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("quote-text").value.trim();
    if (!text) return;
    const source = $("quote-source").value.trim();
    $("quote-text").value = "";
    $("quote-source").value = "";
    change((s) => ({ ...s, customQuotes: [...s.customQuotes, { id: FF.newId(), text, source }] }));
  });

  // ------------------------------------------------------------ backup

  $("export").addEventListener("click", () => {
    const blob = new Blob([FF.exportText(settings)], { type: "application/json" });
    const link = el("a", { href: URL.createObjectURL(blob), download: `feedfree-settings-${FF.dayKey(new Date())}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    $("backup-status").textContent = "Settings exported.";
  });

  $("import").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // so choosing the same file again still fires
    if (!file) return;
    try {
      const imported = FF.importText(await file.text());
      await change(() => imported);
      $("backup-status").textContent = `Settings loaded from ${file.name}.`;
    } catch (err) {
      $("backup-status").textContent = err.message;
    }
  });

  // ------------------------------------------------------------ report a problem

  const version = api.runtime.getManifest().version;
  $("version").textContent = version;
  for (const site of globalThis.FEEDFREE_SITES) $("report-site").append(el("option", { value: site.title, textContent: site.title }));
  const updateReportLink = () => {
    $("report-link").href = FF.reportLink(globalThis.FEEDFREE_CONFIG.SUPPORT_EMAIL, $("report-site").value, version);
  };
  $("report-site").addEventListener("change", updateReportLink);
  updateReportLink();

  // ------------------------------------------------------------ render

  const removeButton = (label, onClick) =>
    el("button", { type: "button", textContent: "Remove", ariaLabel: `Remove ${label}`, onclick: onClick });

  const scheduleHint = (s) => {
    if (!s.days.length) return "Pick at least one day, or feeds won't be hidden at all.";
    if (s.start === s.end) return "Feeds are hidden all day on the days you picked.";
    if (s.start > s.end) return `Runs overnight: from ${s.start} until ${s.end} the next morning.`;
    return `Feeds are hidden from ${s.start} to ${s.end}, and show the rest of the time.`;
  };

  const render = () => {
    $("intent").checked = settings.intentMode;

    const sched = settings.schedule;
    $("schedule-on").checked = sched.enabled;
    $("schedule-fields").classList.toggle("is-off", !sched.enabled);
    for (const box of $("days").querySelectorAll("input")) box.checked = sched.days.includes(Number(box.value));
    $("start").value = sched.start;
    $("end").value = sched.end;
    $("schedule-hint").textContent = scheduleHint(sched);

    $("never-list").replaceChildren(
      ...settings.neverHide.map((place) =>
        el("li", {}, [
          el("span", { textContent: place }),
          removeButton(place, () => change((s) => ({ ...s, neverHide: s.neverHide.filter((p) => p !== place) })))
        ])
      )
    );

    for (const radio of document.querySelectorAll('input[name="show"]')) radio.checked = (radio.value === "quote") === settings.showQuotes;
    $("quote-fields").classList.toggle("is-off", !settings.showQuotes);
    $("builtin").checked = settings.builtinQuotes;
    $("categories").classList.toggle("is-off", !settings.builtinQuotes);
    for (const category of FF.QUOTE_CATEGORIES) {
      const box = $(`cat-${category}`);
      box.checked = settings.quoteCategories[category];
      box.disabled = !settings.builtinQuotes;
    }

    $("quote-list").replaceChildren(
      ...settings.customQuotes.map((q) =>
        el("li", {}, [
          el("span", {}, [q.text, ...(q.source ? [el("span", { className: "source", textContent: ` — ${q.source}` })] : [])]),
          removeButton("this quote", () => change((s) => ({ ...s, customQuotes: s.customQuotes.filter((c) => c.id !== q.id) })))
        ])
      )
    );
    const total = FF.availableQuotes(settings, globalThis.FEEDFREE_QUOTES).length;
    $("quote-count").textContent =
      total === 0
        ? "No quotes selected: the space will show a short default line."
        : `${total} quote${total === 1 ? "" : "s"} in rotation.`;

    for (const kind of FF.CARD_KINDS) $(`kind-${kind}`).checked = settings.cardKinds[kind];
    $("motion").checked = settings.motion;
    $("look").value = settings.look;
    $("pause-delay").checked = settings.pauseDelay;

    // Favourites: built-in quotes by id, your own quotes by id
    const quotesByKey = new Map(
      FF.availableQuotes({ ...settings, builtinQuotes: true, quoteCategories: {} }, globalThis.FEEDFREE_QUOTES).map((q) => [q.key, q])
    );
    const favs = settings.favorites.map((key) => quotesByKey.get(key)).filter(Boolean);
    $("fav-list").replaceChildren(
      ...(favs.length
        ? favs.map((q) =>
            el("li", {}, [
              el("span", {}, [q.text, el("span", { className: "source", textContent: ` — ${q.source}` })]),
              removeButton("this favourite", () => change((s) => FF.toggleFavorite(s, q.key)))
            ])
          )
        : [el("li", { className: "empty" }, [el("span", { className: "source", textContent: "No favourites yet." })])])
    );
  };

  render();
  // Stay in step if the popup changes something while this page is open
  api.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.settings) {
      settings = FF.normalize(changes.settings.newValue);
      render();
    }
  });
})();
