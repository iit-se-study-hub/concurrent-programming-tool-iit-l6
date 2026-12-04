// Reads Gemini's translated chunks (out/cNN.txt, out/ui.txt), checks the markup survived, writes ../data-si.js.
const fs = require("fs"), path = require("path");
const here = __dirname;
const en = require("./en.json"), ids = Object.assign({}, require("./ids.json"), fs.existsSync(path.join(__dirname, "ids2.json")) ? require("./ids2.json") : {},
  fs.existsSync(path.join(__dirname, "ids3.json")) ? require("./ids3.json") : {});   /* ids3 = rework batches (add-rework.js) */
const uiEn = fs.existsSync(path.join(here, "ui-en.json")) ? require("./ui-en.json") : [];

function parse(file) {
  const t = fs.readFileSync(file, "utf8").replace(/\r/g, "").replace(/^```\w*\n?|```\s*$/g, "");
  const out = {}; let cur = null, buf = [];
  const flush = () => { if (cur != null) out[cur] = buf.join("\n").trim(); };
  for (const line of t.split("\n")) {
    const m = line.match(/^\s*<<(\d+)>>\s*$/);
    if (m) { flush(); cur = +m[1]; buf = []; } else if (cur != null) buf.push(line);
  }
  flush(); return out;
}
const spans = (s, re) => (s.match(re) || []).sort().join("\u0001");
const RE_CODE = /«[^»]*»/g, RE_TERM = /\[\[[^\]]*\]\]/g;
/* Every English code span must survive (Gemini may add extra «» around maths, which is harmless),
   [[words]] must match exactly, bold markers must stay balanced, and the text must actually be Sinhala. */
function check(e, s) {
  const p = [], have = (s.match(RE_CODE) || []).slice();
  for (const c of e.match(RE_CODE) || []) { const i = have.indexOf(c); if (i < 0) { p.push("code"); break; } have.splice(i, 1); }
  if (spans(e, RE_TERM) !== spans(s, RE_TERM)) p.push("term");
  if ((s.replace(RE_CODE, "").match(/\*\*/g) || []).length % 2) p.push("bold"); // ** inside «» is B's power operator
  if (!/[඀-෿]/.test(s) && /[a-z]{4,} [a-z]{4,} [a-z]{3,}/i.test(e.replace(RE_CODE, ""))) p.push("untranslated");
  /* Letters from any other script (Indic, Myanmar, Georgian, Ethiopic, Korean, Hebrew…) mean Gemini corrupted a word. */
  if (/[Ͱ-Ͽ]/.test(s.replace(RE_CODE, "")) && !/[Ͱ-Ͽ]/.test(e)) p.push("stray script");
  if (/[Ѐ-ൿ฀-᷿　-퟿豈-﫿]/.test(s.replace(RE_CODE, ""))) p.push("stray script");
  return p;
}
/* Block numbers each chunk file is allowed to hold, so a mislabelled block can't overwrite another one. */
const RANGE = {};
for (const f of fs.readdirSync(path.join(here, "chunks")).filter((x) => /^(c|n|r)\d+\.txt$/.test(x)))
  RANGE[f] = new Set((fs.readFileSync(path.join(here, "chunks", f), "utf8").match(/^<<(\d+)>>$/gm) || []).map((m) => +m.slice(2, -2)));

