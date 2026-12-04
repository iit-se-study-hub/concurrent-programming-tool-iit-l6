/* Practice drill progress shared between one person's devices: POST { uid, app, mcq, epoch, replace? }.
   Only for IDs in OWNER_IDS (devices joined with ?akid=). Progress is merged, never lost: a wrong option tried on
   any device stays tried, and a question answered on any device stays answered. replace: true (after "Reset all")
   overwrites instead. Stored in the same Upstash Redis as the usage counts, under ak:sync:<app>:<uid>. */
const usage = require("./_usage");

const ALLOWED = [/^https:\/\/concurrentprogramming\.vercel\.app$/, /^https:\/\/formal-methods\.vercel\.app$/,
  /^https:\/\/(cp-rehearsal|formal-methods|fm-rehearsal)[a-z0-9-]*\.vercel\.app$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

/* one question's state: { w: [wrong option indexes], ok?: true, done?: true } */
function clean(o) {
  const out = {};
  if (!o || typeof o !== "object" || Array.isArray(o)) return out;
  for (const [k, v] of Object.entries(o).slice(0, 2000)) {
    if (typeof k !== "string" || k.length > 200 || !v || typeof v !== "object") continue;
    const w = Array.isArray(v.w) ? [...new Set(v.w.filter((n) => Number.isInteger(n) && n >= 0 && n < 10))] : [];
    out[k] = { w, ...(v.ok ? { ok: true } : {}), ...(v.done ? { done: true } : {}) };
  }
  return out;
}
function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const o = out[k];
    out[k] = !o ? v : { w: [...new Set([...o.w, ...v.w])], ...(o.ok || v.ok ? { ok: true } : {}), ...(o.done || v.done ? { done: true } : {}) };
  }
  return out;
}

module.exports = async function sync(req, res) {
  const origin = req.headers.origin || "";
  const okOrigin = ALLOWED.some((re) => re.test(origin));
  if (okOrigin) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (origin && !okOrigin) return res.status(403).json({ error: "Not allowed" });

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || !usage.owner(String(b.uid || "").toLowerCase())) return res.status(403).json({ error: "Sync is only on for joined devices" });
  if (!usage.on()) return res.status(503).json({ error: "No database" });

  const app = String(b.app || "").replace(/[^a-z0-9-]/gi, "").slice(0, 20).toLowerCase() || "site";
  const key = `ak:sync:${app}:${String(b.uid).toLowerCase()}`;
  const mine = clean(b.mcq);
  try {
    const [cur] = await usage.redis([["GET", key]]);
    let saved = {}, epoch = 0;
    try { const j = JSON.parse(cur || "{}"); saved = clean(j.mcq); epoch = +j.epoch || 0; } catch (e) {}
    /* epoch goes up on every reset; a device that hasn't seen the latest reset takes the saved copy as it is,
       so it can't bring back answers that were cleared elsewhere */
    let mcq;
    if (b.replace) { mcq = mine; epoch += 1; }
    else if ((+b.epoch || 0) < epoch) mcq = saved;
    else mcq = merge(saved, mine);
    const body = JSON.stringify({ mcq, epoch, at: Date.now() });
    if (body.length > 300_000) return res.status(413).json({ error: "Too big" });
    if (JSON.stringify(mcq) !== JSON.stringify(saved) || b.replace) await usage.redis([["SET", key, body]]);
    return res.status(200).json({ mcq, epoch });
  } catch (e) { return res.status(502).json({ error: "Database error" }); }
};
