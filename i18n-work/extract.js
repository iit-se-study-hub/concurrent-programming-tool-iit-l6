// Collects every translatable string from the data files as {path: english} (en.json), plus interface strings (ui-en.json).
const fs = require("fs"), vm = require("vm"), path = require("path");
const dir = path.join(__dirname, "..");
const ctx = {}; vm.createContext(ctx);
const src = ["data-lessons.js", "data-lessons-2.js", "data-drill.js", "data-words.js", "data-basics.js", "data-code.js", "data-exam.js"].map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n")
  + "\nthis.__D = {WEEKS, DECKS, FLAGS, LESSONS, DRILL, WORDS, CODE, EXAM};";
vm.runInContext(src, ctx);
const D = ctx.__D;
// Keys whose values are ids, references, file names, code or image prompts: never translated.
const DENY = new Set(["id", "wk", "img", "src", "see", "slides", "k", "lv", "topic", "file", "c", "s", "n", "prompt", "diagram", "sym", "play", "marks"]);
const out = {};
function walk(v, p, top) {
  if (typeof v === "string") { if (/[A-Za-z]{2}/.test(v)) out[p] = v; return; }
  if (Array.isArray(v)) { v.forEach((x, i) => walk(x, p + "." + i, top)); return; }
  if (v && typeof v === "object") for (const k of Object.keys(v)) {
    if (DENY.has(k)) continue;
    if (top === "CODE" && k === "name") continue; // program names stay in English
    walk(v[k], p + "." + k, top);
  }
}
for (const t of Object.keys(D)) walk(D[t], t, t);
// Anchor chips that are only Java (no ordinary words) stay as they are.
for (const k of Object.keys(out)) if (/\.anchors\.\d+$/.test(k) && !/[a-z]{3,} [a-z]{3,}/i.test(out[k].replace(/[(){}.\d]/g, ""))) delete out[k];
fs.writeFileSync(path.join(__dirname, "en.json"), JSON.stringify(out, null, 1));

// Interface strings: every tr("…") / lead("…") literal in the scripts, the table-driven ones, and static text in index.html.
const ui = new Set();
const BS = String.fromCharCode(92);
const lit = new RegExp("\\b(?:tr|lead)\\(\\s*\"((?:[^\"" + BS + BS + "]|" + BS + BS + ".)*)\"", "g");
const lit1 = new RegExp("\\b(?:tr|lead)\\(\\s*'((?:[^'" + BS + BS + "]|" + BS + BS + ".)*)'", "g");
for (const f of ["app.js", "play.js", "game.js", "game3d.js"]) {
  const s = fs.readFileSync(path.join(dir, f), "utf8");
  for (const m of s.matchAll(lit)) ui.add(m[1].split(BS + '"').join('"'));
  for (const m of s.matchAll(lit1)) ui.add(m[1]);
}
const app = fs.readFileSync(path.join(dir, "app.js"), "utf8"), play = fs.readFileSync(path.join(dir, "play.js"), "utf8");
for (const blk of [app.match(/const LAYER = \{[^}]+\}/)[0], app.match(/const SHORT = \{[\s\S]+?\};/)[0]]) for (const m of blk.matchAll(/: "([^"]+)"/g)) ui.add(m[1]);
for (const m of play.matchAll(/\{ name: "([^"]+)", fn:/g)) ui.add(m[1]);
for (const m of play.matchAll(/\["[^"]+", "[A-Z_]+", "([^"]+)"/g)) ui.add(m[1]); // life-cycle explanations
["Dock right", "Dock left", "Dock bottom", "Move these controls to the right", "Move these controls to the left", "Move these controls to the bottom", "yes", "no",
  "Show the marking points", "Hide the marking points", "Show answer", "Hide answer", "Start timer", "Resume", "Pause", "Run"].forEach((x) => ui.add(x));
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8").replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<code>[\s\S]*?<\/code>|<kbd>[\s\S]*?<\/kbd>/g, " ");
const body = html.slice(html.indexOf("<body"));
for (const m of body.matchAll(/>([^<>]+)</g)) { const t = m[1].replace(/\s+/g, " ").trim(); if (/[A-Za-z]{3}/.test(t) && !/^(Eng|Sin|CP Rehearsal)$/.test(t)) ui.add(t); }
for (const m of body.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"/g)) if (/[A-Za-z]{3}/.test(m[1])) ui.add(m[1]);
// Game tab: game.js's lookup tables (game names, policy notes, card headings), and the English text of data-game.js.
// Game text is shown through tr(), so it goes in with the interface strings, not as data paths.
const game = fs.readFileSync(path.join(dir, "game.js"), "utf8");
for (const re of [/const GNAME = \{[^}]+\}/, /const POL_SAY = \{[^}]+\}/, /\(\{ idea: "[^}]+\}\)/]) { const b = game.match(re); if (b) for (const m of b[0].matchAll(/: "([^"]+)"/g)) ui.add(m[1]); }
const gctx = {}; vm.createContext(gctx);
vm.runInContext(fs.readFileSync(path.join(dir, "data-game.js"), "utf8") + ";this.GAME = GAME;", gctx);
const GTEXT = new Set(["title", "prompt", "t", "why", "fixes"]);
(function gwalk(v, k, codeBins) {
  if (typeof v === "string") { if (GTEXT.has(k) && /[A-Za-z]{2}/.test(v)) ui.add(v); return; }
  if (Array.isArray(v)) { if (k === "bins" && !codeBins) v.forEach((x) => ui.add(x)); else v.forEach((x) => gwalk(x, k === "fixes" ? "fixes" : k, codeBins)); return; }
  if (v && typeof v === "object") for (const kk of Object.keys(v)) gwalk(v[kk], kk, v.code === true);
})(gctx.GAME, "", false);
const uiArr = [...ui].filter((s) => /[A-Za-z]{2}/.test(s) && !/^[\w.]+\(\)$/.test(s));
fs.writeFileSync(path.join(__dirname, "ui-en.json"), JSON.stringify(uiArr, null, 1));
const n = Object.keys(out).length, chars = Object.values(out).join("").length;
console.log(n, "data strings,", chars, "chars;", uiArr.length, "ui strings,", uiArr.join("").length, "chars");
const by = {}; for (const k in out) { const t = k.split(".")[0]; by[t] = (by[t] || 0) + out[k].length; } console.log(by);
