/* View controls in the header, next to the language switch:
   - Hide top bar (H): hides the whole header for distraction-free study; a small floating button brings it back. Remembered.
   - Full screen (F): only shown when the browser allows it (not inside an embedded preview or on iPhone Safari). */
(function () {
  var d = document, root = d.documentElement;
  var prefs = d.querySelector(".prefs"), header = d.querySelector("header.top");
  if (!prefs || !header) return;

  if (typeof SI_UI !== "undefined") {
    SI_UI["Full screen (F)"] = "සම්පූර්ණ තිරය (F)";
    SI_UI["Exit full screen (F)"] = "සම්පූර්ණ තිරයෙන් ඉවත් වන්න (F)";
    SI_UI["Hide top bar (H)"] = "ඉහළ තීරුව සඟවන්න (H)";
    SI_UI["Show top bar (H)"] = "ඉහළ තීරුව පෙන්වන්න (H)";
  }
  var t = function (s) { return typeof tr === "function" ? tr(s) : s; };

  var css = d.createElement("style");
  css.textContent =
    ".fs { display: flex; align-items: center; gap: 2px; background: var(--sunk); border: 1px solid var(--line); border-radius: 999px; padding: 3px }" +
    ".fs button, .hdr-show { border: 0; background: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; padding: 0; color: var(--muted); cursor: pointer }" +
    ".fs button:hover, .hdr-show:hover { color: var(--accent) }" +
    ".fs button[aria-pressed=\"true\"] { background: var(--accent); color: var(--surface) }" +
    ".fs svg, .hdr-show svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block }" +
    "body.hdr-off header.top { display: none }" +
    "body.hdr-off::before { display: none }" +
    ".hdr-show { position: fixed; z-index: 7; top: calc(env(safe-area-inset-top, 0px) + 8px); right: max(12px, env(safe-area-inset-right, 0px)); width: 36px; height: 36px; background: var(--surface); border: 1px solid var(--line); box-shadow: 0 4px 14px rgba(0,0,0,.12); opacity: .7 }" +
    ".hdr-show:hover, .hdr-show:focus-visible { opacity: 1 }" +
    "body:not(.hdr-off) .hdr-show { display: none }";
  d.head.appendChild(css);

  var UP = '<path d="M6 15l6-6 6 6"/>', DOWN = '<path d="M6 9l6 6 6-6"/>';
  var OPEN = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
  var CLOSE = '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>';
  var svg = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>"; };
  var label = function (el, s) { el.title = s; el.setAttribute("aria-label", s); };

  var wrap = d.createElement("div");
  wrap.className = "fs";
  wrap.setAttribute("data-dyn", "");
  prefs.appendChild(wrap);

  /* Hide / show the top bar */
  var KEY = "rehearsal:hdr-off";
  var hideBtn = d.createElement("button");
  hideBtn.type = "button";
  hideBtn.id = "hdr-hide";
  hideBtn.innerHTML = svg(UP);
  wrap.appendChild(hideBtn);
  var showBtn = d.createElement("button");
  showBtn.type = "button";
  showBtn.className = "hdr-show";
  showBtn.setAttribute("data-dyn", "");
  showBtn.innerHTML = svg(DOWN);
  d.body.appendChild(showBtn);

  function setHidden(off, save) {
    d.body.classList.toggle("hdr-off", off);
    if (save) { try { localStorage.setItem(KEY, off ? "1" : "0"); } catch (e) {} }
    paint();
    (off ? showBtn : hideBtn).focus({ preventScroll: true });
  }
  hideBtn.addEventListener("click", function () { setHidden(true, true); });
  showBtn.addEventListener("click", function () { setHidden(false, true); });
  var startOff = false;
  try { startOff = localStorage.getItem(KEY) === "1"; } catch (e) {}
  if (startOff) d.body.classList.add("hdr-off");

  /* Full screen */
  var canFull = d.fullscreenEnabled || d.webkitFullscreenEnabled;
  var fsBtn = null;
  var isFull = function () { return !!(d.fullscreenElement || d.webkitFullscreenElement); };
  function toggleFull() {
    try {
      if (isFull()) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } else {
        var go = root.requestFullscreen || root.webkitRequestFullscreen;
        var p = go.call(root);
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }
  /* Remember full screen. Phones drop it whenever you switch apps, and a page may only go full screen
     again on a tap, so it comes back on your first tap after you return, unless you turned it off yourself. */
  var FSKEY = "rehearsal:fs";
  var wantFull = false;
  try { wantFull = localStorage.getItem(FSKEY) === "1"; } catch (e) {}
  function setWant(on) { wantFull = on; try { localStorage.setItem(FSKEY, on ? "1" : "0"); } catch (e) {} }
  /* The installed app already opens full screen (manifest display: fullscreen): the button has nothing to do there. */
  var appFull = window.matchMedia && matchMedia("(display-mode: fullscreen)").matches;
  if (appFull) canFull = false;
  function refull() {
    if (!wantFull || isFull() || d.hidden) return;
    try { var go = root.requestFullscreen || root.webkitRequestFullscreen, p = go.call(root); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function onFsChange() {
    paint();
    if (isFull()) { setWant(true); return; }
    /* Left full screen while still on the page (Esc, back gesture): the reader chose that. Left because the app went to the background: keep the wish. */
    setTimeout(function () { if (!d.hidden && !isFull() && !awayAt) setWant(false); }, 400);
  }
  var awayAt = 0;
  d.addEventListener("visibilitychange", function () {
    if (d.hidden) awayAt = Date.now();
    else setTimeout(function () { if (!d.hidden) awayAt = 0; }, 1500);   /* some phones drop full screen just after coming back */
  });

  if (canFull) {
    fsBtn = d.createElement("button");
    fsBtn.type = "button";
    fsBtn.id = "fs-btn";
    wrap.appendChild(fsBtn);
    fsBtn.addEventListener("click", function () { var on = isFull(); toggleFull(); if (on) setWant(false); });
    d.addEventListener("fullscreenchange", onFsChange);
    d.addEventListener("webkitfullscreenchange", onFsChange);
    /* pointerup / click / keydown all count as the reader's own action, so the browser allows full screen there. */
    ["pointerup", "click", "keydown"].forEach(function (ev) { d.addEventListener(ev, refull, true); });
  }

  function paint() {
    label(hideBtn, t("Hide top bar (H)"));
    label(showBtn, t("Show top bar (H)"));
    if (fsBtn) {
      var on = isFull();
      fsBtn.innerHTML = svg(on ? CLOSE : OPEN);
      fsBtn.setAttribute("aria-pressed", on ? "true" : "false");
      label(fsBtn, t(on ? "Exit full screen (F)" : "Full screen (F)"));
    }
  }

  /* Relabel when the language changes. */
  var lang = d.getElementById("lang");
  if (lang) lang.addEventListener("click", function () { setTimeout(paint, 0); });

  d.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
    var lb = d.getElementById("lb");
    if (lb && !lb.hidden) return;
    var k = e.key;
    if (k === "h" || k === "H") { setHidden(!d.body.classList.contains("hdr-off"), true); e.preventDefault(); }
    else if (fsBtn && (k === "f" || k === "F")) { var on = isFull(); toggleFull(); if (on) setWant(false); e.preventDefault(); }
  });
  paint();
})();
/* Temporary loader for the pen drawing (ink.js), made without the local folder: add <script src="ink.js"></script> after app.js in index.html instead, then delete this. */
(function () { var s = document.createElement("script"); s.src = "ink.js"; document.body.appendChild(s); })();
