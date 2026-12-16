import React, { useEffect, useMemo, useState } from "react";
import { Bot, Boxes, Clapperboard, FolderOpen, Gauge, History, ImagePlus, Play, Plus, ShieldCheck, Sparkles, Settings, Github, KeyRound, Workflow, Download, Upload, Film, Trash2, Save, WandSparkles } from "lucide-react";
import CharacterViewer from "./components/CharacterViewer.jsx";
import { PROVIDERS, loadAI, saveAI, maskKey, askAI, testKey } from "./ai.js";
const REPO_URL = "https://github.com/mdirfanahmedrabbe-design/My-would-";

const API = import.meta.env.VITE_API_BASE || "";
const coreCast = [
  ["Ayla — Fantasy Heroine","female fantasy hero"],
  ["Zayan — Kingdom Guardian","male warrior guardian"],
  ["Noura — Royal Princess","female royal princess"]
];
const starterCharacters = Array.from({length:40}, (_,i) => {
  const [name,tags] = coreCast[i] || [`MAMA Core Character ${String(i+1).padStart(2,"0")}`,"permanent core cast"];
  return {
    id:`mama-char-${String(i+1).padStart(3,"0")}`,
    name, style:"Stylized 3D Anime / Fantasy",
    status:i<3?"Reference slot":"Reserved slot",
    format:"GLB / FBX / BLEND",
    license:i===0?"Verify source license":"Original or licensed model required",
    modelUrl:"", tags:tags.split(" "), identityLocked:true, version:1
  };
});

const nav = [
  ["Overview", Gauge], ["Characters", Boxes], ["Studio", Film], ["Production", Clapperboard],
  ["Agents", Bot], ["Workflows", Workflow], ["History", History], ["AI সেটিংস", Settings]
];

