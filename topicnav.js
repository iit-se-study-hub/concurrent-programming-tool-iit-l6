/* Topic navigator, shared by CP Rehearsal and FM Rehearsal, on every screen size.
   The original topic strip (20+ tiny labelled segments) is hard to read, so it is hidden and replaced by:
   - a scrubber: a thin progress bar split into weeks/lectures. Drag along it and a bubble shows each topic's
     full title; let go to jump there.
   - a metro map: tap the topic line under the bar and a sheet slides up showing every topic as a station on
     a line, one colour per week/lecture, visited stations filled in.
   It reads everything from the existing #strip buttons and navigates by clicking them, so app.js is untouched. */
(() => {
const strip = document.getElementById("strip");
if (!strip) return;
const LINES = ["#3B82F6", "#14B8A6", "#F59E0B", "#A855F7", "#F97316", "#22C55E", "#EC4899", "#06B6D4"];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const st = document.createElement("style");
st.textContent = `
#strip { display: none !important }
#tnav { padding-bottom: 8px }
/* With the top bar hidden (fullscreen.js, body.hdr-off) the header stays as a thin strip holding only the topic bar; room is left for the show-bar button.
   Focus mode (focus.js, body.focus-on without .focus-bar) hides the top bar the same way. */
body.hdr-off header.top:has(> #tnav:not([hidden])), body.focus-on:not(.focus-bar) header.top:has(> #tnav:not([hidden])) { display: block }
body.hdr-off header.top > :not(#tnav) { display: none !important }
body.hdr-off #tnav, body.focus-on:not(.focus-bar) #tnav { padding-top: 6px; display: flex; align-items: center; gap: 10px }
body.hdr-off #tnav { padding-right: 56px }   /* room for the show-bar button */
body.hdr-off #tnav .tn-line, body.focus-on:not(.focus-bar) #tnav .tn-line { display: none }   /* just the bar here: the page already shows the topic name */
body.hdr-off #tnav .tn-scrub, body.focus-on:not(.focus-bar) #tnav .tn-scrub { flex: 1 1 0; min-width: 0 }
/* ...so the metro map gets its own small button at the end of the bar instead */
.tn-mapbtn { display: none; flex: 0 0 auto; width: 30px; height: 30px; padding: 0; border-radius: 50%; border: 1px solid var(--line); background: var(--surface); color: var(--muted); place-items: center; cursor: pointer }
.tn-mapbtn:hover, .tn-mapbtn:focus-visible { color: var(--accent); border-color: var(--accent) }
.tn-mapbtn svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block }
body.hdr-off .tn-mapbtn, body.focus-on:not(.focus-bar) .tn-mapbtn { display: grid }
body.hdr-off .tn-bub, body.focus-on:not(.focus-bar) .tn-bub { bottom: auto; top: calc(100% + 2px) }   /* nothing above the bar here, so the topic name drops below it */
@media (min-width: 641px) {
  .tn-seg { height: 8px; border-radius: 4px }
  .tn-line .t { font-size: 14.5px }
  .tn-line:hover .t { color: var(--accent) }
  .tn-sheet { max-width: 600px; margin: 0 auto }
}
.tn-scrub { position: relative; display: flex; gap: 5px; padding: 9px 0; touch-action: none; cursor: pointer; -webkit-tap-highlight-color: transparent; user-select: none }
.tn-grp { display: flex; gap: 2px; min-width: 0 }
.tn-seg { flex: 1 1 0; height: 6px; border-radius: 3px; background: var(--line); transition: transform .12s }
.tn-seg.done { background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent) }
.tn-seg.cur { position: relative; overflow: hidden; background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent) }
/* The current topic fills block by block: up to and including the current point of the lesson. */
.tn-seg > b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: inherit; background: var(--accent); transition: width .35s cubic-bezier(.2,.8,.2,1) }
/* While a lesson point is open in the card view (zoom.js) the same bar floats above it as a long pill. */
#tn-pill { position: fixed; z-index: 16; top: calc(12px + env(safe-area-inset-top, 0px)); left: 50%; width: min(920px, calc(100vw - 24px)); transform: translate(-50%, -8px); opacity: 0;
  display: flex; align-items: center; gap: 12px; box-sizing: border-box; padding: 5px 6px 5px 18px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line);
  box-shadow: 0 6px 22px rgba(0,0,0,.18); transition: opacity .25s, transform .35s cubic-bezier(.2,.8,.2,1); pointer-events: none }
#tn-pill.in { opacity: 1; transform: translate(-50%, 0); pointer-events: auto }
#tn-pill[hidden], html.zc-nopill #tn-pill { display: none }
#tn-pill .tn-scrub { flex: 1 1 0; min-width: 0; padding: 8px 0; cursor: default; pointer-events: none }
#tn-pill .tn-seg { height: 8px; border-radius: 4px }
#tn-pill .tn-pl { flex: 0 1 auto; max-width: 38%; font: 600 12px var(--f-mono, monospace); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
#tn-pill .tn-pn { flex: 0 0 auto; margin-left: -6px; font: 700 12px var(--f-mono, monospace); color: var(--accent) }
#tn-pill .tn-mapbtn { display: grid }
@media (min-width: 1100px) { #tn-pill { width: min(980px, calc(100vw - 24px)) } }
@media (max-width: 560px) { #tn-pill .tn-pl { display: none } }
@media (prefers-reduced-motion: reduce) { #tn-pill, .tn-seg > b { transition: none } }
.tn-seg.hot { background: var(--accent); transform: scaleY(2.4) }
.tn-bub { position: absolute; bottom: 100%; left: 0; z-index: 8; max-width: 100%; padding: 6px 10px; border-radius: 10px; background: var(--fg); color: var(--bg);
  font: 600 13px/1.3 var(--f-display, system-ui, sans-serif); box-shadow: 0 6px 20px rgba(0,0,0,.28); pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.tn-bub small { display: block; font: 500 10.5px var(--f-mono, monospace); opacity: .7; letter-spacing: .04em; text-transform: uppercase }
.tn-line { display: flex; align-items: center; gap: 8px; width: 100%; padding: 2px 0; border: 0; background: none; text-align: left; color: var(--fg) }
.tn-line .g { flex: 0 0 auto; font: 600 11px var(--f-mono, monospace); color: var(--accent); background: var(--accent-soft); border-radius: 999px; padding: 2px 8px; white-space: nowrap; max-width: 40%; overflow: hidden; text-overflow: ellipsis }
.tn-line .t { flex: 1 1 auto; min-width: 0; font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
.tn-line .n { flex: 0 0 auto; font: 12px var(--f-mono, monospace); color: var(--muted) }
.tn-line svg { flex: 0 0 auto; width: 16px; height: 16px; fill: none; stroke: var(--muted); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round }

.tn-back { position: fixed; inset: 0; z-index: 40; background: rgba(3,5,10,.5); opacity: 0; transition: opacity .22s }
.tn-sheet { position: fixed; left: 0; right: 0; bottom: 0; z-index: 41; max-height: 86dvh; display: flex; flex-direction: column; background: var(--surface); color: var(--fg);
  border: 1px solid var(--line); border-bottom: 0; border-radius: 18px 18px 0 0; box-shadow: 0 -12px 40px rgba(0,0,0,.3); transform: translateY(100%); transition: transform .26s cubic-bezier(.2,.8,.2,1);
  font: 15px/1.4 var(--f-display, system-ui, sans-serif) }
.tn-on .tn-back { opacity: 1 } .tn-on .tn-sheet { transform: none }
.tn-grab { flex: 0 0 auto; padding: 8px 16px 10px; touch-action: none; cursor: grab; border-bottom: 1px solid var(--line) }
.tn-grab i { display: block; width: 40px; height: 4px; border-radius: 2px; background: var(--line); margin: 0 auto 8px }
.tn-grab div { display: flex; align-items: baseline; justify-content: space-between; gap: 10px }
.tn-grab b { font-size: 16px } .tn-grab span { font: 12px var(--f-mono, monospace); color: var(--muted) }
.tn-map { flex: 1 1 auto; overflow-y: auto; overscroll-behavior: contain; padding: 10px 16px max(18px, env(safe-area-inset-bottom, 0px)) }
.tn-ln { --c: #3B82F6; position: relative; padding: 0 0 14px 30px }
.tn-ln::before { content: ""; position: absolute; left: 9px; top: 12px; bottom: 0; width: 4px; border-radius: 2px; background: var(--c); opacity: .9 }
.tn-ln:last-child::before { bottom: 14px }
.tn-ln h3 { margin: 0 0 4px; font: 600 11.5px var(--f-mono, monospace); letter-spacing: .06em; text-transform: uppercase; color: var(--c); position: relative }
.tn-ln h3::before { content: ""; position: absolute; left: -27px; top: 50%; width: 16px; height: 16px; margin-top: -8px; border-radius: 5px; background: var(--c) }
.tn-st { position: relative; display: flex; align-items: center; border-radius: 10px; color: var(--muted) }
.tn-go { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 6px 8px; border: 0; border-radius: 10px; background: none; color: inherit; text-align: left; font: inherit }
.tn-un { flex: 0 0 36px; height: 36px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--muted) }
.tn-un:hover, .tn-un:focus-visible { color: var(--over) }
.tn-un svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round }
.tn-grab b { margin-right: auto }
.tn-reset { flex: 0 0 auto; border: 1px solid var(--line); background: var(--surface); color: var(--muted); border-radius: 999px; padding: 3px 11px; font: 600 12px var(--f-display, system-ui, sans-serif); white-space: nowrap }
.tn-reset.arm { color: var(--over); border-color: var(--over) }
.tn-st::before { content: ""; position: absolute; left: -26px; top: 50%; width: 14px; height: 14px; margin-top: -7px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--c); background: var(--surface) }
.tn-st.done { color: var(--fg) } .tn-st.done::before { background: var(--c) }
.tn-st.cur { color: var(--fg); font-weight: 700; background: var(--accent-soft) }
.tn-st.cur::before { width: 18px; height: 18px; left: -28px; margin-top: -9px; background: var(--surface); border-width: 5px; animation: tn-pulse 1.6s ease-out infinite }
.tn-st .k { flex: 0 0 auto; font: 11px var(--f-mono, monospace); color: var(--muted); min-width: 18px }
.tn-st .here { margin-left: auto; flex: 0 0 auto; font: 600 10.5px var(--f-mono, monospace); color: var(--accent); text-transform: uppercase; letter-spacing: .05em }
@keyframes tn-pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 55%, transparent) } 100% { box-shadow: 0 0 0 10px transparent } }
.tn-bm { flex: 0 0 auto; display: inline-grid; color: var(--accent) }   /* topic has bookmarked points (CP's #strip .seg.bm) */
.tn-bm svg { width: 13px; height: 13px; fill: currentColor; stroke: none }
@media (prefers-reduced-motion: reduce) { .tn-st.cur::before { animation: none } .tn-sheet, .tn-back { transition: none } }
`;
document.head.appendChild(st);

/* ── Read the topics from the desktop strip ── */
let topics = [];
function read() {
  let g = -1;
  topics = [...strip.querySelectorAll(".seg")].map((b, i) => {
    const full = b.getAttribute("title") || b.textContent, cut = full.lastIndexOf(" · ");
    if (i === 0 || b.classList.contains("lecstart")) g++;
    const group = cut > 0 ? full.slice(0, cut) : "";
    return { el: b, g, group: /^L\d+$/.test(group) ? "Lecture " + group.slice(1) : group, title: cut > 0 ? full.slice(cut + 3) : full,
      cur: b.classList.contains("cur"), done: b.classList.contains("done"), bm: b.classList.contains("bm") };
  });
}
const curIndex = () => Math.max(0, topics.findIndex((t) => t.cur));

/* ── Scrubber + topic line ── */
const nav = document.createElement("div"); nav.id = "tnav"; nav.className = "wrap";
nav.innerHTML = `<div class="tn-scrub" role="slider" aria-label="Topic" tabindex="0"></div>
  <button type="button" class="tn-line" aria-haspopup="dialog" title="Show all topics"><span class="g"></span><span class="t"></span><span class="n"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>`;
strip.after(nav);
const mapBtn = document.createElement("button"); mapBtn.type = "button"; mapBtn.className = "tn-mapbtn";
mapBtn.title = "Show all topics"; mapBtn.setAttribute("aria-label", "Show all topics"); mapBtn.setAttribute("aria-haspopup", "dialog");
mapBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 8v8M8 6h4a4 4 0 0 1 4 4v0M8 18h4a4 4 0 0 0 4-4"/></svg>';
nav.appendChild(mapBtn);
const scrub = nav.querySelector(".tn-scrub"), line = nav.querySelector(".tn-line");
let bub = null, hot = -1;

function paint() {
  read();
  nav.hidden = strip.hidden || !topics.length;
  if (nav.hidden) return;
  const groups = [];
  topics.forEach((t, i) => (groups[t.g] = groups[t.g] || []).push(i));
  const bk = blocks(), fill = bk ? Math.round(bk.i / bk.n * 1000) / 10 : 100;
  const segs = groups.map((ix) => `<div class="tn-grp" style="flex:${ix.length} 1 0">${ix.map((i) => `<i class="tn-seg${topics[i].cur ? " cur" : topics[i].done ? " done" : ""}" data-i="${i}">${topics[i].cur ? `<b style="width:${fill}%"></b>` : ""}</i>`).join("")}</div>`).join("");
  /* Rebuilding would restart the fill animation, so only the width changes when just the block moved. */
  if (scrub.dataset.k === segsKey(groups)) { const b = scrub.querySelector(".tn-seg.cur > b"); if (b) b.style.width = fill + "%"; }
  else { scrub.innerHTML = segs; scrub.dataset.k = segsKey(groups); }
  const c = curIndex(), t = topics[c];
  paintPill(c, t, bk, fill);
  line.querySelector(".g").textContent = t.group; line.querySelector(".g").hidden = !t.group;
  line.querySelector(".t").textContent = t.title;
  line.querySelector(".n").textContent = (c + 1) + "/" + topics.length;
  scrub.setAttribute("aria-valuemin", 1); scrub.setAttribute("aria-valuemax", topics.length); scrub.setAttribute("aria-valuenow", c + 1); scrub.setAttribute("aria-valuetext", t.title);
  if (sheet) paintMap();
}
function segsKey() { return topics.map((t) => (t.cur ? "c" : t.done ? "d" : "-") + t.g).join(""); }
/* Which block of the open lesson is current: { i: 1-based, n: blocks }. null when no lesson list is on screen. */
function blocks() {
  const box = document.getElementById("s-steps"); if (!box || !box.offsetParent) return null;
  const all = [...box.querySelectorAll(".step[data-i]")]; if (!all.length) return null;
  return { i: Math.max(0, all.findIndex((s) => s.classList.contains("cur"))) + 1, n: all.length };
}

/* ── The floating pill shown above an open lesson point ── */
const pill = document.createElement("div"); pill.id = "tn-pill"; pill.hidden = true; pill.setAttribute("aria-hidden", "true");
pill.innerHTML = '<div class="tn-scrub"></div><span class="tn-pl"></span><b class="tn-pn"></b>';
const pillMap = mapBtn.cloneNode(true); pillMap.removeAttribute("aria-hidden"); pill.appendChild(pillMap);
document.body.appendChild(pill);
let pillOn = false, pillT = 0;
function paintPill(c, t, bk, fill) {
  if (!pillOn) return;
  const sc = pill.querySelector(".tn-scrub"), k = segsKey();
  if (sc.dataset.k === k) { const b = sc.querySelector(".tn-seg.cur > b"); if (b) b.style.width = fill + "%"; }
  else { sc.innerHTML = scrub.innerHTML; sc.dataset.k = k; }
  pill.querySelector(".tn-pl").textContent = t.title;
  pill.querySelector(".tn-pn").textContent = bk ? bk.i + "/" + bk.n : "";
}
document.addEventListener("zc:change", (e) => {
  const on = !!(e.detail && e.detail.matches && e.detail.matches("#s-steps .step[data-i]")) && !nav.hidden;
  if (on === pillOn) { if (on) paint(); return; }
  pillOn = on; clearTimeout(pillT);
  if (on) { pill.hidden = false; pill.querySelector(".tn-scrub").dataset.k = ""; paint(); requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.add("in"))); }
  else { pill.classList.remove("in"); pillT = setTimeout(() => { if (!pillOn) pill.hidden = true; }, 360); }
});
/* The map button in the pill closes the card first, so picking a topic doesn't change the lesson under it. */
pillMap.addEventListener("click", () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); setTimeout(openMap, 0); });

