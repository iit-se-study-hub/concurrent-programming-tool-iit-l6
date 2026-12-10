/* Ask the explainer: highlight any text (or tap ✨ on a lesson point / drill question) and ask an AI about it.
   Shared by CP Rehearsal and FM Rehearsal. Set up with attributes on the script tag:
     <script src="ask.js" data-app="CP Rehearsal" data-module="6SENG006C Concurrent Programming"></script>
   The answer comes from /api/ask (api/ask.js: Gemini, falling back to Pollinations). Each question is sent with
   the highlighted text, the block it sits in and the most relevant lesson points and drill answers from this
   site, so answers are grounded in the course's own notes rather than only the model's general knowledge. */
(() => {
const me = document.currentScript;
const APP = (me && me.dataset.app) || document.title || "Rehearsal";
const MODULE = (me && me.dataset.module) || "";
const ENDPOINT = (me && me.dataset.endpoint) || "/api/ask";
const COOLDOWN = 4000;   /* ms between two questions from one tab */
/* A random ID for this browser, so the site owner can see how many people use the explainer and how much.
   It identifies nothing about the person; clearing site data makes a new one. */
const UID = (() => {
  try {
    /* ?akid=<id> puts this device under an existing ID (so one person's phone, tablet and laptop count as one user),
       then the link is tidied out of the address bar */
    const u = new URL(location.href), want = (u.searchParams.get("akid") || "").toLowerCase();
    if (want) {
      if (/^[a-z0-9-]{8,40}$/.test(want)) localStorage.setItem("ak:uid", want);
      u.searchParams.delete("akid"); history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    }
    let id = localStorage.getItem("ak:uid");
    if (!id || !/^[a-z0-9-]{8,40}$/.test(id)) { id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12)).toLowerCase(); localStorage.setItem("ak:uid", id); }
    return id;
  } catch (e) { return ""; }
})();

