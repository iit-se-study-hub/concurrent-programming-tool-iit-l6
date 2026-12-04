/* Usage counts for the explainer, kept in Upstash Redis (Vercel → Storage → Upstash Redis).
   Only counts are stored, never the questions. A "user" is a random ID the browser makes the first time
   (ask.js, localStorage), so one person on two devices counts twice.
   Keys (all under the prefix ak: so they can share a database with other things):
     ak:u:<uid>            hash  total, first, last, app, via:<provider>   (one per user)
     ak:users              zset  uid -> last time asked                     (for listing)
     ak:d:<day>:<uid>      int   questions today, for the daily cap (expires after 2 days)
     ak:day:<day>          hash  total, users, via:<provider>, capped        (kept 180 days)
     ak:dayusers:<day>     set   who asked that day (expires after 2 days)
   With no database connected everything here quietly does nothing. */

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const CAP = +(process.env.DAILY_CAP || 40);
const on = () => !!(URL_ && TOKEN);

/* Sri Lanka days, so "today" matches the students' day */
const day = (t = Date.now()) => new Date(t + 5.5 * 3600_000).toISOString().slice(0, 10);
const okId = (s) => typeof s === "string" && /^[a-z0-9-]{8,40}$/.test(s);

async function redis(cmds) {
  const r = await fetch(URL_.replace(/\/$/, "") + "/pipeline", {
    method: "POST", headers: { Authorization: "Bearer " + TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds), signal: AbortSignal.timeout(4000)
  });
  if (!r.ok) throw new Error("redis " + r.status);
  return (await r.json()).map((x) => (x.error ? null : x.result));
}

/* Before asking the AI: count the question against today's cap. Returns { ok, used, cap }. Never blocks if the database is down. */
/* OWNER_IDS (Vercel env, comma separated): IDs with no daily cap, e.g. the site owner's devices (set with ?akid=). Still counted. */
const OWNERS = new Set(String(process.env.OWNER_IDS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean));
async function admit(uid) {
  if (!on() || !okId(uid)) return { ok: true };
  if (OWNERS.has(uid)) return { ok: true, owner: true };
  try {
    const k = `ak:d:${day()}:${uid}`;
    const [n] = await redis([["INCR", k], ["EXPIRE", k, 172800]]);
    if (n > CAP) { redis([["HINCRBY", `ak:day:${day()}`, "capped", 1]]).catch(() => {}); return { ok: false, used: n - 1, cap: CAP }; }
    return { ok: true, used: n, cap: CAP };
  } catch (e) { console.warn("usage admit:", e.message); return { ok: true }; }
}

/* After a good answer: who, when and which provider. */
async function record(uid, via, app) {
  if (!on()) return;
  const now = Date.now(), d = day(now), prov = String(via || "?").split(":")[0];
  const cmds = [
    ["HINCRBY", `ak:day:${d}`, "total", 1], ["HINCRBY", `ak:day:${d}`, "via:" + prov, 1], ["EXPIRE", `ak:day:${d}`, 15552000]
  ];
  if (okId(uid)) cmds.push(
    ["HINCRBY", `ak:u:${uid}`, "total", 1], ["HSETNX", `ak:u:${uid}`, "first", now], ["HSET", `ak:u:${uid}`, "last", now, "app", String(app || "").slice(0, 30)],
    ["HINCRBY", `ak:u:${uid}`, "via:" + prov, 1], ["ZADD", "ak:users", now, uid],
    ["SADD", `ak:dayusers:${d}`, uid], ["EXPIRE", `ak:dayusers:${d}`, 172800]
  );
  try {
    const res = await redis(cmds);
    if (okId(uid) && res[res.length - 2] === 1) await redis([["HINCRBY", `ak:day:${d}`, "users", 1]]);   /* first question today from this user */
  } catch (e) { console.warn("usage record:", e.message); }
}

/* For the stats page. */
async function report(limit = 200) {
  if (!on()) return null;
  const days = [...Array(14)].map((_, i) => day(Date.now() - i * 86400_000));
  const res = await redis([["ZCARD", "ak:users"], ["ZREVRANGE", "ak:users", 0, limit - 1], ...days.map((d) => ["HGETALL", `ak:day:${d}`])]);
  const ids = res[1] || [];
  const pairs = (arr) => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = arr[i + 1]; return o; };
  const users = ids.length ? (await redis(ids.flatMap((id) => [["HGETALL", `ak:u:${id}`], ["GET", `ak:d:${day()}:${id}`]]))) : [];
  return {
    userCount: res[0] || 0, cap: CAP, today: day(),
    days: days.map((d, i) => ({ day: d, ...pairs(res[2 + i]) })),
    users: ids.map((id, i) => ({ id, today: +(users[i * 2 + 1] || 0), ...pairs(users[i * 2]) }))
  };
}

module.exports = { on, admit, record, report, day, redis, owner: (uid) => okId(uid) && OWNERS.has(uid) };
