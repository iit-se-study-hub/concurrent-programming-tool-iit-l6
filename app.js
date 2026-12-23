/* CP Rehearsal: lesson console, slide viewer, drill, code walkthroughs, playground simulators, exam prep, word list.
   Built on the FM Rehearsal console. */
(() => {
const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem("cpr:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("cpr:" + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem("cpr:" + k); } catch (e) {} }
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Lays a one-line Java snippet out as real lines: a break after "{" and each statement ";", "}" on its own line,
   and a single-statement for/if/while body on the next line. Returns null when the snippet is short or has nothing to break. */
function fmtCode(src) {
  const s = String(src).trim();
  if (s.length < 36 || !/[{;]/.test(s)) return null;
  const lines = []; let cur = "", ind = 0, par = 0, str = null, single = 0, hdr = -1;
  const stack = [];                       // paren depth at each open "{"
  const base = () => (stack.length ? stack[stack.length - 1] : 0);
  const nl = () => { if (cur.trim()) lines.push("  ".repeat(Math.max(0, ind)) + cur.trim()); cur = ""; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (str) { cur += c; if (c === "\\") { cur += s[++i] || ""; } else if (c === str) str = null; continue; }
    if (c === '"' || c === "'") { str = c; cur += c; continue; }
    if (par === base() && /^(for|while|if)\s*\(/.test(s.slice(i)) && !/\w/.test(s[i - 1] || "")) hdr = par;
    if (c === "(") { par++; cur += c; continue; }
    if (c === ")") {
      par--; cur += c;
      if (hdr === par && par === base()) {
        hdr = -1;
        const rest = s.slice(i + 1).trimStart();
        if (rest && rest[0] !== "{" && rest[0] !== ";") { nl(); ind++; single++; }
      }
      continue;
    }
    if (c === "{") {
      cur = cur.trimEnd() + " {"; nl(); ind++; stack.push(par); continue;
    }
    if (c === "}") {
      nl(); stack.pop(); ind--; cur = "}";
      const rest = s.slice(i + 1).trimStart();
      if (/^(catch|else|finally|while)\b/.test(rest)) { cur += " "; i = s.indexOf(rest[0], i + 1) - 1; continue; }
      if (/^[;),.]/.test(rest)) continue;
      nl(); continue;
    }
    if (c === ";" && par === base()) {
      cur += ";"; nl();
      while (single) { ind--; single--; }
      continue;
    }
    if (c === " " && !cur.trim()) continue;
    cur += c;
  }
  nl();
  return lines.length > 1 ? lines.join("\n") : null;
}
const unesc = (s) => s.replace(/&quot;/g, "\"").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/* Markup: «code», [[label|key]], **bold**, line breaks. Escape first so Java generics like <V> stay literal. */
function md(s) {
  let h = esc(s);
  h = h.replace(/«([^»]*)»/g, (m, c) => { const b = fmtCode(unesc(c)); return b ? "<code class=\"cblk\">" + esc(b).replace(/\n/g, "<br>") + "</code>" : "<code>" + c + "</code>"; });
  /* a code block is its own full-width box: brackets or a "." around it would be left alone on a line */
  h = h.replace(/\((<code class="cblk">[\s\S]*?<\/code>)\)/g, "$1").replace(/(<code class="cblk">[\s\S]*?<\/code>)\s*[.,;]/g, "$1");
  h = h.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, label, key) => {
    const k = (key || label).toLowerCase();
    return WORDS[k] ? `<span class="term" tabindex="0" data-k="${esc(k)}">${label}</span>` : label;
  });
  h = h.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  return h.replace(/\n/g, "<br>");
}

/* Blocks read better as short lines: a new line at each sentence and each ";", and long lines broken at
   commas. Never splits inside «code», **bold**, [[words]] or brackets, so each line stays valid markup. */
const LINE_MAX = 50;
const visLen = (s) => s.replace(/«|»|\*\*|\[\[|\]\]|\|[^\]]*\]\]/g, "").replace(/[ඁ-ඃ්-ෟෲෳ‌‍]/g, "").length;
function cuts(s, test) {
  const out = []; let depth = 0, code = false, bold = false, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "«") code = true; else if (c === "»") code = false;
    else if (!code && s.startsWith("**", i)) { bold = !bold; i++; continue; }
    else if (!code && "([{".includes(c)) depth++; else if (!code && ")]}".includes(c)) depth = Math.max(0, depth - 1);
    if (code || bold || depth) continue;
    const n = test(s, i);
    if (n) { out.push(s.slice(start, i + n).trim()); start = i + n; }
  }
  out.push(s.slice(start).trim());
  return out.filter(Boolean);
}
const ABBR = /(e\.g|i\.e|etc|vs|approx)$/i;
const JOIN = / (and|or|but|so|which|because|then|while|unless|until|gives|keeps|means|that|when|if|instead|even|before|after|whose|where|than|since|without) /y;
function breakAt(t, i) {
  if (t[i] === "," && /\d/.test(t[i - 1]) && /\d/.test(t[i + 2] || "")) return 0;
  if ((t[i] === "," || t[i] === ":") && t[i + 1] === " ") return 2;
  if (t[i] === "»" && t[i + 1] === " ") return 2;
  if (t[i] === " " && (t[i + 1] === "(" || t[i + 1] === "→")) return 1;
  if (t[i] === " " && t[i + 1] === "«") { const e = t.indexOf("»", i); if (e - i > 24) return 1; }
  JOIN.lastIndex = i; if (JOIN.test(t)) return 1;
  return 0;
}
function splitLines(s, tight) {
  const lines = [];
  String(s).split("\n").forEach((para, pi) => {
    if (tight) {
      if (!para.trim()) { lines._next = true; return; }
      const ind = /^[ \t]+\S/.test(para), gap = pi === 0 || lines._next === true;
      lines._next = false; splitLines(para.trim()).forEach((l, k) => lines.push({ t: l.t, s: k ? l.s : gap, li: ind ? "lic" : l.li }));
      lines._next = false; return;
    }
    const sentences = cuts(para, (t, i) => (".?!".includes(t[i]) && t[i + 1] === " " && /[A-Z«*"(0-9඀-෿\[]/.test(t[i + 2] || "") && !ABBR.test(t.slice(Math.max(0, i - 5), i)) && !/(^|[.?!:·]\s+)\d{1,2}$/.test(t.slice(0, i))) ? 2 : 0);
    sentences.forEach((sen) => {
      let items = cuts(sen, (t, i) => t.startsWith(" · ", i) ? 3 : 0).map((x) => x.replace(/\s*·$/, ""));
      const list = items.length > 1;
      let intro = null;
      if (list && /:$/.test(items[0])) intro = items.shift();
      /* "Phase 0: 3 · Phase 1: 3" is a list of label: value items, not a heading */
      else if (list && items.slice(1).filter((it) => /^[^:«]{1,25}: /.test(it)).length * 2 < items.length - 1) { const head = cuts(items[0], (t, i) => (t[i] === ":" && t[i + 1] === " ") ? 2 : 0); if (head.length > 1) { intro = head[0]; items[0] = head.slice(1).join(" "); } }
      const push = (t, li) => { lines.push({ t, s: lines._next, li }); lines._next = false; };
      const fill = (text, li) => {
        let first = true;
        const max = li ? LINE_MAX + 10 : LINE_MAX;
        /* "1. …" items need no bullet: the number is the marker */
        const cls = () => li && (first ? (/^\d{1,2}\. /.test(text) ? "li nb" : "li") : "lic");
        cuts(text, (t, i) => (t[i] === ";" && t[i + 1] === " ") ? 2 : 0).forEach((cl) => {
          let cur = "", from = lines.length;
          cuts(cl, breakAt).forEach((part) => {
            /* A long «name»: heading would fill the line and leave its ":" alone on the next one: show the
               name by itself and its description on the lines below */
            const lead = !cur && /^«[^»]*»:$/.test(part) && visLen(part) > 26;
            if (lead) { push(part.slice(0, -1), cls()); first = false; from = lines.length; return; }
            /* a word or two ("flag", "and") never sits on a line by itself */
            if (cur && !/^«[^»]*»$/.test(cur) && visLen(cur) >= 10 && visLen(cur + " " + part) > max) { push(cur, cls()); first = false; cur = part; }
            else cur = cur ? cur + " " + part : part;
          });
          const last = lines[lines.length - 1];
          if (cur && lines.length > from && visLen(cur) < 10 && visLen(last.t + " " + cur) <= max + 12) last.t += " " + cur;
          else if (cur) { push(cur, cls()); first = false; }
        });
      };
      if (intro) fill(intro, false);
      items.forEach((it) => fill(it, list));
      lines._next = true;
    });
    lines._next = pi >= 0;
  });
  return lines;
}
/* Auto-linking: the first use of any glossary word in a block becomes a dotted word, so blocks don't need a
   hand-typed [[word]] for every term. Never touches «code» or existing [[links]], and skips a word the block
   already links. AUTO_SKIP keys are everyday words too ("thread", "join the queue"), so they are linked by hand only.
   AUTO_ALIAS adds other spellings that open an existing entry. */
const AUTO_SKIP = new Set(["thread", "process", "join", "condition", "phase", "party", "interrupt"]);
const AUTO_ALIAS = {
  "daemon": "daemon thread", "daemons": "daemon thread", "user threads": "user thread", "preemption": "preemptive scheduling", "preempted": "preemptive scheduling",
  "reentrancy": "reentrant", "interleaved": "interleaving", "interleave": "interleaving", "interleaves": "interleaving",
  "producer": "producer-consumer", "producers": "producer-consumer", "consumer": "producer-consumer", "consumers": "producer-consumer", "producer consumer": "producer-consumer",
  "latch": "countdownlatch", "latches": "countdownlatch", "compare-and-swap": "cas", "fair": "fairness", "unfair": "fairness", "thread pool": "threadpool",
  "time slices": "time slice", "quantum": "time slice", "context switching": "context switch", "context switches": "context switch", "cache": "cpu cache", "caches": "cpu cache",
  "synchronized block": "synchronized block", "deadlocked": "deadlock", "starved": "starvation", "starve": "starvation", "pinned": "pinning", "mutually exclusive": "mutual exclusion",
  "virtual threads": "virtual thread", "platform threads": "platform thread", "carrier threads": "carrier thread", "callables": "callable", "futures": "future",
  "bounded": "bounded buffer", "unbounded": "unbounded queue", "atomicity": "atomic", "timeouts": "timeout", "scalable": "scalability", "snapshots": "snapshot"
};
let AUTO_RE = null, AUTO_MAP = null;
function autoIndex() {
  AUTO_MAP = {};
  for (const k of Object.keys(WORDS)) if (!AUTO_SKIP.has(k)) { AUTO_MAP[k] = k; if (!/s$/.test(k)) AUTO_MAP[k + "s"] = k; }
  for (const a in AUTO_ALIAS) if (WORDS[AUTO_ALIAS[a]]) AUTO_MAP[a] = AUTO_ALIAS[a];
  const pat = Object.keys(AUTO_MAP).sort((a, b) => b.length - a.length).map((p) => p.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&").replace(/ /g, "[ -]")).join("|");
  AUTO_RE = new RegExp("(?<![\\w.@/-])(" + pat + ")(?![\\w(-])", "gi");
}
function autolink(s) {
  if (!s || typeof WORDS === "undefined") return s;
  if (!AUTO_RE) autoIndex();
  const seen = new Set();
  String(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, l, k) => { seen.add((k || l).toLowerCase()); return m; });
  /* Split into protected parts («code», [[links]]) and plain text; link only in plain text. */
  return String(s).split(/(«[^»]*»|\[\[[^\]]*\]\])/).map((part, i) => {
    if (i % 2) return part;
    return part.replace(AUTO_RE, (m) => {
      if (m.length > 3 && m === m.toUpperCase() && /[A-Z]{3}/.test(m)) return m;    /* RUNNABLE, BLOCKED: state names, not words */
      const k = AUTO_MAP[m.toLowerCase().replace(/-/g, " ")] || AUTO_MAP[m.toLowerCase()] || AUTO_MAP[m.toLowerCase().replace(/ /g, "-")];
      if (!k || seen.has(k)) return m;
      seen.add(k); return "[[" + m + "|" + k + "]]";
    });
  }).join("");
}
function mdl(s, tight) {
  s = autolink(s);
  return splitLines(s, tight).map((l, i) => `<span class="ln${l.s && i ? " sb" : ""}${l.li ? " " + l.li : ""}">${md(l.t)}</span>`).join("");
}

/* ── Page references ── */
const refs = (s) => (s || "").split(/\s+/).filter(Boolean);
const parseRef = (r) => { const i = r.lastIndexOf("-"); return { deck: r.slice(0, i), page: +r.slice(i + 1) }; };
const refId = (deck, page) => deck + "-" + String(page).padStart(2, "0");
function refLabel(r) { const { deck, page } = parseRef(r); const d = DECKS[deck]; return d ? tr("{0} p.{1}", d.s, page) : r; }
const eyeSvg = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="13" rx="2"/><path d="M8 21h8"/></svg>';
const srcBtn = (r, text) => `<button class="src" data-ref="${r}" title="${tr("Open this page to check it")}">${eyeSvg}${esc(text || refLabel(r))}</button>`;
const srcBtns = (s) => refs(s).map((r) => srcBtn(r)).join("");

/* ── Slide viewer ── */
const lb = { deck: null, page: 1 };
function openSlide(r) { const { deck, page } = parseRef(r); if (!DECKS[deck]) return; lb.deck = deck; lb.page = page; showSlide(); $("lb").hidden = false; $("lb-close").focus(); }
function showSlide() {
  const d = DECKS[lb.deck], id = refId(lb.deck, lb.page);
  $("lb-img").src = "slides/" + id + ".webp";
  $("lb-img").alt = d.name + ", " + tr("page") + " " + lb.page;
  $("lb-title").textContent = d.name;
  $("lb-sub").textContent = tr("Page {0} of {1} · original PDF", lb.page, d.n);
  $("lb-prev").disabled = lb.page <= 1; $("lb-next").disabled = lb.page >= d.n;
  const f = FLAGS[id];
  $("lb-flag").hidden = !f;
  if (f) $("lb-flag").innerHTML = "<b>" + tr("Page check: this page has a mistake") + "</b>" + md(f);
  $("lb-imgwrap").classList.remove("zoom");
}
function closeSlide() { $("lb").hidden = true; }
$("lb-prev").onclick = () => { if (lb.deck && lb.page > 1) { lb.page--; showSlide(); } };
$("lb-next").onclick = () => { if (lb.deck && lb.page < DECKS[lb.deck].n) { lb.page++; showSlide(); } };
$("lb-close").onclick = closeSlide;
$("lb-zoom").onclick = () => $("lb-imgwrap").classList.toggle("zoom");
$("lb-img").onclick = () => $("lb-imgwrap").classList.toggle("zoom");
$("lb").addEventListener("click", (e) => { if (e.target === $("lb")) closeSlide(); });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ref]");
  if (b) { e.stopPropagation(); e.preventDefault(); openSlide(b.dataset.ref); }
}, true);
function openImage(src, title, cap) {
  lb.deck = null;
  $("lb-img").src = src; $("lb-img").alt = title || "";
  $("lb-title").textContent = title || ""; $("lb-sub").textContent = cap || "";
  $("lb-prev").disabled = true; $("lb-next").disabled = true; $("lb-flag").hidden = true;
  $("lb-imgwrap").classList.remove("zoom"); $("lb").hidden = false; $("lb-close").focus();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-img]"); if (!b || b.closest(".noimg")) return;
  openImage(b.dataset.img, b.dataset.imgTitle, b.dataset.imgCap);
});