function indexAt(x) {
  const segs = [...scrub.querySelectorAll(".tn-seg")];
  let best = 0, d = Infinity;
  segs.forEach((s, i) => { const r = s.getBoundingClientRect(), m = Math.abs(x - (r.left + r.width / 2)); if (m < d) { d = m; best = i; } });
  return best;
}
function hover(x) {
  const i = indexAt(x);
  if (i !== hot) {
    scrub.querySelectorAll(".tn-seg.hot").forEach((s) => s.classList.remove("hot"));
    const s = scrub.querySelector(`.tn-seg[data-i="${i}"]`); if (s) s.classList.add("hot");
    hot = i;
    if (!bub) { bub = document.createElement("div"); bub.className = "tn-bub"; scrub.appendChild(bub); }
    bub.innerHTML = `<small>${esc(topics[i].group)} · ${i + 1} of ${topics.length}</small>${esc(topics[i].title)}`;
  }
  const r = scrub.getBoundingClientRect(), w = bub.offsetWidth;
  bub.style.left = Math.max(0, Math.min(r.width - w, x - r.left - w / 2)) + "px";
}
function endScrub(jump) {
  const i = hot; hot = -1;
  if (bub) { bub.remove(); bub = null; }
  scrub.querySelectorAll(".tn-seg.hot").forEach((s) => s.classList.remove("hot"));
  if (jump && i >= 0 && topics[i] && !topics[i].cur) topics[i].el.click();
}
let dragging = false;
scrub.addEventListener("pointerdown", (e) => { dragging = true; try { scrub.setPointerCapture(e.pointerId); } catch (x) {} hover(e.clientX); e.preventDefault(); });
/* With a mouse the bubble follows the pointer without pressing; a click jumps. */
scrub.addEventListener("pointermove", (e) => { if (dragging || e.pointerType === "mouse") hover(e.clientX); });
scrub.addEventListener("pointerleave", () => { if (!dragging) endScrub(false); });
scrub.addEventListener("pointerup", () => { if (dragging) { dragging = false; endScrub(true); } });
scrub.addEventListener("pointercancel", () => { dragging = false; endScrub(false); });
scrub.addEventListener("keydown", (e) => {
  const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
  const t = topics[curIndex() + d]; if (t) t.el.click();
  e.preventDefault(); e.stopPropagation();
});

