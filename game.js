/* CP Rehearsal Game tab: Weeks 1–10 as levels. One level = learn (the lesson point as short cards, the Sinhala
   "සරලව" block where there is one) → play (one or two mini-games) → review (stars, the answer, the lesson point, its slide).
   Content lives in data-game.js (GAME). Every puzzle carries ref { lesson, pt } and src, so each answer traces back to a
   lesson point and a slide page. The rules of the race, life-cycle, semaphore, deadlock and pool games come from
   play.js's CP_MODELS, the same model the Playground runs.
   Drag and drop uses Pointer Events (mouse, touch and pen); every drag can also be done by tapping a chip then a place,
   or with the keyboard: Tab to a chip, Enter to pick it, arrow keys to a place, Enter to drop, Esc to cancel.
   Progress is saved under cpr:game:* (prog, wrong, prefs). app.js calls CP_GAME(helpers) once, like CP_PLAY. */
window.CP_GAME = (H) => {
const { esc, md, mdl, tr, srcBtn, ttsBtn, bmBtn, statesSvg, STATE_POS, explainHtml, store, openPoint, autolink } = H;
const M = window.CP_MODELS;
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const LES = (id) => LESSONS.find((x) => x.id === id);
const PT = (ref) => { const L = ref && LES(ref.lesson); return L ? L.pts[ref.pt] : null; };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const code = (s) => `<code>${esc(s)}</code>`;
/* puzzle text: «code» and **bold** like the lessons; tr() first so a Sinhala label (SI_UI) can replace it */
const T = (s) => md(tr(s || ""));
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

/* ── Saved progress ── */
const okObj = (v) => v && typeof v === "object" && !Array.isArray(v);
let prog = store.get("game:prog", {}); if (!okObj(prog)) prog = {};
if (!okObj(prog.lv)) prog.lv = {};
if (typeof prog.xp !== "number") prog.xp = 0;
if (!okObj(prog.streak)) prog.streak = { last: "", n: 0 };
let wrong = store.get("game:wrong", []); if (!Array.isArray(wrong)) wrong = [];
let prefs = store.get("game:prefs", {}); if (!okObj(prefs)) prefs = {};
const saveProg = () => store.set("game:prog", prog), saveWrong = () => store.set("game:wrong", wrong), savePrefs = () => store.set("game:prefs", prefs);

const LV = {}; GAME.levels.forEach((l) => { LV[l.id] = l; });
const weekLevels = (wk) => GAME.levels.filter((l) => l.wk === wk);
const bossId = (wk) => "boss-" + wk;
const starsOf = (id) => (prog.lv[id] && prog.lv[id].stars) || 0;
const weekDone = (wk) => weekLevels(wk).every((l) => starsOf(l.id) > 0);
function weekOpen(i) { if (prefs.skip || i === 0) return true; const prev = GAME.weeks[i - 1]; return weekDone(prev.wk) && starsOf(bossId(prev.wk)) > 0; }
function mastery(wk) { const ids = weekLevels(wk).map((l) => l.id).concat(bossId(wk)); return ids.reduce((s, id) => s + starsOf(id), 0) / (ids.length * 3); }
function bumpStreak() {
  const t = today(), y = new Date(Date.now() - 864e5), ys = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
  if (prog.streak.last === t) return;
  prog.streak = { last: t, n: prog.streak.last === ys ? prog.streak.n + 1 : 1 };
}
const streakNow = () => (prog.streak.last === today() || prog.streak.last === (() => { const y = new Date(Date.now() - 864e5); return y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0"); })() ? prog.streak.n : 0);
/* Got wrong: { lv, gi, r } = level id, game index, round index (-1 = the whole game) */
const wkey = (w) => w.lv + "|" + w.gi + "|" + w.r;
function addWrong(w) { if (!LV[w.lv]) return; if (!wrong.some((x) => wkey(x) === wkey(w))) { wrong.push(w); saveWrong(); } }
function dropWrong(w) { const n = wrong.length; wrong = wrong.filter((x) => wkey(x) !== wkey(w)); if (wrong.length !== n) saveWrong(); }

/* Sounds: off unless switched on. Two short tones made on the spot, no files. */
let actx = null;
function beep(ok) {
  if (!prefs.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = ok ? 880 : 196; o.type = ok ? "sine" : "triangle"; g.gain.setValueAtTime(0.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.22);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.24); } catch (e) {}
}

/* ── Drag, tap and keyboard ── one controller per game screen.
   Chips: [data-chip="id"]. Places: [data-drop="key"]. o.drop(id, place, info) returns true when accepted.
   info = { x, y, ghost } for a pointer drop, { key: true } for a tap or keyboard drop. */
function dnd(root, o) {
  let selId = null, drag = null, swallow = false;
  const live = root.querySelector(".g-live");
  const say = (t) => { if (live) live.textContent = t; };
  const chipEl = (id) => root.querySelector(`[data-chip="${CSS.escape(id)}"]`);
  const places = () => [...root.querySelectorAll("[data-drop]")].filter((t) => !t.classList.contains("g-chip") && !t.disabled && t.getClientRects().length);
  function paintSel() {
    root.querySelectorAll("[data-chip]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.chip === selId)));
    root.classList.toggle("g-armed", !!selId);
  }
  function arm(id) { selId = id; paintSel(); const c = chipEl(id); say(tr("Picked {0}. Use the arrow keys to choose a place, then Enter. Esc cancels.", c ? c.textContent.trim().slice(0, 60) : "")); }
  function disarm() { selId = null; paintSel(); }
  function drop(id, place, info) {
    const before = info.ghost || (chipEl(id) && chipEl(id).getBoundingClientRect());
    const ok = o.drop(id, place, info);
    /* the drop usually redraws the game: look in the new screen (one game shows at a time) */
    const now = root.isConnected ? root : document.querySelector(".g-game") || root;
    const el = now.querySelector(`[data-chip="${CSS.escape(id)}"]`) || now.querySelector(`[data-chip-was="${CSS.escape(id)}"]`);
    if (el) { fly(el, before); if (ok === false) bounce(el); }
    return ok;
  }
  const locked = () => !!root.closest(".is-done");
  root.addEventListener("pointerdown", (e) => {
    if (locked()) return;
    const chip = e.target.closest("[data-chip]");
    if (!chip || !root.contains(chip) || chip.disabled || e.target.closest("[data-nodrag]") || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { id: chip.dataset.chip, chip, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, over: null, dx: 0, dy: 0 };
    const move = (ev) => {
      if (!drag) return;
      if (!drag.moved) {
        if (Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) < 6) return;
        drag.moved = true; const r = drag.chip.getBoundingClientRect();
        drag.dx = drag.x0 - r.left; drag.dy = drag.y0 - r.top;
        const g = drag.chip.cloneNode(true); g.removeAttribute("data-chip"); g.removeAttribute("data-drop"); g.removeAttribute("id");
        g.classList.add("g-ghost"); g.style.width = r.width + "px"; document.body.appendChild(g); drag.ghost = g;
        drag.chip.classList.add("g-lifted"); root.classList.add("g-dragging"); disarm();
      }
      ev.preventDefault();
      drag.ghost.style.left = ev.clientX - drag.dx + "px"; drag.ghost.style.top = ev.clientY - drag.dy + "px";
      const hit = document.elementFromPoint(ev.clientX, ev.clientY), over = hit && hit.closest("[data-drop]");
      const ok = over && root.contains(over) && over !== drag.chip ? over : null;
      if (ok !== drag.over) { if (drag.over) drag.over.classList.remove("g-over"); if (ok) ok.classList.add("g-over"); drag.over = ok; }
    };
    const up = (ev) => {
      document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
      const d = drag; drag = null; if (!d) return;
      root.classList.remove("g-dragging"); d.chip.classList.remove("g-lifted");
      if (d.over) d.over.classList.remove("g-over");
      if (!d.moved) return;
      swallow = true; setTimeout(() => { swallow = false; }, 0);
      const gr = d.ghost.getBoundingClientRect(); d.ghost.remove();
      if (ev.type === "pointercancel" || !d.over) { const el = chipEl(d.id); if (el) fly(el, gr); return; }
      drop(d.id, d.over, { x: ev.clientX, y: ev.clientY, ghost: gr });
    };
    document.addEventListener("pointermove", move, { passive: false }); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
  });
  root.addEventListener("click", (e) => {
    if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; return; }
    if (e.target.closest("[data-nodrag]") || locked()) return;
    const chip = e.target.closest("[data-chip]"), place = e.target.closest("[data-drop]");
    if (selId && place && root.contains(place) && (!chip || chip.dataset.chip !== selId)) { const id = selId; disarm(); drop(id, place, { key: true }); return; }
    if (chip && root.contains(chip) && !chip.disabled) { if (selId === chip.dataset.chip) disarm(); else arm(chip.dataset.chip); }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && selId) { disarm(); say(tr("Cancelled.")); const c = chipEl(selId); if (c) c.focus(); e.stopPropagation(); return; }
    if (selId && /^Arrow/.test(e.key)) {
      const ps = places(); if (!ps.length) return;
      const i = ps.indexOf(document.activeElement), fwd = e.key === "ArrowDown" || e.key === "ArrowRight";
      const n = i < 0 ? (fwd ? 0 : ps.length - 1) : (i + (fwd ? 1 : -1) + ps.length) % ps.length;
      ps[n].focus(); say(ps[n].getAttribute("aria-label") || ps[n].textContent.trim().slice(0, 60)); e.preventDefault(); return;
    }
    if (!selId && o.key) o.key(e);
  });
  return { refresh: paintSel, disarm, get sel() { return selId; } };
}
/* Snap: the element slides from where it was dropped to where the new layout put it. */
function fly(el, r0) {
  if (!el || !r0 || RM() || !el.animate) return;
  const r1 = el.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;
  el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.9,.3,1.15)" });
}
function bounce(el) { if (!el) return; el.classList.remove("g-shake"); void el.offsetWidth; el.classList.add("g-shake"); setTimeout(() => el.classList.remove("g-shake"), 500); }
function pop(el) { if (!el) return; el.classList.remove("g-pop"); void el.offsetWidth; el.classList.add("g-pop"); setTimeout(() => el.classList.remove("g-pop"), 600); }

/* The lesson point a puzzle comes from, as a reason line: its text in the current language and a slide button. */
const refNote = (ref, src) => { const p = PT(ref); if (!p) return ""; return `<div class="g-ref">${mdl(p.k === "chk" ? p.a : p.t)}<div class="g-refrow">${srcBtn(src || p.src.split(/\s+/)[0])}</div></div>`; };
const whyHtml = (w) => (w ? `<b>${T(w.why)}</b>${w.ref ? `<div class="g-refrow">${srcBtn(w.src || (PT(w.ref) || { src: "" }).src.split(/\s+/)[0])}</div>` : ""}` : "");
const FLAGNOTE = (id) => (FLAGS[id] ? `<div class="g-ref g-flag"><b>${tr("Page check: this page has a mistake")}</b> ${md(FLAGS[id])}<div class="g-refrow">${srcBtn(id)}</div></div>` : "");

/* ═════════ Game types ═════════
   Each type: init(g) → state, view(g, st, api) → html, wire(root, g, st, api, rerender) after the html is in place,
   answer(g) → html for the review. api: bad(r?), hint(), done(), mode ("level" | "boss" | "wrong"). */
const TYPES = {};

/* ── Code Builder: order the lines (Parsons). lines: [[code, indent]], free: groups of line indexes that may come in
   any order, dis: distractor lines { c, ind, why, ref, src }. plain: no indentation (event order / Future timeline). ── */
const IND_PX = 22;
TYPES.parsons = {
  init(g) { return { tray: shuffle(g.lines.map((_, i) => "l" + i).concat((g.dis || []).map((_, i) => "d" + i))), sol: [], marks: null }; },
  line(g, id) { return id[0] === "l" ? { c: g.lines[+id.slice(1)][0], ind: g.lines[+id.slice(1)][1] } : { c: g.dis[+id.slice(1)].c, ind: g.dis[+id.slice(1)].ind || 0 }; },
  /* Lines with the same key may swap places: lines in one free group, and lines with identical text (two "}" lines).
     The indent is checked against the line expected at that position. */
  group(g) { const k = g.lines.map(([c]) => "t:" + c.trim()); (g.free || []).forEach((grp, n) => grp.forEach((i) => { k[i] = "g" + n; })); return k; },
  ok(g, sol) {
    if (sol.length !== g.lines.length || sol.some((x) => x.id[0] !== "l")) return false;
    const k = this.group(g);
    return sol.every((x, p) => { const i = +x.id.slice(1); return k[i] === k[p] && (g.plain || x.ind === g.lines[p][1]); });
  },
  view(g, st) {
    const chip = (id, ind, i) => { const L = this.line(g, id), m = st.marks && i != null ? st.marks[i] : "";
      return `<button type="button" class="g-chip g-line${m ? " " + m : ""}" data-chip="${id}"${i != null ? ` data-drop="on:${i}"` : ""} aria-label="${esc((i != null ? tr("Line {0}: ", i + 1) : "") + L.c)}"><code>${esc(L.c)}</code></button>`; };
    const slot = (i) => `<button type="button" class="g-slot" data-drop="at:${i}" aria-label="${esc(tr("Put it at line {0}", i + 1))}"></button>`;
    const sol = st.sol.map((x, i) => slot(i) + `<div class="g-pl" style="--ind:${g.plain ? 0 : x.ind}">${chip(x.id, x.ind, i)}${g.plain ? "" : `<span class="g-indb" data-nodrag><button type="button" data-ind="${i}|-1" aria-label="${esc(tr("Indent less"))}" title="${esc(tr("Indent less"))}">⇤</button><button type="button" data-ind="${i}|1" aria-label="${esc(tr("Indent more"))}" title="${esc(tr("Indent more"))}">⇥</button></span>`}</div>`).join("") + slot(st.sol.length);
    return `<div class="g-pz${g.plain ? " plain" : ""}">
      <div class="g-col"><div class="eyebrow">${tr(g.plain ? "Steps to place" : "Lines to place")}</div><div class="g-tray" data-drop="tray" aria-label="${esc(tr("Back to the tray"))}">${st.tray.map((id) => chip(id)).join("") || `<span class="note">${tr("Every line is placed.")}</span>`}</div></div>
      <div class="g-col"><div class="eyebrow">${tr(g.plain ? "Your order" : "Your program")}</div><div class="g-sol" data-drop="end" aria-label="${esc(tr("At the end"))}">${sol}</div></div></div>
      <div class="g-row"><button type="button" class="btn primary" data-act="check">${tr("Check")}</button><button type="button" class="btn" data-act="hint">${tr("Hint")}</button><button type="button" class="btn" data-act="clear">${tr("Start again")}</button></div>`;
  },
  move(st, id, at, ind) {
    const from = st.sol.findIndex((x) => x.id === id), cur = from >= 0 ? st.sol[from] : null;
    if (from >= 0) { st.sol.splice(from, 1); if (from < at) at--; } else st.tray = st.tray.filter((x) => x !== id);
    st.sol.splice(Math.max(0, Math.min(at, st.sol.length)), 0, { id, ind: ind != null ? ind : cur ? cur.ind : 0 });
    st.marks = null;
  },
  wire(root, g, st, api, rr) {
    const self = this;
    const indAt = (info, el) => { if (g.plain || !info.ghost) return null; const sol = root.querySelector(".g-sol"); const left = sol.getBoundingClientRect().left + parseFloat(getComputedStyle(sol).paddingLeft || 0); return Math.max(0, Math.min(6, Math.round((info.ghost.left - left) / IND_PX))); };
    const d = dnd(root, {
      drop(id, place, info) {
        const k = place.dataset.drop;
        if (k === "tray") { const i = st.sol.findIndex((x) => x.id === id); if (i < 0) return true; st.sol.splice(i, 1); st.tray.push(id); st.marks = null; rr(); return true; }
        let at = st.sol.length;
        if (k.startsWith("at:")) at = +k.slice(3);
        else if (k.startsWith("on:")) { at = +k.slice(3); if (info.y != null) { const r = place.getBoundingClientRect(); if (info.y > r.top + r.height / 2) at++; } }
        self.move(st, id, at, indAt(info)); rr(); return true;
      },
      key(e) {   /* a placed line with focus: ← / → change its indent */
        const c = e.target.closest && e.target.closest(".g-sol [data-chip]"); if (!c || g.plain || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        const x = st.sol.find((s) => s.id === c.dataset.chip); x.ind = Math.max(0, Math.min(6, x.ind + (e.key === "ArrowRight" ? 1 : -1))); st.marks = null; rr(); const n = root.querySelector(`[data-chip="${x.id}"]`); if (n) n.focus(); e.preventDefault();
      }
    });
    root.querySelectorAll("[data-ind]").forEach((b) => b.onclick = () => { const [i, dl] = b.dataset.ind.split("|"); const x = st.sol[+i]; x.ind = Math.max(0, Math.min(6, x.ind + +dl)); st.marks = null; rr(); });
    root.querySelector('[data-act="clear"]').onclick = () => { Object.assign(st, self.init(g)); api.msg(""); rr(); };
    root.querySelector('[data-act="hint"]').onclick = () => {
      api.hint(); const k = self.group(g);
      const dis = st.sol.find((x) => x.id[0] === "d");
      if (dis) { const w = g.dis[+dis.id.slice(1)]; st.sol = st.sol.filter((x) => x !== dis); st.tray.push(dis.id); api.msg(`${tr("This line doesn't belong:")} ${code(w.c)}<br>${whyHtml(w)}`, "bad"); rr(); return; }
      let p = st.sol.findIndex((x, i) => { const j = +x.id.slice(1); return k[j] !== k[i] || (!g.plain && x.ind !== g.lines[i][1]); });
      if (p < 0) p = st.sol.length; if (p >= g.lines.length) return;
      const placed = new Set(st.sol.slice(0, p).map((x) => x.id));
      const want = g.lines.map((_, i) => i).find((i) => k[i] === k[p] && !placed.has("l" + i));
      self.move(st, "l" + want, p, g.lines[p][1]); api.msg(tr("Line {0} placed for you.", p + 1)); rr();
    };
    root.querySelector('[data-act="check"]').onclick = () => {
      if (st.tray.some((id) => id[0] === "l")) { api.msg(tr("Place every line first. Leave out the lines that don't belong.")); return; }
      const dis = st.sol.find((x) => x.id[0] === "d");
      if (dis) { api.bad(); const w = g.dis[+dis.id.slice(1)]; st.marks = st.sol.map((x) => (x.id[0] === "d" ? "no" : "")); api.msg(`${tr("One line doesn't belong:")} ${code(w.c)}<br>${whyHtml(w)}`, "bad"); rr(); bounce(api.q(".g-line.no")); return; }
      const k = self.group(g);
      st.marks = st.sol.map((x, i) => { const j = +x.id.slice(1); return k[j] !== k[i] ? "no" : !g.plain && x.ind !== g.lines[i][1] ? "ind" : "ok"; });
      if (self.ok(g, st.sol)) { rr(); api.msg(tr("Correct! That is the program."), "ok"); api.done(); return; }
      api.bad(); const n = st.marks.filter((m) => m !== "ok").length;
      api.msg(st.marks.includes("no") ? tr("{0} lines are in the wrong place (red). Amber = right place, wrong indent.", n) : tr("The order is right. Fix the indentation of the amber lines.", n), "bad"); rr();
    };
    d.refresh();
  },
  answer(g) { return `<pre class="g-code">${g.lines.map(([c, i]) => esc("    ".repeat(g.plain ? 0 : i) + c)).join("\n")}</pre>${(g.dis || []).map((w) => `<div class="g-dis">${tr("Not this line:")} ${code(w.c)} — ${T(w.why)}</div>`).join("")}`; }
};
TYPES.order = Object.assign({}, TYPES.parsons, { init(g) { g.plain = true; return TYPES.parsons.init(g); } });

/* ── Code Builder: fill the gaps. code has ⟦0⟧ ⟦1⟧… ans[i] = the token (or a list of tokens) for gap i, extra = wrong chips,
   wrong[token] = { why, ref, src } shown when that chip is dropped in the wrong gap. sim = a run of the finished code. ── */
TYPES.fill = {
  acc(g, i) { const a = g.ans[i]; return Array.isArray(a) ? a : [a]; },
  init(g) { const toks = g.ans.map((a) => (Array.isArray(a) ? a[0] : a)).concat(g.extra || []); return { chips: shuffle(toks.map((t, i) => ({ id: "c" + i, t }))), put: {}, sim: null }; },
  view(g, st) {
    const parts = g.code.split(/⟦(\d+)⟧/);
    const codeHtml = parts.map((p, i) => {
      if (i % 2 === 0) return esc(p);
      const b = +p, c = st.put[b] != null ? st.chips.find((x) => x.id === st.put[b]) : null;
      return c ? `<span class="g-blank full" data-chip-was="${c.id}">${esc(c.t)}</span>` : `<button type="button" class="g-blank" data-drop="b:${b}" aria-label="${esc(tr("Gap {0}", b + 1))}">${" ".repeat(3)}</button>`;
    }).join("");
    const used = new Set(Object.values(st.put));
    const tray = st.chips.filter((c) => !used.has(c.id));
    return `<pre class="g-code g-fillcode">${codeHtml}</pre>
      <div class="eyebrow">${tr("Chips")}</div><div class="g-tray g-tokens" data-drop="tray">${tray.map((c) => `<button type="button" class="g-chip g-tok" data-chip="${c.id}"><code>${esc(c.t)}</code></button>`).join("") || `<span class="note">${tr("All gaps filled.")}</span>`}</div>
      <div class="g-row"><button type="button" class="btn" data-act="hint">${tr("Hint")}</button></div>${st.sim ? `<div class="g-sim">${SIMS[g.sim.kind].view(g, st)}</div>` : ""}`;
  },
  wire(root, g, st, api, rr) {
    const self = this, n = g.ans.length;
    const finish = () => { if (Object.keys(st.put).length < n) return; if (g.sim && api.mode === "level") { st.sim = SIMS[g.sim.kind].init(g, st); rr(); api.msg(tr("All gaps right. Now run it."), "ok"); api.done(); } else { api.msg(tr("All gaps right."), "ok"); api.done(); } };
    dnd(root, {
      drop(id, place) {
        const k = place.dataset.drop; if (!k.startsWith("b:")) return true;
        const b = +k.slice(2), c = st.chips.find((x) => x.id === id);
        if (self.acc(g, b).includes(c.t)) { st.put[b] = id; api.msg(""); rr(); beep(true); pop(api.q(`[data-chip-was="${id}"]`)); finish(); return true; }
        api.bad(); beep(false);
        const w = g.wrong && g.wrong[c.t];
        const other = g.ans.some((_, j) => j !== b && st.put[j] == null && self.acc(g, j).includes(c.t));
        api.msg(w ? `${code(c.t)}: ${whyHtml(w)}` : other ? tr("Right chip, wrong gap.") : `${code(c.t)} ${tr("doesn't fit here.")}`, "bad");
        return false;
      }
    });
    root.querySelector('[data-act="hint"]').onclick = () => {
      const b = g.ans.findIndex((_, i) => st.put[i] == null); if (b < 0) return;
      const used = new Set(Object.values(st.put)), c = st.chips.find((x) => !used.has(x.id) && self.acc(g, b).includes(x.t)); if (!c) return;
      api.hint(); st.put[b] = c.id; rr(); finish();
    };
    if (st.sim) SIMS[g.sim.kind].wire(root, g, st, api, rr);
  },
  answer(g) { const parts = g.code.split(/⟦(\d+)⟧/); return `<pre class="g-code">${parts.map((p, i) => (i % 2 ? `<b class="g-ans">${esc(this.acc(g, +p)[0])}</b>` : esc(p))).join("")}</pre>`; }
};

/* Runs of a finished fill-the-gaps puzzle, on the Playground's models. */
const SIMS = {};
/* Permit Juggler: cars (threads) arrive at a car park guarded by new Semaphore(N), N = the number in gap 0. */
SIMS.sem = {
  init(g, st) { const n = +st.chips.find((c) => c.id === st.put[0]).t, S = M.semNew(n, true); S.T = Array.from({ length: g.sim.cars }, (_, i) => ({ id: "Car " + (i + 1), st: "out" })); S.T.forEach((t) => M.semAcquire(S, t)); S.log = [tr("{0} cars call acquire(): {1} get a space, the rest wait.", g.sim.cars, Math.min(n, g.sim.cars))]; S.leak = 0; return S; },
  view(g, st) {
    const S = st.sim, inside = S.T.filter((t) => t.st === "in").length, card = (t) => `<span class="tcard tc-${t.st}">${esc(t.id)}<small>${t.st === "in" ? tr("parked") : t.st === "wait" ? "WAITING" : tr("gone")}</small></span>`;
    return `<div class="semgrid"><div><div class="eyebrow">${tr("waiting in acquire()")}</div><div class="pile q">${S.q.map((id) => card(S.T.find((t) => t.id === id))).join("") || `<span class="note">${tr("empty")}</span>`}</div></div>
      <div><div class="eyebrow">${tr("parked (holding a permit)")}</div><div class="pile in">${S.T.filter((t) => t.st === "in").map(card).join("")}</div></div>
      <div><div class="eyebrow">${tr("left")}</div><div class="pile">${S.T.filter((t) => t.st === "out").map(card).join("")}</div></div></div>
      <div class="kv big2"><span>availablePermits() = <b>${S.permits}</b></span><span>${tr("parked")} = <b>${inside}</b> / ${S.n}</span></div>
      ${inside > S.n ? `<div class="verdict bad">${tr("{0} cars are parked in a car park with {1} spaces: the extra release() made a permit out of nothing.", inside, S.n)}</div>` : ""}
      <div class="log">${S.log.slice().reverse().map((l) => `<div>${l}</div>`).join("")}</div>
      <div class="g-row"><button type="button" class="btn" data-sim="leave">${tr("A car leaves: release()")}</button><button type="button" class="btn" data-sim="leak">${tr("Bug: release() with no acquire()")}</button></div>`;
  },
  wire(root, g, st, api, rr) {
    const S = st.sim;
    const q = (a) => root.querySelector(`[data-sim="${a}"]`);
    q("leave").onclick = () => { const t = S.T.find((x) => x.st === "in"); if (!t) return; t.st = "out"; const w = M.semRelease(S, S.T); S.log.push(tr("{0} leaves and calls release().", t.id) + (w.length ? " " + tr("{0} wakes and parks.", w.map((x) => x.id).join(", ")) : "")); rr(); };
    q("leak").onclick = () => { const w = M.semRelease(S, S.T); S.leak++; S.log.push(`<span class="err">${tr("release() without acquire(): permits go up by one.")}</span>` + (w.length ? " " + tr("{0} wakes and parks.", w.map((x) => x.id).join(", ")) : "")); rr(); };
  }
};
/* Signal: new Semaphore(N), the signaller calls release() before the waiter reaches acquire(). */
SIMS.signal = {
  init(g, st) { const n = +st.chips.find((c) => c.id === st.put[0]).t, S = M.semNew(n, true); S.T = [{ id: "waiter", st: "out" }]; S.step = 0; S.log = [`<code>new Semaphore(${n})</code> → availablePermits = ${n}`]; return S; },
  view(g, st) {
    const S = st.sim;
    return `<div class="log">${S.log.map((l) => `<div>${l}</div>`).join("")}</div>${S.step >= 2 ? `<div class="verdict ok">${tr("The signal was remembered: release() came first, and acquire() still passed straight through.")}</div>` : ""}
      <div class="g-row">${S.step === 0 ? `<button type="button" class="btn primary" data-sim="sig">${tr("Signaller: release()")}</button>` : S.step === 1 ? `<button type="button" class="btn primary" data-sim="wait">${tr("Waiter (later): acquire()")}</button>` : ""}</div>`;
  },
  wire(root, g, st, api, rr) {
    const S = st.sim, b = (a) => root.querySelector(`[data-sim="${a}"]`);
    if (b("sig")) b("sig").onclick = () => { M.semRelease(S, S.T); S.log.push(tr("The event happens first: release() → permits = {0}", S.permits)); S.step = 1; rr(); };
    if (b("wait")) b("wait").onclick = () => { const r = M.semAcquire(S, S.T[0]); S.log.push(r === "in" ? tr("acquire() finds a permit and passes at once (permits = {0})", S.permits) : tr("acquire() finds no permit and waits")); S.step = 2; rr(); };
  }
};
/* Deadlock Escape: five philosophers all pick up their first fork at the same moment, then reach for the second.
   Your code (lower-numbered fork first, CP_MODELS.forkPair "order") runs first; then compare with "left fork first"
   (deadlock) and with tryLock(timeout) and back-off. */
SIMS.dead = {
  init() { return this.run("order"); },
  run(rule) {
    const N = 5, S = { rule, fork: Array(N).fill(-1), P: Array.from({ length: N }, () => ({ st: "hungry", wait: 0, meals: 0 })), log: [], dead: false };
    const take = (f, i) => (S.fork[f] < 0 ? ((S.fork[f] = i), true) : false);
    for (let i = 0; i < N; i++) { const [a] = M.forkPair(i, N, rule); if (take(a, i)) { S.P[i].st = "has1"; S.log.push(`P${i} ${tr("takes")} f${a}`); } }
    for (let round = 0; round < 40 && S.P.some((p) => p.meals === 0); round++) {
      for (let i = 0; i < N; i++) {
        const p = S.P[i], [a, b] = M.forkPair(i, N, rule);
        if (p.st === "hungry" && p.wait < 0) p.wait++;   /* backing off after a tryLock timeout */
        else if (p.st === "hungry" && take(a, i)) { p.st = "has1"; p.wait = 0; S.log.push(`P${i} ${tr("takes")} f${a}`); }
        else if (p.st === "has1") {
          if (take(b, i)) { p.st = "eat"; S.log.push(`P${i} ${tr("takes")} f${b} ${tr("and eats")}`); }
          else if (rule === "try" && ++p.wait > 1 + i) { S.fork[a] = -1; p.st = "hungry"; p.wait = -3 - i; S.log.push(`P${i}: tryLock(f${b}) ${tr("timed out → puts f{0} back and backs off", a)}`); }
        } else if (p.st === "eat") { S.fork[a] = S.fork[b] = -1; p.meals++; p.st = "done"; }
      }
      if (rule !== "try" && S.P.every((p) => p.st === "has1") && S.fork.every((o) => o >= 0)) { S.dead = true; S.log.push(`<span class="err">${tr("Deadlock detected")}</span>`); break; }
    }
    return S;
  },
  svg(S) {
    const N = 5, cx = 150, cy = 130, R = 96;
    let s = `<svg viewBox="0 0 300 260" width="300" style="max-width:100%;height:auto" role="img" aria-label="${esc(tr("Round table with five philosophers"))}"><circle class="table" cx="${cx}" cy="${cy}" r="62"/>`;
    for (let f = 0; f < N; f++) { const a = (f + 0.5) / N * 2 * Math.PI - Math.PI / 2, o = S.fork[f]; let x = cx + Math.cos(a) * 56, y = cy + Math.sin(a) * 56;
      if (o >= 0) { const pa = o / N * 2 * Math.PI - Math.PI / 2; x = (x + cx + Math.cos(pa) * R) / 2; y = (y + cy + Math.sin(pa) * R) / 2; }
      s += `<g class="fork${o >= 0 ? " held" : ""}"><line x1="${x}" y1="${y - 12}" x2="${x}" y2="${y + 12}" transform="rotate(${a * 180 / Math.PI + 90} ${x} ${y})"/><text class="tm" x="${x}" y="${y + 4}" dx="9">f${f}</text></g>`; }
    S.P.forEach((p, i) => { const a = i / N * 2 * Math.PI - Math.PI / 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, c = p.meals ? "eat" : p.st === "has1" ? "has1" : "hungry";
      s += `<circle class="phil phil-${c}" cx="${x}" cy="${y}" r="22"/><text class="tx" x="${x}" y="${y + 1}" text-anchor="middle" font-weight="700">P${i}</text><text class="tm" x="${x}" y="${y + 14}" text-anchor="middle">${p.meals ? tr("ate") : p.st === "has1" ? tr("1 fork") : tr("hungry")}</text>`; });
    return s + "</svg>";
  },
  view(g, st) {
    const S = st.sim, NAME = { order: tr("Your code: lower-numbered fork first"), naive: tr("Everyone takes the left fork first"), try: tr("Left fork first, then tryLock(timeout) and back off") };
    const b = (r) => `<button type="button" class="btn${S.rule === r ? " primary" : ""}" data-run="${r}" aria-pressed="${S.rule === r}">${NAME[r]}</button>`;
    return `<div class="g-row">${b("order")}${b("naive")}${b("try")}</div>
      <div class="dining"><div>${this.svg(S)}</div><div>${S.dead ? `<div class="verdict bad">${tr("DEADLOCK: every philosopher holds one fork and waits for the next. Circular wait, nobody can move.")}</div>` : S.P.every((p) => p.meals) ? `<div class="verdict ok">${tr(S.rule === "try" ? "Everyone ate: a philosopher who timed out put the fork back, which broke the circle." : "Everyone ate: the circle of waiting never closed.")}</div>` : `<div class="verdict">${tr("Not everyone has eaten yet.")}</div>`}<div class="log">${S.log.slice(-10).reverse().map((l) => `<div>${l}</div>`).join("")}</div></div></div>`;
  },
  wire(root, g, st, api, rr) {
    root.querySelectorAll("[data-run]").forEach((x) => x.onclick = () => { st.sim = this.run(x.dataset.run); rr(); });
  }
};

/* ── Interleaving Puzzle (Weeks 2–3): build a schedule of A and B steps on CP_MODELS.raceStep to hit a goal,
   then switch on synchronized and see the goal can't be reached. n = increments per thread, goal = final count. ── */
const STEP_NAME = ["read", "add", "write"];
TYPES.interleave = {
  init(g) { return { seq: [], phase: 1, out: null }; },
  sim(g, seq, sync) { const S = M.raceNew(g.n, sync), rows = []; seq.forEach((k) => { const pc = S.T[k].pc; const ev = M.raceStep(S, k); rows.push({ k, pc, ev }); }); return { S, rows }; },
  view(g, st) {
    const sync = st.phase === 2, { S, rows } = this.sim(g, st.seq, sync), done = S.T.A.n >= g.n && S.T.B.n >= g.n;
    const lbl = (k) => { const t = S.T[k]; return t.n >= g.n ? tr("finished") : (sync && t.pc === 0 && S.owner && S.owner !== k ? tr("lock") + " → " : "") + STEP_NAME[t.pc]; };
    const src = ["A", "B"].map((k) => `<button type="button" class="g-chip g-thr g-thr${k}" data-chip="${k}"${S.T[k].n >= g.n || done ? " disabled" : ""}><b>${k}</b> ${tr("next")}: ${esc(lbl(k))}</button>`).join("");
    const cell = (r) => { const e = r.ev.find((x) => x.e !== "acquire" && x.e !== "release"); return `<li class="g-step g-thr${r.k}${e && e.e === "blocked" ? " blk" : ""}"><b>${r.k}</b> ${e ? (e.e === "blocked" ? "BLOCKED" : e.e === "read" ? tr("read") + " " + e.v : e.e === "add" ? "tmp = " + e.v : e.e === "write" ? tr("write") + " " + e.v : e.e) : ""}${r.ev.some((x) => x.e === "acquire") ? " 🔒" : ""}${r.ev.some((x) => x.e === "release") ? " 🔓" : ""}</li>`; };
    return `<div class="g-ilv">
      <div class="g-col"><div class="eyebrow">${tr("Threads (drag or tap the next step)")}</div><div class="g-tray">${src}</div>
        <pre class="lines">${sync ? "synchronized (this) {\n" : ""}${["int tmp = count;   // read", "tmp = tmp + 1;     // add", "count = tmp;       // write"].map((l) => (sync ? "  " : "") + esc(l)).join("\n")}${sync ? "\n}" : ""}</pre></div>
      <div class="g-col"><div class="eyebrow">${tr("Timeline")}</div><ol class="g-tl" data-drop="tl" aria-label="${esc(tr("Add to the timeline"))}">${rows.map(cell).join("") || `<li class="note">${tr("Empty: add the first step")}</li>`}</ol>
        <div class="shared"><div class="eyebrow">${tr("shared memory")}</div><div class="big">count = ${S.count}</div>${sync ? `<div class="kv"><span>${tr("lock held by")}: <b>${S.owner || "–"}</b></span></div>` : ""}</div></div></div>
      <div class="g-row"><button type="button" class="btn" data-act="undo"${st.seq.length ? "" : " disabled"}>${tr("Undo")}</button><button type="button" class="btn" data-act="clear">${tr("Start again")}</button><button type="button" class="btn" data-act="hint">${tr("Hint")}</button>${st.phase === 1 && st.ready2 ? `<button type="button" class="btn primary" data-act="phase2">${tr("Now try it with synchronized")} →</button>` : ""}</div>`;
  },
  wire(root, g, st, api, rr) {
    const self = this;
    const check = () => {
      const { S } = self.sim(g, st.seq, st.phase === 2);
      if (!(S.T.A.n >= g.n && S.T.B.n >= g.n)) return;
      if (st.phase === 1) {
        if (S.count === g.goal) {
          api.msg(tr("Goal reached: count = {0}. An update was lost because both threads read before either wrote.", S.count), "ok"); beep(true);
          if (api.mode === "level") { st.ready2 = true; rr(); } else api.done();
        } else { api.bad(); beep(false); api.msg(tr("count ended at {0}, not {1}. Undo or start again and try another order.", S.count, g.goal), "bad"); }
      } else { api.msg(tr("count = {0} whatever the order: with synchronized the read, add and write run as one unit, so the lost update is impossible.", S.count), "ok"); api.done(); }
    };
    const add = (k) => { const { S } = self.sim(g, st.seq, st.phase === 2); if (S.T[k].n >= g.n) return false; st.seq.push(k); rr(); check(); return true; };
    dnd(root, { drop(id, place) { if (place.dataset.drop !== "tl") return true; return add(id); } });
    root.querySelector('[data-act="undo"]').onclick = () => { st.seq.pop(); st.ready2 = false; api.msg(""); rr(); };
    root.querySelector('[data-act="clear"]').onclick = () => { st.seq = []; st.ready2 = false; api.msg(""); rr(); };
    root.querySelector('[data-act="hint"]').onclick = () => { api.hint(); api.msg(st.phase === 1 ? tr("Let both threads read before either of them writes.") : tr("Try any order: a BLOCKED step does nothing until the lock is free.")); };
    const p2 = root.querySelector('[data-act="phase2"]'); if (p2) p2.onclick = () => { st.phase = 2; st.seq = []; st.ready2 = false; rr(); api.msg(tr("Now «synchronized» is ticked. Try to reach count = {0} again.", g.goal)); };
  },
  answer(g) { const seq = g.n === 1 ? "A B A A B B" : "A B A A B B A B A A B B"; return `<p>${tr("One schedule that loses updates:")} <code>${seq}</code> — ${tr("both read the same value, then both write.")}</p><p>${tr("With synchronized, B is BLOCKED until A has written, so count always ends at {0}.", 2 * g.n)}</p>`; }
};

/* ── State Router (Week 3): drag the thread to the state an event sends it to. Answers come from CP_MODELS.lifeNext. ── */
const STATES = ["NEW", "RUNNABLE", "BLOCKED", "WAITING", "TIMED_WAITING", "TERMINATED"];
TYPES.state = {
  init(g) { return { r: 0, ok: false, tried: [] }; },
  view(g, st) {
    const R = g.rounds[st.r], nx = M.lifeNext(R.from, R.ev);
    const zone = (s) => { const [x, y] = STATE_POS[s]; return `<button type="button" class="g-zone${st.tried.includes(s) ? " no" : ""}${st.ok && nx.to === s && !nx.bad ? " ok" : ""}" data-drop="${s}" style="left:${x / 7.2}%;top:${y / 3.4}%;width:${140 / 7.2}%;height:${40 / 3.4}%" aria-label="${s}"></button>`; };
    return `<div class="g-ev"><span class="eyebrow">${tr("Round {0} of {1}", st.r + 1, g.rounds.length)}</span><p>${tr("The thread is in {0}. Then:", `<span class="st st-${R.from}">${R.from}</span>`)} ${code(R.ev)}</p></div>
      <div class="g-tray g-toktray">${st.ok ? "" : `<button type="button" class="g-chip g-thread" data-chip="t">🧵 ${tr("thread")}</button>`}<span class="note">${tr("Drag the thread to its next state.")}</span></div>
      <div class="g-states">${statesSvg(st.ok ? (nx.bad ? R.from : nx.to) : R.from, "gs" + st.r)}<div class="g-zones">${STATES.map(zone).join("")}</div></div>
      <button type="button" class="g-exc${st.tried.includes("EXC") ? " no" : ""}${st.ok && nx.bad ? " ok" : ""}" data-drop="EXC">💥 ${tr("Exception: the state doesn't change")} <small>${tr("drop here if the call throws")}</small></button>
      ${st.ok && st.r + 1 < g.rounds.length ? `<div class="g-row g-row-end"><button type="button" class="btn primary" data-act="next">${tr("Next round")}</button></div>` : ""}`;
  },
  wire(root, g, st, api, rr) {
    dnd(root, {
      drop(id, place) {
        const R = g.rounds[st.r], nx = M.lifeNext(R.from, R.ev), want = nx.bad ? "EXC" : nx.to, got = place.dataset.drop;
        if (got === want) { st.ok = true; rr(); beep(true); pop(api.q(".g-zone.ok, .g-exc.ok")); api.msg(`${code(R.ev)}: ${tr(nx.why)}` + refNote(R.ref, R.src), "ok"); if (st.r + 1 >= g.rounds.length) api.done(); return true; }
        if (!st.tried.includes(got)) st.tried.push(got); api.bad(st.r); beep(false); rr();
        const no = got === "EXC" ? tr("an exception") : got;
        if (want === "EXC") api.msg(tr("Not {0}. Can {1} even work on a thread that is {2}?", no, code(R.ev), R.from) + (st.tried.length >= 2 ? " " + tr("If the call throws, drop the thread on the 💥 box: the state stays the same.") : ""), "bad");
        else api.msg(tr("Not {0}. What is the thread waiting for, if anything?", no), "bad");
        return false;
      }
    });
    const nb = root.querySelector('[data-act="next"]'); if (nb) nb.onclick = () => { st.r++; st.ok = false; st.tried = []; api.msg(""); rr(); };
  },
  answer(g) { return `<ul class="g-alist">${g.rounds.map((R) => { const nx = M.lifeNext(R.from, R.ev); return `<li><span class="st st-${R.from}">${R.from}</span> + ${code(R.ev)} → ${nx.bad ? "<b>IllegalThreadStateException</b>" : `<span class="st st-${nx.to}">${nx.to}</span>`} <span class="g-src">${srcBtn(R.src)}</span></li>`; }).join("")}</ul>`; }
};

/* ── Pool Predictor (Weeks 6–8): before the run, drag each submitted task to where a ThreadPoolExecutor puts it.
   Tasks never finish during the round, so the answer is CP_MODELS.poolSubmit in submission order. ── */
const POL_SAY = { Abort: "throws RejectedExecutionException", CallerRuns: "the caller runs it itself", Discard: "silently dropped", DiscardOldest: "drops the oldest queued task" };
TYPES.pool = {
  init(g) { return { r: 0, put: [], play: null }; },
  plan(R) { const S = M.poolNew({ core: R.core, max: R.max, q: R.q === "inf" ? Infinity : R.q, dur: 1e9, pol: R.pol }); return Array.from({ length: R.n }, (_, i) => { const x = M.poolSubmit(S, i + 1); return { kind: x.kind === "idle" ? "core" : x.kind, old: x.old }; }); },
  bins(R) { return [["core", tr("core thread")], ["queue", R.q === "inf" ? tr("queue (unbounded)") : tr("queue ({0} slots)", R.q)], ["extra", tr("extra thread (up to max)")], ["reject", `${R.pol}Policy: ${tr(POL_SAY[R.pol])}`]]; },
  view(g, st) {
    const R = g.rounds[st.r], k = st.put.length, all = k >= R.n;
    const qs = R.q === "inf" ? "new LinkedBlockingQueue<>()" : `new ArrayBlockingQueue<>(${R.q})`;
    const bins = this.bins(R).map(([b, l]) => `<div class="g-bin" data-drop="${b}" role="button" tabindex="0" aria-label="${esc(l)}"><b>${l}</b><div class="slots">${st.put.map((p, i) => (p === b ? `<span class="slot full">${i + 1}</span>` : "")).join("")}</div></div>`).join("");
    return `<pre class="g-code">${esc(`new ThreadPoolExecutor(${R.core}, ${R.max}, 10, TimeUnit.SECONDS,\n    ${qs},\n    new ThreadPoolExecutor.${R.pol}Policy());`)}</pre>
      <p class="g-prompt">${tr("{0} slow tasks are submitted one after another, and none finishes yet. Where does each go?", R.n)}</p>
      <div class="g-tray">${all ? "" : `<button type="button" class="g-chip g-task" data-chip="t${k + 1}">${tr("task {0}", k + 1)}</button>`}<span class="note">${all ? tr("Every task placed.") : tr("{0} more to place", R.n - k)}</span></div>
      <div class="g-bins">${bins}</div>
      ${all ? `<div class="g-play">${st.play ? this.playView(R, st) : ""}</div><div class="g-row${st.play ? " g-row-end" : ""}">${st.play ? (st.r + 1 < g.rounds.length ? `<button type="button" class="btn primary" data-act="next">${tr("Next round")}</button>` : "") : `<button type="button" class="btn primary" data-act="run">${tr("Run it")}</button>`}</div>` : ""}`;
  },
  playView(R, st) {
    const P = st.play;
    return `<div class="poolview"><div><div class="eyebrow">${tr("worker threads")}</div><div class="workers">${P.S.W.map((w, i) => `<div class="wk busy${i >= R.core ? " xtra" : ""}"><b>${w.name}</b><span>task ${w.task}</span><small>${i >= R.core ? tr("extra") : "core"}</small></div>`).join("") || `<span class="note">${tr("no threads yet")}</span>`}</div></div>
      <div><div class="eyebrow">${tr("queue")}</div><div class="slots q">${P.S.Q.map((t) => `<span class="slot full">${t}</span>`).join("")}</div></div>
      <div><div class="eyebrow">${tr("rejected / caller")}</div><div class="slots">${P.S.lost.map((t) => `<span class="slot more">${t}</span>`).join("")}${P.S.caller ? `<span class="slot full">${P.S.caller.task}</span>` : ""}</div></div></div>`;
  },
  wire(root, g, st, api, rr) {
    const R = g.rounds[st.r], plan = this.plan(R);
    dnd(root, {
      drop(id, place) {
        const i = st.put.length, want = plan[i].kind, got = place.dataset.drop;
        if (got === want) { st.put.push(got); rr(); beep(true);
          api.msg(want === "core" ? tr("Fewer than core threads exist, so a new core thread starts.") : want === "queue" ? tr("Core threads are busy and the queue has room.") : want === "extra" ? tr("The queue is full and threads < max, so an extra thread is made.") : plan[i].old != null ? tr("Queue full and max threads busy: task {0}, the oldest in the queue, is dropped to make room.", plan[i].old) : tr("Queue full and max threads busy: the rejection policy decides."), "ok"); return true; }
        api.bad(st.r); beep(false); api.msg(tr("Not there. The order is: core threads → queue → extra threads → reject."), "bad"); return false;
      }
    });
    const run = root.querySelector('[data-act="run"]');
    if (run) run.onclick = () => {
      const S = M.poolNew({ core: R.core, max: R.max, q: R.q === "inf" ? Infinity : R.q, dur: 1e9, pol: R.pol }); st.play = { S, i: 0 }; rr(); if (st.r + 1 >= g.rounds.length) api.done();
      const stepIt = () => { if (!st.play || st.play.S !== S) return; if (st.play.i >= R.n) { rr(); return; } M.poolSubmit(S, ++st.play.i); rr(); setTimeout(stepIt, RM() ? 0 : 420); };
      if (RM()) { while (st.play.i < R.n) M.poolSubmit(S, ++st.play.i); rr(); } else setTimeout(stepIt, 300);
    };
    const nx = root.querySelector('[data-act="next"]'); if (nx) nx.onclick = () => { st.r++; st.put = []; st.play = null; api.msg(""); rr(); };
  },
  answer(g) { return g.rounds.map((R) => { const plan = this.plan(R), names = this.bins(R); return `<p><code>core ${R.core}, max ${R.max}, ${R.q === "inf" ? "unbounded queue" : "queue " + R.q}, ${R.pol}Policy</code> ${srcBtn(R.src)}</p><ol class="g-alist">${plan.map((p) => `<li>${names.find(([b]) => b === p.kind)[1]}${p.old != null ? " (" + tr("drops task {0}", p.old) + ")" : ""}</li>`).join("")}</ol>`; }).join(""); }
};

/* ── Pick the Tool / sort the cards: drag each scenario card onto the right bin. bins: names (code when code: true),
   cards: { t, a: bin index, ref, src, why }. ── */
TYPES.pick = {
  init(g) { return { order: shuffle(g.cards.map((_, i) => i)), k: 0, done: [], tried: [], show: null }; },
  res(g, ci) { const c = g.cards[ci]; return `${T(c.t)} → ${g.code ? code(g.bins[c.a]) : `<b>${T(g.bins[c.a])}</b>`}${c.why ? `<span class="g-why">${T(c.why)}</span>` : ""}${c.src ? ` <span class="g-src">${srcBtn(c.src)}</span>` : ""}`; },
  view(g, st) {
    const c = st.k < st.order.length ? g.cards[st.order[st.k]] : null, n = g.cards.length;
    const bins = g.bins.map((b, i) => `<div class="g-bin${st.tried.includes(i) ? " no" : ""}${st.show != null && g.cards[st.show].a === i ? " hit" : ""}" data-drop="${i}" role="button" tabindex="0" aria-label="${esc(tr(b))}"><b>${g.code ? code(b) : T(b)}</b><span class="g-binn">${st.done.filter((d) => g.cards[d].a === i).length || ""}</span></div>`).join("");
    /* after a right answer the card stays, with its reason, until "Next card" */
    const tray = st.show != null
      ? `<div class="g-card g-card-ok" role="status"><span class="eyebrow">${tr("Card {0} of {1}", st.done.length, n)} · ✓</span>${this.res(g, st.show)}</div>`
      : c ? `<button type="button" class="g-chip g-card" data-chip="k${st.k}"><span class="eyebrow">${tr("Card {0} of {1}", st.k + 1, n)}</span>${T(c.t)}</button>` : `<span class="note">${tr("All cards sorted.")}</span>`;
    const more = st.show != null && st.k < st.order.length;
    const past = st.done.filter((d) => d !== st.show);
    return `${g.prompt ? `<p class="g-prompt">${T(g.prompt)}</p>` : ""}<div class="g-tray g-cardtray">${tray}</div>
      ${more ? `<div class="g-row g-center"><button type="button" class="btn primary" data-act="card">${tr("Next card")} →</button></div>` : ""}
      <div class="g-bins g-pickbins">${bins}</div>
      ${past.length ? `<details class="g-sorted"><summary>${tr("Sorted so far")} (${past.length})</summary><ul class="g-alist">${past.map((d) => `<li>${this.res(g, d)}</li>`).join("")}</ul></details>` : ""}`;
  },
  wire(root, g, st, api, rr) {
    dnd(root, {
      drop(id, place) {
        if (st.show != null) return false;
        const ci = st.order[st.k], c = g.cards[ci], b = +place.dataset.drop;
        if (b === c.a) { st.done.push(ci); st.k++; st.tried = []; st.show = ci; api.msg(""); rr(); beep(true); pop(api.q(".g-card-ok")); if (st.k >= st.order.length) api.done(); return true; }
        if (!st.tried.includes(b)) st.tried.push(b); api.bad(ci); beep(false); rr();
        api.msg(st.tried.length > 1 && c.ref ? tr("Not that one. A clue from the lesson:") + refNote(c.ref, c.src) : tr("Not that one."), "bad"); return false;
      }
    });
    const nc = root.querySelector('[data-act="card"]'); if (nc) nc.onclick = () => { st.show = null; api.msg(""); rr(); const ch = api.q("[data-chip]"); if (ch) ch.focus({ preventScroll: true }); };
  },
  answer(g) { return `<ul class="g-alist">${g.cards.map((c) => `<li>${T(c.t)} → ${g.code ? code(g.bins[c.a]) : `<b>${T(g.bins[c.a])}</b>`} ${c.src ? `<span class="g-src">${srcBtn(c.src)}</span>` : ""}</li>`).join("")}</ul>`; }
};
TYPES.bug = {
  lines(g) { if (g.lines) return g.lines; const m = CODE[g.code]; return g.chunks.map((j) => m.chunks[j].c).join("\n").split("\n"); },
  init(g) { return { stage: 0, tried: [], fix: g.fixes ? shuffle(g.fixes.map((_, i) => i)) : null, picked: [] }; },
  view(g, st) {
    const L = this.lines(g), at = [].concat(g.at);
    const list = L.map((l, i) => `<button type="button" class="g-cl${st.tried.includes(i) ? " no" : ""}${st.stage > 0 && at.includes(i) ? " ok" : ""}" data-line="${i}"${st.stage > 0 ? " disabled" : ""}><span class="g-ln">${i + 1}</span><code>${esc(l) || " "}</code></button>`).join("");
    const opts = st.stage >= 1 && g.fixes ? `<p class="g-prompt">${tr("Which fix is right?")}</p><div class="opts">${st.fix.map((f, n) => `<button type="button" class="opt${st.picked.includes(f) ? (f === 0 ? " right" : " wrong") : ""}${st.stage === 2 && f !== 0 && !st.picked.includes(f) ? " dim" : ""}" data-fix="${f}"${st.stage === 2 ? " disabled" : ""}><span class="k">${"ABC"[n]}</span><span class="ot">${T(g.fixes[f])}</span></button>`).join("")}</div>` : "";
    const fin = st.stage === 2 || (st.stage === 1 && !g.fixes);
    const note = fin && g.note ? `<div class="g-ref">${mdl(CODE[g.note[0]].chunks[g.note[1]].n)}<div class="g-refrow">${srcBtns(CODE[g.note[0]].chunks[g.note[1]].src)}</div></div>` : "";
    return `<p class="g-prompt">${T(g.prompt || "Tap the line with the bug.")}</p>${g.code != null ? `<div class="eyebrow">${esc(CODE[g.code].name)}</div>` : ""}<div class="g-listing">${list}</div>${opts}${note}`;
  },
  wire(root, g, st, api, rr) {
    const at = [].concat(g.at);
    root.querySelectorAll("[data-line]").forEach((b) => b.onclick = () => {
      const i = +b.dataset.line;
      if (at.includes(i)) { st.stage = 1; rr(); beep(true); api.msg(g.fixes ? tr("Yes, that line.") : `${tr("Yes, that line.")} ${g.why ? T(g.why) : ""}`, "ok"); if (!g.fixes) api.done(); return; }
      if (!st.tried.includes(i)) st.tried.push(i); api.bad(); beep(false); rr(); bounce(api.q(`[data-line="${i}"]`)); api.msg(tr("Not that line."), "bad");
    });
    root.querySelectorAll("[data-fix]").forEach((b) => b.onclick = () => {
      const f = +b.dataset.fix; if (!st.picked.includes(f)) st.picked.push(f);
      if (f === 0) { st.stage = 2; rr(); beep(true); api.msg(tr("Right fix."), "ok"); api.done(); return; }
      api.bad(); beep(false); rr(); api.msg(tr("That doesn't fix it."), "bad");
    });
    const go = root.querySelector('[data-act="go"]'); if (go) go.onclick = () => api.done();
  },
  answer(g) { const L = this.lines(g), at = [].concat(g.at); return `<pre class="g-code">${L.map((l, i) => (at.includes(i) ? `<b class="g-ans">${esc(l)}</b>` : esc(l))).join("\n")}</pre>${g.fixes ? `<p>${tr("Fix:")} ${T(g.fixes[0])}</p>` : ""}`; }
};
const srcBtns = (s) => String(s || "").split(/\s+/).filter(Boolean).map((r) => srcBtn(r)).join("");

/* ═════════ Running a game inside a level, a boss round or the Got wrong replay ═════════ */
let view = { s: "map" }, rootEl = null, timer = null;
const W = () => rootEl;
function stopTimer() { clearInterval(timer); timer = null; }

/* One playable item: the game spec, its state, and its mistakes. A boss or replay item may be one round of a game. */
function makeItem(lv, gi, r) {
  let g = lv.games[gi];
  if (r >= 0) { g = Object.assign({}, g); if (g.rounds) g.rounds = [g.rounds[r]]; if (g.cards) g.cards = [g.cards[r]]; }
  return { lv: lv.id, gi, r, g, st: TYPES[g.type].init(g), bad: 0, hints: 0, msg: "", msgCls: "", over: false };
}
/* Mount item it into el. onDone runs when it is solved. mode: level | boss | wrong */
function mountItem(el, it, mode, onDone, onBad) {
  const type = TYPES[it.g.type];
  const box = document.createElement("div"); box.className = "g-game g-" + it.g.type + (it.over ? " is-done" : ""); el.replaceChildren(box);
  const api = {
    mode,
    q: (sel) => box.querySelector(sel),   /* the screen as it is now (a redraw replaces the elements a game wired) */
    bad(r) { if (it.over) return; it.bad++; addWrong({ lv: it.lv, gi: it.gi, r: it.r >= 0 ? it.r : r != null && (it.g.rounds || it.g.cards) ? r : -1 }); if (onBad) onBad(); },
    hint() { it.hints++; },
    done() { if (it.over) return; it.over = true; box.classList.add("is-done"); onDone(); },
    msg(h, c) { it.msg = h; it.msgCls = c || ""; const m = box.querySelector(".g-msg"); if (m) { m.innerHTML = h; m.className = "g-msg" + (c ? " " + c : ""); } }
  };
  const rr = () => {
    const focusKey = document.activeElement && box.contains(document.activeElement) ? (document.activeElement.dataset.chip ? "[data-chip=\"" + document.activeElement.dataset.chip + "\"]" : document.activeElement.dataset.drop ? "[data-drop=\"" + document.activeElement.dataset.drop + "\"]" : null) : null;
    const g = it.g;
    box.innerHTML = `${g.prompt && g.type !== "pick" && g.type !== "bug" ? `<p class="g-prompt">${T(g.prompt)}</p>` : ""}<div class="g-live sr" aria-live="polite"></div>${type.view(g, it.st, api)}<div class="g-msg${it.msgCls ? " " + it.msgCls : ""}" aria-live="polite">${it.msg}</div>`;
    const inner = document.createElement("div"); inner.className = "g-wire"; while (box.firstChild) inner.appendChild(box.firstChild); box.appendChild(inner);
    type.wire(inner, g, it.st, api, rr);
    if (focusKey) { const f = box.querySelector(focusKey); if (f) f.focus({ preventScroll: true }); }
  };
  rr();
}
/* The screen you're on (level, card, game and its moves, boss round, 3D scene and step) is kept in sessionStorage,
   so a refresh or "Refresh" for a new version brings you back to it. A new visit (a new browser tab) starts at the map. */
const VKEY = "cp:game-view";
function saveView() { try { sessionStorage.setItem(VKEY, JSON.stringify(view, (k, x) => (k === "dir" ? undefined : x === Infinity ? "Infinity" : x))); } catch (e) {} }
function loadView() {
  let v = null; try { v = JSON.parse(sessionStorage.getItem(VKEY) || "null", (k, x) => (x === "Infinity" ? Infinity : x)); } catch (e) {}
  if (!v || !v.s) return;
  const okItems = (a) => Array.isArray(a) && a.length && a.every((it) => it && it.g && TYPES[it.g.type] && it.st && LV[it.lv]);
  if (v.s === "level" && LV[v.id] && okItems(v.items) && ["learn", "play", "review"].includes(v.phase)) view = v;
  else if (v.s === "run" && okItems(v.items)) view = v;
  else if (v.s === "walk" && (v.kind === "build" ? BUILDS : WALKS)[v.wk]) view = v;
}
let restored = false;
addEventListener("pagehide", saveView);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveView(); });
/* re-render the current screen (language switch, returning to the tab) */
function render(el) {
  if (el) rootEl = el; if (!rootEl) return;
  if (!restored) { restored = true; loadView(); }
  try { ({ map: renderMap, level: renderLevel, run: renderRun, walk: renderWalk })[view.s](); }
  catch (e) { if (view.s === "map") throw e; view = { s: "map" }; renderMap(); }   // a saved screen that no longer fits the data
  saveView();
}
function stop() { stopTimer(); stopWalk(); }
function go(v) { stopTimer(); stopWalk(); if (view.s !== "map" && v.s === "map") lastLv = view.s === "run" ? (view.kind === "boss" ? view.wk : null) : view.id; view = v; scrollTo({ top: 0 }); render(); }

