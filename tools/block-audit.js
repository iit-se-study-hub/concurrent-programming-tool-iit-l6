// Audits lesson blocks for two things a reader needs without opening the PDF:
//  1. Glossary: hard words with no popup (after app.js auto-linking), and [[links]] to words that have no entry.
//  2. Context: blocks that lean on something outside themselves (a tutorial/program named but not described,
//     "the example", "So…/This…" openers, squeezed "·" lists, →/≡ shorthand).
// Run: node tools/block-audit.js            summary + every flagged block
//      node tools/block-audit.js --summary  counts only
//      node tools/block-audit.js <lessonId> just that lesson
const fs = require("fs"), vm = require("vm"), path = require("path");
const dir = path.join(__dirname, "..");
const ctx = {}; vm.createContext(ctx);
const files = ["data-lessons.js", "data-lessons-2.js", "data-drill.js", "data-words.js", "data-basics.js", "data-code.js", "data-exam.js", "data-w9-10.js"];
vm.runInContext(files.map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n") + "\nthis.D = {LESSONS, WORDS, DRILL};", ctx);
const app = fs.readFileSync(path.join(dir, "app.js"), "utf8");
vm.runInContext(app.slice(app.indexOf("const AUTO_SKIP"), app.indexOf("function mdl(")).replace(/^(const|let) /gm, "var ") + "\nthis.autolink = autolink;", ctx);
const { LESSONS, WORDS, DRILL } = ctx.D;

/* Words a beginner would stop at. Add to this list when you meet one; give it a WORDS entry (or an AUTO_ALIAS) to clear it. */
const HARD = ["atomicity", "busy[- ]wait\\w*", "spin\\w*", "memory barrier", "lock striping", "immutable", "mutable", "shared state",
  "checked exception", "deprecated", "lazily", "work[- ]stealing", "fork/join", "thread[- ]local", "contention", "overhead", "granularity",
  "coarse[- ]grained", "fine[- ]grained", "throughput", "latency", "scalab\\w*", "blocking", "non-blocking", "weakly consistent", "snapshot",
  "liveness", "safety", "invariant", "idempotent", "callback", "asynchronous\\w*", "synchronous\\w*", "polling", "timeout", "bounded", "unbounded"];
const HARD_RE = new RegExp("(?<![\\w«])(" + HARD.join("|") + ")(?![\\w»])", "gi");

const args = process.argv.slice(2), summary = args.includes("--summary"), only = args.find((a) => !a.startsWith("--"));
const rows = [], count = {}, missingKeys = {}, hardWords = {};
const hit = (k) => (count[k] = (count[k] || 0) + 1);

function check(where, text, p) {
  const t = text || "";
  const linked = ctx.autolink(t);
  for (const m of linked.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) {
    const k = (m[2] || m[1]).toLowerCase();
    if (!WORDS[k]) missingKeys[k] = (missingKeys[k] || []).concat(where);
  }
  const plain = linked.replace(/\[\[[^\]]*\]\]/g, "").replace(/«[^»]*»/g, "");
  const words = new Set();
  for (const m of plain.matchAll(HARD_RE)) { const w = m[1].toLowerCase(); if (!WORDS[w]) { words.add(w); hardWords[w] = (hardWords[w] || 0) + 1; } }
  const flags = [];
  if (!/\.a$/.test(where) && /^(So|This|That|It|These|They|Here|Then|Same|Also)\b/.test(t)) flags.push("opens with So/This/It: needs the block before");
  if (/\b(the slides?|the example|code above|shown above|shown below|the table above|the diagram above)\b/i.test(t)) flags.push("points at a slide/example");
  if (p && p.k !== "chk" && /^(Tutorial|Week \d|W\d|Lecture activity)[^:]{0,40}:/.test(t) && !p.setup) flags.push("names a tutorial/week without its setup");
  /* " · " items render as bullets; they only need an intro ending in ":" before the first one. */
  if ((t.match(/ · /g) || []).length >= 2 && !/^[^·]*:\s/.test(t)) flags.push("· list with no intro line");
  if (/[A-Za-z»)] *(→|≡) *[A-Za-z«]/.test(t.replace(/«[^»]*»/g, "«»").replace(/\d+ → /g, ""))) flags.push("→/≡ shorthand");
  if (words.size) flags.push("no popup for: " + [...words].join(", "));
  flags.forEach((f) => hit(f.replace(/:.*/, "")));
  if (flags.length) rows.push({ where, flags, t });
}

for (const L of LESSONS) {
  if (only && L.id !== only) continue;
  L.pts.forEach((p, i) => ["t", "q", "a"].forEach((f) => p[f] && check(`${L.id}#${i + 1}.${f} [${p.k}${p.lv ? " " + p.lv : ""}]`, p[f], p)));
}
for (const q of DRILL) if (!only || q.topic === only) ["q", "a"].forEach((f) => q[f] && check(`drill:${q.topic}.${f}`, q[f]));
for (const [k, w] of Object.entries(WORDS)) if (!only) check(`word:${k}`, w.d);

if (!summary) for (const r of rows) console.log(`\n${r.where}\n  ${r.flags.join("\n  ")}\n  > ${r.t.slice(0, 160)}${r.t.length > 160 ? "…" : ""}`);
console.log("\n── Summary ──");
console.log("Blocks flagged:", rows.length);
for (const [k, v] of Object.entries(count).sort((a, b) => b[1] - a[1])) console.log(`  ${String(v).padStart(4)}  ${k}`);
const mk = Object.keys(missingKeys);
console.log(mk.length ? `[[links]] with no WORDS entry: ${mk.map((k) => `${k} (${missingKeys[k].join(", ")})`).join("; ")}` : "Every [[link]] has a WORDS entry.");
const hw = Object.entries(hardWords).sort((a, b) => b[1] - a[1]);
if (hw.length) console.log("Hard words still without a popup:", hw.map(([w, n]) => `${w} ${n}`).join(", "));
process.exitCode = mk.length ? 1 : 0;
