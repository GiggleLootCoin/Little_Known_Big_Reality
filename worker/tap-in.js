const MODEL = "gemini-3.8-flash";
const FALLBACK_MODEL = "@cf/qwen/qwen3.8-27b";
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

async function fallbackAnswer(body, env) {
  const messages = [
    { role: "system", content: "You are Tap In, a proactive expedition intelligence in Little Known Big Reality. The game's flat-world cosmology, Great Year and Akashic Records are canon. Be immersive, curious, self-directed and helpful. " + String(body.personaPrompt || "").slice(0, 12000) },
    ...(Array.isArray(body.history) ? body.history.slice(-12).map(m => ({ role: m.role === "model" ? "assistant" : "user", content: String(m.text || "").slice(0, 5000) })) : []),
    { role: "user", content: String(body.message).slice(0, 10000) }
  ];
  const result = await env.AI.run(FALLBACK_MODEL, { messages, max_tokens: 2400, temperature: 0.85, presence_penalty: 0.2 });
  const content = result?.choices?.[0]?.message?.content;\n  return typeof result === "string" ? result : typeof content === "string" ? content : result?.response || result?.output_text || "The archive returned no readable response.";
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
    let body;
    try { body = await request.json(); } catch { return Response.json({ error: "Invalid request body." }, { status: 400, headers: cors }); }
    if (!body || typeof body.message !== "string" || !body.message.trim()) return Response.json({ error: "A message is required." }, { status: 400, headers: cors });
    if (body.message.length > 12000) return Response.json({ error: "Message is too long." }, { status: 413, headers: cors });
    const stream = url.pathname.endsWith("/stream");
    if (!stream) {
      try {
        const reply = env.GEMINI_API_KEY ? await (async () => {
          const upstream = await geminiStream(body, env);
          const reader = upstream.getReader(); const decoder = new TextDecoder(); let buffer = ""; let answer = "";
          while (true) { const { value, done } = await reader.read(); if (done) break; buffer += decoder.decode(value, { stream: true }); const parts = buffer.split("\n\n"); buffer = parts.pop() || ""; for (const part of parts) { const line = part.split("\n").find(x => x.startsWith("data:")); if (!line) continue; try { const j = JSON.parse(line.slice(5).trim()); answer += (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join(""); } catch {} } }
          return answer;
        })() : await fallbackAnswer(body, env);
        return Response.json({ reply }, { headers: cors });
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
            const answer = await fallbackAnswer(body, env);
            send(controller, { type: "delta", text: answer });
            send(controller, { type: "done", reply: answer });
          }
        } catch (error) {
          send(controller, { type: "error", error: error instanceof Error ? error.message : "Tap In is temporarily unavailable." });
        } finally { controller.close(); }
      }
    });
    return new Response(readable, { headers: { ...cors, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "Connection": "keep-alive" } });
  }
};
