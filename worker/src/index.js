const corsHeaders = (origin, allowed) => ({
  "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "null",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
});
const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type":"application/json; charset=utf-8", ...headers }
});
const id = () => crypto.randomUUID();

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "http://localhost:5173").split(",").map(x=>x.trim());
    const headers = corsHeaders(origin, allowed);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/health" && request.method === "GET")
        return json({ ok:true, service:"mama-studio-api", version:"0.1.0" }, 200, headers);

      if (url.pathname === "/api/jobs" && request.method === "POST") {
        const body = await request.json();
        if (!body || typeof body.title !== "string" || typeof body.input !== "string")
          return json({ error:"title and input are required" }, 400, headers);
        if (body.title.length > 120 || body.input.length > 20000)
          return json({ error:"input too large" }, 413, headers);
        const jobId = id();
        const now = new Date().toISOString();
        await env.DB.prepare("INSERT INTO jobs (id,title,input,type,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?)")
          .bind(jobId, body.title, body.input, body.type || "story-to-cartoon", "planned", now, now).run();
        await env.DB.prepare("INSERT INTO audit_events (id,entity_type,entity_id,action,details,created_at) VALUES (?,?,?,?,?,?)")
          .bind(id(),"job",jobId,"job.created",JSON.stringify({title:body.title}),now).run();
        return json({ id:jobId, status:"planned", createdAt:now }, 201, headers);
      }

      if (url.pathname === "/api/jobs" && request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,title,type,status,created_at,updated_at FROM jobs ORDER BY created_at DESC LIMIT 100").all();
        return json({ jobs:result.results || [] }, 200, headers);
      }

      if (url.pathname === "/api/audit" && request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,entity_type,entity_id,action,details,created_at FROM audit_events ORDER BY created_at DESC LIMIT 100").all();
        return json({ events:result.results || [] }, 200, headers);
      }

      if (url.pathname === "/api/characters" && request.method === "GET") {
        const result = await env.DB.prepare("SELECT id,name,style,model_url,license_status,created_at FROM characters ORDER BY created_at DESC LIMIT 200").all();
        return json({ characters:result.results || [] }, 200, headers);
      }

      return json({ error:"Not found" }, 404, headers);
    } catch (error) {
      console.error(error);
      return json({ error:"Internal server error" }, 500, headers);
    }
  }
};