/* ── Tooltips for dotted words ── */
const tip = $("tip");
function showTip(el) {
  const w = WORDS[el.dataset.k]; if (!w) return;
  tip.innerHTML = `<b>${esc(el.dataset.k)}</b>${md(w.d)}${w.sym ? `<span class="sy">${esc(w.sym)}</span>` : ""}`;
  tip.hidden = false;
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  const x = Math.min(Math.max(16, r.left), innerWidth - tw - 16);
  let y = r.bottom + 8; if (y + th > innerHeight - 8) y = r.top - th - 8;
  tip.style.left = x + "px"; tip.style.top = y + "px";
  document.querySelectorAll(".term.on").forEach((t) => t.classList.remove("on"));
  el.classList.add("on");
}
function hideTip() { tip.hidden = true; document.querySelectorAll(".term.on").forEach((t) => t.classList.remove("on")); }
document.addEventListener("mouseover", (e) => { const t = e.target.closest(".term"); if (t) showTip(t); });
document.addEventListener("mouseout", (e) => { if (e.target.closest(".term")) hideTip(); });
document.addEventListener("focusin", (e) => { const t = e.target.closest(".term"); if (t) showTip(t); });
document.addEventListener("focusout", (e) => { if (e.target.closest(".term")) hideTip(); });
document.addEventListener("click", (e) => {
  const t = e.target.closest(".term");
  if (t) { e.stopPropagation(); t.classList.contains("on") && !tip.hidden ? hideTip() : showTip(t); }
  else hideTip();
});
addEventListener("scroll", hideTip, { passive: true });