const css = `
.ak-pop { position: fixed; z-index: 45; display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 999px; border: 0;
  background: var(--fg, #0B1220); color: var(--bg, #fff); font: 600 13.5px/1 var(--f-display, system-ui, sans-serif); box-shadow: 0 6px 20px rgba(0,0,0,.28); cursor: pointer }
.ak-pop[hidden] { display: none }
.ak-ic { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: 0 0 auto; pointer-events: none }
.ak-blk { flex: 0 0 auto; display: inline-grid; place-items: center; width: 28px; height: 28px; padding: 0; margin: 0 0 0 4px; border-radius: 50%;
  border: 1px solid var(--line, #D5DCE8); background: var(--surface, #fff); color: var(--accent, #2563EB); vertical-align: middle; cursor: pointer }
.ak-blk:hover, .ak-blk:focus-visible { border-color: var(--accent, #2563EB); background: var(--accent-soft, #E8F0FE) }
.ak-blk .ak-ic { width: 14px; height: 14px }
.ak-row { display: inline-flex; align-items: center; gap: 6px }
.ak-panel { position: fixed; right: max(14px, env(safe-area-inset-right, 0px)); bottom: max(14px, env(safe-area-inset-bottom, 0px)); z-index: 44;
  width: min(420px, calc(100vw - 28px)); height: min(620px, calc(100dvh - 28px - var(--ak-kb, 0px))); display: flex; flex-direction: column;
  border: 1px solid var(--line, #D5DCE8); border-radius: 16px; background: var(--surface, #fff); color: var(--fg, #0B1220);
  font: 15px/1.55 var(--f-display, system-ui, sans-serif); box-shadow: 0 16px 48px rgba(0,0,0,.28) }
.ak-panel[hidden] { display: none }
.ak-grip { display: none }
@media (min-width: 1100px) {
  .ak-panel { top: 0; right: 0; bottom: var(--ak-kb, 0px); width: var(--ak-w, 420px); height: auto; border-radius: 0; border-width: 0 0 0 1px; box-shadow: none; padding-top: env(safe-area-inset-top, 0px) }
  .ak-grip { display: block; position: absolute; left: -4px; top: 0; bottom: 0; width: 8px; cursor: col-resize; touch-action: none }
  .ak-grip:hover { background: var(--accent-soft, #E8F0FE) }
  html.ak-docked body { margin-right: var(--ak-w, 420px) }
  html.ak-docked .nav[data-dock="right"], html.ak-docked #pad-side, html.ak-docked .hdr-show { right: calc(var(--ak-w, 420px) + 16px) }
}
.ak-open { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; color: var(--accent, #2563EB) }
.ak-open[aria-pressed="true"] { background: var(--accent-soft, #E8F0FE); border-color: var(--accent, #2563EB) }
.ak-open .ak-ic { width: 14px; height: 14px }
@media (max-width: 620px) { header .ak-open span { display: none } header .ak-open { padding-inline: 9px } }
.ak-open-float { position: fixed; right: 14px; bottom: 14px; z-index: 6 }
.ak-new { margin-left: auto; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line, #D5DCE8); background: none; color: var(--muted, #586378); font: inherit; font-size: 12.5px; cursor: pointer }
.ak-new:hover { color: var(--fg, #0B1220); border-color: var(--muted, #586378) }
.ak-empty { margin: 12px 0; color: var(--muted, #586378); font-size: 14px }
.ak-about { display: block; margin: 0 0 6px; padding-left: 8px; border-left: 2px solid var(--line, #D5DCE8); font: 13px/1.45 var(--f-script, Georgia, serif); color: var(--muted, #586378) }
.ak-att { display: flex; gap: 6px; align-items: flex-start; margin: 0 12px 8px 16px }
.ak-att[hidden] { display: none }
.ak-att > div { flex: 1; min-width: 0 }
.ak-att .ak-where { display: block; margin: 0 0 4px }
.ak-att .ak-quote { margin: 0 }
.ak-unatt { flex: 0 0 auto; width: 26px; height: 26px; border-radius: 50%; border: 0; background: none; color: var(--muted, #586378); font-size: 18px; cursor: pointer }
.ak-chips[hidden] { display: none }
.ak-head { display: flex; align-items: center; gap: 8px; padding: 12px 12px 8px 16px }
.ak-head b { font-size: 15px; font-weight: 600; color: var(--accent, #2563EB); display: inline-flex; align-items: center; gap: 6px }
.ak-head .ak-x { width: 32px; height: 32px; border-radius: 50%; border: 0; background: none; color: var(--muted, #586378); font-size: 20px; line-height: 1; cursor: pointer }
.ak-head .ak-x:hover { background: var(--sunk, #E8ECF3) }
.ak-iw { display: inline-flex }
.ak-info { width: 26px; height: 26px; display: inline-grid; place-items: center; border-radius: 50%; border: 0; background: none; color: var(--muted, #586378); cursor: help; padding: 0 }
.ak-info svg { width: 17px; height: 17px }
.ak-info:hover, .ak-iw.open .ak-info { color: var(--accent, #2563EB); background: var(--accent-soft, #E8F0FE) }
.ak-help { position: absolute; z-index: 3; top: 50px; left: 12px; right: 12px; max-width: 380px; max-height: calc(100% - 70px); overflow-y: auto; padding: 14px 16px; border-radius: 14px;
  background: var(--surface, #fff); color: var(--fg, #0B1220); border: 1px solid var(--line, #D5DCE8); box-shadow: 0 12px 32px rgba(15,23,42,.18);
  font: 13.5px/1.55 var(--f-ui, system-ui, sans-serif); opacity: 0; visibility: hidden; transform: translateY(-4px); transition: opacity .15s, transform .15s, visibility 0s .15s }
.ak-iw:hover .ak-help, .ak-iw.open .ak-help, .ak-iw:focus-within .ak-help { opacity: 1; visibility: visible; transform: none; transition: opacity .15s, transform .15s }
.ak-help h4 { margin: 0 0 8px; font-size: 14px; font-weight: 600 }
.ak-help h5 { margin: 12px 0 4px; font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted, #586378) }
.ak-help ol, .ak-help ul { margin: 0; padding-left: 18px } .ak-help li { margin: 4px 0 } .ak-help p { margin: 0 }
.ak-where { margin: 0 16px 6px; font-size: 12px; color: var(--muted, #586378) }
.ak-quote { margin: 0 16px 8px; padding: 6px 10px; max-height: 84px; overflow-y: auto; border-left: 3px solid var(--accent, #2563EB); border-radius: 0 6px 6px 0;
  background: var(--sunk, #E8ECF3); font: 13px/1.45 var(--f-script, Georgia, serif); overflow-wrap: anywhere }
.ak-log { flex: 1 1 auto; overflow-y: auto; padding: 4px 20px 12px; min-height: 40px }
.ak-msg { margin: 10px 0; overflow-wrap: anywhere }
.ak-msg.me { margin: 18px 0 10px 36px; padding: 8px 12px; border-radius: 12px 12px 4px 12px; background: var(--sunk, #E8ECF3); font: 14.5px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Sinhala", sans-serif }
.ak-msg.ai { font: 16.5px/1.7 var(--f-script, Georgia, serif); color: var(--fg, #0B1220) }
/* text lines stay a readable width; code blocks use all the room the panel has, so widening the panel widens them */
.ak-msg.ai > p, .ak-msg.ai > ul, .ak-msg.ai > ol, .ak-msg.ai > .ak-flow { max-width: 64ch }
.ak-msg.ai p { margin: 0 0 12px } .ak-msg.ai p:last-child { margin-bottom: 0 }
.ak-msg.ai ul, .ak-msg.ai ol { margin: 0 0 12px; padding-left: 22px } .ak-msg.ai li { margin: 0 0 6px } .ak-msg.ai li::marker { color: var(--muted, #586378) }
.ak-msg.ai li.ak-sub { margin-left: 18px; list-style-type: circle }
.ak-msg.ai .ak-lbl { margin: 16px 0 6px; font: 600 13px/1.4 var(--f-ui, system-ui, sans-serif); letter-spacing: .02em; color: var(--muted, #586378) }
.ak-msg.ai .ak-lbl:first-child { margin-top: 0 }
.ak-flow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 2px 0 14px }
.ak-flow span { padding: 3px 10px; border-radius: 8px; border: 1px solid var(--line, #D5DCE8); background: var(--accent-soft, #E8F0FE); font: 500 13.5px/1.45 var(--f-ui, system-ui, sans-serif) }
.ak-flow span code { background: none; border: 0; padding: 0 }
.ak-flow i { font-style: normal; color: var(--muted, #586378) }
.ak-msg.ai b { font-weight: 600 }
.ak-msg.ai i { font-style: normal }
.ak-via { display: inline-block; margin-top: 8px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line, #D5DCE8); color: var(--muted, #586378); font: 11.5px/1.5 var(--f-mono, ui-monospace, monospace); letter-spacing: .01em }
.ak-msg.ai code { font: .86em var(--f-mono, ui-monospace, monospace); background: var(--sunk, #E8ECF3); padding: 1px 5px; border-radius: 4px }
.ak-code { margin: 0 0 12px; border-radius: 10px; overflow: hidden; background: #0D1117; border: 1px solid #30363D }
.ak-code-h { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 4px 12px; background: #161B22; border-bottom: 1px solid #30363D; font: 11.5px/1.4 var(--f-mono, ui-monospace, monospace); color: #8B949E }
.ak-copy { font: inherit; color: #C9D1D9; background: none; border: 1px solid transparent; border-radius: 6px; padding: 3px 8px; cursor: pointer }
.ak-copy:hover, .ak-copy:focus-visible { border-color: #30363D; background: #21262D }
.ak-msg.ai pre { margin: 0; padding: 10px 12px; overflow-x: auto; background: #0D1117; color: #E6EDF3; font: 13px/1.55 var(--f-mono, ui-monospace, monospace); tab-size: 4; scrollbar-width: thin; scrollbar-color: #3D444D transparent }
.ak-k { color: #FF7B72 } .ak-s { color: #A5D6FF } .ak-c { color: #8B949E } .ak-n { color: #79C0FF } .ak-t { color: #FFA657 } .ak-f { color: #D2A8FF } .ak-a { color: #7EE787 }
.ak-msg.ai pre code { display: block; background: none; border: 0; border-radius: 0; padding: 0; font: inherit; color: inherit; white-space: pre; word-break: normal; width: max-content; min-width: 100% }
.ak-msg.err { color: var(--over, #B91C1C); font-size: 14px }
.ak-msg.wait { color: var(--muted, #586378); font-size: 14px }
.ak-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 16px 8px }
.ak-chips button { padding: 5px 11px; border-radius: 999px; border: 1px solid var(--line, #D5DCE8); background: var(--bg, #F3F5F9); color: inherit; font: inherit; font-size: 13px; cursor: pointer }
.ak-chips button:hover { border-color: var(--accent, #2563EB) }
.ak-form { display: flex; gap: 8px; padding: 8px 12px 6px 16px; border-top: 1px solid var(--line, #D5DCE8) }
.ak-field { position: relative; flex: 1; display: flex; min-width: 0 }
.ak-form textarea { flex: 1; min-width: 0; padding-right: 92px !important; min-height: 40px; max-height: 120px; resize: none; padding: 8px 10px; border: 1px solid var(--line, #D5DCE8); border-radius: 10px;
  background: var(--bg, #F3F5F9); color: inherit; font: inherit; font-size: 16px; line-height: 1.35 }
.ak-form > button { flex: 0 0 auto; width: 40px; height: 40px; align-self: flex-end; border-radius: 50%; border: 0; background: var(--accent, #2563EB); color: #fff; cursor: pointer; display: grid; place-items: center }
.ak-form > button:disabled { opacity: .5; cursor: default }
.ak-len { position: absolute; right: 6px; bottom: 6px; display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px 0 10px; border: 0; border-radius: 8px;
  background: none; color: var(--fg, #0B1220); font: 500 13.5px/1 var(--f-ui, system-ui, sans-serif); cursor: pointer }
.ak-len:hover, .ak-len[aria-expanded="true"] { background: var(--sunk, #E8ECF3) }
.ak-len svg { width: 12px; height: 12px; color: var(--muted, #586378); transition: transform .15s }
.ak-len[aria-expanded="true"] svg { transform: rotate(180deg) }
.ak-lenmenu { position: absolute; right: 0; bottom: calc(100% + 6px); z-index: 4; min-width: 220px; padding: 5px; border-radius: 12px; background: var(--surface, #fff);
  border: 1px solid var(--line, #D5DCE8); box-shadow: 0 12px 32px rgba(15,23,42,.18) }
.ak-lenmenu button { display: flex; width: 100%; align-items: baseline; gap: 10px; padding: 8px 10px; border: 0; border-radius: 8px; background: none; color: var(--fg, #0B1220);
  font: 500 14px/1.3 var(--f-ui, system-ui, sans-serif); text-align: left; cursor: pointer }
.ak-lenmenu button span { color: var(--muted, #586378); font-weight: 400; font-size: 12.5px }
.ak-lenmenu button:hover, .ak-lenmenu button:focus-visible { background: var(--sunk, #E8ECF3); outline: 0 }
.ak-lenmenu button[aria-checked="true"] { color: var(--accent, #2563EB) }
.ak-lenmenu button[aria-checked="true"]::after { content: "✓"; margin-left: auto }
.ak-note { margin: 0; padding: 0 16px 10px; font-size: 11.5px; color: var(--muted, #586378) }
@media (max-width: 620px) {
  .ak-panel { left: 0; right: 0; bottom: var(--ak-kb, 0px); width: 100%; max-height: 78dvh; border-radius: 16px 16px 0 0; padding-bottom: env(safe-area-inset-bottom, 0px) }
}
@media print { .ak-pop, .ak-blk, .ak-panel { display: none !important } }
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

const SPARK = '<svg class="ak-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
const SEND = '<svg class="ak-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const $ = (id) => document.getElementById(id);
const clean = (s) => String(s || "").replace(/[\s⁠]+/g, " ").trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const si = () => (typeof I18N !== "undefined" && I18N.lang === "si") || document.documentElement.lang === "si";
const T = (en, s) => (si() ? s : en);

/* ── Reading the page ── */
const BLOCKS = [".step", "details.qa", ".chunk", ".xpts li", ".w", ".key", ".card"].join(",");
function readable(el) {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
  while (w.nextNode()) if (!w.currentNode.parentElement.closest("button, svg, .rp-flag, .ak-blk, .opts, .row, .qa-bar, .rc-qbar")) out.push(w.currentNode.nodeValue);
  return clean(out.join(" ").replace(/ ([,.;:!?)\]])/g, "$1"));
}
function where(el) {
  const m = clean((document.querySelector(".modes button[aria-pressed='true']") || {}).textContent);
  const view = [...document.querySelectorAll("main .view")].find((v) => !v.hidden);
  const h = (el && el.closest(".view") || view || document).querySelector("h1, h2");
  return [m, cut(clean(h && h.textContent), 90)].filter(Boolean).join(" › ");
}
const pageMode = () => document.body.dataset.mode || "";

/* ── The course notes sent with each question ──
   Every lesson point and drill question becomes a small passage; the ones sharing the most (rarer) words with the
   question and highlighted text are sent, plus the open lesson's key line or the open drill question and its answer. */
const strip = (s) => clean(String(s || "").replace(/«([^»]*)»/g, "`$1`").replace(/\[\[([^\]|]*)\|?[^\]]*\]\]/g, "$1").replace(/\*\*/g, ""));
const STOP = new Set("this that with from have what when which will your into they them then than there their about would could should these those because while where does just only also more most some such each other very been were being after before over under using used make makes made like".split(" "));
const words = (s) => (String(s).toLowerCase().match(/[a-z][a-z0-9_]{2,}/g) || []).filter((w) => !STOP.has(w));
let corpus = null, idf = null;
function build() {
  corpus = [];
  const L = typeof LESSONS !== "undefined" ? LESSONS : [], D = typeof DRILL !== "undefined" ? DRILL : [];
  L.forEach((l) => {
    if (l.key) corpus.push({ t: `[Lesson: ${l.title}] Key idea: ${strip(l.key)}` });
    (l.pts || []).filter((p) => !p.dup).forEach((p) => corpus.push({ t: `[Lesson: ${l.title}${p.src ? ", page " + p.src : ""}] ${strip(p.t)}` }));
  });
  D.forEach((q) => corpus.push({ t: `[Practice question${q.src ? " " + q.src : ""}] ${strip(q.q)} — Model answer: ${strip(q.a)}` }));
  const df = new Map();
  corpus.forEach((c) => { c.w = new Set(words(c.t)); c.w.forEach((w) => df.set(w, (df.get(w) || 0) + 1)); });
  idf = (w) => Math.log((corpus.length + 1) / ((df.get(w) || 0) + 1));
}
function notes(text) {
  if (!corpus) build();
  const out = [];
  let size = 0;
  const add = (s) => { if (s && size + s.length < 6000 && !out.includes(s)) { out.push(s); size += s.length; } };
  try {
    const cur = window.REHEARSAL_ASK ? window.REHEARSAL_ASK.current() : {}, q = cur.drill, l = cur.lesson;
    if (q) add(`[The practice question on screen${q.src ? " " + q.src : ""}] ${strip(q.q)} — Model answer: ${strip(q.a)}`);
    else if (l) add(`[The lesson on screen: ${l.title}] Key idea: ${strip(l.key)}`);
  } catch (e) { /* the hook is optional (window.REHEARSAL_ASK in app.js) */ }
  /* "explain week 3" / "W4": send that week's lessons (title, key idea, the points to remember) */
  const wm = String(text).match(/(?:week|wk|w)\s*-?\s*(\d{1,2})/i);
  if (wm && typeof WEEKS !== "undefined" && typeof LESSONS !== "undefined") {
    const n = +wm[1];
    const wks = Object.keys(WEEKS).filter((k) => { const r = String(WEEKS[k]).match(/Week (\d+)(?:\s*[–-]\s*(\d+))?/); return r && n >= +r[1] && n <= +(r[2] || r[1]); });
    LESSONS.filter((l) => wks.includes(l.wk)).forEach((l) => add(`[${WEEKS[l.wk]} — lesson: ${l.title}] Key idea: ${strip(l.key)}${l.anchors ? " Remember: " + l.anchors.join("; ") : ""}`));
  }
  const q = new Set(words(text));
  if (q.size) corpus.map((c) => { let s = 0; q.forEach((w) => { if (c.w.has(w)) s += idf(w); }); return { c, s }; })
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 8).forEach((x) => add(x.c.t));
  return out.join("\n");
}
function revealed() { const a = $("qa-a"); return !!(a && !a.hidden); }
/* The multiple-choice options on screen, with their letters, and which one is right (app.js: data-oi 0 is the correct option).
   Without them the AI can't check "is B correct?" and tends to agree with whatever the student says. */
function mcq() {
  const bs = [...document.querySelectorAll("#qa-opts:not([hidden]) .opt")];
  if (!bs.length) return null;
  const list = bs.map((b) => { const k = b.querySelector(".k"), t = b.querySelector(".ot"); return (k ? k.textContent.trim() : "?") + ") " + (t ? t.textContent.trim() : b.textContent.trim()); });
  const ok = bs.find((b) => b.dataset.oi === "0"), k = ok && ok.querySelector(".k");
  const tried = bs.filter((b) => b.classList.contains("wrong")).map((b) => (b.querySelector(".k") || {}).textContent).filter(Boolean);
  return { list, correct: k ? k.textContent.trim() : "", tried };
}

/* ── Floating "Ask" button over a text selection ── */
const pop = document.createElement("button");
pop.type = "button"; pop.className = "ak-pop"; pop.hidden = true; pop.innerHTML = SPARK + "<span>Ask about this</span>";
document.body.appendChild(pop);
let selText = "", selBlock = null;
const editable = (n) => n && n.closest && n.closest("input, textarea, [contenteditable], .ak-panel, .rp-dlg, dialog, .pad, canvas");
function checkSel() {
  const s = getSelection(), t = clean(s && s.toString());
  if (!s || !s.rangeCount || t.length < 3 || t.length > 3000) { pop.hidden = true; return; }
  const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
  if (!n || editable(n) || !n.closest("main, #lb, .tip")) { pop.hidden = true; return; }
  const r = s.getRangeAt(0).getBoundingClientRect();
  if (!r.width && !r.height) { pop.hidden = true; return; }
  selText = t; selBlock = n.closest(BLOCKS) || n.closest("p, li, pre, table, h2, h3");
  pop.querySelector("span").textContent = T("Ask about this", "මේ ගැන අහන්න");
  pop.hidden = false;
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  /* below the selection: phones put their own copy menu above it */
  let top = r.bottom + 10; if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 10);
  pop.style.top = top + "px";
  pop.style.left = Math.min(innerWidth - pw - 8, Math.max(8, r.left + r.width / 2 - pw / 2)) + "px";
}
let selT = 0;
document.addEventListener("selectionchange", () => { clearTimeout(selT); selT = setTimeout(checkSel, 260); });
addEventListener("scroll", () => { if (!pop.hidden) checkSel(); }, { passive: true, capture: true });
pop.addEventListener("pointerdown", (e) => e.preventDefault());   /* keep the selection while tapping */
pop.addEventListener("click", (e) => {
  e.stopPropagation();
  const block = selBlock ? readable(selBlock) : "";
  pop.hidden = true;
  openPanel({ selection: selText, block, where: where(selBlock) });
  getSelection().removeAllRanges();
});

/* ── ✨ on lesson points, practice questions and the drill card ── */
function blkBtn(title) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "ak-blk"; b.innerHTML = SPARK; b.title = title; b.setAttribute("aria-label", title);
  return b;
}
function decorate() {
  document.querySelectorAll(".step > .sh, details.qa > summary").forEach((row) => {
    if (row.querySelector(".ak-blk")) return;
    const b = blkBtn(T("Ask the explainer about this point", "මේ කොටස ගැන AI එකෙන් අහන්න"));
    const flag = row.querySelector(".rp-flag");
    if (flag) flag.before(b); else row.appendChild(b);
  });
  const row = document.querySelector("#qa-card .row");
  if (row && !row.querySelector(".ak-blk-drill")) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn ak-blk-drill"; b.innerHTML = SPARK + "<span> " + T("Ask about this question", "මේ ප්‍රශ්නය ගැන අහන්න") + "</span>";
    b.style.cssText = "display:inline-flex;align-items:center;gap:6px;color:var(--accent,#2563EB)";
    row.appendChild(b);
    b.addEventListener("click", () => {
      const q = $("qa-q");
      openPanel({ selection: "", block: readable(q) + (revealed() ? "\nModel answer: " + readable($("qa-a")) : ""), where: where(q), drill: true });
    });
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest(".ak-blk");
  if (!b) return;
  e.preventDefault(); e.stopPropagation();   /* don't open/close the question or move to the next point */
  const el = b.closest(BLOCKS) || b.parentElement;
  openPanel({ selection: "", block: readable(el), where: where(el) });
}, true);
let due = 0;
new MutationObserver(() => { if (!due) due = setTimeout(() => { due = 0; decorate(); }, 80); }).observe(document.body, { childList: true, subtree: true });
decorate();

/* ── The panel ── */
let panel = null, ctx = null, busy = false, last = 0;
/* Java colouring for code blocks in answers: one regex pass, so strings and comments never get keywords coloured inside. */
const JKW = "abstract|assert|boolean|break|byte|case|catch|char|class|const|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|native|new|package|private|protected|public|return|short|static|super|switch|synchronized|this|throw|throws|transient|try|var|void|volatile|while|record|yield|true|false|null";
const JRE = new RegExp("(//[^\\n]*|/\\*[\\s\\S]*?\\*/)" + "|(\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*')" + "|(@\\w+)" + "|\\b(\\d[\\d_]*(?:\\.\\d+)?[lLfFdD]?)\\b" + "|\\b(" + JKW + ")\\b" + "|\\b([A-Z][A-Za-z0-9_]*)\\b" + "|\\b([a-z_]\\w*)(?=\\s*\\()", "g");
const JCLS = ["c", "s", "a", "n", "k", "t", "f"];
function hl(src, lang) {
  if (lang && !/^(java|js|javascript|c|cpp|csharp|kotlin|ts|typescript)$/i.test(lang)) return esc(src);
  let out = "", at = 0, m;
  JRE.lastIndex = 0;
  while ((m = JRE.exec(src))) {
    const k = m.slice(1).findIndex((x) => x !== undefined);
    out += esc(src.slice(at, m.index)) + `<span class="ak-${JCLS[k]}">${esc(m[0])}</span>`; at = m.index + m[0].length;
  }
  return out + esc(src.slice(at));
}
function codeBlock(c) {
  return `<div class="ak-code"><div class="ak-code-h"><span>${esc(c.lang || "java")}</span><button type="button" class="ak-copy">${esc(T("Copy", "Copy"))}</button></div><pre><code>${hl(c.src, c.lang)}</code></pre></div>`;
}
function md(s) {
  const code = [];
  /* each ``` block becomes its own paragraph, even when the AI writes it straight after a sentence */
  s = String(s).replace(/```([a-zA-Z+#]*)[ \t]*\n?([\s\S]*?)```/g, (m, lang, c) => { code.push({ lang: lang.toLowerCase(), src: c.replace(/\n$/, "") }); return "\n\n\u0000" + (code.length - 1) + "\u0000\n\n"; })
    .replace(/^\n+|\n+$/g, "").replace(/\n{3,}/g, "\n\n");
  const inline = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>");
  const BUL = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;
  /* "allocate → construct → assign" on a line of its own: shown as steps with arrows */
  const isFlow = (l) => { const t = l.trim().replace(/^`|`\.?$/g, ""); return !BUL.test(l) && t.length <= 180 && (t.match(/→|->|⟶|⇒/g) || []).length >= 2 && !/[.!?]\s+[A-Z]/.test(t); };
  const flow = (l) => {
    let t = l.trim().replace(/^`|`\.?$/g, "").replace(/\.$/, "").replace(/->|⟶|⇒/g, "→"), lead = "";
    const c = t.match(/^([^→]{1,60}?:)\s+(.*)$/); if (c) { lead = c[1]; t = c[2]; }
    return (lead ? `<p class="ak-lbl">${inline(lead)}</p>` : "") + '<div class="ak-flow">' +
      t.split("→").map((x) => x.trim()).filter(Boolean).map((x) => `<span>${inline(x)}</span>`).join('<i aria-hidden="true">→</i>') + "</div>";
  };
  return s.split(/\n{2,}/).map((para) => {
    const m = para.match(/^\u0000(\d+)\u0000$/);
    if (m) return codeBlock(code[+m[1]]);
    /* a block can mix sentences, a label, list items and a flow, e.g. "Why:\n- a\n- b" with no blank line */
    let html = "", text = [], list = null;
    const endText = () => { if (text.length) html += "<p>" + text.map(inline).join("<br>") + "</p>"; text = []; };
    const endList = () => {
      if (list) html += `<${list.tag}${list.start > 1 ? ` start="${list.start}"` : ""}>` + list.items.map((it) => `<li${it.sub ? ' class="ak-sub"' : ""}>${it.html}</li>`).join("") + `</${list.tag}>`;
      list = null;
    };
    for (const raw of para.split("\n")) {
      const l = raw.replace(/\s+$/, ""); if (!l.trim()) continue;
      const b = l.match(BUL), head = l.match(/^#{1,6}\s+(.*)$/);
      if (b) {
        endText();
        const tag = /\d/.test(b[2]) ? "ol" : "ul", sub = !!list && b[1].length >= 2;
        if (!list || (list.tag !== tag && !sub)) { endList(); list = { tag, items: [], start: tag === "ol" ? parseInt(b[2], 10) : 1 }; }
        list.items.push({ html: inline(b[3]), sub });
      }
      else if (list && /^\s{2,}\S/.test(raw)) list.items[list.items.length - 1].html += "<br>" + inline(l.trim());
      else if (isFlow(l)) { endText(); endList(); html += flow(l); }
      else if (head || (l.trim().length <= 64 && /:(\*\*)?$/.test(l.trim()) && !/^\u0000/.test(l.trim()))) {
        /* "Why it breaks:" or "**Why it breaks:**" on its own line: a small label over the bullets */
        endText(); endList(); html += `<p class="ak-lbl">${inline((head ? head[1] : l).trim().replace(/\*\*/g, ""))}</p>`;
      }
      else { endList(); text.push(l); }
    }
    endText(); endList();
    return html.replace(/\u0000(\d+)\u0000/g, (x, i) => "<code>" + esc(code[+i].src) + "</code>");
  }).join("");
}
/* One ongoing conversation, kept on this device. Each message remembers the passage it was about. */
const STORE = "ak:chat:" + APP;
const loadChat = () => { try { const v = JSON.parse(localStorage.getItem(STORE) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const saveChat = () => { try { localStorage.setItem(STORE, JSON.stringify(chat.slice(-40))); } catch (e) {} };
let chat = loadChat();   /* [{role:"user"|"model", text, quote?, where?}] */
const WMIN = 320, WMAX = 720;
let width = Math.min(WMAX, Math.max(WMIN, +(localStorage.getItem("ak:w") || 420)));
const wide = () => matchMedia("(min-width: 1100px)").matches;
function dock() {
  const on = !!panel && !panel.hidden && wide();
  document.documentElement.classList.toggle("ak-docked", on);
  document.documentElement.style.setProperty("--ak-w", width + "px");
  requestAnimationFrame(() => dispatchEvent(new Event("ak:layout")));   /* zoom.js moves its card out of the way */
}
addEventListener("resize", dock);
/* On-screen keyboards: where the browser doesn't shrink the page itself, lift the panel above the keyboard. */
const vv = window.visualViewport;
function fitKeyboard() {
  if (!panel || !vv) return;
  const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop);
  panel.style.setProperty("--ak-kb", kb > 80 ? kb + "px" : "0px");
  if (kb > 80 && document.activeElement === $("ak-in")) $("ak-log").scrollTop = $("ak-log").scrollHeight;
}
if (vv) { vv.addEventListener("resize", fitKeyboard); vv.addEventListener("scroll", fitKeyboard); }
function buildPanel() {
  panel = document.createElement("aside");
  panel.className = "ak-panel"; panel.hidden = true; panel.setAttribute("aria-label", "Ask the explainer");
  panel.innerHTML = `<div class="ak-grip" id="ak-grip" title="Drag to resize"></div>
    <div class="ak-head"><b>${SPARK}<span id="ak-h"></span></b><span class="ak-iw" id="ak-iw"><button type="button" class="ak-info" id="ak-info" aria-expanded="false">${INFO}</button><div class="ak-help" id="ak-help" role="tooltip"></div></span>
      <button type="button" class="ak-new" id="ak-new"></button><button type="button" class="ak-x" id="ak-x" aria-label="Close">×</button></div>
    <div class="ak-log" id="ak-log" aria-live="polite"></div>
    <div class="ak-att" id="ak-att" hidden><div><span class="ak-where" id="ak-where"></span><blockquote class="ak-quote" id="ak-quote"></blockquote></div><button type="button" class="ak-unatt" id="ak-unatt" aria-label="Remove">×</button></div>
    <div class="ak-chips" id="ak-chips"></div>
    <form class="ak-form" id="ak-form"><div class="ak-field"><textarea id="ak-in" rows="1" maxlength="1000"></textarea><button type="button" class="ak-len" id="ak-len" aria-haspopup="menu" aria-expanded="false"></button><div class="ak-lenmenu" id="ak-lenmenu" role="menu" hidden></div></div><button type="submit" id="ak-go" aria-label="Ask">${SEND}</button></form>
    <p class="ak-note" id="ak-note"></p>`;
  document.body.appendChild(panel);
  $("ak-x").onclick = closePanel;
  $("ak-new").onclick = () => { if (!chat.length || confirm(T("Start a new chat? This conversation will be cleared.", "අලුත් chat එකක් පටන් ගන්නද? මේ conversation එක මැකෙනවා."))) { chat = []; saveChat(); paintLog(); } };
  $("ak-unatt").onclick = () => attach(null);
  /* tap the (i) to pin the card open (phones and tablets have no hover); tap anywhere else or Esc to close */
  $("ak-info").onclick = (e) => { e.stopPropagation(); const w = $("ak-iw"), on = !w.classList.contains("open"); w.classList.toggle("open", on); $("ak-info").setAttribute("aria-expanded", on); if (!on) $("ak-info").blur(); };
  document.addEventListener("pointerdown", (e) => { const w = $("ak-iw"); if (w && w.classList.contains("open") && !w.contains(e.target)) { w.classList.remove("open"); $("ak-info").setAttribute("aria-expanded", "false"); $("ak-info").blur(); } });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("ak-iw").classList.contains("open")) { e.stopPropagation(); $("ak-iw").classList.remove("open"); $("ak-info").setAttribute("aria-expanded", "false"); $("ak-info").blur(); } });
  $("ak-log").addEventListener("click", (e) => {
    const b = e.target.closest(".ak-copy"); if (!b) return;
    const done = () => { b.textContent = T("Copied", "Copy වුණා"); setTimeout(() => { b.textContent = T("Copy", "Copy"); }, 1500); };
    const txt = b.closest(".ak-code").querySelector("code").textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => {}); else done();
  });
  $("ak-form").addEventListener("submit", (e) => { e.preventDefault(); ask($("ak-in").value); });
  $("ak-len").onclick = () => lenMenu($("ak-lenmenu").hidden);
  $("ak-lenmenu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-len]"); if (!b) return;
    len = b.dataset.len; try { localStorage.setItem("ak:len", len); } catch (er) {}
    paintLen(); lenMenu(false); $("ak-in").focus();
  });
  $("ak-lenmenu").addEventListener("keydown", (e) => {
    const bs = [...$("ak-lenmenu").querySelectorAll("button")], i = bs.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); bs[(i + (e.key === "ArrowDown" ? 1 : bs.length - 1)) % bs.length].focus(); }
    if (e.key === "Escape") { e.stopPropagation(); lenMenu(false); $("ak-len").focus(); }
  });
  document.addEventListener("pointerdown", (e) => { if (!$("ak-lenmenu").hidden && !e.target.closest(".ak-field")) lenMenu(false); });
  $("ak-in").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask($("ak-in").value); } });
  $("ak-in").addEventListener("input", (e) => { const t = e.target; t.style.height = "auto"; t.style.height = Math.min(120, t.scrollHeight) + "px"; });
  $("ak-chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ask(b.dataset.q); });
  /* drag the left edge to resize (docked only) */
  $("ak-grip").addEventListener("pointerdown", (e) => {
    if (!wide()) return;
    e.preventDefault(); $("ak-grip").setPointerCapture(e.pointerId);
    const move = (ev) => { width = Math.min(WMAX, Math.max(WMIN, innerWidth - ev.clientX)); dock(); };
    const up = () => { $("ak-grip").removeEventListener("pointermove", move); localStorage.setItem("ak:w", width); };
    $("ak-grip").addEventListener("pointermove", move); $("ak-grip").addEventListener("pointerup", up, { once: true });
  });
}
/* Keep keys away from the page shortcuts (Space = next point, / = search...) while typing here. */
addEventListener("keydown", (e) => {
  if (!panel || panel.hidden) return;
  if (e.key === "Escape" && !wide()) { closePanel(); e.stopPropagation(); return; }
  if (panel.contains(e.target)) e.stopPropagation();
}, true);
function chips() {
  const drill = (ctx && ctx.drill) || pageMode() === "drill";
  const c = ctx
    ? (drill && !revealed()
      ? [[T("Give me a hint", "පොඩි hint එකක් දෙන්න"), "Give me a hint without giving the answer away."], [T("What is it asking?", "මොකක්ද අහන්නේ?"), "What exactly is this question asking me to do?"], [T("Check my idea", "මගේ idea එක හරිද?"), "Here is my idea for the answer: "]]
      : [[T("Explain simply", "සරලව කියන්න"), "Explain this simply, like I'm new to it."], [T("Give an example", "උදාහරණයක්"), "Give me a small concrete example of this."], [T("Exam mistakes", "Exam වැරදි"), "What mistakes do students commonly make with this in exams?"], [T("Quiz me", "මගෙන් අහන්න"), "Ask me one short question to check I understand this. Don't give the answer until I reply."]])
    : chat.length ? []
    : [[T("Explain this topic", "මේ topic එක කියන්න"), "Explain the topic I'm looking at now, simply."], [T("Summarise a week", "Week එකක් summary"), "Explain week 3"], [T("Quiz me", "මගෙන් අහන්න"), "Ask me one short question on the topic I'm looking at. Don't give the answer until I reply."]];
  $("ak-chips").innerHTML = c.map(([l, q]) => `<button type="button" data-q="${esc(q)}">${esc(l)}</button>`).join("");
  $("ak-chips").hidden = !c.length;
}
/* "groq:openai/gpt-oss-120b" -> "gpt-oss-120b · Groq" */
const HOST = { gemini: "Google AI Studio", groq: "Groq", openrouter: "OpenRouter", nvidia: "NVIDIA", cerebras: "Cerebras", hf: "Hugging Face", longcat: "LongCat", navy: "NavyAI", cheaper: "Cheaper inference", pollinations: "Pollinations" };
function badge(via) { const i = via.indexOf(":"), id = via.slice(0, i), model = via.slice(i + 1).split("/").pop().replace(/:free$/, ""); return model + " · " + (HOST[id] || id); }
function bubble(m) {
  if (m.role === "user") return `<div class="ak-msg me">${m.quote ? `<span class="ak-about">“${esc(cut(m.quote, 140))}”</span>` : ""}${esc(m.text)}</div>`;
  return `<div class="ak-msg ai">${md(m.text)}${m.via ? `<span class="ak-via" title="${esc(T("Answered by", "උත්තරය දුන්නේ") + " " + m.via)}">${esc(badge(m.via))}</span>` : ""}</div>`;
}
function paintLog() {
  $("ak-log").innerHTML = chat.length ? chat.map(bubble).join("")
    : `<p class="ak-empty">${esc(T("Ask anything about the module. Highlight text on the page or tap ✨ on a point to ask about that part.", "Module එක ගැන ඕන දෙයක් අහන්න. Page එකේ text highlight කරලා, නැත්නම් ✨ tap කරලා ඒ කොටස ගැන අහන්න."))}</p>`;
  $("ak-log").scrollTop = $("ak-log").scrollHeight;
  chips();
}
function attach(c) {
  ctx = c && (c.selection || c.block) ? c : null;
  $("ak-att").hidden = !ctx;
  if (ctx) { $("ak-where").textContent = ctx.where || ""; $("ak-quote").textContent = cut(ctx.selection || ctx.block, 300); }
  $("ak-in").placeholder = ctx ? T("Ask about this passage…", "මේ කොටස ගැන අහන්න…") : T("Ask anything about the module…", "Module එක ගැන ඕන දෙයක් අහන්න…");
  chips();
}
const INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".6" fill="currentColor"/></svg>';
/* "How it works" card behind the (i) next to the title: hover on a computer, tap on a phone or tablet. */
function helpHTML() {
  return si() ? `<h4>මේක වැඩ කරන්නේ කොහොමද</h4><ul>
<li>උත්තර දෙන්නේ මේ site එකේම notes වලින්: ඔයා highlight කරපු දේ, screen එකේ තියෙන lesson එක, ගැලපෙන lesson points.</li>
<li>Notes වලින් එළියට ගියොත් "Beyond the course notes" කියලා කියනවා.</li>
<li>Drill එකේ හරි option එක දන්නවා, ඒ නිසා වැරදි එකකට "හරි" කියන්නෙ නැහැ.</li>
<li>අන්තිම messages 8 මතක තියාගන්නවා.</li>
<li>Free AI models කීපයක්. ප්‍රශ්න save කරන්නෙ නැහැ.</li></ul>`
  : `<h4>How it works</h4><ul>
<li>Answers come from this site's own notes: what you highlighted, the lesson on screen and matching lesson points.</li>
<li>If it goes beyond the notes, it says "Beyond the course notes".</li>
<li>In the drill it knows the correct option, so it won't agree with a wrong one.</li>
<li>It remembers your last 8 messages.</li>
<li>Free AI models; your questions aren't saved.</li></ul>`;
}
/* Answer length: Short / Medium / Long, picked in the input box and kept on this device. */
const LENS = { short: ["Short", "කෙටි", "Quick answer", "ඉක්මන් උත්තරයක්"], medium: ["Medium", "මධ්‍යම", "Clear explanation", "පැහැදිලි විස්තරයක්"], long: ["Long", "දිග", "In depth, with examples", "උදාහරණ එක්ක සම්පූර්ණයෙන්"] };
let len = (() => { try { const v = localStorage.getItem("ak:len"); return LENS[v] ? v : "medium"; } catch (e) { return "medium"; } })();
const CARET = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5 6 4.5l3 3"/></svg>';
function paintLen() {
  const L = (k) => si() ? LENS[k][1] : LENS[k][0];
  $("ak-len").innerHTML = esc(L(len)) + CARET;
  $("ak-len").setAttribute("aria-label", T("Answer length: ", "උත්තරේ දිග: ") + L(len));
  $("ak-lenmenu").innerHTML = Object.keys(LENS).map((k) => `<button type="button" role="menuitemradio" data-len="${k}" aria-checked="${k === len}">${esc(L(k))}<span>${esc(si() ? LENS[k][3] : LENS[k][2])}</span></button>`).join("");
}
function lenMenu(open) {
  const m = $("ak-lenmenu"); m.hidden = !open; $("ak-len").setAttribute("aria-expanded", open);
  if (open) (m.querySelector('[aria-checked="true"]') || m.querySelector("button")).focus();
}
function openPanel(c) {
  if (!panel) buildPanel();
  $("ak-h").textContent = T("Ask the explainer", "AI එකෙන් අහන්න");
  $("ak-new").textContent = T("New chat", "අලුත් chat");
  paintLen();
  $("ak-help").innerHTML = helpHTML(); $("ak-info").setAttribute("aria-label", T("How the explainer works", "මේක වැඩ කරන්නේ කොහොමද"));
  $("ak-note").textContent = T("AI answers can be wrong. Check them against the slides. It remembers your last 8 messages, so you can ask follow-ups.", "AI උත්තර වැරදි වෙන්න පුළුවන්. Slides එක්ක check කරන්න. අන්තිම messages 8 මතක තියාගන්න නිසා follow-up ප්‍රශ්න අහන්න පුළුවන්.");
  panel.hidden = false; paintLog(); attach(c || null); dock();
  if (opener) opener.setAttribute("aria-pressed", "true");
  if (matchMedia("(hover: hover)").matches) $("ak-in").focus();
}
function closePanel() { if (panel) panel.hidden = true; dock(); if (opener) opener.setAttribute("aria-pressed", "false"); }
function say(cls, html) {
  const d = document.createElement("div"); d.className = "ak-msg " + cls; d.innerHTML = html;
  $("ak-log").appendChild(d); $("ak-log").scrollTop = $("ak-log").scrollHeight; return d;
}
/* Header button: open or close the chat any time. */
const opener = document.createElement("button");
opener.type = "button"; opener.className = "btn ak-open"; opener.setAttribute("aria-pressed", "false");
opener.innerHTML = SPARK + "<span>Ask AI</span>"; opener.title = "Open the AI explainer chat";
const home = document.querySelector("header .clock");
if (home) home.prepend(opener); else { opener.classList.add("ak-open-float"); document.body.appendChild(opener); }
opener.addEventListener("click", () => (panel && !panel.hidden ? closePanel() : openPanel(null)));

