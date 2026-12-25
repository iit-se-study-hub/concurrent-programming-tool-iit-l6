/* Minimal top bar, shared by FM Rehearsal and CP Rehearsal (identical copies: edit one, copy it over). Loaded last, after every script that adds buttons to the header.
   It does not rebuild anything: it moves the existing buttons so their own handlers keep working.
   One row:  title · 4 main modes · More ▾ · search icon · timer chip · Focus · settings ▾
   - The other mode buttons go in the More menu, which stays inside nav.modes so app.js still updates them.
   - Theme, language, glass, Voice, Reset and Report a mistake go in the settings menu.
   - Hide top bar and Full screen stay in the bar, at the far right.
   - Focus and Ask AI (CP only) stay in the bar as round icons.
   - <b data-short="CP"> on the title gives a short name for phones.
   - <script src="topbar.js" data-keep="5"> sets how many modes stay visible (default 4).
   - The topic line and its progress bar sit side by side on one line (wide screens). */
(() => {
const KEEP = +((document.currentScript && document.currentScript.dataset.keep) || 4);
const d = document, bar = d.querySelector("header.top .bar");
if (!bar) return;
const modes = bar.querySelector(".modes"), prefs = bar.querySelector(".prefs"), clock = bar.querySelector(".clock");
if (!modes || !prefs || !clock) return;
const T = (s) => (window.I18N && I18N.tr ? I18N.tr(s) : s);
const svg = (p) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
const ICON = {
  more: svg('<path d="M6 9l6 6 6-6"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
  pause: svg('<path d="M8 5h3v14H8zM13 5h3v14h-3z"/>')
};

const st = d.createElement("style");
st.textContent = `
header.top .bar { flex-wrap: nowrap; gap: 10px; padding-block: 6px }
header.top .brand { flex: 0 0 auto; margin-right: 4px }
header.top .brand b { font-size: 16px; white-space: nowrap }
header.top .brand span { display: none }
header.top .modes { flex: 0 1 auto; min-width: 0; overflow: visible }
.tb-more { position: relative; display: flex }
.tb-more > .tb-mbtn { display: flex; align-items: center; gap: 3px }
.tb-more > .tb-mbtn.on { background: var(--accent); color: var(--surface) }
.tb-sp { flex: 1 1 0; min-width: 0 }
.tb-ic { border: 1px solid var(--line); background: var(--surface); color: var(--muted); width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; padding: 0; flex: 0 0 auto }
.tb-ic:hover, .tb-ic[aria-expanded="true"] { color: var(--accent); border-color: var(--accent) }
.tb-ic svg, .tb-mbtn svg, .tb-go svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; display: block }
.tb-mbtn svg { width: 14px; height: 14px }
.tb-pop { position: absolute; top: calc(100% + 8px); z-index: 30; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 12px 32px rgba(0,0,0,.18); padding: 8px; display: flex; flex-direction: column; gap: 2px; min-width: 200px }
.tb-pop[hidden] { display: none }
.tb-more .tb-pop { left: 0 }
.tb-more .tb-pop button { text-align: left; border-radius: 9px; padding: 8px 12px; color: var(--fg) }
.tb-more .tb-pop button:hover { background: var(--sunk) }
.tb-more .tb-pop button[aria-pressed="true"] { background: var(--accent); color: var(--surface) }
.tb-set { position: relative; flex: 0 0 auto }
.tb-set .tb-pop { right: 0; gap: 4px; padding: 10px 12px 12px; width: 270px; max-width: calc(100vw - 24px); box-sizing: border-box }
.tb-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 40px; font-size: 13px; color: var(--muted); font-weight: 600 }
.tb-row[hidden] { display: none }
.tb-row > div { display: flex; align-items: center; gap: 6px }
.tb-set .prefs { display: none }
.tb-acts { display: flex; flex-wrap: wrap; gap: 6px; border-top: 1px solid var(--line); padding-top: 10px; margin-top: 4px }
.tb-acts .btn { font-size: 13px; padding: 6px 11px }
.tb-acts .rp-open span { display: inline !important }
header.top .clock > .fs { flex: 0 0 auto; padding: 2px }
header.top .clock > .fs button { width: 30px; height: 30px }
.tb-sw { position: relative; width: 44px; height: 26px; border-radius: 999px; border: 0; padding: 0; background: var(--line); flex: 0 0 auto; transition: background .15s }
.tb-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--surface); box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: transform .15s }
.tb-sw[aria-checked="true"] { background: var(--accent) }
.tb-sw[aria-checked="true"]::after { transform: translateX(18px) }
.tb-acts .rp-open { display: inline-flex; align-items: center; gap: 6px }
header.top .clock { flex: 0 0 auto; gap: 6px }
header.top .clock .t { padding: 0; background: none; border: 0; font-size: 13px }
.tb-timer { display: flex; align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 999px; padding: 2px 2px 2px 11px; background: var(--sunk) }
.tb-go { width: 28px; height: 28px; border-radius: 50% !important; padding: 0 !important; display: grid !important; place-items: center; font-size: 0 !important; min-width: 0 }
.tb-go svg { width: 13px; height: 13px; fill: currentColor; stroke: none }
/* The search keeps a 34px slot in the row; opened, its field slides out leftwards OVER the tabs instead of squeezing them under it. */
header.top .lsearch { --lsw: min(300px, 40vw); flex: 0 0 auto; width: 34px; height: 34px; max-width: none }
header.top .lsearch input { position: absolute; z-index: 3; top: 0; right: 0; width: 100%; box-sizing: border-box; height: 34px; cursor: pointer; transition: width .18s }
header.top .lsearch .ico, header.top .lsearch .clr, header.top .lsearch kbd { z-index: 4 }
header.top .lsearch .ico { transition: left .18s }
header.top .lsearch:focus-within input, header.top .lsearch:has(input:not(:placeholder-shown)) input { width: var(--lsw); box-shadow: 0 6px 20px rgba(0,0,0,.12) }
header.top .lsearch:focus-within .ico, header.top .lsearch:has(input:not(:placeholder-shown)) .ico { left: calc(34px - var(--lsw) + 9px) }
header.top .lsearch .res { left: auto; right: 0 }
header.top .lsearch:not(:focus-within):not(:has(input:not(:placeholder-shown))) input { padding-right: 0 }
header.top .lsearch:not(:focus-within):not(:has(input:not(:placeholder-shown))) input::placeholder { color: transparent }
header.top .lsearch:not(:focus-within):not(:has(input:not(:placeholder-shown))) kbd { display: none }
header.top .lsearch:focus-within input { cursor: text }
header.top .lsearch:not(:focus-within):not(:has(input:not(:placeholder-shown))) .ico { left: 9px }
.fc-open.tb-focus { width: 34px; height: 34px; padding: 0 !important; justify-content: center; font-size: 0 !important; gap: 0 !important; border-radius: 50% }
.fc-open.tb-focus svg { margin: 0 !important }
header.top .ak-open.tb-focus { width: 34px; height: 34px; padding: 0; font-size: 0; gap: 0; justify-content: center; border-radius: 50% }
header.top .ak-open.tb-focus span { display: none }
@media (min-width: 641px) {
  #tnav { display: flex; align-items: center; gap: 14px; padding-bottom: 4px }
  #tnav .tn-line { flex: 0 1 auto; width: auto; max-width: 48%; order: -1 }
  #tnav .tn-line .t { font-size: 13.5px }
  #tnav .tn-scrub { flex: 1 1 0; min-width: 0 }
  #tnav .tn-seg { height: 6px }
}
@media (max-width: 1100px) { header.top .brand { display: none } }
@media (max-width: 640px) {
  header.top { position: relative; z-index: 6 }
  header.top .bar { flex-wrap: wrap; gap: 6px 6px }
  header.top .brand { display: flex; flex: 1 1 0 }
  header.top .brand b[data-short] { font-size: 0 }
  header.top .brand b[data-short]::after { content: attr(data-short); font-size: 15px }
  header.top .modes { order: 9; flex: 1 1 100%; overflow-x: auto }
  header.top .clock { flex: 0 0 auto }
  header.top .lsearch { order: 0; flex: 0 0 auto }
  header.top .clock { gap: 4px }
  header.top .brand { flex: 1 0 auto; min-width: max-content }
  .tb-ic, .fc-open.tb-focus, header.top .ak-open.tb-focus { width: 30px; height: 30px }
  header.top .lsearch { width: 30px; height: 30px; --lsw: min(220px, 55vw) }
  header.top .lsearch input { height: 30px }
  header.top .lsearch:not(:focus-within):not(:has(input:not(:placeholder-shown))) .ico { left: 7px }
  /* phones: the tabs have their own row, so the box simply grows to the right in place */
  header.top .lsearch:focus-within, header.top .lsearch:has(input:not(:placeholder-shown)) { width: var(--lsw) }
  header.top .lsearch:focus-within input, header.top .lsearch:has(input:not(:placeholder-shown)) input { width: 100%; box-shadow: none }
  header.top .lsearch:focus-within .ico, header.top .lsearch:has(input:not(:placeholder-shown)) .ico { left: 7px }
  header.top .lsearch .res { left: 0; right: auto }
  .tb-timer { padding-left: 8px; gap: 4px }
  .tb-go { width: 24px; height: 24px }
  header.top .clock > .fs button { width: 26px; height: 26px }
  .tb-more .tb-pop { position: fixed; left: 12px; right: 12px; top: auto; margin-top: 8px }
}`;
d.head.appendChild(st);

/* ── Modes: the first KEEP stay (fewer when the bar is narrow, see fit), the rest go into More ── */
const all = [...modes.querySelectorAll(":scope > button")];
const more = d.createElement("span"); more.className = "tb-more";
const mbtn = d.createElement("button"); mbtn.type = "button"; mbtn.className = "tb-mbtn";
mbtn.setAttribute("aria-haspopup", "true"); mbtn.setAttribute("aria-expanded", "false");
const mpop = d.createElement("div"); mpop.className = "tb-pop"; mpop.hidden = true;
all.slice(KEEP).forEach((b) => mpop.appendChild(b));
more.append(mbtn, mpop); modes.appendChild(more);
const paintMore = () => {
  const on = mpop.querySelector("button[aria-pressed='true']");
  mbtn.innerHTML = '<span data-dyn>' + (on ? on.textContent : T("More")) + "</span>" + ICON.more;
  mbtn.classList.toggle("on", !!on);
};
paintMore();
new MutationObserver(paintMore).observe(mpop, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
mpop.addEventListener("click", (e) => { if (e.target.closest("button")) close(); });

/* ── Settings menu: prefs + Voice, Reset, Report ── */
const set = d.createElement("div"); set.className = "tb-set";
const sbtn = d.createElement("button"); sbtn.type = "button"; sbtn.className = "tb-ic";
sbtn.title = T("Settings"); sbtn.setAttribute("aria-label", T("Settings")); sbtn.setAttribute("aria-haspopup", "true"); sbtn.setAttribute("aria-expanded", "false");
sbtn.innerHTML = ICON.gear;
const spop = d.createElement("div"); spop.className = "tb-pop"; spop.hidden = true;
const focusBtn = prefs.querySelector(".fc-open");
/* Labelled rows. The controls are moved in each time the menu opens, because some scripts
   (fullscreen.js) add theirs to .prefs after this one runs. .prefs stays in the menu, empty and hidden. */
const ROWS = [["Theme", ".theme"], ["Language", ".lang"], ["Glass", ".zc-headglass"]];
const rows = ROWS.map(([label]) => { const r = d.createElement("div"); r.className = "tb-row"; r.innerHTML = "<span>" + T(label) + "</span><div></div>"; return r; });
function fill() {
  ROWS.forEach(([, sel], i) => {
    const box = rows[i].lastChild;
    prefs.querySelectorAll(":scope > " + sel.split(", ").join(", :scope > ")).forEach((el) => box.appendChild(el));
    rows[i].hidden = !box.querySelector(":scope > :not([hidden])");
  });
}
const acts = d.createElement("div"); acts.className = "tb-acts";
["voice-btn", "reset"].forEach((id) => { const b = d.getElementById(id); if (b) acts.appendChild(b); });
const rp = clock.querySelector(".rp-open"); if (rp) acts.appendChild(rp);
/* Lesson buttons: show or hide the floating Previous / Next bar (navtoggle.js), on any screen. */
const navRow = d.createElement("div"); navRow.className = "tb-row tb-navrow";
navRow.innerHTML = "<span>" + T("Lesson buttons") + '</span><button type="button" class="tb-sw" role="switch" aria-checked="false" aria-label="' + T("Show lesson buttons") + '"></button>';
const sw = navRow.querySelector(".tb-sw");
const paintSw = () => { const N = window.REHEARSAL_NAV; navRow.hidden = !N; if (N) sw.setAttribute("aria-checked", String(!N.off)); };
sw.addEventListener("click", () => { const N = window.REHEARSAL_NAV; if (N) { N.set(!N.off); paintSw(); } });
/* Lesson layout: Split = the topic beside its points (default); Full = one wide column, each picture beside its text. */
const paneRow = d.createElement("div"); paneRow.className = "tb-row tb-panerow";
paneRow.innerHTML = "<span>" + T("Layout") + '</span><div class="lang" role="group" aria-label="' + T("Lesson layout") + '"><button type="button" data-pane="0" title="' + T("Topic beside its points") + '">' + T("Split") + '</button><i aria-hidden="true"></i><button type="button" data-pane="1" title="' + T("One wide column, pictures beside the text") + '">' + T("Full") + "</button></div>";
const html = d.documentElement;
const paintPane = () => { const on = html.classList.contains("one-pane"); paneRow.querySelectorAll("[data-pane]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.pane === "1") === on))); };
paneRow.addEventListener("click", (e) => { const b = e.target.closest("[data-pane]"); if (!b) return; const on = b.dataset.pane === "1"; html.classList.toggle("one-pane", on); try { localStorage.setItem("rehearsal:one-pane", on ? "1" : "0"); } catch (x) {} paintPane(); });
paneRow.hidden = !d.querySelector(".stage");
spop.append(...rows, navRow, paneRow, acts, prefs); fill(); paintSw(); paintPane(); set.append(sbtn, spop);

/* ── Timer chip: time + round play/pause ── */
const go = d.getElementById("go"), total = d.getElementById("total");
const chip = d.createElement("span"); chip.className = "tb-timer";
clock.insertBefore(chip, clock.firstChild);
if (total) chip.appendChild(total);
if (go) {
  chip.appendChild(go); go.classList.add("tb-go");
  const paintGo = () => {
    const txt = go.textContent.trim(); if (!txt) return;
    const run = txt === T("Pause") || txt === "Pause";
    go.title = txt; go.setAttribute("aria-label", txt);
    go.innerHTML = run ? ICON.pause : ICON.play;
  };
  paintGo();
  new MutationObserver(() => { if (go.textContent.trim()) paintGo(); }).observe(go, { childList: true, characterData: true, subtree: true });
}

/* ── Order in the bar ── */
const sp = d.createElement("span"); sp.className = "tb-sp";
modes.after(sp);
const ls = clock.querySelector(".lsearch"); if (ls) clock.insertBefore(ls, chip);
if (focusBtn) { focusBtn.classList.add("tb-focus"); focusBtn.setAttribute("aria-label", focusBtn.textContent.trim() || "Focus"); clock.appendChild(focusBtn); }
const ask = clock.querySelector(".ak-open");
if (ask) { ask.classList.add("tb-focus"); ask.setAttribute("aria-label", "Ask AI"); clock.appendChild(ask); }
clock.appendChild(set);
/* Hide top bar and Full screen stay in the bar, top right. fullscreen.js may add them to .prefs after this runs. */
const placeFs = () => { const fs = prefs.querySelector(":scope > .fs"); if (fs) clock.appendChild(fs); };
placeFs(); new MutationObserver(placeFs).observe(prefs, { childList: true });
if (ls) ls.addEventListener("click", () => { const i = ls.querySelector("input"); if (i) i.focus(); });

/* ── Tabs that don't fit go into More (last one first) and come back when there's room, so they never slide under the
   icons. Phones keep all of theirs: there the tabs have their own row that scrolls sideways. ── */
const phone = matchMedia("(max-width: 640px)");
function fit() {
  if (!modes.offsetWidth) return;
  all.slice(0, KEEP).forEach((b) => modes.insertBefore(b, more));
  paintMore();
  if (!phone.matches) for (let i = Math.min(KEEP, all.length) - 1; i >= 0 && more.getBoundingClientRect().right > modes.getBoundingClientRect().right; i--) { mpop.prepend(all[i]); paintMore(); }
}
fit();
if (window.ResizeObserver) { const ro = new ResizeObserver(() => fit()); ro.observe(bar); ro.observe(clock); }
/* another tab or language changes the label on the More button, and so what fits */
new MutationObserver(() => fit()).observe(d.body, { attributes: true, attributeFilter: ["data-mode"] });
new MutationObserver(() => fit()).observe(d.documentElement, { attributes: true, attributeFilter: ["lang"] });
if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);

/* ── Open / close the two menus ── */
function close() {
  mpop.hidden = true; mbtn.setAttribute("aria-expanded", "false");
  spop.hidden = true; sbtn.setAttribute("aria-expanded", "false");
}
function toggle(pop, btn) { const open = pop.hidden; close(); pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); }
mbtn.addEventListener("click", (e) => { e.stopPropagation(); toggle(mpop, mbtn); });
sbtn.addEventListener("click", (e) => { e.stopPropagation(); fill(); paintSw(); toggle(spop, sbtn); });
d.addEventListener("click", (e) => { if (!e.target.closest(".tb-more, .tb-set")) close(); });
d.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
/* Voice and Report open their own panels: close the menu so the two don't stack. */
acts.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b.id !== "reset") setTimeout(close, 0); });
})();
