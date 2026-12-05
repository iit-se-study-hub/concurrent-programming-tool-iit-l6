/* Report a mistake: lets a reader pick any block on the page and send a note about it.
   No backend of our own: the note is posted to Web3Forms, which emails it to the site owner.
   Shared by CP Rehearsal and FM Rehearsal. Set up with attributes on the script tag:
     <script src="report.js" data-app="CP Rehearsal" data-key="WEB3FORMS_ACCESS_KEY"></script>
   The access key is meant to be public (it only allows sending to the owner's inbox). */
(() => {
const me = document.currentScript;
const APP = (me && me.dataset.app) || document.title || "Rehearsal";
const KEY = ((me && me.dataset.key) || "").trim();
const ENDPOINT = "https://api.web3forms.com/submit";
/* What counts as one block. The innermost match under the pointer wins. */
const BLOCKS = [".step", "details.qa", ".chunk", ".xpts li", ".w", ".key", ".ptimg", ".diagram", "figure", ".mhead", ".card", "#lb"].join(",");
const COOLDOWN = 15000;   /* ms between two sends from one tab, so a stuck finger cannot flood the inbox */

const css = `
.rp-open { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap }
.rp-open svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round }
@media (max-width: 620px) { header .rp-open span { display: none } header .rp-open { padding-inline: 9px } }
.rp-flag { flex: 0 0 auto; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; margin: 0; border-radius: 50%; border: 1px solid var(--line, #D5DCE8);
  background: var(--surface, #fff); color: var(--muted, #586378); vertical-align: middle; cursor: pointer }
.rp-flag:hover, .rp-flag:focus-visible { color: var(--over, #B91C1C); border-color: var(--over, #B91C1C) }
.rp-flag svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none }
.rp-flag.rp-abs { position: absolute; top: 8px; right: 8px; z-index: 1; box-shadow: 0 1px 4px rgba(0,0,0,.18) }
.rp-flag.rp-abs.rp-low { top: auto; bottom: 8px }
.rp-flag.rp-side { margin-left: 4px }
.rp-pair { white-space: nowrap }
.from > .rp-flag { margin-left: auto }
.sayrow > .rp-flag { margin-left: 6px }
.sayrow:has(> .rp-flag) > :first-child { margin-right: auto }
.lb-bar > .rp-flag { width: 34px; height: 34px; background: #0E1420; color: #EEF2F8; border-color: #2B3A55 }
@media print { .rp-flag, .rp-open { display: none !important } }
.rp-float { position: fixed; left: max(12px, env(safe-area-inset-left, 0px)); bottom: max(12px, env(safe-area-inset-bottom, 0px)); z-index: 6; box-shadow: 0 6px 24px rgba(0,0,0,.18) }
.rp-bar { position: fixed; left: 50%; top: max(10px, env(safe-area-inset-top, 0px)); transform: translateX(-50%); z-index: 40; display: flex; align-items: center; gap: 10px;
  max-width: calc(100vw - 24px); padding: 8px 10px 8px 14px; border-radius: 999px; background: var(--fg, #0B1220); color: var(--bg, #fff);
  font: 600 13.5px/1.3 var(--f-display, system-ui, sans-serif); box-shadow: 0 8px 28px rgba(0,0,0,.3) }
.rp-bar button { border: 1px solid currentColor; background: none; color: inherit; border-radius: 999px; padding: 4px 11px; font: inherit; font-size: 12.5px; white-space: nowrap }
html.rp-pick, html.rp-pick * { cursor: crosshair !important }
html.rp-pick .rp-bar, html.rp-pick .rp-bar * { cursor: pointer !important }
.rp-hot { outline: 3px solid var(--over, #B91C1C) !important; outline-offset: 3px; border-radius: var(--r, 10px) }
.rp-dlg { width: min(520px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); overflow-y: auto; padding: 18px; border: 1px solid var(--line, #D5DCE8); border-radius: 14px;
  background: var(--surface, #fff); color: var(--fg, #0B1220); font: 15px/1.5 var(--f-display, system-ui, sans-serif); box-shadow: 0 16px 48px rgba(0,0,0,.3) }
.rp-dlg::backdrop { background: rgba(3,5,10,.55) }
.rp-dlg h2 { margin: 0 0 2px; font-size: 18px }
.rp-dlg .rp-where { margin: 0 0 10px; font-size: 12.5px; color: var(--muted, #586378) }
.rp-dlg blockquote { margin: 0 0 12px; padding: 8px 10px; max-height: 110px; overflow-y: auto; border-left: 3px solid var(--over, #B91C1C); border-radius: 4px;
  background: var(--sunk, #E8ECF3); font: 13.5px/1.45 var(--f-script, Georgia, serif); overflow-wrap: anywhere }
.rp-dlg label { display: block; margin: 10px 0 4px; font-weight: 600; font-size: 13px }
.rp-dlg label small { font-weight: 400; color: var(--muted, #586378) }
.rp-dlg textarea, .rp-dlg input[type="email"] { width: 100%; padding: 8px 10px; border: 1px solid var(--line, #D5DCE8); border-radius: 8px; background: var(--bg, #F3F5F9); color: inherit; font: inherit; font-size: 16px }
.rp-dlg textarea { min-height: 110px; resize: vertical }
.rp-dlg .rp-trap { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0 }
.rp-dlg .rp-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px }
.rp-dlg .rp-msg { flex: 1 1 160px; margin: 0; font-size: 13px; color: var(--muted, #586378) }
.rp-dlg .rp-msg.bad { color: var(--over, #B91C1C) }
.rp-dlg .rp-msg.ok { color: var(--good, #047857); font-weight: 600 }
.rp-dlg .rp-note { margin: 10px 0 0; font-size: 12px; color: var(--muted, #586378) }
/* on-screen keyboard up: the form sits in the part of the screen the keyboard leaves free */
.rp-dlg.rp-kb { margin: 0 auto; bottom: auto; padding: 12px 14px }
.rp-dlg.rp-kb .rp-where, .rp-dlg.rp-kb .rp-note { display: none }
.rp-dlg.rp-kb blockquote { max-height: 3.4em; margin-bottom: 6px }
.rp-dlg.rp-kb textarea { min-height: 72px }
.rp-dlg.rp-kb .rp-row { margin-top: 8px }
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

/* ── The button that starts it ── */
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';
const open = document.createElement("button");
open.type = "button"; open.className = "btn rp-open"; open.title = "Report a mistake: pick the part of the page that is wrong"; open.setAttribute("aria-label", "Report a mistake");
open.innerHTML = FLAG + "<span>Report a mistake</span>";
const home = document.querySelector("header .clock");
if (home) home.appendChild(open); else { open.classList.add("rp-float"); document.body.appendChild(open); }

/* ── A small flag on every block: one tap reports that block ──
   The page redraws its blocks often (innerHTML), so the flags are put back whenever the page changes.
   Where a block has a row of small buttons (page links, read aloud) the flag joins that row;
   otherwise it sits in the block's corner. A block inside another block shares the outer one's flag. */
const ROWS = ":scope > .sh, :scope > summary, :scope > .ws, :scope > .sayrow, :scope > .from";
function flagBtn(cls) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "rp-flag" + (cls ? " " + cls : ""); b.innerHTML = FLAG;
  b.title = "Report a mistake in this part"; b.setAttribute("aria-label", "Report a mistake in this part");
  return b;
}
function decorate() {
  document.querySelectorAll(BLOCKS).forEach((el) => {
    if (el.id === "lb" || el.closest(".rp-dlg") || el.querySelector(".rp-flag") || el.parentElement.closest(BLOCKS)) return;
    const row = el.querySelector(ROWS);
    if (row) { row.appendChild(flagBtn()); return; }
    const tts = !el.matches(".chunk") && el.querySelector(".tts");   /* a picture caption or intro line: sit beside its read-aloud button */
    if (tts) {   /* keep the two icons together, so the flag never drops to a line of its own */
      const pair = document.createElement("span"); pair.className = "rp-pair";
      tts.before(pair); pair.append(tts, flagBtn("rp-side")); return;
    }
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.appendChild(flagBtn("rp-abs" + (el.matches(".chunk") ? " rp-low" : "")));
  });
  const close = document.getElementById("lb-close");   /* the slide viewer: flag the page being shown */
  if (close && !close.parentElement.querySelector(".rp-flag")) close.before(flagBtn());
}
let due = 0;
new MutationObserver(() => { if (!due) due = setTimeout(() => { due = 0; decorate(); }, 60); }).observe(document.body, { childList: true, subtree: true });
decorate();

/* ── Pick mode: the next tap chooses the block ── */
let picking = false, hot = null, bar = null;
/* Pages without named blocks (playground, coursework overview) fall back to the nearest paragraph, list item, table or heading. */
const LOOSE = "p, li, pre, table, dl, h1, h2, h3, h4";
const blockAt = (t) => (t && t.closest && !t.closest(".rp-bar, .rp-dlg, .rp-open")) ? (t.closest(BLOCKS) || (t.closest("main") && t.closest(LOOSE)) || null) : null;
function setHot(el) { if (hot === el) return; if (hot) hot.classList.remove("rp-hot"); hot = el; if (hot) hot.classList.add("rp-hot"); }
function startPick() {
  if (picking) return stopPick();
  picking = true; document.documentElement.classList.add("rp-pick");
  bar = document.createElement("div"); bar.className = "rp-bar"; bar.setAttribute("role", "status");
  bar.innerHTML = '<span>Tap the part that is wrong</span><button type="button" data-rp="page">Whole page</button><button type="button" data-rp="cancel">Cancel</button>';
  document.body.appendChild(bar);
}
function stopPick() { picking = false; setHot(null); document.documentElement.classList.remove("rp-pick"); if (bar) { bar.remove(); bar = null; } }
open.addEventListener("click", startPick);
document.addEventListener("pointermove", (e) => { if (picking) setHot(blockAt(e.target)); }, true);
/* Capture phase, so the tap never reaches the page's own handlers (next point, read aloud, open slide...). */
document.addEventListener("click", (e) => {
  const f = e.target.closest && e.target.closest(".rp-flag");
  if (f) { e.preventDefault(); e.stopPropagation(); if (picking) stopPick(); openForm(f.closest(BLOCKS)); return; }
  if (!picking) return;
  if (e.target.closest(".rp-open")) return;
  e.preventDefault(); e.stopPropagation();
  const b = e.target.closest("[data-rp]");
  if (b) { const whole = b.dataset.rp === "page"; stopPick(); if (whole) openForm(null); return; }
  if (e.target.closest(".rp-bar")) return;
  const el = blockAt(e.target);
  stopPick(); openForm(el);
}, true);
/* While picking or typing a report, keep keys away from the page shortcuts (Space = next point, T = timer...). */
window.addEventListener("keydown", (e) => {
  if (picking) { if (e.key === "Escape") { stopPick(); e.preventDefault(); } e.stopPropagation(); return; }
  if (dlg && dlg.open && e.key !== "Escape") e.stopPropagation();
}, true);

/* ── Describe where the block is, in words the owner can find again ── */
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
/* Read the block piece by piece. textContent would glue separate lines together, and innerText skips anything
   hidden (a closed question's answer), so walk the text nodes, put a space between them and tidy the punctuation. */
function readable(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
  while (w.nextNode()) if (!w.currentNode.parentElement.closest("button.tts, svg, .rp-open, .rp-flag")) out.push(w.currentNode.nodeValue);
  return out.join(" ").replace(/[\s⁠]+/g, " ").replace(/ ([,.;:!?)\]])/g, "$1").replace(/([(\[]) /g, "$1");
}
function describe(el) {
  const mode = clean((document.querySelector(".modes button[aria-pressed='true']") || {}).textContent);
  const view = [...document.querySelectorAll("main .view")].find((v) => !v.hidden);
  const h = (el && el.closest(".view, #lb") || view || document).querySelector("h1, h2, #lb-title");
  const title = clean(h && h.textContent);
  let kind = "Whole page", text = "";
  if (el) {
    const chip = clean((el.querySelector(".chip") || {}).textContent);
    kind = el.id === "lb" ? "Slide page " + clean((document.getElementById("lb-sub") || {}).textContent)
      : el.matches(".step") ? "Lesson point " + (+el.dataset.i + 1) + (chip ? " (" + chip + ")" : "")
      : el.matches("details.qa") ? "Practice question"
      : el.matches(".chunk") ? "Code piece"
      : el.matches(".xpts li") ? "Marking point"
      : el.matches(".w") ? "Word-list entry"
      : el.matches(".key") ? "Key line"
      : el.matches(".ptimg, figure, .diagram") ? "Picture or diagram"
      : el.matches(".card") ? "Question card" : "Block";
    const img = el.matches("img") ? el : el.querySelector("img");
    text = clean(el.id === "lb" ? "" : readable(el)) || (img ?clean(img.getAttribute("alt") || img.getAttribute("src")) : "");
  }
  return { where: [mode, title].filter(Boolean).join(" › "), kind, text: cut(text, 1500) };
}

/* ── The form ── */
let dlg = null, ctx = null, lastSent = 0;
function build() {
  dlg = document.createElement("dialog"); dlg.className = "rp-dlg"; dlg.setAttribute("aria-labelledby", "rp-h");
  dlg.innerHTML = `<form method="dialog" novalidate>
    <h2 id="rp-h">Report a mistake</h2>
    <p class="rp-where" id="rp-where"></p>
    <blockquote id="rp-quote"></blockquote>
    <label for="rp-text">What is wrong here?</label>
    <textarea id="rp-text" maxlength="2000" required placeholder="For example: the answer says X, but slide 12 says Y"></textarea>
    <label for="rp-who">Email <small>(optional, only if you want a reply)</small></label>
    <input type="email" id="rp-who" maxlength="120" autocomplete="email" placeholder="you@example.com">
    <input type="checkbox" class="rp-trap" id="rp-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="rp-row"><p class="rp-msg" id="rp-msg" aria-live="polite"></p><button type="button" class="btn" id="rp-cancel">Cancel</button><button type="submit" class="btn primary" id="rp-send">Send</button></div>
    <p class="rp-note">Sends your note and the highlighted text to the person who made this page. Nothing else about you is sent.</p>
  </form>`;
  document.body.appendChild(dlg);
  dlg.querySelector("#rp-cancel").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); send(); });
  const vv = window.visualViewport;
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  dlg.addEventListener("focusin", () => setTimeout(fit, 350));
  dlg.addEventListener("close", fit);
}
/* Keyboard-avoiding: when an on-screen keyboard covers the page, pin the form to the top of what is
   still visible and cap its height there, then keep the field being typed in on screen. */
function fit() {
  const vv = window.visualViewport; if (!dlg || !vv) return;
  const kb = dlg.open && document.documentElement.clientHeight - vv.height > 120;
  dlg.classList.toggle("rp-kb", kb);
  dlg.style.top = kb ? vv.offsetTop + 8 + "px" : "";
  dlg.style.maxHeight = kb ? vv.height - 16 + "px" : "";
  const f = document.activeElement;
  if (kb && f && dlg.contains(f) && f.matches("textarea, input")) f.scrollIntoView({ block: "nearest" });
}
const q = (id) => dlg.querySelector("#" + id);
function say(t, cls) { const m = q("rp-msg"); m.textContent = t; m.className = "rp-msg" + (cls ? " " + cls : ""); }
function openForm(el) {
  if (!dlg) build();
  ctx = describe(el);
  q("rp-where").textContent = [ctx.where, ctx.kind].filter(Boolean).join(" · ");
  q("rp-quote").textContent = cut(ctx.text, 320); q("rp-quote").hidden = !ctx.text;
  q("rp-send").disabled = false; q("rp-send").textContent = "Send"; q("rp-cancel").textContent = "Cancel"; say("");
  dlg.showModal(); q("rp-text").focus();
}
async function send() {
  const text = q("rp-text").value.trim();
  if (text.length < 3) { say("Please say what is wrong first.", "bad"); q("rp-text").focus(); return; }
  if (!KEY) { say("Reporting is not switched on for this page yet.", "bad"); return; }
  const wait = COOLDOWN - (Date.now() - lastSent);
  if (wait > 0) { say("Just sent one. Try again in " + Math.ceil(wait / 1000) + " seconds.", "bad"); return; }
  const who = q("rp-who").value.trim(), isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(who);
  if (who && !isMail) { say("That email does not look right. Fix it or leave it empty.", "bad"); q("rp-who").focus(); return; }
  q("rp-send").disabled = true; say("Sending…");
  const body = {
    access_key: KEY,
    subject: "[" + APP + "] " + ctx.kind + (ctx.where ? " in " + ctx.where : ""),
    from_name: APP + " report",
    message: text,
    "Where": ctx.where || "(unknown)",
    "Block": ctx.kind,
    "Block text": ctx.text || "(none)",
    "Language": document.documentElement.lang || "",
    "Page": location.origin + location.pathname,
    botcheck: q("rp-trap").checked
  };
  if (isMail) body.email = who;   /* Web3Forms uses "email" as the reply-to address */
  try {
    const r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || "HTTP " + r.status);
    lastSent = Date.now();
    q("rp-text").value = ""; say("Sent. Thank you!", "ok");
    q("rp-send").textContent = "Sent"; q("rp-cancel").textContent = "Close";
  } catch (err) {
    q("rp-send").disabled = false;
    say("Could not send (" + cut(String(err.message || err), 80) + "). Your note is still here, so you can try again.", "bad");
  }
}
})();
