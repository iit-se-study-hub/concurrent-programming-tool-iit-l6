/* The AI providers behind the explainer, tried in order until one answers. Shared by api/ask.js and tools/test-ai.js.
   (Vercel does not turn files starting with "_" into endpoints.)
   Every provider reads its key from an environment variable; one without a key is skipped.
   Per provider you can pin a model with <ID>_MODEL (for example GROQ_MODEL) and change the URL with <ID>_BASE_URL.
   AI_ORDER (comma list of ids) sets the order; tools/test-ai.js tells you what to put there.
   Only strong models are listed: small/"mini"/"lite"/8B-class models get basic facts wrong too often for study use. */

const PROVIDERS = [
  { id: "gemini", name: "Google AI Studio", kind: "gemini", key: "GEMINI_API_KEY",
    models: ["gemini-3.8-flash", "gemini-flash-latest", "gemini-3.7-flash", "gemini-3.5-flash"] },
  { id: "cerebras", name: "Cerebras", base: "https://api.cerebras.ai/v1", key: "CEREBRAS_API_KEY",
    models: ["gpt-oss-120b", "qwen-3.8-27b"] },
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", key: "GROQ_API_KEY",
    models: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b"] },
  { id: "nvidia", name: "NVIDIA", base: "https://integrate.api.nvidia.com/v1", key: "NVIDIA_API_KEY",
    models: ["moonshotai/kimi-k3.1-pro", "mistralai/mistral-large-4-1t-a52b", "nvidia/nemotron-3-ultra-550b-a55b", "stepfun-ai/step-5-preview"] },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", key: "OPENROUTER_API_KEY",
    models: ["baidu/ernie-5.5-flash-preview:free"], freeOnly: true,   /* paid models spend your credits: pin one with OPENROUTER_MODEL to allow it */
    headers: { "HTTP-Referer": "https://concurrentprogramming.vercel.app", "X-Title": "Rehearsal explainer" } },
  { id: "hf", name: "Hugging Face", base: "https://router.huggingface.co/v1", key: "HF_TOKEN",
    models: ["openai/gpt-oss-120b", "deepseek-ai/DeepSeek-V3.1", "Qwen/Qwen3-235B-A22B-Instruct-2507", "moonshotai/Kimi-K2-Instruct-0905"] },
  { id: "longcat", name: "LongCat", base: "https://api.longcat.chat/openai/v1", key: "LONGCAT_API_KEY",
    models: ["LongCat-2.5", "LongCat-2.0", "LongCat-2.5-Preview"] },
  { id: "navy", name: "NavyAI", base: "https://api.navy/v1", key: "NAVY_API_KEY",
    models: ["deepseek-v4-pro", "kimi-k3", "glm-5.3", "gemini-3.8-flash", "gpt-5.6-terra", "grok-4.5", "gpt-oss-120b"] },
  { id: "cheaper", name: "Cheaper inference", base: "https://api.cheaperinference.com/v1", key: "CHEAPER_API_KEY", models: ["deepseek-v3.2", "gemini-3.8-flash", "glm-5.3", "gpt-5.2"] },
  { id: "pollinations", name: "Pollinations", kind: "pollinations", base: "https://text.pollinations.ai/openai", key: "POLLINATIONS_API_KEY", optionalKey: true,
    models: ["openai-fast"] }
];

/* Ranking used by the tester for providers whose model list it reads (and for navy/cheaper, which have no defaults).
   Earlier pattern = preferred. WEAK names are never picked. */
const STRONG = [/gemini-[3-9][\d.]*-flash(?!-lite)|gemini-flash-latest/i, /claude.*(sonnet|opus)/i, /gpt-[56](\.\d)?-?(sol|terra)?$/i,
  /deepseek-v4-pro|deepseek-v[3-9]/i, /kimi-k[3-9]|kimi-k2/i, /glm-5(\.\d)?$/i, /mistral-large-4/i, /nemotron.*ultra/i, /longcat-\d/i,
  /qwen-?3.*(235b|480b)/i, /gpt-oss-120b/i, /step-5/i, /grok-4/i];
const WEAK = /nano|mini|lite|small|tiny|\b[1-9]b\b|-[1-9]b|1[0-4]b|instant|gemma|embed|whisper|tts|guard|vision|image|audio|rerank|moderation|ocr|-vl-|coder-?[0-3]/i;
const rank = (m) => { if (WEAK.test(m)) return -1; const i = STRONG.findIndex((re) => re.test(m)); return i < 0 ? -1 : STRONG.length - i; };

