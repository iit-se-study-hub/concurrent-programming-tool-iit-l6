// Compiles every Game code puzzle (data-game.js) with JDK 21+.
//  · the solved program of every parsons / order / fill puzzle that has a java wrapper must compile
//  · every distractor line (dis, swapped in for the line it names in `for`) and every wrong fill chip (wrong[token],
//    put in its `gap`) must FAIL to compile, unless the data marks it compiles: true (then its `why` says what goes wrong)
// Run: node tools/check-game-java.js        (JAVAC=path\to\javac to choose the compiler)
const fs = require("fs"), vm = require("vm"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");
const dir = path.join(__dirname, "..");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, "data-game.js"), "utf8") + ";this.GAME = GAME;", ctx);
const GAME = ctx.GAME;

function findJavac() {
  const cands = [process.env.JAVAC, process.env.JAVA_HOME && path.join(process.env.JAVA_HOME, "bin", "javac"),
    "D:/sdk/android-sdk/bin/javac.exe", "D:/sdk/OpenJDK/corretto-21.0.5/bin/javac.exe", "javac"].filter(Boolean);
  for (const c of cands) {
    try { const v = execFileSync(c, ["-version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); const m = v.match(/javac (\d+)/); if (m && +m[1] >= 21) return { c, v: v.trim() }; } catch (e) {}
  }
  console.error("No javac 21+ found. Set JAVAC=path/to/javac."); process.exit(2);
}
const { c: JAVAC, v: JVER } = findJavac();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cpgame-"));
function compiles(src) {
  const d = fs.mkdtempSync(path.join(tmp, "c")); fs.writeFileSync(path.join(d, "G.java"), src);
  try { execFileSync(JAVAC, ["-nowarn", "-Xlint:none", "-d", d, path.join(d, "G.java")], { stdio: ["ignore", "pipe", "pipe"] }); return { ok: true }; }
  catch (e) { return { ok: false, err: String(e.stderr || "").split("\n").find((l) => /error:/.test(l)) || "error" }; }
}
const ind = (n) => "    ".repeat(n || 0);
const parsonsSrc = (g, swap) => g.lines.map(([c, i], k) => (swap && swap.for === k ? ind(swap.ind != null ? swap.ind : i) + swap.c : ind(i) + c)).join("\n");
const fillSrc = (g, gap, tok) => g.code.split(/⟦(\d+)⟧/).map((p, i) => (i % 2 ? (+p === gap ? tok : [].concat(g.ans[+p])[0]) : p)).join("");
const wrap = (g, code) => g.java.replace("@@", code);

let fails = 0, n = 0;
const out = [], compilesButWrong = [];
for (const lv of GAME.levels) lv.games.forEach((g, gi) => {
  if (!g.java) return;
  const where = `${lv.id} #${gi + 1} ${g.type}`;
  const sol = g.type === "fill" ? fillSrc(g, -1) : parsonsSrc(g);
  const r = compiles(wrap(g, sol)); n++;
  if (!r.ok) { fails++; out.push(`FAIL  ${where}: the solution does not compile: ${r.err}`); } else out.push(`ok    ${where}: solution compiles`);
  const alts = g.type === "fill"
    ? Object.entries(g.wrong || {}).map(([tok, w]) => ({ label: `chip ${tok} in gap ${w.gap + 1}`, src: fillSrc(g, w.gap, tok), w }))
    : (g.dis || []).map((d) => ({ label: `distractor "${d.c}" for line ${d.for + 1}`, src: parsonsSrc(g, d), w: d }));
  for (const a of alts) {
    if (a.w.gap == null && a.w.for == null) { fails++; out.push(`FAIL  ${where}: ${a.label}: says neither gap nor for`); continue; }
    const x = compiles(wrap(g, a.src)); n++;
    if (x.ok && !a.w.compiles) { fails++; out.push(`FAIL  ${where}: ${a.label} compiles, but is not marked compiles: true`); }
    else if (!x.ok && a.w.compiles) { fails++; out.push(`FAIL  ${where}: ${a.label} is marked compiles: true but fails: ${x.err}`); }
    else if (x.ok) { compilesButWrong.push(`${where}: ${a.label} — ${a.w.why}`); out.push(`ok    ${where}: ${a.label} compiles but is wrong (listed)`); }
    else out.push(`ok    ${where}: ${a.label} does not compile (${x.err.replace(/^.*error: /, "")})`);
  }
  // extra fill chips with no wrong entry: must not compile in any gap
  if (g.type === "fill") for (const tok of g.extra || []) if (!(g.wrong || {})[tok]) g.ans.forEach((_, gap) => {
    const x = compiles(wrap(g, fillSrc(g, gap, tok))); n++;
    if (x.ok) { fails++; out.push(`FAIL  ${where}: extra chip ${tok} compiles in gap ${gap + 1} and has no wrong[] reason`); }
  });
});
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`javac: ${JAVAC} (${JVER})\n` + out.join("\n"));
console.log(`\nCompiles but wrong (each has its reason in the game):\n` + compilesButWrong.map((l) => "  · " + l).join("\n"));
console.log(`\n${n} compilations, ${fails} problem(s).`);
process.exit(fails ? 1 : 0);