/* ── Read aloud: each block with [data-say] gets a speaker button that reads only that block ── */
const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
if (!canSpeak) document.body.classList.add("no-tts");
const spkSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w1" d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path class="w2" d="M18.5 7a7 7 0 0 1 0 10"/></svg>';
const ttsBtn = (label = "Read this aloud") => { label = tr(label); return `<button class="tts" type="button" aria-label="${label}" title="${label}">${spkSvg}</button>`; };
/* Java read as words. Longest first. */
const SAY_CODE = { "->": " arrow ", "++": " plus plus ", "--": " minus minus ", "&&": " and ", "||": " or ", "==": " equals ", "!=": " is not ", "<=": " at most ", ">=": " at least ", "()": "", "%": " mod ", "{": " ", "}": " ", ";": ", ", "_": " " };
const SAY_TEXT = { "→": " to ", "⇄": " and back from ", "·": ", ", "…": " ", "e.g.": "for example", "i.e.": "that is", "≈": " about ", "≥": " at least ", "≤": " at most ", "×": " times ", "−": " minus ", "µs": " microseconds", "≠": " is not " };
const reFor = (m) => new RegExp(Object.keys(m).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).join("|"), "g");
const RE_CODE = reFor(SAY_CODE), RE_TEXT = reFor(SAY_TEXT);
const sayCode = (s) => s.replace(/<([A-Z?][\w?, <>]*)>/g, (m, t) => " of " + t.replace(/[<>]/g, " ") + " ").replace(RE_CODE, (m) => SAY_CODE[m]).replace(/\./g, " dot ");
function textOf(el) {
  const c = el.cloneNode(true);
  if (c.tagName === "DETAILS" && !el.open) c.querySelectorAll(".qa-a").forEach((n) => n.remove());
  c.querySelectorAll("button, .src, .srcwrap, .srcrow, .qa-src, .chip, .extra, .own, .tag, .nosay, [hidden], .bugtag, .ptimg").forEach((n) => n.remove());
  c.querySelectorAll("code, pre, .sy").forEach((n) => { n.textContent = " " + sayCode(n.textContent) + " "; });
  c.querySelectorAll("li, p, div, dt, dd, summary, h2, h3, b.hn, br, small, .ln").forEach((n) => n.append(" §§ "));
  return c.textContent.replace(RE_TEXT, (m) => SAY_TEXT[m])
    .replace(/[.?!:;,]?\s*§§(\s*§§)*\s*/g, (m) => (/^[?!]/.test(m) ? m[0] : ".") + " ").replace(/\s+/g, " ").replace(/\s+([.,?!])/g, "$1").trim();
}
let voices = [], speakingBtn = null;
const tts = { voice: store.get("ttsVoice", ""), voiceSi: store.get("ttsVoiceSi", ""), rate: store.get("ttsRate", 1) };
function loadVoices() {
  if (!canSpeak) return;
  const pref = I18N.lang === "si" ? "si" : "en";
  voices = speechSynthesis.getVoices().slice().sort((a, b) => (b.lang.startsWith("si") - a.lang.startsWith("si")) * (pref === "si" ? 1 : 0) || (b.lang.startsWith("en") - a.lang.startsWith("en")) || a.name.localeCompare(b.name));
  const sel = $("voice-sel"); if (!sel) return;
  const saved = voices.find((v) => v.voiceURI === (pref === "si" ? tts.voiceSi : tts.voice));
  const pick = saved || (pref === "si" && (voices.find((v) => /natural|online/i.test(v.name) && v.lang.startsWith("si")) || voices.find((v) => v.lang.startsWith("si"))))
    || voices.find((v) => /natural|online/i.test(v.name) && v.lang.startsWith("en")) || voices.find((v) => v.lang === "en-GB") || voices.find((v) => v.lang.startsWith("en")) || voices[0];
  sel.innerHTML = voices.length ? voices.map((v) => `<option value="${esc(v.voiceURI)}"${pick && v.voiceURI === pick.voiceURI ? " selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("") : `<option value="">${tr("Your browser's default voice")}</option>`;
  $("voice-si-note").hidden = !(pref === "si" && !voices.some((v) => v.lang.startsWith("si")));
}
function stopSpeaking() {
  if (canSpeak) speechSynthesis.cancel();
  if (speakingBtn) { speakingBtn.classList.remove("on"); speakingBtn.setAttribute("aria-label", tr("Read this aloud")); speakingBtn.closest("[data-say]")?.classList.remove("saying"); }
  speakingBtn = null;
}
function speak(text, btn) {
  stopSpeaking(); if (!canSpeak || !text) return;
  const parts = text.match(/[^.!?]+[.!?]*\s*/g) || [text], chunks = [];
  parts.forEach((p) => { const last = chunks[chunks.length - 1]; if (last && (last + p).length < 220) chunks[chunks.length - 1] = last + p; else chunks.push(p); });
  const v = voices.find((x) => x.voiceURI === ($("voice-sel") ? $("voice-sel").value : tts.voice));
  speakingBtn = btn || null;
  if (btn) { btn.classList.add("on"); btn.setAttribute("aria-label", tr("Stop reading")); btn.closest("[data-say]")?.classList.add("saying"); }
  chunks.forEach((ch, i) => {
    const u = new SpeechSynthesisUtterance(ch.trim()); if (v) { u.voice = v; u.lang = v.lang; } u.rate = tts.rate;
    if (i === chunks.length - 1) u.onend = () => { if (speakingBtn === btn) stopSpeaking(); };
    u.onerror = () => { if (speakingBtn === btn) stopSpeaking(); };
    speechSynthesis.speak(u);
  });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest(".tts"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (b === speakingBtn) { stopSpeaking(); return; }
  const box = b.closest("[data-say]"); if (box) speak(textOf(box), b);
}, true);
if (canSpeak) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; addEventListener("pagehide", () => speechSynthesis.cancel()); }
const paintRate = () => { $("voice-rate").value = tts.rate; $("voice-rate-v").textContent = Number(tts.rate).toFixed(1) + "×"; };
paintRate();
$("voice-btn").onclick = () => { const p = $("voice-pop"); p.hidden = !p.hidden; $("voice-btn").setAttribute("aria-expanded", String(!p.hidden)); if (!p.hidden) loadVoices(); };
$("voice-sel").onchange = (e) => { if (I18N.lang === "si") { tts.voiceSi = e.target.value; store.set("ttsVoiceSi", tts.voiceSi); } else { tts.voice = e.target.value; store.set("ttsVoice", tts.voice); } };
$("voice-rate").oninput = (e) => { tts.rate = +e.target.value; store.set("ttsRate", tts.rate); paintRate(); };
$("voice-test").onclick = () => speak(tr("A semaphore holds permits. Acquire takes one, and release gives one back."), null);
$("voice-stop").onclick = stopSpeaking;
document.addEventListener("click", (e) => { if (!$("voice-pop").hidden && !e.target.closest("#voice-pop, #voice-btn")) { $("voice-pop").hidden = true; $("voice-btn").setAttribute("aria-expanded", "false"); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { stopSpeaking(); $("voice-pop").hidden = true; } });

/* ── Diagrams drawn from data ── */
const arrowDefs = (id) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="mk" d="M0 0L10 5L0 10z"/></marker></defs>`;
/* The six states with the transitions from L3 slide 27. hl = state to highlight (used by the Playground too). */
const STATE_POS = { NEW: [20, 150], RUNNABLE: [290, 150], TERMINATED: [560, 150], TIMED_WAITING: [290, 20], BLOCKED: [60, 290], WAITING: [520, 290] };
const STATE_EDGES = [
  [160, 170, 288, 170, "start()", 224, 162, "middle"], [430, 170, 558, 170, "run() ends", 494, 162, "middle"],
  [340, 150, 340, 62, "sleep(t) · wait(t) · join(t)", 333, 110, "end"], [380, 60, 380, 148, "time up", 387, 110, "start"],
  [300, 190, 140, 288, "lock held", 212, 232, "end"], [170, 288, 325, 192, "lock free", 255, 260, "start"],
  [395, 192, 560, 288, "wait() · join()", 470, 260, "end"], [590, 288, 420, 190, "notify() · ends", 512, 230, "start"]
];
function statesSvg(hl, uid = "st") {
  let s = `<svg viewBox="0 0 720 340" width="720" style="max-width:100%;height:auto" role="img" aria-label="${tr("Thread state diagram")}">${arrowDefs(uid)}`;
  STATE_EDGES.forEach(([x1, y1, x2, y2, t, lx, ly, an]) => { s += `<line class="ln" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#${uid})"/><text class="tm" x="${lx}" y="${ly}" text-anchor="${an}">${esc(t)}</text>`; });
  for (const st in STATE_POS) { const [x, y] = STATE_POS[st]; s += `<rect class="bx${st === hl ? " hl" : ""}" x="${x}" y="${y}" width="140" height="40" rx="8"/><text class="tx${st === hl ? " hlt" : ""}" x="${x + 70}" y="${y + 25}" text-anchor="middle" font-weight="600">${st}</text>`; }
  return s + "</svg>";
}
/* What a ThreadPoolExecutor does with each new task (N5 p.17). */
function poolFlowSvg() {
  const box = (x, y, w, t, sub, cls = "") => `<rect class="bx ${cls}" x="${x}" y="${y}" width="${w}" height="54" rx="8"/><text class="tx" x="${x + w / 2}" y="${y + 23}" text-anchor="middle" font-weight="600">${esc(t)}</text><text class="tm" x="${x + w / 2}" y="${y + 42}" text-anchor="middle">${esc(sub)}</text>`;
  let s = `<svg viewBox="0 0 700 150" width="700" style="max-width:100%;height:auto" role="img" aria-label="${tr("ThreadPoolExecutor decision flow")}">${arrowDefs("pf")}`;
  s += box(4, 48, 110, tr("new task"), "submit()");
  s += box(150, 48, 120, tr("threads < core?"), tr("yes → new thread"));
  s += box(306, 48, 120, tr("queue has room?"), tr("yes → wait in queue"));
  s += box(462, 48, 120, tr("threads < max?"), tr("yes → extra thread"));
  s += box(610, 48, 86, tr("reject"), tr("policy"), "hl");
  [[114, 150], [270, 306], [426, 462], [582, 610]].forEach(([a, b]) => { s += `<line class="ln" x1="${a}" y1="75" x2="${b - 2}" y2="75" marker-end="url(#pf)"/>`; });
  [[288, "no"], [444, "no"], [596, "no"]].forEach(([x, t]) => { s += `<text class="tm" x="${x}" y="66" text-anchor="middle">${tr(t)}</text>`; });
  return s + `<text class="tm" x="350" y="136" text-anchor="middle">${tr("The queue fills before extra threads are made. With an unbounded queue the pool never grows past core.")}</text></svg>`;
}

/* ── Picture slots: the image if it exists, otherwise an empty frame that names the file and the prompt to make it ── */
function picSlot(name, title, capHtml, note, prompt) {
  const src = "img/" + name + ".webp";
  return `<figure class="fig" data-slot="${esc(name)}"><button type="button" class="figbtn" data-img="${src}" data-img-title="${esc(title)}" data-img-cap="${esc(note)}" aria-label="${tr("Enlarge picture")}"><img src="${src}" alt="" loading="lazy" onerror="this.closest('.fig').classList.add('noimg')"><span class="ph"><b>${tr("Picture slot")}</b><code>${esc(src)}</code>${prompt ? `<small>${esc(prompt)}</small>` : ""}</span></button><figcaption data-say>${capHtml} ${ttsBtn()}<small class="nosay">${esc(note)}</small></figcaption></figure>`;
}

/* ── Lessons ── */
const LAYER = { idea: "Everyday idea", pic: "Visualize", java: "The Java", code: "In the week code", chk: "Check yourself", trap: "Exam trap", flag: "Page check" };
const SHORT = { why: "Concurrency", create: "Create", manage: "sleep/join", priority: "Priority", race: "Races", visibility: "volatile", lockchoice: "Lock choice",
  states: "States", waitnotify: "wait/notify", locks: "Lock+Cond", multislot: "Buffers", rw: "Read/Write", semaphore: "Semaphore", semuse: "Sem uses",
  sempc: "3 sems", liveness: "Deadlock", pools: "Pools", tpe: "TPE", callable: "Future", virtual: "Virtual",
  vtdeep: "VT in use", latch: "Latch", barrier: "Barrier", phaser: "Phaser", exchanger: "Exchanger", syncpick: "Pick one", chm: "CHMap", cqueues: "Queues", cow: "COW list",
  "b-classes": "Classes", "b-interfaces": "Interfaces", "b-lambdas": "Lambdas", "b-exceptions": "Exceptions", "b-generics": "Generics", "b-memory": "Stack/heap" };
/* Cheat sheets: tall reference posters drawn in code (tools/*cheat.py → img/cheat/*.webp). Each covers a few lessons. */
const CHEATS = {
  map: { img: "img/cheat/map.webp", h: 2736, lec: "Weeks 1–10", lessons: [], title: "The big picture: how it all connects", cap: "One map of every topic and how each builds on the last, producer-consumer done five ways, where each thread state shows up, and which tool fits which job." },
  threads: { img: "img/cheat/threads.webp", h: 2072, lec: "Week 1", lessons: ["why", "create", "manage", "priority"], title: "Threads cheat sheet", cap: "Concurrency vs parallelism, the four ways to make a thread, start vs run, sleep, join, interrupt, daemons and priority." },
  sync: { img: "img/cheat/sync.webp", h: 2098, lec: "Week 2", lessons: ["race", "visibility", "lockchoice"], title: "Synchronization cheat sheet", cap: "Race conditions, the four forms of synchronized, reentrancy, visibility and volatile, and choosing a lock." },
  states: { img: "img/cheat/states.webp", h: 1970, lec: "Week 3", lessons: ["states", "waitnotify"], title: "Thread states & monitors cheat sheet", cap: "The six thread states and their transitions, wait() and notify(), and the single-slot mailbox." },
  locks: { img: "img/cheat/locks.webp", h: 2158, lec: "Week 3", lessons: ["locks", "multislot"], title: "Locks & bounded buffers cheat sheet", cap: "ReentrantLock in try/finally, Conditions, BlockingQueue methods, and circular buffers with many producers and consumers." },
  sem: { img: "img/cheat/sem.webp", h: 2600, lec: "Weeks 4–5", lessons: ["semaphore", "semuse", "sempc", "rw"], title: "Semaphores cheat sheet", cap: "Permits, acquire and release, pool, signal and lock patterns, fairness, producer-consumer with three semaphores, and readers-writers." },
  liveness: { img: "img/cheat/liveness.webp", h: 1850, lec: "Week 4", lessons: ["liveness"], title: "Deadlock, livelock & starvation cheat sheet", cap: "The four deadlock conditions, lock ordering and other fixes, livelock and starvation side by side." },
  exec: { img: "img/cheat/exec.webp", h: 2514, lec: "Weeks 6–7", lessons: ["pools", "tpe", "callable"], title: "Executors & thread pools cheat sheet", cap: "Why pools, the ready-made Executors, ThreadPoolExecutor's core → queue → max → reject order, Callable, Future, invokeAll and invokeAny." },
  virtual: { img: "img/cheat/virtual.webp", h: 1896, lec: "Weeks 8–9", lessons: ["virtual", "vtdeep"], title: "Virtual threads cheat sheet", cap: "Platform vs virtual threads, mounting on carriers, five ways to make one, pinning, and when they help." },
  synchronizers: { img: "img/cheat/synchronizers.webp", h: 2280, lec: "Week 9", lessons: ["latch", "barrier", "phaser", "exchanger", "syncpick"], title: "Synchronizers cheat sheet", cap: "CountDownLatch, CyclicBarrier, Phaser and Exchanger, with a table for choosing the right one." },
  coll: { img: "img/cheat/coll.webp", h: 1989, lec: "Week 10", lessons: ["chm", "cqueues", "cow"], title: "Concurrent collections cheat sheet", cap: "ConcurrentHashMap's atomic updates, ArrayBlockingQueue vs ConcurrentLinkedQueue, queue method pairs, and CopyOnWriteArrayList." } };
const CHEAT_ORDER = Object.keys(CHEATS);
const TOPIC_CHEAT = {}; CHEAT_ORDER.forEach((k) => CHEATS[k].lessons.forEach((id) => { TOPIC_CHEAT[id] = k; }));
const cheatAttrs = (c) => `data-img="${c.img}" data-img-title="${esc(tr(c.title))}" data-img-cap="${esc(tr(c.cap))}" data-img-note="${esc(tr("drawn in code"))}"`;
function cheatBtn(k, inline) {
  const c = CHEATS[k]; if (!c) return "";
  if (inline) return `<div class="cheat-row"><button type="button" class="btn sm cheat-btn" data-cheat="${k}" aria-controls="qa-cheat" aria-expanded="false">${tr("Show cheat sheet")}</button></div>`;
  return `<div class="cheat-row"><button type="button" class="btn sm cheat-btn" ${cheatAttrs(c)}>${tr("Show cheat sheet")}</button></div>`;
}
/* Drill: the cheat sheet opens inline above "Your working", so the question, answers and sketch pad stay usable. Open/closed is remembered. */
let cheatOpen = store.get("cheatOpen", false);
function syncCheat(k) {
  const box = $("qa-cheat"), c = CHEATS[k], btn = document.querySelector("#qa-q [data-cheat]");
  if (!box) return;
  const open = !!c && cheatOpen;
  if (open && box.dataset.k !== k) {
    box.dataset.k = k;
    box.innerHTML = `<div class="cheat-head"><b>${tr(c.title)}</b><button type="button" class="btn sm" data-cheat-close>${tr("Hide")}</button></div><div class="cheat-scroll"><button type="button" class="cheat-img" ${cheatAttrs(c)}><img src="${c.img}" alt="${esc(tr(c.cap))}" width="1280" height="${c.h}"></button></div><small>${tr("Scroll inside the sheet, or tap it to zoom.")}</small>`;
  }
  box.hidden = !open;
  if (btn) { btn.setAttribute("aria-expanded", open); btn.textContent = tr(open ? "Hide cheat sheet" : "Show cheat sheet"); }
}
document.addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest("[data-cheat], [data-cheat-close]"); if (!t) return;
  cheatOpen = t.hasAttribute("data-cheat") ? !cheatOpen : false; store.set("cheatOpen", cheatOpen);
  if (cheatOpen && padOff) { padOff = false; store.set("padOff", false); paintPadOff(); }   /* the sheet opens in the working column */
  const list = dList(), q = list.length ? list[dIdx % list.length] : null; syncCheat(q && TOPIC_CHEAT[q.topic]);
  const sc = $("qa-cheat").querySelector(".cheat-scroll"); if (cheatOpen && sc) sc.scrollTop = 0;
  if (cheatOpen && innerWidth < 900) $("qa-cheat").scrollIntoView({ block: "start", behavior: "smooth" });
});
/* Cheat sheets tab: a gallery of every sheet, then one sheet full width with Prev / Next / Zoom / Open the lesson. */
let cheatAt = store.get("cheatAt", ""), cheatDir = "";
function renderCheats() {
  const g = $("ch-grid"), v = $("ch-view"), c = CHEATS[cheatAt];
  g.hidden = !!c; v.hidden = !c;
  const open = (k, dir) => { cheatAt = k; cheatDir = dir || ""; store.set("cheatAt", k); renderCheats(); scrollTo({ top: 0 }); };
  if (!c) {
    g.innerHTML = CHEAT_ORDER.map((k) => { const s = CHEATS[k];
      return `<button type="button" class="ch-card" data-open="${k}"><span class="ch-thumb"><img src="${s.img}" alt="" loading="lazy"></span><span class="ch-lec">${tr(s.lec)}</span><b>${tr(s.title)}</b><span class="ch-covers">${s.lessons.map((id) => esc((LESSONS.find((l) => l.id === id) || {}).title || id)).join(" · ")}</span></button>`; }).join("");
    g.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => open(b.dataset.open));
    return;
  }
  const i = CHEAT_ORDER.indexOf(cheatAt), prev = CHEAT_ORDER[i - 1], next = CHEAT_ORDER[i + 1];
  v.innerHTML = `<div class="ch-bar"><button type="button" class="btn" id="ch-back">← ${tr("All cheat sheets")}</button><span class="ch-nav"><button type="button" class="btn sm" id="ch-prev"${prev ? "" : " disabled"}>‹ ${tr("Previous")}</button><button type="button" class="btn sm" id="ch-next"${next ? "" : " disabled"}>${tr("Next")} ›</button><button type="button" class="btn sm" ${cheatAttrs(c)}>${tr("Zoom")}</button>${c.lessons.length ? `<button type="button" class="btn sm" id="ch-lesson">${tr("Open the lesson")}</button>` : ""}</span></div>
    <p class="ch-head"><span class="ch-lec">${tr(c.lec)} · ${i + 1} / ${CHEAT_ORDER.length}</span><b>${tr(c.title)}</b><span class="note">${esc(tr(c.cap))}</span></p>
    <button type="button" class="cheat-img ch-big${cheatDir ? " in-" + cheatDir : ""}" ${cheatAttrs(c)}><img src="${c.img}" alt="${esc(tr(c.cap))}" width="1280" height="${c.h}"></button>` +
    /* floating arrows beside the sheet, so you can flip sheets while reading without scrolling back up */
    (prev ? `<button type="button" class="ch-side prev" id="ch-sprev" aria-label="${esc(tr("Previous") + ": " + tr(CHEATS[prev].title))}" title="${esc(tr(CHEATS[prev].title))}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>` : "") +
    (next ? `<button type="button" class="ch-side next" id="ch-snext" aria-label="${esc(tr("Next") + ": " + tr(CHEATS[next].title))}" title="${esc(tr(CHEATS[next].title))}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>` : "");
  cheatDir = "";
  $("ch-back").onclick = () => open("");
  if (prev) $("ch-prev").onclick = $("ch-sprev").onclick = () => open(prev, "prev");
  if (next) $("ch-next").onclick = $("ch-snext").onclick = () => open(next, "next");
  if ($("ch-lesson")) $("ch-lesson").onclick = () => { setMode("learn"); const k = TL.findIndex((l) => l.id === c.lessons[0]); if (k >= 0) go(k); };
}

/* Two tracks share the lesson console: "basics" (Week 0 Java topics, its own tab) and "core" (Weeks 1–10). TL is the active list. */
const trackOf = (L) => (L.wk === "W0" ? "basics" : "core");
let track = store.get("track", "core"), TL = [], ti = 0, pi = 0, level = store.get("level", "l");
function setTrack(t) {
  if (TL.length && LESSONS.includes(TL[ti])) store.set("topic-" + track, ti);
  track = t; store.set("track", t); TL = LESSONS.filter((L) => trackOf(L) === t);
  ti = Math.min(store.get("topic-" + t, t === "core" ? store.get("topic", 0) : 0), TL.length - 1);
  /* "at-<track>" = the lesson id and point you were on. Found by id, so an update that adds or moves lessons
     still reopens the same lesson at the same point after a refresh. */
  const at = store.get("at-" + t, null), k = at ? TL.findIndex((L) => L.id === at.id) : -1;
  if (k >= 0) { ti = k; const p = TL[k].pts[at.pt]; pi = p ? Math.max(0, points(TL[k]).indexOf(p)) : 0; } else pi = 0;
  buildStrip(); paintStrip();   /* a rebuilt strip has no current or visited marks until painted */
}
const visited = new Set(store.get("visited", []));
/* Used by the phone topic map (topicnav.js): unmark one topic, or clear the visited marks of the list on screen
   (Java basics or Lessons). The open topic always stays marked. */
window.REHEARSAL_VISITED = {
  unmark(i) { const L = TL[i]; if (!L || i === ti) return; visited.delete(L.id); store.set("visited", [...visited]); paintStrip(); },
  reset() { TL.forEach((L, i) => { if (i !== ti) visited.delete(L.id); }); store.set("visited", [...visited]); paintStrip(); }
};
let mode = store.get("mode", "learn");
/* The Simple / Lecture / Exam switch is gone: every point shows (p.lv tags are kept in the data but ignored). */
/* dup = a point that repeats one shown elsewhere: kept in the data (Sinhala, bookmarks and the game refer to points by index) but not shown. */
const points = (L) => L.pts.filter((p) => !p.dup);

