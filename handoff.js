/* Continue on another device. Settings → "Continue on another device".
   Send: packs this device's progress (lesson place, drill answers, bookmarks, visited topics, exam work, settings,
   game progress, and pen drawings if ticked), gzips it and stores it on the server for 10 minutes under a 3-character code
   (api/handoff.js). Shows the code, a QR code of the link and the link itself.
   Receive: type the code, scan the QR with the camera (inside the installed app too), or open the link (?go=CODE).
   A summary shows first; "Merge" then adds the progress to this device. Nothing here is ever removed:
     drill answers: tried / answered on either device stays so      bookmarks: newest change wins
     visited topics: both                                           exam answers: added where missing here
     time studied: the larger                                       where you are (topic, page): the sender's
     game: best stars per level, the higher XP, the newer streak, Got wrong from both
     settings and drawings already on this device stay; missing ones are added.
   Then the page reloads at the sender's lesson point. The QR code is drawn here (no outside service). */
(() => {
const d = document, APP = "cp", PFX = "cpr:";
const tr = (s) => (window.I18N && I18N.tr ? I18N.tr(s) : s);
if (typeof SI_UI !== "undefined") Object.assign(SI_UI, {
  "Continue on another device": "වෙනත් device එකක දිගටම කරන්න",
  "Send from this device": "මෙම device එකෙන් යවන්න",
  "Receive on this device": "මෙම device එකට ගන්න",
  "Include pen drawings": "පෑනෙන් ඇඳපු ඒවාත් එක්ක",
  "Make code": "Code එක හදන්න",
  "On the other device: Settings → Continue on another device → type this code or scan the QR. Or open the link.": "අනිත් device එකේ: Settings → වෙනත් device එකක දිගටම කරන්න → මෙම code එක type කරන්න, නැත්නම් QR එක scan කරන්න. නැත්නම් link එක open කරන්න.",
  "Copy link": "Link එක copy කරන්න",
  "Copied": "Copy කළා",
  "Expires in": "කල් ඉකුත් වෙන්නේ",
  "Expired. Make a new code.": "කල් ඉකුත් වුණා. අලුත් code එකක් හදන්න.",
  "Code": "Code",
  "Type the 3-character code": "අකුරු 3 code එක type කරන්න",
  "Get": "ගන්න",
  "Scan QR": "QR scan කරන්න",
  "Stop camera": "Camera නවත්වන්න",
  "Merge into this device": "මෙම device එකට එකතු කරන්න",
  "Cancel": "අවලංගු කරන්න",
  "Close": "වහන්න",
  "Nothing on this device is removed. Each code works once.": "මෙම device එකේ කිසිම දෙයක් මැකෙන්නේ නෑ. එක code එකක් එක පාරයි වැඩ.",
  "Code not found or expired": "Code එක හම්බුණේ නෑ, නැත්නම් කල් ඉකුත් වෙලා",
  "No connection. Try again when online.": "Connection එකක් නෑ. Online වුණාම ආයෙ try කරන්න.",
  "That code didn't work. Make a new code on the other device.": "ඒ code එක වැඩ කළේ නෑ. අනිත් device එකේ අලුත් code එකක් හදන්න.",
  "That code is for another site.": "ඒ code එක වෙන site එකකට.",
  "Send": "යවන්න",
  "Receive": "ගන්න",
  "New code": "අලුත් code එකක්",
  "Expired": "කල් ඉකුත් වුණා",
  "On the other device, open Settings → Continue on another device → Receive, then type the code or scan it.": "අනිත් device එකේ Settings → වෙනත් device එකක දිගටම කරන්න → ගන්න open කරලා, code එක type කරන්න නැත්නම් scan කරන්න.",
  "Drill answers": "Drill උත්තර",
  "Bookmarks": "Bookmarks",
  "Topics visited": "බලපු මාතෘකා",
  "Drawings": "ඇඳීම්",
  "Sent": "යැව්වේ",
  "point": "කරුණ",
  "Merged. Opening where you left off…":"එකතු කළා. ඔයා නතර කරපු තැන open කරනවා…"
});

/* ── Which saved keys travel, and how each one merges ── */
const SKIP = new Set(["mcqEpoch", "marks", "focus"]);               /* sync epoch, legacy, a live focus session */
const PLACE = /^(track|topic|topic-.*|mode|code|exam|pgTab|cheatAt)$/; /* where you are: the sender's wins */
const DRAW = /^(pad:|ink:)/;
const OTHER = ["zcScale", "zcPill", "zcLayout", "zcGlass", "rehearsal:nav-off", "rehearsal:one-pane"];   /* shared prefs outside cpr: */
const J = (s, def) => { try { return s == null ? def : JSON.parse(s); } catch (e) { return def; } };

function collect(draw) {
  const keys = {}, other = {};
  for (let i = 0; i < localStorage.length; i++) {
    const full = localStorage.key(i);
    if (!full || !full.startsWith(PFX)) continue;
    const k = full.slice(PFX.length);
    if (SKIP.has(k) || (!draw && DRAW.test(k))) continue;
    keys[k] = localStorage.getItem(full);
  }
  OTHER.forEach((k) => { const v = localStorage.getItem(k); if (v != null) other[k] = v; });
  const here = window.REHEARSAL_SEARCH && REHEARSAL_SEARCH.here ? REHEARSAL_SEARCH.here() : null;
  return { v: 1, app: APP, at: Date.now(), here, keys, other };
}
const ICO = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/>',
  mark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  redo: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};
const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
function summary(p) {
  const k = p.keys || {}, mcq = J(k.mcq, {}), marks = J(k.bookmarks, {}), vis = J(k.visited, []);
  const answered = Object.values(mcq).filter((q) => q && (q.ok || q.done)).length;
  const bm = Object.values(marks).filter((m) => m && !m.x).length;
  const draws = Object.keys(k).filter((x) => DRAW.test(x)).length;
  const L = p.here && typeof LESSONS !== "undefined" ? LESSONS.find((x) => x.id === p.here.id) : null;
  const row = (i, t, n) => `<div class="ho-row">${ico(i)}<span>${t}</span><b>${n}</b></div>`;
  let h = "";
  if (L) h += `<div class="ho-row ho-here">${ico("book")}<span><b>${esc(lessonName(L))}</b>${p.here.pt >= 0 ? `<small>${tr("point")} ${p.here.pt + 1}</small>` : ""}</span></div>`;
  h += row("check", tr("Drill answers"), answered) + row("mark", tr("Bookmarks"), bm) + row("map", tr("Topics visited"), Array.isArray(vis) ? vis.length : 0);
  const game = J(k["game:prog"], null), gdone = game && game.lv ? Object.values(game.lv).filter((x) => x && x.stars > 0).length : 0;
  if (gdone || (game && game.xp)) h += row("star", tr("Game levels done"), gdone + (game.xp ? ` · ${game.xp} XP` : ""));
  if (draws) h += row("pen", tr("Drawings"), draws);
  return h + `<div class="ho-when">${tr("Sent")} ${new Date(p.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>`;
}
const lessonName = (L) => { const i = typeof LESSONS !== "undefined" ? LESSONS.indexOf(L) : -1; return (window.I18N && I18N.lang === "si" && typeof SI !== "undefined" && SI["LESSONS." + i + ".title"]) || L.title; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function mergeOne(k, inc, mine) {
  if (mine == null) return inc;
  if (PLACE.test(k)) return inc;
  if (k === "mcq") {
    const a = J(mine, {}), b = J(inc, {}), out = { ...a };
    for (const [q, v] of Object.entries(b)) {
      if (!v || typeof v !== "object") continue;
      const o = out[q];
      out[q] = !o ? v : { ...o, w: [...new Set([...(o.w || []), ...(v.w || [])])], ...(o.ok || v.ok ? { ok: true } : {}), ...(o.done || v.done ? { done: true } : {}) };
    }
    return JSON.stringify(out);
  }
  if (k === "bookmarks") {
    const a = J(mine, {}), b = J(inc, {}), out = { ...a };
    for (const [m, v] of Object.entries(b)) if (v && (!out[m] || +v.at > +out[m].at)) out[m] = v;
    return JSON.stringify(out);
  }
  if (k === "visited") { const a = J(mine, []), b = J(inc, []); return JSON.stringify([...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])]); }
  if (k === "examState") { const a = J(mine, {}), b = J(inc, {}); return JSON.stringify({ ...b, ...a }); }
  if (k === "elapsed") return JSON.stringify(Math.max(+J(mine, 0) || 0, +J(inc, 0) || 0));
  if (k === "game:prog") {   /* Game: best stars per level, the higher XP, the newer streak */
    const a = J(mine, {}), b = J(inc, {}), lv = { ...(a.lv || {}) };
    for (const [id, v] of Object.entries(b.lv || {})) { const o = lv[id]; if (v && (!o || (+v.stars || 0) > (+o.stars || 0) || ((+v.stars || 0) === (+o.stars || 0) && +v.at > +o.at))) lv[id] = v; }
    const sa = a.streak || {}, sb = b.streak || {}, streak = String(sb.last || "") > String(sa.last || "") ? sb : sa;
    return JSON.stringify({ ...a, lv, xp: Math.max(+a.xp || 0, +b.xp || 0), streak });
  }
  if (k === "game:wrong") {   /* Got wrong: puzzles missed on either device */
    const a = J(mine, []), b = J(inc, []), key = (w) => w && w.lv + "|" + w.gi + "|" + w.r, out = Array.isArray(a) ? a.slice() : [];
    (Array.isArray(b) ? b : []).forEach((w) => { if (w && !out.some((x) => key(x) === key(w))) out.push(w); });
    return JSON.stringify(out);
  }
  return mine;   /* settings and drawings already here stay */
}
function merge(p) {
  for (const [k, v] of Object.entries(p.keys || {})) {
    if (typeof v !== "string" || SKIP.has(k)) continue;
    const out = mergeOne(k, v, localStorage.getItem(PFX + k));
    if (out != null) try { localStorage.setItem(PFX + k, out); } catch (e) {}
  }
  for (const [k, v] of Object.entries(p.other || {})) if (OTHER.includes(k) && localStorage.getItem(k) == null) try { localStorage.setItem(k, v); } catch (e) {}
  if (p.here && p.here.id) try { sessionStorage.setItem(PFX + "ho-go", JSON.stringify(p.here)); } catch (e) {}
}

