// Performance check for the harness page. Paste into the console on
// /dev/harness.html?instrument and on /dev/harness.html?instrument&nocontent,
// then compare. Simulates a busy feed (infinite scroll adding posts every 50 ms
// for 3 s) and reports time spent in callbacks, frame times, long tasks, layout
// shift and heap growth. Frame times only mean something with the tab visible.
// Not part of the extension.
(async () => {
  const column = document.getElementById("column");
  const shifts = [];
  new PerformanceObserver((list) => shifts.push(...list.getEntries())).observe({ type: "layout-shift", buffered: true });
  const longTasks = [];
  try {
    new PerformanceObserver((list) => longTasks.push(...list.getEntries())).observe({ type: "longtask" });
  } catch (e) {
    // longtask isn't available everywhere
  }

  const frames = [];
  let last = performance.now();
  let running = true;
  const tick = (now) => {
    frames.push(now - last);
    last = now;
    if (running) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const heapBefore = performance.memory?.usedJSHeapSize ?? 0;
  const callbacksBefore = { ...(window.__callbackTime ?? {}) };
  const started = performance.now();
  for (let batch = 0; batch < 60; batch++) {
    for (let i = 0; i < 20; i++) {
      const post = document.createElement("article");
      post.innerHTML =
        "<header><b>Someone</b> <time>now</time></header><p>Post text that goes on for a while.</p><footer>12 likes</footer>";
      column.append(post);
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  running = false;
  await new Promise((r) => setTimeout(r, 200));

  // A hidden tab may draw no frames at all; report zeros rather than fail
  const sorted = frames.length ? [...frames].sort((a, b) => a - b) : [0];
  if (!frames.length) frames.push(0);
  const after = window.__callbackTime ?? {};
  const spent = (key) => +((after[key] ?? 0) - (callbacksBefore[key] ?? 0)).toFixed(2);
  return {
    seconds: +((performance.now() - started) / 1000).toFixed(1),
    posts: column.querySelectorAll("article").length,
    // FeedFree's renders run from timers; its observer callback only queues one
    timerCallbackMs: spent("timerMs"),
    timerCallbacks: spent("timers"),
    observerCallbackMs: spent("observerMs"),
    observerCallbacks: spent("observers"),
    frames: frames.length,
    avgFrameMs: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(2),
    p95FrameMs: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
    maxFrameMs: +sorted.at(-1).toFixed(2),
    longTasks: longTasks.length,
    layoutShift: +shifts
      .filter((s) => !s.hadRecentInput)
      .reduce((a, s) => a + s.value, 0)
      .toFixed(4),
    heapGrowthKB: Math.round(((performance.memory?.usedJSHeapSize ?? 0) - heapBefore) / 1024)
  };
})();