const SI = {}, problems = [], reworkUi = {};
/* Code spans that hold plain words, where a translated span is right. */
const ALLOW_CODE = new Set([]);
/* cNN.txt are the main batches, nNN.txt added later, rNN.txt re-translations of rewritten text (they win over c/n); fixN.txt are re-translations of blocks that failed, applied last. */
const files = fs.readdirSync(path.join(here, "out")).filter((f) => /^(c|n|r|fix)\d+\.txt$/.test(f)).sort((a, b) => (a[0] === "f") - (b[0] === "f") || a.localeCompare(b));
for (const f of files) {
  const got = parse(path.join(here, "out", f));
  const fix = /^fix\d*\.txt$/.test(f);
  for (const n in got) {
    const key = ids[n]; if (!key) { problems.push(f + " unknown block " + n); continue; }
    if (!fix && RANGE[f] && !RANGE[f].has(+n)) { problems.push(f + " holds block " + n + " (outside its range)"); continue; }
    if (key.startsWith("UI:")) { reworkUi[key.slice(3)] = got[n].trim(); continue; }   /* interface label from a rework batch */
    const p = check(en[key], got[n]).filter((x) => !(x === "code" && ALLOW_CODE.has(key)));
    if (p.length) { problems.push(n + " " + key + " [" + p.join(",") + "]"); continue; }
    SI[key] = got[n];
  }
}
const SI_UI = {};
const uiFiles = fs.readdirSync(path.join(here, "out")).filter((f) => /^ui\d*\.txt$/.test(f)).sort();
if (uiFiles.length) {
  const got = Object.assign({}, ...uiFiles.map((f) => parse(path.join(here, "out", f))));
  uiEn.forEach((s, i) => {
    const t = got[9001 + i]; if (!t) { problems.push("ui " + (9001 + i) + " missing"); return; }
    const ph = (x) => (x.match(/\{\d\}/g) || []).sort().join();
    if (ph(s) !== ph(t)) { problems.push("ui " + (i + 1) + " placeholders"); return; }
    if (spans(s, /<[^>]+>/g) !== spans(t, /<[^>]+>/g)) { problems.push("ui " + (9001 + i) + " tags"); return; }
    if (/[Ѐ-ൿ฀-᷿　-퟿豈-﫿]/.test(t)) { problems.push("ui " + (9001 + i) + " stray script"); return; }
    const ws = s.match(/^(\s*)[\s\S]*?(\s*)$/);
    SI_UI[s] = ws[1] + t.trim() + ws[2];
  });
}
/* Interface strings added later: ui-en-2.json, batches uibNN.txt, blocks 9501+. */
const uiEn2 = fs.existsSync(path.join(here, "ui-en-2.json")) ? require("./ui-en-2.json") : [];
const uib = fs.readdirSync(path.join(here, "out")).filter((f) => /^uib\d+\.txt$/.test(f));
if (uiEn2.length) {
  const got = Object.assign({}, ...uib.map((f) => parse(path.join(here, "out", f))));
  uiEn2.forEach((s, i) => {
    const t = got[9501 + i]; if (!t) { problems.push("ui " + (9501 + i) + " missing"); return; }
    if ((s.match(/\{\d\}/g) || []).sort().join() !== (t.match(/\{\d\}/g) || []).sort().join()) { problems.push("ui " + (9501 + i) + " placeholders"); return; }
    if (/[Ѐ-ൿ฀-᷿　-퟿豈-﫿]/.test(t)) { problems.push("ui " + (9501 + i) + " stray script"); return; }
    SI_UI[s] = t.trim();
  });
}
/* Lessons tab in casual Sinhala (2026-12-01): casual/si.json from the gemini-translate skill, already checked by its check.js.
   It replaces the older, more formal Lessons text and adds Weeks 9-10 (LESSONS.26+). User overrides below still win. */
const casualPath = path.join(here, "casual", "si.json");
if (fs.existsSync(casualPath)) { const cs = JSON.parse(fs.readFileSync(casualPath, "utf8")); for (const k in cs) if (k.startsWith("LESSONS.")) SI[k] = cs[k]; }
for (const k in reworkUi) { const ws = k.match(/^(\s*)[\s\S]*?(\s*)$/); SI_UI[k] = ws[1] + reworkUi[k] + ws[2]; }   /* keep the label's own leading/trailing spaces */
/* The user's own wording fixes win over anything Gemini produced. */
const ovPath = path.join(here, "overrides.json");
if (fs.existsSync(ovPath)) {
  const ov = JSON.parse(fs.readFileSync(ovPath, "utf8"));
  for (const [key, from, to] of ov.SI || []) {
    if (!(key in en)) { problems.push("override: no English text at " + key); continue; }
    if (!(key in SI) && from !== null) { problems.push("override: no text at " + key); continue; }
    if (from === null) SI[key] = to;
    else if (SI[key].includes(from)) SI[key] = SI[key].split(from).join(to);
    else if (!SI[key].includes(to)) problems.push("override: '" + from + "' not found in " + key);
  }
  for (const k in ov.UI || {}) { if (k in SI_UI) SI_UI[k] = ov.UI[k]; else problems.push("override: no label " + k); }
  for (const k in ov.UIADD || {}) SI_UI[k] = ov.UIADD[k];   /* interface labels added by hand (no batch), e.g. drill reset buttons */
}
const missing = Object.keys(en).filter((k) => !(k in SI));
fs.writeFileSync(path.join(here, "..", "data-si.js"),
  "/* Sinhala text, made with Gemini (3.8 Flash, medium thinking) and checked so «code», [[words]] and **bold** match the English.\n" +
  "   SI: data path → Sinhala. SI_UI: English interface string → Sinhala. Generated by i18n-work/build-si.js. */\n" +
  "const SI = " + JSON.stringify(SI, null, 0).replace(/","/g, '",\n"') + ";\n" +
  "const SI_UI = " + JSON.stringify(SI_UI, null, 0).replace(/","/g, '",\n"') + ";\n");
console.log("translated", Object.keys(SI).length, "/", Object.keys(en).length, " ui", Object.keys(SI_UI).length, "/", uiEn.length);
console.log("problems:", problems.length); problems.forEach((p) => console.log("  " + p));
fs.writeFileSync(path.join(here, "missing.json"), JSON.stringify(missing));
