/* Checks every AI key in .env.local: does it work, which strong models it can use, and does it get
   concurrency facts right. Prints a table and the AI_ORDER / *_MODEL lines to paste into Vercel.
   Keys are never printed.   Run:  node tools/test-ai.js            (all providers)
                                  node tools/test-ai.js groq nvidia (just these) */
const fs = require("fs"), path = require("path");
const envFile = path.join(__dirname, "..", ".env.local");
const env = { ...process.env };
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && m[2]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const { PROVIDERS, call, listModels, rank } = require("../api/_providers");

/* Questions with one checkable answer. Small models often miss 3 and 4. */
const PROBES = [
  { q: "In Java, if you call t.run() instead of t.start() on a Thread object t, does it run in a new thread? Reply with only YES or NO.", ok: (a) => /^\W*no\b/i.test(a) },
  { q: "A counting semaphore starts with 3 permits. Five threads each call acquire() once and no thread calls release(). How many threads are blocked? Reply with only the number.", ok: (a) => /^\D*2\b/.test(a) },
  { q: "x is a shared int, initially 0. Two threads each run x++ exactly 10 times with no synchronization. What is the smallest possible final value of x? Reply with only the number.", ok: (a) => /^\D*2\b/.test(a) },
  { q: "Does Thread.sleep() release the monitor locks the thread holds? And does Object.wait()? Reply exactly in the form: sleep=YES/NO, wait=YES/NO", ok: (a) => /sleep\s*=\s*no/i.test(a) && /wait\s*=\s*yes/i.test(a) },
  { q: "Name the four Coffman conditions for deadlock, comma-separated, nothing else.", ok: (a) => /mutual/i.test(a) && /hold/i.test(a) && /preempt|pre-empt/i.test(a) && /circular/i.test(a) }
];
const SYS = "You are a precise tutor for a university Concurrent Programming (Java) module. Follow the requested reply format exactly.";

async function testModel(p, model) {
  const out = { model, score: 0, ms: 0, err: "", miss: [] };
  for (const pr of PROBES) {
    const t = Date.now();
    try {
      const a = await call(p, SYS, [{ role: "user", text: pr.q }], { model, timeout: 45000, maxTokens: 800 });
      out.ms += Date.now() - t; if (pr.ok(a)) out.score++; else out.miss.push(PROBES.indexOf(pr) + 1);
    } catch (e) { out.err = e.message.replace(/^[a-z]+: /, ""); out.ms += Date.now() - t; if (/HTTP (401|403|404)/.test(e.message)) break; }
  }
  out.ms = Math.round(out.ms / PROBES.length);
  return out;
}

(async () => {
  const only = process.argv.slice(2);
  const rows = [];
  for (const p0 of PROVIDERS) {
    if (only.length && !only.includes(p0.id)) continue;
    const up = p0.id.toUpperCase();
    const p = { ...p0, apiKey: env[p0.key] || "", base: env[up + "_BASE_URL"] || p0.base };
    if (!p.apiKey && !p.optionalKey) { rows.push({ id: p.id, name: p.name, status: "no key" }); continue; }
    if (!p.base && p.kind !== "gemini") { rows.push({ id: p.id, name: p.name, status: "needs " + up + "_BASE_URL" }); continue; }
    process.stdout.write(`${p.name}… `);
    let avail = null;
    try { avail = await listModels(p); } catch (e) { if (/HTTP (401|403)/.test(e.message)) { console.log("key rejected"); rows.push({ id: p.id, name: p.name, status: "key rejected (" + e.message.split(": ")[1] + ")" }); continue; } }
    /* Pinned model first, then the known good list (if offered), then the best-ranked models the provider lists. */
    let cands = [env[up + "_MODEL"], ...p.models].filter(Boolean);
    if (avail && avail.length) {
      const set = new Set(avail);
      const listed = avail.filter((m) => rank(m) > 0 && (!p.freeOnly || /:free$/.test(m))).sort((a, b) => rank(b) - rank(a));
      cands = [...cands.filter((m) => set.has(m) || m === env[up + "_MODEL"]), ...listed];
    }
    cands = [...new Set(cands)].slice(0, 4);
    if (!cands.length) { console.log("no strong model offered"); rows.push({ id: p.id, name: p.name, status: "no strong model offered", models: avail ? avail.slice(0, 12).join(", ") : "" }); continue; }
    let best = null;
    for (const m of cands) {
      const r = await testModel(p, m);
      process.stdout.write(`
   ${m} ${r.score}/${PROBES.length}${r.err && !r.score ? " (" + r.err + ")" : ""}${r.score && r.miss.length ? " missed Q" + r.miss.join(",Q") : ""}`);
      if (!best || r.score > best.score || (r.score === best.score && r.ms < best.ms)) best = r;
      if (r.score === PROBES.length) break;
    }
    console.log("");
    rows.push({ id: p.id, name: p.name, status: best.score ? "works" : "failed" + (best.err ? " (" + best.err + ")" : ""), model: best.model, score: best.score, ms: best.ms });
  }

  console.log("\nProvider            Status                          Best model                                  Right   Avg time");
  for (const r of rows) console.log(r.name.padEnd(20) + String(r.status).slice(0, 31).padEnd(32) + (r.model || "").slice(0, 43).padEnd(44) +
    (r.score != null ? r.score + "/" + PROBES.length : "").padEnd(8) + (r.ms ? (r.ms / 1000).toFixed(1) + "s" : ""));
  const good = rows.filter((r) => r.score >= PROBES.length - 1).sort((a, b) => b.score - a.score || (a.id === "gemini" ? -1 : b.id === "gemini" ? 1 : a.ms - b.ms));
  const weak = rows.filter((r) => r.score && r.score < PROBES.length - 1);
  if (weak.length) console.log("\nLeft out (got too many wrong): " + weak.map((r) => `${r.name} ${r.score}/${PROBES.length}`).join(", "));
  console.log("\nPaste into Vercel → Settings → Environment Variables (plus each key you use):");
  console.log("AI_ORDER=" + good.map((r) => r.id).join(","));
  for (const r of good) console.log(r.id.toUpperCase() + "_MODEL=" + r.model);
})();