function buildStrip() {
  let prevWk = null;
  $("strip").innerHTML = TL.map((L, i) => {
    const start = L.wk !== prevWk && i > 0; prevWk = L.wk;
    /* Tab labels stay in English in both languages. */
    const enTitle = I18N.en("LESSONS." + LESSONS.indexOf(L) + ".title", L.title);
    return `<button class="seg${start ? " lecstart" : ""}" data-i="${i}" title="${esc(I18N.en("WEEKS." + L.wk, WEEKS[L.wk]) + " · " + enTitle)}"><i></i><span>${L.wk === "W0" ? "J" + (i + 1) : L.wk.replace("W", "")} ${esc(SHORT[L.id] || enTitle)}</span></button>`;
  }).join("");
  $("strip").querySelectorAll(".seg").forEach((b) => b.onclick = () => go(+b.dataset.i));
}
function paintStrip() {
  const bm = new Set(Object.entries(marks).filter(([, m]) => m && !m.x).map(([k]) => k.split("|")[0]));
  $("strip").querySelectorAll(".seg").forEach((b, i) => { b.classList.toggle("cur", i === ti); b.classList.toggle("done", visited.has(TL[i].id) && i !== ti); b.classList.toggle("bm", bm.has(TL[i].id)); });
  const cur = $("strip").querySelector(".seg.cur"); if (cur) cur.scrollIntoView({ block: "nearest", inline: "nearest" });
}
function renderTopic() {
  const L = TL[ti];
  visited.add(L.id); store.set("visited", [...visited]); store.set("topic-" + track, ti);
  $("s-eyebrow").textContent = WEEKS[L.wk] + " · " + tr("topic {0} of {1}", ti + 1, TL.length);
  $("s-title").textContent = L.title;
  $("s-fig").innerHTML = L.img ? picSlot(L.img, L.title, md(L.cap), tr(L.own ? "From your Week 3 folder (original diagram)" : "AI illustration (analogy only, not from the slides)"), L.prompt) : "";
  let dg = "";
  if (L.diagram === "states") dg = `<div class="dcap">${tr("Redrawn from L03 slide 27")}</div>` + statesSvg(null, "sd");
  else if (L.diagram === "poolflow") dg = `<div class="dcap">${tr("What happens to each submitted task (Executors notes p.17)")}</div>` + poolFlowSvg();
  $("s-diagram").innerHTML = dg ? `<div class="diagram">${dg}</div>` : "";
  $("s-key").innerHTML = md(autolink(L.key));
  $("s-anchors").innerHTML = L.anchors.map((a) => `<span>${esc(a)}</span>`).join("");
  $("s-play").innerHTML = (L.play ? `<button class="btn" id="to-play">${tr("Try it in the Playground →")}</button>` : "") + cheatBtn(TOPIC_CHEAT[L.id]);
  if (L.play) $("to-play").onclick = () => { pgTab = PLAY_FOR[L.play] || 0; setMode("play"); };
  $("s-thumbs").innerHTML = refs(L.slides).map((r) => `<button class="thumb${FLAGS[r] ? " flagged" : ""}" data-ref="${r}" title="${tr(FLAGS[r] ? "This page has a mistake: open to see the note" : "Open page")}"><img src="slides/${r}.webp" alt="" loading="lazy"><span>${refLabel(r)}</span></button>`).join("");
  const qs = DRILL.filter((q) => q.topic === L.id);
  $("s-qa").innerHTML = qs.length ? qs.map((q) => `<details class="qa" data-say><summary><span>${mdl(q.q, true)}</span>${ttsBtn("Read the question (and the answer when open)")}</summary><div class="qa-a">${mdl(q.a)}<div class="qa-src">${srcBtn(q.src, tr("Question: ") + refLabel(q.src))}${q.see && q.see !== q.src ? srcBtn(q.see, tr("Theory: ") + refLabel(q.see)) : ""}</div>${q.own ? `<span class="own">${tr("Answer worked out here, not printed on the sheet")}</span>` : ""}</div></details>`).join("") : `<p class="note">${tr('No practice questions for this topic yet. Use the "Check yourself" points.')}</p>`;
  renderSteps(); paintStrip();
}
/* One lesson point as a card. Used by the Lessons tab and by the CW tab's popup (REHEARSAL_POINT). */
function pointHtml(L, p, i, cur) {
  const cls = ["step", p.k, cur].join(" ");
  /* setup = the scenario a tutorial/program block depends on; why = one line on why the point matters. Both optional. */
  const setup = p.setup ? `<div class="setup"><b>${tr("The situation")}</b>${mdl(p.setup)}</div>` : "";
  const why = p.why ? `<div class="why"><b>${tr("Why it matters")}</b>${md(autolink(p.why))}</div>` : "";
  const body = setup + (p.k === "chk" ? `<div>${mdl(p.q)}</div><div class="ans" hidden>${mdl(p.a)}${codeExample(L, p)}</div><button class="btn sm reveal" style="margin-top:8px">${tr("Show answer")}</button>` : mdl(p.t)) + why;
  return `<article class="${cls}" data-i="${i}" data-say><div class="sh"><span class="chip layer">${tr(LAYER[p.k])}</span>${p.extra ? `<span class="extra" title="${tr("My own explanation or trick. Not printed on the slide, but the linked page backs the idea.")}">${tr("extra")}</span>` : ""}<span class="srcwrap">${srcBtns(p.src)}</span>${ttsBtn()}${bmBtn(L, L.pts.indexOf(p))}</div><div class="body">${body}${p.k === "chk" ? "" : codeExample(L, p)}${explainBox(L, p)}${ptFigure(p.fig, L.title)}</div></article>`;
}
window.REHEARSAL_POINT = (id, j) => { const L = LESSONS.find((x) => x.id === id), p = L && L.pts[j]; return p ? pointHtml(L, p, j, "cur") : ""; };
function renderSteps() {
  const L = TL[ti], P = points(L);
  pi = Math.max(0, Math.min(pi, P.length - 1));
  store.set("at-" + track, { id: L.id, pt: L.pts.indexOf(P[pi]) });
  const recall = mode === "recall";
  $("recall-note").hidden = !recall;
  $("s-budget").textContent = tr("point {0} of {1}", pi + 1, P.length);
  $("s-steps").innerHTML = P.map((p, i) => pointHtml(L, p, i, [i === pi ? "cur" : i < pi ? "past" : "future", recall && i >= pi ? "hidden" : ""].join(" "))).join("");
  $("s-steps").querySelectorAll(".step").forEach((el) => el.addEventListener("click", (e) => {
    if (e.target.closest(".reveal")) { const a = el.querySelector(".ans"); a.hidden = !a.hidden; e.target.textContent = tr(a.hidden ? "Show answer" : "Hide answer"); return; }
    if (e.target.closest("button, .term, .xp, .codex")) return;
    pi = +el.dataset.i; if (mode === "recall") pi = Math.min(pi + 1, P.length - 1); renderSteps();
  }));
  const cur = $("s-steps").querySelector(".step.cur");
  if (cur) { const r = cur.getBoundingClientRect(); if (r.bottom > innerHeight - 20 || r.top < 120) cur.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
}
/* "💡 සරලව": a casual Sinhala walk-through of the point (data-explain.js, Weeks 6–10), folded under the point.
   Its text uses «code», **bold**, "- " bullets and markdown tables. Remembers whether it was left open. */
function explainHtml(s) {
  const out = []; let list = [], table = [];
  const flush = () => {
    if (list.length) { out.push("<ul>" + list.map((x) => "<li>" + md(x) + "</li>").join("") + "</ul>"); list = []; }
    if (table.length) {
      const rows = table.filter((r) => !/^\|?[\s:|-]+\|?$/.test(r)).map((r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      out.push('<div class="xp-tw"><table>' + rows.map((r, i) => "<tr>" + r.map((c) => (i ? "<td>" : "<th>") + md(c) + (i ? "</td>" : "</th>")).join("") + "</tr>").join("") + "</table></div>"); table = [];
    }
  };
  for (const raw of String(s).split(/\n/)) {
    const ln = raw.trim();
    if (/^\|.*\|$/.test(ln)) { if (list.length) flush(); table.push(ln); continue; }
    if (/^[-*•] /.test(ln)) { if (table.length) flush(); list.push(ln.slice(2)); continue; }
    flush();
    if (ln) out.push("<p>" + md(ln) + "</p>");
  }
  flush();
  return out.join("");
}
/* "Code example": a small runnable Java program for the point (data-examples.js), folded under it.
   Comments are written "// English ¦ Sinhala": the side for the current language is shown. Code stays the same in both. */
const JKW = /\b(abstract|boolean|break|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|for|if|implements|import|instanceof|int|interface|long|new|null|package|private|protected|public|return|static|super|switch|synchronized|this|throw|throws|true|false|try|var|void|volatile|while|record)\b/g;
function codeLine(line, si) {
  let str = null, at = -1;   /* find a // that is not inside a "string" or 'c' */
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (str) { if (c === "\\") i++; else if (c === str) str = null; }
    else if (c === '"' || c === "'") str = c;
    else if (c === "/" && line[i + 1] === "/") { at = i; break; }
  }
  const code = (at < 0 ? line : line.slice(0, at)).replace(/\s+$/, "");
  let note = at < 0 ? "" : line.slice(at + 2).trim();
  if (note.includes("¦")) { const [en, s] = note.split("¦").map((x) => x.trim()); note = si && s ? s : en; }
  const hl = code.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, k) => k % 2 ? `<span class="cs">${esc(part)}</span>` : esc(part).replace(JKW, '<span class="ck">$1</span>').replace(/(@\w+)/g, '<span class="ca">$1</span>')).join("");
  return { hl, note: at < 0 ? null : esc(note) };
}
function codeExample(L, p) {
  const src = typeof EXAMPLES !== "undefined" && EXAMPLES[L.id + ":" + L.pts.indexOf(p)];
  if (!src) return "";
  const si = I18N.lang === "si", lines = String(src).replace(/^\s*\n/, "").replace(/\s+$/, "").split("\n");
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  /* each line is a block indented by its own spaces, so a wrapped line keeps its indent; a comment after code
     goes on its own line above that code, which keeps lines short on a phone */
  const row = (n, h, c) => `<span class="ln${c ? " cc" : ""}" style="--i:${n}ch">${" ".repeat(n)}${h || " "}</span>`;   /* real spaces, so a copy keeps the indent */
  const html = lines.map((l) => {
    const n = l.slice(ind).match(/^ */)[0].length, { hl, note } = codeLine(l.trim(), si);
    if (note == null) return row(n, hl);
    return (note ? row(n, "// " + note, true) : "") + (hl.trim() ? row(n, hl) : "");
  }).join("");
  const open = localStorage.getItem("cp:codex-open") === "1";   /* open one and they all stay open, in every block and lesson */
  return `<details class="codex nosay"${si ? ' lang="si"' : ""}${open ? " open" : ""}><summary>${tr("Code example")}</summary><pre><code>${html}</code></pre></details>`;
}
function explainBox(L, p) {
  if (I18N.lang !== "si") return "";   /* Sinhala mode only */
  const s = typeof EXPLAIN_SI !== "undefined" && EXPLAIN_SI[L.id + "-" + L.pts.indexOf(p)];
  if (!s) return "";
  const open = localStorage.getItem("cp:xp-open") === "1";
  return `<details class="xp" lang="si"${open ? " open" : ""}><summary>💡 සරලව</summary><div class="xp-b">${explainHtml(s)}</div></details>`;
}
/* Opening or closing one code example does the same to all of them, and is remembered for the next lesson and visit. */
let codexSync = false;
document.addEventListener("toggle", (e) => {
  const d = e.target; if (codexSync || !d.classList || !d.classList.contains("codex")) return;
  const want = localStorage.getItem("cp:codex-open") === "1"; if (d.open === want) return;
  localStorage.setItem("cp:codex-open", d.open ? "1" : "0");
  codexSync = true; document.querySelectorAll("details.codex").forEach((x) => { if (x !== d) x.open = d.open; });
  setTimeout(() => { codexSync = false; }, 0);   /* the other boxes' toggle events fire after this */
}, true);
document.addEventListener("toggle", (e) => { if (e.target.classList && e.target.classList.contains("xp")) localStorage.setItem("cp:xp-open", e.target.open ? "1" : "0"); }, true);
/* A picture inside a lesson block (data-figs.js), like FM Rehearsal's per-point figures. Tap to enlarge. */
function ptFigure(f, title) {
  if (!f) return "";
  const src = I18N.lang === "si" && f.imgSi ? f.imgSi : f.img;   /* a block may have its own Sinhala picture */
  return `<figure class="ptimg"><button type="button" data-img="${esc(src)}" data-img-title="${esc(title)}" data-img-cap="${esc(f.cap)}" aria-label="${tr("Enlarge picture: ")}${esc(f.cap)}"><img src="${esc(src)}" alt="${esc(f.cap)}" width="1024" height="572" loading="lazy"></button><figcaption>${esc(f.cap)} <span>· ${tr(f.drawn ? "Diagram, values checked against the slide" : "AI picture, labels checked against the slide")}</span></figcaption></figure>`;
}
function go(i) { ti = (i + TL.length) % TL.length; pi = 0; renderTopic(); scrollTo({ top: 0 }); }
/* Open a lesson by id from anywhere (drill, exam, code): switches to its tab first. */
function openLesson(id) { const L = LESSONS.find((x) => x.id === id); if (!L) return; setMode(trackOf(L) === "basics" ? "basics" : "learn"); go(TL.indexOf(L)); }
/* Used by the lesson search (search.js): open a lesson at one of its points (index in L.pts, -1 = top).
   If that point is hidden at the current depth, switch to a depth that shows it. */
