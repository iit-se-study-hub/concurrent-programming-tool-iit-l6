/* Ask the explainer: the server half of ask.js. Shared by CP Rehearsal and FM Rehearsal.
   The page sends the highlighted text, the block it sits in and the matching course notes; this adds the tutor
   instructions and asks the providers in api/_providers.js in order (Gemini, Cerebras, Groq, NVIDIA, OpenRouter...),
   moving to the next one on any error or rate limit. Keys and order come from the Vercel environment variables
   (same names as .env.local); run tools/test-ai.js to see which keys work. */

const { configured, call } = require("./_providers");
const usage = require("./_usage");

const ALLOWED = [/^https:\/\/concurrentprogramming\.vercel\.app$/, /^https:\/\/formal-methods\.vercel\.app$/,
  /^https:\/\/(cp-rehearsal|formal-methods|fm-rehearsal)[a-z0-9-]*\.vercel\.app$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];
const LIMIT = { n: 12, ms: 60_000 };   /* per IP per minute, best effort (one serverless instance's memory) */
const hits = new Map();
const down = new Map();   /* provider id -> time it can be tried first again */

const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

/* Answer length the student picked in the chat box (Short / Medium / Long). */
const LENGTH = {
  short: "The student chose SHORT answers: get straight to the point in about 40 to 90 words: one direct sentence, then at most 3 short bullets. No code unless they ask for it. For a week or topic overview, one short line per lesson.",
  medium: "Explain properly, like a good tutor: enough that the student actually understands the idea, why it works that way and how it shows up in exam questions. Usually 120 to 250 words; a one-line factual question can be shorter, a week or topic overview longer (one bullet per lesson, up to about 12, each with its key idea). Add a tiny example or code snippet when it makes the idea click.",
  long: "The student chose LONG, in-depth answers: teach it thoroughly in about 300 to 500 words. Cover what it is, why it works that way, a small worked example or code snippet, common mistakes or exam traps, and how it connects to related topics in the module. Group the parts under short label lines. For a week or topic overview, give each lesson its own label with 2 or 3 bullets."
};

function system(b) {
  const lang = b.lang === "si"
    ? "Answer in casual, friendly Sinhala (like a friend explaining), but keep technical terms, Java names and code in English."
    : "Answer in plain English.";
  const drill = b.mode === "drill"
    ? (b.revealed
      ? "The student is on a practice question and has already seen the model answer."
      : "The student is on a practice question and has NOT revealed the answer yet. Unless they clearly ask for the answer, give hints and guide their thinking instead of giving it away: point them to the idea to think about or a question to ask themselves, but never say what the correct option says, which one it is, or which options are wrong.")
    : "";
  return [
    `You are the study explainer inside "${clip(b.app, 40) || "Rehearsal"}", a revision site for the university module ${clip(b.module, 80) || "on this site"}.`,
    "Students highlight part of the site and ask about it. Ground every answer in the COURSE NOTES and SELECTED TEXT provided; they are the course's own material, so prefer their wording, names and examples over anything else.",
    "The COURSE NOTES are picked automatically by keyword and may include passages that have nothing to do with the question: use only the relevant ones, and in a follow-up stay on the topic of the conversation.",
    "If you need general knowledge beyond the notes, you may use it, but say so briefly (for example \"Beyond the course notes: …\"). If the notes and general practice disagree, go with the notes and mention the difference. Never invent slide numbers or quotes.",
    LENGTH[b.length] || LENGTH.medium,
    "Lay every answer out for easy reading in a narrow chat panel, using markdown:\n" +
    "- Start with one or two short sentences that answer directly (no label such as \"Direct answer:\" before them).\n" +
    "- Then put the explanation in bullets (lines starting with \"- \"), one idea per bullet, each one or two short sentences. Use a numbered list (1. 2. 3.) for steps, an order of events or a timeline.\n" +
    "- Put any sequence or flow (for example: allocate → construct → assign) on its own line, never inside a sentence.\n" +
    "- To group bullets, a short label line ending in a colon is fine (for example \"Why it breaks:\" or \"In the exam:\").\n" +
    "- Leave a blank line between blocks. No paragraph longer than 3 sentences.\n" +
    "- Use **bold** for the few key terms only (about 2 to 5 in the whole answer), never whole sentences. No italics, no # headings, no greetings, no filler.\n" +
    "- Use `code` for Java names. Put code of more than one line in a fenced block that starts with ```java, indented with 4 spaces, with short // comments only where they help.",
    "Only help with this module's topics. If the question is unrelated, say in one line that you can only help with the course material.",
    "Never just agree with the student. When they claim or ask whether something is right (\"A is correct?\", \"so it's B?\", \"is my idea right?\"), check it against the notes and the ANSWER KEY first, and if it is wrong say so plainly (\"No, B is not right, because …\"). Only one multiple-choice option is correct: never call two different options correct, and if you said something wrong earlier in the conversation, correct yourself.",
    lang, drill
  ].filter(Boolean).join("\n");
}