const cacheKey = (b) => "ak2:" + [b.lang, b.length, b.question, b.selection, b.block].join("|").slice(0, 600);
async function ask(text) {
  const question = clean(text);
  if (!question) { $("ak-in").focus(); return; }
  if (busy) return;
  const wait = COOLDOWN - (Date.now() - last);
  if (wait > 0) { say("err", esc(T("One moment… you can ask again in " + Math.ceil(wait / 1000) + "s.", "පොඩ්ඩක් ඉන්න… තත්පර " + Math.ceil(wait / 1000) + " කින් ආයෙ අහන්න."))); return; }
  if (question.endsWith(":")) { $("ak-in").value = question + " "; $("ak-in").focus(); return; }   /* "Check my idea" chip: let them type */
  $("ak-in").value = ""; $("ak-in").style.height = "";
  const c = ctx || { where: where(null), selection: "", block: "" };
  const quote = ctx ? (ctx.selection || ctx.block) : "";
  if (!chat.length) $("ak-log").innerHTML = "";
  const mine = { role: "user", text: question, quote: quote ? cut(quote, 600) : "", where: c.where };
  $("ak-log").insertAdjacentHTML("beforeend", bubble(mine)); $("ak-chips").hidden = true;
  /* earlier turns go along so follow-ups ("and why?") make sense; each carries what it was about */
  const history = chat.slice(-8).map((m) => ({ role: m.role, text: (m.quote ? `(About: "${cut(m.quote, 300)}") ` : "") + m.text }));
  const body = {
    app: APP, module: MODULE, lang: si() ? "si" : "en", mode: pageMode(), revealed: revealed(),
    where: c.where, selection: c.selection, block: cut(c.block || "", 2500),
    /* a short follow-up ("and why?") has no topic words of its own: look up notes for what the last question was about */
    notes: notes([c.selection, c.block, question, ...(ctx ? [] : chat.filter((m) => m.role === "user").slice(-1).map((m) => m.quote + " " + m.text))].join(" ")),
    question, history, uid: UID, length: len, mcq: pageMode() === "drill" ? mcq() : null
  };
  const key = history.length ? null : cacheKey(body);
  const hit = key && sessionStorage.getItem(key);
  busy = true; last = hit ? 0 : Date.now(); $("ak-go").disabled = true;
  const w = hit ? null : say("wait", esc(T("Thinking…", "හිතනවා…")));
  try {
    const got = hit ? JSON.parse(hit) : await request(body), answer = got.answer, reply = { role: "model", text: answer, via: got.via || "" };
    if (w) w.remove();
    chat.push(mine, reply); saveChat();
    $("ak-log").insertAdjacentHTML("beforeend", bubble(reply)); $("ak-log").scrollTop = $("ak-log").scrollHeight;
    if (key && !hit) try { sessionStorage.setItem(key, JSON.stringify(got)); } catch (e) {}
    attach(null);   /* the passage has been asked about; the next question is free unless they pick another */
  } catch (err) {
    if (w) w.remove(); say("err", esc(String(err.message || err)));
  } finally { busy = false; $("ak-go").disabled = false; }
}
async function request(body) {
  let r;
  try {
    r = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch (e) { throw new Error(T("No connection. Check your internet and try again.", "Internet නැහැ. Connection එක check කරලා ආයෙ try කරන්න.")); }
  const j = await r.json().catch(() => null);
  if (r.ok && j && j.answer) return { answer: j.answer, via: j.via || "" };
  if (!j || [404, 405, 501].includes(r.status)) throw new Error(T("The explainer only works on the live site (it needs /api/ask).", "මේක live site එකේ විතරයි වැඩ කරන්නේ."));
  throw new Error(j.error || T("Couldn't get an answer. Try again.", "උත්තරයක් ගන්න බැරි වුණා. ආයෙ try කරන්න."));
}
})();