/* Used by ask.js (the AI explainer): what is on screen, so its notes start from the open lesson or drill question. */
window.REHEARSAL_ASK = {
  current() {
    if (mode === "drill" || mode === "ict") { const q = dList()[dIdx]; return q ? { drill: q } : {}; }
    return (mode === "learn" || mode === "recall" || mode === "basics") && TL[ti] ? { lesson: TL[ti] } : {};
  }
};
window.REHEARSAL_SEARCH = {
  short: SHORT, hint: "deadlock, invokeAny, phaser",
  label: (L) => WEEKS[L.wk],
  /* where the lessons are now, for "Continue on another device" (handoff.js): lesson id, point index in L.pts, page */
  here() { const L = TL[ti]; if (!L) return null; const p = points(L)[pi]; return { id: L.id, pt: p ? L.pts.indexOf(p) : -1, mode, title: L.title || "" }; },
  open(id, j) {
    openLesson(id);
    const L = TL[ti], p = L && j >= 0 ? L.pts[j] : null;
    if (!p) return -1;
    pi = points(L).indexOf(p); renderSteps();
    return pi;
  }
};
/* What the mind map (mindmap.js) needs from in here: lesson text formatting, and opening the ICT Prep questions of one group */
window.REHEARSAL_MAPCTX = {
  mdl: (s) => mdl(s),
  openIct(g) { setMode("ict"); dTopic = g; dBadge = ""; dFilter = "all"; dIdx = 0; paintTopicFilter(); renderDrill(); scrollTo({ top: 0 }); }
};
function nextPoint() {
  const P = points(TL[ti]);
  if (mode === "recall") { const hidden = $("s-steps").querySelector(".step.cur.hidden"); if (hidden) { hidden.classList.remove("hidden"); return; } }
  if (pi < P.length - 1) { pi++; renderSteps(); } else if (ti < TL.length - 1) go(ti + 1);
}
function prevPoint() { if (pi > 0) { pi--; renderSteps(); } else if (ti > 0) { ti--; pi = 99; renderTopic(); } }
$("next").onclick = nextPoint; $("pprev").onclick = prevPoint;
$("prev").onclick = () => go(ti - 1); $("nslide").onclick = () => go(ti + 1);
document.querySelectorAll(".seg3 button").forEach((b) => b.onclick = () => { level = b.dataset.lv; store.set("level", level); paintLevel(); pi = 0; renderSteps(); });
function paintLevel() { document.querySelectorAll(".seg3 button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lv === level))); }

const DOCKS = ["right", "left", "bottom"], EDGE = { right: "M15 4v16", left: "M9 4v16", bottom: "M3 15h18" };
let dock = store.get("dock", "right");
function paintDock() {
  $("nav").dataset.dock = dock; document.body.dataset.dock = dock;
  const nx = DOCKS[(DOCKS.indexOf(dock) + 1) % 3];
  $("dock-edge").setAttribute("d", EDGE[dock]);
  $("dock").querySelector(".lb").textContent = tr("Dock " + nx);
  $("dock").title = tr("Move these controls to the " + nx); $("dock").setAttribute("aria-label", tr("Move these controls to the " + nx));
}
$("dock").onclick = () => { dock = DOCKS[(DOCKS.indexOf(dock) + 1) % 3]; store.set("dock", dock); paintDock(); };

/* ── Timer ── */
let elapsed = store.get("elapsed", 0), running = false, t0 = 0, tick = null;
const fmt = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
function paintClock() { const now = elapsed + (running ? (Date.now() - t0) / 1000 : 0); $("total").textContent = fmt(now); }
function toggleTimer() {
  if (running) { elapsed += (Date.now() - t0) / 1000; running = false; clearInterval(tick); store.set("elapsed", elapsed); }
  else { t0 = Date.now(); running = true; tick = setInterval(paintClock, 500); }
  paintGo(); paintClock();
}
const paintGo = () => { $("go").textContent = tr(running ? "Pause" : (elapsed ? "Resume" : "Start timer")); };
$("go").onclick = toggleTimer;
$("reset").onclick = () => { running = false; clearInterval(tick); elapsed = 0; store.set("elapsed", 0); paintGo(); paintClock(); };

/* ── Modes ── */
const VIEWS = ["learn", "map", "cheat", "drill", "code", "play", "game", "exam", "words", "marks", "cw"];
function setMode(m) {
  if (!["learn", "recall", "basics", "ict", ...VIEWS].includes(m)) m = "learn";
  const before = track;
  if (m === "basics") setTrack("basics"); else if (m === "learn") setTrack("core");
  mode = m; store.set("mode", m); document.body.dataset.mode = (m === "recall" || m === "basics" ? "learn" : m === "ict" ? "drill" : m);
  document.querySelectorAll(".modes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  const v = m === "recall" || m === "basics" ? "learn" : m === "ict" ? "drill" : m;
  if ((m === "basics" || m === "learn") && before !== track) { renderTopic(); scrollTo({ top: 0 }); }
  VIEWS.forEach((x) => { $("v-" + x).hidden = x !== v; });
  $("strip").hidden = v !== "learn";
  if (m !== "play") stopPlay();
  if (m !== "game" && GAMEUI) GAMEUI.stop();
  if (v === "learn") renderSteps();   /* keep the point you were on when coming back from another tab */
  if (m === "drill" || m === "ict") { useSet(m === "ict"); document.body.classList.toggle("ict-on", m === "ict"); renderDrill(); }
  if (m === "cheat") renderCheats();
  if (m === "code") renderCode();
  if (m === "play") renderPlay();
  if (m === "game") openGame();
  if (m === "exam") renderExam();
  if (m === "words") renderWords();
  if (m === "cw" && window.REHEARSAL_CW) REHEARSAL_CW.render();
  if (m === "marks") renderMarks();
  if (m === "map" && window.REHEARSAL_MAP) REHEARSAL_MAP.render();
}
document.querySelectorAll(".modes button").forEach((b) => b.onclick = () => setMode(b.dataset.mode));

/* ── Practice drill ── */
const qkey = (q) => q.src + "|" + (q.g ? q.q : I18N.en("DRILL." + DRILL.indexOf(q) + ".q", q.q)).replace(/\s+/g, " ").trim().slice(0, 40);
/* Each question's result comes from its multiple-choice attempt (mcqState below):
   right = picked the right option first try; wrong = a wrong pick, or revealed before picking right. */
let dFilter = "all", dTopic = "", dBadge = "", dIdx = 0;
/* The drill engine serves two question sets: DRILL (Practice drill tab) and ICT (ICT Prep tab, data-ict.js).
   In ICT the topic filter lists the paper's questions (q.g) instead of lessons. */
let DSET = DRILL;
const isIct = () => DSET !== DRILL;
function useSet(ict) { const S = ict && typeof ICT !== "undefined" ? ICT : DRILL; if (S === DSET) return; DSET = S; dFilter = "all"; dTopic = ""; dBadge = ""; dIdx = 0; paintTopicFilter(); }
function paintTopicFilter() {
  $("f-badge").hidden = !isIct();
  if (isIct()) $("f-badge").innerHTML = `<option value="">Every badge</option>` + Object.keys(ICT_BADGES).filter((k) => ICT.some((q) => q.b === k)).map((k) => `<option value="${k}"${k === dBadge ? " selected" : ""}>${esc(ICT_BADGES[k].label)} (${ICT.filter((q) => q.b === k).length})</option>`).join("");
  if (isIct()) { $("f-topic").innerHTML = `<option value="">${tr("Every question")}</option>` + Object.keys(ICT_GROUPS).map((g) => `<option value="${g}"${g === dTopic ? " selected" : ""}>${esc(ICT_GROUPS[g])}</option>`).join(""); return; } $("f-topic").innerHTML = `<option value="">${tr("Every topic")}</option>` + LESSONS.filter((L) => DSET.some((q) => q.topic === L.id)).map((L) => `<option value="${L.id}"${L.id === dTopic ? " selected" : ""}>${L.wk} · ${esc(L.title)}</option>`).join(""); }
paintTopicFilter();
function dRes(q) { const st = mcqState[qkey(q)]; if (!st) return null; if (st.ok && !st.w.length) return "ok"; if (st.w.length || st.done) return "no"; return null; }
function dList() { return DSET.filter((q) => (!dTopic || (isIct() ? q.g : q.topic) === dTopic) && (!dBadge || !isIct() || q.b === dBadge) && (dFilter === "all" || dRes(q) === "no")); }
function dScore() {
  const right = DSET.filter((q) => dRes(q) === "ok").length, done = DSET.filter((q) => dRes(q)).length;
  $("meter").style.width = (100 * right / DSET.length) + "%";
  $("qa-count").textContent = tr("Score {0} / {1} · {2} answered", right, DSET.length, done);
}
/* Colour one question's number in the bar after it is answered. */
function dMark(q) { const b = $("qa-bar").querySelector(`[data-q="${DSET.indexOf(q)}"]`), r = dRes(q); if (b) { b.classList.toggle("rc-qok", r === "ok"); b.classList.toggle("rc-qno", r === "no"); } dScore(); }
/* Hide / show Your working and Sketch, so a long question or answer can use the full width. Remembered on this device. */
let padOff = store.get("padOff", false);
function paintPadOff() {
  $("qa-card").classList.toggle("pad-off", padOff);
  const b = $("pad-toggle"); b.setAttribute("aria-expanded", String(!padOff));
  b.textContent = tr(padOff ? "‹ Show working" : "Hide working ›");
  b.title = tr(padOff ? "Show Your working and Sketch" : "Hide Your working and Sketch so the question uses the full width");
}
$("pad-toggle").onclick = () => { padOff = !padOff; store.set("padOff", padOff); paintPadOff(); };
function renderDrill() {
  const list = dList(); paintPadOff();
  dScore();
  ["f-all", "f-again"].forEach((id) => $(id).setAttribute("aria-pressed", String((id === "f-all") === (dFilter === "all"))));
  if (list.length) dIdx = ((dIdx % list.length) + list.length) % list.length;
  $("qa-bar").innerHTML = list.map((q, n) => { const i = DSET.indexOf(q), r = dRes(q); return `<button class="rc-qn${r === "ok" ? " rc-qok" : r === "no" ? " rc-qno" : ""}" data-q="${i}" aria-current="${n === dIdx ? "step" : "false"}" title="${tr("Question")} ${i + 1}">${i + 1}</button>`; }).join("");
  $("qa-bar").querySelectorAll("[data-q]").forEach((b) => b.onclick = () => { dIdx = dList().indexOf(DSET[+b.dataset.q]); renderDrill(); });
  $("qa-bar").hidden = !list.length;
  { const cur = $("qa-bar").querySelector('[aria-current="step"]'); if (cur) { const bar = $("qa-bar"); bar.scrollLeft = cur.offsetLeft - bar.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2; } }
  if (!list.length) { $("qa-from").innerHTML = ""; $("qa-q").textContent = tr(dFilter === "again" ? "No wrong answers here. Pick “All questions” to keep going." : "No questions in this topic."); $("qa-a").hidden = true; ["qa-reveal", "qa-prev", "qa-next", "qa-lesson", "qa-redo", "qa-pad", "qa-opts", "qa-msg"].forEach((i) => $(i).hidden = true); $("qa-tip").hidden = true; syncCheat(null); padLoad(null); return; }
  const q = list[dIdx], qi = DSET.indexOf(q), L = LESSONS.find((x) => x.id === q.topic);
  $("qa-from").innerHTML = q.g
    ? `${(() => { const B = ICT_BADGES[q.b] || { label: q.b, cls: "ict-new", title: "" }; return `<span class="ict-badge ${B.cls}" title="${esc(B.title)}">${esc(B.label)}</span>`; })()}<span>${esc(q.orig ? q.part : "Like " + q.part)} · ${q.marks} marks · ${dIdx + 1} / ${list.length} · ${esc(L ? L.title : "")}</span>${q.see ? srcBtn(q.see, tr("Theory: ") + refLabel(q.see)) : ""}`
    : `<span>${tr("Question")} ${qi + 1} · ${dIdx + 1} / ${list.length} · ${esc(L ? L.title : "")}</span>${srcBtn(q.src, tr("Question: ") + refLabel(q.src))}${q.see ? srcBtn(q.see, tr("Theory: ") + refLabel(q.see)) : ""}`;
  $("qa-q").innerHTML = qSrcTag(mdl(q.q, true)) + " " + ttsBtn("Read the question aloud") + cheatBtn(TOPIC_CHEAT[q.topic], true); syncCheat(TOPIC_CHEAT[q.topic]);
  $("qa-a").innerHTML = ttsBtn("Read the answer aloud") + mdl(q.a) + (q.own ? `<div><span class="own">${tr('Answer worked out here, not printed on the sheet. Check it against the "Theory" page.')}</span></div>` : "");
  $("qa-a").hidden = true; $("qa-tip").hidden = false;
  $("qa-reveal").hidden = false; $("qa-lesson").hidden = !L;
  const many = list.length > 1; $("qa-prev").hidden = !many; $("qa-next").hidden = !many; $("qa-pad").hidden = false;
  renderOpts(q);
  padLoad(q);
  redoState(q);
}
/* Pulls the leading "Tutorial 1 Q7:" / "Revision A2:" into a small tag above the question.
   The text stays in #qa-q unchanged (punctuation only hidden), so saved pen drawings keyed on it still match. */
function qSrcTag(html) {
  const k = html.lastIndexOf('<span class="ln');   /* a last line set apart by a blank line is the actual ask: bold it */
  if (k > 0 && html.startsWith('<span class="ln sb"', k)) html = html.slice(0, k) + '<span class="ln sb q-ask"' + html.slice(k + 19);
  return html.replace(/^<span class="ln">((?:Tutorial|Revision|Past paper|Exam|Exercise|Lab)\b[^:.<]{0,40}?)([:.])\s?/, (m, t, p) => `<span class="ln"><span class="q-tag">${t}<span class="q-punc">${p} </span></span>`)
    .replace(/^<span class="ln"><span class="q-tag">([^<]*)<span class="q-punc">[.:] <\/span><\/span><\/span>/, (m) => m.replace('class="ln"', 'class="ln q-only-tag"'));
}
/* Reset question: clears this one question's answer, typed working, sketch and pen drawing, then shows it fresh.
   The button only shows when there is something to clear. */
const inkHash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };   /* same as ink.js */
const inkKey = () => { const t = $("qa-q").textContent.trim(); return t ? "ink:drill:" + inkHash(t) + ":" + I18N.lang : null; };
function redoState(q) {
  const k = q && inkKey(), ink = k ? store.get(k, []) : [];
  $("qa-redo").hidden = !q || !(dRes(q) || mcqState[qkey(q)] || store.get("pad:" + qkey(q), null) || (Array.isArray(ink) && ink.length));
}
$("qa-redo").onclick = async () => {
  const q = dList()[dIdx]; if (!q) return;
  if (pad.timer) padWrite();
  const pk = "pad:" + qkey(q), p = store.get(pk, null), ik = inkKey(), ink = ik ? store.get(ik, []) : [];
  if ((p || (Array.isArray(ink) && ink.length)) && !confirm(tr("Reset this question? Your answer, typed working and sketch for it will be cleared."))) return;
  $("qa-q").textContent = ""; await Promise.resolve();   /* lets the pen layer save and let go of this question first */
  pad.key = null; store.del(pk); if (ik) store.del(ik);
  delete mcqState[qkey(q)]; saveMcq(true);
  const n = dList().indexOf(q); if (n >= 0) dIdx = n;   /* in "Wrong ones" the question may drop out of the list */
  renderDrill();
};
/* Multiple choice: options come from data-mcq.js (first one is correct) and are shuffled the same way every time
   for a given question, so the right answer isn't always in the same place. */
function optOrder(q) {
  let h = 2166136261; const s = qkey(q);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  const idx = q.o.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}
/* What was picked on each question (wrong options tried, answered or revealed) is saved on this device,
   so going back shows the question as you left it and the number bar keeps its colours. "Reset all" clears it. */
let mcqState = store.get("mcq", {});
if (!mcqState || typeof mcqState !== "object") mcqState = {};
const saveMcq = (replace) => { store.set("mcq", mcqState); syncMcq(replace); };

/* ── Bookmarks: lesson points saved for later (Bookmarks tab) ──
   marks["<lesson id>|<point index>"] = { at, s: start of the point's text, k: kind } or { at, x: 1 } once removed.
   A removal is kept with its time so synced devices agree (newest change wins, see api/sync.js).
   s finds the point again if a later edit moves it to another index. */
/* Stored as "bookmarks": the name "marks" was already taken by the drill's own marks (cleared by "Reset all"). */
const okMark = (k, m) => /^[A-Za-z0-9_-]{1,40}\|\d{1,3}$/.test(k) && m && typeof m === "object" && +m.at > 0;
let marks = store.get("bookmarks", {});
if (!marks || typeof marks !== "object" || Array.isArray(marks)) marks = {};
for (const k of Object.keys(marks)) if (!okMark(k, marks[k])) delete marks[k];
const plain = (t) => String(t || "").replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, "$1").replace(/[«»]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*_#>]|<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const ptText = (p) => plain(p.k === "chk" ? p.q : p.t);
const markKey = (L, i) => L.id + "|" + i;
const isMarked = (L, i) => { const m = marks[markKey(L, i)]; return !!(m && !m.x); };
const bmSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>';
/* Each bookmark has a category, c: Memorize, Hard or Look up later. Bookmarks made before categories count as Look up later. */
const BM_CATS = [["mem", "Memorize"], ["hard", "Hard"], ["later", "Look up later"]];
const catOf = (m) => (m && BM_CATS.some(([c]) => c === m.c) ? m.c : "later");
const catName = (c) => tr((BM_CATS.find(([x]) => x === c) || BM_CATS[2])[1]);
if (typeof SI_UI !== "undefined") Object.assign(SI_UI, {
  "Memorize": "කටපාඩම් කරන්න", "Hard": "අමාරුයි", "Look up later": "පස්සේ බලන්න", "Bookmark as": "Bookmark කරන්නේ",
  "Bookmarked as": "Bookmark කරලා තියෙන්නේ", "All": "ඔක්කොම", "Change bookmark (B)": "Bookmark එක වෙනස් කරන්න (B)",
  "No points in this list yet.": "මේ list එකේ තාම points නැහැ.", "Change category": "Category එක වෙනස් කරන්න"
});
const bmLabel = (on) => tr(on ? "Change bookmark (B)" : "Bookmark this point (B)");
const bmBtn = (L, i) => { const on = isMarked(L, i), l = bmLabel(on);
  return `<button class="bm-btn" type="button" data-bm="${esc(markKey(L, i))}" data-c="${on ? catOf(marks[markKey(L, i)]) : ""}" aria-pressed="${on}" aria-haspopup="menu" aria-label="${l}" title="${l}">${bmSvg}</button>`; };
/* c = a category to save the point under, or null to remove the bookmark */
function setMark(key, c) {
  const [id, n] = key.split("|"), L = LESSONS.find((x) => x.id === id), p = L && L.pts[+n]; if (!p) return;
  if (c) { marks[key] = { at: Date.now(), s: ptText(p).slice(0, 140), k: p.k, c }; store.set("bmLast", c); }
  else marks[key] = { at: Date.now(), x: 1 };
  store.set("bookmarks", marks); syncMcq();
  if (navigator.vibrate) try { navigator.vibrate(c ? 12 : 6); } catch (e) {}
  paintMarks();
}
/* The B key: bookmark under the category used last, or remove the bookmark */
function toggleMark(key) {
  const [id, n] = key.split("|"), L = LESSONS.find((x) => x.id === id); if (!L) return;
  setMark(key, isMarked(L, +n) ? null : store.get("bmLast", "later"));
}
/* The category menu: opens from a bookmark button, or from the category tag on a card in the Bookmarks tab */
let bmMenu = null;
function closeBmMenu() { const m = bmMenu; if (!m) return; bmMenu = null; m.classList.remove("on"); setTimeout(() => m.remove(), 200); }
function openBmMenu(btn, key) {
  if (bmMenu && bmMenu._key === key) { closeBmMenu(); return; }
  closeBmMenu();
  const [id, n] = key.split("|"), L = LESSONS.find((x) => x.id === id); if (!L) return;
  const on = isMarked(L, +n), cur = on ? catOf(marks[key]) : "";
  const m = document.createElement("div"); m.className = "bm-menu"; m.setAttribute("role", "menu"); m._key = key;
  m.innerHTML = `<b>${tr(on ? "Bookmarked as" : "Bookmark as")}</b>` + BM_CATS.map(([c, l]) => `<button type="button" role="menuitemradio" aria-checked="${c === cur}" data-cat="${c}"><i class="bm-dot" data-c="${c}"></i><span>${tr(l)}</span><svg class="bm-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>`).join("")
    + (on ? `<button type="button" class="bm-rm" data-cat="">${tr("Remove bookmark")}</button>` : "");
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  const x = Math.min(innerWidth - w - 8, Math.max(8, r.right - w)); let y = r.bottom + 8, up = false;
  if (y + h > innerHeight - 8) { y = Math.max(8, r.top - h - 8); up = true; }
  m.style.left = x + "px"; m.style.top = y + "px";
  m.style.transformOrigin = `${Math.round(r.left + r.width / 2 - x)}px ${up ? "100%" : "0"}`;
  void m.offsetWidth; m.classList.add("on");   /* style flushed first, so it still animates in */
  m.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    e.stopPropagation(); const c = b.dataset.cat;
    if (c !== cur) { m.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-checked", String(x === b))); setMark(key, c || null); }
    setTimeout(closeBmMenu, c && c !== cur ? 140 : 0);
  });
  m._btn = btn; m._top = r.top; bmMenu = m;
}
document.addEventListener("pointerdown", (e) => { if (bmMenu && !bmMenu.contains(e.target) && !(e.target.closest && e.target.closest("[data-bm], [data-bmcat]"))) closeBmMenu(); }, true);
window.addEventListener("keydown", (e) => { if (bmMenu && e.key === "Escape") { e.stopPropagation(); e.preventDefault(); closeBmMenu(); } }, true);
/* close once the page scrolls the button away, not on the small scroll that can still be settling when it opens */
window.addEventListener("scroll", () => { if (bmMenu && Math.abs(bmMenu._btn.getBoundingClientRect().top - bmMenu._top) > 40) closeBmMenu(); }, true);
window.addEventListener("resize", closeBmMenu);
/* Every live bookmark, with the point it points at now (j = -1 when it can no longer be found). */
function markList() {
  return Object.entries(marks).filter(([k, m]) => okMark(k, m) && !m.x).map(([key, m]) => {
    const [id, n] = key.split("|"), L = LESSONS.find((x) => x.id === id);
    let j = -1;
    if (L) {
      const head = plain(m.s).slice(0, 40), at = L.pts[+n];
      if (at && (!head || ptText(at).startsWith(head))) j = +n;
      else { j = head ? L.pts.findIndex((p) => ptText(p).startsWith(head)) : -1; if (j < 0 && at) j = +n; }   /* other language: trust the index */
    }
    return { key, m, L, j };
  });
}
/* Repaint everything that shows bookmarks: the buttons (also the copy in the point pop-up), the tab count, the topic strip and the tab itself. */
function paintMarks() {
  document.querySelectorAll("[data-bm]").forEach((b) => {
    const [id, n] = b.dataset.bm.split("|"), L = LESSONS.find((x) => x.id === id); if (!L) return;
    const on = isMarked(L, +n), l = bmLabel(on);
    b.setAttribute("aria-pressed", String(on)); b.title = l; b.setAttribute("aria-label", l); b.dataset.c = on ? catOf(marks[b.dataset.bm]) : "";
  });
  const n = markList().length, c = $("m-marks") && $("m-marks").querySelector(".bm-n");
  if (c) { c.textContent = n ? String(n) : ""; c.hidden = !n; }
  if (TL.length) paintStrip();
  if (mode === "marks") renderMarks();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest("[data-bm], [data-bmcat]"); if (!b) return;
  e.preventDefault(); e.stopPropagation(); openBmMenu(b, b.dataset.bm || b.dataset.bmcat);
}, true);
let marksSort = store.get("marksSort", "topic"), marksFull = false, marksCat = store.get("marksCat", "");
function renderMarks() {
  const every = markList(), box = $("bm-list");
  if (marksCat && !BM_CATS.some(([c]) => c === marksCat)) marksCat = "";
  const tally = (c) => every.filter((x) => !c || catOf(x.m) === c).length;
  $("bm-cats").innerHTML = [["", "All"], ...BM_CATS].map(([c, l]) => `<button type="button" data-fc="${c}" aria-pressed="${c === marksCat}"${c ? ` data-c="${c}"` : ""}>${c ? `<i class="bm-dot" data-c="${c}"></i>` : ""}${tr(l)}<em>${tally(c)}</em></button>`).join("");
  $("bm-cats").hidden = !every.length;
  const list = every.filter((x) => !marksCat || catOf(x.m) === marksCat);
  $("bm-count").textContent = list.length === 1 ? tr("1 point") : tr("{0} points", list.length);
  document.querySelectorAll("#bm-sort button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.s === marksSort)));
  $("bm-full").textContent = tr(marksFull ? "Show short" : "Read all in full");
  $("bm-full").hidden = !list.length;
  if (!list.length && every.length) { box.innerHTML = `<div class="bm-empty"><p>${tr("No points in this list yet.")}</p></div>`; return; }
  if (!list.length) { box.innerHTML = `<div class="bm-empty">${bmSvg}<b>${tr("Save points to come back to")}</b><p>${tr("Tap the bookmark button on any lesson point, or press B on the point you are on. Saved points show up here.")}</p></div>`; return; }
  const card = ({ key, m, L, j }) => {
    const p = L && j >= 0 ? L.pts[j] : null, lessonNo = L ? LESSONS.filter((x) => trackOf(x) === trackOf(L)).indexOf(L) + 1 : "";
    const cat = catOf(m), tag = p ? `<button type="button" class="bm-cat" data-bmcat="${esc(key)}" data-c="${cat}" aria-haspopup="menu" title="${tr("Change category")}"><i class="bm-dot" data-c="${cat}"></i>${catName(cat)}</button>` : "";
    const head = (L ? `${lessonNo} ${esc(SHORT[L.id] || L.title)} · ${tr(LAYER[p ? p.k : m.k] || "")}` : tr("Lesson removed")) + tag;
    /* The card is a block the point pop-up (zoom.js) can open: tap it to read the point full size, with its picture,
       and step through the other bookmarks. The Open lesson button goes to the lesson itself. */
    const body = p ? (p.setup ? `<div class="setup"><b>${tr("The situation")}</b>${mdl(p.setup)}</div>` : "") + (p.k === "chk" ? `<div>${mdl(p.q)}</div><div class="why"><b>${tr("Answer")}</b>${mdl(p.a)}</div>` : mdl(p.t)) + (p.why ? `<div class="why"><b>${tr("Why it matters")}</b>${md(autolink(p.why))}</div>` : "") + ptFigure(p.fig, L.title)
      : `<p>${esc(m.s || "")}</p><p class="bm-gone">${tr("This point was moved or removed.")}</p>`;
    const fig = p && p.fig ? `<img class="bm-th" src="${esc(p.fig.img)}" alt="" loading="lazy">` : "";
    const go = p ? `<button type="button" class="btn sm bm-go" data-goto="${esc(L.id)}|${j}">${tr("Open lesson")} →</button>` : "";
    return `<article class="bm-card${p ? "" : " gone"}" data-say>${fig}<div class="bm-main"><div class="sh bm-h">${head}</div><div class="body bm-t">${body}</div></div><div class="bm-acts">${go}<button type="button" class="bm-x" data-unmark="${esc(key)}" aria-label="${tr("Remove bookmark")}" title="${tr("Remove bookmark")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></article>`;
  };
  box.classList.toggle("full", marksFull);
  if (marksSort === "new") { box.innerHTML = list.sort((a, b) => b.m.at - a.m.at).map(card).join(""); return; }
  const order = (x) => (x.L ? LESSONS.indexOf(x.L) * 1000 + Math.max(0, x.j) : 1e9);
  list.sort((a, b) => order(a) - order(b));
  const wks = [...new Set(LESSONS.map((L) => L.wk))];
  let html = "", wk = null;
  list.forEach((x) => {
    const w = x.L ? x.L.wk : "?";
    if (w !== wk) { wk = w; const c = ["#3B82F6", "#14B8A6", "#F59E0B", "#A855F7", "#F97316", "#22C55E", "#EC4899", "#06B6D4"][Math.max(0, wks.indexOf(w)) % 8]; html += `<h3 class="bm-wk" style="--c:${c}">${esc(x.L ? WEEKS[w] : tr("Other"))}</h3>`; }
    html += card(x);
  });
  box.innerHTML = html;
}
$("bm-list").addEventListener("click", (e) => {
  const x = e.target.closest("[data-unmark]");
  if (x) { marks[x.dataset.unmark] = { at: Date.now(), x: 1 }; store.set("bookmarks", marks); syncMcq(); paintMarks(); }
});
/* Open lesson: from the list, or from the copy of the card in the point pop-up (closed first with Esc). */
document.addEventListener("click", (e) => {
  const g = e.target.closest && e.target.closest("[data-goto]"); if (!g) return;
  e.preventDefault(); e.stopPropagation();
  if (document.querySelector(".zc-pop")) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const [id, j] = g.dataset.goto.split("|"); setTimeout(() => REHEARSAL_SEARCH.open(id, +j), 0);
}, true);
$("bm-cats").addEventListener("click", (e) => { const b = e.target.closest("[data-fc]"); if (!b) return; marksCat = b.dataset.fc; store.set("marksCat", marksCat); renderMarks(); });
document.querySelectorAll("#bm-sort button").forEach((b) => b.onclick = () => { marksSort = b.dataset.s; store.set("marksSort", marksSort); renderMarks(); });
$("bm-full").onclick = () => { marksFull = !marksFull; renderMarks(); };
/* Owner devices joined with ?akid=owner-… (ask.js) share drill progress through /api/sync: answers made on any of
   them show on all. Everyone else keeps progress on this device only, as before. */
const syncId = () => { try { const u = localStorage.getItem("ak:uid") || ""; return /^owner-[a-z0-9-]{4,34}$/.test(u) ? u : ""; } catch (e) { return ""; } };
let syncT = 0, syncReplace = false, syncBusy = false;
function syncMcq(replace, now) {
  if (!syncId() || !navigator.onLine) return;
  if (replace) syncReplace = true;
  clearTimeout(syncT); syncT = setTimeout(syncNow, now ? 0 : 1200);
}
async function syncNow() {
  if (syncBusy) { syncT = setTimeout(syncNow, 800); return; }
  syncBusy = true;
  const replace = syncReplace; syncReplace = false;
  try {
    const r = await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
      body: JSON.stringify({ uid: syncId(), app: "cp", mcq: mcqState, marks, epoch: store.get("mcqEpoch", 0), replace }) });
    if (!r.ok) return;
    const j = await r.json(), got = j.mcq || {}; store.set("mcqEpoch", +j.epoch || 0);
    if (j.marks && typeof j.marks === "object" && JSON.stringify(j.marks) !== JSON.stringify(marks)) { marks = j.marks; store.set("bookmarks", marks); paintMarks(); }
    if (JSON.stringify(got) !== JSON.stringify(mcqState)) {
      mcqState = got; store.set("mcq", mcqState);
      if ((mode === "drill" || mode === "ict") && !document.querySelector("#qa-opts .opt.ok, #qa-opts .opt:focus")) renderDrill();
    }
  } catch (e) { if (replace) syncReplace = true; }
  finally { syncBusy = false; }
}
/* pull on start (after ask.js has read any ?akid=), when coming back to the tab, and when back online */
setTimeout(() => syncMcq(false, true), 400);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncMcq(false, true); });
addEventListener("online", () => syncMcq(false, true));
let mcqQ = null;
const mcqOf = (q) => mcqState[qkey(q)] || (mcqState[qkey(q)] = { w: [] });
function renderOpts(q) {
  mcqQ = q;
  const box = $("qa-opts"), msg = $("qa-msg");
  msg.textContent = ""; msg.className = "mcq-msg"; msg.hidden = false;
  if (!q.o || !q.o.length) { box.hidden = true; box.innerHTML = ""; return; }
  box.hidden = false;
  box.innerHTML = optOrder(q).map((oi, n) => `<button type="button" class="opt" data-oi="${oi}"><span class="k" aria-hidden="true">${"ABCD"[n] || n + 1}</span><span class="ot">${md(q.o[oi])}</span></button>`).join("");
  box.querySelectorAll(".opt").forEach((b) => b.onclick = () => pickOpt(b));
  /* Restore an earlier attempt without replaying the animations. */
  const st = mcqState[qkey(q)]; if (!st) return;
  box.querySelectorAll(".opt").forEach((b) => { if (st.w.includes(+b.dataset.oi)) { b.classList.add("wrong", "settled"); b.disabled = true; b.setAttribute("aria-disabled", "true"); } });
  if (st.ok) { msg.textContent = tr("Correct!") + (st.w.length ? "" : " " + tr("Got it first try")); msg.className = "mcq-msg ok"; }
  else if (st.w.length && !st.done) { msg.textContent = tr("Not quite. Try another one."); msg.className = "mcq-msg no"; }
  if (st.done) { reveal(true); box.querySelectorAll(".opt").forEach((b) => b.classList.add("settled")); }
}
function replay(el, cls) { el.classList.remove(cls, "settled"); void el.offsetWidth; el.classList.add(cls); }
function pickOpt(b) {
  if (b.disabled || !mcqQ) return;
  const msg = $("qa-msg"), st = mcqOf(mcqQ);
  if (b.dataset.oi === "0") {
    replay(b, "right"); st.ok = true; saveMcq();
    msg.textContent = tr("Correct!") + (st.w.length ? "" : " " + tr("Got it first try")); msg.className = "mcq-msg ok";
    reveal();
  } else {
    if (!st.w.includes(+b.dataset.oi)) st.w.push(+b.dataset.oi); saveMcq();
    replay(b, "wrong"); b.disabled = true; b.setAttribute("aria-disabled", "true");
    msg.textContent = tr("Not quite. Try another one."); msg.className = "mcq-msg no"; dMark(mcqQ); redoState(mcqQ);
    if (navigator.vibrate) try { navigator.vibrate([60, 40, 60]); } catch (e) {}
  }
}
function reveal(restoring) {
  $("qa-opts").querySelectorAll(".opt").forEach((o) => {
    if (o.dataset.oi === "0") o.classList.add("right"); else if (!o.classList.contains("wrong")) o.classList.add("dim");
    o.disabled = true;
  });
  if (!restoring && mcqQ) { mcqOf(mcqQ).done = true; saveMcq(); dMark(mcqQ); redoState(mcqQ); }
  $("qa-a").hidden = false; $("qa-tip").hidden = true; $("qa-reveal").hidden = true;
}
$("qa-reveal").onclick = () => reveal();
$("qa-next").onclick = () => { dIdx++; renderDrill(); };
$("qa-prev").onclick = () => { const n = dList().length; if (n) { dIdx = (dIdx - 1 + n) % n; renderDrill(); } };