export default function App() {
  const [tab, setTab] = useState("Overview");
  const [characters, setCharacters] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mama.characters")) || starterCharacters; }
    catch { return starterCharacters; }
  });
  const [jobs, setJobs] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mama.jobs")) || []; }
    catch { return []; }
  });
  const [events, setEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mama.events")) || []; }
    catch { return []; }
  });
  const [story, setStory] = useState("");
  const [sourceVideo, setSourceVideo] = useState(null);
  const [videoInfo, setVideoInfo] = useState(null);
  const [workflowMode, setWorkflowMode] = useState("story-to-video");
  const [scenes, setScenes] = useState(() => { try { return JSON.parse(localStorage.getItem("mama.scenes")) || []; } catch { return []; } });
  const [projectName, setProjectName] = useState("My Cartoon Project");
  const [selectedScene, setSelectedScene] = useState("");
  const [apiStatus, setApiStatus] = useState(API ? "Connecting…" : "Demo mode");
  const [selected, setSelected] = useState(starterCharacters[0]);
  const [ai, setAi] = useState(loadAI);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMsg, setAiMsg] = useState("");
  useEffect(() => { saveAI(ai); }, [ai]);
  const setKeyStatus = (provider, i, status, error) => setAi(prev => ({ ...prev, status: { ...prev.status, [`${provider}:${i}`]: { status, error, at: new Date().toISOString() } } }));

  useEffect(() => {
    let active = true;
    fetch("/assets/characters/manifest.json")
      .then(r => { if (!r.ok) throw new Error("manifest unavailable"); return r.json(); })
      .then(items => {
        if (!active || !Array.isArray(items)) return;
        setCharacters(current => {
          const custom = current.filter(c => c.id?.startsWith("mama-custom-"));
          const fromManifest = items.map(item => ({
            id:item.id, name:item.name, style:item.style || "Stylized 3D",
            status:item.model ? "Model available" : "Needs model",
            format:(item.format || "glb").toUpperCase(),
            license:item.license?.status === "verified" ? "License verified" : "License unverified",
            modelUrl:item.model || "", tags:[item.style || "3D"],
            identityLocked:item.identityLocked !== false, version:item.version || 1
          }));
          return fromManifest.length ? [...custom, ...fromManifest] : current;
        });
      }).catch(() => {});
    if (API) {
      fetch(`${API}/api/health`).then(r => r.json()).then(() => { if(active) setApiStatus("API connected"); })
        .catch(() => { if(active) setApiStatus("API offline"); });
      fetch(`${API}/api/jobs`).then(r => r.json()).then(data => {
        if(active && Array.isArray(data.jobs)) setJobs(current => current.length ? current : data.jobs.map(j => ({
          id:j.id, title:j.title, status:j.status, createdAt:j.created_at
        })));
      }).catch(() => {});
    }
    return () => { active = false; };
  }, []);

  useEffect(() => { localStorage.setItem("mama.characters", JSON.stringify(characters)); }, [characters]);
  useEffect(() => { localStorage.setItem("mama.jobs", JSON.stringify(jobs)); }, [jobs]);
  useEffect(() => { localStorage.setItem("mama.events", JSON.stringify(events)); }, [events]);
  useEffect(() => { localStorage.setItem("mama.scenes", JSON.stringify(scenes)); }, [scenes]);

  const makeId = () => globalThis.crypto?.randomUUID?.() || `mama-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const log = (message) => setEvents(prev => [{ id: makeId(), message, time: new Date().toLocaleString() }, ...prev].slice(0, 50));

  async function createJob() {
    if (!story.trim()) return;
    const local = { id: makeId(), title: story.trim().slice(0, 70), status: "planned", createdAt: new Date().toISOString() };
    setJobs(prev => [local, ...prev]);
    log(`Story workflow planned: ${local.title}`);
    if (API) {
      try {
        const res = await fetch(`${API}/api/jobs`, { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ title:local.title, input:story, type:"story-to-cartoon" }) });
        if (!res.ok) throw new Error("API request failed");
        const data = await res.json();
        setJobs(prev => prev.map(j => j.id === local.id ? { ...j, remoteId:data.id, status:data.status } : j));
        log(`Job saved to D1: ${data.id}`);
      } catch { log("Backend unavailable; job kept in this browser session only."); }
    }
    setStory("");
  }

  function createVideoRecreationPlan() {
    if (!sourceVideo) return;
    const job = { id:makeId(), title:`Video recreation: ${sourceVideo.name}`, status:"plan-only", type:"video-to-video", createdAt:new Date().toISOString(), source:{ name:sourceVideo.name, size:sourceVideo.size, type:sourceVideo.type, duration:videoInfo?.duration || null } };
    setJobs(prev => [job, ...prev]);
    const count = Math.max(1, Math.min(12, Math.ceil((videoInfo?.duration || 60) / 10)));
    const created = Array.from({length:count}, (_,i) => ({ id:makeId(), title:`Recreation shot ${i+1}`, description:`Reference video segment ${i+1}. Exact action and visual details require frame analysis.`, duration:Math.max(5, Math.min(10, Math.round((videoInfo?.duration || count*10)/count))), camera:"Analyze from reference", action:"Pending pose / motion extraction", dialogue:"Pending audio transcription", background:"Pending scene analysis", status:"Needs reference analysis", sourceSegment:i+1 }));
    setScenes(prev => [...prev, ...created]); setSelectedScene(created[0]?.id || ""); setTab("Studio");
    log(`Video recreation plan created for ${sourceVideo.name}; ${count} provisional segments. No video analysis/render was run.`);
  }

  function makeStoryboard() {
    const clean = story.trim(); if (!clean) return;
    const chunks = clean.split(/(?<=[.!?।])\s+|\n+/).filter(Boolean);
    const parts = (chunks.length > 1 ? chunks : [clean]).slice(0, 12);
    const created = parts.map((line, i) => ({ id:makeId(), title:`Scene ${i+1}`, description:line.trim(), duration:8, camera:"Medium shot", action:"Acting and movement to be refined", dialogue:"", background:"Add environment", status:"Draft" }));
    setScenes(prev => [...prev, ...created]); setSelectedScene(created[0]?.id || ""); setTab("Studio");
    log(`${created.length} storyboard scenes created from story.`);
  }

  async function makeStoryboardAI() {
    const clean = story.trim(); if (!clean || aiBusy) return;
    if (!PROVIDERS[ai.provider]?.noKey && !(ai.keys[ai.provider] || []).filter(Boolean).length) { setAiMsg("এই AI-তে key বসানো নেই — AI সেটিংসে ফ্রি AI বাছলে key ছাড়াই চলবে। এখন সাধারণভাবে storyboard বানিয়ে দিলাম।"); makeStoryboard(); return; }
    setAiBusy(true); setAiMsg("AI storyboard বানাচ্ছে…");
    const prompt = `তুমি কার্টুন storyboard লেখক। নিচের গল্প থেকে সর্বোচ্চ ১২টি scene বানাও। শুধু JSON array দাও, অন্য কিছু নয়। প্রতিটি item: {"title":"Scene 1","description":"কী ঘটবে","duration":8,"camera":"Medium shot","action":"চরিত্র কী করবে","dialogue":"সংলাপ (বাংলা)","background":"জায়গা"}। camera অবশ্যই এগুলোর একটি: Wide shot, Medium shot, Close-up, Over-the-shoulder, Tracking shot, Static shot। গল্প:\n${clean}`;
    try {
      const out = await askAI(ai, prompt, setKeyStatus);
      const m = out.match(/\[[\s\S]*\]/); if (!m) throw new Error("JSON পাওয়া যায়নি");
      const arr = JSON.parse(m[0]); if (!Array.isArray(arr) || !arr.length) throw new Error("খালি storyboard");
      const cams = ["Wide shot","Medium shot","Close-up","Over-the-shoulder","Tracking shot","Static shot"];
      const created = arr.slice(0,12).map((x,i) => ({ id:makeId(), title:String(x.title||`Scene ${i+1}`), description:String(x.description||""), duration:Math.max(1,Math.min(300,Number(x.duration)||8)), camera:cams.includes(x.camera)?x.camera:"Medium shot", action:String(x.action||""), dialogue:String(x.dialogue||""), background:String(x.background||""), status:"Draft" }));
      setScenes(prev => [...prev, ...created]); setSelectedScene(created[0]?.id || ""); setTab("Studio");
      setAiMsg(""); log(`AI storyboard: ${created.length} scenes (${ai.provider}).`);
    } catch (e) {
      setAiMsg(`AI কাজ করেনি (${e.message||"error"})। সাধারণভাবে storyboard বানিয়ে দিলাম।`);
      makeStoryboard();
    } finally { setAiBusy(false); }
  }
  function updateScene(id, patch) { setScenes(prev => prev.map(x => x.id === id ? {...x, ...patch} : x)); }
  function exportProject() {
    const payload = { app:"MAMA Cartoon Studio", version:"0.6.0", exportedAt:new Date().toISOString(), projectName, characters, scenes, jobs };
    const blob = new Blob([JSON.stringify(payload,null,2)], {type:"application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${projectName.replace(/[^a-z0-9-_]/gi,"-")}.mama.json`; a.click(); URL.revokeObjectURL(a.href); log("Project JSON exported.");
  }
  async function importProject(file) {
    if (!file) return;
    try { const data = JSON.parse(await file.text()); if (!data || data.app !== "MAMA Cartoon Studio") throw new Error("Invalid project file");
      setProjectName(data.projectName || "Imported Project"); if(Array.isArray(data.scenes)) setScenes(data.scenes); if(Array.isArray(data.jobs)) setJobs(data.jobs); log("Project imported.");
    } catch { alert("এই Project ফাইলটি সঠিক MAMA JSON নয়।"); }
  }

  function addCharacter() {
    const c = { id:`mama-custom-${Date.now()}`, name:"New Character — Rename Me", style:"Stylized 3D Anime", status:"Needs model", format:"GLB / FBX", license:"Record license before production", modelUrl:"", tags:["custom"] };
    setCharacters(prev => [c, ...prev]); setSelected(c); setTab("Characters"); log(`Character record created: ${c.id}`);
  }

  const stats = useMemo(() => [
    ["Character records", characters.length], ["Agent profiles", "1,000 planned"], ["Production jobs", jobs.length], ["Audit events", events.length]
  ], [characters.length, jobs.length, events.length]);

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandMark">M</div><div><b>MAMA</b><small> CARTOON STUDIO</small></div></div>
      <div className="workspace">WORKSPACE <span>FREE EDITION</span></div>
      <nav>{nav.map(([name, Icon]) => <button key={name} className={tab===name?"nav active":"nav"} onClick={()=>setTab(name)}><Icon size={17}/>{name}</button>)}</nav>
      <div className="sideBottom"><ShieldCheck size={17}/><span>Identity Lock enabled<br/><small>Approval required for protected assets</small></span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">MAMA / WORKSPACE</span><h1>{tab}</h1></div><div className="topRight"><a className="repoBtn" href={REPO_URL} target="_blank" rel="noreferrer"><Github size={15}/> GitHub Repo</a><span className="statusDot"/>{apiStatus}<button className="avatar">MC</button></div></header>

      {tab==="Overview" && <>
        <section className="hero"><div><span className="pill"><Sparkles size={13}/> FREE-FIRST PRODUCTION WORKSPACE</span><h2>Your stories.<br/><em>Your characters.</em><br/>Your cartoon universe.</h2><p>একটি জায়গায় চরিত্র, 3D assets, agent workflow এবং production history পরিচালনা করুন।</p><button className="primary" onClick={()=>setTab("Production")}><Play size={16}/> Start a production</button></div><div className="heroArt"><div className="orb">M</div><div className="orbit orbit1"/><div className="orbit orbit2"/><span className="floatTag">3D CHARACTER</span><span className="floatTag second">AI WORKFLOW</span></div></section>
        <section className="stats">{stats.map(([k,v])=><div className="stat" key={k}><small>{k}</small><b>{v}</b></div>)}</section>
        <section className="sectionHead"><div><span className="eyebrow">PRODUCTION SYSTEM</span><h2>Three creation pipelines</h2></div></section>
        <div className="pipelineGrid">
          <Pipeline icon={<ImagePlus/>} title="Image → Character" text="Reference image থেকে character asset workflow শুরু করুন।" onClick={()=>setTab("Characters")}/>
          <Pipeline icon={<Sparkles/>} title="Story → Cartoon" text="গল্পকে scene, shot ও production task-এ ভাগ করুন।" onClick={()=>setTab("Production")}/>
          <Pipeline icon={<Clapperboard/>} title="Video → Recreation" text="অনুমতিপ্রাপ্ত reference video বিশ্লেষণের পরিকল্পনা করুন।" onClick={()=>setTab("Production")}/>
        </div>
      </>}

      {tab==="Characters" && <section className="contentGrid"><div><div className="sectionHead"><div><span className="eyebrow">ASSET LIBRARY</span><h2>Character identity library</h2></div><button className="primary" onClick={addCharacter}><Plus size={16}/> Add character</button></div><p className="muted">এখানে manifest থেকে character record লোড হয়। যেসব রেকর্ডে GLB model নেই, সেগুলো placeholder—প্রকৃত 3D preview-এর জন্য লাইসেন্স যাচাই করা GLB যোগ করতে হবে।</p><div className="characterList">{characters.map(c=><button key={c.id} onClick={()=>setSelected(c)} className={`characterRow ${selected.id===c.id?"chosen":""}`}><div className="charThumb"><Boxes/></div><div className="charInfo"><b>{c.name}</b><small>{c.style} · {c.format}</small><small>{c.license}</small></div><span className="tag">{c.status}</span></button>)}</div></div><div className="viewerPanel"><h3>3D Preview</h3><CharacterViewer modelUrl={selected.modelUrl}/><b>{selected.name}</b><small>{selected.id}</small><p className="muted">GLB/GLTF ফাইল public/assets/characters-এ রাখুন এবং manifest-এ path দিন।</p><div className="lockNote"><ShieldCheck size={16}/> Character Identity Lock · protected edits need approval</div></div></section>}

      {tab==="Production" && <section className="panel"><span className="eyebrow">PRODUCTION INTAKE</span><h2>Two production pipelines</h2><p className="muted">গল্প থেকে নতুন ভিডিও অথবা reference video থেকে আপনার নিজের character দিয়ে recreation-এর পরিকল্পনা তৈরি করুন। এই build-এ intake ও editable plan কাজ করে; AI frame analysis, animation generation ও MP4 rendering-এর backend এখনো সংযুক্ত নয়।</p><div className="modeSwitch"><button className={workflowMode==="story-to-video"?"modeActive":""} onClick={()=>setWorkflowMode("story-to-video")}>Story → Video</button><button className={workflowMode==="video-to-video"?"modeActive":""} onClick={()=>setWorkflowMode("video-to-video")}>Video → Recreation</button></div>{workflowMode==="story-to-video" ? <><label>Story / production brief</label><textarea value={story} onChange={e=>setStory(e.target.value)} placeholder="একটি গল্প লিখুন… চরিত্র, স্থান, সংলাপ বা দৃশ্যের ধারণা দিন।"/><div className="formActions"><span className="muted">Story breakdown → character matching → shots → voice → edit → QC → render</span><div className="buttonRow"><button className="primary" disabled={aiBusy} onClick={makeStoryboardAI}><Sparkles size={16}/> {aiBusy ? "AI বানাচ্ছে…" : "AI দিয়ে Storyboard বানান"}</button><button className="secondary" onClick={makeStoryboard}><WandSparkles size={16}/> Create storyboard</button><button className="secondary" onClick={createJob}><Workflow size={16}/> Save workflow</button></div></div></> : <><label>Reference video (MP4, MOV, WebM)</label><input className="projectInput" type="file" accept="video/mp4,video/quicktime,video/webm,video/*" onChange={e=>{const f=e.target.files?.[0];setSourceVideo(f||null);setVideoInfo(null);if(f){const url=URL.createObjectURL(f);const v=document.createElement("video");v.preload="metadata";v.onloadedmetadata=()=>{setVideoInfo({duration:Number.isFinite(v.duration)?Math.round(v.duration):null,width:v.videoWidth,height:v.videoHeight});URL.revokeObjectURL(url);};v.onerror=()=>URL.revokeObjectURL(url);v.src=url;}}}/>{sourceVideo&&<div className="sourceFile"><b>{sourceVideo.name}</b><small>{(sourceVideo.size/1024/1024).toFixed(1)} MB · {videoInfo?.duration?`${videoInfo.duration}s · ${videoInfo.width}×${videoInfo.height}`:"Reading video metadata…"}</small></div>}<div className="lockNote"><ShieldCheck size={16}/> শুধু নিজের তৈরি অথবা ব্যবহারের অনুমতি থাকা ভিডিও ব্যবহার করুন। Source video এখনো সার্ভারে upload বা AI দিয়ে বিশ্লেষণ করা হচ্ছে না।</div><div className="formActions"><span className="muted">Frame analysis → motion/pose → camera → scene → retarget → review</span><button className="primary" disabled={!sourceVideo} onClick={createVideoRecreationPlan}><Clapperboard size={16}/> Create recreation plan</button></div></>}{aiMsg && <div className="lockNote">{aiMsg}</div>}<h3>Recent jobs</h3>{jobs.length===0?<p className="empty">এখনো কোনো production job নেই।</p>:jobs.map(j=><div className="jobRow" key={j.id}><div><b>{j.title}</b><small>{j.createdAt}</small></div><span className="tag">{j.status}</span></div>)}</section>}

      {tab==="Studio" && <section className="panel studioPanel"><div className="studioTop"><div><span className="eyebrow">SCENE & TIMELINE EDITOR</span><h2>Cartoon Studio</h2><p className="muted">এখানে storyboard scene সম্পাদনা, duration/camera/dialogue নির্ধারণ এবং project JSON export করা যায়। এটি এখনো পূর্ণ ভিডিও রেন্ডারার নয়।</p></div><div className="buttonRow"><button className="secondary" onClick={exportProject}><Download size={16}/> Export project</button><label className="secondary fileButton"><Upload size={16}/> Import project<input type="file" accept=".json,.mama.json,application/json" onChange={e=>importProject(e.target.files?.[0])}/></label></div></div><label>Project name</label><input className="projectInput" value={projectName} onChange={e=>setProjectName(e.target.value)} /><div className="sceneLayout"><div className="sceneRail"><div className="railHead"><b>Scenes ({scenes.length})</b><button className="secondary small" onClick={()=>{const x={id:makeId(),title:`Scene ${scenes.length+1}`,description:"New scene",duration:8,camera:"Medium shot",action:"",dialogue:"",background:"",status:"Draft"};setScenes(v=>[...v,x]);setSelectedScene(x.id);}}>+ Add</button></div>{scenes.map((sc,i)=><button key={sc.id} className={`sceneCard ${selectedScene===sc.id?"selectedScene":""}`} onClick={()=>setSelectedScene(sc.id)}><span>{String(i+1).padStart(2,"0")}</span><b>{sc.title}</b><small>{sc.duration}s · {sc.status}</small></button>)}{!scenes.length&&<p className="muted">Production থেকে গল্প লিখে Create storyboard চাপুন।</p>}</div><div className="sceneEditor">{scenes.find(x=>x.id===selectedScene) ? (()=>{const sc=scenes.find(x=>x.id===selectedScene);return <><div className="editorHead"><h3>{sc.title}</h3><button className="danger small" onClick={()=>{setScenes(v=>v.filter(x=>x.id!==sc.id));setSelectedScene("");}}> <Trash2 size={14}/> Delete</button></div><label>Scene description</label><textarea value={sc.description} onChange={e=>updateScene(sc.id,{description:e.target.value})}/><div className="editGrid"><div><label>Duration (seconds)</label><input type="number" min="1" max="300" value={sc.duration} onChange={e=>updateScene(sc.id,{duration:Math.max(1,Math.min(300,Number(e.target.value)||1))})}/></div><div><label>Camera</label><select value={sc.camera} onChange={e=>updateScene(sc.id,{camera:e.target.value})}>{["Wide shot","Medium shot","Close-up","Over-the-shoulder","Tracking shot","Static shot"].map(x=><option>{x}</option>)}</select></div></div><label>Character action</label><textarea value={sc.action} onChange={e=>updateScene(sc.id,{action:e.target.value})} placeholder="চরিত্র কী করবে?"/><label>Dialogue / Voice script</label><textarea value={sc.dialogue} onChange={e=>updateScene(sc.id,{dialogue:e.target.value})} placeholder="সংলাপ লিখুন…"/><label>Background / Location</label><input value={sc.background} onChange={e=>updateScene(sc.id,{background:e.target.value})}/><label>Status</label><select value={sc.status} onChange={e=>updateScene(sc.id,{status:e.target.value})}>{["Draft","Ready for assets","Ready for animation","Approved"].map(x=><option>{x}</option>)}</select></>})():<div className="empty">সম্পাদনার জন্য একটি Scene নির্বাচন করুন।</div>}</div></div><div className="timeline"><b>Timeline overview</b><div className="timelineTrack">{scenes.map((sc,i)=><button key={sc.id} title={`${sc.title}: ${sc.duration}s`} onClick={()=>setSelectedScene(sc.id)} style={{flex:Math.max(1,Number(sc.duration)||1)}} className="timelineClip">{sc.title}<small>{sc.duration}s</small></button>)}</div><small className="muted">Total planned duration: {scenes.reduce((n,x)=>n+(Number(x.duration)||0),0)} seconds</small></div></section>}

      {tab==="Agents" && <section className="panel"><span className="eyebrow">AGENT ORCHESTRATOR</span><h2>1,000 specialist profiles</h2><p className="muted">এগুলো logical role/profile; ১০০০টি আলাদা model বা server নয়। কাজ অনুযায়ী profile task queue-তে dispatch হবে।</p><div className="agentGrid">{["Story Analysis","Character Identity","3D Asset Import","Rigging Check","Animation Planning","Facial Acting","Camera & Layout","Environment","Voice & Dialogue","Lip Sync","Timeline Editing","Quality Control","Render & Export","License Compliance"].map((a,i)=><div className="agentCard" key={a}><Bot size={18}/><b>{a} Agent</b><small>Profile {String(i+1).padStart(4,"0")} · Ready for adapter</small></div>)}</div><div className="lockNote"><ShieldCheck size={16}/> Agents can only call allowlisted tools. Destructive edits require approval.</div></section>}

      {tab==="Workflows" && <section className="panel"><span className="eyebrow">AUTOMATION</span><h2>Production workflow</h2><div className="workflow">{["Story / Image / Video input","Analyze & create scene breakdown","Select licensed characters and locations","Generate layout, acting and camera plan","User approval checkpoint","Execute tools and assemble timeline","Quality control and corrections","Render and export"].map((s,i)=><div className="workflowStep" key={s}><span>{String(i+1).padStart(2,"0")}</span><b>{s}</b></div>)}</div></section>}

      {tab==="History" && <section className="panel"><span className="eyebrow">AUDIT TRAIL</span><h2>Work history</h2><p className="muted">এই ডিভাইসে localStorage-এ সর্বশেষ ৫০টি event সংরক্ষিত থাকে; Worker সংযুক্ত হলে backend audit endpoint-ও ব্যবহার করা যাবে।</p>{events.length===0?<p className="empty">এখনো কোনো event নেই।</p>:events.map(e=><div className="eventRow" key={e.id}><History size={16}/><div><b>{e.message}</b><small>{e.time}</small></div></div>)}</section>}

      {tab==="AI সেটিংস" && <section className="panel"><span className="eyebrow">FREE LLM</span><h2>AI সেটিংস — ফ্রি LLM</h2>
      <p className="muted">✅ <b>ফ্রি AI বাছলে কোনো key লাগবে না</b> — সরাসরি চলবে, একটা ব্যস্ত হলে অটোমেটিক আরেকটা ফ্রি AI ধরবে। বেশি লাগলে Groq/OpenRouter/Gemini-র ফ্রি key বসাতে পারেন — একটা key-র লিমিট শেষ হলে (🔴 লাল) অটোমেটিক পরের key চলবে, সবুজ 🟢 = ঠিক আছে। Key শুধু এই ফোনেই থাকে।</p>
      <label>কোন AI ব্যবহার করবেন?</label>
      <div className="modeSwitch">{Object.entries(PROVIDERS).map(([id,p])=><button key={id} className={ai.provider===id?"modeActive":""} onClick={()=>setAi(prev=>({...prev,provider:id,model:""}))}>{p.label}</button>)}</div>
      {PROVIDERS[ai.provider].noKey ? <p className="muted">🟢 key ছাড়াই চলছে। Story → Video-তে গল্প লিখে "AI দিয়ে Storyboard বানান" চাপুন। লিমিট এলে ১ মিনিট অপেক্ষা করে আবার চাপুন।</p> : <p className="muted">ফ্রি key পেতে: <a className="repoLink" href={PROVIDERS[ai.provider].keyUrl} target="_blank" rel="noreferrer">{PROVIDERS[ai.provider].keyUrl}</a> ({PROVIDERS[ai.provider].hint})</p>}
      <label>Model (খালি রাখলে {PROVIDERS[ai.provider].model})</label>
      <input className="projectInput" value={ai.model} onChange={e=>setAi(prev=>({...prev,model:e.target.value}))} placeholder={PROVIDERS[ai.provider].model}/>
      {!PROVIDERS[ai.provider].noKey && <><label>API key গুলো বসান — প্রতি লাইনে একটা করে</label>
      <textarea className="keyBox" placeholder="key1&#10;key2&#10;key3" defaultValue={(ai.keys[ai.provider]||[]).join("\n")} key={ai.provider} onBlur={e=>{const ks=[...new Set(e.target.value.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean))];setAi(prev=>({...prev,keys:{...prev.keys,[ai.provider]:ks}}));setAiMsg(ks.length?`${ks.length}টা key সেভ হয়েছে ✅`:"");}}/></>}
      <div className="buttonRow"><button className="primary" disabled={aiBusy} onClick={async()=>{setAiBusy(true);const ks=PROVIDERS[ai.provider].noKey?[""]:(ai.keys[ai.provider]||[]);let ok=false;for(let i=0;i<ks.length;i++){const r=await testKey(ai,ai.provider,i);setKeyStatus(ai.provider,i,r.status,r.error);if(r.status==="healthy")ok=true;}setAiBusy(false);setAiMsg(ok?"🟢 AI ঠিক আছে — চলবে।":"পরীক্ষা শেষ — লাল হলে লিমিট, একটু অপেক্ষা করুন।");}}><KeyRound size={16}/> {PROVIDERS[ai.provider].noKey ? "AI পরীক্ষা করুন" : "সব Key পরীক্ষা করুন"}</button></div>
      {aiMsg && <div className="lockNote">{aiMsg}</div>}
      <div className="keyList">{(ai.keys[ai.provider]||[]).map((k,i)=>{const st=ai.status[`${ai.provider}:${i}`];return <div className="keyRow" key={i}><span className={`keyDot ${st?.status==="healthy"?"ok":st?"bad":"wait"}`}/><b>Key {i+1}</b><code>{maskKey(k)}</code><small>{st?.status==="healthy"?"🟢 ঠিক আছে":st?.status==="limited"?"🔴 লিমিট শেষ":st?"🔴 error":"🟡 পরীক্ষা হয়নি"}{st?.error?` — ${st.error}`:""}</small><button className="danger small" onClick={()=>setAi(prev=>({...prev,keys:{...prev.keys,[ai.provider]:(prev.keys[ai.provider]||[]).filter((_,j)=>j!==i)}}))}>মুছুন</button></div>;})}</div>
      <h3>GitHub Repo</h3>
      <p className="muted">এই অ্যাপের সোর্স কোড এখানে আছে:</p>
      <div className="buttonRow"><a className="primary repoBtn" href={REPO_URL} target="_blank" rel="noreferrer"><Github size={16}/> Repo খুলুন</a><button className="secondary" onClick={()=>{navigator.clipboard?.writeText(REPO_URL);setAiMsg("Repo লিংক কপি হয়েছে ✅");}}>লিংক কপি করুন</button></div>
      <p className="muted"><code>{REPO_URL}</code></p>
      </section>}
      <footer> MAMA CARTOON STUDIO <span>v0.6 · Key ছাড়া ফ্রি LLM + GitHub repo · Local planning workspace · AI/render adapters pending</span></footer>
    </main>
  </div>;
}

function Pipeline({icon,title,text,onClick}) { return <button className="pipeline" onClick={onClick}><div className="pipelineIcon">{icon}</div><h3>{title}</h3><p>{text}</p><span>Open workflow →</span></button>; }