/* ── Walk it in 3D (game3d.js + vendor/three, loaded only when opened) ── */
/* Code in the 3D games' text (titles, steps, messages) goes into <code> on its own: method calls like t.run() or
   put(apple), count++, synchronized (lock) { … }, and Java type or keyword names. Text already inside a tag pair
   such as <code> or <button> is left alone. Takes and returns HTML. */
const CODE_RE = new RegExp([
  String.raw`\b(?:synchronized|try|finally) ?(?:\(\w+\) )?\{[^<{}]*(?:\{[^<{}]*\}[^<{}]*)*\}`,
  String.raw`\bwhile \(\w+\) \w+\(\);`,
  String.raw`\b[A-Za-z_]\w*(?:\.\w+)*\([^()<>]*\)`,
  String.raw`\b\w+\+\+`,
  String.raw`\b(?:count|permits) = \d+`,
  String.raw`\b(?:synchronized|finally|volatile|ReentrantLock|ConcurrentHashMap|Hashtable|CountDownLatch|Semaphore|IllegalThreadStateException|RejectedExecutionException|Collections\.synchronizedMap|ThreadLocal)\b`
].join("|"), "g");
window.CP_CODEIFY = (html) => {
  let skip = 0;
  return String(html).split(/(<[^>]+>)/).map((part) => {
    if (part[0] === "<") { const m = /^<(\/?)(code|button|kbd)\b/i.exec(part); if (m) skip += m[1] ? -1 : 1; return part; }
    return skip > 0 ? part : part.replace(CODE_RE, (c) => `<code>${c}</code>`);
  }).join("");
};
const WALKS = {
  W1: { title: "run() or start(): who does the work?" }, W2: { title: "The lost update, on foot" }, W3: { title: "The mailbox: wait() and notifyAll()" },
  W4: { title: "The car park: acquire() and release()" }, W6: { title: "Run the thread pool", xp: ["tpe", [1, 4]] }, W8: { title: "Virtual threads and carriers", xp: ["virtual", [2, 6]] },
  W9: { title: "The school bus: CountDownLatch", xp: ["latch", [0, 4]] }, W10: { title: "Map, queues and the copy-on-write list", xp: ["chm", [3, 4]] }
};
/* "Build it in 3D": carry code crates into a program, then watch threads run it (game3d.js, scene "<week>b"). */
const BUILDS = {
  W1: { title: "Build it: start(), then join()" }, W2: { title: "Build it: count++ inside synchronized" },
  W4: { title: "Build it: release() in finally" }, W9: { title: "Build it: countDown() in finally", xp: ["latch", [4]] }
};
const walkId = (wk, kind) => (kind === "build" ? "build-" : "walk-") + wk;
function walkNode(wk, open, kind) {
  const b = kind === "build", st = starsOf(walkId(wk, kind)), can = open || st > 0, cls = st ? "done" : can ? "open" : "locked";
  return `<li><button type="button" class="gm-node gm-walk ${cls}" data-walk="${wk}" data-kind="${b ? "build" : "walk"}"${can ? "" : " disabled"} title="${esc(b ? tr("Carry code crates into a program, then watch threads run it") : tr("Act out this week's idea in a 3D street"))}">${gic(b ? "parsons" : "mascot", "gm-ic")}<span class="gm-n" aria-hidden="true">${cls === "locked" ? "🔒" : cls === "done" ? "✓" : "3D"}</span><span class="gm-nt">${b ? tr("Build it in 3D") : tr("Walk it in 3D")}</span>${`<span class="gm-stars" aria-label="${esc(tr("{0} of 3 stars", st))}">${[1, 2, 3].map((i) => `<i class="${i <= st ? "on" : ""}">★</i>`).join("")}</span>`}</button></li>`;
}
let walk3d = null, walkTok = 0, g3dP = null;
function stopWalk() { walkTok++; if (walk3d) { walk3d.stop(); walk3d = null; } }
const loadG3d = () => g3dP || (g3dP = new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = "game3d.js"; s.onload = ok; s.onerror = () => { s.remove(); g3dP = null; no(new Error("game3d.js")); }; document.head.appendChild(s);
}));
function renderWalk() {
  stopWalk();
  const v = view, tok = walkTok, b = v.kind === "build", X = (b ? BUILDS : WALKS)[v.wk];
  W().innerHTML = `<div class="gm gl gwk g-enter"><div class="gl-head"><button type="button" class="btn gl-x" id="gl-back" aria-label="${esc(tr("Back to the map"))}" title="${esc(tr("Back to the map"))}">←</button><div class="gl-t"><span class="eyebrow">${esc(WEEKS[v.wk])} · ${b ? tr("Build it in 3D") : tr("Walk it in 3D")}</span><b>${CP_CODEIFY(esc(tr(X.title)))}</b></div></div>
    <div class="gw-host" id="gw-host"><p class="note gw-load" role="status">${tr("Loading the 3D street…")}</p></div>
    <p class="note gw-help">${b ? tr("Walk into a code crate to pick it up, then into the blue ring to add it as the next line. Move with WASD or the arrow keys (click the street first), or the joystick on a phone. You can also tap a crate or a ring to walk there.") : tr("Move with WASD or the arrow keys (click the street first), or the joystick on a phone. You act by walking into places: there are no menus.")}</p>
    ${X.xp ? xpBlock(X.xp[0], X.xp[1]) : ""}<div id="gw-done"></div></div>`;
  W().querySelector("#gl-back").onclick = () => go({ s: "map" });
  const host = W().querySelector("#gw-host");
  const fail = () => { if (tok !== walkTok) return; host.innerHTML = `<div class="card gw-fail" role="alert"><p>${tr("The 3D street couldn't start here. It needs WebGL and a connection the first time.")}</p><button type="button" class="btn primary" id="gw-retry">${tr("Retry")}</button></div>`; W().querySelector("#gw-retry").onclick = () => renderWalk(); };
  loadG3d().then(() => window.CP_GAME3D.mount(host, {
    scene: b ? v.wk + "b" : v.wk, tr, rm: RM(), step: b ? 1 : v.step, onStep: (n) => { v.step = n; saveView(); },
    onDone: () => {
      const gain = award(walkId(v.wk, v.kind), 3, 10), d = W().querySelector("#gw-done"); if (!d) return;
      d.innerHTML = `<div class="g-row g-center gw-donebar"><span class="ok">✓ ${tr("Done")} · +${gain} XP</span><button type="button" class="btn primary" id="gw-map">${tr("Back to the map")}</button></div>`;
      d.querySelector("#gw-map").onclick = () => go({ s: "map" });
    }
  })).then((api) => { if (tok !== walkTok || view !== v) api.stop(); else walk3d = api; }, fail);
}

