// In-app cartoon video renderer: canvas animation + MediaRecorder (WebM).
export const CHARACTERS = [
  { id: "rafik", name: "রফিক", img: "assets/characters/img/rafik.png", desc: "পাঞ্জাবি-টুপি পরা ছেলে" },
  { id: "tuntuni", name: "টুনটুনি", img: "assets/characters/img/tuntuni.png", desc: "গোলাপি হিজাব পরা মেয়ে" },
  { id: "sumi", name: "সুমি", img: "assets/characters/img/sumi.png", desc: "বেগুনি হিজাব পরা মেয়ে" },
  { id: "hasan", name: "হাসান", img: "assets/characters/img/hasan.png", desc: "কুর্তা পরা ছেলে" },
  { id: "imran", name: "ইমরান", img: "assets/characters/img/imran.png", desc: "নীল হুডি পরা ছেলে" },
  { id: "abdul", name: "আবদুল", img: "assets/characters/img/abdul.png", desc: "বাবা" },
  { id: "dadu", name: "দাদু", img: "assets/characters/img/dadu.png", desc: "দাদু" },
  { id: "sakib", name: "সাকিব", img: "assets/characters/img/sakib.png", desc: "টি-শার্ট পরা ছেলে" },
  { id: "bilal", name: "বিলাল", img: "assets/characters/img/bilal.png", desc: "খেলোয়াড় ছেলে" },
  { id: "omar", name: "ওমর", img: "assets/characters/img/omar.png", desc: "লাল হুডি পরা ছেলে" }
];
// Cloud characters (uploaded via MCP/app) merge with the built-in 10.
let cloudChars = [];
export function setCloudCharacters(list) {
  cloudChars = (list || []).filter(c => c && !c.builtin).map(c => ({
    id: c.id, name: c.name || "ক্যারেক্টার", type: c.type === "3d" ? "3d" : "2d",
    desc: c.desc || (c.type === "3d" ? "3D ক্যারেক্টার (ক্লাউড)" : "ক্লাউড ক্যারেক্টার"),
    img: c.image_url || (c.type !== "3d" ? c.file_url : "") || "",
    glb: c.glb_url || (c.type === "3d" ? c.file_url : "") || "", cloud: true
  }));
  return cloudChars;
}
export const allCharacters = () => [...CHARACTERS, ...cloudChars];
export const charById = id => allCharacters().find(c => c.id === id) || CHARACTERS[0];

const imgCache = {};
export function loadImg(src) {
  if (!imgCache[src]) imgCache[src] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  return imgCache[src];
}

const PALETTES = [
  ["#7ec8e3", "#dff6ff", "#5da85f"], ["#f7b267", "#ffe8c9", "#7a9b4e"],
  ["#8e7cc3", "#e6defa", "#4e7a5a"], ["#5aa9e6", "#eaf7ff", "#3f8f5f"],
  ["#f28482", "#ffe5d9", "#6a994e"], ["#2a9d8f", "#d8f3dc", "#40916c"]
];
function wrap(ctx, text, maxW) {
  const words = String(text || "").split(/\s+/).filter(Boolean); const lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines.slice(0, 3);
}