/* Working pad: typed notes plus a sketch per question, saved on this device. Strokes live in a fixed 1000 × 625 space. */
const PAD_W = 1000, PAD_H = 625;
const pad = { key: null, strokes: [], hist: [], tool: "pen", cur: null, timer: 0 };
const padCv = $("pad-canvas"), padCx = padCv.getContext("2d");
function padWrite() {
  clearTimeout(pad.timer); pad.timer = 0; if (!pad.key) return;
  const t = $("pad-text").value;
  if (!t && !pad.strokes.length) store.del(pad.key); else store.set(pad.key, { t, s: pad.strokes });
  padStatus();
  if (mcqQ && pad.key === "pad:" + qkey(mcqQ)) redoState(mcqQ);
}
function padSave() { clearTimeout(pad.timer); pad.timer = setTimeout(padWrite, 300); }
function padStatus() { $("pad-saved").textContent = ($("pad-text").value || pad.strokes.length) ? tr("Saved on this device") : ""; }
function padLoad(q) {
  if (pad.timer) padWrite();
  pad.key = q ? "pad:" + qkey(q) : null;
  const d = pad.key ? store.get(pad.key, {}) : {};
  $("pad-text").value = d.t || ""; pad.strokes = Array.isArray(d.s) ? d.s : []; pad.hist = []; pad.cur = null;
  padSize(); padStatus(); padUndoState();
}
function padSize() {
  const w = padCv.clientWidth; if (!w) return;
  const r = window.devicePixelRatio || 1, W = Math.round(w * r), H = Math.round(w * PAD_H / PAD_W * r);
  if (padCv.width !== W || padCv.height !== H) { padCv.width = W; padCv.height = H; }
  padDraw();
}
function padDraw() {
  const s = padCv.width / PAD_W;
  padCx.setTransform(1, 0, 0, 1, 0, 0); padCx.clearRect(0, 0, padCv.width, padCv.height); padCx.setTransform(s, 0, 0, s, 0, 0);
  padCx.lineCap = padCx.lineJoin = "round"; padCx.strokeStyle = getComputedStyle(padCv).color;
  for (const st of pad.cur ? pad.strokes.concat([pad.cur]) : pad.strokes) {
    const p = st.p; if (!p || p.length < 2) continue;
    padCx.globalCompositeOperation = st.e ? "destination-out" : "source-over"; padCx.lineWidth = st.e ? 34 : 5;
    padCx.beginPath(); padCx.moveTo(p[0], p[1]);
    if (p.length === 2) padCx.lineTo(p[0] + 0.1, p[1]);
    for (let i = 2; i < p.length; i += 2) padCx.lineTo(p[i], p[i + 1]);
    padCx.stroke();
  }
  padCx.globalCompositeOperation = "source-over";
}
const padPt = (e) => { const b = padCv.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * PAD_W), Math.round((e.clientY - b.top) / b.height * PAD_H)]; };
padCv.addEventListener("pointerdown", (e) => {
  if (e.button > 0 && e.button !== 5) return;
  padCv.setPointerCapture(e.pointerId);
  pad.cur = { p: padPt(e) }; if (pad.tool === "eraser" || e.button === 5) pad.cur.e = 1;
  padDraw(); e.preventDefault();
});
padCv.addEventListener("pointermove", (e) => {
  if (!pad.cur) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of (evs.length ? evs : [e])) pad.cur.p.push(...padPt(ev));
  padDraw();
});
const padEnd = () => { if (!pad.cur) return; pad.hist.push(pad.strokes.slice()); pad.strokes = pad.strokes.concat([pad.cur]); pad.cur = null; padDraw(); padSave(); padUndoState(); };
padCv.addEventListener("pointerup", padEnd); padCv.addEventListener("pointercancel", padEnd);
function padTool(t) { pad.tool = t; $("pad-pen").setAttribute("aria-pressed", String(t === "pen")); $("pad-eraser").setAttribute("aria-pressed", String(t === "eraser")); }
function padUndoState() { $("pad-undo").disabled = !pad.hist.length; $("pad-clear").disabled = !pad.strokes.length; }
$("pad-pen").onclick = () => padTool("pen"); $("pad-eraser").onclick = () => padTool("eraser");
$("pad-undo").onclick = () => { if (!pad.hist.length) return; pad.strokes = pad.hist.pop(); padDraw(); padSave(); padUndoState(); };
$("pad-clear").onclick = () => { if (!pad.strokes.length) return; pad.hist.push(pad.strokes); pad.strokes = []; padDraw(); padSave(); padUndoState(); };
$("pad-text").addEventListener("input", padSave);
addEventListener("pagehide", () => { if (pad.timer) padWrite(); });
if (window.ResizeObserver) new ResizeObserver(() => padSize()).observe(padCv); else addEventListener("resize", padSize);
$("qa-lesson").onclick = () => { const q = dList()[dIdx]; openLesson(q.topic); };
/* Reset all: every drill answer, working and sketch on this device. */
$("f-reset").onclick = () => {
  if (!confirm(isIct() ? "Reset ICT Prep? Every answer, typed working and sketch for all " + DSET.length + " ICT questions will be cleared from this device." : tr("Reset the practice drill? Every answer, typed working, sketch and pen drawing for all {0} questions will be cleared from this device.", DSET.length))) return;
  padLoad(null);
  if (isIct()) DSET.forEach((q) => store.del("pad:" + qkey(q)));
  else try { Object.keys(localStorage).filter((k) => (k.startsWith("cpr:pad:") && !k.startsWith("cpr:pad:ICT")) || k.startsWith("cpr:ink:drill:")).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
  if (isIct()) DSET.forEach((q) => { delete mcqState[qkey(q)]; }); else { const keep = {}; if (typeof ICT !== "undefined") ICT.forEach((q) => { const k = qkey(q); if (mcqState[k]) keep[k] = mcqState[k]; }); mcqState = keep; } saveMcq(true); if (!isIct()) store.del("marks"); dFilter = "all"; dTopic = ""; dBadge = ""; dIdx = 0; paintTopicFilter(); renderDrill();
};
$("f-all").onclick = () => { dFilter = "all"; dIdx = 0; renderDrill(); };
$("f-again").onclick = () => { dFilter = "again"; dIdx = 0; renderDrill(); };
$("f-topic").onchange = (e) => { dTopic = e.target.value; dIdx = 0; renderDrill(); };
$("f-badge").onchange = (e) => { dBadge = e.target.value; dIdx = 0; renderDrill(); };

/* ── Code walkthroughs ── */
let cIdx = Math.min(store.get("code", 0), CODE.length - 1);
function renderCode() {
  $("c-list").innerHTML = CODE.map((m, i) => `<button class="btn" aria-pressed="${i === cIdx}" data-i="${i}"><span class="wkt">${m.wk}</span> ${esc(m.name)}</button>`).join("");
  $("c-list").querySelectorAll("button").forEach((b) => b.onclick = () => { cIdx = +b.dataset.i; store.set("code", cIdx); renderCode(); });
  const m = CODE[cIdx];
  $("c-body").innerHTML = `<div class="mhead"><div><div class="eyebrow">${esc(m.file)}</div><h1 style="margin:2px 0">${esc(m.name)}</h1><p data-say>${md(m.intro)} ${ttsBtn()}</p><div class="srcrow">${srcBtns(m.src)}</div></div></div>
  ${m.img ? `<div class="cfig">${picSlot(m.img, m.name, md(m.cap), tr("AI illustration (analogy only, not from the slides)"), m.prompt)}</div>` : ""}
  <div class="chunks">${m.chunks.map((c) => `<div class="chunk${c.bug ? " bug" : ""}${c.own ? " fix" : ""}"><pre>${esc(c.c)}</pre><div class="cn" data-say>${ttsBtn("Read this explanation aloud")}${c.bug ? `<span class="bugtag">${tr("Bug in the week code")}</span>` : ""}${c.own ? `<span class="extra" style="align-self:flex-start">${tr("suggested fix, not in the file")}</span>` : ""}<div>${mdl(c.n)}</div><div class="srcrow">${srcBtns(c.src)}</div></div></div>`).join("")}</div>`;
}

/* ── Long questions tab (id "exam"): long questions, your own answer, then tick the marking points you covered ── */
let xIdx = Math.min(store.get("exam", 0), EXAM.length - 1);
const xState = store.get("examState", {});
function renderExam() {
  const scoreOf = (x) => { const s = xState[x.id]; if (!s || !s.ticks) return null; const n = s.ticks.filter(Boolean).length; return Math.round(n * x.marks / x.pts.length * 2) / 2; };
  $("x-list").innerHTML = EXAM.map((x, i) => { const sc = scoreOf(x); return `<button class="btn" aria-pressed="${i === xIdx}" data-i="${i}"><span class="wkt">${x.marks}</span> ${esc(LESSONS.find((L) => L.id === x.topic)?.title || x.id)}${sc != null ? ` <span class="sc">${sc}/${x.marks}</span>` : ""}</button>`; }).join("");
  $("x-list").querySelectorAll("button").forEach((b) => b.onclick = () => { xIdx = +b.dataset.i; store.set("exam", xIdx); renderExam(); });
  const x = EXAM[xIdx], s = xState[x.id] || { t: "", open: false, ticks: [] };
  const per = Math.round(x.marks / x.pts.length * 100) / 100, sc = scoreOf(x);
  $("x-body").innerHTML = `<article class="card exam">
    <div class="from"><span class="chip">${tr("{0} marks", x.marks)}</span><span>${tr("about {0} minutes", Math.round(x.marks * 1.5))}</span>${srcBtn(x.src, tr("From: ") + refLabel(x.src))}<button class="btn sm" data-lesson="${x.topic}">${tr("Open the lesson")}</button></div>
    <h2 data-say>${md(x.q)} ${ttsBtn()}</h2>
    <label class="eyebrow" for="x-ans">${tr("Your answer (saved on this device)")}</label>
    <textarea id="x-ans" rows="9" spellcheck="true" placeholder="${tr("Write your answer as you would in the exam, then check it against the marking points")}">${esc(s.t || "")}</textarea>
    <div class="row"><button class="btn primary" id="x-open">${tr(s.open ? "Hide the marking points" : "Show the marking points")}</button>${s.open ? `<span class="budget" id="x-score">${tr("{0} of {1} points · about {2} / {3} marks", (s.ticks || []).filter(Boolean).length, x.pts.length, sc ?? 0, x.marks)}</span>` : ""}<button class="btn push" id="x-clear">${tr("Clear")}</button></div>
    ${s.open ? `<p class="note">${tr("Tick each point your answer clearly makes. Each is worth {0} marks.", per)}</p><ol class="xpts">${x.pts.map((p, i) => `<li><label><input type="checkbox" data-xp="${i}" ${(s.ticks || [])[i] ? "checked" : ""}><span>${md(p)}</span></label></li>`).join("")}</ol>` : ""}
  </article>`;
  const save = () => { xState[x.id] = s; store.set("examState", xState); };
  $("x-ans").addEventListener("input", (e) => { s.t = e.target.value; save(); });
  $("x-open").onclick = () => { s.open = !s.open; save(); renderExam(); };
  $("x-clear").onclick = () => { delete xState[x.id]; store.set("examState", xState); renderExam(); };
  $("x-body").querySelectorAll("[data-xp]").forEach((c) => c.onchange = () => { s.ticks = s.ticks || []; s.ticks[+c.dataset.xp] = c.checked; save(); renderExam(); });
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lesson]"); if (!b) return;
  openLesson(b.dataset.lesson);
});