/* ── Week map ── */
function renderMap() {
  const total = GAME.levels.length + GAME.weeks.length, done = GAME.levels.filter((l) => starsOf(l.id) > 0).length + GAME.weeks.filter((w) => starsOf(bossId(w.wk)) > 0).length;
  const starsHave = GAME.levels.reduce((n, l) => n + starsOf(l.id), 0) + GAME.weeks.reduce((n, w) => n + starsOf(bossId(w.wk)), 0), starsAll = total * 3;
  const stars = (n) => `<span class="gm-stars" aria-label="${esc(tr("{0} of 3 stars", n))}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;
  const nx = nextUp(), wkName = (wk) => { const p = String(WEEKS[wk] || wk).split("·"); return { n: p[0].trim(), t: (p.slice(1).join("·") || "").trim() }; };
  const weeks = GAME.weeks.map((w, wi) => {
    const open = weekOpen(wi), lvls = weekLevels(w.wk), bossOpen = open && (prefs.skip || weekDone(w.wk)), m = mastery(w.wk), nm = wkName(w.wk);
    const wst = lvls.reduce((n, l) => n + starsOf(l.id), 0) + starsOf(bossId(w.wk)), wall = (lvls.length + 1) * 3;
    /* a level you already finished stays playable even if its week is locked again */
    const node = (l, i) => { const st = starsOf(l.id), can = open || st > 0, cls = st ? "done" : nx && nx.id === l.id ? "next" : can ? "open" : "locked";
      return `<li><button type="button" class="gm-node ${cls}" data-lv="${l.id}"${can ? "" : " disabled"} title="${esc(LES(l.lesson) ? LES(l.lesson).title : "")}">${gic(l.games[0].type, "gm-ic")}<span class="gm-n" aria-hidden="true">${cls === "locked" ? "🔒" : cls === "done" ? "✓" : cls === "next" ? "▶" : i + 1}</span><span class="gm-nt">${esc(tr(l.title))}</span>${stars(st)}</button></li>`; };
    const bst = starsOf(bossId(w.wk)), bcan = bossOpen || bst > 0, bcls = bst ? "done" : nx && nx.boss === w.wk ? "next" : bcan ? "open" : "locked";
    return `<li class="gm-wk${open ? "" : " locked"}${wst === wall ? " full" : ""}" style="--d:${wi * 45}ms"><header class="gm-wkh"><span class="gm-wkb" aria-hidden="true">${esc(w.wk.replace("W", ""))}</span><div class="gm-wkt"><small>${esc(nm.n)}</small><b>${esc(nm.t || nm.n)}</b></div>
        <span class="gm-wks" title="${esc(tr("Week mastery"))}"><span class="gm-mast"><i style="width:${Math.round(m * 100)}%"></i></span><span class="budget">★ ${wst}/${wall}</span></span></header>
      <ol class="gm-nodes">${lvls.map(node).join("")}${WALKS[w.wk] ? walkNode(w.wk, open) : ""}${BUILDS[w.wk] ? walkNode(w.wk, open, "build") : ""}<li><button type="button" class="gm-node gm-boss ${bcls}" data-boss="${w.wk}"${bcan ? "" : " disabled"} title="${esc(tr("Boss round: quick questions from this week's games"))}">${gic("boss", "gm-ic")}<span class="gm-n" aria-hidden="true">${bcls === "locked" ? "🔒" : "★"}</span><span class="gm-nt">${tr("Boss round")}</span>${stars(bst)}</button></li></ol></li>`;
  }).join("");
  const nxTitle = nx ? (nx.boss ? `${tr("Boss round")} · ${esc(wkName(nx.boss).n)}` : esc(tr(LV[nx.id].title))) : "";
  W().innerHTML = `<div class="gm gm-map g-enter">
    <section class="gm-hero">
      <div class="gm-top">${gic("mascot", "gm-mascot")}<div class="gm-kpis">
        <div class="gm-kpi"><b>${prog.xp}</b><span>XP</span></div>
        <div class="gm-kpi" title="${esc(tr("Days in a row with a finished level"))}"><b>🔥 ${streakNow()}</b><span>${tr("day streak")}</span></div>
        <div class="gm-kpi"><b>${done}/${total}</b><span>${tr("levels done")}</span></div>
        <div class="gm-kpi"><b>★ ${starsHave}</b><span>${tr("of {0} stars", starsAll)}</span></div>
      </div></div>
      <div class="gm-bar" aria-hidden="true"><i style="width:${Math.round(starsHave / starsAll * 100)}%"></i></div>
      <div class="gm-cta">
        ${nx ? `<button type="button" class="btn primary gm-go" id="gm-go"><span>▶ ${tr("Continue")}</span><small>${nxTitle}</small></button>` : `<p class="note">${tr("Every level is done. Replay any for more stars.")}</p>`}
        <button type="button" class="btn" id="gm-wrong"${wrong.length ? "" : " disabled"}>↺ ${tr("Got wrong")} <b>${wrong.length}</b></button>
        <details class="gm-opts"><summary class="btn">⚙ ${tr("Options")}</summary><div class="gm-optbox">
          <label class="tick"><input type="checkbox" id="gm-skip"${prefs.skip ? " checked" : ""}> ${tr("Skip ahead (open every week)")}</label>
          <label class="tick"><input type="checkbox" id="gm-prac"${prefs.practice ? " checked" : ""}> ${tr("Practice: no timer in boss rounds")}</label>
          <label class="tick"><input type="checkbox" id="gm-snd"${prefs.sound ? " checked" : ""}> ${tr("Sounds")}</label>
          <span class="gm-reset" id="gm-reset-box"><button type="button" class="btn sm" id="gm-reset">${tr("Reset game progress")}</button></span></div></details>
      </div>
      <p class="note gm-how">${tr("Each level: learn the idea on a few cards, play a mini-game built from the lesson, then see the answer with its slide. Finish a week's levels to open its boss round, and the boss round to open the next week.")}</p>
    </section>
    <ol class="gm-path">${weeks}</ol></div>`;
  const R = W();
  R.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => startLevel(b.dataset.lv));
  R.querySelectorAll("[data-boss]").forEach((b) => b.onclick = () => startRun("boss", b.dataset.boss));
  R.querySelectorAll("[data-walk]").forEach((b) => b.onclick = () => go({ s: "walk", wk: b.dataset.walk, kind: b.dataset.kind }));
  if (nx) R.querySelector("#gm-go").onclick = () => (nx.boss ? startRun("boss", nx.boss) : startLevel(nx.id));
  R.querySelector("#gm-wrong").onclick = () => startRun("wrong");
  R.querySelector("#gm-skip").onchange = (e) => { prefs.skip = e.target.checked; savePrefs(); renderMap(); const o = W().querySelector(".gm-opts"); if (o) o.open = true; };
  R.querySelector("#gm-prac").onchange = (e) => { prefs.practice = e.target.checked; savePrefs(); };
  R.querySelector("#gm-snd").onchange = (e) => { prefs.sound = e.target.checked; savePrefs(); beep(true); };
  R.querySelector("#gm-reset").onclick = () => {
    R.querySelector("#gm-reset-box").innerHTML = `<span class="gm-confirm" role="group" aria-label="${esc(tr("Confirm reset"))}">${tr("Clear all stars, XP, the streak and the Got wrong list?")} <button type="button" class="btn sm" id="gm-reset-yes">${tr("Yes, reset")}</button><button type="button" class="btn sm" id="gm-reset-no">${tr("Cancel")}</button></span>`;
    R.querySelector("#gm-reset-no").onclick = () => { renderMap(); const o = W().querySelector(".gm-opts"); if (o) o.open = true; }; R.querySelector("#gm-reset-no").focus();
    R.querySelector("#gm-reset-yes").onclick = () => { prog = { lv: {}, xp: 0, streak: { last: "", n: 0 } }; wrong = []; saveProg(); saveWrong(); renderMap(); };
  };
  /* back from a level: land on its node */
  if (lastLv) { const b = R.querySelector(`[data-lv="${lastLv}"], [data-boss="${lastLv}"]`); lastLv = null; if (b) { b.scrollIntoView({ block: "center" }); b.focus({ preventScroll: true }); } }
}
let lastLv = null;
/* The next thing to play: the first open level without stars, else the first open boss round without stars. */
function nextUp() {
  for (let wi = 0; wi < GAME.weeks.length; wi++) {
    const w = GAME.weeks[wi]; if (!weekOpen(wi)) break;
    const l = weekLevels(w.wk).find((x) => !starsOf(x.id)); if (l) return { id: l.id };
    if (!starsOf(bossId(w.wk))) return { boss: w.wk };
  }
  return null;
}

