// Cloud sync with the mama-cartoon-mcp Worker. Read is public, write needs key.
export const DEFAULT_CLOUD_URL = "https://mama-cartoon-mcp.mdrabbekhan00.workers.dev";
const LS = "mama.cloud";
export function loadCloud() {
  try { const s = JSON.parse(localStorage.getItem(LS)) || {}; return { url: s.url || DEFAULT_CLOUD_URL, key: s.key || "" }; }
  catch { return { url: DEFAULT_CLOUD_URL, key: "" }; }
}
export function saveCloud(s) { localStorage.setItem(LS, JSON.stringify(s)); }
const base = s => String(s.url || "").trim().replace(/\/+$/, "");
export const mcpUrl = s => base(s) + "/mcp";

async function req(s, path, opts = {}) {
  const res = await fetch(base(s) + path, {
    ...opts,
    headers: { "content-type": "application/json", ...(s.key ? { authorization: `Bearer ${s.key}` } : {}), ...(opts.headers || {}) }
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body;
}
export const cloudHealth = s => req(s, "/api/health");
export const cloudState = s => req(s, "/api/state");
export const cloudSetup = (s, password) => req(s, "/api/setup", { method: "POST", body: JSON.stringify({ password }) });
export const cloudGetKey = (s, password, regenerate = false) =>
  req(s, "/api/key", { method: "POST", body: JSON.stringify({ password, regenerate }) });
export const cloudPushProject = (s, project) => req(s, "/api/projects", { method: "POST", body: JSON.stringify(project) });
export const cloudAddCharacter = (s, character) => req(s, "/api/characters", { method: "POST", body: JSON.stringify(character) });
export const cloudDeleteCharacter = (s, id) => req(s, `/api/characters/${encodeURIComponent(id)}`, { method: "DELETE" });

export function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] || "");
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
