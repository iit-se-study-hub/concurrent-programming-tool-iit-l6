/* Focus mode: an iOS-style study session.
   - Setup sheet: length (15/25/45/60 min), an optional goal (drill questions or lesson topics), full screen on/off.
   - While on: the top bar hides and a floating "island" pill shows the time left and goal progress; tap it for Pause / End.
   - Stuck nudge: 5 focused minutes on one tile (lesson point or drill question) shows a banner and the pill glows amber until tapped.
   - Drift nudge: switching tab or 3 min with no input pauses the clock; coming back resumes it with a short "welcome back" banner.
   - End (time up, goal reached or End): a summary sheet, then an optional 5-minute break screen.
   Only focused minutes count. Everything is kept on this device (localStorage "<site>:focus"), so a reload carries on.
   Same file on CP Rehearsal and FM Rehearsal: <script src="focus.js" data-site="fm"> picks FM's storage. */
(function () {
  var d = document, SITE = (d.currentScript && d.currentScript.getAttribute("data-site")) || "cp";
  var PFX = SITE === "fm" ? "fmr:" : "cpr:", KEY = PFX + "focus", IDLE = 180, STUCK = 300;
  var prefs = d.querySelector(".prefs");
  if (!prefs) return;
  var t = function (s) { return typeof tr === "function" ? tr(s) : s; };
  if (typeof SI_UI !== "undefined" && !SI_UI["Exit full screen"]) SI_UI["Exit full screen"] = "සම්පූර්ණ තිරයෙන් ඉවත් වන්න";
  var $ = function (id) { return d.getElementById(id); };
  var load = function (k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  var save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var mmss = function (s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  var mins = function (s) { var m = Math.round(s / 60); return m < 1 ? t("under a minute") : m + " " + t(m === 1 ? "min" : "mins"); };
  var buzz = function (p) { if (navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} };

  /* ── Styles ── */
  var css = d.createElement("style");
  css.textContent = [
    ":root { --fc-ease: cubic-bezier(.32,.72,0,1); --fc-spring: cubic-bezier(.34,1.56,.64,1); --fc-font: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Noto Sans Sinhala', sans-serif;",
    "  --fc-glass: color-mix(in srgb, var(--surface) 78%, transparent); --fc-fill: color-mix(in srgb, var(--fg) 7%, transparent); --fc-sep: color-mix(in srgb, var(--fg) 12%, transparent) }",
    "body.focus-on:not(.focus-bar) header.top:not(:has(> #tnav:not([hidden]))), body.focus-on:not(.focus-bar) header.top > :not(#tnav), body.focus-on .hdr-show { display: none !important } body.focus-on:not(.focus-bar)::before { display: none }" +
    /* the topic bar (topicnav.js) stays while focusing, as with the top bar hidden; a pill at the top sits just under it */
    "body.focus-on:not(.focus-bar):has(#tnav:not([hidden])) .fc-island:not([data-y=b]) { top: calc(env(safe-area-inset-top, 0px) + 50px) }",
    /* header button */
    ".fc-open { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px 0 10px; border: 0; border-radius: 999px; background: var(--accent); color: var(--surface); font: 600 14px var(--fc-font); cursor: pointer; transition: transform .25s var(--fc-spring), filter .2s }",
    ".fc-open:hover { filter: brightness(1.08) } .fc-open:active { transform: scale(.94) }",
    "@media (max-width: 560px) { .fc-open { width: 36px; padding: 0; justify-content: center; font-size: 0; gap: 0 } }",
    ".fc-open svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round }",
    /* backdrop + sheets */
    ".fc-dim { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.32); opacity: 0; transition: opacity .35s ease; -webkit-tap-highlight-color: transparent }",
    ".fc-dim.in { opacity: 1 }",
    ".fc-sheet { position: fixed; z-index: 61; left: 50%; bottom: 0; width: min(560px, 100%); max-height: 92vh; overflow: auto; box-sizing: border-box; padding: 8px 20px calc(22px + env(safe-area-inset-bottom, 0px)); border-radius: 22px 22px 0 0; background: var(--fc-glass); -webkit-backdrop-filter: blur(28px) saturate(180%); backdrop-filter: blur(28px) saturate(180%); color: var(--fg); font: 15px/1.4 var(--fc-font); box-shadow: 0 -10px 40px rgba(0,0,0,.18); transform: translate(-50%, 105%); transition: transform .5s var(--fc-ease) }",
    ".fc-sheet.in { transform: translate(-50%, 0) }",
    "@media (min-width: 700px) { .fc-sheet { bottom: 50%; border-radius: 22px; transform: translate(-50%, 50%) scale(.92); opacity: 0; transition: transform .45s var(--fc-spring), opacity .25s ease } .fc-sheet.in { transform: translate(-50%, 50%) scale(1); opacity: 1 } }",
    ".fc-grab { width: 36px; height: 5px; border-radius: 3px; background: var(--fc-sep); margin: 0 auto 12px }",
    "@media (min-width: 700px) { .fc-grab { display: none } .fc-sheet { padding-top: 22px } }",
    ".fc-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px }",
    ".fc-head h3 { margin: 0; font: 700 22px/1.2 var(--fc-font); letter-spacing: -.02em }",
    ".fc-x { width: 30px; height: 30px; border: 0; border-radius: 50%; background: var(--fc-fill); color: var(--muted); font: 600 16px var(--fc-font); cursor: pointer }",
    ".fc-lbl { margin: 16px 4px 6px; font: 600 12px var(--fc-font); text-transform: uppercase; letter-spacing: .04em; color: var(--muted) }",
    ".fc-group { background: var(--fc-fill); border-radius: 14px; overflow: hidden }",
    ".fc-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; padding: 0 14px }",
    ".fc-row + .fc-row { box-shadow: inset 0 1px 0 var(--fc-sep) }",
    /* segmented control with sliding thumb */
    ".fc-seg { position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; padding: 2px; border-radius: 10px; background: var(--fc-fill) }",
    ".fc-seg i { position: absolute; top: 2px; bottom: 2px; left: 2px; border-radius: 8px; background: var(--surface); box-shadow: 0 3px 8px rgba(0,0,0,.12), 0 0 0 .5px rgba(0,0,0,.04); transition: transform .4s var(--fc-ease), width .4s var(--fc-ease) }",
    ".fc-seg button { position: relative; z-index: 1; border: 0; background: none; height: 32px; color: var(--fg); font: 500 13.5px var(--fc-font); cursor: pointer; transition: font-weight .2s }",
    ".fc-seg button[aria-pressed=true] { font-weight: 650 }",
    /* stepper + switch */
    ".fc-step { display: flex; align-items: center; background: var(--fc-fill); border-radius: 9px }",
    ".fc-step button { width: 40px; height: 32px; border: 0; background: none; color: var(--fg); font: 500 20px var(--fc-font); cursor: pointer }",
    ".fc-step b { min-width: 34px; text-align: center; font: 600 16px var(--fc-font); font-variant-numeric: tabular-nums; box-shadow: inset 1px 0 0 var(--fc-sep), inset -1px 0 0 var(--fc-sep); line-height: 32px }",
    ".fc-sw { position: relative; width: 51px; height: 31px; flex: none; border: 0; border-radius: 16px; background: var(--fc-sep); cursor: pointer; transition: background .3s ease; padding: 0 }",
    ".fc-sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.15), 0 3px 1px rgba(0,0,0,.06); transition: transform .35s var(--fc-spring) }",
    ".fc-sw[aria-checked=true] { background: #34C759 } .fc-sw[aria-checked=true]::after { transform: translateX(20px) }",
    ".fc-note { margin: 6px 4px 0; font-size: 13px; color: var(--muted) }",
    ".fc-go { display: block; width: 100%; height: 52px; margin-top: 22px; border: 0; border-radius: 14px; background: var(--accent); color: var(--surface); font: 650 17px var(--fc-font); cursor: pointer; transition: transform .25s var(--fc-spring), filter .2s }",
    ".fc-go:active { transform: scale(.97) } .fc-go:hover { filter: brightness(1.07) }",
    ".fc-go.alt { background: var(--fc-fill); color: var(--accent); margin-top: 10px }",
    /* island pill */
    ".fc-island { position: fixed; z-index: 55; top: calc(env(safe-area-inset-top, 0px) + 10px); left: 50%; transform: translateX(-50%); max-width: calc(100vw - 24px); touch-action: none; user-select: none; -webkit-user-select: none; border-radius: 26px; background: #0b0b0c; color: #f5f5f7; font: 600 14px var(--fc-font); box-shadow: 0 8px 30px rgba(0,0,0,.28); overflow: hidden; cursor: pointer; animation: fc-pop .6s var(--fc-spring); transition: border-radius .45s var(--fc-ease), box-shadow .3s }",
    ".fc-island.open { border-radius: 30px; cursor: default }",
    ".fc-island.nudge { box-shadow: 0 0 0 3px #FF9F0A, 0 8px 30px rgba(0,0,0,.28); animation: fc-glow 2.4s ease-in-out infinite } .fc-island.nudge .fc-dot { background: #FF9F0A } .fc-stuck { font-style: normal; color: #FF9F0A }",
    "@keyframes fc-glow { 50% { box-shadow: 0 0 0 3px rgba(255,159,10,.35), 0 0 18px 4px rgba(255,159,10,.45), 0 8px 30px rgba(0,0,0,.28) } }",
    ".fc-island.done { box-shadow: 0 0 0 3px #34C759, 0 8px 30px rgba(0,0,0,.28) }",
    "@keyframes fc-pop { 0% { scale: .4; opacity: 0 } 100% { scale: 1; opacity: 1 } }",
    ".fc-island[data-x=l] { left: max(12px, env(safe-area-inset-left, 0px)); transform: none } .fc-island[data-x=r] { left: auto; right: max(12px, env(safe-area-inset-right, 0px)); transform: none }",
    ".fc-island[data-y=b] { top: auto; bottom: calc(env(safe-area-inset-bottom, 0px) + 14px) }",
    ".fc-island.drag { cursor: grabbing; transition: none; scale: 1.06; box-shadow: 0 16px 44px rgba(0,0,0,.35) }",
    ".fc-island.snap { transition: translate .55s var(--fc-spring), scale .3s var(--fc-spring), border-radius .45s var(--fc-ease) }",
    ".fc-btns .b { background: rgba(255,255,255,.16); color: #f5f5f7 } .fc-btns .b[aria-pressed=true] { background: #0A84FF; color: #fff }",
    ".fc-tip { font: 500 11.5px var(--fc-font); color: #8e8e93; margin-top: 9px; text-align: center }",
    ".fc-bar { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px 0 8px; white-space: nowrap; cursor: grab }",
    ".fc-btns .fc-fs { flex: none; width: 38px; padding: 0; display: grid; place-items: center; background: rgba(255,255,255,.16); color: #f5f5f7 }",
    ".fc-fs svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block }",
    ".fc-ring { width: 24px; height: 24px; transform: rotate(-90deg); flex: none }",
    ".fc-ring circle { fill: none; stroke-width: 3.2 } .fc-ring .bg { stroke: rgba(255,255,255,.18) } .fc-ring .fg { stroke: #FF9F0A; stroke-linecap: round; transition: stroke-dashoffset 1s linear, stroke .3s }",
    ".fc-island.paused .fc-ring .fg { stroke: #8e8e93 } .fc-island.done .fc-ring .fg { stroke: #34C759 }",
    ".fc-time { font-variant-numeric: tabular-nums; letter-spacing: .01em; min-width: 42px }",
    ".fc-goal { color: #a1a1a6; font-weight: 500; display: inline-block; max-width: 160px; overflow: hidden; transition: max-width .45s var(--fc-ease), opacity .3s, margin .45s var(--fc-ease) } .fc-goal b { color: #f5f5f7; font-weight: 600 }",
    /* the label shows for 2 s when it changes, and while the pill is open; otherwise the pill is just the rings and the time */
    ".fc-island.quiet:not(.open) .fc-goal { max-width: 0; opacity: 0; margin-left: -8px }",
    ".fc-gring { position: relative; width: 24px; height: 24px; flex: none; display: none } .fc-island.goal .fc-gring { display: block }",
    ".fc-gring svg { width: 100%; height: 100%; transform: rotate(-90deg); display: block } .fc-gring circle { fill: none; stroke-width: 3.2 } .fc-gring .bg { stroke: rgba(255,255,255,.18) } .fc-gring .fg { stroke: #34C759; stroke-linecap: round; transition: stroke-dashoffset .6s var(--fc-ease) }",
    ".fc-gring b { position: absolute; inset: 0; display: grid; place-items: center; font: 700 10px var(--fc-font); font-variant-numeric: tabular-nums; color: #f5f5f7 }",
    ".fc-dot { width: 7px; height: 7px; border-radius: 50%; background: #34C759; animation: fc-breathe 2.4s ease-in-out infinite } .fc-island.paused .fc-dot { background: #FF9F0A; animation: none }",
    "@keyframes fc-breathe { 50% { opacity: .35; transform: scale(.75) } }",
    ".fc-more { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .45s var(--fc-ease) } .fc-island.open .fc-more { grid-template-rows: 1fr }",
    ".fc-more > div { overflow: hidden; min-height: 0 }",
    ".fc-island:not(.open) .fc-more { width: 0; min-width: 100% }",   /* closed, the hidden buttons don't widen the pill */
    ".fc-more .in { padding: 2px 14px 14px; opacity: 0; transition: opacity .25s ease } .fc-island.open .fc-more .in { opacity: 1; transition-delay: .12s }",
    ".fc-prog { height: 6px; border-radius: 3px; background: rgba(255,255,255,.16); overflow: hidden; margin: 4px 0 4px } .fc-prog i { display: block; height: 100%; width: 0; border-radius: 3px; background: #34C759; transition: width .6s var(--fc-ease) }",
    ".fc-sub { font: 500 12.5px var(--fc-font); color: #a1a1a6; margin-bottom: 10px }",
    ".fc-btns { display: flex; gap: 8px } .fc-btns button { flex: 1; padding: 0 10px; white-space: nowrap; height: 38px; border: 0; border-radius: 19px; font: 600 14px var(--fc-font); cursor: pointer; transition: transform .2s var(--fc-spring) } .fc-btns button:active { transform: scale(.94) }",
    ".fc-btns .p { background: rgba(255,255,255,.16); color: #f5f5f7 } .fc-btns .e { background: #FF453A; color: #fff }",
    /* banner (drift nudge, goal reached) */
    ".fc-toast { position: fixed; z-index: 62; top: calc(env(safe-area-inset-top, 0px) + 60px); left: 50%; width: min(380px, calc(100% - 24px)); box-sizing: border-box; display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 18px; background: var(--fc-glass); -webkit-backdrop-filter: blur(28px) saturate(180%); backdrop-filter: blur(28px) saturate(180%); color: var(--fg); font: 14px/1.35 var(--fc-font); box-shadow: 0 10px 34px rgba(0,0,0,.18); transform: translate(-50%, -140%); opacity: 0; transition: transform .55s var(--fc-spring), opacity .3s }",
    ".fc-toast.in { transform: translate(-50%, 0); opacity: 1 } .fc-toast b { display: block; font-weight: 650 } .fc-toast span { color: var(--muted) }",
    ".fc-toast .ic { width: 34px; height: 34px; flex: none; border-radius: 9px; display: grid; place-items: center; background: #FF9F0A; color: #fff; font-size: 17px } .fc-toast .ic.ok { background: #34C759 }",
    /* summary */
    ".fc-hero { display: grid; place-items: center; margin: 4px 0 8px } .fc-big { position: relative; width: 150px; height: 150px }",
    ".fc-big svg { width: 100%; height: 100%; transform: rotate(-90deg) } .fc-big circle { fill: none; stroke-width: 12 } .fc-big .bg { stroke: var(--fc-fill) } .fc-big .fg { stroke: #34C759; stroke-linecap: round; transition: stroke-dashoffset 1.3s var(--fc-ease) }",
    ".fc-big div { position: absolute; inset: 0; display: grid; place-content: center; text-align: center } .fc-big b { font: 700 30px var(--fc-font); letter-spacing: -.02em; font-variant-numeric: tabular-nums } .fc-big span { font-size: 12.5px; color: var(--muted) }",
    ".fc-stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 10px }",
    ".fc-stat { background: var(--fc-fill); border-radius: 14px; padding: 12px 14px; opacity: 0; transform: translateY(10px); animation: fc-up .5s var(--fc-ease) forwards } .fc-stat b { display: block; font: 700 22px var(--fc-font); font-variant-numeric: tabular-nums } .fc-stat span { font-size: 12.5px; color: var(--muted) }",
    "@keyframes fc-up { to { opacity: 1; transform: none } }",
    ".fc-msg { text-align: center; margin: 8px 0 0; font: 600 17px var(--fc-font) }",
    /* break screen */
    ".fc-break { position: fixed; inset: 0; z-index: 64; display: grid; place-content: center; justify-items: center; gap: 18px; text-align: center; color: #fff; font: 15px var(--fc-font); background: radial-gradient(120% 90% at 50% 20%, #2b5876 0%, #1b2440 55%, #0b0f1e 100%); opacity: 0; transition: opacity .6s ease }",
    "html.fc-resting, html.fc-resting body { overflow: hidden }",
    ".fc-break.in { opacity: 1 } .fc-break h3 { margin: 0; font: 700 28px var(--fc-font); letter-spacing: -.02em }",
    ".fc-orb { width: 190px; height: 190px; border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.55), rgba(120,200,255,.25) 45%, rgba(80,140,255,.12) 70%); box-shadow: 0 0 80px rgba(120,190,255,.35); animation: fc-orb 10s ease-in-out infinite }",
    ".fc-orb b { font: 300 44px var(--fc-font); font-variant-numeric: tabular-nums }",
    "@keyframes fc-orb { 0%, 100% { transform: scale(.82) } 40% { transform: scale(1.06) } 50% { transform: scale(1.06) } }",
    ".fc-break p { margin: 0; color: rgba(255,255,255,.75) } .fc-break .fc-hint { font-size: 18px; color: #fff; min-height: 1.4em; transition: opacity .6s }",
    ".fc-break button { margin-top: 8px; height: 46px; padding: 0 28px; border: 0; border-radius: 23px; background: rgba(255,255,255,.18); color: #fff; font: 600 16px var(--fc-font); cursor: pointer; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px) }",
    "@media (prefers-reduced-motion: reduce) { .fc-sheet, .fc-toast, .fc-island, .fc-more, .fc-seg i, .fc-sw::after, .fc-stat, .fc-orb, .fc-dot { transition: none !important; animation: none !important } .fc-stat { opacity: 1; transform: none } }"
  ].join("\n");
  d.head.appendChild(css);

  /* ── Progress sources: drill answers (cpr:mcq) and lesson topics seen (#s-title) ── */
  function drillNow() {
    var a = 0, r = 0, k;
    if (SITE === "fm") {   /* FM: fmr:drillMcq.ans maps question index to the option picked; 0 is the right one */
      var ans = (load("fmr:drillMcq", {}) || {}).ans || {};
      for (k in ans) { if (ans[k] != null) { a++; if (ans[k] === 0) r++; } }
      return { a: a, r: r };
    }
    var m = load("cpr:mcq", {});   /* CP: cpr:mcq holds { w: wrong picks, ok, done } per question */
    for (k in m) { var s = m[k]; if (!s) continue; if (s.ok || s.done || (s.w && s.w.length)) a++; if (s.ok && !(s.w && s.w.length)) r++; }
    return { a: a, r: r };
  }
  var titleEl = $("s-title");
  var topicNow = function () { return titleEl ? titleEl.textContent.trim() : ""; };
  function where() {
    if (d.body.dataset.mode === "drill") { var f = $("qa-from"), m = f && f.textContent.match(/\d+/); return m ? t("Question") + " " + m[0] : t("Practice drill"); }
    return topicNow();
  }
  /* the tile the stuck clock watches: a lesson point (not just its topic) or a drill / ICT question */
  function tileKey() {
    var m = d.body.dataset.mode, f = $("qa-from");
    if ((m === "drill" || m === "ict") && f) return m + ":" + f.textContent.replace(/\s+/g, " ").trim().slice(0, 80);
    var st = $("s-steps"), steps = st ? [].slice.call(st.querySelectorAll(".step")) : [], cur = st && st.querySelector(".step.cur");
    return topicNow() + "#" + (cur ? steps.indexOf(cur) : -1);
  }

  /* ── State ── */
  var S = load(KEY, null);   /* { on, dur, goal:{type,n}, fs, focused, paused, why, base:{a,r}, topics:[], away:{n,sec}, awayAt } */
  var cfg = load(KEY + ":cfg", { dur: 25, type: "none", n: 10, fs: true });
  var ticker = 0, lastTick = 0, lastInput = Date.now(), island = null, toastT = 0, weFull = false;
  var persist = function () { save(KEY, S); };

  function progress() {
    if (!S || S.goal.type === "none") return null;
    var have = S.goal.type === "drill" ? drillNow().a - S.base.a : S.topics.length;
    return { have: Math.max(0, have), n: S.goal.n };
  }

  /* ── Header button ── */
  var openBtn = d.createElement("button");
  openBtn.type = "button"; openBtn.className = "fc-open"; openBtn.setAttribute("data-dyn", "");
  prefs.insertBefore(openBtn, prefs.firstChild);
  var paintOpen = function () { openBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/></svg>' + t("Focus"); openBtn.title = t("Start a focus session"); openBtn.setAttribute("aria-label", t("Start a focus session")); };
  paintOpen();
  openBtn.onclick = openSetup;
  var lang = $("lang"); if (lang) lang.addEventListener("click", function () { setTimeout(paintOpen, 0); });

  /* ── Sheet helper ── */
  function sheet(html, onClose) {
    var dim = d.createElement("div"); dim.className = "fc-dim";
    var sh = d.createElement("div"); sh.className = "fc-sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "true");
    sh.innerHTML = '<div class="fc-grab"></div>' + html;
    d.body.appendChild(dim); d.body.appendChild(sh);
    requestAnimationFrame(function () { requestAnimationFrame(function () { dim.classList.add("in"); sh.classList.add("in"); }); });
    var closed = false;
    function close(then) {
      if (closed) return; closed = true;
      dim.classList.remove("in"); sh.classList.remove("in");
      setTimeout(function () { dim.remove(); sh.remove(); }, 480);
      d.removeEventListener("keydown", onKey, true);
      if (then) then(); else if (onClose) onClose();
    }
    function onKey(e) { if (e.key === "Escape") { e.stopPropagation(); close(); } }
    d.addEventListener("keydown", onKey, true);
    dim.onclick = function () { close(); };
    var x = sh.querySelector(".fc-x"); if (x) x.onclick = function () { close(); };
    /* swipe down to dismiss on phones */
    var y0 = null;
    sh.addEventListener("touchstart", function (e) { if (sh.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    sh.addEventListener("touchmove", function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (dy > 0 && innerWidth < 700) { sh.style.transition = "none"; sh.style.transform = "translate(-50%," + dy + "px)"; } }, { passive: true });
    sh.addEventListener("touchend", function (e) { if (y0 == null) return; var dy = e.changedTouches[0].clientY - y0; y0 = null; sh.style.transition = ""; sh.style.transform = ""; if (dy > 110 && innerWidth < 700) close(); });
    return { el: sh, close: close };
  }
  function seg(el, value, onPick) {
    var btns = [].slice.call(el.querySelectorAll("button")), thumb = d.createElement("i"); el.insertBefore(thumb, el.firstChild);
    function paint(v) {
      btns.forEach(function (b, i) { var on = b.dataset.v === String(v); b.setAttribute("aria-pressed", String(on)); if (on) { thumb.style.width = "calc((100% - 4px) / " + btns.length + ")"; thumb.style.transform = "translateX(" + (i * 100) + "%)"; } });
    }
    btns.forEach(function (b) { b.type = "button"; b.onclick = function () { paint(b.dataset.v); onPick(b.dataset.v); buzz(8); }; });
    paint(value);
  }

  /* ── Setup ── */
  function openSetup() {
    if (S && S.on) { if (island) toggleIsland(true); return; }
    var c = { dur: cfg.dur, type: cfg.type, n: cfg.n, fs: cfg.fs };
    var canFull = d.fullscreenEnabled || d.webkitFullscreenEnabled;
    var s = sheet(
      '<div class="fc-head"><h3>' + t("Focus") + '</h3><button class="fc-x" aria-label="' + t("Close") + '">✕</button></div>' +
      '<div class="fc-lbl">' + t("Length") + '</div>' +
      '<div class="fc-seg" id="fc-dur">' + [15, 25, 45, 60].map(function (m) { return '<button data-v="' + m + '">' + m + " " + t("min") + "</button>"; }).join("") + "</div>" +
      '<div class="fc-lbl">' + t("Goal") + '</div>' +
      '<div class="fc-seg" id="fc-type"><button data-v="none">' + t("Time only") + '</button><button data-v="drill">' + t("Drill questions") + '</button><button data-v="topic">' + t("Lesson topics") + "</button></div>" +
      '<div class="fc-group" id="fc-ngrp" style="margin-top:10px"><div class="fc-row"><span id="fc-nlbl"></span><div class="fc-step"><button type="button" id="fc-minus" aria-label="' + t("Fewer") + '">−</button><b id="fc-n"></b><button type="button" id="fc-plus" aria-label="' + t("More") + '">+</button></div></div></div>' +
      '<p class="fc-note" id="fc-gnote"></p>' +
      (canFull ? '<div class="fc-group" style="margin-top:16px"><div class="fc-row"><span>' + t("Full screen") + '</span><button type="button" class="fc-sw" id="fc-fs" role="switch" aria-label="' + t("Full screen") + '"></button></div></div>' : "") +
      '<p class="fc-note">' + t("The top bar hides while you focus. Leaving the tab or going idle for 3 minutes pauses the clock.") + "</p>" +
      '<button class="fc-go" id="fc-start"></button>'
    );
    var el = s.el, q = function (id) { return el.querySelector("#" + id); };
    function paint() {
      q("fc-ngrp").hidden = c.type === "none";
      q("fc-nlbl").textContent = c.type === "drill" ? t("Questions to answer") : t("Topics to work through");
      q("fc-n").textContent = c.n;
      q("fc-gnote").textContent = c.type === "none" ? t("Just the clock. The session ends when the time is up.") : t("The session ends when you reach the goal or the time runs out, whichever comes first.");
      q("fc-start").textContent = t("Start") + " " + c.dur + " " + t("min") + (c.type === "none" ? "" : " · " + c.n + " " + (c.type === "drill" ? t("questions") : t("topics")));
      if (q("fc-fs")) q("fc-fs").setAttribute("aria-checked", String(!!c.fs));
    }
    seg(q("fc-dur"), c.dur, function (v) { c.dur = +v; paint(); });
    seg(q("fc-type"), c.type, function (v) { c.type = v; if (v === "topic" && c.n > 10) c.n = 3; if (v === "drill" && c.n < 5) c.n = 10; paint(); });
    q("fc-minus").onclick = function () { c.n = Math.max(1, c.n - (c.type === "drill" && c.n > 5 ? 5 : 1)); buzz(6); paint(); };
    q("fc-plus").onclick = function () { c.n = Math.min(c.type === "drill" ? (typeof DRILL !== "undefined" ? DRILL.length : 100) : 30, c.n + (c.type === "drill" && c.n >= 5 ? 5 : 1)); buzz(6); paint(); };
    if (q("fc-fs")) q("fc-fs").onclick = function () { c.fs = !c.fs; buzz(8); paint(); };
    q("fc-start").onclick = function () { cfg = c; save(KEY + ":cfg", cfg); s.close(function () { start(c); }); };
    paint();
    setTimeout(function () { q("fc-start").focus({ preventScroll: true }); }, 60);
  }

  /* ── Session ── */
  function start(c) {
    S = { on: true, dur: c.dur * 60, goal: { type: c.type, n: c.n }, fs: !!c.fs, focused: 0, paused: false, why: "", base: drillNow(), topics: [], away: { n: 0, sec: 0 }, awayAt: 0, t0: topicNow() };
    persist(); begin();
    if (c.fs && !(d.fullscreenElement || d.webkitFullscreenElement)) {
      var root = d.documentElement, go = root.requestFullscreen || root.webkitRequestFullscreen;
      try { var p = go && go.call(root); weFull = true; if (p && p.catch) p.catch(function () { weFull = false; }); } catch (e) {}
    }
    buzz(15);
  }
  function begin() {
    d.body.classList.add("focus-on");
    buildIsland();
    lastTick = Date.now(); lastInput = Date.now();
    clearInterval(ticker); ticker = setInterval(tick, 1000);
    paintIsland();
  }
  function tick() {
    if (!S || !S.on) return;
    var now = Date.now(), dt = (now - lastTick) / 1000; lastTick = now;
    if (!S.paused && !d.hidden) {
      if ((now - lastInput) / 1000 > IDLE) {   /* went idle: those idle minutes were not focus */
        S.focused = Math.max(0, S.focused - IDLE); S.tileSec = Math.max(0, (S.tileSec || 0) - IDLE); pause("idle", lastInput);
      } else { S.focused += Math.min(dt, 5); S.tileSec = (S.tileSec || 0) + Math.min(dt, 5); }
    }
    var w = where(), k = tileKey();   /* stuck nudge: the clock restarts on every new tile, and fires once per tile */
    if (k !== S.tile) { S.tile = k; S.tileSec = 0; S.nudged = false; S.glow = false; }
    else if (!S.nudged && S.tileSec >= STUCK) {
      S.nudged = true; S.glow = true; buzz([30, 80, 30]);
      toast("⏳", t("5 min on one tile"), (w ? w + " · " : "") + t("note what's stuck and move on?"), false);
    }
    persist(); paintIsland();
    var p = progress();
    if (S.focused >= S.dur) finish("time");
    else if (p && p.have >= p.n) finish("goal");
  }
  function pause(why, at) { if (!S || S.paused) return; S.paused = true; S.why = why; S.awayAt = at || Date.now(); persist(); paintIsland(); }
  function resume(silent) {
    if (!S || !S.paused) return;
    var away = (Date.now() - S.awayAt) / 1000, why = S.why;
    S.paused = false; S.why = ""; lastTick = Date.now(); lastInput = Date.now();
    if (why !== "manual") { S.away.n++; S.away.sec += away; }
    persist(); paintIsland();
    if (!silent && why !== "manual" && away > 20) toast("↩", t("Welcome back") + " · " + t("away") + " " + mins(away), t("Carry on with") + " " + (where() || t("where you left off")), false);
  }
  function finish(why) {
    if (!S || !S.on) return;
    S.on = false; S.end = why; clearInterval(ticker); persist();
    if (why === "goal") { island && island.classList.add("done"); buzz([20, 60, 20]); }
    setTimeout(function () { teardown(); summary(); }, why === "goal" ? 900 : 0);
  }
  function teardown() {
    d.body.classList.remove("focus-on", "focus-bar");
    if (island) { var i = island; island = null; i.style.transition = "opacity .3s, scale .3s"; i.style.opacity = "0"; i.style.scale = ".6"; setTimeout(function () { i.remove(); }, 320); }
    if (weFull && (d.fullscreenElement || d.webkitFullscreenElement)) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
    weFull = false;
  }
  var breakFull = false;   /* full screen that the break turned on, so it is turned off again when the break ends */

  /* drift: tab hidden, idle, input */
  d.addEventListener("visibilitychange", function () {
    if (!S || !S.on) return;
    if (d.hidden) pause("away"); else if (S.why === "away") resume();
  });
  var onInput = function () { lastInput = Date.now(); if (S && S.on && S.paused && S.why === "idle") resume(); };
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { d.addEventListener(ev, onInput, { passive: true, capture: true }); });
  var mv = 0; d.addEventListener("pointermove", function () { var n = Date.now(); if (n - mv > 2000) { mv = n; onInput(); } }, { passive: true });
  if (titleEl) new MutationObserver(function () {
    if (!S || !S.on) return; var x = topicNow();
    if (x && x !== S.t0 && S.topics.indexOf(x) < 0) { S.topics.push(x); persist(); paintIsland(); }
  }).observe(titleEl, { childList: true, characterData: true, subtree: true });

  /* ── Island ── */
  function buildIsland() {
    if (island) return;
    island = d.createElement("div"); island.className = "fc-island"; island.setAttribute("data-dyn", "");
    island.setAttribute("role", "status");
    island.innerHTML =
      '<div class="fc-bar" tabindex="0" role="button" aria-expanded="false"><svg class="fc-ring" viewBox="0 0 24 24"><circle class="bg" cx="12" cy="12" r="9.5"/><circle class="fg" cx="12" cy="12" r="9.5" stroke-dasharray="59.7" stroke-dashoffset="59.7"/></svg>' +
      '<span class="fc-time"></span><span class="fc-gring" aria-hidden="true"><svg viewBox="0 0 24 24"><circle class="bg" cx="12" cy="12" r="9.5"/><circle class="fg" cx="12" cy="12" r="9.5" stroke-dasharray="59.7" stroke-dashoffset="59.7"/></svg><b></b></span><span class="fc-goal"></span><span class="fc-dot"></span></div>' +
      '<div class="fc-more"><div><div class="in"><div class="fc-prog"><i></i></div><div class="fc-sub"></div>' +
      '<div class="fc-btns"><button type="button" class="b"></button><button type="button" class="p"></button><button type="button" class="e"></button></div><div class="fc-tip"></div></div></div></div>';
    d.body.appendChild(island);
    var bar = island.querySelector(".fc-bar");
    placeIsland(load(KEY + ":pos", { x: "c", y: "t" }));
    dragIsland(bar);
    bar.onclick = function () { if (dragged) { dragged = false; return; } toggleIsland(); };
    island.querySelector(".b").onclick = function () { topBar(!d.body.classList.contains("focus-bar")); buzz(8); };
    bar.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleIsland(); } };
    island.querySelector(".p").onclick = function () { if (S.paused) resume(true); else pause("manual"); buzz(8); };
    island.querySelector(".e").onclick = function () { buzz(12); finish("ended"); };
    fullBtn(island.querySelector(".fc-btns"));
  }
  /* Full screen, in the expanded pill next to Pause/End (only where the browser allows it: not iPhone Safari or an embedded preview). */
  var FS_OPEN = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', FS_CLOSE = '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>';
  var isFull = function () { return !!(d.fullscreenElement || d.webkitFullscreenElement); };
  function fullBtn(row) {
    if (!(d.fullscreenEnabled || d.webkitFullscreenEnabled)) return;
    var b = d.createElement("button"); b.type = "button"; b.className = "fc-fs";
    function paint() { var on = isFull(); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (on ? FS_CLOSE : FS_OPEN) + "</svg>"; b.setAttribute("aria-pressed", on ? "true" : "false"); var l = t(on ? "Exit full screen" : "Full screen"); b.title = l; b.setAttribute("aria-label", l); }
    b.addEventListener("click", function (e) {
      e.stopPropagation(); buzz(8);
      try {
        if (isFull()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
        else { var r = d.documentElement, go = r.requestFullscreen || r.webkitRequestFullscreen, pr = go.call(r); if (pr && pr.catch) pr.catch(function () {}); }
      } catch (er) {}
    });
    d.addEventListener("fullscreenchange", paint); d.addEventListener("webkitfullscreenchange", paint);
    paint(); row.insertBefore(b, row.querySelector(".e"));   /* End stays last */
  }
  d.addEventListener("pointerdown", function (e) { if (island && island.classList.contains("open") && !island.contains(e.target)) toggleIsland(false); });
  /* Drag the pill anywhere; on release it springs to the nearest of six spots (top or bottom; left, centre or right). */
  var dragged = false;
  function placeIsland(p) { island.dataset.x = p.x; island.dataset.y = p.y; }
  function dragIsland(handle) {
    var sx = 0, sy = 0, r0 = null, id = null;
    handle.addEventListener("pointerdown", function (e) {
      if (e.button) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; r0 = island.getBoundingClientRect(); dragged = false;
    });
    handle.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!dragged && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!dragged) { dragged = true; try { handle.setPointerCapture(id); } catch (er) {} island.classList.remove("snap"); island.classList.add("drag"); toggleIsland(false); }
      island.style.translate = dx + "px " + dy + "px";
    });
    function up(e) {
      if (e.pointerId !== id) return; id = null;
      if (!dragged) return;
      var r = island.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var p = { x: cx < innerWidth / 3 ? "l" : cx > innerWidth * 2 / 3 ? "r" : "c", y: cy > innerHeight / 2 ? "b" : "t" };
      island.classList.remove("drag");
      placeIsland(p); save(KEY + ":pos", p);
      var r2 = island.getBoundingClientRect();   /* FLIP: start from where it was dropped, spring into the new spot */
      island.style.translate = (r.left - r2.left) + "px " + (r.top - r2.top) + "px";
      void island.offsetWidth; island.classList.add("snap"); island.style.translate = "0px 0px";
      buzz(10);
    }
    handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
  }
  /* The top bar is hidden while focusing, but stays one tap (or H) away for switching tabs and topics. */
  function topBar(on) { d.body.classList.toggle("focus-bar", on); if (on) d.body.classList.remove("hdr-off"); paintIsland(); }
  d.addEventListener("keydown", function (e) {
    if (!S || !S.on || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
    if (e.key === "h" || e.key === "H") { e.stopImmediatePropagation(); e.preventDefault(); topBar(!d.body.classList.contains("focus-bar")); }
  }, true);
  function toggleIsland(force) {
    if (!island) return;
    var on = force == null ? !island.classList.contains("open") : force;
    island.classList.toggle("open", on); island.querySelector(".fc-bar").setAttribute("aria-expanded", String(on));
    if (on && S && S.glow) { S.glow = false; persist(); paintIsland(); }
    if (on) buzz(6);
  }
  var quietT;
  function paintIsland() {
    if (!island || !S) return;
    var left = S.dur - S.focused, p = progress();
    island.classList.toggle("paused", S.paused); island.classList.toggle("nudge", !!S.glow);
    island.querySelector(".fc-time").textContent = mmss(left);
    island.querySelector(".fc-ring .fg").setAttribute("stroke-dashoffset", String(59.7 * (1 - Math.min(1, S.focused / S.dur))));
    var lbl = S.glow ? '<i class="fc-stuck">' + t("5 min here") + "</i>" : p ? "<b>" + Math.min(p.have, p.n) + "</b>/" + p.n + " " + (S.goal.type === "drill" ? t("Qs") : t("topics")) : (S.paused ? t("Paused") : t("Focusing"));
    var g = island.querySelector(".fc-goal");
    if (g.innerHTML !== lbl) {   /* new label: show it, then fold the pill back to its rings after 2 seconds */
      g.innerHTML = lbl; island.classList.remove("quiet");
      clearTimeout(quietT); quietT = setTimeout(function () { if (island) island.classList.add("quiet"); }, 2000);
    }
    island.classList.toggle("goal", !!p);
    if (p) {
      island.querySelector(".fc-gring .fg").setAttribute("stroke-dashoffset", String(59.7 * (1 - Math.min(1, p.have / p.n))));
      island.querySelector(".fc-gring b").textContent = Math.min(p.have, p.n);
    }
    island.querySelector(".fc-prog i").style.width = (p ? 100 * Math.min(1, p.have / p.n) : 100 * S.focused / S.dur) + "%";
    island.querySelector(".fc-sub").textContent = S.paused
      ? (S.why === "idle" ? t("Paused: no activity for 3 minutes. Tap anywhere to carry on.") : t("Paused"))
      : mins(S.focused) + " " + t("focused") + (p ? " · " + Math.max(0, p.n - p.have) + " " + t("to go") : " · " + mins(left) + " " + t("left"));
    island.querySelector(".p").textContent = S.paused ? t("Resume") : t("Pause");
    var tb = d.body.classList.contains("focus-bar"), b = island.querySelector(".b");
    b.textContent = t("Top bar"); b.setAttribute("aria-pressed", String(tb)); b.title = t(tb ? "Hide the top bar (H)" : "Show the top bar to change tabs (H)");
    island.querySelector(".fc-tip").textContent = t("Drag the pill to move it");
    island.querySelector(".e").textContent = t("End");
  }

  /* ── Banner ── */
  function toast(icon, title, sub, ok) {
    var old = d.querySelector(".fc-toast"); if (old) old.remove();
    var el = d.createElement("div"); el.className = "fc-toast"; el.setAttribute("role", "status");
    el.innerHTML = '<div class="ic' + (ok ? " ok" : "") + '">' + icon + "</div><div><b></b><span></span></div>";
    el.querySelector("b").textContent = title; el.querySelector("span").textContent = sub;
    d.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("in"); }); });
    clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove("in"); setTimeout(function () { el.remove(); }, 500); }, 4200);
    el.onclick = function () { clearTimeout(toastT); el.classList.remove("in"); setTimeout(function () { el.remove(); }, 500); };
  }

  /* ── Summary ── */
  function summary() {
    var dn = drillNow(), a = dn.a - S.base.a, r = dn.r - S.base.r, p = progress();
    var head = S.end === "goal" ? t("Goal reached!") : S.end === "time" ? t("Time's up. Nice work.") : t("Session ended");
    var frac = Math.min(1, S.focused / S.dur), C = 2 * Math.PI * 64;
    var stats = [
      [mins(S.focused), t("focused")],
      [S.away.n ? S.away.n + " · " + mins(S.away.sec) : "0", t("times away")],
      [a + (a ? " (" + r + " " + t("right") + ")" : ""), t("drill questions")],
      [String(S.topics.length), t("new lesson topics")]
    ];
    var s = sheet(
      '<div class="fc-head"><h3>' + t("Focus summary") + '</h3><button class="fc-x" aria-label="' + t("Close") + '">✕</button></div>' +
      '<div class="fc-hero"><div class="fc-big"><svg viewBox="0 0 150 150"><circle class="bg" cx="75" cy="75" r="64"/><circle class="fg" cx="75" cy="75" r="64" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/></svg>' +
      "<div><b>" + mmss(S.focused) + "</b><span>" + t("of") + " " + Math.round(S.dur / 60) + " " + t("min") + "</span></div></div></div>" +
      '<p class="fc-msg">' + head + (p ? " " + Math.min(p.have, p.n) + "/" + p.n + " " + (S.goal.type === "drill" ? t("questions") : t("topics")) : "") + "</p>" +
      '<div class="fc-stats">' + stats.map(function (x, i) { return '<div class="fc-stat" style="animation-delay:' + (0.15 + i * 0.07) + 's"><b>' + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("") + "</div>" +
      '<button class="fc-go" id="fc-again">' + t("Start again") + '</button><button class="fc-go alt" id="fc-brk">' + t("Take a 5-minute break") + '</button><button class="fc-go alt" id="fc-done">' + t("Done") + "</button>",
      function () { S = null; save(KEY, null); }
    );
    setTimeout(function () { var fg = s.el.querySelector(".fc-big .fg"); if (fg) fg.setAttribute("stroke-dashoffset", String(C * (1 - frac))); }, 250);
    s.el.querySelector("#fc-done").onclick = function () { s.close(); };
    /* a new session with the same length and goal, straight from here */
    s.el.querySelector("#fc-again").onclick = function () { var c = cfg || load(KEY + ":cfg", null); s.close(function () { S = null; save(KEY, null); if (c) start(c); else openSetup(); }); };
    s.el.querySelector("#fc-brk").onclick = function () {
      /* the break fills the screen: go full screen now, while the tap still counts as the user's own action */
      var r = d.documentElement, go = r.requestFullscreen || r.webkitRequestFullscreen, full = !!(d.fullscreenElement || d.webkitFullscreenElement);
      if (go && !full) { try { var pr = go.call(r); breakFull = true; if (pr && pr.catch) pr.catch(function () { breakFull = false; }); } catch (e) {} }
      s.close(function () { S = null; save(KEY, null); rest(); });
    };
  }

  /* ── Break ── */
  function rest() {
    var left = 300, el = d.createElement("div"); el.className = "fc-break"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", t("Break"));
    el.innerHTML = "<h3>" + t("Break") + '</h3><div class="fc-orb"><b></b></div><p class="fc-hint"></p><p>' + t("Look away from the screen, stretch, drink some water.") + '</p><button type="button">' + t("Skip break") + "</button>";
    d.body.appendChild(el); d.documentElement.classList.add("fc-resting");   /* no page scrollbar behind the break screen */
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("in"); }); });
    var hint = el.querySelector(".fc-hint"), b = el.querySelector("b"), k = 0, phases = [t("Breathe in"), t("Hold"), t("Breathe out")];
    function paint() { b.textContent = mmss(left); }
    function breathe() { hint.textContent = phases[k % 3]; k++; }
    paint(); breathe();
    var tm = setInterval(function () { left--; paint(); if (left <= 0) done(true); }, 1000), bt = setInterval(breathe, 10000 / 3);
    function done(timeUp) {
      clearInterval(tm); clearInterval(bt); el.classList.remove("in");
      if (breakFull && (d.fullscreenElement || d.webkitFullscreenElement)) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
      breakFull = false; setTimeout(function () { el.remove(); d.documentElement.classList.remove("fc-resting"); }, 600);
      if (timeUp) { buzz([30, 80, 30]); toast("✓", t("Break over"), t("Tap Focus to start another session."), true); }
    }
    el.querySelector("button").onclick = function () { done(false); };
  }

  /* Carry on after a reload. The page was closed, so that time counts as away. */
  if (S && S.on) {
    if (!S.paused) { S.paused = true; S.why = "away"; S.awayAt = Date.now(); }
    begin();
    if (S.why !== "manual") resume();
  } else if (S && !S.on) { S = null; save(KEY, null); }
})();