/* ── Level: learn → play → review ── */
function startLevel(id) { const lv = LV[id]; if (!lv) return; go({ s: "level", id, phase: "learn", card: 0, eng: false, gi: 0, items: lv.games.map((_, gi) => makeItem(lv, gi, -1)) }); }

/* The concept as cards. Sinhala mode with a සරලව block: its sections (කරන දේ → සරලව → පින්තූරේ).
   Otherwise the point's own text (Sinhala from SI when there is one). The picture is shown beside the cards the whole time. */
function splitExplain(s) {
  const out = { intro: [], do: [], simple: [], pic: [] }; let cur = "intro";
  String(s).split("\n").forEach((ln) => {
    const m = ln.match(/^\s*\*\*(කරන දේ|සරලව|🖼️ පින්තූරේ):\*\*\s*(.*)$/);
    if (m) { cur = m[1] === "කරන දේ" ? "do" : m[1] === "සරලව" ? "simple" : "pic"; if (m[2]) out[cur].push(m[2]); return; }
    out[cur].push(ln);
  });
  for (const k in out) out[k] = out[k].join("\n").trim();
  return out;
}
/* "💡 සරලව" under a game: the casual Sinhala walk-through of the lesson point(s) it is built on (data-explain.js,
   Weeks 6–10), folded like the one in Lessons and sharing its remembered open/closed state. Sinhala mode only. */
