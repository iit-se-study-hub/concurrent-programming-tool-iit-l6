// Builds the "සරලව" explanation batches: one <<n>> block per lesson point, with its lesson title and picture caption.
// usage: node make-explain.js [--size 1800]   writes en.json {key: block}, ids.json {n: key}, chunks/E01.txt…
// key = "<lesson id>-<point index>" (same as FIGS in data-figs.js)
const fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = path.join(__dirname, "..", ".."), size = process.argv.includes("--size") ? +process.argv[process.argv.indexOf("--size") + 1] : 1800;
const files = ["data-lessons.js", "data-lessons-2.js", "data-drill.js", "data-ict.js", "data-words.js", "data-basics.js", "data-mcq.js", "data-code.js", "data-exam.js", "data-w9-10.js"];
const c = { window: {}, document: { documentElement: {} } }; vm.createContext(c);
vm.runInContext(files.map((f) => fs.readFileSync(path.join(SITE, f), "utf8")).join("\n") + "\nthis.__L = LESSONS;", c);
const figSrc = fs.readFileSync(path.join(SITE, "data-figs.js"), "utf8"); const f2 = {}; vm.createContext(f2);
vm.runInContext(figSrc.replace(/^[\s\S]*?(const FIGS)/m, "$1") .split(/\n(?=[a-zA-Z_]+\s*\(|if\s*\(|for\s*\()/)[0] + "\nthis.__F = FIGS;", f2);
const F = f2.__F || {};
const en = {}, ids = {}; let n = 1;
c.__L.filter((L) => +String(L.wk).replace(/[^0-9]/g, "") >= 6).forEach((L) => L.pts.forEach((p, j) => {
  const key = L.id + "-" + j, fig = F[key];
  const body = p.t ? p.t : "Recall question: " + p.q + "\nAnswer: " + p.a;
  en[key] = "[Lesson: " + L.title + "]\n" + (fig ? "[Picture on this card: " + fig[0] + "]\n" : "") + body.replace(/\r/g, "");
}));
fs.mkdirSync(path.join(__dirname, "chunks"), { recursive: true }); fs.mkdirSync(path.join(__dirname, "out"), { recursive: true });
const chunks = []; let cur = "";
for (const k in en) { ids[n] = k; const b = "<<" + n + ">>\n" + en[k] + "\n"; n++; if (cur && cur.length + b.length > size) { chunks.push(cur); cur = ""; } cur += b; }
if (cur) chunks.push(cur);
const names = chunks.map((t, i) => { const nm = "E" + String(i + 1).padStart(2, "0"); fs.writeFileSync(path.join(__dirname, "chunks", nm + ".txt"), t); return nm; });
fs.writeFileSync(path.join(__dirname, "en.json"), JSON.stringify(en, null, 1));
fs.writeFileSync(path.join(__dirname, "ids.json"), JSON.stringify(ids, null, 1));
console.log(`${n - 1} points, ${Object.keys(F).length} figs, ${Object.values(en).filter((v) => v.includes("[Picture")).length} with picture, ${names.length} batches`);
console.log(JSON.stringify(names));