/* ── gzip + base64 ── */
async function pack(obj) {
  const s = new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream("gzip"));
  const u = new Uint8Array(await new Response(s).arrayBuffer());
  let b = ""; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(b);
}
async function unpack(b64) {
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const s = new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(s).text());
}

/* ── QR code (byte mode, error correction M, versions 1–10), drawn as SVG ── */
const QR = (() => {
  /* per version: [ec codewords per block, [blocks, data codewords], [blocks, data codewords]?] */
  const T = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]],
    [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
  const AL = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  function rs(data, n) {
    let g = [1];
    for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); g.forEach((c, j) => { ng[j] ^= c; ng[j + 1] ^= mul(c, EXP[i]); }); g = ng; }
    const r = new Array(n).fill(0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f); }
    return r;
  }
  return function make(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1, cap;
    for (; v <= 10; v++) { const t = T[v]; cap = t.slice(1).reduce((s, [n, k]) => s + n * k, 0); if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break; }
    if (v > 10) throw new Error("too long for QR");
    const bits = [], put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let p = 0; data.length < cap; p ^= 1) data.push(p ? 0x11 : 0xec);
    const t = T[v], ecn = t[0], blocks = [];
    let off = 0; t.slice(1).forEach(([n, k]) => { for (let i = 0; i < n; i++) { const b = data.slice(off, off + k); off += k; blocks.push([b, rs(b, ecn)]); } });
    const code = [], maxK = Math.max(...blocks.map((b) => b[0].length));
    for (let i = 0; i < maxK; i++) blocks.forEach(([b]) => { if (i < b.length) code.push(b[i]); });
    for (let i = 0; i < ecn; i++) blocks.forEach(([, e]) => code.push(e[i]));

    const N = v * 4 + 17, M = [...Array(N)].map(() => new Array(N).fill(false)), F = [...Array(N)].map(() => new Array(N).fill(false));
    const set = (x, y, on) => { M[y][x] = !!on; F[y][x] = true; };
    for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, dd = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < N && y >= 0 && y < N) set(x, y, dd !== 2 && dd !== 4); } };
    finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
    const al = AL[v];
    al.forEach((ay, i) => al.forEach((ax, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const format = (mask) => {
      const b0 = (0 << 3) | mask; let r = b0; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((b0 << 10) | r) ^ 0x5412, bit = (i) => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(N - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, N - 15 + i, bit(i));
      set(8, N - 8, true);
    };
    format(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const on = (b >>> i) & 1, a = N - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, on); set(c, a, on); }
    }
    let k = 0;
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert;
        if (!F[y][x] && k < code.length * 8) { M[y][x] = ((code[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
      }
    }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
    const apply = (m) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; };
    const penalty = () => {
      let p = 0, dark = 0;
      const line = (get) => {
        for (let a = 0; a < N; a++) {
          let run = 1;
          for (let b = 1; b <= N; b++) {
            if (b < N && get(a, b) === get(a, b - 1)) run++;
            else { if (run >= 5) p += run - 2; run = 1; }
          }
          for (let b = 0; b + 7 <= N; b++) {
            const s = [0, 1, 2, 3, 4, 5, 6].map((i) => get(a, b + i));
            if (s.join() === "true,false,true,true,true,false,true") {
              const before = b >= 4 && [1, 2, 3, 4].every((i) => !get(a, b - i)), after = b + 11 <= N && [7, 8, 9, 10].every((i) => !get(a, b + i));
              if (before || after) p += 40;
            }
          }
        }
      };
      line((a, b) => M[a][b]); line((a, b) => M[b][a]);
      for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
      M.forEach((r) => r.forEach((c) => { if (c) dark++; }));
      return p + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    };
    let best = 0, bestP = Infinity;
    for (let m = 0; m < 8; m++) { apply(m); format(m); const p = penalty(); if (p < bestP) { bestP = p; best = m; } apply(m); }
    apply(best); format(best);
    return M;
  };
})();
function qrSVG(text) {
  const M = QR(text), N = M.length, Q = 4;
  let path = "";
  M.forEach((r, y) => r.forEach((c, x) => { if (c) path += `M${x + Q} ${y + Q}h1v1h-1z`; }));
  return `<svg viewBox="0 0 ${N + Q * 2} ${N + Q * 2}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
window.REHEARSAL_QR = qrSVG;   /* for checking */

/* ── The panel: an iOS-style sheet. Centred card on tablets and computers, bottom sheet on phones (drag down to close).
   Spring motion throughout; prefers-reduced-motion turns it into plain fades. ── */
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const IOS = "cubic-bezier(.32,.72,0,1)";
const SPRING = (() => {
  if (!CSS.supports("animation-timing-function", "linear(0, 1)")) return IOS;
  const pts = []; let x = 0, v = 0; const dt = 1 / 60;
  for (let i = 0; i < 60; i++) { v += (170 * (1 - x) - 22 * v) * dt; x += v * dt; pts.push(+x.toFixed(4)); }
  pts[pts.length - 1] = 1;
  return "linear(0, " + pts.join(", ") + ")";
})();
const phone = () => matchMedia("(max-width: 640px)").matches;
const anim = (el, kf, o) => (reduce() || !el.animate ? null : el.animate(kf, { easing: SPRING, duration: 520, fill: "none", ...o }));

const css = d.createElement("style");
css.textContent = `
.ho-scrim { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 20px; background: rgba(8,10,14,.34);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px) }
.ho-scrim[hidden] { display: none }
.ho { position: relative; width: min(420px, 100%); max-height: calc(100dvh - 40px); overflow: hidden auto; overscroll-behavior: contain; box-sizing: border-box;
  background: var(--surface); color: var(--fg); border-radius: 26px; padding: 14px 18px 20px;
  box-shadow: 0 0 0 .5px rgba(0,0,0,.12), 0 30px 80px rgba(0,0,0,.32), 0 4px 14px rgba(0,0,0,.10);
  font: 400 15px/1.4 var(--f-display, -apple-system, system-ui, sans-serif); scrollbar-width: none }