function xpBlock(lesson, idxs) {
  if (I18N.lang !== "si" || typeof EXPLAIN_SI === "undefined") return "";
  const parts = [...new Set(idxs)].map((j) => EXPLAIN_SI[lesson + "-" + j]).filter(Boolean);
  if (!parts.length) return "";
  const open = localStorage.getItem("cp:xp-open") === "1";
  return `<details class="xp g-xp" lang="si"${open ? " open" : ""}><summary>💡 සරලව</summary><div class="xp-b">${parts.map(explainHtml).join('<hr class="g-xp-sep">')}</div></details>`;
}
function learnCards(lv) {
  const L = LES(lv.lesson), li = LESSONS.indexOf(L), cards = [], si = I18N.lang === "si";
  const pic = (p) => { const f = p && p.fig; const src = f ? (si && f.imgSi ? f.imgSi : f.img) : "img/" + L.img + ".webp"; const cap = f ? f.cap : md(L.cap); return `<figure class="g-fig gl-fig"><div class="gl-imgw"><img src="${esc(src)}" alt="" loading="lazy"><button type="button" class="gl-zoom" data-img="${esc(src)}" data-img-title="${esc(L.title)}" data-img-cap="${esc(f ? f.cap : "")}" aria-label="${esc(tr("Enlarge picture"))}" title="${esc(tr("Enlarge picture"))}">⤢</button></div><figcaption>${f ? esc(cap) : cap}</figcaption></figure>`; };
  lv.learn.forEach((j, n) => {
    const p = L.pts[j], key = lv.lesson + "-" + j, en = I18N.en("LESSONS." + li + ".pts." + j + "." + (p.k === "chk" ? "q" : "t"), p.k === "chk" ? p.q : p.t);
    const ex = si && typeof EXPLAIN_SI !== "undefined" && EXPLAIN_SI[key];
    const body = p.k === "chk" ? mdl(p.q) + `<div class="g-ans2">${mdl(p.a)}</div>` : mdl(p.t);
    if (ex && n === 0) {
      const s = splitExplain(ex);
      cards.push({ h: "කරන දේ", html: (s.intro ? explainHtml(s.intro) : "") + explainHtml(s.do), en, p, j });
      if (s.simple) cards.push({ h: "සරලව", html: explainHtml(s.simple), en, p, j });
      if (s.pic) cards.push({ h: "🖼️ පින්තූරේ", html: explainHtml(s.pic), en, p, j });   // the picture itself stays beside the cards
    } else {
      cards.push({ h: tr(({ idea: "Everyday idea", pic: "Visualize", java: "The Java", code: "In the week code", chk: "Check yourself", trap: "Exam trap", flag: "Page check" })[p.k]), html: body, en: si ? en : "", p, j });
    }
  });
  /* The picture stays on screen beside every card: the card's own figure when its point has one, else the level's first figure, else the lesson picture. */
  const base = pic(lv.learn.map((x) => L.pts[x]).find((q) => q.fig) || null);
  cards.forEach((c) => { c.pic = c.p && c.p.fig ? pic(c.p) : base; });
  return cards;
}
/* Back / Next for the games of a level or a run. Next opens only once the game on screen is solved. */
function footHtml(canBack, canNext, nextLabel, mid) {
  return `<nav class="g-foot" aria-label="${esc(tr("Puzzle navigation"))}"><button type="button" class="btn" id="gn-prev"${canBack ? "" : " disabled"}>‹ ${tr("Back")}</button>
    <span class="g-foot-mid" aria-live="polite">${mid || ""}</span><button type="button" class="btn primary${canNext ? " ready" : ""}" id="gn-next"${canNext ? "" : " disabled"}>${nextLabel} ›</button></nav>`;
}
const segs = (items, cur) => `<ol class="g-segs" aria-hidden="true">${items.map((x, i) => `<li class="${x.over ? "done" : ""}${i === cur ? " cur" : ""}"></li>`).join("")}</ol>`;
function renderLevel() {
  const v = view, lv = LV[v.id], L = LES(lv.lesson);
  const PH = ["learn", "play", "review"], pi = PH.indexOf(v.phase);
  const steps = PH.map((p, i) => `<li class="${i === pi ? "cur" : pi > i ? "done" : ""}"><span>${pi > i ? "✓" : i + 1}</span>${tr(["Learn", "Play", "Review"][i])}</li>`).join("");
  const head = `<div class="gl-head"><button type="button" class="btn gl-x" id="gl-back" aria-label="${esc(tr("Back to the map"))}" title="${esc(tr("Back to the map"))}">←</button><div class="gl-t"><span class="eyebrow">${esc(WEEKS[lv.wk])} · ${esc(L.title)}</span><b>${esc(tr(lv.title))}</b></div><ol class="gl-steps">${steps}</ol></div>`;
  let body = "";
  if (v.phase === "learn") {
    const cards = learnCards(lv), c = cards[Math.min(v.card, cards.length - 1)], last = v.card >= cards.length - 1, fs = prefs.fs || 1;
    const playIco = '<svg class="gl-pico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>';
    const tools = `<div class="gl-tools" role="group" aria-label="${esc(tr("Reading options"))}"><button type="button" class="btn sm gl-list" aria-pressed="${!!prefs.list}" title="${esc(tr("Show all points as a list"))}">☰ ${tr("All points")}</button><span class="gl-fs"><button type="button" class="btn sm" data-fs="-1" aria-label="${esc(tr("Smaller text"))}" title="${esc(tr("Smaller text"))}"${fs <= .85 ? " disabled" : ""}>A−</button><button type="button" class="btn sm" data-fs="1" aria-label="${esc(tr("Bigger text"))}" title="${esc(tr("Bigger text"))}"${fs >= 1.5 ? " disabled" : ""}>A+</button></span></div>`;
    const cardHtml = (c, i, list) => `<article class="gl-card${!list && v.dir ? " in-" + v.dir : ""}" data-say${list ? ` data-i="${i}"` : ""}><div class="sh"><span class="chip layer">${esc(c.h)}</span>${list ? "" : `<span class="gl-count">${i + 1} / ${cards.length}</span>`}<span class="srcwrap">${srcBtns(c.p.src)}</span>${ttsBtn()}${bmBtn(L, c.j)}${c.en ? `<button type="button" class="btn sm gl-eng" aria-pressed="${v.eng}" data-nosay>Eng</button>` : ""}</div>
        <div class="gl-in${c.pic ? "" : " nopic"}">${c.pic ? `<div class="gl-pic">${c.pic}</div>` : ""}<div class="gl-txt"><div class="body"${I18N.lang === "si" ? ' lang="si"' : ""}>${c.html}</div>${c.en && v.eng ? `<div class="gl-en nosay" lang="en">${mdl(c.en)}</div>` : ""}</div></div>${list ? "" : `<span class="gl-tz l" aria-hidden="true">‹</span><span class="gl-tz r" aria-hidden="true">›</span>`}</article>`;
    const deck = prefs.list
      ? `<div class="gl-listv">${cards.map((x, i) => cardHtml(Object.assign({}, x, { pic: i && x.pic === cards[i - 1].pic ? "" : x.pic }), i, true)).join("")}</div>`
      : `<div class="gl-deck" tabindex="0" aria-roledescription="${esc(tr("cards"))}" aria-label="${esc(tr("Card {0} of {1}", v.card + 1, cards.length))}">${cardHtml(c, v.card, false)}</div>`;
    const nav = prefs.list ? "" : `<div class="gl-nav"><button type="button" class="btn" id="gl-prev"${v.card ? "" : " disabled"} aria-label="${esc(tr("Previous card"))}">‹ <span>${tr("Back")}</span></button><span class="gl-dots">${cards.map((_, i) => `<button type="button" class="${i === v.card ? "on" : ""}" data-card="${i}" aria-label="${esc(tr("Card {0} of {1}", i + 1, cards.length))}"></button>`).join("")}</span>${last ? `<button type="button" class="btn primary ready" id="gl-next" data-play>${playIco} <span>${tr("Play")}</span></button>` : `<button type="button" class="btn primary" id="gl-next" aria-label="${esc(tr("Next card"))}"><span>${tr("Next")}</span> ›</button>`}</div>`;
    body = `<div class="gl-learn" style="--gl-fs:${fs}">${tools}${deck}
      <div class="key" data-say><small class="sayrow"><span class="nosay">${tr("If you remember one thing")}</span>${ttsBtn()}</small><p>${md(autolink(L.key))}</p></div>
      <div class="g-row g-end"><button type="button" class="btn primary gl-playbtn${last || prefs.list ? " ready" : ""}" id="gl-play">${playIco} ${tr("Play")}</button></div>${nav}</div>`;
  } else if (v.phase === "play") {
    const it = v.items[v.gi], lastG = v.gi + 1 >= v.items.length;
    body = `<div class="gl-play"><div class="gl-gamebar"><span class="gl-gt">${gic(it.g.type)}<span class="eyebrow">${tr("Game {0} of {1}", v.gi + 1, v.items.length)} · ${tr(GNAME[it.g.type])}</span></span><span class="budget" id="gl-score">${scoreLine(v.items)}</span></div>${segs(v.items, v.gi)}
      <div id="gl-game" class="gl-stage${v.dir ? " in-" + v.dir : ""}"></div>${footHtml(true, it.over, lastG ? tr("Finish") : tr("Next"), it.over ? `<span class="ok">✓ ${tr("Solved")}</span>` : "")}${it.g.ref ? xpBlock(it.g.ref.lesson, [it.g.ref.pt]) : ""}</div>`;
  } else body = reviewHtml(v, lv, L);
  W().innerHTML = `<div class="gm gl g-enter">${head}${body}</div>`;
  v.dir = "";
  W().querySelector("#gl-back").onclick = () => go({ s: "map" });
  if (v.phase === "learn") {
    const n = learnCards(lv).length, play = () => { v.phase = "play"; v.dir = "r"; renderLevel(); scrollTo({ top: 0 }); };
    const to = (k) => { if (k >= n) return play(); k = Math.max(0, Math.min(n - 1, k)); if (k === v.card) return; v.dir = k > v.card ? "r" : "l"; v.card = k; renderLevel(); const d = W().querySelector(".gl-deck"); if (d) d.focus({ preventScroll: true }); const t = W().querySelector(".gl-learn"); if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: "start" }); };
    W().querySelector("#gl-play").onclick = play;
    W().querySelector(".gl-list").onclick = () => { prefs.list = !prefs.list; savePrefs(); renderLevel(); };
    W().querySelectorAll("[data-fs]").forEach((b) => b.onclick = () => { prefs.fs = Math.round(Math.min(1.5, Math.max(.85, (prefs.fs || 1) + +b.dataset.fs * .1)) * 100) / 100; savePrefs(); renderLevel(); });
    W().querySelectorAll(".gl-eng").forEach((b) => b.onclick = (e) => { e.stopPropagation(); v.eng = !v.eng; renderLevel(); });
    const deck = W().querySelector(".gl-deck");
    if (deck) {
      W().querySelector("#gl-prev").onclick = () => to(v.card - 1);
      W().querySelector("#gl-next").onclick = () => to(v.card + 1);
      W().querySelectorAll("[data-card]").forEach((b) => b.onclick = () => to(+b.dataset.card));
      deck.addEventListener("keydown", (e) => { if (e.target !== deck) return; if (e.key === "ArrowRight") { to(v.card + 1); e.preventDefault(); } else if (e.key === "ArrowLeft") { to(v.card - 1); e.preventDefault(); } });
      /* Tap the right half of the card for the next card, the left half for the one before (not on a button,
         a term, a link or the picture, and not when text was just selected); a sideways swipe does the same. */
      let sx = null, sy = 0;
      deck.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
      deck.addEventListener("pointerup", (e) => {
        if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) return to(v.card + (dx < 0 ? 1 : -1));
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8 || e.target.closest("button, a, .term, .src, input, .gl-en") || String(getSelection() || "").trim()) return;
        const r = deck.getBoundingClientRect(); to(v.card + (e.clientX - r.left < r.width / 2 ? -1 : 1));
      });
    }
  } else if (v.phase === "play") {
    const it = v.items[v.gi], lastG = v.gi + 1 >= v.items.length;
    const nextBtn = () => W().querySelector("#gn-next");
    mountItem(W().querySelector("#gl-game"), it, "level", () => {
      /* solved: nothing moves; Next lights up and the answer stays to read */
      const b = nextBtn(); if (b) { b.disabled = false; b.classList.add("ready"); }
      const m = W().querySelector(".g-foot-mid"); if (m) m.innerHTML = `<span class="ok">✓ ${tr("Solved")}</span>`;
      const sg = W().querySelectorAll(".g-segs li")[v.gi]; if (sg) sg.classList.add("done");
    }, () => { const b = W().querySelector("#gl-score"); if (b) b.textContent = scoreLine(v.items); });
    W().querySelector("#gn-prev").onclick = () => { if (v.gi > 0) { v.gi--; v.dir = "l"; } else { v.phase = "learn"; v.card = learnCards(lv).length - 1; v.dir = "l"; } renderLevel(); };
    nextBtn().onclick = () => { if (!it.over) return; if (!lastG) { v.gi++; v.dir = "r"; renderLevel(); scrollTo({ top: 0 }); } else finishLevel(v, lv); };
  } else wireReview(v, lv);
}
const scoreLine = (items) => `${tr("mistakes")}: ${items.reduce((s, x) => s + x.bad, 0)} · ${tr("hints")}: ${items.reduce((s, x) => s + x.hints, 0)}`;
/* Picture icons (img/game/*.webp, made with Google Flow, no text in them). Decorative: alt is empty. */
const gic = (k, cls) => `<img class="${cls || "g-ic"}" src="img/game/${k}.webp" alt="" width="80" height="80" loading="lazy" decoding="async">`;
const GNAME = { parsons: "Order the lines", order: "Put the steps in order", fill: "Fill the gaps", interleave: "Interleaving puzzle", state: "State router", pool: "Pool predictor", pick: "Pick the right one", bug: "Bug hunt" };
/* Stars: no mistakes and no hints = 3; up to 2 = 2; more = 1. XP: 5 for finishing, +10 per star above your best. */
function score(mist) { return mist === 0 ? 3 : mist <= 2 ? 2 : 1; }
function award(id, stars, base) {
  const prev = starsOf(id), gain = base + 10 * Math.max(0, stars - prev);
  prog.lv[id] = { stars: Math.max(prev, stars), at: Date.now(), last: stars }; prog.xp += gain; bumpStreak(); saveProg();
  return gain;
}
function finishLevel(v, lv) {
  const mist = v.items.reduce((s, x) => s + x.bad + x.hints, 0);
  v.stars = score(mist); v.gain = award(lv.id, v.stars, 5); v.phase = "review"; renderLevel(); scrollTo({ top: 0 });
}
const confetti = () => RM() ? "" : `<div class="g-confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--x:${Math.round(Math.cos(i * 0.35 * Math.PI) * (60 + (i % 4) * 35))}px;--y:${-80 - (i % 5) * 28}px;--r:${(i * 47) % 360}deg;--c:${["var(--accent)", "var(--good)", "var(--warn)", "#EC4899", "#A855F7"][i % 5]};--d:${(i % 6) * 40}ms"></i>`).join("")}</div>`;
function reviewHtml(v, lv, L) {
  const next = GAME.levels[GAME.levels.indexOf(lv) + 1], nextOpen = next && (next.wk === lv.wk || prefs.skip || weekDone(lv.wk) && starsOf(bossId(lv.wk)) > 0);
  const games = v.items.map((it) => {
    const p = PT(it.g.ref), Lr = LES(it.g.ref.lesson);
    return `<section class="gr-game"><h3>${tr(GNAME[it.g.type])}${it.bad + it.hints ? ` <span class="budget">${tr("{0} mistakes, {1} hints", it.bad, it.hints)}</span>` : ` <span class="budget ok">${tr("no mistakes")}</span>`}</h3>
      <div class="gr-ans"><div class="eyebrow">${tr("The answer")}</div>${TYPES[it.g.type].answer(it.g)}</div>
      ${p ? `<div class="gr-pt" data-say><div class="sh"><span class="eyebrow">${tr("From the lesson")}</span><span class="srcwrap">${srcBtn(it.g.src || p.src.split(/\s+/)[0])}</span>${ttsBtn()}${bmBtn(Lr, it.g.ref.pt)}</div><div class="body">${p.k === "chk" ? mdl(p.q) + "<p></p>" + mdl(p.a) : mdl(p.t)}</div>
        ${xpBlock(it.g.ref.lesson, [it.g.ref.pt])}<div class="g-row"><button type="button" class="btn sm" data-gopt="${it.g.ref.lesson}|${it.g.ref.pt}">${tr("Open the lesson")} →</button></div></div>` : ""}</section>`;
  }).join("");
  return `<div class="gr"><div class="gr-top">${v.stars === 3 ? confetti() : ""}<div class="gr-stars" aria-label="${esc(tr("{0} of 3 stars", v.stars))}">${[1, 2, 3].map((i) => `<i class="${i <= v.stars ? "on" : ""}" style="--i:${i}">★</i>`).join("")}</div>
    <p><b class="gr-xp" data-to="${v.gain}">+${v.gain} XP</b> · ${v.stars === 3 ? tr("Perfect: no mistakes, no hints.") : tr("{0} mistakes or hints. Replay for 3 stars.", v.items.reduce((s, x) => s + x.bad + x.hints, 0))}</p>
    <div class="g-row"><button type="button" class="btn" id="gr-again">${tr("Replay level")}</button>${next && nextOpen ? `<button type="button" class="btn primary" id="gr-next">${tr("Next level")} →</button>` : `<button type="button" class="btn primary" id="gr-map">${tr("Back to the map")}</button>`}</div></div>${games}</div>`;
}
function wireReview(v, lv) {
  const R = W(), next = GAME.levels[GAME.levels.indexOf(lv) + 1];
  R.querySelector("#gr-again").onclick = () => startLevel(lv.id);
  if (R.querySelector("#gr-next")) R.querySelector("#gr-next").onclick = () => startLevel(next.id);
  if (R.querySelector("#gr-map")) R.querySelector("#gr-map").onclick = () => go({ s: "map" });
  R.querySelectorAll("[data-gopt]").forEach((b) => b.onclick = () => { const [id, j] = b.dataset.gopt.split("|"); openPoint(id, +j); });
  countUp(R);
}

/* ── Boss round (5–8 quick items from the week's games, a timer unless Practice is on, 3 hearts)
   and the Got wrong replay (every saved miss, no timer, no hearts; a miss answered cleanly leaves the list). ── */
const BUDGET = { pick: 25, state: 25, bug: 45, fill: 50, parsons: 100, order: 70, pool: 70, interleave: 70 };
function itemsOfWeek(wk) {
  const all = [];
  weekLevels(wk).forEach((lv) => lv.games.forEach((g, gi) => {
    const n = g.rounds ? g.rounds.length : g.cards ? g.cards.length : 0;
    if (n) for (let r = 0; r < n; r++) all.push([lv, gi, r]); else all.push([lv, gi, -1]);
  }));
  /* variety first: one of each game type, then fill up */
  const sh = shuffle(all), seen = new Set(), pick = [];
  sh.forEach((x) => { const t = x[0].games[x[1]].type; if (!seen.has(t)) { seen.add(t); pick.push(x); } });
  sh.forEach((x) => { if (pick.length < 7 && !pick.includes(x)) pick.push(x); });
  return shuffle(pick.slice(0, Math.max(5, Math.min(7, pick.length))));
}
function startRun(kind, wk) {
  let items;
  if (kind === "boss") items = itemsOfWeek(wk).map(([lv, gi, r]) => makeItem(lv, gi, r));
  else items = wrong.filter((w) => LV[w.lv] && LV[w.lv].games[w.gi]).map((w) => makeItem(LV[w.lv], w.gi, w.r));
  if (!items.length) return;
  go({ s: "run", kind, wk, items, i: 0, max: 0, hearts: 3, left: 0, over: false, cleared: 0 });
}
const hearts = (n) => [1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">♥</i>`).join("");
function renderRun() {
  const v = view, boss = v.kind === "boss", timed = boss && !prefs.practice;
  const it = v.items[v.i], live = !v.over && v.i === v.max && !it.over;   /* the item being played now (not one revisited with Back) */
  if (timed && live && !(v.left > 0 && v.leftFor === v.i)) { v.left = BUDGET[it.g.type] || 40; v.leftFor = v.i; }
  const head = `<div class="gl-head"><button type="button" class="btn gl-x" id="gl-back" aria-label="${esc(tr("Back to the map"))}" title="${esc(tr("Back to the map"))}">←</button><div class="gl-t"><span class="eyebrow">${boss ? esc(WEEKS[v.wk]) : tr("Got wrong replay")}</span><b>${boss ? "👑 " + tr("Boss round") : tr("Your missed puzzles")}</b></div>
    <div class="gb-hud">${boss ? `<span class="gb-hearts" aria-label="${esc(tr("{0} hearts left", v.hearts))}">${hearts(v.hearts)}</span>` : ""}${timed && !v.over ? `<span class="gb-time${live ? "" : " off"}" id="gb-time">${live ? v.left + "s" : "–"}</span>` : ""}<span class="budget">${Math.min(v.i + 1, v.items.length)} / ${v.items.length}</span></div></div>`;
  if (v.over) {
    const won = !boss || v.hearts > 0;
    let body;
    if (boss) body = won ? `<div class="gr-top">${v.hearts === 3 ? confetti() : ""}<div class="gr-stars">${[1, 2, 3].map((i) => `<i class="${i <= v.hearts ? "on" : ""}" style="--i:${i}">★</i>`).join("")}</div><p><b class="gr-xp" data-to="${v.gain}">+${v.gain} XP</b> · ${tr("Boss beaten with {0} hearts left.", v.hearts)}</p></div>` : `<div class="gr-top"><p class="verdict bad">${tr("Out of hearts. The puzzles you missed are in Got wrong.")}</p></div>`;
    else body = `<div class="gr-top"><p>${tr("{0} of {1} cleared from the list. Misses stay for next time.", v.cleared, v.items.length)}</p></div>`;
    W().innerHTML = `<div class="gm gl g-enter">${head}${body}<div class="g-row g-center"><button type="button" class="btn" id="gb-again">${tr("Play again")}</button><button type="button" class="btn primary" id="gb-map">${tr("Back to the map")}</button></div></div>`;
    W().querySelector("#gl-back").onclick = W().querySelector("#gb-map").onclick = () => go({ s: "map" });
    W().querySelector("#gb-again").onclick = () => startRun(v.kind, v.wk);
    countUp(W());
    return;
  }
  const lv = LV[it.lv], lastI = v.i + 1 >= v.items.length || (boss && v.hearts <= 0);
  W().innerHTML = `<div class="gm gl gb g-enter">${head}<div class="gl-gamebar"><span class="gl-gt">${gic(it.g.type)}<span class="eyebrow">${tr(GNAME[it.g.type])} · ${esc(tr(lv.title))}</span></span>${!boss ? `<button type="button" class="btn sm" data-gopt="${it.g.ref.lesson}|${it.g.ref.pt}">${tr("Open the lesson")}</button>` : ""}</div>${segs(v.items, v.i)}
    <div id="gl-game" class="gl-stage${v.dir ? " in-" + v.dir : ""}"></div>${footHtml(v.i > 0, it.over, lastI ? tr("See result") : tr("Next"), it.over ? (it.timeout ? `<span class="bad">⏱ ${tr("Time's up")}</span>` : it.bad ? `<span class="bad">✗ ${tr("Missed")}</span>` : `<span class="ok">✓ ${tr("Solved")}</span>`) : "")}</div>`;
  v.dir = "";
  W().querySelector("#gl-back").onclick = () => go({ s: "map" });
  W().querySelectorAll("[data-gopt]").forEach((b) => b.onclick = () => { const [id, j] = b.dataset.gopt.split("|"); openPoint(id, +j); });
  const solved = () => {
    stopTimer();
    if (!boss && !it.bad && !it.hints && !it.counted) { it.counted = true; dropWrong({ lv: it.lv, gi: it.gi, r: it.r }); v.cleared++; }
    const b = W().querySelector("#gn-next"); if (b) { b.disabled = false; b.classList.add("ready"); b.innerHTML = (v.i + 1 >= v.items.length || (boss && v.hearts <= 0) ? tr("See result") : tr("Next")) + " ›"; }
    const m = W().querySelector(".g-foot-mid"); if (m) m.innerHTML = it.timeout ? `<span class="bad">⏱ ${tr("Time's up")}</span>` : `<span class="ok">✓ ${tr("Solved")}</span>`;
    const sg = W().querySelectorAll(".g-segs li")[v.i]; if (sg) sg.classList.add("done");
    const t = W().querySelector("#gb-time"); if (t) { t.textContent = "–"; t.classList.add("off"); t.classList.remove("low"); }
  };
  mountItem(W().querySelector("#gl-game"), it, boss ? "boss" : "wrong", solved, () => {
    if (!boss) return; v.hearts--; const h = W().querySelector(".gb-hearts"); if (h) { h.innerHTML = hearts(v.hearts); bounce(h); }
    if (v.hearts <= 0) { it.over = true; const bx = W().querySelector(".g-game"); if (bx) bx.classList.add("is-done"); solved(); const m = W().querySelector(".g-foot-mid"); if (m) m.innerHTML = `<span class="bad">${tr("Out of hearts")}</span>`; }
  });
  W().querySelector("#gn-prev").onclick = () => { if (v.i > 0) { stopTimer(); v.i--; v.dir = "l"; renderRun(); } };
  W().querySelector("#gn-next").onclick = () => {
    if (!it.over) return; stopTimer();
    if (v.i + 1 < v.items.length && (!boss || v.hearts > 0)) { v.i++; v.max = Math.max(v.max, v.i); v.dir = "r"; renderRun(); scrollTo({ top: 0 }); } else endRun(v);
  };
  if (timed && live && !timer) {
    timer = setInterval(() => {
      if (view !== v || v.over || it.over) return stopTimer();
      v.left--; const t = W().querySelector("#gb-time"); if (t) { t.textContent = v.left + "s"; t.classList.toggle("low", v.left <= 5); }
      if (v.left <= 0) {   /* time's up: a miss and a heart, then the answer stays on screen until Next */
        stopTimer(); it.bad++; it.timeout = true; addWrong({ lv: it.lv, gi: it.gi, r: it.r }); v.hearts--; it.over = true;
        const box = W().querySelector(".g-game"); if (box) box.classList.add("is-done");
        const h = W().querySelector(".gb-hearts"); if (h) { h.innerHTML = hearts(v.hearts); bounce(h); }
        solved();
      }
    }, 1000);
  }
}
function endRun(v) {
  stopTimer(); if (v.over) return; v.over = true;
  if (v.kind === "boss" && v.hearts > 0) v.gain = award(bossId(v.wk), v.hearts, 20);
  renderRun();
}
/* The XP number counts up on the result screen (instant with reduced motion). */
function countUp(R) {
  const el = R.querySelector(".gr-xp[data-to]"); if (!el || RM()) return;
  const to = +el.dataset.to, t0 = performance.now();
  const f = (t) => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = "+" + Math.round(to * e) + " XP"; if (k < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

return { render, stop };
};
