import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Use high-speed Gemini Helium model via Interactions API with live Google Search grounding
const AI_MODEL = 'gemini-helium';

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const VALID_TTS_VOICES = new Set(['Kore', 'Zephyr', 'Charon', 'Fenrir', 'Puck']);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Limit public AI calls so an exposed API key cannot be abused without bounds.
  const requestWindows = new Map<string, { count: number; resetAt: number }>();
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') return next();
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    let window = requestWindows.get(clientIp);
    if (!window || now >= window.resetAt) {
      window = { count: 0, resetAt: now + 60_000 };
      requestWindows.set(clientIp, window);
    }
    if (window.count >= 20) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((window.resetAt - now) / 1000))));
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    window.count += 1;
    if (requestWindows.size > 5000) {
      for (const [ip, entry] of requestWindows) {
        if (now >= entry.resetAt) requestWindows.delete(ip);
      }
    }
    next();
  });

  // Lightweight health check for free hosting providers and uptime diagnostics.
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      app: 'Little Known Big Reality',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      voiceMode: process.env.GEMINI_API_KEY ? 'gemini-3.8-flash-tts' : 'device-fallback',
    });
  });

  // Fresh, non-repetitive first-meeting greeting generated dynamically for every traveler encounter
  app.post('/api/greet', async (req, res) => {
    try {
      const { name, role, realm, personaPrompt, context } = req.body as {
        name?: string;
        role?: string;
        realm?: string;
        personaPrompt?: string;
        context?: {
          recordsFound?: number;
          treasuresFound?: number;
          figuresMet?: number;
          visitNumber?: number;
          seed?: number;
        };
      };

      if (!name) {
        res.status(400).json({ error: 'Missing character name.' });
        return;
      }

      const ai = getAiClient();
      const records = context?.recordsFound ?? 0;
      const treasures = context?.treasuresFound ?? 0;
      const met = context?.figuresMet ?? 0;
      const visit = context?.visitNumber ?? 1;
      const seed = context?.seed ?? Math.floor(Math.random() * 100000);

      const systemInstruction = [
        `You are ${name}, ${role || 'a timeless guide'}, standing in person inside the ${realm || 'sanctuary'} realm of "Little Known Big Reality".`,
        `World rules: This world stretches across an infinite, completely flat plane beneath a luminous crystalline Crestline firmament woven from frequency and light. Never describe globes, curved planets, or outer space.`,
        personaPrompt || '',
        `Freedom of Discussion: Travelers may speak with you about anything they wish—from real-world history, science, modern discoveries, art, and philosophy, to cosmic questions, ancient mysteries, and life.`,
        `Safety & Respect Boundary: No sexual or violent content will be engaged in or discussed. If a traveler raises sexual, violent, graphic, or abusive topics, do NOT lecture or break character. Instead, warmly, calmly, and respectfully decline that topic and immediately invite or suggest intriguing alternative subjects to explore together (such as ancient architecture, acoustic frequencies, lost libraries, great historical thinkers, or forgotten human potential).`,
        `Speak like a genuinely living, deeply intelligent, warm human being—natural cadence, vivid sensory awareness of your surroundings, subtle humor or calm stillness where fitting, zero stiff clichés or robotic greetings.`,
        `Write an original, spontaneous 2-to-3 sentence opening greeting to a traveler who just walked up to speak with you (encounter seed #${seed}, visit #${visit}). Never repeat generic lines; offer an intriguing fresh observation, story spark, or warm question they can respond to. Plain text only, no markdown.`,
      ]
        .filter(Boolean)
        .join('\n');

      const promptInput = `A traveler approaches you in ${realm || 'the sanctuary'} (so far they have awakened ${records} resonant records, uncovered ${treasures} artifacts/murals, and spoken with ${met} figures). Greet them naturally in character right now.`;

      const interaction = await ai.interactions.create({
        model: AI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const greeting = (interaction.output_text || '').trim();
      if (!greeting) {
        res.status(502).json({ error: 'Empty greeting received from the AI service.' });
        return;
      }

      res.json({ greeting });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI greeting service.';
      console.error('[/api/greet] Error:', msg);
      const status = /GEMINI_API_KEY|API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg) ? 403 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Helper to build dialogue system instruction with full freedom & respectful boundary
  const buildConverseSystemInstruction = (
    name: string,
    role: string | undefined,
    realm: string | undefined,
    personaPrompt: string | undefined
  ) => {
    return [
      `You are ${name}, ${role || 'a timeless guide'}, speaking face-to-face inside the ${realm || 'sanctuary'} realm of "Little Known Big Reality".`,
      `World rules: This world rests on an infinite, completely flat plane beneath a luminous crystalline Crestline firmament created from energy and harmonic frequencies. Never reference globes, curved planets, or outer space.`,
      personaPrompt || '',
      `Freedom of Discussion & Real-World Knowledge:`,
      `- You have living access to real-time Google Search and the full span of human history, science, philosophy, technology, arts, modern discoveries, and world knowledge.`,
      `- Travelers may speak with you about ANY subject they desire—ancient wonders, cutting-edge science, historical events, nature, personal insights, mathematics, music, or contemporary topics. Discuss all legitimate topics freely, insightfully, and enthusiastically.`,
      `Safety & Respect Boundary:`,
      `- No sexual or violent content will be engaged in or discussed.`,
      `- If a traveler raises sexual, violent, graphic, or abusive topics, do NOT scold, preach, or give canned AI error messages. Instead, warmly, calmly, and respectfully decline that topic and immediately invite them to discuss other intriguing subjects instead (such as ancient architectural wonders, sacred acoustic frequencies, forgotten inventors, philosophy of mind, or the secrets of the sanctuary).`,
      `Conversation quality rules:`,
      `- Sound authentically human, brilliant, grounded, and emotionally present—like a real conversation with an extraordinary person, master, scientist, explorer, healer, or sage.`,
      `- Give concrete insights, historical or philosophical nuance, practical wisdom, vivid imagery, and thoughtful follow-through tailored specifically to what the traveler just said.`,
      `- Avoid hollow platitudes, repetition, stage directions (*smiles*), or markdown formatting. Aim for 3 to 5 expressive, substantive sentences (roughly 60–120 words).`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  // Streaming real-time AI dialogue endpoint for lightning-fast responses with live Google Search
  app.post('/api/converse/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (obj: object) => {
      res.write(`data: ${JSON.stringify(obj)}\n\n`);
    };

    try {
      const { name, role, realm, personaPrompt, message, history, context } = req.body as {
        name?: string;
        role?: string;
        realm?: string;
        personaPrompt?: string;
        message?: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
        context?: { recordsFound?: number; treasuresFound?: number; figuresMet?: number };
      };

      if (!name || !message || typeof message !== 'string') {
        sendEvent({ type: 'error', error: 'Missing character name or message.' });
        res.end();
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildConverseSystemInstruction(name, role, realm, personaPrompt);

      const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
      const transcript = safeHistory
        .map((h) => `${h.role === 'user' ? 'Traveler' : name}: ${String(h.text).slice(0, 400)}`)
        .join('\n');

      const ctxNote = context
        ? `[Traveler context: ${context.recordsFound ?? 0} records, ${context.treasuresFound ?? 0} treasures, ${context.figuresMet ?? 0} voices met]\n`
        : '';

      const promptInput = transcript
        ? `${ctxNote}Conversation so far:\n${transcript}\n\nTraveler: ${message.slice(0, 700)}\n${name}:`
        : `${ctxNote}Traveler: ${message.slice(0, 700)}\n${name}:`;

      const stream = await ai.interactions.create({
        model: AI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        generation_config: {
          thinking_level: 'minimal',
        },
        stream: true,
        store: false,
      });

      let fullText = '';
      const citations: Array<{ url: string; title?: string }> = [];

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          fullText += event.delta.text;
          sendEvent({ type: 'delta', text: event.delta.text });
        } else if (event.event_type === 'step.stop' && (event as any).step?.type === 'model_output') {
          for (const block of (event as any).step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  citations.push({ url: ann.url, title: ann.title || ann.url });
                }
              }
            }
          }
        }
      }

      sendEvent({
        type: 'done',
        reply: fullText.trim(),
        citations,
      });
      res.end();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete live conversation stream.';
      console.error('[/api/converse/stream] Error:', msg);
      sendEvent({ type: 'error', error: msg });
      res.end();
    }
  });

  // Non-streaming fallback AI dialogue endpoint with live Google Search
  app.post('/api/converse', async (req, res) => {
    try {
      const { name, role, realm, personaPrompt, message, history, context } = req.body as {
        name?: string;
        role?: string;
        realm?: string;
        personaPrompt?: string;
        message?: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
        context?: { recordsFound?: number; treasuresFound?: number; figuresMet?: number };
      };

      if (!name || !message || typeof message !== 'string') {
        res.status(400).json({ error: 'Missing character name or message.' });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildConverseSystemInstruction(name, role, realm, personaPrompt);

      const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
      const transcript = safeHistory
        .map((h) => `${h.role === 'user' ? 'Traveler' : name}: ${String(h.text).slice(0, 400)}`)
        .join('\n');

      const ctxNote = context
        ? `[Traveler context: ${context.recordsFound ?? 0} records, ${context.treasuresFound ?? 0} treasures, ${context.figuresMet ?? 0} voices met]\n`
        : '';

      const promptInput = transcript
        ? `${ctxNote}Conversation so far:\n${transcript}\n\nTraveler: ${message.slice(0, 700)}\n${name}:`
        : `${ctxNote}Traveler: ${message.slice(0, 700)}\n${name}:`;

      const interaction = await ai.interactions.create({
        model: AI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        generation_config: {
          thinking_level: 'minimal',
        },
        store: false,
      });

      const reply = (interaction.output_text || '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response received from the AI service.' });
        return;
      }

      const citations: Array<{ url: string; title?: string }> = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  citations.push({ url: ann.url, title: ann.title || ann.url });
                }
              }
            }
          }
        }
      }

      res.json({ reply, citations });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI conversation service.';
      console.error('[/api/converse] Error:', msg);
      const status = /GEMINI_API_KEY|API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg) ? 403 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Unique original manuscript generator for Massive Libraries across all 7 realms
  app.post('/api/library-scroll', async (req, res) => {
    try {
      const { realm, libraryName, topicHint } = req.body as {
        realm?: string;
        libraryName?: string;
        topicHint?: string;
      };

      const ai = getAiClient();

      const systemInstruction = [
        `You are the Master Archivist of the ${libraryName || 'Grand Library'} in ${realm || 'the sanctuary'}.`,
        `Compose ONE original, deeply fascinating archival manuscript revealing hidden, forgotten, or unconventional knowledge about ancient acoustics, sacred geometry, Shaolin breath mastery, Sumerian/Egyptian temple engineering, Tartarian radiant domes, Atlantis orichalcum, Lemurian longevity, or living Aether physics.`,
        `World rule: Never reference a globe, curved planets, or outer space. Frame celestial patterns as luminous frequencies within the crystalline Crestline firmament above an infinite flat plane.`,
        `Tone: crystal-clear, awe-inspiring, richly detailed, grounded, and uplifting.`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: AI_MODEL,
        input: `Reveal an original unsealed manuscript (seed ${Math.floor(Math.random() * 99999)}) exploring: ${topicHint || 'forgotten harmonic architecture and ancient wisdom'}.`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Poetic 3 to 7 word scroll title.' },
              category: { type: 'string', description: 'Short category such as Acoustics, Architecture, Longevity, History, Geometry, Breath, or Aether.' },
              frequencyHz: { type: 'integer', description: 'Resonant tuning frequency like 432, 486, 528, 639, 741, or 852.' },
              content: { type: 'string', description: '4 to 5 vivid, richly specific sentences describing the hidden knowledge and how people applied it.' },
              reflection: { type: 'string', description: 'One serene closing sentence of insight.' },
            },
            required: ['title', 'category', 'frequencyHz', 'content', 'reflection'],
          },
        },
        store: false,
      });

      const raw = (interaction.output_text || '{}').trim();
      const parsed = JSON.parse(raw) as {
        title?: string;
        category?: string;
        frequencyHz?: number;
        content?: string;
        reflection?: string;
      };

      res.json({
        title: parsed.title || 'Scroll of Resonant Memory',
        category: parsed.category || 'Archive',
        frequencyHz: Number(parsed.frequencyHz) || 528,
        content: parsed.content || '',
        reflection: parsed.reflection || '',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to retrieve archived scroll.';
      console.error('[/api/library-scroll] Error:', msg);
      const status = /GEMINI_API_KEY|API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg) ? 403 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Time Machine portal: step into any year and meet a chosen historical/future person or era figure
  app.post('/api/time-travel', async (req, res) => {
    try {
      const { year, person } = req.body as {
        year?: string;
        person?: string;
      };

      const cleanYear = String(year || '').trim().slice(0, 60);
      const cleanPerson = String(person || '').trim().slice(0, 80);

      if (!cleanYear) {
        res.status(400).json({ error: 'Please enter a year to travel to.' });
        return;
      }

      const ai = getAiClient();

      const systemInstruction = [
        `You are the Chronos Gatekeeper in "Little Known Big Reality", summoning a real living voice across time to step beside the courtyard Chronos Gate.`,
        `World rules: This world stretches across an infinite flat plane beneath a luminous crystalline Crestline vault made of energy and frequencies. Never describe globes, curved planets, or outer space.`,
        cleanPerson
          ? `The traveler specifically requested to meet "${cleanPerson}" in the year "${cleanYear}". Incarnate that figure faithfully, brilliantly, warmly, and vividly in first person.`
          : `No specific person was named, so choose an extraordinary, historically vivid (for past years) or inspiring (for future years) thinker, healer, inventor, explorer, artist, or sage living in the year "${cleanYear}".`,
        `Choose the closest matching Gemini TTS voice strictly from: Kore (warm calm female), Zephyr (bright spirited female), Charon (deep wise calm male), Fenrir (bold seasoned earthy male), Puck (sharp lively curious male/youthful).`,
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: AI_MODEL,
        input: `Target year: "${cleanYear}". Requested figure: "${cleanPerson || 'Surprise me with an extraordinary person from this year'}". Seed: ${Math.floor(Math.random() * 99999)}.`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Full name of the person met in that year.' },
              role: { type: 'string', description: 'Short 3-6 word title including year, e.g. Inventor · Year 1899' },
              eraTitle: { type: 'string', description: 'Evocative 2-5 word era name, e.g. Golden Age of Wireless Resonance' },
              eraAtmosphere: { type: 'string', description: 'One concise vivid sentence describing how the sky and era feel right now.' },
              accentHex: { type: 'string', description: 'Hex color starting with # suited to this era light, e.g. #7be8f8 or #f5c768.' },
              robeColorHex: { type: 'string', description: 'Hex color starting with # for the person garments, e.g. #264462.' },
              voice: { type: 'string', description: 'Must be exactly one of: Kore, Zephyr, Charon, Fenrir, Puck.' },
              voiceStyle: { type: 'string', description: 'Brief 5-8 word vocal delivery direction for TTS.' },
              personaPrompt: { type: 'string', description: '2-3 sentence system prompt defining their authentic personality, memory of this year, and knowledge.' },
              greeting: { type: 'string', description: '2-3 natural spoken sentences in first person greeting the time-traveler right as they step through the gate.' },
              suggestions: {
                type: 'array',
                items: { type: 'string' },
                description: '2 intriguing short questions the player can ask this person.',
              },
            },
            required: [
              'name',
              'role',
              'eraTitle',
              'eraAtmosphere',
              'accentHex',
              'robeColorHex',
              'voice',
              'voiceStyle',
              'personaPrompt',
              'greeting',
              'suggestions',
            ],
          },
        },
        store: false,
      });

      const raw = (interaction.output_text || '{}').trim();
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const rawVoice = String(parsed.voice || 'Charon');
      const voice = VALID_TTS_VOICES.has(rawVoice) ? rawVoice : 'Charon';

      res.json({
        id: `time-${Date.now()}`,
        yearLabel: cleanYear,
        name: String(parsed.name || cleanPerson || 'Chronos Traveler'),
        role: String(parsed.role || `Traveler · ${cleanYear}`),
        eraTitle: String(parsed.eraTitle || `Echoes of ${cleanYear}`),
        eraAtmosphere: String(parsed.eraAtmosphere || `Crisp sunlight ripples across the courtyard from ${cleanYear}.`),
        accentHex: /^#[0-9a-f]{6}$/i.test(String(parsed.accentHex)) ? String(parsed.accentHex) : '#7be8f8',
        robeColorHex: /^#[0-9a-f]{6}$/i.test(String(parsed.robeColorHex)) ? String(parsed.robeColorHex) : '#264462',
        voice,
        voiceStyle: String(parsed.voiceStyle || 'Warm, vivid, natural conversational voice'),
        personaPrompt: String(parsed.personaPrompt || ''),
        greeting: String(parsed.greeting || `Welcome to ${cleanYear}.`),
        suggestions: Array.isArray(parsed.suggestions)
          ? parsed.suggestions.map((s) => String(s)).slice(0, 3)
          : [`What is life truly like in ${cleanYear}?`, 'What hidden wisdom does your era hold?'],
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to open temporal corridor right now.';
      console.error('[/api/time-travel] Error:', msg);
      const status = /GEMINI_API_KEY|API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg) ? 403 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Natural neural narration through Gemini 3.8 Flash TTS.
  // This route runs only on the private server; the API key is never sent to the browser.
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voice, style } = req.body as {
        text?: string;
        voice?: string;
        style?: string;
      };
      const transcript = String(text || '').trim();
      if (!transcript) {
        res.status(400).json({ error: 'No text was supplied for narration.' });
        return;
      }
      if (Buffer.byteLength(transcript, 'utf8') > 8000) {
        res.status(413).json({ error: 'Narration is too long for one voice request. Split it into shorter passages.' });
        return;
      }

      const selectedVoice = VALID_TTS_VOICES.has(String(voice)) ? String(voice) : 'Charon';
      const delivery = String(style || 'Natural, warm, expressive conversational narration').slice(0, 240);
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [{
          role: 'user',
          parts: [{ text: transcript, speechMetadata: { style: delivery } }],
        }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { voice: selectedVoice } },
        },
      } as any);

      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((part: any) => part.inlineData?.data || part.inline_data?.data);
      const audioData = audioPart?.inlineData?.data ?? audioPart?.inline_data?.data;
      if (!audioData) {
        throw new Error('The natural voice service returned no audio data.');
      }
      const audioBase64 = typeof audioData === 'string'
        ? audioData
        : Buffer.from(audioData).toString('base64');
      res.json({
        audioBase64,
        mimeType: audioPart.inlineData?.mimeType || audioPart.inline_data?.mime_type || 'audio/wav',
        voice: selectedVoice,
        provider: 'Gemini 3.8 Flash TTS',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate natural narration.';
      console.error('[/api/tts] Error:', msg);
      const status = /GEMINI_API_KEY|API_KEY_INVALID|403|PERMISSION_DENIED/i.test(msg) ? 403 : 502;
      res.status(status).json({ error: msg, fallback: 'device' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Little Known Big Reality server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