const DEFAULT_ORDER = PROVIDERS.map((p) => p.id);

function configured(env = process.env) {
  const order = String(env.AI_ORDER || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ids = order.length ? order : DEFAULT_ORDER;   /* with AI_ORDER set, only those are used */
  return ids.map((id) => PROVIDERS.find((p) => p.id === id)).filter(Boolean).flatMap((p) => {
    const up = p.id.toUpperCase();
    const base = env[up + "_BASE_URL"] || p.base;
    const model = env[up + "_MODEL"] || p.models[0] || "";
    /* Several keys for one provider: GEMINI_API_KEY, then GEMINI_API_KEY_2 … _9 (or a comma list in GEMINI_API_KEYS).
       Each becomes its own step in the chain, in that order, so when one key hits its quota the next key is tried. */
    const keys = [...new Set([env[p.key], ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => env[p.key + "_" + n]), ...String(env[p.key + "S"] || "").split(",")]
      .map((k) => String(k || "").trim()).filter(Boolean))];
    if (!keys.length) keys.push("");
    return keys.map((key, i) => ({ ...p, apiKey: key, base, model, slot: i ? p.id + "#" + (i + 1) : p.id }));
  }).filter((p) => (p.apiKey || p.optionalKey) && p.model && (p.kind === "gemini" || p.base));
}

/* One call. msgs: [{role:"user"|"model", text}]. Returns the answer text or throws (err.status set for HTTP errors). */
async function call(p, sys, msgs, { timeout = 20000, maxTokens = 2000, model } = {}) {
  model = model || p.model;
  const signal = AbortSignal.timeout(timeout);
  if (p.kind === "gemini") {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": p.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: msgs.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { temperature: 0.3, maxOutputTokens: Math.max(maxTokens, 2048) }
      })
    });
    if (!r.ok) throw httpErr(p, r);
    const j = await r.json();
    const text = (j.candidates?.[0]?.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || "").join("").trim();
    if (!text) throw new Error(p.id + ": empty answer");
    return text;
  }
  const body = {
    model, temperature: 0.3, max_tokens: maxTokens,
    messages: [{ role: "system", content: sys }, ...msgs.map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: m.text }))]
  };
  if (/gpt-oss/.test(model) && (p.id === "groq" || p.id === "cerebras")) body.reasoning_effort = "low";   /* faster, still accurate for explanations */
  const url = p.kind === "pollinations" ? p.base : p.base.replace(/\/$/, "") + "/chat/completions";
  const headers = { "Content-Type": "application/json", ...(p.headers || {}) };
  if (p.apiKey) headers.Authorization = "Bearer " + p.apiKey;
  const r = await fetch(url, { method: "POST", signal, headers, body: JSON.stringify(body) });
  if (!r.ok) throw httpErr(p, r);
  const j = await r.json();
  const text = String(j.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  if (!text) throw new Error(p.id + ": empty answer");
  return text;
}
function httpErr(p, r) { const e = new Error(p.id + ": HTTP " + r.status); e.status = r.status; return e; }

/* The model names a provider offers right now (for the tester). */
async function listModels(p) {
  const signal = AbortSignal.timeout(15000);
  if (p.kind === "gemini") {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { signal, headers: { "x-goog-api-key": p.apiKey } });
    if (!r.ok) throw httpErr(p, r);
    return ((await r.json()).models || []).filter((m) => (m.supportedGenerationMethods || []).includes("generateContent")).map((m) => m.name.replace(/^models\//, ""));
  }
  const url = p.kind === "pollinations" ? "https://text.pollinations.ai/models" : p.base.replace(/\/$/, "") + "/models";
  const r = await fetch(url, { signal, headers: p.apiKey ? { Authorization: "Bearer " + p.apiKey } : {} });
  if (!r.ok) throw httpErr(p, r);
  const j = await r.json();
  const arr = Array.isArray(j) ? j : j.data || j.models || [];
  return arr.map((m) => (typeof m === "string" ? m : m.id || m.name)).filter(Boolean);
}

module.exports = { PROVIDERS, configured, call, listModels, rank };