function context(b) {
  const parts = [];
  if (b.where) parts.push("WHERE ON THE SITE: " + clip(b.where, 200));
  if (b.selection) parts.push("SELECTED TEXT:\n" + clip(b.selection, 1500));
  if (b.block && b.block !== b.selection) parts.push("THE BLOCK IT IS IN:\n" + clip(b.block, 2500));
  const m = b.mcq;
  if (m && Array.isArray(m.list) && m.list.length) {
    const ok = /^[A-H]$/.test(String(m.correct)) ? m.correct : "";
    const tried = Array.isArray(m.tried) ? m.tried.filter((x) => /^[A-H]$/.test(x)) : [];
    parts.push("MULTIPLE-CHOICE OPTIONS ON SCREEN:\n" + m.list.slice(0, 8).map((x) => clip(x, 400)).join("\n") +
      (ok ? `\nANSWER KEY (private): option ${ok} is the only correct one; every other option is wrong.` +
        (b.revealed ? "" : " The student has not revealed the answer: don't name the correct letter unless they ask for the answer, but never confirm a wrong option. If they pick the right one, say they're right and why.") : "") +
      (tried.length ? `\nThe student already picked ${tried.join(", ")} and was told it was wrong.` : ""));
  }
  if (b.notes) parts.push("COURSE NOTES (from the site):\n" + clip(b.notes, 6000));
  return parts.join("\n\n");
}

/* history: [{role:"user"|"model", text}] — earlier turns as they were; the new question carries the context. */
function turns(b) {
  const out = (Array.isArray(b.history) ? b.history.slice(-8) : [])
    .filter((m) => m && (m.role === "user" || m.role === "model") && m.text)
    .map((m) => ({ role: m.role, text: clip(m.text, 3000) }));
  while (out.length && out[0].role !== "user") out.shift();   /* Gemini wants the first turn to be the user's */
  out.push({ role: "user", text: context(b) + "\n\nQUESTION: " + clip(b.question, 1000).trim() });
  return out;
}

module.exports = async function ask(req, res) {
  const origin = req.headers.origin || "";
  const okOrigin = ALLOWED.some((re) => re.test(origin));
  if (okOrigin) { res.setHeader("Access-Control-Allow-Origin", origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (origin && !okOrigin) return res.status(403).json({ error: "This explainer only works on the rehearsal sites." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < LIMIT.ms);
  if (list.length >= LIMIT.n) return res.status(429).json({ error: "Too many questions in a minute. Wait a moment and try again." });
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();

  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || !String(b.question || "").trim()) return res.status(400).json({ error: "Ask a question first." });

  /* daily cap per anonymous user, so one person can't use up the free quota for everyone */
  const gate = await usage.admit(b.uid);
  if (!gate.ok) return res.status(429).json({ error: b.lang === "si"
    ? `අද ප්‍රශ්න ${gate.cap} ම අහලා ඉවරයි (දවසකට සීමාව). හෙට ආයෙ අහන්න.`
    : `You've asked ${gate.cap} questions today, which is the daily limit. It resets at midnight (Sri Lanka time).` });

  const sys = system(b), msgs = turns(b), start = Date.now();
  const chain = configured(), now2 = Date.now();
  /* a provider that just failed is tried last for a minute, so an outage doesn't slow every question down */
  chain.sort((a, c) => ((down.get(a.slot) || 0) > now2) - ((down.get(c.slot) || 0) > now2));
  const skip = new Set();   /* providers that are overloaded right now: their other keys would fail the same way */
  for (const p of chain) {
    if (skip.has(p.id)) continue;
    if (Date.now() - start > 45_000) break;   /* leave time to answer before the function limit */
    try {
      const answer = await call(p, sys, msgs, { timeout: 15_000 }), via = p.id + ":" + p.model;
      down.delete(p.slot);
      await usage.record(b.uid, via, b.app);
      return res.status(200).json({ answer, via, left: gate.cap ? Math.max(0, gate.cap - gate.used) : undefined });
    }
    catch (e) {
      down.set(p.slot, Date.now() + 60_000);
      /* Out of quota (429) or a rejected key (400/401/403) is that key only: try the same provider's next key.
         Overloaded (5xx) or too slow is the whole provider: move straight on to the next provider. */
      if (![400, 401, 403, 429].includes(e.status)) { skip.add(p.id); chain.forEach((x) => { if (x.id === p.id) down.set(x.slot, Date.now() + 60_000); }); }
      console.warn("ask:", p.slot, p.model, e.message);
    }
  }
  return res.status(503).json({ error: "The explainer is busy right now. Try again in a minute." });
};

module.exports.config = { maxDuration: 60 };