/* ── Metro map sheet ── */
let sheet = null, back = null, map = null;
function paintMap() {
  const groups = [];
  topics.forEach((t, i) => (groups[t.g] = groups[t.g] || []).push(i));
  const seen = topics.filter((t) => t.done || t.cur).length;
  sheet.querySelector(".tn-grab span").textContent = seen + " of " + topics.length + " visited";
  map.innerHTML = groups.map((ix, g) => `<section class="tn-ln" style="--c:${LINES[g % LINES.length]}"><h3>${esc(topics[ix[0]].group || "Topics")}</h3>${ix.map((i) => {
    const t = topics[i];
    const un = t.done && api ? `<button type="button" class="tn-un" data-un="${i}" title="Unmark as visited" aria-label="Unmark ${esc(t.title)} as visited"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` : "";
    return `<div class="tn-st${t.cur ? " cur" : t.done ? " done" : ""}"><button type="button" class="tn-go" data-i="${i}"${t.cur ? ' aria-current="true"' : ""}><span class="k">${i + 1}</span><span>${esc(t.title)}</span>${t.bm ? '<span class="tn-bm" title="Has bookmarked points" aria-label="Has bookmarked points"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg></span>' : ""}${t.cur ? '<span class="here">You are here</span>' : ""}</button>${un}</div>`;
  }).join("")}</section>`).join("");
  const rs = sheet.querySelector(".tn-reset");
  rs.hidden = !api || !topics.some((t) => t.done);
  if (rs.hidden) disarm();
}
/* Reset asks twice: the first tap arms the button, a second tap within a few seconds clears the marks. */
const api = window.REHEARSAL_VISITED || null;
let armed = 0;
function disarm() { clearTimeout(armed); armed = 0; const rs = sheet && sheet.querySelector(".tn-reset"); if (rs) { rs.classList.remove("arm"); rs.textContent = "Reset"; } }
function resetTap() {
  const rs = sheet.querySelector(".tn-reset");
  if (!armed) { rs.classList.add("arm"); rs.textContent = "Tap again to clear"; armed = setTimeout(disarm, 4000); return; }
  disarm(); api.reset();
}
function openMap() {
  if (!sheet) {
    back = document.createElement("div"); back.className = "tn-back";
    sheet = document.createElement("div"); sheet.className = "tn-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", "All topics");
    sheet.innerHTML = `<div class="tn-grab"><i></i><div><b>All topics</b><span></span><button type="button" class="tn-reset" title="Clear the visited marks">Reset</button></div></div><div class="tn-map"></div>`;
    map = sheet.querySelector(".tn-map");
    back.addEventListener("click", closeMap);
    map.addEventListener("click", (e) => {
      const u = e.target.closest(".tn-un");
      if (u) { const top = map.scrollTop; api.unmark(+u.dataset.un); paint(); map.scrollTop = top; return; }
      const b = e.target.closest(".tn-go"); if (!b) return;
      const t = topics[+b.dataset.i]; closeMap(); if (t && !t.cur) t.el.click();
    });
    sheet.querySelector(".tn-reset").addEventListener("click", resetTap);
    /* Drag the handle down to close. */
    const grab = sheet.querySelector(".tn-grab"); let y0 = null;
    grab.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; y0 = e.clientY; try { grab.setPointerCapture(e.pointerId); } catch (x) {} sheet.style.transition = "none"; });
    grab.addEventListener("pointermove", (e) => { if (y0 != null) sheet.style.transform = "translateY(" + Math.max(0, e.clientY - y0) + "px)"; });
    const drop = (e) => { if (y0 == null) return; const dy = e.clientY - y0; y0 = null; sheet.style.transition = ""; sheet.style.transform = ""; if (dy > 70 || Math.abs(dy) < 4) closeMap(); };
    grab.addEventListener("pointerup", drop); grab.addEventListener("pointercancel", drop);
  }
  document.body.append(back, sheet);
  paintMap();
  document.documentElement.style.overflow = "hidden";
  requestAnimationFrame(() => { document.documentElement.classList.add("tn-on"); const c = map.querySelector(".tn-st.cur .tn-go"); if (c) { c.scrollIntoView({ block: "center" }); c.focus({ preventScroll: true }); } });
  setTimeout(() => document.documentElement.classList.add("tn-on"), 60);   /* in case no frame is drawn (hidden tab) */
}
function closeMap() {
  if (!sheet || !sheet.isConnected) return;
  document.documentElement.classList.remove("tn-on"); document.documentElement.style.overflow = "";
  setTimeout(() => { back.remove(); sheet.remove(); }, 260);
  line.focus({ preventScroll: true });
}
line.addEventListener("click", openMap);
mapBtn.addEventListener("click", openMap);
/* While the map is open, keep keys away from the page shortcuts and let Esc close it. */
window.addEventListener("keydown", (e) => {
  if (!sheet || !sheet.isConnected) return;
  if (e.key === "Escape") { closeMap(); e.preventDefault(); }
  e.stopPropagation();
}, true);

let due = 0;
new MutationObserver(() => { if (!due && !dragging) due = setTimeout(() => { due = 0; paint(); }, 30); })
  .observe(strip, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden", "title"] });
/* The current block changes whenever the lesson list is redrawn. */
const steps = document.getElementById("s-steps");
if (steps) new MutationObserver(() => { if (!due && !dragging) due = setTimeout(() => { due = 0; paint(); }, 30); }).observe(steps, { childList: true });
paint();
})();