/* ── Playground (play.js builds the simulators) ── */
const PLAY = window.CP_PLAY({ $, esc, md, mdl, tr, srcBtn, store, statesSvg });
const PLAY_FOR = { race: 0, life: 1, sem: 2, pc: 3, dead: 4, pool: 5 };
let pgTab = store.get("pgTab", 0), pgStop = null;
function stopPlay() { if (pgStop) { pgStop(); pgStop = null; } }
function renderPlay() {
  stopPlay();
  $("p-tabs").innerHTML = PLAY.map((p, i) => `<button class="btn" aria-pressed="${i === pgTab}" data-i="${i}">${tr(p.name)}</button>`).join("");
  $("p-tabs").querySelectorAll("button").forEach((b) => b.onclick = () => { pgTab = +b.dataset.i; store.set("pgTab", pgTab); renderPlay(); });
  $("p-body").innerHTML = ""; pgStop = PLAY[pgTab].fn($("p-body")) || null;
}

/* ── Game ── game.css, data-game.js and game.js load only the first time Game opens, so the other modes download
   nothing extra. game.js builds the levels; the race, life-cycle, semaphore and pool rules come from play.js's CP_MODELS. */
let GAMEUI = null;
const gameOnce = {};
const loadOnce = (url, make) => gameOnce[url] || (gameOnce[url] = new Promise((ok, no) => {
  const el = make(); el.onload = ok; el.onerror = () => { el.remove(); delete gameOnce[url]; no(new Error(url)); };
}));
const loadJs = (src) => loadOnce(src, () => { const s = document.createElement("script"); s.src = src; document.head.appendChild(s); return s; });
const loadCss = (href) => loadOnce(href, () => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.insertBefore(l, document.querySelector('link[href="mobile.css"]')); return l; });
function openGame() {
  const el = $("v-game");
  if (GAMEUI) { GAMEUI.render(el); return; }
  el.innerHTML = `<p class="note" role="status">${tr("Loading the game…")}</p>`;
  Promise.all([loadCss("game.css"), loadJs("data-game.js"), loadJs("game.js")]).then(() => {
    if (!GAMEUI) GAMEUI = window.CP_GAME({ esc, md, mdl, tr, srcBtn, ttsBtn, bmBtn, statesSvg, STATE_POS, explainHtml, store, autolink, openPoint: (id, j) => window.REHEARSAL_SEARCH.open(id, j) });
    if (mode === "game") GAMEUI.render(el);
  }, () => {
    if (mode !== "game") return;
    el.innerHTML = `<div class="card" role="alert"><p>${tr("Couldn't load the game. Check your connection and try again.")}</p><button type="button" class="btn primary" id="g-retry">${tr("Retry")}</button></div>`;
    $("g-retry").onclick = openGame;
  });
}

