import React, { useEffect, useRef, useState } from "react";
import { Boxes, Clapperboard, Cloud, Film, Github, Home, KeyRound, Play, Plus, RefreshCw, Settings, Sparkles, Square, Trash2, Upload, Video, Download, WandSparkles } from "lucide-react";
import { PROVIDERS, loadAI, saveAI, maskKey, askAI, testKey } from "./ai.js";
import { CHARACTERS, allCharacters, setCloudCharacters, charById, loadImg, drawScene, renderVideo, saveBlob, extractFrames, sceneSecs } from "./render.js";
import { loadCloud, saveCloud, mcpUrl, cloudHealth, cloudState, cloudSetup, cloudGetKey, cloudPushProject, cloudAddCharacter, cloudDeleteCharacter, fileToBase64 } from "./cloud.js";
import GlbViewer from "./GlbViewer.jsx";
const REPO_URL = "https://github.com/mdirfanahmedrabbe-design/My-would-";
const nav = [["হোম", Home], ["ক্যারেক্টার", Boxes], ["গল্প→ভিডিও", Sparkles], ["ভিডিও→নতুন ভিডিও", Clapperboard], ["স্টুডিও", Film], ["MCP / ক্লাউড", Cloud], ["AI সেটিংস", Settings]];
const makeId = () => globalThis.crypto?.randomUUID?.() || `m-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export default function App() {
  const [tab, setTabState] = useState("হোম");
  const [scenes, setScenes] = useState(() => load("mama.scenes2", []));
  const [selScene, setSelScene] = useState("");
  const [story, setStory] = useState("");
  const [projectName, setProjectName] = useState(() => load("mama.project", "আমার কার্টুন"));
  const [ai, setAi] = useState(loadAI);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [shots, setShots] = useState([]);
  const [videoInfo, setVideoInfo] = useState(null);
  const [renderPct, setRenderPct] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [cloud, setCloud] = useState(loadCloud);
  const [cloudChars, setCloudChars] = useState([]);
  const [cloudInfo, setCloudInfo] = useState(null);
  const [adminPass, setAdminPass] = useState("");
  const [glbSel, setGlbSel] = useState(null);
  const [upName, setUpName] = useState("");
  const stageRef = useRef(null); const playRef = useRef(0);
  useEffect(() => { saveAI(ai); }, [ai]);
  useEffect(() => { saveCloud(cloud); }, [cloud]);
  useEffect(() => { localStorage.setItem("mama.scenes2", JSON.stringify(scenes.map(({ frame, ...s }) => s))); }, [scenes]);
  useEffect(() => { localStorage.setItem("mama.project", JSON.stringify(projectName)); }, [projectName]);
  const setKeyStatus = (provider, i, status, error) => setAi(p => ({ ...p, status: { ...p.status, [`${provider}:${i}`]: { status, error } } }));

  // Back button: each tab is a history entry, so Android back returns to previous screen.
  const setTab = t => { if (t !== tab) { try { history.pushState({ tab: t }, ""); } catch {} setTabState(t); } };
  useEffect(() => {
    try { history.replaceState({ tab: "হোম" }, ""); } catch {}
    const onPop = e => setTabState(e.state?.tab || "হোম");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const scene = scenes.find(s => s.id === selScene) || scenes[0];
  const updateScene = (id, patch) => setScenes(v => v.map(s => s.id === id ? { ...s, ...patch } : s));
  const addScenes = created => { setScenes(v => [...v, ...created]); setSelScene(created[0]?.id || ""); setTab("স্টুডিও"); };
  const characters = allCharacters();

  async function syncCloud(pullScenes = false, quiet = false) {
    if (!quiet) { setBusy("sync"); setMsg("ক্লাউড থেকে আনছি…"); }
    try {
      const st = await cloudState(cloud);
      setCloudChars(setCloudCharacters(st.characters));
      setCloudInfo({ projects: st.projects || [], current: st.current || null, at: new Date().toLocaleTimeString("bn-BD") });
      const extra = (st.characters || []).filter(c => !c.builtin).length;
      if (pullScenes && st.current?.scenes?.length) {
        setScenes(st.current.scenes); setSelScene(st.current.scenes[0]?.id || "");
        if (st.current.name) setProjectName(st.current.name);
        setMsg(`✅ ক্লাউড থেকে এসেছে: ${extra}টা নতুন ক্যারেক্টার, "${st.current.name}"-এর ${st.current.scenes.length}টা দৃশ্য। স্টুডিওতে দেখুন।`);
      } else if (!quiet) setMsg(`✅ ক্লাউড sync হয়েছে — ক্লাউড ক্যারেক্টার ${extra}টা। Claude দৃশ্য বদলে থাকলে "দৃশ্যসহ আনুন" চাপুন।`);
      return st;
    } catch (e) { if (!quiet) setMsg("ক্লাউডে পৌঁছানো গেল না: " + e.message + " (সার্ভার deploy হলে চলবে)"); return null; }
    finally { if (!quiet) setBusy(""); }
  }
  useEffect(() => { syncCloud(false, true); }, []); // chars auto-sync on open
  async function pushCloud() {
    if (!cloud.key) { setMsg("আগে MCP key বসান (নিচের ঘরে)। key না থাকলে admin password দিয়ে setup করুন।"); return; }
    setBusy("push"); setMsg("ক্লাউডে পাঠাচ্ছি…");
    try {
      const out = await cloudPushProject(cloud, { name: projectName, story, scenes: scenes.map(({ frame, ...x }) => x) });
      setMsg(`✅ ক্লাউডে সেভ হয়েছে: "${out.project.name}" (${out.project.scenes.length}টা দৃশ্য)। এখন Claude MCP দিয়ে এটা সম্পাদনা করতে পারবে।`);
      syncCloud(false, true);
    } catch (e) { setMsg("পাঠানো গেল না: " + e.message); }
    setBusy("");
  }
  async function setupCloud() {
    if (adminPass.length < 6) { setMsg("কমপক্ষে ৬ অক্ষরের admin password দিন।"); return; }
    setBusy("setup");
    try {
      let out;
      try { out = await cloudSetup(cloud, adminPass); }
      catch (e) { if (/setup করা আছে/.test(e.message)) out = await cloudGetKey(cloud, adminPass); else throw e; }
      setCloud(c => ({ ...c, key: out.mcpKey }));
      setMsg("✅ MCP key তৈরি ও সেভ হয়েছে। নিচের Server URL + key Claude-এ বসান।");
    } catch (e) { setMsg("হলো না: " + e.message); }
    setBusy("");
  }
  async function uploadCharacter(file) {
    if (!file) return;
    if (!cloud.key) { setMsg("আগে MCP key বসান, তারপর ক্যারেক্টার আপলোড হবে।"); return; }
    if (file.size > 15 * 1024 * 1024) { setMsg("ফাইল 15MB-র বেশি — ছোট GLB/ছবি দিন।"); return; }
    setBusy("upload"); setMsg("ক্যারেক্টার আপলোড হচ্ছে…");
    try {
      const isGlb = /\.glb$/i.test(file.name);
      const out = await cloudAddCharacter(cloud, { name: upName.trim() || file.name.replace(/\.[^.]+$/, ""), type: isGlb ? "3d" : "2d",
        filename: file.name, content_type: file.type || (isGlb ? "model/gltf-binary" : "image/png"), base64: await fileToBase64(file) });
      setUpName(""); await syncCloud(false, true);
      setMsg(`✅ "${out.character.name}" ক্লাউডে উঠেছে — ক্যারেক্টার লাইব্রেরিতে দেখুন।`);
    } catch (e) { setMsg("আপলোড হয়নি: " + e.message); }
    setBusy("");
  }

  function localStoryboard(text) {
    const chunks = text.split(/(?<=[.!?।])\s+|\n+/).filter(Boolean).slice(0, 12);
    return (chunks.length ? chunks : [text]).map((line, i) => ({ id: makeId(), title: `দৃশ্য ${i + 1}`, description: line.trim(), duration: 6, camera: "Medium shot", action: "হাঁটছে ও কথা বলছে", dialogue: "", background: "গ্রাম", characterId: CHARACTERS[i % CHARACTERS.length].id }));
  }
  async function aiStoryboard() {
    if (!story.trim() || busy) return;
    setBusy("story"); setMsg("AI storyboard বানাচ্ছে…");
    try {
      const out = await askAI(ai, `তুমি কার্টুন storyboard লেখক। গল্প থেকে সর্বোচ্চ ১০টি scene বানাও। শুধু JSON array দাও। প্রতিটি: {"title":"দৃশ্য ১","description":"কী ঘটবে","duration":6,"camera":"Medium shot","action":"চরিত্র কী করবে","dialogue":"বাংলা সংলাপ","background":"জায়গা","character":"রফিক/টুনটুনি/সুমি/হাসান/ইমরান/আবদুল/দাদু/সাকিব/বিলাল/ওমর এর একটি"}। গল্প:\n${story.trim()}`, setKeyStatus);
      const m = out.match(/\[[\s\S]*\]/); const arr = JSON.parse(m[0]);
      addScenes(arr.slice(0, 10).map((x, i) => ({ id: makeId(), title: String(x.title || `দৃশ্য ${i + 1}`), description: String(x.description || ""), duration: Math.max(3, Math.min(12, Number(x.duration) || 6)), camera: String(x.camera || "Medium shot"), action: String(x.action || ""), dialogue: String(x.dialogue || ""), background: String(x.background || ""), characterId: (CHARACTERS.find(c => c.name === x.character) || CHARACTERS[i % 10]).id })));
      setMsg("✅ AI storyboard তৈরি — স্টুডিওতে দেখুন, তারপর ভিডিও তৈরি করুন।");
    } catch (e) { addScenes(localStoryboard(story.trim())); setMsg(`AI ব্যস্ত (${e.message}) — সাধারণভাবে storyboard বানিয়ে দিলাম।`); }
    setBusy("");
  }

  async function onVideo(file) {
    if (!file) return;
    setBusy("video"); setMsg("ভিডিও থেকে দৃশ্যের ছবি বের করছি…"); setShots([]);
    try {
      const info = await extractFrames(file, 0);
      setVideoInfo({ name: file.name, ...info });
      setShots(info.frames);
      setMsg(`✅ ${info.frames.length}টা দৃশ্য পাওয়া গেছে (${Math.round(info.duration)} সেকেন্ড)। এবার "নতুন ভিডিও বানান" চাপুন।`);
    } catch { setMsg("ভিডিওটা পড়া গেল না — MP4/WebM ভিডিও দিন।"); }
    setBusy("");
  }
  async function recreate() {
    if (!shots.length || busy) return;
    setBusy("recreate"); setMsg("AI নতুন ভিডিওর পরিকল্পনা লিখছে…");
    const base = shots.map((f, i) => ({ id: makeId(), title: `দৃশ্য ${i + 1}`, description: `মূল ভিডিওর ${Math.round(f.time)} সেকেন্ডের দৃশ্যের মতো করে নতুন করে বানানো`, duration: Math.max(3, Math.min(10, Math.round((videoInfo?.duration || shots.length * 6) / shots.length))), camera: "Medium shot", action: "হাঁটছে ও কথা বলছে", dialogue: "", background: "মূল ভিডিওর জায়গা", characterId: CHARACTERS[i % 10].id, frame: f.img }));
    try {
      const out = await askAI(ai, `একটা ${Math.round(videoInfo?.duration || 60)} সেকেন্ডের কার্টুন ভিডিওতে ${shots.length}টা দৃশ্য আছে। নিজের ক্যারেক্টার দিয়ে নতুন করে বানানোর জন্য প্রতিটি দৃশ্যের পরিকল্পনা লেখো। শুধু JSON array দাও, ${shots.length}টি item: {"description":"দৃশ্যে কী ঘটবে","action":"চরিত্র কী করবে (হাঁটা/কথা বলা/নাচ)","dialogue":"বাংলা সংলাপ","background":"জায়গা","character":"রফিক/টুনটুনি/সুমি/হাসান/ইমরান/আবদুল/দাদু/সাকিব/বিলাল/ওমর এর একটি"}`, setKeyStatus);
      const arr = JSON.parse(out.match(/\[[\s\S]*\]/)[0]);
      arr.slice(0, base.length).forEach((x, i) => { base[i] = { ...base[i], description: String(x.description || base[i].description), action: String(x.action || base[i].action), dialogue: String(x.dialogue || ""), background: String(x.background || base[i].background), characterId: (CHARACTERS.find(c => c.name === x.character) || CHARACTERS[i % 10]).id }; });
      setMsg("✅ পরিকল্পনা তৈরি — স্টুডিওতে ক্যারেক্টার বদলাতে পারবেন, তারপর ভিডিও তৈরি করুন।");
    } catch (e) { setMsg(`AI ব্যস্ত (${e.message}) — সাধারণ পরিকল্পনায় দৃশ্য সাজিয়ে দিলাম।`); }
    addScenes(base); setBusy("");
  }

  async function playPreview() {
    if (playing) { playRef.current++; setPlaying(false); return; }
    if (!scenes.length) { setMsg("আগে গল্প বা ভিডিও থেকে দৃশ্য বানান।"); return; }
    const token = ++playRef.current; setPlaying(true);
    const canvas = stageRef.current, ctx = canvas.getContext("2d");
    for (const s of scenes) {
      if (playRef.current !== token) break;
      setSelScene(s.id);
      const [char, frame] = await Promise.all([loadImg(charById(s.characterId).img).catch(() => null), s.frame ? loadImg(s.frame).catch(() => null) : null]);
      const dur = sceneSecs(s), start = performance.now();
      await new Promise(res => { const tick = () => { if (playRef.current !== token) return res();
        const t = (performance.now() - start) / 1000;
        drawScene(ctx, canvas.width, canvas.height, s, char, frame, Math.min(1, t / dur), t);
        t < dur ? requestAnimationFrame(tick) : res(); }; tick(); });
    }
    if (playRef.current === token) setPlaying(false);
  }
  // static stage frame for selected scene
  useEffect(() => {
    if (tab !== "স্টুডিও" || playing || !stageRef.current) return;
    const canvas = stageRef.current, ctx = canvas.getContext("2d");
    const s = scene || { title: "দৃশ্য নেই", description: "গল্প বা ভিডিও থেকে দৃশ্য বানান", characterId: "rafik", background: "গ্রাম", action: "", dialogue: "" };
    Promise.all([loadImg(charById(s.characterId).img).catch(() => null), s.frame ? loadImg(s.frame).catch(() => null) : null])
      .then(([char, frame]) => drawScene(ctx, canvas.width, canvas.height, s, char, frame, 0.4, 1.2));
  }, [tab, scene?.id, scene?.characterId, scene?.dialogue, scene?.title, playing]);

  async function makeVideo() {
    if (!scenes.length || renderPct !== null) return;
    setRenderPct(0); setMsg("ভিডিও তৈরি হচ্ছে… অ্যাপ বন্ধ করবেন না।");
    try {
      const { blob, ext } = await renderVideo(scenes, p => setRenderPct(Math.round(p * 100)));
      const name = `${projectName.replace(/[^\w\- ]/g, "").trim() || "mama-cartoon"}.${ext}`;
      const how = saveBlob(blob, name);
      setMsg(how === "native" ? `✅ ভিডিও তৈরি! Downloads ফোল্ডারে সেভ হয়েছে: ${name}` : `✅ ভিডিও তৈরি! ডাউনলোড হয়েছে: ${name}`);
    } catch (e) { setMsg("ভিডিও তৈরি হয়নি: " + e.message); }
    setRenderPct(null);
  }
  function exportProject() {
    saveBlob(new Blob([JSON.stringify({ app: "MAMA Cartoon Studio", version: "1.1.0", projectName, scenes: scenes.map(({ frame, ...s }) => s) }, null, 2)], { type: "application/json" }), "mama-project.json");
    setMsg("✅ Project ফাইল সেভ হয়েছে।");
  }
  async function importProject(file) {
    try { const d = JSON.parse(await file.text()); if (d.app !== "MAMA Cartoon Studio") throw 0;
      setProjectName(d.projectName || projectName); if (Array.isArray(d.scenes)) { setScenes(d.scenes); setSelScene(d.scenes[0]?.id || ""); }
      setMsg("✅ Project খোলা হয়েছে।"); } catch { setMsg("এই ফাইলটা MAMA project নয়।"); }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandMark">M</div><div><b>MAMA</b><small> CARTOON STUDIO</small></div></div>
      <div className="workspace">সম্পূর্ণ ফ্রি <span>v1.1</span></div>
      <nav>{nav.map(([name, Icon]) => <button key={name} className={tab === name ? "nav active" : "nav"} onClick={() => setTab(name)}><Icon size={17} />{name}</button>)}</nav>
      <div className="sideBottom"><Sparkles size={17} /><span>Free AI চালু<br /><small>key ছাড়াই চলবে</small></span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">MAMA CARTOON STUDIO</span><h1>{tab}</h1></div>
        <div className="topRight"><a className="repoBtn" href={REPO_URL} target="_blank" rel="noreferrer"><Github size={15} /> GitHub Repo</a><span className="statusDot" />Free AI চালু</div></header>
      {msg && <div className="lockNote" style={{ marginBottom: 14 }}>{msg}</div>}

      {tab === "হোম" && <>
        <section className="hero"><div><span className="pill"><Sparkles size={13} /> সম্পূর্ণ ফ্রি · key লাগবে না</span>
          <h2>আপনার গল্প।<br /><em>আপনার ক্যারেক্টার।</em><br />আপনার কার্টুন।</h2>
          <p>গল্প লিখুন অথবা ভিডিও আপলোড করুন — আপনার নিজের ক্যারেক্টার দিয়ে নতুন কার্টুন ভিডিও তৈরি হবে এই অ্যাপেই।</p>
          <div className="buttonRow"><button className="primary big" onClick={() => setTab("গল্প→ভিডিও")}><Sparkles size={18} /> গল্প থেকে ভিডিও</button>
          <button className="secondary big" onClick={() => setTab("ভিডিও→নতুন ভিডিও")}><Clapperboard size={18} /> ভিডিও থেকে নতুন ভিডিও</button></div></div>
          <div className="heroChars">{CHARACTERS.slice(0, 4).map(c => <img key={c.id} src={c.img} alt={c.name} />)}</div></section>
        <section className="stats">
          <div className="stat"><small>আমার ক্যারেক্টার</small><b>{characters.length} জন</b></div>
          <div className="stat"><small>তৈরি দৃশ্য</small><b>{scenes.length} টা</b></div>
          <div className="stat"><small>AI</small><b>ফ্রি, key ছাড়া</b></div>
          <div className="stat"><small>ভিডিও</small><b>অ্যাপেই তৈরি</b></div>
        </section>
        <div className="charGrid">{characters.map(c => <button key={c.id} className="charCard" onClick={() => setTab("ক্যারেক্টার")}>{c.img ? <img src={c.img} alt={c.name} /> : <span className="charEmoji">🧊</span>}<b>{c.name}</b><small>{c.type === "3d" ? "3D · " : ""}{c.desc}</small></button>)}</div>
      </>}

      {tab === "ক্যারেক্টার" && <section className="panel"><span className="eyebrow">আমার ক্যারেক্টার</span><h2>ক্যারেক্টার লাইব্রেরি</h2>
        <p className="muted">এরা আপনার নিজের ক্যারেক্টার। স্টুডিওতে প্রতিটি দৃশ্যে পছন্দের ক্যারেক্টার বসাতে পারবেন — হাঁটবে, কথা বলবে, নাচবে।</p>
        <div className="buttonRow" style={{ marginBottom: 12 }}><button className="secondary" disabled={!!busy} onClick={() => syncCloud(false)}><RefreshCw size={16} /> ক্লাউড থেকে ক্যারেক্টার আনুন</button></div>
        <div className="charGrid">{characters.map(c => <div key={c.id} className="charCard">{c.img ? <img src={c.img} alt={c.name} /> : <span className="charEmoji">🧊</span>}<b>{c.name}</b><small>{c.type === "3d" ? "3D ক্যারেক্টার · " : ""}{c.desc}</small>
          {c.glb && <button className="secondary small" onClick={() => setGlbSel(glbSel?.id === c.id ? null : c)}>{glbSel?.id === c.id ? "3D বন্ধ করুন" : "🧊 3D দেখুন"}</button>}
          {c.cloud && cloud.key && <button className="danger small" onClick={async () => { try { await cloudDeleteCharacter(cloud, c.id); setGlbSel(null); syncCloud(false, true); setMsg(`"${c.name}" মুছে গেছে।`); } catch (e) { setMsg("মোছা গেল না: " + e.message); } }}>মুছুন</button>}
        </div>)}</div>
        {glbSel?.glb && <><h3>{glbSel.name} — 3D preview</h3><GlbViewer url={glbSel.glb} name={glbSel.name} /></>}
        <p className="muted">Claude MCP দিয়ে নতুন 3D/2D ক্যারেক্টার বানিয়ে আপলোড করলে এখানেই দেখাবে। "MCP / ক্লাউড" ট্যাব থেকে নিজেও GLB/ছবি আপলোড করতে পারবেন।</p></section>}

      {tab === "গল্প→ভিডিও" && <section className="panel"><span className="eyebrow">গল্প থেকে কার্টুন</span><h2>গল্প লিখুন, ভিডিও বানান</h2>
        <label>আপনার গল্প</label>
        <textarea value={story} onChange={e => setStory(e.target.value)} placeholder="যেমন: রফিক সকালে মাঠে খেলতে গেল। টুনটুনি এসে বলল, আজ আমরা বাগানে ফুল তুলব। তারপর দুজনে বাড়ি ফিরে আম্মুকে ফুল দিল।" />
        <div className="buttonRow" style={{ marginTop: 12 }}>
          <button className="primary big" disabled={!!busy || !story.trim()} onClick={aiStoryboard}><Sparkles size={18} /> {busy === "story" ? "AI বানাচ্ছে…" : "AI দিয়ে দৃশ্য বানান"}</button>
          <button className="secondary big" disabled={!story.trim()} onClick={() => addScenes(localStoryboard(story.trim()))}><WandSparkles size={18} /> সাধারণভাবে দৃশ্য বানান</button>
        </div>
        <p className="muted">দৃশ্য তৈরি হলে স্টুডিওতে যাবে — সেখানে ▶ প্রিভিউ দেখুন, তারপর "ভিডিও তৈরি করুন" চাপলেই ভিডিও ফাইল তৈরি হয়ে Downloads-এ সেভ হবে।</p></section>}

      {tab === "ভিডিও→নতুন ভিডিও" && <section className="panel"><span className="eyebrow">ভিডিও থেকে নতুন ভিডিও</span><h2>ভিডিও আপলোড করুন</h2>
        <p className="muted">ভিডিওর প্রতিটি দৃশ্যের ছবি বের করে, আপনার ক্যারেক্টার দিয়ে সেই দৃশ্যগুলো নতুন করে বানানো হবে।</p>
        <label>ভিডিও বাছুন (MP4 / WebM)</label>
        <input className="projectInput" type="file" accept="video/*" onChange={e => onVideo(e.target.files?.[0])} />
        {videoInfo && <div className="sourceFile"><b>{videoInfo.name}</b><small>{Math.round(videoInfo.duration)} সেকেন্ড · {videoInfo.width}×{videoInfo.height} · {shots.length}টা দৃশ্য</small></div>}
        {shots.length > 0 && <div className="shotGrid">{shots.map((f, i) => <figure key={i}><img src={f.img} alt={`দৃশ্য ${i + 1}`} /><figcaption>দৃশ্য {i + 1} · {Math.round(f.time)}s</figcaption></figure>)}</div>}
        <div className="buttonRow" style={{ marginTop: 14 }}>
          <button className="primary big" disabled={!shots.length || !!busy} onClick={recreate}><Video size={18} /> {busy === "recreate" ? "AI পরিকল্পনা লিখছে…" : "নতুন ভিডিও বানান"}</button>
        </div></section>}

      {tab === "স্টুডিও" && <section className="panel">
        <div className="studioTop"><div><span className="eyebrow">স্টুডিও</span><h2>দৃশ্য সাজান, ভিডিও তৈরি করুন</h2></div>
          <div className="buttonRow">
            <button className="secondary" onClick={exportProject}><Download size={16} /> Project সেভ</button>
            <label className="secondary fileButton"><Upload size={16} /> Project খুলুন<input type="file" accept=".json,application/json" onChange={e => importProject(e.target.files?.[0])} /></label>
          </div></div>
        <label>ভিডিওর নাম</label>
        <input className="projectInput" value={projectName} onChange={e => setProjectName(e.target.value)} />
        <canvas ref={stageRef} className="stage" width={1280} height={720} />
        <div className="buttonRow" style={{ margin: "12px 0" }}>
          <button className="secondary big" onClick={playPreview}>{playing ? <><Square size={18} /> থামান</> : <><Play size={18} /> প্রিভিউ চালান</>}</button>
          <button className="primary big" disabled={!scenes.length || renderPct !== null} onClick={makeVideo}><Video size={18} /> {renderPct !== null ? `ভিডিও তৈরি হচ্ছে… ${renderPct}%` : "🎬 ভিডিও তৈরি করুন"}</button>
        </div>
        {renderPct !== null && <div className="progress"><div style={{ width: renderPct + "%" }} /></div>}
        <div className="sceneLayout">
          <div className="sceneRail">
            <div className="railHead"><b>দৃশ্য ({scenes.length})</b>
              <button className="secondary small" onClick={() => { const x = { id: makeId(), title: `দৃশ্য ${scenes.length + 1}`, description: "", duration: 6, camera: "Medium shot", action: "হাঁটছে ও কথা বলছে", dialogue: "", background: "গ্রাম", characterId: "rafik" }; setScenes(v => [...v, x]); setSelScene(x.id); }}><Plus size={14} /> যোগ করুন</button></div>
            {scenes.map((s, i) => <button key={s.id} className={`sceneCard ${scene?.id === s.id ? "selectedScene" : ""}`} onClick={() => setSelScene(s.id)}>
              {s.frame || charById(s.characterId).img ? <img className="sceneThumb" src={s.frame || charById(s.characterId).img} alt="" /> : <span className="sceneThumb charEmoji">🧊</span>}
              <b>{s.title}</b><small>{charById(s.characterId).name} · {s.duration}s</small></button>)}
            {!scenes.length && <p className="muted">দৃশ্য নেই। "গল্প→ভিডিও" বা "ভিডিও→নতুন ভিডিও" থেকে বানান।</p>}
          </div>
          <div className="sceneEditor">
            {scene ? <>
              <div className="editorHead"><h3>{scene.title}</h3>
                <button className="danger small" onClick={() => { setScenes(v => v.filter(x => x.id !== scene.id)); setSelScene(""); }}><Trash2 size={14} /> মুছুন</button></div>
              <label>এই দৃশ্যে কে থাকবে?</label>
              <div className="charPick">{characters.map(c => <button key={c.id} title={c.name} className={scene.characterId === c.id ? "picked" : ""} onClick={() => updateScene(scene.id, { characterId: c.id })}>{c.img ? <img src={c.img} alt={c.name} /> : <span className="charEmoji">🧊</span>}<small>{c.name}</small></button>)}</div>
              <label>দৃশ্যের নাম</label><input value={scene.title} onChange={e => updateScene(scene.id, { title: e.target.value })} />
              <label>কী ঘটবে</label><textarea value={scene.description} onChange={e => updateScene(scene.id, { description: e.target.value })} />
              <label>সংলাপ (কথার বেলুনে দেখাবে)</label><textarea value={scene.dialogue} onChange={e => updateScene(scene.id, { dialogue: e.target.value })} placeholder="যেমন: আসসালামু আলাইকুম! কেমন আছো?" />
              <div className="editGrid">
                <div><label>সময় (সেকেন্ড)</label><input type="number" min="3" max="12" value={scene.duration} onChange={e => updateScene(scene.id, { duration: Math.max(3, Math.min(12, Number(e.target.value) || 6)) })} /></div>
                <div><label>কী করবে</label><select value={scene.action} onChange={e => updateScene(scene.id, { action: e.target.value })}>
                  {["হাঁটছে ও কথা বলছে", "দাঁড়িয়ে কথা বলছে", "নাচছে", "দৌড়াচ্ছে"].map(x => <option key={x}>{x}</option>)}</select></div>
              </div>
              <label>জায়গা</label><input value={scene.background} onChange={e => updateScene(scene.id, { background: e.target.value })} />
            </> : <div className="empty">একটা দৃশ্য বাছুন।</div>}
          </div>
        </div>
        <div className="timeline"><b>সব দৃশ্য</b><div className="timelineTrack">
          {scenes.map(s => <button key={s.id} onClick={() => setSelScene(s.id)} style={{ flex: Math.max(1, Number(s.duration) || 1) }} className="timelineClip">{s.title}<small>{s.duration}s</small></button>)}
        </div><small className="muted">মোট ভিডিও: {scenes.reduce((n, s) => n + sceneSecs(s), 0)} সেকেন্ড</small></div>
      </section>}

      {tab === "MCP / ক্লাউড" && <section className="panel"><span className="eyebrow">MCP · CLAUDE সংযোগ</span><h2>Claude-কে অ্যাপের সঙ্গে যুক্ত করুন</h2>
        <p className="muted">যুক্ত হলে <b>Claude অ্যাপের সবকিছু সম্পাদনা করতে পারবে</b> — 3D ক্যারেক্টার বানিয়ে ক্যারেক্টার ফাইলে আপলোড, গল্পের দৃশ্য লেখা/বদলানো, সংলাপ ঠিক করা। তারপর এখানে "ক্লাউড থেকে আনুন" চাপলেই অ্যাপে দেখা যাবে।</p>
        <label>MCP Server URL (Claude-এ এটা বসাবেন)</label>
        <div className="buttonRow"><code className="urlBox">{mcpUrl(cloud)}</code>
          <button className="secondary" onClick={() => { navigator.clipboard?.writeText(mcpUrl(cloud)); setMsg("Server URL কপি হয়েছে ✅"); }}>কপি করুন</button></div>
        <label>সার্ভারের ঠিকানা (বদলাতে হলে)</label>
        <input className="projectInput" value={cloud.url} onChange={e => setCloud(c => ({ ...c, url: e.target.value }))} />
        <label>MCP key (Claude-এ Authorization: Bearer হিসেবে বসবে)</label>
        <input className="projectInput" type="password" placeholder="mama_…" value={cloud.key} onChange={e => setCloud(c => ({ ...c, key: e.target.value.trim() }))} />
        <div className="buttonRow">
          <button className="secondary" disabled={!cloud.key} onClick={() => { navigator.clipboard?.writeText(cloud.key); setMsg("MCP key কপি হয়েছে ✅ কাউকে দেবেন না।"); }}>key কপি করুন</button>
          <button className="secondary" disabled={!!busy} onClick={async () => { setBusy("health"); try { const h = await cloudHealth(cloud); setMsg(h.setupDone ? "🟢 সার্ভার চালু, setup করা আছে।" : "🟡 সার্ভার চালু, কিন্তু setup হয়নি — নিচে password দিয়ে setup করুন।"); } catch (e) { setMsg("🔴 সার্ভারে পৌঁছানো যাচ্ছে না: " + e.message); } setBusy(""); }}>সার্ভার পরীক্ষা করুন</button>
        </div>
        <h3>key না থাকলে: admin password দিয়ে তৈরি করুন</h3>
        <p className="muted">প্রথমবার password বসালে MCP key তৈরি হবে। পরে একই password দিলে key আবার দেখাবে। password মনে রাখুন, কাউকে দেবেন না।</p>
        <input className="projectInput" type="password" placeholder="admin password (কমপক্ষে ৬ অক্ষর)" value={adminPass} onChange={e => setAdminPass(e.target.value)} />
        <div className="buttonRow"><button className="primary" disabled={!!busy} onClick={setupCloud}><KeyRound size={16} /> {busy === "setup" ? "তৈরি হচ্ছে…" : "MCP key তৈরি / আনুন"}</button></div>
        <h3>Claude-এ যুক্ত করার ধাপ</h3>
        <ol className="steps">
          <li>ফোন/কম্পিউটারে <b>claude.ai</b> খুলে লগইন করুন</li>
          <li><b>Settings → Connectors → Add custom connector</b></li>
          <li>নাম দিন: <b>MAMA Cartoon Studio</b></li>
          <li>URL-এ উপরের <b>Server URL</b> বসান</li>
          <li>Authorization-এ <b>Bearer</b> বেছে MCP key বসান, তারপর <b>Add</b></li>
          <li>Claude-কে বলুন: <i>"MAMA Cartoon Studio-তে একটা 3D ক্যারেক্টার বানিয়ে আপলোড করো"</i> অথবা <i>"আমার গল্পের দৃশ্যগুলো সাজিয়ে দাও"</i></li>
          <li>শেষ হলে এই অ্যাপে এসে <b>"দৃশ্যসহ ক্লাউড থেকে আনুন"</b> চাপুন</li>
        </ol>
        <h3>ক্লাউড sync</h3>
        <div className="buttonRow">
          <button className="primary big" disabled={!!busy} onClick={() => syncCloud(true)}><RefreshCw size={18} /> {busy === "sync" ? "আনছি…" : "দৃশ্যসহ ক্লাউড থেকে আনুন"}</button>
          <button className="secondary big" disabled={!!busy} onClick={pushCloud}><Upload size={18} /> {busy === "push" ? "পাঠাচ্ছি…" : "আমার দৃশ্য ক্লাউডে পাঠান"}</button>
        </div>
        {cloudInfo && <p className="muted">শেষ sync: {cloudInfo.at} · ক্লাউড ক্যারেক্টার {cloudChars.length}টা · ক্লাউড project {cloudInfo.projects.length}টা{cloudInfo.current ? ` · বর্তমান: "${cloudInfo.current.name}" (${cloudInfo.current.scenes?.length || 0} দৃশ্য)` : ""}</p>}
        <h3>নিজে ক্যারেক্টার আপলোড করুন (GLB / ছবি)</h3>
        <label>ক্যারেক্টারের নাম</label>
        <input className="projectInput" placeholder="যেমন: নতুন হিরো" value={upName} onChange={e => setUpName(e.target.value)} />
        <label>ফাইল বাছুন (.glb অথবা ছবি, সর্বোচ্চ 15MB)</label>
        <input className="projectInput" type="file" accept=".glb,model/gltf-binary,image/*" onChange={e => uploadCharacter(e.target.files?.[0])} />
      </section>}

      {tab === "AI সেটিংস" && <section className="panel"><span className="eyebrow">FREE LLM</span><h2>AI সেটিংস — ফ্রি LLM</h2>
        <p className="muted">✅ <b>ফ্রি AI বাছলে কোনো key লাগবে না</b> — সরাসরি চলবে। বেশি লাগলে Groq/OpenRouter/Gemini-র ফ্রি key বসাতে পারেন — একটার লিমিট শেষ হলে (🔴) অটোমেটিক পরেরটা চলবে, 🟢 = ঠিক আছে।</p>
        <label>কোন AI ব্যবহার করবেন?</label>
        <div className="modeSwitch">{Object.entries(PROVIDERS).map(([id, p]) => <button key={id} className={ai.provider === id ? "modeActive" : ""} onClick={() => setAi(prev => ({ ...prev, provider: id, model: "" }))}>{p.label}</button>)}</div>
        {PROVIDERS[ai.provider].noKey
          ? <p className="muted">🟢 key ছাড়াই চলছে।</p>
          : <p className="muted">ফ্রি key পেতে: <a className="repoLink" href={PROVIDERS[ai.provider].keyUrl} target="_blank" rel="noreferrer">{PROVIDERS[ai.provider].keyUrl}</a> ({PROVIDERS[ai.provider].hint})</p>}
        {!PROVIDERS[ai.provider].noKey && <><label>API key গুলো — প্রতি লাইনে একটা</label>
          <textarea className="keyBox" placeholder="key1&#10;key2" defaultValue={(ai.keys[ai.provider] || []).join("\n")} key={ai.provider}
            onBlur={e => { const ks = [...new Set(e.target.value.split(/[\n,]+/).map(x => x.trim()).filter(Boolean))]; setAi(p => ({ ...p, keys: { ...p.keys, [ai.provider]: ks } })); setMsg(ks.length ? `${ks.length}টা key সেভ হয়েছে ✅` : ""); }} /></>}
        <div className="buttonRow"><button className="primary" disabled={!!busy} onClick={async () => {
          setBusy("test"); const ks = PROVIDERS[ai.provider].noKey ? [""] : (ai.keys[ai.provider] || []); let ok = false;
          for (let i = 0; i < ks.length; i++) { const r = await testKey(ai, ai.provider, i); setKeyStatus(ai.provider, i, r.status, r.error); if (r.status === "healthy") ok = true; }
          setBusy(""); setMsg(ok ? "🟢 AI ঠিক আছে — চলবে।" : "পরীক্ষা শেষ — লাল হলে লিমিট, একটু অপেক্ষা করুন।");
        }}><KeyRound size={16} /> {PROVIDERS[ai.provider].noKey ? "AI পরীক্ষা করুন" : "সব Key পরীক্ষা করুন"}</button></div>
        <div className="keyList">{(ai.keys[ai.provider] || []).map((k, i) => { const st = ai.status[`${ai.provider}:${i}`];
          return <div className="keyRow" key={i}><span className={`keyDot ${st?.status === "healthy" ? "ok" : st ? "bad" : "wait"}`} /><b>Key {i + 1}</b><code>{maskKey(k)}</code>
            <small>{st?.status === "healthy" ? "🟢 ঠিক আছে" : st?.status === "limited" ? "🔴 লিমিট শেষ" : st ? "🔴 error" : "🟡 পরীক্ষা হয়নি"}</small>
            <button className="danger small" onClick={() => setAi(p => ({ ...p, keys: { ...p.keys, [ai.provider]: (p.keys[ai.provider] || []).filter((_, j) => j !== i) } }))}>মুছুন</button></div>; })}</div>
        <h3>GitHub Repo</h3>
        <div className="buttonRow"><a className="primary repoBtn" href={REPO_URL} target="_blank" rel="noreferrer"><Github size={16} /> Repo খুলুন</a>
          <button className="secondary" onClick={() => { navigator.clipboard?.writeText(REPO_URL); setMsg("Repo লিংক কপি হয়েছে ✅"); }}>লিংক কপি করুন</button></div>
        <p className="muted"><code>{REPO_URL}</code></p>
      </section>}
      <footer>MAMA CARTOON STUDIO <span>v1.1 · সম্পূর্ণ ফ্রি · MCP/ক্লাউড · নিজের ক্যারেক্টার · অ্যাপেই ভিডিও তৈরি</span></footer>
    </main>
  </div>;
}