.ho::-webkit-scrollbar { display: none }
@supports ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
  html:not(.zc-noglass) .ho { background: color-mix(in srgb, var(--surface) 80%, transparent); -webkit-backdrop-filter: blur(30px) saturate(1.8); backdrop-filter: blur(30px) saturate(1.8);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.35), 0 0 0 .5px rgba(0,0,0,.12), 0 30px 80px rgba(0,0,0,.32) }
}
.ho-grab { display: none; width: 38px; height: 5px; border-radius: 3px; background: color-mix(in srgb, var(--fg) 22%, transparent); margin: -4px auto 10px }
.ho-head { display: grid; grid-template-columns: 32px 1fr 32px; align-items: center; margin-bottom: 14px; touch-action: none }
.ho-head h2 { grid-column: 2; margin: 0; text-align: center; font-size: 17px; font-weight: 650; letter-spacing: -.01em }
.ho-x { grid-column: 3; width: 30px; height: 30px; border-radius: 50%; border: 0; padding: 0; display: grid; place-items: center; cursor: pointer;
  background: color-mix(in srgb, var(--fg) 9%, transparent); color: var(--muted); transition: transform .3s ${IOS}, background .2s }
.ho-x svg { width: 13px; height: 13px; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round }
.ho-x:active { transform: scale(.88) }
/* segmented control with a sliding thumb */
.ho-seg { position: relative; display: grid; grid-template-columns: 1fr 1fr; padding: 2px; border-radius: 10px; background: color-mix(in srgb, var(--fg) 8%, transparent); margin-bottom: 18px }
.ho-seg i { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc(50% - 2px); border-radius: 8px; background: var(--surface);
  box-shadow: 0 3px 8px rgba(0,0,0,.12), 0 0 0 .5px rgba(0,0,0,.04); transition: transform .45s ${SPRING} }