/* ── Words ── */
function renderWords() {
  const q = $("w-search").value.trim().toLowerCase();
  const keys = Object.keys(WORDS).filter((k) => { const w = WORDS[k]; return !q || k.includes(q) || (w.sym || "").toLowerCase().includes(q) || w.d.toLowerCase().includes(q); }).sort();
  $("w-list").innerHTML = keys.length ? keys.map((k) => { const w = WORDS[k]; return `<div class="w" data-say><dt>${esc(k)}${w.sym ? `<span class="sy">${esc(w.sym)}</span>` : ""}</dt><dd>${md(w.d)}</dd><div class="ws">${srcBtn(w.src)} ${ttsBtn()}</div></div>`; }).join("") : `<p class="note">${tr("No word matches “{0}”.", esc(q))}</p>`;
}
$("w-search").oninput = renderWords;

/* ── Keys ── */
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, select, textarea")) return;
  if (!$("lb").hidden) {
    if (e.key === "Escape") closeSlide(); else if (e.key === "ArrowLeft") $("lb-prev").click(); else if (e.key === "ArrowRight") $("lb-next").click();
    else return; e.preventDefault(); return;
  }
  if (e.key === "Escape") { hideTip(); return; }
  if (e.key === "t" || e.key === "T") { toggleTimer(); e.preventDefault(); return; }
  if (mode === "learn" || mode === "recall" || mode === "basics") {
    if (e.key === " " || e.key === "PageDown") { if (e.target.closest("button") && e.key === " ") return; nextPoint(); e.preventDefault(); }
    else if (e.key === "PageUp") { prevPoint(); e.preventDefault(); }
    else if ((e.key === "b" || e.key === "B") && !e.ctrlKey && !e.metaKey && !e.altKey) { { const L = TL[ti]; toggleMark(markKey(L, L.pts.indexOf(points(L)[pi]))); } e.preventDefault(); }
    else if (e.key === "ArrowRight") { go(ti + 1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { go(ti - 1); e.preventDefault(); }
  } else if (mode === "drill" || mode === "ict") {
    if ((e.key === " " || e.key === "Enter") && !$("qa-reveal").hidden) { if (e.target.closest("button")) return; reveal(); e.preventDefault(); }
    else if (/^[1-4a-dA-D]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const n = /\d/.test(e.key) ? +e.key - 1 : "abcd".indexOf(e.key.toLowerCase());
      const o = $("qa-opts").querySelectorAll(".opt")[n]; if (o) { pickOpt(o); e.preventDefault(); }
    }
    else if (e.key === "ArrowRight" && !$("qa-next").hidden) { $("qa-next").click(); e.preventDefault(); }
    else if (e.key === "ArrowLeft" && !$("qa-prev").hidden) { $("qa-prev").click(); e.preventDefault(); }
  } else if (mode === "cheat") {
    const b = e.key === "ArrowRight" ? $("ch-snext") : e.key === "ArrowLeft" ? $("ch-sprev") : null;
    if (b && !$("ch-view").hidden) { b.click(); e.preventDefault(); }
  }
});

/* ── Theme picker ── */
function paintTheme() { const t = document.documentElement.getAttribute("data-theme") || "light"; document.querySelectorAll("#theme button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setTheme === t))); }
document.querySelectorAll("#theme button").forEach((b) => b.onclick = () => { document.documentElement.setAttribute("data-theme", b.dataset.setTheme); store.set("theme", b.dataset.setTheme); paintTheme(); padDraw(); });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => padDraw());
paintTheme();

/* ── Language toggle (Eng | Sin) ── */
function paintLang() {
  document.querySelectorAll("#lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I18N.lang)));
  $("recall-note").innerHTML = tr("Recall: say each point out loud first, then press <kbd>Space</kbd> to check it.");
  $("key-hint").innerHTML = tr("<kbd>Space</kbd> next point · <kbd>←</kbd><kbd>→</kbd> topics · <kbd>T</kbd> timer");
  $("lang").hidden = typeof SI === "undefined" || !Object.keys(SI).length;
}
document.querySelectorAll("#lang button").forEach((b) => b.onclick = () => {
  if (b.dataset.lang === I18N.lang) return;
  stopSpeaking(); hideTip();
  I18N.set(b.dataset.lang);
  const keepPi = pi, y = scrollY;
  paintLang(); buildStrip(); paintTopicFilter(); paintDock(); paintGo(); loadVoices();
  renderTopic(); setMode(mode);
  if (mode === "learn" || mode === "recall" || mode === "basics") { pi = keepPi; renderSteps(); }
  if (!$("lb").hidden && lb.deck) showSlide();
  scrollTo({ top: y });
});

setTrack(mode === "basics" ? "basics" : mode === "learn" ? "core" : track); paintLevel(); paintDock(); paintGo(); paintClock(); paintLang(); renderTopic(); setMode(mode); paintMarks();

/* ── One-time popup: tells people about the Game tab. Shown until the visitor closes it once, then never again (cpr:seen:game-intro).
   Skipped for anyone already in Game mode or who has game progress. ── */
(function gameIntro() {
  if (store.get("seen:game-intro", false)) return;
  if (mode === "game" || Object.keys(store.get("game:prog", {}) || {}).length || typeof HTMLDialogElement !== "function") { store.set("seen:game-intro", true); return; }
  setTimeout(() => {
    if (mode === "game") { store.set("seen:game-intro", true); return; }
    if (document.querySelector("dialog[open]")) return;   // another dialog is up: try again on the next visit
    const dg = document.createElement("dialog"); dg.className = "gi"; dg.tabIndex = -1; dg.setAttribute("aria-labelledby", "gi-h");
    const row = (ic, h, sub) => `<li><img src="img/game/${ic}.webp" alt="" width="44" height="44"><span><b>${h}</b>${sub}</span></li>`;
    dg.innerHTML = `<button type="button" class="gi-x" aria-label="${tr("Close")}">×</button>
      <div class="gi-hd"><img src="img/game/mascot.webp" alt="" width="96" height="96"><span class="gi-new">${tr("New")}</span></div>
      <div class="gi-bd"><h2 id="gi-h">${tr("Meet the Game tab")}</h2>
      <p>${tr("Every week's ideas as short games. A few minutes a day makes them stick.")}</p>
      <ul>${row("parsons", tr("Quick games for every week"), tr("Put code in order, fill the gaps, spot the bug."))}
        ${row("interleave", tr("Walk it in 3D"), tr("Act out each week's idea on foot, thread by thread."))}
        ${row("boss", tr("Stars, XP and a boss level"), tr("Your progress is saved on this device."))}</ul>
      <div class="gi-b"><button type="button" class="gi-go">${tr("Try the Game tab")} →</button><button type="button" class="gi-no">${tr("Maybe later")}</button></div></div>`;
    document.body.appendChild(dg);
    const close = () => { store.set("seen:game-intro", true); dg.close(); dg.remove(); };   // seen only once they close it, so a reload can't lose it
    dg.querySelector(".gi-go").onclick = () => { close(); setMode("game"); scrollTo({ top: 0 }); };
    dg.querySelector(".gi-no").onclick = dg.querySelector(".gi-x").onclick = close;
    dg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    dg.addEventListener("click", (e) => { if (e.target === dg) close(); });
    dg.showModal(); dg.focus();
  }, 1500);
})();
})();
