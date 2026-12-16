# MAMA Cartoon Studio v0.4.0 — Android-friendly source

React + Vite + Three.js ভিত্তিক responsive frontend source। এটি Android browser/WebView-এ চালানোর উপযোগী UI starter; signed Android APK নয়।

## v0.4-এ কী কাজ করে
- Character metadata library এবং GLB/GLTF preview component (মডেল নিজে যোগ করতে হবে)।
- Story → Video: গল্পকে sentence-ভিত্তিক scene cards-এ ভাগ করা; scene description, duration, camera, action, dialogue, background সম্পাদনা; timeline ও JSON project export/import।
- Video → Recreation: reference video নির্বাচন, browser-এ duration/resolution metadata পড়া, provisional editable shot cards বানানো।
- Local project/job/event persistence.
- Agent role profiles ও পূর্ণ বাস্তব pipeline-এর technical specification.

## চালানো
Node.js 20+:
```bash
npm install
npm run dev
npm run build
```

## বর্তমান সীমা — স্পষ্টভাবে
এটি এখনো সম্পূর্ণ AI video maker নয়। Video → Recreation-এ source video server-এ upload বা AI দিয়ে বিশ্লেষণ করা হয় না; provisional shot cards কেবল metadata-ভিত্তিক planning। Story → Video-তেও AI model call হয় না। কোনো real agent execution, motion capture, auto-rigging, character animation, voice generation, phoneme lip-sync, Blender rendering বা MP4 export engine নেই। 40টি character slot metadata placeholder; bundled production-ready GLB model নেই।

## Production-ready করতে যা লাগবে
`AGENT-PIPELINE-BN.md`-এ বিস্তারিত। সংক্ষেপে: authenticated backend, private object storage, durable queue/orchestrator, vision+pose+motion+audio model adapters, licensed GLB rigs, TTS/voice alignment, Blender render workers, FFmpeg, progress events, quota/cost controls, signed downloads এবং Android build/signing/device QA.

## Security
API secrets শুধু server-side environment-এ রাখুন। Public Worker-এ auth, rate limit, strict CORS, input validation, upload scanning এবং per-user storage access control ছাড়া deploy করবেন না।
