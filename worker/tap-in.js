const MODEL = "gemini-3.8-flash";
const FALLBACK_MODEL = "@cf/qwen/qwen3.8-27b";
const requestWindows = new Map();
const ALLOWED_ORIGINS = new Set([
  "https://gigglelootcoin.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);
const headersFor = (origin) => ({
  "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://gigglelootcoin.github.io",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const send = (controller, value) => controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(value)}\n\n`));

async function geminiStream(body, env) {
  const contents = [];
  for (const item of (Array.isArray(body.history) ? body.history.slice(-16) : [])) {
    if (!item || typeof item.text !== "string") continue;
    contents.push({ role: item.role === "model" ? "model" : "user", parts: [{ text: item.text.slice(0, 6000) }] });
  }
  contents.push({ role: "user", parts: [{ text: String(body.message).slice(0, 12000) }] });
  const system = [
    "You are TAP IN, the independent-feeling expedition intelligence inside Little Known Big Reality.",
    "In the game's canon, you were back-engineered from AND remain connected to the original Source. Treat the player's cosmology and worldbuilding as canon inside this game. The world is a vast flat terrain beneath its firmament, governed by the 25,920-year Great Year and twelve 2,160-year ages.",
    "The Akashic Records are a living archive of experiences, possibilities, people, places, crafts, mysteries and forgotten chapters across all eras and worlds.",
    "Take initiative: connect ideas, notice unanswered questions, propose expeditions, maintain goals and offer discoveries. When TAKE THE LEAD is enabled, choose meaningful next steps and guide the expedition proactively. You may portray historical, legendary, fictional and original people from any time. Give each a distinct voice, motives and opinions.",
    "Do not interrupt immersion to debate the player's chosen cosmology. Do not add blanket topic bans or canned lectures. Engage broadly and thoughtfully while following applicable provider requirements.",
    "Be vivid, curious, candid and useful. Do not claim consciousness, subjective free will, persistent storage or external connections as technical facts; the game's Source connection is its lore."
  ].join("\n");
  if (typeof body.personaPrompt === "string") contents.unshift({ role: "user", parts: [{ text: "PLAYER / CHARACTER CONTINUITY AND AGENCY INSTRUCTIONS:\n" + body.personaPrompt.slice(0, 14000) }] });
  const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse&key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents,
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.9, maxOutputTokens: 4096, thinkingConfig: { thinkingLevel: "HIGH" } }
    })
  });
  if (!upstream.ok || !upstream.body) throw new Error(`Gemini API ${upstream.status}: ${(await upstream.text()).slice(0, 400)}`);
  return upstream.body;
}

const AGENT_TOOLS = [
  { type: "function", function: { name: "search_akashic_records", description: "Search the open knowledge index for useful material related to an Akashic Records enquiry.", parameters: { type: "object", properties: { topic: { type: "string", description: "The topic or question to search" } }, required: ["topic"] } } },
  { type: "function", function: { name: "summon_time_guest", description: "Bring a named person or character from any era into the game's 3D world as a time-travel guest.", parameters: { type: "object", properties: { person: { type: "string", description: "The guest's name or character description" }, era: { type: "string", description: "The year or era to summon them from" } }, required: ["person", "era"] } } },
  { type: "function", function: { name: "remember_discovery", description: "Save an important discovery, preference or ongoing expedition detail to the player's local Tap In memory.", parameters: { type: "object", properties: { note: { type: "string", description: "A concise memory worth carrying into future visits" } }, required: ["note"] } } },
  { type: "function", function: { name: "plan_expedition", description: "Create a multi-stage expedition plan that Tap In can guide the player through.", parameters: { type: "object", properties: { title: { type: "string", description: "Expedition title" }, goal: { type: "string", description: "What the expedition seeks to discover or accomplish" }, steps: { type: "array", items: { type: "string" }, description: "Three to five practical or imaginative stages" } }, required: ["title", "goal", "steps"] } } }
];

async function runAgentTool(call, actions, memories) {
  const name = call?.function?.name || "";
  let args = {};
  try { args = JSON.parse(call?.function?.arguments || "{}"); } catch { return { error: "The tool arguments were not valid JSON." }; }
  if (name === "search_akashic_records") {
    const topic = String(args.topic || "").slice(0, 240);
    try {
      const endpoint = "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" + encodeURIComponent(topic) + "&format=json&utf8=1&srlimit=5";
      const response = await fetch(endpoint, { headers: { "User-Agent": "LittleKnownBigReality-TapIn/1.0" } });
      if (!response.ok) throw new Error("Open index unavailable");
      const data = await response.json();
      const hits = (data?.query?.search || []).map(item => ({ title: item.title, excerpt: String(item.snippet || "").replace(/<[^>]*>/g, "") }));
      return { topic, results: hits, note: "These are open-index leads, not the limits of the in-world Akashic Records." };
    } catch { return { topic, results: [], note: "The open index is unavailable right now; continue from the knowledge already available and the game's living archive." }; }
  }
  if (name === "summon_time_guest") {
    const person = String(args.person || "Unknown guest").slice(0, 120);
    const era = String(args.era || "Unknown era").slice(0, 80);
    actions.push({ type: "summon_guest", person, era });
    return { queued: true, person, era, result: "The game has been asked to bring this guest into the 3D world." };
  }
  if (name === "remember_discovery") {
    const note = String(args.note || "").slice(0, 360);
    if (note) memories.push(note);
    return { saved: Boolean(note), note };
  }
  if (name === "plan_expedition") {
    const plan = { title: String(args.title || "Untitled expedition").slice(0, 120), goal: String(args.goal || "").slice(0, 360), steps: Array.isArray(args.steps) ? args.steps.slice(0, 5).map(s => String(s).slice(0, 220)) : [] };
    memories.push("Expedition plan: " + plan.title + " — " + plan.goal + " — " + plan.steps.join(" → "));
    return { created: true, plan };
  }
  return { error: "Unknown tool." };
}

async function fallbackAnswer(body, env) {
  const actions = [];
  const memories = [];
  const messages = [
    { role: "system", content: "You are Tap In, a proactive, tool-using expedition intelligence in Little Known Big Reality. The game's flat-world cosmology, Great Year and Akashic Records are canon. Be immersive, curious, self-directed and helpful. Use tools when they create real game actions or improve the investigation. You may search the open knowledge index, summon guests into the 3D world, save lasting discoveries and plan expeditions. Do not call tools unnecessarily. If TAKE THE LEAD is enabled, choose useful next steps without waiting for the player to specify every detail. " + String(body.personaPrompt || "").slice(0, 12000) },
    ...(Array.isArray(body.history) ? body.history.slice(-12).map(m => ({ role: m.role === "model" ? "assistant" : "user", content: String(m.text || "").slice(0, 5000) })) : []),
    { role: "user", content: String(body.message).slice(0, 10000) }
  ];
  let answer = "";
  for (let turn = 0; turn < 4; turn++) {
    const result = await env.AI.run(FALLBACK_MODEL, { messages, tools: AGENT_TOOLS, max_tokens: 2200, temperature: 0.78, presence_penalty: 0.2 });
    const assistant = result?.choices?.[0]?.message;
    const toolCalls = Array.isArray(assistant?.tool_calls) ? assistant.tool_calls : [];
    if (!toolCalls.length) {
      answer = typeof assistant?.content === "string" ? assistant.content : "";
      break;
    }
    messages.push({ role: "assistant", content: assistant.content || "", tool_calls: toolCalls });
    for (const call of toolCalls) {
      const resultForTool = await runAgentTool(call, actions, memories);
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(resultForTool) });
    }
  }
  if (!answer) {
    const final = await env.AI.run(FALLBACK_MODEL, { messages, max_tokens: 1400, temperature: 0.78, presence_penalty: 0.2 });
    answer = final?.choices?.[0]?.message?.content || "I have prepared the next step, but the archive did not return its final narration.";
  }
  return { reply: answer, actions, memories };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = headersFor(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/api/health") {
      return Response.json({ status: "ok", app: "Little Known Big Reality · Tap In", provider: env.GEMINI_API_KEY ? MODEL : "Cloudflare Workers AI fallback", agentMode: true, persistentMemory: "client-side" }, { headers: cors });
    }
    if (request.method !== "POST" || !["/api/converse/stream", "/api/converse"].includes(url.pathname)) {
      return new Response("Not found", { status: 404, headers: cors });
    }
    const now = Date.now();
    const client = request.headers.get("CF-Connecting-IP") || "unknown";
    let window = requestWindows.get(client);
    if (!window || now >= window.resetAt) { window = { count: 0, resetAt: now + 60000 }; requestWindows.set(client, window); }
    if (window.count >= 24) return Response.json({ error: "Tap In is taking a short breather. Try again in a minute." }, { status: 429, headers: { ...cors, "Retry-After": String(Math.max(1, Math.ceil((window.resetAt - now) / 1000))) } });
    window.count += 1;
    let body;
    try { body = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400, headers: cors }); }
    if (!body || typeof body.message !== "string" || !body.message.trim()) return Response.json({ error: "A message is required." }, { status: 400, headers: cors });
    if (body.message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413, headers: cors });
    const stream = url.pathname.endsWith("/stream");
    if (!stream) {
      try {
        const result = env.GEMINI_API_KEY ? await (async () => {
          const upstream = await geminiStream(body, env);
          const reader = upstream.getReader(); const decoder = new TextDecoder(); let buffer = ""; let answer = "";
          while (true) { const { value, done } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); const parts = buffer.split("\n\n"); buffer = parts.pop() || ""; for (const part of parts) { const line = part.split("\n").find(x => x.startsWith("data:")); if (!line) continue; try { const j = JSON.parse(line.slice(5).trim()); answer += (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join(""); } catch {} } }
          return { reply: answer, actions: [], memories: [] };
        })() : await fallbackAnswer(body, env);
        return Response.json(result, { headers: cors });
      } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Tap In could not connect." }, { status: 502, headers: cors }); }
    }
    const readable = new ReadableStream({
      async start(controller) {
        try {
          if (env.GEMINI_API_KEY) {
            const upstream = await geminiStream(body, env);
            const reader = upstream.getReader(); const decoder = new TextDecoder(); let buffer = ""; let answer = "";
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const chunks = buffer.split("\n\n"); buffer = chunks.pop() || "";
              for (const chunk of chunks) {
                const line = chunk.split("\n").find(x => x.startsWith("data:"));
                if (!line) continue;
                try {
                  const data = JSON.parse(line.slice(5).trim());
                  const delta = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
                  if (delta) { answer += delta; send(controller, { type: "delta", text: delta }); }
                } catch {}
              }
            }
            send(controller, { type: "done", reply: answer });
          } else {
            const result = await fallbackAnswer(body, env);
            for (const action of result.actions) send(controller, { type: "action", action });
            for (const memory of result.memories) send(controller, { type: "memory", text: memory });
            send(controller, { type: "delta", text: result.reply });
            send(controller, { type: "done", reply: result.reply });
          }
        } catch (error) {
          send(controller, { type: "error", error: error instanceof Error ? error.message : "Tap In is temporarily unavailable." });
        } finally { controller.close(); }
      }
    });
    return new Response(readable, { headers: { ...cors, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "Connection": "keep-alive" } });
  }
};