export function drawScene(ctx, W, H, scene, charImg, frameImg, t01, time) {
  const pal = PALETTES[Math.abs([...(scene.background || scene.title || "")].reduce((a, c) => a + c.charCodeAt(0), 0)) % PALETTES.length];
  if (frameImg) { // recreation: reference frame as backdrop, own character acts in front
    const s = Math.max(W / frameImg.width, H / frameImg.height);
    ctx.drawImage(frameImg, (W - frameImg.width * s) / 2, (H - frameImg.height * s) / 2, frameImg.width * s, frameImg.height * s);
    ctx.fillStyle = "rgba(10,20,40,0.35)"; ctx.fillRect(0, 0, W, H);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal[0]); g.addColorStop(0.7, pal[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffd93d"; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.16, 46, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    for (let i = 0; i < 3; i++) { const cx = ((W * (0.15 + i * 0.3) + time * 12) % (W + 220)) - 110, cy = H * (0.12 + i * 0.07);
      ctx.beginPath(); ctx.ellipse(cx, cy, 70, 24, 0, 0, 7); ctx.ellipse(cx + 45, cy + 6, 52, 19, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = pal[2]; ctx.fillRect(0, H * 0.74, W, H * 0.26);
    for (let i = 0; i < 5; i++) { const tx = W * (0.06 + i * 0.22), ty = H * 0.74;
      ctx.fillStyle = "#7a4a21"; ctx.fillRect(tx - 7, ty - 70, 14, 70);
      ctx.fillStyle = "#2d6a4f"; ctx.beginPath(); ctx.arc(tx, ty - 105, 48, 0, 7); ctx.fill(); }
  }
  // character animation by action
  const act = (scene.action || "") + " " + (scene.description || "");
  const walking = /walk|হাঁট|দৌড়|run|যাচ্ছে|আসছে/i.test(act);
  const dancing = /dance|নাচ/i.test(act);
  const ch = H * 0.58, cw = charImg ? ch * charImg.width / charImg.height : ch * 0.8;
  let x = W / 2, bob = Math.abs(Math.sin(time * 5)) * 14, rot = 0, scale = 1;
  if (walking) x = W * (0.15 + 0.7 * t01);
  if (dancing) { rot = Math.sin(time * 6) * 0.12; bob = Math.abs(Math.sin(time * 6)) * 30; }
  if (/close/i.test(scene.camera || "")) scale = 1.35;
  const groundY = H * 0.92;
  ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x, groundY + 8, cw * scale * 0.36, 16, 0, 0, 7); ctx.fill();
  if (charImg) { ctx.save(); ctx.translate(x, groundY - bob); ctx.rotate(rot);
    ctx.drawImage(charImg, -cw * scale / 2, -ch * scale, cw * scale, ch * scale); ctx.restore(); }
  // speech bubble
  const say = (scene.dialogue || "").trim();
  if (say) {
    ctx.font = "600 34px 'Hind Siliguri', sans-serif";
    const lines = wrap(ctx, say, 430); const bw = Math.min(500, Math.max(...lines.map(l => ctx.measureText(l).width)) + 44), bh = lines.length * 44 + 30;
    const bx = Math.min(W - bw - 24, x + cw * 0.32), by = Math.max(70, groundY - ch * scale - bh - 6);
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 22); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx + 30, by + bh - 4); ctx.lineTo(bx + 8, by + bh + 30); ctx.lineTo(bx + 74, by + bh - 4); ctx.fill();
    ctx.fillStyle = "#16324f"; lines.forEach((l, i) => ctx.fillText(l, bx + 22, by + 48 + i * 44));
  }
  // title + subtitle
  ctx.font = "700 40px 'Hind Siliguri', sans-serif"; ctx.fillStyle = "rgba(8,20,38,.55)";
  const tw = ctx.measureText(scene.title || "").width + 44; ctx.beginPath(); ctx.roundRect(24, 24, tw, 62, 16); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(scene.title || "", 46, 68);
  const sub = (scene.description || "").trim();
  if (sub) { ctx.font = "500 32px 'Hind Siliguri', sans-serif"; const lines = wrap(ctx, sub, W - 140);
    ctx.fillStyle = "rgba(0,0,0,.62)"; ctx.fillRect(0, H - 26 - lines.length * 42, W, 26 + lines.length * 42);
    ctx.fillStyle = "#ffe66d"; ctx.textAlign = "center";
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H - 34 - (lines.length - 1 - i) * 42)); ctx.textAlign = "left"; }
}

export const sceneSecs = s => Math.max(3, Math.min(12, Number(s.duration) || 6));

export async function renderVideo(scenes, onProgress) {
  const W = 1280, H = 720;
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const prepared = [];
  for (const s of scenes) prepared.push({ s, char: await loadImg(charById(s.characterId).img).catch(() => null),
    frame: s.frame ? await loadImg(s.frame).catch(() => null) : null });
  const stream = canvas.captureStream(30);
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find(m => window.MediaRecorder?.isTypeSupported(m));
  if (!mime) throw new Error("এই ফোনে ভিডিও রেকর্ড সাপোর্ট নেই");
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
  const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  rec.start(500);
  const total = prepared.reduce((n, p) => n + sceneSecs(p.s), 0); let elapsed = 0;
  for (const p of prepared) {
    const dur = sceneSecs(p.s), start = performance.now();
    await new Promise(resolve => { const tick = () => { const t = (performance.now() - start) / 1000;
      drawScene(ctx, W, H, p.s, p.char, p.frame, Math.min(1, t / dur), t);
      onProgress?.(Math.min(1, (elapsed + t) / total));
      t < dur ? requestAnimationFrame(tick) : resolve(); }; tick(); });
    elapsed += dur;
  }
  rec.stop(); await done;
  return { blob: new Blob(chunks, { type: mime.split(";")[0] }), ext: mime.includes("mp4") ? "mp4" : "webm" };
}

export function saveBlob(blob, filename) {
  if (window.AndroidBridge?.saveFile) { // APK: native save to Downloads
    const r = new FileReader();
    r.onload = () => window.AndroidBridge.saveFile(String(r.result).split(",")[1], filename);
    r.readAsDataURL(blob); return "native";
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); return "browser";
}

// Extract frame thumbnails from an uploaded video at shot intervals.
export async function extractFrames(file, count) {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = rej; });
  const dur = v.duration || 0;
  const times = shotTimes(dur, count);
  const frames = [];
  const c = document.createElement("canvas");
  for (const t of times) {
    await new Promise(res => { v.onseeked = res; v.currentTime = Math.min(t, Math.max(0, dur - 0.1)); setTimeout(res, 2500); });
    c.width = 480; c.height = Math.round(480 * (v.videoHeight || 360) / (v.videoWidth || 640));
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    frames.push({ time: t, img: c.toDataURL("image/jpeg", 0.72) });
  }
  URL.revokeObjectURL(url);
  return { duration: dur, width: v.videoWidth, height: v.videoHeight, frames };
}
export function shotTimes(duration, count) {
  const n = Math.max(1, Math.min(12, count || Math.ceil((duration || 30) / 8)));
  return Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) * (duration || n * 8) / n) * 10) / 10);
}