.ho-seg[data-on="get"] i { transform: translateX(100%) }
.ho-seg button { position: relative; z-index: 1; border: 0; background: none; padding: 7px 6px; font: 600 13px var(--f-display, system-ui); color: var(--fg); cursor: pointer; opacity: .62; transition: opacity .25s }
.ho-seg button[aria-pressed="true"] { opacity: 1 }
.ho-pages { position: relative }
.ho-sec[hidden] { display: none }
/* send */
.ho-qrbox { position: relative; width: 212px; height: 212px; margin: 0 auto; padding: 12px; box-sizing: content-box; background: #fff; border-radius: 22px;
  box-shadow: 0 0 0 .5px rgba(0,0,0,.08), 0 10px 30px rgba(0,0,0,.12) }
.ho-qrbox svg { display: block; width: 100%; height: 100%; transition: filter .4s, opacity .4s }
.ho-qrbox.wait::after { content: ""; position: absolute; inset: 12px; border-radius: 10px;
  background: linear-gradient(100deg, #eef0f4 30%, #f8f9fb 50%, #eef0f4 70%); background-size: 300% 100%; animation: ho-shim 1.2s linear infinite }
.ho-qrbox.dead svg { filter: blur(6px); opacity: .35 }
.ho-renew { position: absolute; inset: 0; margin: auto; width: max-content; height: 40px; display: none; align-items: center; gap: 6px; padding: 0 16px; border: 0; border-radius: 999px;
  background: var(--accent); color: #fff; font: 600 14px var(--f-display, system-ui); cursor: pointer; box-shadow: 0 6px 18px color-mix(in srgb, var(--accent) 40%, transparent) }
.ho-renew svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round }
.ho-qrbox.dead .ho-renew { display: inline-flex }
@keyframes ho-shim { to { background-position: -300% 0 } }
.ho-tiles { display: flex; justify-content: center; gap: 10px; margin: 18px 0 8px }
.ho-tile { width: 56px; height: 66px; border-radius: 16px; display: grid; place-items: center; background: color-mix(in srgb, var(--fg) 7%, transparent);
  font: 700 34px/1 var(--f-mono, ui-monospace, monospace); color: var(--fg); position: relative; transition: box-shadow .2s, background .2s }
.ho-bar { height: 3px; width: 120px; margin: 4px auto 6px; border-radius: 2px; background: color-mix(in srgb, var(--fg) 10%, transparent); overflow: hidden }
.ho-bar b { display: block; height: 100%; width: 100%; background: var(--accent); transform-origin: left; border-radius: inherit }
.ho-exp { text-align: center; font: 500 12.5px var(--f-mono, monospace); color: var(--muted); font-variant-numeric: tabular-nums }
.ho-how { text-align: center; color: var(--muted); font-size: 13px; margin: 12px 6px 16px }
/* inset grouped list */
.ho-list { border-radius: 14px; background: color-mix(in srgb, var(--fg) 5%, transparent); overflow: hidden }
.ho-li { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 48px; padding: 0 14px; box-sizing: border-box; border: 0; background: none; color: var(--fg);
  font: 500 15px var(--f-display, system-ui); text-align: left; cursor: pointer; transition: background .15s }
.ho-li + .ho-li { box-shadow: inset 0 .5px 0 color-mix(in srgb, var(--fg) 12%, transparent) }
.ho-li:active { background: color-mix(in srgb, var(--fg) 7%, transparent) }
.ho-li > svg, .ho-row > svg { width: 20px; height: 20px; flex: none; fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round }
.ho-li > span:not(.ho-sw) { flex: 1 }
.ho-li small { color: var(--muted); font-size: 13px; margin-left: 4px }
.ho-li .ho-done { color: #16A34A }
.ho-sw { position: relative; width: 51px; height: 31px; border-radius: 999px; background: color-mix(in srgb, var(--fg) 16%, transparent); flex: none; transition: background .25s }
.ho-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 3px 8px rgba(0,0,0,.18), 0 0 0 .5px rgba(0,0,0,.04); transition: transform .4s ${SPRING} }
.ho-li[aria-checked="true"] .ho-sw { background: #34C759 }
.ho-li[aria-checked="true"] .ho-sw::after { transform: translateX(20px) }
.ho-li:disabled { opacity: .45; cursor: default }
/* receive */
.ho-entry { position: relative; width: max-content; margin: 4px auto 6px }
.ho-entry input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; border: 0; font-size: 16px; text-transform: uppercase; caret-color: transparent; cursor: text }
.ho-entry .ho-tile.cur { box-shadow: 0 0 0 2px var(--accent), 0 0 0 6px color-mix(in srgb, var(--accent) 18%, transparent); background: var(--surface) }
.ho-entry .ho-tile.cur:empty::after { content: ""; width: 2px; height: 30px; border-radius: 1px; background: var(--accent); animation: ho-blink 1s steps(1) infinite }
@keyframes ho-blink { 50% { opacity: 0 } }
.ho-msg { min-height: 20px; text-align: center; font-size: 13px; color: var(--muted); margin: 6px 0 10px }
.ho-msg.bad { color: #FF3B30 }
.ho-cam { display: block; width: 100%; border-radius: 16px; background: #000; aspect-ratio: 4 / 3; object-fit: cover; margin-top: 12px }
.ho-cam[hidden] { display: none }
.ho-sum { border-radius: 16px; background: color-mix(in srgb, var(--fg) 5%, transparent); padding: 4px 14px; margin-top: 4px }
.ho-sum[hidden], .ho-go[hidden] { display: none }
.ho-row { display: flex; align-items: center; gap: 12px; min-height: 44px; font-size: 15px }
.ho-row + .ho-row { box-shadow: inset 0 .5px 0 color-mix(in srgb, var(--fg) 12%, transparent) }
.ho-row > span { flex: 1; display: flex; flex-direction: column; padding: 8px 0 }
.ho-row > b { font-variant-numeric: tabular-nums; font-weight: 650 }
.ho-here small { color: var(--muted); font-size: 13px }
.ho-when { text-align: right; font-size: 12px; color: var(--muted); padding: 2px 0 10px }
.ho-go { display: flex; flex-direction: column; gap: 6px; margin-top: 14px }
.ho-big { position: relative; height: 50px; border: 0; border-radius: 14px; background: var(--accent); color: #fff; font: 600 16px var(--f-display, system-ui); cursor: pointer;
  display: grid; place-items: center; transition: transform .3s ${IOS}, filter .2s, background .3s, width .45s ${SPRING}, border-radius .45s ${SPRING}; margin: 0 auto; width: 100% }
.ho-big:active { transform: scale(.97); filter: brightness(.95) }
.ho-big svg { width: 26px; height: 26px; fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round }
.ho-big svg path { stroke-dasharray: 24; stroke-dashoffset: 24 }
.ho-big.done { width: 50px; border-radius: 25px; background: #34C759 }
.ho-big.done svg path { animation: ho-draw .45s .2s ease-out forwards }
@keyframes ho-draw { to { stroke-dashoffset: 0 } }
.ho-txt { height: 40px; border: 0; background: none; color: var(--accent); font: 500 15px var(--f-display, system-ui); cursor: pointer; border-radius: 10px }
.ho-txt:active { background: color-mix(in srgb, var(--accent) 10%, transparent) }
.ho-foot { text-align: center; color: var(--muted); font-size: 12.5px; margin: 16px 8px 0 }
.ho-btn { display: inline-flex }
@keyframes ho-shake { 0%,100% { transform: none } 15% { transform: translateX(-10px) } 30% { transform: translateX(9px) } 45% { transform: translateX(-7px) } 60% { transform: translateX(5px) } 75% { transform: translateX(-3px) } }
.ho-shake { animation: ho-shake .5s ${IOS} }
/* the merge wave: frosted, tinted layer whose round edge is a soft 220px feather */
.ho-wave { position: fixed; inset: 0; z-index: 90; pointer-events: auto;
  background: radial-gradient(circle at var(--x) var(--y), color-mix(in srgb, var(--accent) 22%, var(--bg)) 0, color-mix(in srgb, var(--bg) 86%, transparent) 60%);
  -webkit-backdrop-filter: blur(22px) saturate(1.6); backdrop-filter: blur(22px) saturate(1.6);
  -webkit-mask-image: radial-gradient(circle at var(--x) var(--y), #000 calc(var(--ho-r) - 220px), transparent var(--ho-r));
  mask-image: radial-gradient(circle at var(--x) var(--y), #000 calc(var(--ho-r) - 220px), transparent var(--ho-r)) }
/* coming in, the hole opens from the middle: clear inside, frost outside */
.ho-wave.in { -webkit-mask-image: radial-gradient(circle at var(--x) var(--y), transparent calc(var(--ho-r) - 220px), #000 var(--ho-r));
  mask-image: radial-gradient(circle at var(--x) var(--y), transparent calc(var(--ho-r) - 220px), #000 var(--ho-r)) }
.ho-ring { position: fixed; z-index: 91; width: 120px; height: 120px; border-radius: 50%; pointer-events: none;
  border: 2px solid color-mix(in srgb, var(--accent) 55%, transparent); box-shadow: 0 0 30px color-mix(in srgb, var(--accent) 35%, transparent) }
@media (max-width: 640px) {
  .ho-scrim { place-items: end center; padding: 0 }
  .ho { width: 100%; max-height: calc(100dvh - 24px); border-radius: 26px 26px 0 0; padding: 10px 18px calc(22px + env(safe-area-inset-bottom, 0px)) }
  .ho-grab { display: block }
}
@media (prefers-reduced-motion: reduce) { .ho-seg i, .ho-sw::after, .ho-big { transition: none } .ho-shake { animation: none } .ho-qrbox.wait::after { animation: none } }
`;
d.head.appendChild(css);

let scrim = null, sheet = null, timer = 0, stream = null, scanT = 0, live = null, closing = false;
const $ = (s) => scrim.querySelector(s);
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function build() {
  scrim = d.createElement("div"); scrim.className = "ho-scrim"; scrim.hidden = true;
  scrim.innerHTML = `<div class="ho" role="dialog" aria-modal="true" aria-labelledby="ho-t">
    <div class="ho-grab" aria-hidden="true"></div>
    <div class="ho-head"><h2 id="ho-t">${tr("Continue on another device")}</h2><button type="button" class="ho-x" aria-label="${tr("Close")}">${X}</button></div>
    <div class="ho-seg" role="group" data-on="send"><i></i><button type="button" data-t="send" aria-pressed="true">${tr("Send")}</button><button type="button" data-t="get" aria-pressed="false">${tr("Receive")}</button></div>
    <div class="ho-pages">
    <div class="ho-sec" data-s="send">
      <div class="ho-qrbox wait" id="ho-qr"><div id="ho-qrsvg"></div><button type="button" class="ho-renew" id="ho-renew">${ico("redo")}${tr("New code")}</button></div>
      <div class="ho-tiles" id="ho-code" aria-live="polite"><span class="ho-tile"></span><span class="ho-tile"></span><span class="ho-tile"></span></div>
      <div class="ho-bar"><b id="ho-bar"></b></div>
      <div class="ho-exp" id="ho-smsg" role="status">&nbsp;</div>
      <p class="ho-how">${tr("On the other device, open Settings → Continue on another device → Receive, then type the code or scan it.")}</p>
      <div class="ho-list">
        <button type="button" class="ho-li" id="ho-copy">${ico("link")}<span>${tr("Copy link")}</span></button>
        <button type="button" class="ho-li" id="ho-draw" role="switch" aria-checked="false">${ico("pen")}<span>${tr("Include pen drawings")}<small id="ho-dn"></small></span><span class="ho-sw"></span></button>
      </div>
    </div>
    <div class="ho-sec" data-s="get" hidden>
      <label class="ho-entry" id="ho-entry"><div class="ho-tiles" style="margin:0"><span class="ho-tile"></span><span class="ho-tile"></span><span class="ho-tile"></span></div>
        <input id="ho-in" maxlength="3" inputmode="text" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" aria-label="${tr("Code")}"></label>
      <div class="ho-msg" id="ho-gmsg" role="status">${tr("Type the 3-character code")}</div>
      <div class="ho-list" id="ho-scanl" hidden><button type="button" class="ho-li" id="ho-scan">${ico("cam")}<span>${tr("Scan QR")}</span></button></div>
      <video class="ho-cam" id="ho-cam" playsinline muted hidden></video>
      <div class="ho-sum" id="ho-sum" hidden></div>
      <div class="ho-go" id="ho-acts" hidden><button type="button" class="ho-big" id="ho-merge"><span>${tr("Merge into this device")}</span></button><button type="button" class="ho-txt" id="ho-cancel">${tr("Cancel")}</button></div>
      <p class="ho-foot">${tr("Nothing on this device is removed. Each code works once.")}</p>
    </div></div></div>`;
  d.body.appendChild(scrim);
  sheet = $(".ho");
  scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });
  $(".ho-x").onclick = close;
  scrim.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  scrim.querySelectorAll(".ho-seg button").forEach((b) => b.onclick = () => tab(b.dataset.t, true));
  $("#ho-renew").onclick = make;
  $("#ho-draw").onclick = () => { const b = $("#ho-draw"), on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(on)); make(); };
  $("#ho-copy").onclick = async () => {
    if (!live) return;
    try { await navigator.clipboard.writeText(live.url); } catch (e) { const t = d.createElement("textarea"); t.value = live.url; d.body.appendChild(t); t.select(); d.execCommand("copy"); t.remove(); }
    const s = $("#ho-copy span"); s.textContent = tr("Copied"); s.classList.add("ho-done"); anim(s, [{ transform: "scale(.9)", opacity: .4 }, { transform: "none", opacity: 1 }], { duration: 400 });
    setTimeout(() => { s.textContent = tr("Copy link"); s.classList.remove("ho-done"); }, 1600);
  };
  const inp = $("#ho-in");
  inp.addEventListener("input", () => { inp.value = clean(inp.value); paintEntry(); if (inp.value.length === LEN) fetchCode(inp.value); else if (!got) msg(tr("Type the 3-character code")); });
  ["focus", "blur", "keyup", "click"].forEach((ev) => inp.addEventListener(ev, paintEntry));
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") fetchCode(clean(inp.value)); });
  $("#ho-cancel").onclick = () => { got = null; inp.value = ""; paintEntry(); reveal(() => { $("#ho-sum").hidden = $("#ho-acts").hidden = true; }); msg(tr("Type the 3-character code")); inp.focus(); };
  $("#ho-merge").onclick = doMerge;
  if ("BarcodeDetector" in window) {
    BarcodeDetector.getSupportedFormats().then((f) => { if (f.includes("qr_code")) $("#ho-scanl").hidden = false; }).catch(() => {});
    $("#ho-scan").onclick = () => (stream ? stopCam() : scan());
  }
  dragToClose();
}
const LEN = 3;
const clean = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LEN);
function msg(t, bad) { const m = $("#ho-gmsg"); m.textContent = t; m.classList.toggle("bad", !!bad); if (bad) shake(); }
function shake() { const e = $("#ho-entry"); e.classList.remove("ho-shake"); void e.offsetWidth; e.classList.add("ho-shake"); }
function paintEntry() {
  const inp = $("#ho-in"), v = inp.value, focus = d.activeElement === inp;
  $("#ho-entry").querySelectorAll(".ho-tile").forEach((t, i) => {
    const ch = v[i] || "";
    if (t.textContent !== ch) { t.textContent = ch; if (ch) anim(t, [{ transform: "scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420 }); }
    t.classList.toggle("cur", focus && i === Math.min(v.length, LEN - 1) && v.length < LEN);
  });
}
/* Animate the sheet's height across a change made by fn (page switch, summary in or out). */
function reveal(fn) {
  const h0 = sheet.offsetHeight; fn(); const h1 = sheet.offsetHeight;
  if (h0 !== h1) anim(sheet, [{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 480 });
}
function tab(t, user) {
  const seg = $(".ho-seg"), from = seg.dataset.on;
  seg.dataset.on = t;
  scrim.querySelectorAll(".ho-seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === t)));
  const next = $(`.ho-sec[data-s="${t}"]`);
  reveal(() => scrim.querySelectorAll(".ho-sec").forEach((s) => s.hidden = s !== next));
  if (user && from !== t) anim(next, [{ transform: `translateX(${t === "get" ? 28 : -28}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460 });
  if (t === "send" && !live) make();
  if (t === "get") { stopCam(); setTimeout(() => { $("#ho-in").focus(); paintEntry(); }, user ? 60 : 380); }
  else stopCam();
}
function open(t, code) {
  if (!scrim) build();
  closing = false;
  scrim.hidden = false;
  const n = Object.keys(localStorage).filter((k) => k.startsWith(PFX) && DRAW.test(k.slice(PFX.length))).length;
  $("#ho-dn").textContent = n ? " " + n : "";
  $("#ho-draw").disabled = !n;
  anim(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
  anim(sheet, phone() ? [{ transform: "translateY(100%)" }, { transform: "none" }] : [{ transform: "translateY(16px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560 });
  tab(t || "send", false);
  if (code) { $("#ho-in").value = code; paintEntry(); fetchCode(code); }
}
function close() {
  if (!scrim || scrim.hidden || closing) return;
  closing = true; stopCam(); clearInterval(timer);
  const done = () => { scrim.hidden = true; closing = false; sheet.style.transform = ""; };
  if (reduce()) return done();
  const cur = getComputedStyle(sheet).transform;
  sheet.animate(phone() ? [{ transform: cur === "none" ? "none" : cur }, { transform: "translateY(100%)" }] : [{ transform: "none", opacity: 1 }, { transform: "scale(.96)", opacity: 0 }], { duration: phone() ? 320 : 200, easing: phone() ? IOS : "ease-in", fill: "forwards" })
    .finished.then(() => { sheet.getAnimations().forEach((a) => a.cancel()); done(); });
  scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" }).finished.then(() => scrim.getAnimations().forEach((a) => a.cancel()));
}
/* Phones: pull the sheet down by its top (grabber and title) to close it, like iOS. */
function dragToClose() {
  const head = [$(".ho-grab"), $(".ho-head")];
  let y0 = 0, t0 = 0, dy = 0, on = false;
  head.forEach((h) => h.addEventListener("pointerdown", (e) => { if (!phone() || e.target.closest("button")) return; on = true; y0 = e.clientY; t0 = e.timeStamp; dy = 0; h.setPointerCapture(e.pointerId); sheet.style.transition = "none"; }));
  head.forEach((h) => h.addEventListener("pointermove", (e) => { if (!on) return; dy = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${dy}px)`; scrim.style.background = `rgba(8,10,14,${.34 * (1 - Math.min(1, dy / 400))})`; }));
  const end = (e) => {
    if (!on) return; on = false; scrim.style.background = "";
    const v = dy / Math.max(1, e.timeStamp - t0);
    if (dy > 120 || v > .6) close();
    else { anim(sheet, [{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 480 }); sheet.style.transform = ""; }
  };
  head.forEach((h) => { h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end); });
}

async function make() {
  const q = $("#ho-qr"); q.classList.add("wait"); q.classList.remove("dead"); $("#ho-qrsvg").innerHTML = ""; live = null;
  $("#ho-code").querySelectorAll(".ho-tile").forEach((t) => t.textContent = "");
  $("#ho-smsg").textContent = " "; $("#ho-bar").getAnimations().forEach((a) => a.cancel()); clearInterval(timer);
  try {
    const data = await pack(collect($("#ho-draw").getAttribute("aria-checked") === "true"));
    const r = await fetch("/api/handoff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: APP, data }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.code) throw new Error(j.error || "HTTP " + r.status);
    live = { code: j.code, url: location.origin + "/?go=" + j.code };
    q.classList.remove("wait");
    $("#ho-qrsvg").innerHTML = qrSVG(live.url);
    anim($("#ho-qrsvg"), [{ transform: "scale(.86)", opacity: 0, filter: "blur(6px)" }, { transform: "none", opacity: 1, filter: "none" }], { duration: 560 });
    $("#ho-code").querySelectorAll(".ho-tile").forEach((t, i) => { t.textContent = j.code[i]; anim(t, [{ transform: "translateY(10px) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 560, delay: 120 + i * 70, fill: "backwards" }); });
    const ms = (j.ttl || 600) * 1000, end = Date.now() + ms;
    const bar = $("#ho-bar");
    if (bar.animate) bar.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: ms, easing: "linear", fill: "forwards" });
    const tick = () => {
      const s = Math.round((end - Date.now()) / 1000);
      if (s <= 0) { clearInterval(timer); live = null; q.classList.add("dead"); $("#ho-smsg").textContent = tr("Expired"); return; }
      $("#ho-smsg").textContent = tr("Expires in") + " " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    };
    tick(); timer = setInterval(tick, 1000);
  } catch (e) {
    q.classList.remove("wait"); q.classList.add("dead");
    $("#ho-smsg").textContent = navigator.onLine ? String(e.message || e) : tr("No connection. Try again when online.");
  }
}

let got = null, busy = "";
async function fetchCode(code) {
  if (busy === code || (got && $("#ho-in").value === code && !$("#ho-sum").hidden)) return;   /* typed + Enter: one lookup only */
  if (code.length !== LEN) { msg(tr("Type the 3-character code"), true); return; }
  stopCam(); msg("…"); got = null; busy = code;
  try {
    const r = await fetch("/api/handoff?code=" + code, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 404 ? tr("Code not found or expired") : j.error || "HTTP " + r.status);
    let p = null;
    try { p = typeof j.data === "string" && j.data ? await unpack(j.data) : null; } catch (e) {}
    if (!p) throw new Error(tr("That code didn't work. Make a new code on the other device."));
    if (p.app !== APP) throw new Error(tr("That code is for another site."));
    got = p; msg("");
    $("#ho-in").blur(); paintEntry();
    reveal(() => { $("#ho-sum").innerHTML = summary(p); $("#ho-sum").hidden = $("#ho-acts").hidden = false; });
    [...$("#ho-sum").children, $("#ho-acts")].forEach((el, i) => anim(el, [{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: i * 45, fill: "backwards" }));
  } catch (e) {
    msg(navigator.onLine ? String(e.message || e) : tr("No connection. Try again when online."), true);
    const inp = $("#ho-in"); inp.value = ""; paintEntry(); inp.focus();
  }
  finally { busy = ""; }
}
/* Merge, iOS style: the button turns into a green tick, then a soft, blurred wave spreads out from it and frosts
   the whole page. The page reloads behind the frost, and on the new page (landing code at the bottom, html.ho-land
   in index.html) the wave pulls back from the middle with a feathered edge while the page comes into focus. */
let waveOK = false;
try { CSS.registerProperty({ name: "--ho-r", syntax: "<length>", inherits: false, initialValue: "0px" }); waveOK = true; } catch (e) { waveOK = CSS.supports("mask-image", "radial-gradient(circle, #000, transparent)"); }
function wave(x, y, out) {
  const w = d.createElement("div"); w.className = "ho-wave";
  w.style.setProperty("--x", x + "px"); w.style.setProperty("--y", y + "px");
  if (!out) w.classList.add("in");
  d.body.appendChild(w);
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 260;
  if (reduce() || !waveOK) { w.style.setProperty("--ho-r", out ? far + "px" : "0px"); return w.animate([{ opacity: out ? 0 : 1 }, { opacity: out ? 1 : 0 }], { duration: 300, fill: "forwards" }); }
  /* rings riding the wave front */
  if (out) [0, 140].forEach((dl) => { const r = d.createElement("div"); r.className = "ho-ring"; r.style.left = x + "px"; r.style.top = y + "px"; d.body.appendChild(r);
    r.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: .7 }, { transform: `translate(-50%,-50%) scale(${far / 60})`, opacity: 0 }], { duration: 1000, delay: dl, easing: IOS, fill: "both" }).finished.then(() => r.remove()); });
  /* out: the frost grows from the button; in: a clear hole grows from the middle (the class flips the mask) */
  return w.animate([{ "--ho-r": "0px" }, { "--ho-r": far + "px" }], { duration: out ? 950 : 1000, easing: IOS, fill: "forwards" });
}
function doMerge() {
  if (!got) return;
  merge(got); got = null;
  const b = $("#ho-merge");
  b.disabled = true; $("#ho-cancel").style.visibility = "hidden";
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>`;
  b.classList.add("done");
  msg(tr("Merged. Opening where you left off…"));
  try { sessionStorage.setItem(PFX + "ho-land", "1"); } catch (e) {}
  setTimeout(() => {
    const r = b.getBoundingClientRect();
    anim(sheet, [{ transform: "none", filter: "none" }, { transform: "scale(.92)", filter: "blur(8px)", opacity: .0 }], { duration: 700, easing: IOS, fill: "forwards" });
    const a = wave(r.left + r.width / 2, r.top + r.height / 2, true);
    (a ? a.finished : Promise.resolve()).then(() => location.reload());
  }, reduce() ? 0 : 750);
}

/* Camera scan, inside the installed app too (Chrome on Android, Safari 17+ have BarcodeDetector). */
async function scan() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = $("#ho-cam"); v.srcObject = stream;
    reveal(() => { v.hidden = false; });
    await v.play();
    $("#ho-scan span").textContent = tr("Stop camera");
    const det = new BarcodeDetector({ formats: ["qr_code"] });
    const loop = async () => {
      if (!stream) return;
      try {
        const [c] = await det.detect(v);
        const raw = c && c.rawValue;
        if (raw) {
          let code = "";
          try { code = new URL(raw).searchParams.get("go") || ""; } catch (e) { code = raw; }
          code = clean(code);
          if (code.length === LEN) { $("#ho-in").value = code; paintEntry(); return fetchCode(code); }
        }
      } catch (e) {}
      scanT = setTimeout(loop, 250);
    };
    loop();
  } catch (e) { stopCam(); msg(String(e.message || e), true); }
}
function stopCam() {
  clearTimeout(scanT);
  const had = !!stream;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  if (scrim) { const v = $("#ho-cam"); v.srcObject = null; if (had) reveal(() => { v.hidden = true; }); else v.hidden = true; $("#ho-scan span").textContent = tr("Scan QR"); }
}

/* Button in the settings menu, next to the other actions. */
const acts = d.querySelector(".tb-acts");
if (acts) {
  const b = d.createElement("button"); b.type = "button"; b.className = "btn ho-open";
  b.textContent = tr("Continue on another device");
  b.onclick = () => { const sp = b.closest(".tb-pop"); if (sp) { sp.hidden = true; const sb = sp.previousElementSibling; if (sb) sb.setAttribute("aria-expanded", "false"); } open("send"); };
  acts.appendChild(b);
}
window.REHEARSAL_HANDOFF = { open };

/* ?go=CODE: opened from the link or a QR scanned with the phone camera. */
const u = new URL(location.href), go = clean(u.searchParams.get("go"));
if (u.searchParams.has("go")) { u.searchParams.delete("go"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
if (go.length === LEN) setTimeout(() => open("get", go), 300);

/* After a merge: back to the sender's lesson point, then fade the page in (index.html hid it with html.ho-land). */
let back = null;
try { back = JSON.parse(sessionStorage.getItem(PFX + "ho-go") || "null"); sessionStorage.removeItem(PFX + "ho-go"); sessionStorage.removeItem(PFX + "ho-land"); } catch (e) {}
if (back && back.id && window.REHEARSAL_SEARCH && /^(learn|recall|basics)$/.test(back.mode || "learn")) try { REHEARSAL_SEARCH.open(back.id, back.pt); scrollTo({ top: 0 }); } catch (e) {}
const html = d.documentElement;
if (html.classList.contains("ho-land")) requestAnimationFrame(() => {
  const w = wave(innerWidth / 2, innerHeight / 2, false);
  html.classList.remove("ho-land");
  anim(d.body, [{ filter: "blur(14px)", transform: "scale(1.03)" }, { filter: "blur(0)", transform: "none" }], { duration: 1000, easing: IOS });
  (w ? w.finished : Promise.resolve()).then(() => { d.querySelectorAll(".ho-wave").forEach((x) => x.remove()); });
});
})();
