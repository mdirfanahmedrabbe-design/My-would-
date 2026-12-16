import React, { useEffect, useMemo, useState } from "react";
import { Bot, Boxes, Clapperboard, FolderOpen, Gauge, History, ImagePlus, Play, Plus, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import CharacterViewer from "./components/CharacterViewer.jsx";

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
  ["Overview", Gauge], ["Characters", Boxes], ["Production", Clapperboard],
  ["Agents", Bot], ["Workflows", Workflow], ["History", History]
];

export default function App() {
  const [tab, setTab] = useState("Overview");
  const [characters, setCharacters] = useState(starterCharacters);
  const [jobs, setJobs] = useState([]);
  const [events, setEvents] = useState([]);
  const [story, setStory] = useState("");
  const [apiStatus, setApiStatus] = useState(API ? "Connecting…" : "Demo mode");
  const [selected, setSelected] = useState(starterCharacters[0]);

  useEffect(() => {
    if (!API) return;
    fetch(`${API}/api/health`).then(r => r.json()).then(() => setApiStatus("API connected"))
      .catch(() => setApiStatus("API offline"));
  }, []);

  const log = (message) => setEvents(prev => [{ id: crypto.randomUUID(), message, time: new Date().toLocaleString() }, ...prev].slice(0, 50));

  async function createJob() {
    if (!story.trim()) return;
    const local = { id: crypto.randomUUID(), title: story.trim().slice(0, 70), status: "planned", createdAt: new Date().toISOString() };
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
      <header className="topbar"><div><span className="eyebrow">MAMA / WORKSPACE</span><h1>{tab}</h1></div><div className="topRight"><span className="statusDot"/>{apiStatus}<button className="avatar">MC</button></div></header>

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

      {tab==="Characters" && <section className="contentGrid"><div><div className="sectionHead"><div><span className="eyebrow">ASSET LIBRARY</span><h2>Character identity library</h2></div><button className="primary" onClick={addCharacter}><Plus size={16}/> Add character</button></div><p className="muted">CGTrader reference-এর মতো detailed stylized 3D anime/fantasy look লক্ষ্য। নিচের record-গুলো starter placeholder; প্রকৃত model file যোগ করতে হবে।</p><div className="characterList">{characters.map(c=><button key={c.id} onClick={()=>setSelected(c)} className={`characterRow ${selected.id===c.id?"chosen":""}`}><div className="charThumb"><Boxes/></div><div className="charInfo"><b>{c.name}</b><small>{c.style} · {c.format}</small><small>{c.license}</small></div><span className="tag">{c.status}</span></button>)}</div></div><div className="viewerPanel"><h3>3D Preview</h3><CharacterViewer modelUrl={selected.modelUrl}/><b>{selected.name}</b><small>{selected.id}</small><p className="muted">GLB/GLTF ফাইল public/assets/characters-এ রাখুন এবং manifest-এ path দিন।</p><div className="lockNote"><ShieldCheck size={16}/> Character Identity Lock · protected edits need approval</div></div></section>}

      {tab==="Production" && <section className="panel"><span className="eyebrow">PRODUCTION INTAKE</span><h2>Start a cartoon workflow</h2><p className="muted">গল্প লিখুন। এই starter এখন job plan ও history রাখে; স্বয়ংক্রিয় render/inference adapter পরে যুক্ত করতে হবে।</p><label>Story / production brief</label><textarea value={story} onChange={e=>setStory(e.target.value)} placeholder="একটি গল্প লিখুন… চরিত্র, স্থান, সংলাপ বা দৃশ্যের ধারণা দিন।"/><div className="formActions"><span className="muted">Workflow: Analyze → Plan → Approve → Execute → QC → Export</span><button className="primary" onClick={createJob}><Workflow size={16}/> Create workflow</button></div><h3>Recent jobs</h3>{jobs.length===0?<p className="empty">এখনো কোনো production job নেই।</p>:jobs.map(j=><div className="jobRow" key={j.id}><div><b>{j.title}</b><small>{j.createdAt}</small></div><span className="tag">{j.status}</span></div>)}</section>}

      {tab==="Agents" && <section className="panel"><span className="eyebrow">AGENT ORCHESTRATOR</span><h2>1,000 specialist profiles</h2><p className="muted">এগুলো logical role/profile; ১০০০টি আলাদা model বা server নয়। কাজ অনুযায়ী profile task queue-তে dispatch হবে।</p><div className="agentGrid">{["Story Analysis","Character Identity","3D Asset Import","Rigging Check","Animation Planning","Facial Acting","Camera & Layout","Environment","Voice & Dialogue","Lip Sync","Timeline Editing","Quality Control","Render & Export","License Compliance"].map((a,i)=><div className="agentCard" key={a}><Bot size={18}/><b>{a} Agent</b><small>Profile {String(i+1).padStart(4,"0")} · Ready for adapter</small></div>)}</div><div className="lockNote"><ShieldCheck size={16}/> Agents can only call allowlisted tools. Destructive edits require approval.</div></section>}

      {tab==="Workflows" && <section className="panel"><span className="eyebrow">AUTOMATION</span><h2>Production workflow</h2><div className="workflow">{["Story / Image / Video input","Analyze & create scene breakdown","Select licensed characters and locations","Generate layout, acting and camera plan","User approval checkpoint","Execute tools and assemble timeline","Quality control and corrections","Render and export"].map((s,i)=><div className="workflowStep" key={s}><span>{String(i+1).padStart(2,"0")}</span><b>{s}</b></div>)}</div></section>}

      {tab==="History" && <section className="panel"><span className="eyebrow">AUDIT TRAIL</span><h2>Work history</h2><p className="muted">Browser session events; backend audit endpoint is available after Worker setup.</p>{events.length===0?<p className="empty">এখনো কোনো event নেই।</p>:events.map(e=><div className="eventRow" key={e.id}><History size={16}/><div><b>{e.message}</b><small>{e.time}</small></div></div>)}</section>}
      <footer> MAMA CARTOON STUDIO <span>Free-first · Local assets · Approval-based agents</span></footer>
    </main>
  </div>;
}

function Pipeline({icon,title,text,onClick}) { return <button className="pipeline" onClick={onClick}><div className="pipelineIcon">{icon}</div><h3>{title}</h3><p>{text}</p><span>Open workflow →</span></button>; }
