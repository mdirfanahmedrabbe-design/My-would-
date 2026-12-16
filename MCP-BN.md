# MCP / ক্লাউড — v1.1

অ্যাপে **MCP / ক্লাউড** ট্যাব যোগ হয়েছে। Claude যুক্ত হলে অ্যাপের সবকিছু
সম্পাদনা করতে পারবে: 3D ক্যারেক্টার বানিয়ে আপলোড, দৃশ্য/সংলাপ সাজানো।

- সার্ভার কোড: `worker/` (Cloudflare Worker `mama-cartoon-mcp`, KV `DATA`)
- Deploy ও endpoint-এর বিস্তারিত: `worker/README-BN.md`
- অ্যাপের ডিফল্ট সার্ভার: `https://mama-cartoon-mcp.mdrabbekhan00.workers.dev`
  (deploy-এর পর URL আলাদা হলে অ্যাপের MCP ট্যাবেই বদলানো যায়)
- MCP endpoint: `/mcp`, Authorization: Bearer MCP key
- প্রথমবার অ্যাপের MCP ট্যাবে admin password দিয়ে key তৈরি হয়; key ফোনেই সেভ থাকে।
