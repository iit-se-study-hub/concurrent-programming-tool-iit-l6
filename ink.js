/* Pen drawing over a whole page (same file on FM and CP): the Lessons page and the Practice drill page.
   Browsers cannot tell whether a device has a stylus until one is used, so the pen buttons stay hidden until
   the page first sees a pen (a touch or a hover), and are shown from then on.
   Only a stylus draws (Apple Pencil, S Pen, Surface pen); fingers and the mouse still scroll and tap as usual.
   Drawings are stuck to the page, so they scroll with the text, and are saved on this device:
   Lessons per topic, language and depth (Simple / Lecture / Exam); the drill per question and language. */
(function () {
  var d = document, NS = "http://www.w3.org/2000/svg";

  if (typeof SI_UI !== "undefined") {
    SI_UI["Pen drawing (P): draw with a stylus"] = "පෑනෙන් ඇඳීම (P): stylus එකෙන් අඳින්න";
    SI_UI["Pen"] = "පෑන";
    SI_UI["Eraser"] = "මකනය";
    SI_UI["Undo"] = "අහෝසි කරන්න";
    SI_UI["Redo"] = "නැවත කරන්න";
    SI_UI["Clear drawings on this topic"] = "මෙම මාතෘකාවේ ඇඳීම් මකන්න";
    SI_UI["Clear drawings on this question"] = "මෙම ප්‍රශ්නයේ ඇඳීම් මකන්න";
  }
  var t = function (s) { return typeof tr === "function" ? tr(s) : s; };
  var PRE = /^CP/.test(d.title) ? "cpr:" : "fmr:";
  var store = {
    get: function (k, def) { try { var v = localStorage.getItem(PRE + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem(PRE + k); else localStorage.setItem(PRE + k, JSON.stringify(v)); } catch (e) {} }
  };

  var css = d.createElement("style");
  css.textContent =
    ".ink-host { position: relative }" +
    ".ink { position: absolute; left: 0; top: 0; width: 100%; pointer-events: none; z-index: 4; overflow: visible }" +
    ".ink path { fill: none; stroke: var(--ink, #E11D48); stroke-width: 2.6px; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke }" +
    "body.inking .ink-host { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none }" +
    ".nav .ink-ic { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block }" +
    ".nav .btn[aria-pressed=\"true\"] { background: var(--accent); color: var(--surface); border-color: var(--accent) }" +
    ".nav .ink-tool[hidden], .nav .ink-pen[hidden], .nav[hidden] { display: none !important }" +
    ".nav .btn.ink-tool:disabled { opacity: .4 }" +
    ".nav[data-dock=\"right\"] .ink-tool, .nav[data-dock=\"left\"] .ink-tool { width: 40px; height: 40px }" +
    ".nav[data-dock=\"right\"] .ink-pen, .nav[data-dock=\"left\"] .ink-pen { order: 5 }" +
    ".nav[data-dock=\"right\"] .ink-tool, .nav[data-dock=\"left\"] .ink-tool { order: 6 }" +
    ".nav[data-dock=\"right\"] #dock, .nav[data-dock=\"left\"] #dock { order: 7 }" +
    ".nav[data-dock=\"bottom\"] .ink-pen, .nav[data-dock=\"bottom\"] .ink-tool { order: 8 }" +
    ".nav[data-dock=\"bottom\"] .ink-tool { padding-inline: 10px }";
  d.head.appendChild(css);

  function icon(p) { return '<svg class="ink-ic" viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>"; }
  var IC = {
    pen: '<path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.9 0l.3.3a2 2 0 0 1 0 2.9L8.2 19 4 20z"/><path d="M14.5 6.3l3.2 3.2"/>',
    erase: '<path d="M8.5 19.5h11"/><path d="M5.2 15.8l9.3-9.3a2 2 0 0 1 2.8 0l2 2a2 2 0 0 1 0 2.8l-8.3 8.2H8.9l-3.7-3.7z"/><path d="M10 11l5 5"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    clear: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4h6v3"/>'
  };
  function lang() { try { return I18N.lang; } catch (e) { return "en"; } }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function pathData(p) {
    if (p.length < 4) return "M" + p[0] + " " + p[1] + "h0.01";   /* a tap leaves a dot */
    var s = "M" + p[0] + " " + p[1];
    for (var i = 2; i < p.length - 2; i += 2) {                     /* smooth the line through the midpoints */
      var mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2;
      s += "Q" + p[i] + " " + p[i + 1] + " " + mx.toFixed(1) + " " + my.toFixed(1);
    }
    return s + "L" + p[p.length - 2] + " " + p[p.length - 1];
  }

  var penSeen = store.get("ink-pen", false), inks = [];
  var shown = function (el) { return !!el && !el.hidden && !el.closest("[hidden]"); };
  function paintBody() { d.body.classList.toggle("inking", inks.some(function (k) { return k.active(); })); }

  /* One drawing layer: view = the page it covers, bar = the toolbar its buttons go in (before `before`),
     key() = where the current page's drawing is saved, watch = ids whose content changing means a new page. */
  function makeInk(o) {
    var view = o.view, bar = o.bar;
    view.classList.add("ink-host");
    function button(cls, html) {
      var b = d.createElement("button");
      b.type = "button"; b.className = "btn " + cls; b.innerHTML = html;
      b.setAttribute("data-dyn", "");
      bar.insertBefore(b, o.before || null);
      return b;
    }
    var penBtn = button("ink-pen", icon(IC.pen) + (o.label ? '<span class="lb"></span>' : ""));
    if (o.penId) penBtn.id = o.penId;
    var eraseBtn = button("ink-tool", icon(IC.erase)), undoBtn = button("ink-tool", icon(IC.undo)),
      redoBtn = button("ink-tool", icon(IC.redo)), clearBtn = button("ink-tool", icon(IC.clear));

    /* Points are stored in units of 1/1000 of the page width, so a drawing keeps its place on the text
       when the window is resized or the tablet is turned. */
    var svg = d.createElementNS(NS, "svg");
    svg.setAttribute("class", "ink"); svg.setAttribute("aria-hidden", "true");
    view.appendChild(svg);

    var on = false, erasing = false, key = null, strokes = [], hist = [], redo = [], cur = null, curPath = null;
    var penDown = false, lastPenUp = 0, saveTimer = null;

    function scale() { return 1000 / (view.clientWidth || 1); }
    function fit() {
      var w = view.clientWidth || 1, h = view.scrollHeight || 1;
      svg.setAttribute("viewBox", "0 0 1000 " + (h * 1000 / w).toFixed(1));
      svg.style.height = h + "px";
    }
    function addPath(p) { var el = d.createElementNS(NS, "path"); el.setAttribute("d", pathData(p)); svg.appendChild(el); return el; }
    function paint() { while (svg.firstChild) svg.removeChild(svg.firstChild); strokes.forEach(addPath); tools(); }
    function save() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = null; store.set(key, strokes.length ? strokes : null); }, 250); }
    function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; store.set(key, strokes.length ? strokes : null); } }
    function load() {
      var k = o.key(); if (k === key) return;
      flush(); key = k; cur = null; hist = []; redo = [];
      var s = k ? store.get(k, []) : []; strokes = Array.isArray(s) ? s : [];
      fit(); paint();
    }
    function tools() {
      if (o.hideBar) { bar.hidden = !penSeen; if (o.bodyClass) d.body.classList.toggle(o.bodyClass, penSeen && shown(view)); }
      penBtn.hidden = !penSeen;
      [eraseBtn, undoBtn, redoBtn, clearBtn].forEach(function (b) { b.hidden = !on; });
      penBtn.setAttribute("aria-pressed", String(on));
      eraseBtn.setAttribute("aria-pressed", String(erasing));
      undoBtn.disabled = !hist.length; redoBtn.disabled = !redo.length; clearBtn.disabled = !strokes.length;
    }
    function labels() {
      var l = t("Pen drawing (P): draw with a stylus");
      penBtn.title = l; penBtn.setAttribute("aria-label", l);
      var lb = penBtn.querySelector(".lb"); if (lb) lb.textContent = t("Pen");
      [[eraseBtn, "Eraser"], [undoBtn, "Undo"], [redoBtn, "Redo"], [clearBtn, o.clearLabel]].forEach(function (x) { x[0].title = t(x[1]); x[0].setAttribute("aria-label", t(x[1])); });
    }
    function setOn(v) {
      on = v && penSeen; if (!on) erasing = false;
      store.set(o.onKey, on); tools(); paintBody();
    }
    penBtn.addEventListener("click", function () { setOn(!on); });
    eraseBtn.addEventListener("click", function () { erasing = !erasing; tools(); });
    undoBtn.addEventListener("click", function () { if (!hist.length) return; redo.push(strokes); strokes = hist.pop(); paint(); save(); });
    redoBtn.addEventListener("click", function () { if (!redo.length) return; hist.push(strokes); strokes = redo.pop(); paint(); save(); });
    clearBtn.addEventListener("click", function () { if (!strokes.length) return; hist.push(strokes); redo = []; strokes = []; paint(); save(); }); /* Undo brings it back */

    /* Stylus input */
    function pt(e) {
      var b = view.getBoundingClientRect(), s = scale();
      return [Math.round((e.clientX - b.left) * s * 10) / 10, Math.round((e.clientY - b.top) * s * 10) / 10];
    }
    function eraseAt(q) {
      var r = 14 * scale(), r2 = r * r, keep = strokes.filter(function (st) {
        for (var i = 0; i < st.length; i += 2) { var dx = st[i] - q[0], dy = st[i + 1] - q[1]; if (dx * dx + dy * dy < r2) return false; }
        return true;
      });
      if (keep.length !== strokes.length) { if (!cur.erased) { hist.push(strokes); redo = []; cur.erased = true; } strokes = keep; paint(); }
    }
    var isPen = function (e) { return e.pointerType === "pen"; };
    var inBar = function (e) { return e.target.closest && e.target.closest(".nav"); };
    /* Something that draws by itself (the drill's sketch box) keeps the pen there. */
    var own = function (e) { return o.skip && e.target.closest && e.target.closest(o.skip); };

    view.addEventListener("pointerdown", function (e) {
      if (!on || !isPen(e) || inBar(e) || own(e)) return;
      penDown = true; e.preventDefault();
      try { view.setPointerCapture(e.pointerId); } catch (x) {}
      fit();
      var q = pt(e);
      cur = { erase: erasing || e.button === 5 || (e.buttons & 32) > 0, p: q };   /* 5 / 32 = the pen's eraser end */
      if (cur.erase) eraseAt(q); else curPath = addPath(q);
    });
    view.addEventListener("pointermove", function (e) {
      if (!cur || !isPen(e)) return;
      e.preventDefault();
      var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (evs.length ? evs : [e]).forEach(function (ev) {
        var q = pt(ev);
        if (cur.erase) eraseAt(q);
        else { cur.p.push(q[0], q[1]); }
      });
      if (!cur.erase) curPath.setAttribute("d", pathData(cur.p));
    });
    function end(e) {
      if (!isPen(e)) return;
      penDown = false; lastPenUp = Date.now();
      if (!cur) return;
      if (cur.erase) { if (cur.erased) save(); }
      else if (curPath) { hist.push(strokes); redo = []; strokes = strokes.concat([cur.p]); save(); }
      cur = null; curPath = null; tools();
    }
    view.addEventListener("pointerup", end);
    view.addEventListener("pointercancel", end);

    /* Stop the pen from scrolling the page or selecting text. Fingers keep scrolling as normal.
       Chrome sends pointerdown before touchstart, so penDown is already set; Safari marks Pencil touches as "stylus". */
    function blockPenTouch(e) {
      if (!on) return;
      var stylus = false;
      for (var i = 0; i < e.touches.length; i++) if (e.touches[i].touchType === "stylus") stylus = true;
      if (stylus || penDown) {
        if (e.type === "touchstart" && e.target.closest && (e.target.closest(".nav") || own(e))) return;
        e.preventDefault();
      }
    }
    view.addEventListener("touchstart", blockPenTouch, { passive: false });
    view.addEventListener("touchmove", blockPenTouch, { passive: false });
    /* A pen stroke that starts on a point, link or button must not also click it. */
    view.addEventListener("click", function (e) {
      if (on && Date.now() - lastPenUp < 400 && !inBar(e)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    view.addEventListener("contextmenu", function (e) { if (on && (penDown || Date.now() - lastPenUp < 400)) e.preventDefault(); });

    /* Follow the page: a new topic / question or language → that page's drawing; layout changes → resize the layer. */
    var watch = new MutationObserver(function () { load(); fit(); });
    o.watch.forEach(function (id) { var el = d.getElementById(id); if (el) watch.observe(el, { childList: true }); });
    if (window.ResizeObserver) new ResizeObserver(fit).observe(view); else addEventListener("resize", fit);
    addEventListener("load", fit);
    /* Showing or hiding this page (switching tabs) changes whether the pen is drawing. */
    new MutationObserver(function () { tools(); paintBody(); if (shown(view)) { load(); fit(); } }).observe(view, { attributes: true, attributeFilter: ["hidden"] });
    addEventListener("pagehide", flush);
    d.addEventListener("visibilitychange", function () { if (d.hidden) flush(); });

    var api = {
      active: function () { return on && shown(view); },
      visible: function () { return shown(view); },
      toggle: function () { setOn(!on); },
      tools: tools, labels: labels, reload: function () { load(); }
    };
    inks.push(api);
    labels();
    setOn(store.get(o.onKey, false));
    load();
    return api;
  }

  /* Lessons: the buttons go in the lesson controls, before the dock button. */
  var learn = d.getElementById("v-learn"), nav = d.getElementById("nav"), dockBtn = d.getElementById("dock");
  if (learn && nav && dockBtn) makeInk({
    view: learn, bar: nav, before: dockBtn, label: true, penId: "ink-btn", onKey: "ink-on", clearLabel: "Clear drawings on this topic",
    watch: ["s-title", "s-steps"],
    key: function () { var el = d.getElementById("s-title"); return "ink:" + hash(el ? el.textContent : "") + ":" + lang() + ":" + store.get("level", "l"); }
  });

  /* Practice drill: its own bar down the side (#pad-side), shown once a pen has been seen. The sketch box keeps drawing by itself. */
  var drill = d.getElementById("v-drill"), side = d.getElementById("pad-side");
  if (drill && side) makeInk({
    view: drill, bar: side, hideBar: true, bodyClass: "pad-side-on", onKey: "ink-on-drill", clearLabel: "Clear drawings on this question",
    skip: "canvas", watch: ["qa-q"],
    key: function () { var q = d.getElementById("qa-q"), txt = q ? q.textContent.trim() : ""; return txt ? "ink:drill:" + hash(txt) + ":" + lang() : null; }
  });

  /* Show the pen buttons the first time a stylus touches or hovers over the page (and remember it). */
  function sawPen(e) {
    if (penSeen) return;
    var pen = e.pointerType === "pen";
    if (e.touches) for (var i = 0; i < e.touches.length; i++) if (e.touches[i].touchType === "stylus") pen = true;
    if (!pen) return;
    penSeen = true; store.set("ink-pen", true); inks.forEach(function (k) { k.tools(); });
  }
  ["pointerdown", "pointermove", "pointerover"].forEach(function (ev) { d.addEventListener(ev, sawPen, true); });
  d.addEventListener("touchstart", sawPen, { capture: true, passive: true });

  /* P toggles the pen on whichever page is showing. */
  d.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !penSeen) return;
    if (e.target.closest && e.target.closest("input, select, textarea, [contenteditable]")) return;
    var lb = d.getElementById("lb"); if (lb && !lb.hidden) return;
    if (e.key !== "p" && e.key !== "P") return;
    var k = inks.filter(function (x) { return x.visible(); })[0];
    if (k) { k.toggle(); e.preventDefault(); }
  });
  var langBtn = d.getElementById("lang");
  if (langBtn) langBtn.addEventListener("click", function () { setTimeout(function () { inks.forEach(function (k) { k.labels(); k.reload(); }); }, 0); });
})();
