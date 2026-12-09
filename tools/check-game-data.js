// Checks data-game.js against the lessons:
//  · every ref { lesson, pt } exists, every src is a real deck page (page ≤ the deck's n), learn points exist
//  · state rounds are events CP_MODELS knows, bug listings point at real Code walkthrough chunks and lines,
//    pick answers point at a bin, each week has 3–6 levels
//  · lists which levels have the Sinhala සරලව block (EXPLAIN_SI) for their first learn point, and which fall back to SI
//  · lists every puzzle whose slide page has a FLAGS note, so it can be read against the correction
// Run: node tools/check-game-data.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const dir = path.join(__dirname, "..");
const ctx = { console, window: {} }; vm.createContext(ctx);
let src = "";
for (const f of ["data-lessons.js", "data-lessons-2.js", "data-drill.js", "data-ict.js", "data-words.js", "data-basics.js", "data-mcq.js", "data-code.js", "data-exam.js", "data-w9-10.js", "data-si.js", "data-figs.js", "data-explain.js", "data-game.js"])
  src += fs.readFileSync(path.join(dir, f), "utf8") + "\n";
vm.runInContext(src + ";this.D = { WEEKS, DECKS, FLAGS, LESSONS, CODE, EXPLAIN_SI, SI, GAME };", ctx);
vm.runInContext(fs.readFileSync(path.join(dir, "play.js"), "utf8"), ctx);
const { DECKS, FLAGS, LESSONS, CODE, EXPLAIN_SI, SI, GAME } = ctx.D, M = ctx.window.CP_MODELS;
const errs = [], flagged = [], explain = { yes: [], no: [] };
const L = (id) => LESSONS.find((x) => x.id === id);
function chkSrc(where, s) {
  if (!s) return errs.push(`${where}: no src`);
  const m = String(s).match(/^([A-Z]+\d+)-(\d+)$/);
  if (!m || !DECKS[m[1]]) return errs.push(`${where}: src ${s} is not a known deck`);
  if (+m[2] < 1 || +m[2] > DECKS[m[1]].n) errs.push(`${where}: src ${s} is past the deck's ${DECKS[m[1]].n} pages`);
  if (FLAGS[s]) flagged.push(`${where} uses ${s}. FLAGS: ${FLAGS[s].replace(/\s+/g, " ").slice(0, 160)}…`);
}
function chkRef(where, r) {
  if (!r) return;
  const l = L(r.lesson); if (!l) return errs.push(`${where}: lesson ${r.lesson} doesn't exist`);
  if (!l.pts[r.pt]) errs.push(`${where}: ${r.lesson} has no point ${r.pt}`);
}
const ids = new Set();
for (const lv of GAME.levels) {
  if (ids.has(lv.id)) errs.push(`duplicate level id ${lv.id}`); ids.add(lv.id);
  const les = L(lv.lesson); if (!les) { errs.push(`${lv.id}: lesson ${lv.lesson} doesn't exist`); continue; }
  if (les.wk !== lv.wk) errs.push(`${lv.id}: level week ${lv.wk} but lesson week ${les.wk}`);
  lv.learn.forEach((j) => { if (!les.pts[j]) errs.push(`${lv.id}: learn point ${j} doesn't exist`); });
  const key = lv.lesson + "-" + lv.learn[0];
  (EXPLAIN_SI[key] ? explain.yes : explain.no).push(`${lv.id} (${key})`);
  const li = LESSONS.indexOf(les);
  lv.learn.forEach((j) => { const p = les.pts[j], k = `LESSONS.${li}.pts.${j}.${p.k === "chk" ? "q" : "t"}`; if (!SI[k]) errs.push(`${lv.id}: no SI translation for ${k}`); });
  lv.games.forEach((g, gi) => {
    const w = `${lv.id} #${gi + 1} ${g.type}`;
    chkRef(w, g.ref); chkSrc(w, g.src);
    if (!g.ref) errs.push(`${w}: no ref`);
    (g.dis || []).forEach((d, k) => { chkRef(`${w} dis ${k}`, d.ref); chkSrc(`${w} dis ${k}`, d.src); if (!d.why) errs.push(`${w} dis ${k}: no why`); });
    Object.entries(g.wrong || {}).forEach(([t, d]) => { chkRef(`${w} wrong ${t}`, d.ref); chkSrc(`${w} wrong ${t}`, d.src); if (!d.why) errs.push(`${w} wrong ${t}: no why`); });
    (g.cards || []).forEach((c, k) => { if (c.ref) chkRef(`${w} card ${k}`, c.ref); if (c.src) chkSrc(`${w} card ${k}`, c.src); if (!(c.a >= 0 && c.a < g.bins.length)) errs.push(`${w} card ${k}: answer ${c.a} is not a bin`); });
    (g.rounds || []).forEach((r, k) => {
      if (r.ref) chkRef(`${w} round ${k}`, r.ref); chkSrc(`${w} round ${k}`, r.src);
      if (g.type === "state" && !M.lifeNext(r.from, r.ev)) errs.push(`${w} round ${k}: CP_MODELS.LIFE has no "${r.ev}" from ${r.from}`);
    });
    if (g.type === "fill") { const gaps = (g.code.match(/⟦\d+⟧/g) || []).length; if (gaps !== g.ans.length) errs.push(`${w}: ${gaps} gaps but ${g.ans.length} answers`); }
    if (g.type === "parsons" || g.type === "order") (g.free || []).forEach((grp) => grp.forEach((i) => { if (!g.lines[i]) errs.push(`${w}: free line ${i} doesn't exist`); }));
    if (g.type === "bug") {
      let lines = g.lines;
      if (!lines) {
        const m = CODE[g.code]; if (!m) { errs.push(`${w}: CODE ${g.code} doesn't exist`); return; }
        if (g.chunks.some((j) => !m.chunks[j])) { errs.push(`${w}: a chunk doesn't exist`); return; }
        lines = g.chunks.map((j) => m.chunks[j].c).join("\n").split("\n");
        g.chunks.forEach((j) => chkSrc(`${w} chunk ${j}`, m.chunks[j].src));
      }
      [].concat(g.at).forEach((a) => { if (!lines[a]) errs.push(`${w}: line ${a} doesn't exist`); });
      if (g.note && !(CODE[g.note[0]] && CODE[g.note[0]].chunks[g.note[1]])) errs.push(`${w}: note chunk doesn't exist`);
      if (g.fixes && g.fixes.length !== 3) errs.push(`${w}: needs exactly 3 fixes`);
    }
  });
}
for (const w of GAME.weeks) { const n = GAME.levels.filter((l) => l.wk === w.wk).length; if (n < 3 || n > 6) errs.push(`${w.wk}: ${n} levels (want 3–6)`); }
const games = GAME.levels.reduce((s, l) => s + l.games.length, 0), types = {};
GAME.levels.forEach((l) => l.games.forEach((g) => { types[g.type] = (types[g.type] || 0) + 1; }));
console.log(`${GAME.levels.length} levels, ${games} games: ${Object.entries(types).map(([t, n]) => `${t} ${n}`).join(", ")}`);
GAME.weeks.forEach((w) => console.log(`  ${w.wk}: ${GAME.levels.filter((l) => l.wk === w.wk).map((l) => l.id).join(", ")}`));
console.log(`\nSinhala සරලව block (EXPLAIN_SI) for the first learn point: ${explain.yes.length} levels. Falls back to the SI point text: ${explain.no.length}:\n  ${explain.no.join(", ")}`);
console.log(`\nPuzzles on a page with a FLAGS note (read each against its correction):\n` + (flagged.map((f) => "  · " + f).join("\n") || "  none"));
console.log(errs.length ? `\n${errs.length} problem(s):\n` + errs.map((e) => "  ✗ " + e).join("\n") : "\nNo problems.");
process.exit(errs.length ? 1 : 0);
