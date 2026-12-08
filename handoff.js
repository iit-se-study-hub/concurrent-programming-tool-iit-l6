/* Continue on another device. Settings → "Continue on another device".
   Send: packs this device's progress (lesson place, drill answers, bookmarks, visited topics, exam work, settings,
   and pen drawings if ticked), gzips it and stores it on the server for 10 minutes under a 3-character code
   (api/handoff.js). Shows the code, a QR code of the link and the link itself.
   Receive: type the code, scan the QR with the camera (inside the installed app too), or open the link (?go=CODE).
   A summary shows first; "Merge" then adds the progress to this device. Nothing here is ever removed:
     drill answers: tried / answered on either device stays so      bookmarks: newest change wins
     visited topics: both                                           exam answers: added where missing here
     time studied: the larger                                       where you are (topic, page): the sender's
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
  "Merged. Opening where you left off…": "එකතු කළා. ඔයා නතර කරපු තැන open කරනවා…"
});

/* ── Which saved keys travel, and how each one merges ── */
const SKIP = new Set(["mcqEpoch", "marks", "focus"]);               /* sync epoch, legacy, a live focus session */
const PLACE = /^(track|topic|topic-.*|mode|code|exam|pgTab|cheatAt)$/; /* where you are: the sender's wins */
const DRAW = /^(pad:|ink:)/;
const OTHER = ["zcScale", "zcPill", "zcLayout", "zcGlass", "rehearsal:nav-off"];   /* shared prefs outside cpr: */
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
function summary(p) {
  const k = p.keys || {}, mcq = J(k.mcq, {}), marks = J(k.bookmarks, {}), vis = J(k.visited, []);
  const answered = Object.values(mcq).filter((q) => q && (q.ok || q.done)).length;
  const bm = Object.values(marks).filter((m) => m && !m.x).length;
  const draws = Object.keys(k).filter((x) => DRAW.test(x)).length;
  const L = p.here && typeof LESSONS !== "undefined" ? LESSONS.find((x) => x.id === p.here.id) : null;
  const out = [];
  if (L) out.push(`<b>${esc(lessonName(L))}</b>${p.here.pt >= 0 ? " · " + tr("point") + " " + (p.here.pt + 1) : ""}`);
  out.push(`${answered} ${tr("drill answers")} · ${bm} ${tr("bookmarks")} · ${Array.isArray(vis) ? vis.length : 0} ${tr("topics visited")}` + (draws ? ` · ${draws} ${tr("drawings")}` : ""));
  out.push(`<span class="ho-mut">${tr("Sent")} ${new Date(p.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>`);
  return out.join("<br>");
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

/* ── The panel ── */
const css = d.createElement("style");
css.textContent = `
.ho-scrim { position: fixed; inset: 0; z-index: 60; background: rgba(10,12,16,.45); display: grid; place-items: center; padding: 16px }
.ho-scrim[hidden] { display: none }
.ho { width: min(460px, 100%); max-height: calc(100dvh - 32px); overflow: auto; box-sizing: border-box; background: var(--surface); color: var(--fg); border: 1px solid var(--line);
  border-radius: 18px; box-shadow: 0 24px 60px rgba(0,0,0,.35); padding: 18px 20px 20px; font: 400 14px/1.45 var(--f-display, system-ui, sans-serif) }
.ho h2 { margin: 0 0 12px; font-size: 17px; display: flex; justify-content: space-between; align-items: center; gap: 10px }
.ho-x { width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--sunk); color: var(--muted); font-size: 18px; cursor: pointer }
.ho-tabs { display: flex; background: var(--sunk); border-radius: 999px; padding: 3px; margin-bottom: 14px }
.ho-tabs button { flex: 1; border: 0; background: none; color: var(--muted); border-radius: 999px; padding: 8px 10px; font: 600 13px var(--f-display, system-ui); cursor: pointer }
.ho-tabs button[aria-pressed="true"] { background: var(--accent); color: var(--surface) }
.ho-sec[hidden] { display: none }
.ho-sec > * + * { margin-top: 12px }
.ho .btn { cursor: pointer }
.ho-chk { display: flex; gap: 8px; align-items: center; color: var(--muted); font-weight: 600; font-size: 13px }
.ho-qr { display: grid; place-items: center }
.ho-qr svg { width: min(240px, 70vw); height: auto; border-radius: 10px }
.ho-code { text-align: center; font: 700 44px/1.2 var(--f-mono, monospace); letter-spacing: .08em }
.ho-link { display: flex; gap: 6px }
.ho-link input, .ho-in input { flex: 1; min-width: 0; box-sizing: border-box; border: 1px solid var(--line); background: var(--sunk); color: var(--fg); border-radius: 10px; padding: 8px 10px; font: 500 13px var(--f-mono, monospace) }
.ho-in { display: flex; gap: 6px; flex-wrap: wrap }
.ho-in input { font-size: 24px; letter-spacing: .2em; text-transform: uppercase; flex: 0 1 120px; text-align: center }
.ho-mut { color: var(--muted); font-size: 12.5px }
.ho-msg { min-height: 1em; font-size: 13px; color: var(--muted) }
.ho-msg.bad { color: #DC2626 }
.ho-sum { background: var(--sunk); border-radius: 12px; padding: 12px 14px }
.ho-acts { display: flex; gap: 8px; flex-wrap: wrap }
.ho-cam { width: 100%; border-radius: 12px; background: #000; aspect-ratio: 4 / 3; object-fit: cover }
.ho-cam[hidden] { display: none }
`;
d.head.appendChild(css);

let scrim = null, timer = 0, stream = null, scanT = 0;
const $ = (s) => scrim.querySelector(s);
function build() {
  scrim = d.createElement("div"); scrim.className = "ho-scrim"; scrim.hidden = true;
  scrim.innerHTML = `<div class="ho" role="dialog" aria-modal="true" aria-labelledby="ho-t">
    <h2><span id="ho-t">${tr("Continue on another device")}</span><button type="button" class="ho-x" aria-label="${tr("Close")}">×</button></h2>
    <div class="ho-tabs" role="group"><button type="button" data-t="send" aria-pressed="true">${tr("Send from this device")}</button><button type="button" data-t="get" aria-pressed="false">${tr("Receive on this device")}</button></div>
    <div class="ho-sec" data-s="send">
      <label class="ho-chk"><input type="checkbox" id="ho-draw"> <span>${tr("Include pen drawings")} <span class="ho-mut" id="ho-dn"></span></span></label>
      <div class="ho-acts"><button type="button" class="btn primary" id="ho-make">${tr("Make code")}</button></div>
      <div id="ho-out" hidden>
        <div class="ho-qr" id="ho-qr"></div>
        <div class="ho-code" id="ho-code"></div>
        <p class="ho-mut">${tr("On the other device: Settings → Continue on another device → type this code or scan the QR. Or open the link.")}</p>
        <div class="ho-link"><input id="ho-url" readonly aria-label="Link"><button type="button" class="btn" id="ho-copy">${tr("Copy link")}</button></div>
      </div>
      <div class="ho-msg" id="ho-smsg" role="status"></div>
    </div>
    <div class="ho-sec" data-s="get" hidden>
      <div class="ho-in"><input id="ho-in" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7M" aria-label="${tr("Code")}">
        <button type="button" class="btn primary" id="ho-get">${tr("Get")}</button><button type="button" class="btn" id="ho-scan" hidden>${tr("Scan QR")}</button></div>
      <video class="ho-cam" id="ho-cam" playsinline muted hidden></video>
      <div class="ho-sum" id="ho-sum" hidden></div>
      <div class="ho-acts" id="ho-acts" hidden><button type="button" class="btn primary" id="ho-merge">${tr("Merge into this device")}</button><button type="button" class="btn" id="ho-cancel">${tr("Cancel")}</button></div>
      <p class="ho-mut">${tr("Nothing on this device is removed. Each code works once.")}</p>
      <div class="ho-msg" id="ho-gmsg" role="status"></div>
    </div></div>`;
  d.body.appendChild(scrim);
  scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });
  $(".ho-x").onclick = close;
  scrim.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  scrim.querySelectorAll(".ho-tabs button").forEach((b) => b.onclick = () => tab(b.dataset.t));
  $("#ho-make").onclick = make;
  $("#ho-copy").onclick = async () => { const u = $("#ho-url"); try { await navigator.clipboard.writeText(u.value); } catch (e) { u.select(); d.execCommand("copy"); } $("#ho-copy").textContent = tr("Copied"); setTimeout(() => $("#ho-copy").textContent = tr("Copy link"), 1500); };
  const inp = $("#ho-in");
  inp.addEventListener("input", () => { inp.value = clean(inp.value); if (inp.value.length === LEN) fetchCode(inp.value); });
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") fetchCode(clean(inp.value)); });
  $("#ho-get").onclick = () => fetchCode(clean(inp.value));
  $("#ho-cancel").onclick = () => { got = null; $("#ho-sum").hidden = $("#ho-acts").hidden = true; msg("get", ""); };
  $("#ho-merge").onclick = doMerge;
  if ("BarcodeDetector" in window) {
    BarcodeDetector.getSupportedFormats().then((f) => { if (f.includes("qr_code")) $("#ho-scan").hidden = false; }).catch(() => {});
    $("#ho-scan").onclick = () => (stream ? stopCam() : scan());
  }
}
const LEN = 3;
const clean = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, LEN);
const msg = (which, t, bad) => { const m = $(which === "send" ? "#ho-smsg" : "#ho-gmsg"); m.textContent = t; m.classList.toggle("bad", !!bad); };
function tab(t) {
  scrim.querySelectorAll(".ho-tabs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.t === t)));
  scrim.querySelectorAll(".ho-sec").forEach((s) => s.hidden = s.dataset.s !== t);
  if (t !== "get") stopCam();
}
function open(t, code) {
  if (!scrim) build();
  scrim.hidden = false;
  const n = Object.keys(localStorage).filter((k) => k.startsWith(PFX) && DRAW.test(k.slice(PFX.length))).length;
  $("#ho-dn").textContent = n ? "(" + n + ")" : "";
  $("#ho-draw").disabled = !n;
  tab(t || "send");
  if (code) { $("#ho-in").value = code; fetchCode(code); }
  else setTimeout(() => (t === "get" ? $("#ho-in") : $("#ho-make")).focus(), 30);
}
function close() { if (!scrim) return; scrim.hidden = true; stopCam(); clearInterval(timer); }

async function make() {
  const b = $("#ho-make"); b.disabled = true; msg("send", "…");
  try {
    const data = await pack(collect($("#ho-draw").checked));
    const r = await fetch("/api/handoff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: APP, data }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.code) throw new Error(j.error || "HTTP " + r.status);
    const url = location.origin + "/?go=" + j.code;
    $("#ho-qr").innerHTML = qrSVG(url);
    $("#ho-code").textContent = j.code;
    $("#ho-url").value = url;
    $("#ho-out").hidden = false;
    const end = Date.now() + (j.ttl || 600) * 1000;
    clearInterval(timer);
    const tick = () => {
      const s = Math.round((end - Date.now()) / 1000);
      if (s <= 0) { clearInterval(timer); $("#ho-out").hidden = true; msg("send", tr("Expired. Make a new code."), true); return; }
      msg("send", tr("Expires in") + " " + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"));
    };
    tick(); timer = setInterval(tick, 1000);
  } catch (e) { msg("send", navigator.onLine ? String(e.message || e) : tr("No connection. Try again when online."), true); }
  finally { b.disabled = false; }
}

let got = null, busy = "";
async function fetchCode(code) {
  if (busy === code || (got && $("#ho-in").value === code && !$("#ho-sum").hidden)) return;   /* typed + Enter: one lookup only */
  if (code.length !== LEN) { msg("get", tr("Type the 3-character code"), true); return; }
  stopCam(); msg("get", "…"); got = null; busy = code;
  try {
    const r = await fetch("/api/handoff?code=" + code, { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 404 ? tr("Code not found or expired") : j.error || "HTTP " + r.status);
    const p = await unpack(j.data);
    if (!p || p.app !== APP) throw new Error("This code is for another site");
    got = p;
    $("#ho-sum").innerHTML = summary(p); $("#ho-sum").hidden = $("#ho-acts").hidden = false; msg("get", "");
    $("#ho-merge").focus();
  } catch (e) { msg("get", navigator.onLine ? String(e.message || e) : tr("No connection. Try again when online."), true); }
  finally { busy = ""; }
}
function doMerge() {
  if (!got) return;
  merge(got); got = null;
  msg("get", tr("Merged. Opening where you left off…"));
  setTimeout(() => location.reload(), 500);
}

/* Camera scan, inside the installed app too (Chrome on Android, Safari 17+ have BarcodeDetector). */
async function scan() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = $("#ho-cam"); v.srcObject = stream; v.hidden = false; await v.play();
    $("#ho-scan").textContent = tr("Stop camera");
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
          if (code.length === LEN) { $("#ho-in").value = code; return fetchCode(code); }
        }
      } catch (e) {}
      scanT = setTimeout(loop, 250);
    };
    loop();
  } catch (e) { stopCam(); msg("get", String(e.message || e), true); }
}
function stopCam() {
  clearTimeout(scanT);
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  if (scrim) { const v = $("#ho-cam"); v.srcObject = null; v.hidden = true; $("#ho-scan").textContent = tr("Scan QR"); }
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

/* After a merge: back to the sender's lesson point. */
let back = null;
try { back = JSON.parse(sessionStorage.getItem(PFX + "ho-go") || "null"); sessionStorage.removeItem(PFX + "ho-go"); } catch (e) {}
if (back && back.id && window.REHEARSAL_SEARCH && /^(learn|recall|basics)$/.test(back.mode || "learn")) setTimeout(() => { try { REHEARSAL_SEARCH.open(back.id, back.pt); } catch (e) {} }, 200);
})();
