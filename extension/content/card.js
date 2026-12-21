// The card shown where the feed was: an animated "aura" card with a quote, a
// small challenge, a breathing exercise or a 20-second eye break. Loaded before
// content/content.js, which decides what to show and when.
//
// Everything is drawn with HTML and CSS inside a shadow root: no images, no
// network, nothing from the page. Motion stops when the user turns it off or the
// system asks for reduced motion.
(function (root) {
  const KINDS = {
    quote: { tag: "✦ Quote", palette: ["#7c3aed", "#db2777", "#f97316"] },
    challenge: { tag: "⚡ Challenge", palette: ["#047857", "#0d9488", "#65a30d"] },
    breathe: { tag: "🫧 Breathe", palette: ["#1d4ed8", "#0891b2", "#7c3aed"] },
    eyes: { tag: "👀 Eye break", palette: ["#15803d", "#ca8a04", "#0369a1"] },
    intent: { tag: "🧭 Quick check", palette: ["#4338ca", "#be185d", "#0f766e"] }
  };
  const CHEERS = [
    "Let's go! That's a win.",
    "W. Absolute W.",
    "Your future self is cheering.",
    "Main character move.",
    "Streak secured. Keep going.",
    "Look at you, doing things."
  ];
  const BREATH = [
    ["Breathe in", 4, "in"],
    ["Hold", 4, "hold"],
    ["Breathe out", 4, "out"],
    ["Hold", 4, "rest"]
  ];
  const BREATH_ROUNDS = 4;
  // Card styles; the "mix" setting picks one per card
  const LOOKS = ["datamosh", "blob", "flashlight", "receipt", "crt", "dither", "phosphor"];
  const EYE_SECONDS = 20;
  const RING = 2 * Math.PI * 46;

  const CSS = `
    /* Full width even inside flex containers (YouTube), or the card collapses */
    :host { all: initial; display: block; box-sizing: border-box; width: 100%; min-width: 0; flex: 1 1 100%; align-self: stretch; }
    .stage { width: 100%; }
    * { box-sizing: border-box; }
    /* Centred in the screen space a feed would fill, clear of sticky site headers */
    .stage { display: flex; justify-content: center; align-items: center; padding: 40px 16px 36px;
             min-height: max(460px, calc(100vh - 170px));
             font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .card { position: relative; width: min(640px, 100%); min-width: min(320px, calc(100vw - 32px)); height: 380px; border-radius: 26px; overflow: hidden;
            isolation: isolate; color: #fff; display: grid; grid-template-rows: 48px minmax(0, 1fr) auto 64px; grid-template-columns: minmax(0, 1fr);
            container-type: inline-size;
            padding: 18px 22px 16px; background: #1e1b4b;
            box-shadow: 0 1px 0 rgba(255,255,255,.08) inset, 0 18px 50px rgba(15,10,40,.28); }
    :host([data-theme="dark"]) .card { box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 18px 50px rgba(0,0,0,.6); }

    /* Aura: three soft blobs drifting behind a shade that keeps text readable */
    .aura { position: absolute; inset: 0; z-index: -2; overflow: hidden; }
    .blob { position: absolute; width: 62%; aspect-ratio: 1; border-radius: 50%; filter: blur(46px); opacity: .9;
            transition: background-color .7s ease; }
    .b1 { background: var(--c1); left: -14%; top: -30%; animation: drift1 16s ease-in-out infinite alternate; }
    .b2 { background: var(--c2); right: -18%; top: 10%; animation: drift2 19s ease-in-out infinite alternate; }
    .b3 { background: var(--c3); left: 22%; bottom: -46%; animation: drift3 22s ease-in-out infinite alternate; }
    @keyframes drift1 { to { transform: translate(28%, 22%) scale(1.15); } }
    @keyframes drift2 { to { transform: translate(-30%, 18%) scale(.9); } }
    @keyframes drift3 { to { transform: translate(-18%, -26%) scale(1.2); } }
    .shade { position: absolute; inset: 0; z-index: -1;
             background: linear-gradient(180deg, rgba(8,6,24,.30), rgba(8,6,24,.48)); }

    .top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .tag { flex: none; white-space: nowrap; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
           padding: 6px 11px; border-radius: 999px; background: rgba(255,255,255,.16); backdrop-filter: blur(6px); }
    .chip { font-size: 13px; font-weight: 600; opacity: .92; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .back { font: inherit; font-size: 13px; font-weight: 700; color: #fff; cursor: pointer; border: 0;
            padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,.22); }

    .body { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
            gap: 10px; min-height: 0; padding: 4px 6px; }
    .text { margin: 0; max-width: 30em; font-weight: 700; letter-spacing: -.012em; line-height: 1.28;
            text-wrap: balance; text-shadow: 0 1px 12px rgba(0,0,0,.18); }
    .text.s1 { font-size: 30px; } .text.s2 { font-size: 25px; } .text.s3 { font-size: 21px; } .text.s4 { font-size: 18px; }
    .by { margin: 0; font-size: 14px; font-weight: 600; opacity: .85; min-height: 1.3em; }
    .by:not(:empty)::before { content: "— "; }
    .by.plain::before { content: ""; }
    .links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 6px; }
    .links a { color: #fff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 8px 14px;
               border-radius: 999px; background: rgba(255,255,255,.18); }
    .links a:hover { background: rgba(255,255,255,.3); }

    /* Breathing circle and eye-break ring */
    .visual { display: none; position: relative; width: 112px; height: 112px; place-items: center; }
    .visual.on { display: grid; }
    .orb { position: absolute; inset: 0; border-radius: 50%; background: rgba(255,255,255,.22);
           box-shadow: 0 0 40px rgba(255,255,255,.35); transform: scale(.55); transition: transform 4s ease-in-out; }
    .orb.big { transform: scale(1); }
    .ring { position: absolute; inset: 0; transform: rotate(-90deg); }
    .ring circle { fill: none; stroke-width: 7; }
    .ring .track { stroke: rgba(255,255,255,.2); }
    .ring .bar { stroke: #fff; stroke-linecap: round; stroke-dasharray: ${RING}; stroke-dashoffset: 0; }
    .count { position: relative; font-size: 15px; font-weight: 800; line-height: 1.15; }
    .count small { display: block; font-size: 12px; font-weight: 600; opacity: .85; }

    /* Fixed button row: three slots that never move */
    .actions { display: grid; grid-template-columns: 52px minmax(0, 1fr) minmax(0, 1fr); gap: 10px; align-items: center; }
    button.a { font: inherit; font-size: 15px; font-weight: 700; color: #fff; cursor: pointer; height: 46px;
               border: 1px solid rgba(255,255,255,.35); border-radius: 14px; background: rgba(255,255,255,.12);
               transition: background .15s, transform .1s;
               min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding: 0 10px; }
    button.a:hover { background: rgba(255,255,255,.24); }
    button.a:active { transform: scale(.97); }
    button.primary { background: #fff; color: #1b1340; border-color: #fff; }
    button.primary:hover { background: #f1f0ff; }
    button.fav { font-size: 20px; padding: 0; }
    button.fav[aria-pressed="true"] { background: rgba(255,255,255,.95); color: #e11d48; border-color: #fff; }
    .hidden { visibility: hidden; }
    button:focus-visible, a:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }

    /* Narrow feed columns: tighter spacing and smaller type, same layout */
    @container (max-width: 420px) {
      .top { gap: 6px; }
      .tag { font-size: 11px; padding: 5px 9px; }
      .chip { font-size: 12px; }
      .text.s1 { font-size: 23px; } .text.s2 { font-size: 20px; } .text.s3 { font-size: 17px; } .text.s4 { font-size: 15px; }
      .actions { grid-template-columns: 44px minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
      button.a { font-size: 14px; padding: 0 6px; }
    }

    /* Today's one thing */
    .goal { position: relative; z-index: 4; display: flex; align-items: center; gap: 8px; height: 38px; margin-bottom: 8px; padding: 0 6px 0 14px;
            border-radius: 12px; background: rgba(255,255,255,.18); border: 1px solid rgba(255,255,255,.28);
            font-size: 14px; font-weight: 600; min-width: 0; }
    .goal[hidden] { display: none; }
    .goal input { flex: 1; min-width: 0; height: 28px; border: 0; outline: 0; background: transparent; color: inherit;
                  font: inherit; font-weight: 600; }
    .goal input::placeholder { color: inherit; opacity: .7; }
    .goal .gtext { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .goal.done .gtext { text-decoration: line-through; opacity: .75; }
    .goal button { flex: none; height: 28px; padding: 0 12px; border-radius: 9px; border: 0; cursor: pointer;
                   font: inherit; font-size: 13px; font-weight: 700; background: rgba(255,255,255,.9); color: #111; }
    .goal button.ghost { background: transparent; color: inherit; opacity: .7; padding: 0 8px; }
    .card:is([data-look="receipt"], [data-look="dither"]) .goal { background: rgba(0,0,0,.06); }
    .card:is([data-look="receipt"], [data-look="dither"]) .goal button:not(.ghost) { background: #111; color: #fff; }
    .card:is([data-look="crt"], [data-look="phosphor"]) .goal { background: transparent; border: 1px dashed var(--ph); font-family: ui-monospace, Consolas, monospace; }
    .card:is([data-look="crt"], [data-look="phosphor"]) .goal button:not(.ghost) { background: var(--ph); }

    /* One-bit dither, final say: solid white and black over the dots */
    .stage .card[data-look="dither"] button.a { background: #fff; color: #000; border-color: #000; }
    .stage .card[data-look="dither"] button.primary { background: #000; color: #fff; }
    .stage .card[data-look="dither"] button.fav[aria-pressed="true"] { background: #000; color: #fb7185; }
    .stage .card[data-look="dither"] .goal { background: #fff; color: #000; border: 2px solid #000; border-radius: 0;
      box-shadow: 3px 3px 0 #000; font-family: ui-monospace, Consolas, monospace; }
    .stage .card[data-look="dither"] .goal input::placeholder { color: #000; opacity: .55; }
    .stage .card[data-look="dither"] .goal button:not(.ghost) { background: #000; color: #fff; border-radius: 0; }
    .stage .card[data-look="dither"] .goal button.ghost { color: #000; }
    .stage .card[data-look="receipt"] .goal { border-color: rgba(0,0,0,.2); }

    /* Card changes */
    .body.out { opacity: 0; transform: translateY(-6px); transition: opacity .16s, transform .16s; }
    .body.in { animation: rise .32s ease-out; }
    @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
    .card.pop { animation: pop .45s ease-out; }
    @keyframes pop { 30% { transform: scale(1.015); } }

    /* Confetti */
    .confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    .confetti i { position: absolute; left: 50%; top: 58%; width: 8px; height: 12px; border-radius: 2px;
                  background: var(--k); animation: burst 1.1s cubic-bezier(.2,.7,.3,1) forwards; }
    @keyframes burst { to { transform: translate(var(--x), var(--y)) rotate(var(--r)); opacity: 0; } }

    /* ---------------------------------------------------------------- looks */
    .right { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .look { flex: none; width: 32px; height: 32px; border-radius: 50%; border: 0; cursor: pointer; font-size: 15px;
            background: rgba(255,255,255,.16); color: inherit; }
    .look:hover { background: rgba(255,255,255,.28); }
    .glow { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 3; display: none; }
    .fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
    .trk { display: none; position: absolute; width: 30%; aspect-ratio: 1.3; }
    .light { display: none; position: absolute; left: -100%; top: -100%; width: 300%; height: 300%; z-index: 2; pointer-events: none; }
    .top, .actions { position: relative; z-index: 4; }
    .stage { perspective: 1200px; }
    .card { transition: transform .25s ease-out; transform-style: preserve-3d; }
    .text { position: relative; }
    .text .w { display: inline-block; white-space: pre; animation: word .5s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes word { from { opacity: 0; transform: translateY(12px); filter: blur(6px); } }
    .card:is([data-look="crt"], [data-look="phosphor"], [data-look="receipt"], [data-look="dither"]) .text { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; letter-spacing: -.02em; }
    .card:is([data-look="crt"], [data-look="phosphor"], [data-look="receipt"], [data-look="dither"]) .text.s1 { font-size: 25px; } .card:is([data-look="crt"], [data-look="phosphor"], [data-look="receipt"], [data-look="dither"]) .text.s2 { font-size: 21px; } .card:is([data-look="crt"], [data-look="phosphor"], [data-look="receipt"], [data-look="dither"]) .text.s3 { font-size: 18px; } .card:is([data-look="crt"], [data-look="phosphor"], [data-look="receipt"], [data-look="dither"]) .text.s4 { font-size: 15px; }

    /* 01 Datamosh: choppy smeared colour, RGB-split text, glitch slices */
    .card[data-look="datamosh"] { background: #0b0b10; }
    .card[data-look="datamosh"] .blob { border-radius: 14%; opacity: 1; filter: blur(14px) saturate(1.9) contrast(1.5);
      animation-timing-function: steps(10); animation-duration: 4s; }
    .card[data-look="datamosh"] .b1 { width: 90%; aspect-ratio: 3; }
    .card[data-look="datamosh"] .shade { background: repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 2px, transparent 2px 7px),
      linear-gradient(180deg, rgba(5,5,12,.25), rgba(5,5,12,.55)); }
    .card[data-look="datamosh"] .text { text-transform: uppercase; letter-spacing: .01em;
      text-shadow: -3px 0 #ff2a6d, 3px 0 #05d9e8; animation: jitter 1.6s steps(2) infinite; }
    .card[data-look="datamosh"] .text::after { content: attr(data-text); position: absolute; inset: 0; color: #05d9e8;
      text-shadow: 2px 0 #ff2a6d; animation: slice 2.4s steps(1) infinite; }
    @keyframes jitter { 0% { transform: translate(0); } 50% { transform: translate(-1px, 1px); } 100% { transform: translate(1px, 0); } }
    @keyframes slice {
      0% { clip-path: inset(12% 0 76% 0); transform: translateX(-9px); }
      18% { clip-path: inset(58% 0 22% 0); transform: translateX(7px); }
      36% { clip-path: inset(30% 0 56% 0); transform: translateX(-5px); }
      54% { clip-path: inset(82% 0 4% 0); transform: translateX(11px); }
      72% { clip-path: inset(44% 0 41% 0); transform: translateX(-7px); }
      90%, 100% { clip-path: inset(0 0 100% 0); transform: none; }
    }

    /* 02 Blob tracking: moving blobs on a grid, tracker boxes with labels */
    .card[data-look="blob"] { background: #050607; }
    .card[data-look="blob"] .blob { opacity: .95; filter: blur(26px) saturate(1.3); animation-duration: 7s; }
    .card[data-look="blob"] .shade { background:
      linear-gradient(rgba(229,255,63,.07) 1px, transparent 1px) 0 0 / 32px 32px,
      linear-gradient(90deg, rgba(229,255,63,.07) 1px, transparent 1px) 0 0 / 32px 32px, rgba(5,6,7,.35); }
    .card[data-look="blob"] .trk { display: block; border: 1.5px solid #e5ff3f; opacity: .6; }
    /* The goal row sits over the moving trackers: keep it solid enough to read */
    .card[data-look="blob"] .goal { background: rgba(5,6,7,.62); border-color: rgba(229,255,63,.35);
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
    .card[data-look="blob"] .trk::before { content: ""; position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px;
      border-left: 1.5px solid #e5ff3f; border-top: 1.5px solid #e5ff3f; transform: rotate(45deg); }
    .card[data-look="blob"] .trk::after { content: attr(data-label); position: absolute; top: -17px; left: -1.5px; white-space: nowrap;
      font: 700 10px ui-monospace, Consolas, monospace; background: #e5ff3f; color: #000; padding: 1px 5px; }
    /* Trackers roam the upper part of the card only, never over the goal row or the buttons */
    .card[data-look="blob"] .trk { width: 24%; }
    .t1 { left: 7%; top: 16%; animation: trk1 7s ease-in-out infinite alternate; }
    .t2 { right: 7%; top: 20%; animation: trk2 9s ease-in-out infinite alternate; }
    .t3 { left: 40%; top: 30%; animation: trk3 8s ease-in-out infinite alternate; }
    @keyframes trk1 { to { transform: translate(70%, 25%) scale(.85); } }
    @keyframes trk2 { to { transform: translate(-80%, 15%) scale(1.1); } }
    @keyframes trk3 { to { transform: translate(-55%, -35%) scale(.9); } }
    .card[data-look="blob"] :is(.tag, .look) { background: #e5ff3f; color: #000; }

    /* 03 Flash light: a spotlight that follows the pointer (or wanders) */
    .card[data-look="flashlight"] { background: #0a0a0a; }
    .card[data-look="flashlight"] .blob { opacity: .5; filter: blur(50px); }
    .card[data-look="flashlight"] .shade { background: rgba(0,0,0,.45); }
    .card[data-look="flashlight"] .light { display: block;
      background: radial-gradient(circle at center, transparent 0 90px, rgba(0,0,0,.25) 150px, rgba(0,0,0,.84) 250px);
      animation: wander 8s ease-in-out infinite alternate; }
    .card[data-look="flashlight"] .light.lit { animation: none; }
    @keyframes wander { 0% { transform: translate(-190px, -50px); } 50% { transform: translate(40px, 30px); } 100% { transform: translate(200px, -20px); } }
    .card[data-look="flashlight"] .text { color: #fff7e0; text-shadow: 0 0 18px rgba(255,236,170,.45); }

    /* 04 Receipt ticket: thermal paper, monospace, tear lines, barcode */
    .card[data-look="receipt"] { background: #fbfbf6; color: #1b1b1b; border-radius: 6px; }
    .card[data-look="receipt"] .aura { display: none; }
    .card[data-look="receipt"] .shade { background: repeating-linear-gradient(0deg, rgba(0,0,0,.018) 0 1px, transparent 1px 3px); }
    .card[data-look="receipt"] .body { border-top: 2px dashed rgba(0,0,0,.3); border-bottom: 2px dashed rgba(0,0,0,.3); margin: 0 6px 8px; }
    .card[data-look="receipt"] .text { text-transform: uppercase; }
    .card[data-look="receipt"] .by { text-transform: uppercase; letter-spacing: .08em; font-family: ui-monospace, Consolas, monospace; }
    .card[data-look="receipt"] .glow { display: block; inset: auto 24px 5px 24px; height: 7px; border-radius: 0; opacity: .75;
      background: repeating-linear-gradient(90deg, #111 0 2px, transparent 2px 4px, #111 4px 5px, transparent 5px 9px, #111 9px 12px, transparent 12px 14px); }
    .card[data-look="receipt"] :is(.tag, .chip) { font-family: ui-monospace, Consolas, monospace; }

    /* 05 CRT and 07 Pink phosphor: scanlines, glow, flicker, blinking cursor */
    .card:is([data-look="crt"], [data-look="phosphor"]) { --ph: #8dff9a; background: #031a0b; border-radius: 22px;
      box-shadow: inset 0 0 70px rgba(0,0,0,.85), 0 18px 50px rgba(0,0,0,.45); }
    .card[data-look="phosphor"] { --ph: #ff7ad9; background: #1a0414; }
    .card:is([data-look="crt"], [data-look="phosphor"]) .aura { display: none; }
    .card:is([data-look="crt"], [data-look="phosphor"]) .shade { background:
      repeating-linear-gradient(0deg, rgba(0,0,0,.38) 0 1px, transparent 1px 3px),
      radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.55) 100%); }
    .card:is([data-look="crt"], [data-look="phosphor"]) { color: var(--ph); }
    .card:is([data-look="crt"], [data-look="phosphor"]) .text { color: var(--ph);
      text-shadow: 0 0 6px var(--ph), 0 0 20px color-mix(in srgb, var(--ph) 50%, transparent); animation: flicker 3.5s infinite; }
    .card:is([data-look="crt"], [data-look="phosphor"]) .text::after { content: "▌"; margin-left: 4px; animation: blink 1s steps(1) infinite; }
    @keyframes flicker { 0%, 100% { opacity: 1; } 47% { opacity: .96; } 48% { opacity: .82; } 49% { opacity: 1; } 78% { opacity: .93; } }
    @keyframes blink { 50% { opacity: 0; } }
    .card:is([data-look="crt"], [data-look="phosphor"]) :is(.tag, .look) { background: transparent; border: 1px solid var(--ph); color: var(--ph); }
    .card:is([data-look="crt"], [data-look="phosphor"]) :is(.tag, .chip, .by) { font-family: ui-monospace, Consolas, monospace; }
    .card:is([data-look="crt"], [data-look="phosphor"]) button.a { color: var(--ph); border-color: var(--ph); background: transparent; border-radius: 6px;
      font-family: ui-monospace, Consolas, monospace; }
    .card:is([data-look="crt"], [data-look="phosphor"]) button.primary { background: var(--ph); color: #050505; }
    .card:is([data-look="crt"], [data-look="phosphor"]) button.fav[aria-pressed="true"] { background: var(--ph); color: #050505; }

    /* 06 One-bit dither: black dots fading in, a pixel window, hard shadows */
    .card[data-look="dither"] { background: #fff; color: #000; border-radius: 4px; box-shadow: 0 0 0 2px #000, 8px 8px 0 #000; }
    .card[data-look="dither"] .aura { display: none; }
    .card[data-look="dither"] .shade { background: radial-gradient(#000 1.1px, transparent 1.4px) 0 0 / 5px 5px;
      -webkit-mask-image: linear-gradient(160deg, transparent 15%, #000 85%); mask-image: linear-gradient(160deg, transparent 15%, #000 85%); }
    .card[data-look="dither"] .body { background: #fff; border: 2px solid #000; box-shadow: 5px 5px 0 #000; margin: 4px 8px 12px; }
    .card[data-look="dither"] button.a { border-radius: 0; border: 2px solid #000; box-shadow: 3px 3px 0 #000; background: #fff; }
    .card[data-look="dither"] button.primary { background: #000; }
    .card[data-look="dither"] :is(.tag, .look) { background: #000; color: #fff; border-radius: 0; }
    .card[data-look="dither"] .chip { background: #fff; padding: 2px 6px; font-family: ui-monospace, Consolas, monospace; }

    /* Light looks: dark buttons and chips */
    .card:is([data-look="receipt"], [data-look="dither"]) .text { text-shadow: none; }
    .card:is([data-look="receipt"], [data-look="dither"]) button.a { color: #111; border-color: rgba(0,0,0,.25); background: rgba(0,0,0,.04); }
    .card:is([data-look="receipt"], [data-look="dither"]) button.a:hover { background: rgba(0,0,0,.1); }
    .card:is([data-look="receipt"], [data-look="dither"]) button.primary { background: #111; border-color: #111; color: #fff; }
    .card:is([data-look="receipt"], [data-look="dither"]) button.fav[aria-pressed="true"] { background: #111; color: #fb7185; }
    .card:is([data-look="receipt"], [data-look="dither"]) .back { background: rgba(0,0,0,.1); color: #111; }
    .card:is([data-look="receipt"], [data-look="dither"]) .links a { background: rgba(0,0,0,.08); color: #111; }
    .card:is([data-look="receipt"], [data-look="dither"]) .orb { background: rgba(0,0,0,.12); box-shadow: none; }
    .card:is([data-look="receipt"], [data-look="dither"]) .ring .track { stroke: rgba(0,0,0,.12); }
    .card:is([data-look="receipt"], [data-look="dither"]) .ring .bar { stroke: #111; }
    .card:is([data-look="receipt"], [data-look="dither"]) button:focus-visible { outline-color: #111; }
    .card[data-look="receipt"] :is(.tag, .look) { background: rgba(0,0,0,.08); }

    .still .blob, .still .body.in, .still .card.pop, .still .orb, .still .aura, .still .glow, .still .text, .still .text .w,
    .still .text::after, .still .trk, .still .light { animation: none !important; transition: none !important; }
    .still .card { transform: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .blob, .body.in, .card.pop, .orb, .body.out, .aura, .glow, .text, .text .w, .text::after, .trk, .light
        { animation: none !important; transition: none !important; }
      .card { transform: none !important; }
      .confetti { display: none; }
    }
  `;

  const el = (tag, props = {}, children = []) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const svg = (tag, attrs) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const sizeClass = (text) => (text.length <= 60 ? "s1" : text.length <= 110 ? "s2" : text.length <= 170 ? "s3" : "s4");
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // handlers: { onNext, onFavorite, onWin, onDismissIntent, onBack }
  const create = (handlers) => {
    const host = document.createElement("feedfree-quote");
    const shadow = host.attachShadow({ mode: "open" });
    const parts = {
      stage: el("div", { className: "stage" }),
      card: el("section", { className: "card" }),
      tag: el("span", { className: "tag" }),
      chip: el("span", { className: "chip" }),
      look: el("button", { className: "look", type: "button", textContent: "🎨", title: "Change card style" }),
      glow: el("div", { className: "glow" }),
      light: el("div", { className: "light" }),
      back: el("button", { className: "back", type: "button", textContent: "← Go back" }),
      body: el("div", { className: "body" }),
      text: el("p", { className: "text" }),
      by: el("p", { className: "by" }),
      visual: el("div", { className: "visual" }),
      links: el("div", { className: "links" }),
      fav: el("button", { className: "a fav", type: "button", textContent: "♡" }),
      next: el("button", { className: "a next", type: "button", textContent: "↻ Next" }),
      primary: el("button", { className: "a primary", type: "button" }),
      confetti: el("div", { className: "confetti" })
    };
    parts.card.setAttribute("role", "region");
    parts.card.setAttribute("aria-label", "FeedFree");
    parts.body.setAttribute("aria-live", "polite");
    parts.confetti.setAttribute("aria-hidden", "true");
    const aura = el("div", { className: "aura" }, [
      el("i", { className: "blob b1" }),
      el("i", { className: "blob b2" }),
      el("i", { className: "blob b3" })
    ]);
    aura.setAttribute("aria-hidden", "true");
    parts.body.append(parts.text, parts.visual, parts.links, parts.by);
    const goal = el("div", { className: "goal" });
    parts.card.append(
      aura,
      el("div", { className: "shade" }),
      el(
        "div",
        { className: "fx" },
        [
          ["t1", "OBJ_01  0.97"],
          ["t2", "OBJ_02  0.91"],
          ["t3", "FOCUS  0.99"]
        ].map(([cls, label]) => {
          const box = el("i", { className: `trk ${cls}` });
          box.dataset.label = label;
          return box;
        })
      ),
      el("header", { className: "top" }, [parts.tag, parts.back, el("span", { className: "right" }, [parts.chip, parts.look])]),
      parts.glow,
      parts.body,
      parts.light,
      goal,
      el("footer", { className: "actions" }, [parts.fav, parts.next, parts.primary]),
      parts.confetti
    );
    parts.stage.append(parts.card);
    shadow.append(el("style", { textContent: CSS }), parts.stage);

    let state = {
      mode: "card",
      card: null,
      favorite: false,
      stats: { count: 0, streak: 0 },
      motion: true,
      quickLinks: [],
      look: "mix",
      intention: null
    };
    let shownLook = "crt"; // the style on screen (chosen per card when the setting is "mix")
    parts.look.setAttribute("aria-label", "Change card style");
    parts.glow.setAttribute("aria-hidden", "true");
    let activity = null; // timers of a running breathing exercise or eye break
    let celebrating = null;

    const stopActivity = () => {
      if (activity) activity.stop();
      activity = null;
    };
    const animate = () => state.motion && !reducedMotion();

    const confetti = () => {
      if (!animate()) return;
      const colors = [...KINDS[state.card?.kind ?? "quote"].palette, "#ffffff", "#fde047"];
      const bits = Array.from({ length: 30 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 30 + Math.random() * 0.4;
        const dist = 120 + Math.random() * 160;
        const bit = el("i");
        bit.style.setProperty("--k", colors[i % colors.length]);
        bit.style.setProperty("--x", `${Math.cos(angle) * dist}px`);
        bit.style.setProperty("--y", `${Math.sin(angle) * dist - 60}px`);
        bit.style.setProperty("--r", `${Math.random() * 720 - 360}deg`);
        return bit;
      });
      parts.confetti.replaceChildren(...bits);
      setTimeout(() => parts.confetti.replaceChildren(), 1200);
    };

    // A finished challenge, breath, eye break or "I'm out": cheer, count, move on
    const win = () => {
      stopActivity();
      handlers.onWin?.();
      confetti();
      parts.card.classList.remove("pop");
      void parts.card.offsetWidth;
      parts.card.classList.add("pop");
      parts.text.className = "text s1";
      parts.text.textContent = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      parts.by.className = "by plain";
      parts.by.textContent = `${state.stats.count} feeds dodged today`;
      parts.visual.className = "visual";
      parts.links.replaceChildren();
      parts.primary.disabled = true;
      clearTimeout(celebrating);
      celebrating = setTimeout(() => {
        celebrating = null;
        parts.primary.disabled = false;
        handlers.onNext?.();
        // With a single-card deck the card doesn't change, so redraw it here
        if (!activity) draw(true);
      }, 2600);
    };

    const celebrateGoal = () => {
      confetti();
      parts.card.classList.remove("pop");
      void parts.card.offsetWidth;
      parts.card.classList.add("pop");
    };

    const breathe = () => {
      let round = 0;
      let phase = 0;
      let left = BREATH[0][1];
      const orb = el("div", { className: "orb" });
      const count = el("div", { className: "count" });
      parts.visual.replaceChildren(orb, count);
      parts.visual.className = "visual on";
      const show = () => {
        const [label, , move] = BREATH[phase];
        if (move === "in") orb.classList.add("big");
        if (move === "out") orb.classList.remove("big");
        count.replaceChildren(label, el("small", { textContent: `${left}s · round ${round + 1}/${BREATH_ROUNDS}` }));
      };
      show();
      const timer = setInterval(() => {
        left -= 1;
        if (left > 0) return show();
        phase = (phase + 1) % BREATH.length;
        if (phase === 0) round += 1;
        if (round >= BREATH_ROUNDS) return win();
        left = BREATH[phase][1];
        show();
      }, 1000);
      return { stop: () => clearInterval(timer) };
    };

    const eyes = () => {
      let left = EYE_SECONDS;
      const ring = svg("svg", { class: "ring", viewBox: "0 0 112 112" });
      const bar = svg("circle", { class: "bar", cx: 56, cy: 56, r: 46 });
      ring.append(svg("circle", { class: "track", cx: 56, cy: 56, r: 46 }), bar);
      const count = el("div", { className: "count" });
      parts.visual.replaceChildren(ring, count);
      parts.visual.className = "visual on";
      const show = () => {
        bar.style.strokeDashoffset = String((RING * (EYE_SECONDS - left)) / EYE_SECONDS);
        count.replaceChildren(String(left), el("small", { textContent: "seconds" }));
      };
      show();
      const timer = setInterval(() => {
        left -= 1;
        if (left <= 0) return win();
        show();
      }, 1000);
      return { stop: () => clearInterval(timer) };
    };

    const startOrStop = (start) => {
      if (activity) {
        stopActivity();
        draw(false);
        return;
      }
      activity = start();
      parts.primary.textContent = "Stop";
    };

    // Today's one thing: a short input until it's set, then the goal with a tick.
    // Keys typed here stay here, so the site's own shortcuts don't fire.
    const drawGoal = () => {
      const intention = state.intention;
      goal.hidden = state.mode === "intent";
      if (goal.hidden) return;
      const signature = intention ? `${intention.text}|${intention.done}` : "empty";
      if (goal.dataset.sig === signature) return;
      goal.dataset.sig = signature;
      goal.classList.toggle("done", Boolean(intention?.done));
      if (!intention) {
        const input = el("input", { type: "text", maxLength: 80, placeholder: "🎯 What's the one thing you'll do today?" });
        input.setAttribute("aria-label", "Today's one thing");
        for (const type of ["keydown", "keyup", "keypress"]) input.addEventListener(type, (e) => e.stopPropagation());
        const save = () => input.value.trim() && handlers.onSetIntention?.(input.value.trim());
        input.addEventListener("keydown", (e) => e.key === "Enter" && save());
        goal.replaceChildren(input, el("button", { type: "button", textContent: "Set", onclick: save }));
        return;
      }
      const text = el("span", { className: "gtext", textContent: `🎯 ${intention.text}` });
      text.title = intention.text;
      const change = el("button", {
        className: "ghost",
        type: "button",
        textContent: "Edit",
        onclick: () => handlers.onSetIntention?.(null)
      });
      if (intention.done) {
        goal.replaceChildren(text, el("span", { textContent: "Done today ✨" }), change);
      } else {
        const tick = el("button", { type: "button", textContent: "✓ Done", onclick: () => handlers.onIntentionDone?.() });
        tick.setAttribute("aria-label", `Mark done: ${intention.text}`);
        goal.replaceChildren(text, change, tick);
      }
    };

    // Fills the card for the current state. animateIn: fade the new content in.
    const draw = (animateIn) => {
      const { mode, card } = state;
      const kind = mode === "intent" ? "intent" : (card?.kind ?? "quote");
      const [c1, c2, c3] = KINDS[kind].palette;
      parts.card.style.setProperty("--c1", c1);
      parts.card.style.setProperty("--c2", c2);
      parts.card.style.setProperty("--c3", c3);
      parts.stage.classList.toggle("still", !state.motion);
      parts.card.dataset.look = shownLook;
      // FeedFree's own lines are nudges, not quotes from someone: no author line
      const nudge = mode !== "intent" && card?.kind === "quote" && card?.source === "FeedFree";
      parts.tag.textContent = nudge ? "💬 Nudge" : KINDS[kind].tag;
      parts.back.hidden = mode !== "page";
      parts.tag.hidden = mode === "page";
      const { count, streak } = state.stats;
      parts.chip.textContent =
        streak > 0 ? `🔥 ${streak}-day streak · ${count} dodged today` : count > 0 ? `${count} feeds dodged today` : "Day one energy ✨";
      parts.visual.className = "visual";
      parts.visual.replaceChildren();
      parts.links.replaceChildren();
      parts.primary.disabled = false;
      drawGoal();

      if (mode === "intent") {
        parts.text.className = "text s1";
        parts.text.textContent = "What did you come here for?";
        parts.text.dataset.text = parts.text.textContent;
        parts.links.append(...state.quickLinks.map((link) => el("a", { href: link.href, textContent: link.label })));
        parts.by.className = "by plain";
        parts.by.textContent = "";
        parts.fav.classList.add("hidden");
        parts.next.classList.add("hidden");
        parts.primary.textContent = "Just looking";
      } else {
        parts.text.className = `text ${sizeClass(card.text)}`;
        if (animateIn && animate()) {
          // Words rise in one after another
          parts.text.replaceChildren(
            ...card.text.split(" ").map((word, i) => {
              const span = el("span", { className: "w", textContent: `${word} ` });
              span.style.animationDelay = `${Math.min(i * 45, 900)}ms`;
              return span;
            })
          );
        } else {
          parts.text.textContent = card.text;
        }
        parts.by.className = "by";
        parts.text.dataset.text = card.text;
        parts.by.textContent = nudge ? "" : (card.source ?? "");
        parts.fav.classList.toggle("hidden", card.kind !== "quote");
        parts.fav.textContent = state.favorite ? "♥" : "♡";
        parts.fav.setAttribute("aria-pressed", String(state.favorite));
        parts.fav.setAttribute("aria-label", state.favorite ? "Remove from favourites" : "Save to favourites");
        parts.next.classList.remove("hidden");
        parts.primary.textContent = { quote: "I'm out ✌️", challenge: "Done ✓", breathe: "Start", eyes: "Start 20s" }[card.kind];
      }
      if (animateIn && animate()) {
        parts.body.classList.remove("in");
        void parts.body.offsetWidth;
        parts.body.classList.add("in");
      }
    };

    parts.fav.addEventListener("click", () => handlers.onFavorite?.(state.card));
    parts.look.addEventListener("click", () => handlers.onLook?.(shownLook));
    // A gentle 3D tilt that follows the pointer
    parts.card.addEventListener("pointermove", (e) => {
      if (!animate()) return;
      const r = parts.card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      parts.card.style.transform = `rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
      if (shownLook === "flashlight") {
        parts.light.classList.add("lit");
        parts.light.style.transform = `translate(${(x * r.width).toFixed(0)}px, ${(y * r.height).toFixed(0)}px)`;
      }
    });
    parts.card.addEventListener("pointerleave", () => {
      parts.card.style.transform = "";
      parts.light.classList.remove("lit");
      parts.light.style.transform = "";
    });
    parts.next.addEventListener("click", () => handlers.onNext?.());
    parts.back.addEventListener("click", () => handlers.onBack?.());
    parts.primary.addEventListener("click", () => {
      if (state.mode === "intent") return handlers.onDismissIntent?.();
      const kind = state.card?.kind;
      if (kind === "breathe") return startOrStop(breathe);
      if (kind === "eyes") return startOrStop(eyes);
      win();
    });

    return {
      host,
      // Shows a state; a different card fades out and the new one in
      celebrateGoal,
      update(next) {
        const lookChanged = next.look !== undefined && next.look !== state.look;
        const cardChanged = next.mode !== state.mode || next.card?.key !== state.card?.key || lookChanged;
        if (cardChanged) {
          stopActivity();
          clearTimeout(celebrating);
        }
        const wasDrawn = state.card != null || state.mode === "intent";
        state = { ...state, ...next };
        if (!cardChanged) {
          drawGoal();
          // Same card: refresh only what can change without restarting an activity
          if (!activity && !celebrating) draw(false);
          else {
            parts.fav.textContent = state.favorite ? "♥" : "♡";
            parts.fav.setAttribute("aria-pressed", String(state.favorite));
          }
          return;
        }
        celebrating = null;
        const pick = state.look === "mix" || !LOOKS.includes(state.look) ? LOOKS.filter((l) => l !== shownLook) : [state.look];
        shownLook = pick[Math.floor(Math.random() * pick.length)];
        if (wasDrawn && animate()) {
          parts.body.classList.add("out");
          setTimeout(() => {
            parts.body.classList.remove("out");
            draw(true);
          }, 160);
        } else {
          draw(wasDrawn);
        }
      },
      destroy() {
        stopActivity();
        clearTimeout(celebrating);
        host.remove();
      }
    };
  };

  root.FeedFreeCard = { create, KINDS, LOOKS };
})(globalThis);
