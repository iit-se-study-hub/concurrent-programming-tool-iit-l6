/* Lesson search, shared by CP Rehearsal and FM Rehearsal: a box in the top bar (timer row), usable from any tab. Searches every lesson by title,
   key idea, anchors and every point (including check-yourself answers), then jumps to the lesson AND the matching point.
   Searches the text on screen (Sinhala when සිං is on) plus the English original, so English keywords always work.
   Loaded after app.js. The app provides window.REHEARSAL_SEARCH = { open(id, ptIndex), label(L), short, hint }:
   open jumps to a lesson point and returns its index on screen (-1 = lesson top); label names the lesson's week or lecture;
   short = the topic bar's short names; hint = example keywords for the placeholder.
   Optional extra(): more things to search besides lessons (FM: ICT Prep questions), each { label, title, fields: [{ text, w }], open() }. */
(function () {
  const home = document.querySelector("header .clock") || document.querySelector("header .bar");
  if (!home) return;

  const st = document.createElement("style");
  st.textContent = `
.lsearch { position: relative; flex: 1 1 220px; min-width: 0; max-width: 420px }
.lsearch input { width: 100%; font: 14px var(--f-display); color: var(--fg); background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 6px 34px 6px 34px; min-width: 0 }
.lsearch input::placeholder { color: var(--muted) }
.lsearch input::-webkit-search-cancel-button, .lsearch input::-webkit-search-decoration { -webkit-appearance: none; appearance: none; display: none }
.lsearch input::-ms-clear { display: none }
.lsearch .ico { position: absolute; left: 12px; top: 50%; width: 15px; height: 15px; margin-top: -7.5px; fill: none; stroke: var(--muted); stroke-width: 2; pointer-events: none }
.lsearch .clr { position: absolute; right: 5px; top: 50%; transform: translateY(-50%); border: 0; background: transparent; color: var(--muted); font-size: 17px; width: 24px; height: 24px; border-radius: 50%; line-height: 1 }
.lsearch .clr:hover { background: var(--sunk); color: var(--fg) }
.lsearch kbd { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font: 11px var(--f-mono); color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 1px 6px; pointer-events: none }
.lsearch .res { position: absolute; z-index: 20; left: 0; width: max(100%, min(520px, calc(100vw - 32px))); top: calc(100% + 6px); text-align: left; font-family: var(--f-display); background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 12px 32px rgba(0,0,0,.18); max-height: min(60vh, 480px); overflow-y: auto; padding: 6px }
.lsearch .res[hidden] { display: none }
.lsearch .hit { display: block; width: 100%; text-align: left; border: 0; background: transparent; color: var(--fg); border-radius: 8px; padding: 8px 10px; cursor: pointer }
.lsearch .hit.on, .lsearch .hit:hover { background: var(--accent-soft) }
.lsearch .hit .ls-wk { font: 600 11px var(--f-mono); color: var(--accent); text-transform: uppercase; letter-spacing: .04em }
.lsearch .hit .ls-tt { display: block; font: 600 14.5px var(--f-display); margin-top: 1px }
.lsearch .hit .ls-sn { display: block; font: 13.5px var(--f-script); color: var(--muted); margin-top: 2px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical }
.lsearch .hit mark { background: color-mix(in srgb, var(--warn) 30%, transparent); color: inherit; border-radius: 3px; padding: 0 1px }
.lsearch .none { padding: 12px; color: var(--muted); font-size: 14px }
.step.found, #qa-card.found { animation: lsflash 1.8s ease-out }
@keyframes lsflash { 0%, 35% { box-shadow: 0 0 0 3px var(--warn) } 100% { box-shadow: 0 0 0 0 transparent } }
@media (prefers-reduced-motion: reduce) { .step.found { animation: none; box-shadow: 0 0 0 3px var(--warn) } }
@media (hover: none) { .lsearch kbd { display: none } }
@media (max-width: 640px) { header .clock { flex-wrap: wrap } .lsearch { order: 9; flex: 1 1 100%; max-width: none } .lsearch .res { width: 100% } }`;
  document.head.appendChild(st);

  const T = (s, ...a) => (typeof tr === "function" ? tr(s, ...a) : s.replace(/\{(\d)\}/g, (m, i) => a[+i]));
  const HOOK = () => window.REHEARSAL_SEARCH || {};
  const box = document.createElement("div");
  box.className = "lsearch"; box.setAttribute("data-dyn", "");
  box.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
<input type="search" id="ls-q" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="ls-res" aria-autocomplete="list">
<kbd>/</kbd><button type="button" class="clr" hidden>×</button><div class="res" id="ls-res" role="listbox" hidden></div>`;
  home.appendChild(box);
  const q = box.querySelector("input"), res = box.querySelector(".res"), clr = box.querySelector(".clr"), kbd = box.querySelector("kbd");
  function paintLabels() {
    q.placeholder = HOOK().hint ? T("Search lessons: e.g. {0}", HOOK().hint) : T("Search lessons");
    q.setAttribute("aria-label", T("Search lessons"));
    clr.setAttribute("aria-label", T("Clear search"));
  }
  paintLabels();

  /* Plain text of the app's markup: «code», [[label|word]], **bold**. */
  const plain = (s) => String(s || "").replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/[«»]/g, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
  const norm = (s) => s.toLowerCase();
  const en = (path, now) => (typeof I18N !== "undefined" && I18N.en ? I18N.en(path, now) : now);

  /* One entry per searchable field. pt = point index in L.pts (all levels), or -1 for lesson-level fields. */
  function fields(L) {
    const li = LESSONS.indexOf(L), out = [];
    const add = (text, w, pt, enText) => { const a = plain(text), b = plain(enText); if (a) out.push({ text: a, w, pt }); if (b && b !== a) out.push({ text: b, w, pt }); };
    add(L.title, 10, -1, en("LESSONS." + li + ".title", L.title));
    const SH = HOOK().short || {}; if (SH[L.id]) add(SH[L.id], 8, -1);
    add(L.key, 5, -1, en("LESSONS." + li + ".key", L.key));
    (L.anchors || []).forEach((a, k) => add(a, 5, -1, en("LESSONS." + li + ".anchors." + k, a)));
    add(L.cap, 2, -1, en("LESSONS." + li + ".cap", L.cap));
    L.pts.forEach((p, j) => {
      if (p.dup) return;   /* a repeated point, not shown */
      const base = "LESSONS." + li + ".pts." + j + ".";
      if (p.t) add(p.t, 3, j, en(base + "t", p.t));
      if (p.q) add(p.q, 3, j, en(base + "q", p.q));
      if (p.a) add(p.a, 2, j, en(base + "a", p.a));
      if (p.fig && p.fig.cap) add(p.fig.cap, 2, j);
      if (Array.isArray(p.tbl)) add(p.tbl.flat().join(" · "), 2, j);
    });
    return out;
  }

  let xCache = null;
  function extras() {
    if (!xCache) {
      const list = typeof HOOK().extra === "function" ? HOOK().extra() || [] : [];
      xCache = list.map((x) => { const F = x.fields.map((f) => ({ text: plain(f.text), w: f.w, pt: 0 })).filter((f) => f.text); return Object.assign({}, x, { F, all: norm(F.map((f) => f.text).join(" \n ")) }); });
    }
    return xCache;
  }
  function search(query) {
    const terms = norm(query).split(/\s+/).filter((t) => t.length > 0);
    if (!terms.length) return [];
    const phrase = norm(query).replace(/\s+/g, " ").trim(), multi = terms.length > 1;   /* the whole typed phrase in one field ranks first */
    const hits = [];
    LESSONS.forEach((L) => {
      const F = fields(L), all = norm(F.map((f) => f.text).join(" \n "));
      if (!terms.every((t) => all.includes(t))) return;     /* every word must appear somewhere in the lesson */
      let score = 0, best = null, bestScore = -1;
      F.forEach((f) => {
        const low = norm(f.text), n = terms.filter((t) => low.includes(t)).length;
        if (!n) return;
        const s = n * f.w + (low.startsWith(terms[0]) ? 2 : 0) + (terms.every((t) => low.includes(t)) ? 4 : 0) + (multi && low.includes(phrase) ? 40 : 0);
        score += s;
        /* The snippet/jump target prefers a point that contains every word. */
        const sb = s + (f.pt >= 0 ? 1 : 0);
        if (sb > bestScore) { bestScore = sb; best = f; }
      });
      /* Jump target: the lesson top if its title matches every word; otherwise the best point that has every word. */
      const titleAll = F.some((f) => f.w === 10 && terms.every((t) => norm(f.text).includes(t)));
      if (titleAll) best = F.find((f) => f.w === 10);
      else {
        let bp = null, bs = -1;
        F.forEach((f) => { if (f.pt < 0) return; const low = norm(f.text); if (terms.every((t) => low.includes(t)) && f.w > bs) { bs = f.w; bp = f; } });
        if (bp) best = bp;
      }
      hits.push({ L, score, best });
    });
    extras().forEach((X) => {
      const F = X.F, all = X.all;
      if (!terms.every((t) => all.includes(t))) return;
      let score = 0, best = null, bestScore = -1;
      F.forEach((f) => {
        const low = norm(f.text), n = terms.filter((t) => low.includes(t)).length;
        if (!n) return;
        const s = n * f.w + (low.startsWith(terms[0]) ? 2 : 0) + (terms.every((t) => low.includes(t)) ? 4 : 0) + (multi && low.includes(phrase) ? 40 : 0);
        score += s; if (s > bestScore) { bestScore = s; best = f; }
      });
      hits.push({ X, score, best });
    });
    return hits.sort((a, b) => b.score - a.score).slice(0, 16);
  }

  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function snippet(text, terms) {
    const low = norm(text); let at = -1;
    for (const t of terms) { const i = low.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
    let s = text, cut = 0;
    if (at > 60) { cut = text.lastIndexOf(" ", at - 40); if (cut < 0) cut = at - 40; s = "…" + text.slice(cut + 1); }
    let h = escH(s);
    terms.filter(Boolean).sort((a, b) => b.length - a.length).forEach((t) => {
      h = h.replace(new RegExp("(" + escH(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>");
    });
    return h;
  }

  let hits = [], sel = 0;
  function paint() {
    const v = q.value.trim();
    clr.hidden = !q.value; kbd.hidden = !!q.value || document.activeElement === q;
    if (!v) { res.hidden = true; q.setAttribute("aria-expanded", "false"); return; }
    const terms = norm(v).split(/\s+/).filter(Boolean);
    hits = search(v); sel = Math.min(sel, Math.max(0, hits.length - 1));
    res.innerHTML = hits.length ? hits.map((h, i) => {
      if (h.X) return `<button type="button" class="hit${i === sel ? " on" : ""}" role="option" aria-selected="${i === sel}" data-i="${i}"><span class="ls-wk">${escH(h.X.label)}</span><span class="ls-tt">${snippet(h.X.title, terms)}</span>${h.best && h.best.text !== h.X.title ? `<span class="ls-sn">${snippet(h.best.text, terms)}</span>` : ""}</button>`;
      const wk = HOOK().label ? HOOK().label(h.L) : (typeof WEEKS !== "undefined" && WEEKS[h.L.wk]) || h.L.wk || "";
      const where = h.best && h.best.pt >= 0 ? " · " + T("point") + " " + (h.best.pt + 1) : "";
      return `<button type="button" class="hit${i === sel ? " on" : ""}" role="option" aria-selected="${i === sel}" data-i="${i}"><span class="ls-wk">${escH(wk + where)}</span><span class="ls-tt">${snippet(h.L.title, terms)}</span>${h.best && h.best.text !== plain(h.L.title) ? `<span class="ls-sn">${snippet(h.best.text, terms)}</span>` : ""}</button>`;
    }).join("") : `<div class="none">${escH(T("No lessons match. Try a shorter word."))}</div>`;
    res.hidden = false; q.setAttribute("aria-expanded", "true");
    res.querySelectorAll(".hit").forEach((b) => {
      b.addEventListener("mousedown", (e) => e.preventDefault());   /* keep focus in the box until the click lands */
      b.addEventListener("click", () => open(+b.dataset.i));
    });
  }

  function open(i) {
    const h = hits[i]; if (!h) return;
    if (h.X) { h.X.open(); res.hidden = true; q.setAttribute("aria-expanded", "false"); q.blur(); return; }
    const k = window.REHEARSAL_SEARCH.open(h.L.id, h.best ? h.best.pt : -1);
    if (k >= 0) {
      const el = document.querySelector('#s-steps .step[data-i="' + k + '"]');
      if (el) { el.classList.remove("found"); void el.offsetWidth; el.classList.add("found"); el.scrollIntoView({ block: "center" }); }
    }
    res.hidden = true; q.setAttribute("aria-expanded", "false"); q.blur();
  }

  q.addEventListener("input", () => { sel = 0; paint(); });
  q.addEventListener("focus", () => { kbd.hidden = true; if (q.value.trim()) paint(); });
  q.addEventListener("blur", () => setTimeout(() => { res.hidden = true; q.setAttribute("aria-expanded", "false"); kbd.hidden = !!q.value; }, 120));
  q.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!hits.length) return;
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; paint();
      const on = res.querySelector(".hit.on"); if (on) on.scrollIntoView({ block: "nearest" });
      e.preventDefault();
    } else if (e.key === "Enter") { if (hits.length) open(sel); e.preventDefault(); }
    else if (e.key === "Escape") { if (q.value) { q.value = ""; paint(); } else q.blur(); e.preventDefault(); e.stopPropagation(); }
  });
  clr.addEventListener("click", () => { q.value = ""; paint(); q.focus(); });

  /* "/" focuses the box from any tab (not while typing somewhere else). */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches("input, select, textarea, [contenteditable]")) return;
    q.focus(); q.select(); e.preventDefault();
  });

  /* Sinhala labels for the box (the app's own SI_UI table, when the Sinhala text is loaded). */
  if (typeof SI_UI !== "undefined") Object.assign(SI_UI, {
    "Search lessons: e.g. {0}": "පාඩම් සොයන්න: උදා. {0}",
    "Search lessons": "පාඩම් සොයන්න",
    "Clear search": "සෙවීම මකන්න",
    "point": "point",
    "No lessons match. Try a shorter word.": "ගැළපෙන පාඩමක් නෑ. කෙටි වචනයක් try කරන්න."
  });
  /* Re-label when the language switch is pressed. */
  document.querySelectorAll('[data-lang], .lang button').forEach((b) => b.addEventListener("click", () => setTimeout(() => { paintLabels(); if (q.value.trim()) paint(); }, 0)));
})();
