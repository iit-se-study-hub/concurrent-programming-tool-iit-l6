/* Private usage page for the explainer: /api/stats?key=STATS_KEY
   STATS_KEY is a Vercel environment variable only the site owner knows. Add &format=json for raw numbers. */
const crypto = require("crypto");
const usage = require("./_usage");

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const when = (ms) => ms ? new Date(+ms).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
const NAMES = { gemini: "Gemini", groq: "Groq", openrouter: "OpenRouter", nvidia: "NVIDIA", cerebras: "Cerebras", hf: "Hugging Face", longcat: "LongCat", navy: "NavyAI", cheaper: "Cheaper", pollinations: "Pollinations" };
const viaOf = (o) => Object.keys(o).filter((k) => k.startsWith("via:")).map((k) => [k.slice(4), +o[k]]).sort((a, b) => b[1] - a[1]);
const viaText = (o) => viaOf(o).map(([k, n]) => `${NAMES[k] || k} ${n}`).join(" · ");

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = async function stats(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  const key = process.env.STATS_KEY || "";
  const given = (req.query && req.query.key) || "";
  if (!key || !same(given, key)) return res.status(404).send("Not found");
  if (!usage.on()) return res.status(200).send("No database connected yet: add Upstash Redis to this Vercel project (Storage → Upstash Redis → Connect), then redeploy.");

  let r;
  try { r = await usage.report(300); } catch (e) { return res.status(502).send("Couldn't read the counts: " + esc(e.message)); }
  if (req.query.format === "json") return res.status(200).json(r);

  const t = r.days[0] || {}, week = r.days.slice(0, 7).reduce((n, d) => n + +(d.total || 0), 0);
  const active7 = r.users.filter((u) => Date.now() - +u.last < 7 * 86400_000).length;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Explainer usage</title><style>
:root{color-scheme:light dark;--fg:#0b1220;--mut:#5b6476;--line:#dfe3ea;--bg:#f6f7f9;--card:#fff;--acc:#2563eb}
@media(prefers-color-scheme:dark){:root{--fg:#e8ebf1;--mut:#98a1b3;--line:#2a3140;--bg:#0f131a;--card:#161b24;--acc:#6ea0ff}}
body{margin:0 auto;max-width:980px;padding:24px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--fg)}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:28px 0 8px}p.m{margin:0;color:var(--mut);font-size:13px}
.tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:16px 0}
@media(max-width:700px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
.tile{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}.tile b{display:block;font-size:24px;font-weight:600;line-height:1.2}.tile span{display:block;color:var(--mut);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wrap{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:13.5px;min-width:640px}
th,td{padding:8px 14px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
th{color:var(--mut);font-weight:500}
th.n,td.n{text-align:center;font-variant-numeric:tabular-nums}
tr:last-child td{border-bottom:0}tr.zero td{color:var(--mut);opacity:.55}
code{font:12.5px ui-monospace,monospace}.cap{color:#c2410c}
</style></head><body>
<h1>Explainer usage</h1><p class="m">Counts only; questions are not stored. A user is one browser (anonymous ID). Daily cap: ${r.cap} questions per user. Times are Sri Lanka time.</p>
<div class="tiles">
<div class="tile"><b>${+(t.total || 0)}</b><span>questions today</span></div>
<div class="tile"><b>${+(t.users || 0)}</b><span>users today</span></div>
<div class="tile"><b>${week}</b><span>questions, 7 days</span></div>
<div class="tile"><b>${active7}</b><span>users, 7 days</span></div>
<div class="tile"><b>${r.userCount}</b><span>users ever</span></div>
</div>
<h2>By day</h2><div class="wrap"><table><colgroup><col style="width:22%"><col style="width:14%"><col style="width:14%"><col style="width:14%"><col></colgroup><tr><th>Day</th><th class="n">Questions</th><th class="n">Users</th><th class="n">Hit the cap</th><th>Answered by</th></tr>
${r.days.map((d) => `<tr${+d.total ? "" : ' class="zero"'}><td>${esc(d.day)}</td><td class="n">${+(d.total || 0)}</td><td class="n">${+(d.users || 0)}</td><td class="n${+d.capped ? " cap" : ""}">${+(d.capped || 0) || "–"}</td><td>${esc(viaText(d)) || "–"}</td></tr>`).join("")}
</table></div>
<h2>Users (most recent first)</h2><div class="wrap"><table><colgroup><col style="width:13%"><col style="width:16%"><col style="width:10%"><col style="width:10%"><col style="width:16%"><col style="width:16%"><col></colgroup><tr><th>User</th><th>Site</th><th class="n">Today</th><th class="n">Total</th><th>First seen</th><th>Last asked</th><th>Answered by</th></tr>
${r.users.map((u) => `<tr><td><code title="${esc(u.id)}">${esc(u.id.slice(0, 8))}</code></td><td>${esc(u.app)}</td><td class="n${u.today > r.cap ? " cap" : ""}">${u.today}</td><td class="n">${+(u.total || 0)}</td><td>${when(u.first)}</td><td>${when(u.last)}</td><td>${esc(viaText(u))}</td></tr>`).join("") || `<tr><td colspan="7">No questions yet.</td></tr>`}
</table></div>
</body></html>`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(html);
};
