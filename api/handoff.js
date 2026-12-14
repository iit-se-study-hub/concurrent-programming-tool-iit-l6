/* Continue on another device (handoff.js in the page). Shared-ready for CP Rehearsal and FM Rehearsal.
   POST { app, data }  -> { code, ttl }   data is the page's packed progress (gzip + base64, opaque here).
   GET  ?code=XXX      -> { app, data }   works once: the copy is deleted as it is read.
   Kept in the same Upstash Redis as the usage counts, under ak:ho:<code>, for 10 minutes at most.
   Codes are 3 characters from 31 letters and digits (about 29,800): enough for a small class, where only a few
   are live at once. Guessing is held back by 12 tries a minute per address and, site-wide, 60 wrong codes a
   minute; past that every lookup waits for the next minute. The data is study progress only, nothing personal. */
const crypto = require("crypto");
const usage = require("./_usage");

const ALLOWED = [/^https:\/\/concurrentprogramming\.vercel\.app$/, /^https:\/\/cyber-security-(iit|study)\.vercel\.app$/, /^https:\/\/kuppigame\.site$/, /^https:\/\/formal-methods\.vercel\.app$/,
  /^https:\/\/(cp-rehearsal|formal-methods|fm-rehearsal)[a-z0-9-]*\.vercel\.app$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";   /* no 0/O, 1/I/L: easy to type from the screen */
const TTL = 600, MAX = 900_000;

const LEN = 3;
const newCode = () => [...crypto.randomBytes(LEN)].map((b) => ABC[b % ABC.length]).join("");
const ip = (req) => String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim().slice(0, 64);

/* true while this address is under `max` calls of this kind in the current minute */
async function allow(kind, req, max) {
  const k = `ak:ho:rl:${kind}:${ip(req)}`;
  const [n] = await usage.redis([["INCR", k], ["EXPIRE", k, 60, "NX"]]);
  return n <= max;
}

module.exports = async function handoff(req, res) {
  const origin = req.headers.origin || "";
  const okOrigin = ALLOWED.some((re) => re.test(origin));
  if (okOrigin) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (origin && !okOrigin) return res.status(403).json({ error: "Not allowed" });
  if (!usage.on()) return res.status(503).json({ error: "No database" });

  try {
    if (req.method === "POST") {
      let b = req.body;
      if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
      const app = String((b && b.app) || "").replace(/[^a-z0-9-]/gi, "").slice(0, 20).toLowerCase();
      const data = b && typeof b.data === "string" ? b.data : "";
      if (!app || !data || !/^[A-Za-z0-9+/=]+$/.test(data)) return res.status(400).json({ error: "Nothing to send" });
      if (data.length > MAX) return res.status(413).json({ error: "Too big" });
      if (!(await allow("put", req, 6))) return res.status(429).json({ error: "Too many, wait a minute" });
      for (let i = 0; i < 12; i++) {
        const code = newCode();
        const [ok] = await usage.redis([["SET", "ak:ho:" + code, JSON.stringify({ app, data, at: Date.now() }), "EX", TTL, "NX"]]);
        if (ok === "OK") return res.status(200).json({ code, ttl: TTL });
      }
      return res.status(500).json({ error: "Try again" });
    }
    if (req.method === "GET") {
      const code = String((req.query && req.query.code) || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== LEN || [...code].some((c) => !ABC.includes(c))) return res.status(400).json({ error: "Bad code" });
      if (!(await allow("get", req, 12))) return res.status(429).json({ error: "Too many tries, wait a minute" });
      const [miss] = await usage.redis([["GET", "ak:ho:miss"]]);
      if (+miss >= 60) return res.status(429).json({ error: "Too many wrong codes right now, wait a minute" });
      const [v] = await usage.redis([["GETDEL", "ak:ho:" + code]]);
      if (!v) { await usage.redis([["INCR", "ak:ho:miss"], ["EXPIRE", "ak:ho:miss", 60, "NX"]]); return res.status(404).json({ error: "Code not found or expired" }); }
      const j = JSON.parse(v);
      return res.status(200).json({ app: j.app, data: j.data, at: j.at });
    }
    return res.status(405).json({ error: "GET or POST only" });
  } catch (e) { return res.status(502).json({ error: "Database error" }); }
};
