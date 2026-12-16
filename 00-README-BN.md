# MAMA Cartoon Studio — Free Starter

এই repository হলো MAMA Cartoon Studio-এর **ফ্রি-প্রথম ভিত্তি (starter)**। এটি সম্পূর্ণ AI 3D production suite নয়; বরং GitHub-এ বসিয়ে চালু করার মতো নিরাপদ ভিত্তি, যেখানে 3D viewer, character library metadata, agent command interface, workflow/job history এবং Cloudflare D1 API scaffold আছে।

## বাস্তব সীমাবদ্ধতা
- কোনো পেইড API key বাধ্যতামূলক নয়।
- Cloudflare/GitHub free tier-এর quota ও নীতিমালা পরিবর্তিত হতে পারে; সীমা অতিক্রম করলে খরচ হতে পারে। Dashboard-এ billing/usage alert ও spending limit যাচাই করুন।
- Unlimited AI image/3D/voice generation বা cloud rendering ফ্রি-তে গ্যারান্টি করা যায় না।
- ১০০০টি Agent Profile থাকবে; একসঙ্গে ১০০০টি AI model/server নয়। Worker profile গুলোকে task হিসেবে schedule করবে।
- 3D model-এর license প্রতিটি asset অনুযায়ী যাচাই করতে হবে। “Free” মানেই redistribution বা commercial use অনুমোদিত নয়।

## ১. GitHub-এ বসানোর ক্রম (নম্বর অনুযায়ী)
ZIP extract করে নিচের ক্রমে ফাইলগুলো repository root-এ বসান। ফাইলের আসল নাম পরিবর্তন করবেন না—নম্বরগুলো বসানোর ক্রম বোঝায়।

1. `package.json`
2. `vite.config.js`
3. `index.html`
4. `src/main.jsx`
5. `src/App.jsx`
6. `src/style.css`
7. `src/components/CharacterViewer.jsx`
8. `worker/src/index.js`
9. `worker/wrangler.toml`
10. `worker/schema.sql`
11. `worker/package.json`
12. `worker/tsconfig.json`
13. `.gitignore`
14. `.github/workflows/build.yml`
15. `CHARACTER-ASSET-RULES.md`
16. `AGENT-TOOLS.md`
17. `.env.example`
18. `public/assets/characters/manifest.json`
19. `public/assets/characters/PUT_GLB_MODELS_HERE.txt`
20. `00-README-BN.md`

## ২. লোকালি চালানো
Node.js LTS ইনস্টল করে repository root-এ:
```bash
npm install
npm run dev
```
তারপর Vite দেখানো local URL খুলুন।

## ৩. Cloudflare Worker + D1 API চালু
```bash
cd worker
npm install
npx wrangler login
npx wrangler d1 create mama-studio-db
```
D1 create কমান্ডে যে `database_id` আসবে, `wrangler.toml`-এ `REPLACE_WITH_D1_DATABASE_ID`-এর জায়গায় বসান।
```bash
npx wrangler d1 execute mama-studio-db --file=./schema.sql
npx wrangler dev
```
Deploy:
```bash
npx wrangler deploy
```
Worker URL frontend-এ দিতে root `.env` ফাইল তৈরি করুন:
```env
VITE_API_BASE=https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev
```
তারপর `npm run dev` আবার চালান।

## ৪. GitHub Pages (শুধু frontend preview)
GitHub Actions workflow build করে `dist` artifact তৈরি করে। Pages deploy চালু করতে:
- Repository → Settings → Pages → Build and deployment → Source: GitHub Actions
- Repository → Settings → Secrets and variables → Actions → Variables-এ `VITE_API_BASE` যোগ করুন (Worker deploy করার পরে)।
- `VITE_API_BASE` না দিলে UI demo mode-এ থাকবে; backend persistence কাজ করবে না।

## ৫. Character model যোগ করা
- `.glb`/`.gltf` মডেলগুলো `public/assets/characters/`-এ রাখুন।
- `public/assets/characters/manifest.json`-এ metadata যোগ করুন।
- UI-তে “Add sample character” ডেমো metadata যোগ করে; production-এ API-তে asset upload route, storage এবং license review যোগ করতে হবে।
- বড় FBX/BLEND ফাইল GitHub-এ না রেখে নিজের কম্পিউটারে Blender দিয়ে GLB export করুন; GitHub file size সীমা মাথায় রাখুন।

## ৬. নিরাপত্তা
- কখনো API token বা secret GitHub-এ commit করবেন না।
- Worker API-তে CORS origin নিজের domain-এ সীমাবদ্ধ করুন।
- Public demo-তে rate limiting, authentication ও abuse protection যোগ না করে upload বা expensive job চালু করবেন না।
- Agent command allowlist-এর বাইরে কোনো shell/OS command চালানো যাবে না।
- মূল Character/World asset বদলানোর আগে version snapshot ও user approval নিতে হবে।

## ৭. কী কাজ করে / কী এখনো adapter দরকার
কাজ করে: React UI, 3D GLB viewer, character metadata library, workflow state, agent task planning, audit log API, D1 schema, health endpoint।
Adapter দরকার: বাস্তব AI model inference, image-to-3D, automatic rigging, voice synthesis, phoneme lip-sync, full NLE timeline, distributed render farm, secure file upload/storage, login/authentication।
এসবের জন্য বিনামূল্যের লোকাল সফটওয়্যার বা ব্যবহারকারীর নিজের compute যুক্ত করা যাবে; সবগুলো cloud-এ ফ্রি হবে এমন প্রতিশ্রুতি নেই।
