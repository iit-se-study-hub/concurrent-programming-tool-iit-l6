// Checks that the right drill option can't be spotted by its length.
//   node tools/mcq-length.js          summary + every question where the right option stands out
//   node tools/mcq-length.js --dump   every question with its options (right one first) and where it lives
// "Stands out" = the right option is the longest by more than 15%, or more than 1.3× the average wrong one.
// Aim: the right option is the longest in about a quarter of the questions (what chance would give with 4 options).
const fs = require("fs"), path = require("path"), vm = require("vm");
const dir = path.join(__dirname, "..");
const ctx = { console: { log() {}, warn() {} } }; vm.createContext(ctx);
const files = ["data-lessons.js", "data-lessons-2.js", "data-drill.js", "data-words.js", "data-basics.js", "data-mcq.js", "data-code.js", "data-exam.js", "data-w9-10.js"];
vm.runInContext(files.map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n") + "\nthis.D = DRILL; this.M = MCQ;", ctx);
const D = ctx.D, nM = ctx.M.length;
const len = (s) => s.replace(/[«»]|\*\*/g, "").length;
const where = (i) => (i < nM ? "data-mcq.js row " + i : "data-w9-10.js DRILL.push #" + (i - nM));
let longest = 0, flagged = [], n = 0;
D.forEach((q, i) => {
  if (!q.o) return; n++;
  const l = q.o.map(len), wrong = l.slice(1), max = Math.max(...wrong), avg = wrong.reduce((a, b) => a + b, 0) / wrong.length;
  if (l[0] > max) longest++;
  if (l[0] > max * 1.15 || l[0] > avg * 1.3) flagged.push([i, (l[0] / avg).toFixed(2), l.join("/")]);
});
if (process.argv.includes("--dump")) {
  D.forEach((q, i) => { if (!q.o) return; console.log("\n## " + i + " (" + where(i) + ") " + q.q.replace(/\s+/g, " ").slice(0, 160)); q.o.forEach((o, k) => console.log((k ? "  x " : "  ✓ ") + o)); });
} else {
  console.log("questions with options:", n, "| right option is the longest:", longest, "(" + Math.round(100 * longest / n) + "%, chance ≈ 25%)", "| stands out:", flagged.length);
  flagged.forEach((r) => console.log("  " + r[0] + "  right/avg-wrong " + r[1] + "  lengths " + r[2]));
  /* Same check on the Sinhala options (data-si-mcq.js), for questions where all four are translated. */
  const sc = {}; vm.createContext(sc);
  vm.runInContext("var SI = {}, SI_UI = {};" + fs.readFileSync(path.join(dir, "data-si-mcq.js"), "utf8") + "\nthis.S = SI;", sc);
  let sn = 0, slong = 0; const sflag = [];
  D.forEach((q, i) => {
    const o = [0, 1, 2, 3].map((k) => sc.S["DRILL." + i + ".o." + k]); if (o.some((x) => !x)) return; sn++;
    const l = o.map(len), wrong = l.slice(1), avg = wrong.reduce((a, b) => a + b, 0) / 3;
    if (l[0] > Math.max(...wrong)) slong++;
    if (l[0] > Math.max(...wrong) * 1.15 || l[0] > avg * 1.3) sflag.push(i + " (" + l.join("/") + ")");
  });
  console.log("sinhala: " + sn + " questions | right option is the longest: " + slong + " (" + Math.round(100 * slong / sn) + "%) | stands out: " + (sflag.join(", ") || "none"));
}
