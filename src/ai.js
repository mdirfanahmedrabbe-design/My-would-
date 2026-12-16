// Free LLM providers — keys live only in this device's localStorage.
export const PROVIDERS = {
  groq: { label: "Groq (ফ্রি, অনেক টোকেন)", model: "openai/gpt-oss-120b", keyUrl: "https://console.groq.com/keys", hint: "gsk_ দিয়ে শুরু" },
  openrouter: { label: "OpenRouter (ফ্রি মডেল)", model: "openrouter/free", keyUrl: "https://openrouter.ai/keys", hint: "sk-or- দিয়ে শুরু" },
  gemini: { label: "Gemini (ফ্রি)", model: "gemini-3.5-flash-lite", keyUrl: "https://aistudio.google.com/apikey", hint: "AIza দিয়ে শুরু" }
};
const LS = "mama.aiSettings";
export function loadAI() {
  try {
    const s = JSON.parse(localStorage.getItem(LS)) || {};
    return { provider: s.provider || "groq", model: s.model || "", keys: s.keys || {}, status: s.status || {} };
  } catch { return { provider: "groq", model: "", keys: {}, status: {} }; }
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

// Try keys in order; 429/error marks that key red and moves to next automatically.
export async function askAI(settings, prompt, onStatus) {
  const provider = settings.provider;
  const model = (settings.model || "").trim() || PROVIDERS[provider].model;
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
  const key = (settings.keys[provider] || [])[index];
  if (!key) return { status: "error", error: "key নেই" };
  try { await callProvider(provider, model, key, "শুধু লিখুন: OK"); return { status: "healthy", error: "" }; }
  catch (e) { return { status: e.status === 429 ? "limited" : "error", error: e.message || "" }; }
}
