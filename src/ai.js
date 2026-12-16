// Free LLM providers — keys live only in this device's localStorage.
export const PROVIDERS = {
  free: { label: "ফ্রি AI (key লাগবে না) ✅", model: "meta/muse-ember-1.1:free", noKey: true, keyUrl: "", hint: "কোনো key লাগবে না — সরাসরি চলবে" },
  groq: { label: "Groq (ফ্রি, অনেক টোকেন)", model: "openai/gpt-oss-120b", keyUrl: "https://console.groq.com/keys", hint: "gsk_ দিয়ে শুরু" },
  openrouter: { label: "OpenRouter (ফ্রি মডেল)", model: "openrouter/free", keyUrl: "https://openrouter.ai/keys", hint: "sk-or- দিয়ে শুরু" },
  gemini: { label: "Gemini (ফ্রি)", model: "gemini-3.5-flash-lite", keyUrl: "https://aistudio.google.com/apikey", hint: "AIza দিয়ে শুরু" }
};
const LS = "mama.aiSettings";
export function loadAI() {
  try {
    const s = JSON.parse(localStorage.getItem(LS)) || {};
    const keys = s.keys || {};
    let provider = PROVIDERS[s.provider] ? s.provider : "free";
    // Key ছাড়া চলার জন্য: আগের provider-এ key না থাকলে Pollinations-এ ফিরে যাও
    if (!PROVIDERS[provider].noKey && !(keys[provider] || []).filter(Boolean).length) provider = "free";
    return { provider, model: provider === s.provider ? (s.model || "") : "", keys, status: s.status || {} };
  } catch { return { provider: "free", model: "", keys: {}, status: {} }; }
}
export function saveAI(s) { localStorage.setItem(LS, JSON.stringify(s)); }
export const maskKey = k => k.length > 8 ? `${k.slice(0, 4)}…${k.slice(-4)}` : "••••";

async function callProvider(provider, model, key, prompt) {
  let res, text = "";
  if (provider === "gemini") {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 3000 } })
    });
    const b = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(b?.error?.message || `HTTP ${res.status}`), { status: res.status });
    text = b?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
  } else {
    const url = provider === "groq" ? "https://api.groq.com/openai/v1/chat/completions" : "https://openrouter.ai/api/v1/chat/completions";
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], temperature: 0.4, max_tokens: 3000 })
    });
    const b = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(b?.error?.message || `HTTP ${res.status}`), { status: res.status });
    text = b?.choices?.[0]?.message?.content?.trim();
  }
  if (!text) throw new Error("খালি উত্তর এসেছে");
  return text;
}

// Key ছাড়া ফ্রি AI: একটা ব্যস্ত/লিমিট হলে অটোমেটিক পরেরটা।
const FREE_CHAIN = [
  { url: "https://ai-gateway.kilo.ai/api/v1/chat/completions", model: "meta/muse-ember-1.1:free" },
  { url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions", model: "gpt-oss-120b" },
  { url: "https://text.pollinations.ai/openai", model: "openai-fast" }
];
async function callFree(prompt) {
  let lastErr = null;
  for (const step of FREE_CHAIN) {
    try {
      const res = await fetch(step.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: step.model, messages: [{ role: "user", content: prompt }], temperature: 0.4, max_tokens: 1500 }) });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(b?.error?.message || `HTTP ${res.status}`), { status: res.status });
      const text = b?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error("খালি উত্তর এসেছে");
      return text;
    } catch (e) { lastErr = e; }
  }
  throw Object.assign(new Error("ফ্রি AI এখন ব্যস্ত/লিমিটে আছে। ১ মিনিট অপেক্ষা করে আবার চাপুন।"), { status: lastErr?.status || 429 });
}

// Try keys in order; 429/error marks that key red and moves to next automatically.
export async function askAI(settings, prompt, onStatus) {
  const provider = settings.provider;
  const model = (settings.model || "").trim() || PROVIDERS[provider].model;
  if (PROVIDERS[provider].noKey) return callFree(prompt);
  const keys = (settings.keys[provider] || []).filter(Boolean);
  if (!keys.length) throw new Error("NO_KEYS");
  let lastErr = null;
  for (let i = 0; i < keys.length; i++) {
    try {
      const out = await callProvider(provider, model, keys[i], prompt);
      onStatus?.(provider, i, "healthy", "");
      return out;
    } catch (e) {
      lastErr = e;
      onStatus?.(provider, i, e.status === 429 ? "limited" : "error", e.message || "");
    }
  }
  throw lastErr || new Error("AI_UNAVAILABLE");
}

export async function testKey(settings, provider, index) {
  const model = (settings.model || "").trim() || PROVIDERS[provider].model;
  const key = (settings.keys[provider] || [])[index] || "";
  if (!key && !PROVIDERS[provider].noKey) return { status: "error", error: "key নেই" };
  try { if (PROVIDERS[provider].noKey) await callFree("শুধু লিখুন: OK"); else await callProvider(provider, model, key, "শুধু লিখুন: OK"); return { status: "healthy", error: "" }; }
  catch (e) { return { status: e.status === 429 ? "limited" : "error", error: e.message || "" }; }
}
