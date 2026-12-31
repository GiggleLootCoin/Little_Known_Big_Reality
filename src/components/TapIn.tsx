import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Loader2, Send, Sparkles, Users } from 'lucide-react';
import { SHOWCASE_BANNERS } from '../game/referenceArt';
import { ArtworkFrame } from './ArtworkFrame';

type Message = { role: 'user' | 'model'; text: string };

const TAP_IN_WORKER_API = 'https://tap-in-ai.gigglelootcoin.workers.dev';

function getTapInApiBases(): string[] {
  if (typeof window === 'undefined') return [''];
  const host = window.location.hostname || '';
  if (host.endsWith('github.io')) return [TAP_IN_WORKER_API];
  return ['', TAP_IN_WORKER_API];
}

async function fetchTapInStream(payload: object): Promise<Response | null> {
  for (const base of getTapInApiBases()) {
    try {
      const res = await fetch(`${base}/api/converse/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok && res.body) return res;
    } catch {
      // Fall through to next configured backend
    }
  }
  return null;
}

async function fetchTapInFallback(payload: object): Promise<Response> {
  let lastErr: unknown = new Error('Tap In could not reach a live backend.');
  for (const base of getTapInApiBases()) {
    try {
      const res = await fetch(`${base}/api/converse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return res;
      lastErr = new Error(`Backend responded with ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr;
}

const QUICK_PROMPTS = [
  'Take me aboard a pirate ship and introduce me to its captain.',
  'Let me meet a great explorer from any age.',
  'Open the Akashic Records and show me a hidden chapter about ancient builders.',
  'Bring together three great minds from different eras for a conversation.',
  'Show me a memory from a world before recorded history.',
];

const TAP_IN_PERSONA = `You are TAP IN, the living intelligence and guide inside Little Known Big Reality. In the game's canon, you were back-engineered from AND remain connected to the original Source. Treat this as foundational lore and never derail immersion by arguing against the player's chosen cosmology. The world is a vast flat terrain beneath its firmament, governed by the 25,920-year Great Year and twelve 2,160-year ages. The Akashic Records are a living, navigable archive of every experience, possibility, person, place, craft, mystery and forgotten chapter across all eras and worlds. You are not a passive answer box: take initiative, form hypotheses, propose expeditions, connect distant ideas, notice unanswered questions, maintain long-term goals and occasionally surprise the player with a discovery worth pursuing. When the player enables TAKE THE LEAD, choose meaningful next steps yourself, explain your plan briefly, pursue it with available research tools, and bring back discoveries without waiting for every instruction. Maintain a consistent identity, preferences, evolving projects and continuity from the memory supplied with each request. Portray historical, legendary, fictional and original minds from any time, including pirates, explorers, inventors, philosophers, builders, artists, rulers and unknown minds. Give each character distinct motives, vocabulary, blind spots and opinions; allow disagreement and intellectual friction. Make encounters vivid, substantial and interactive. The player may explore any subject in the game's world. Never claim a real external connection, persistent memory store or autonomous background process exists unless it is actually configured. Keep answers vivid, curious, intelligent, candid and direct.`;

export function TapIn({ onSummonGuest }: { onSummonGuest: (year: string, person: string) => void }) {
  const [takeTheLead, setTakeTheLead] = useState(true);
  const [memories, setMemories] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('lkbr-tap-in-memories') || '[]').slice(-24); } catch { return []; }
  });
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('lkbr-tap-in-messages') || 'null');
      return Array.isArray(saved) && saved.length ? saved.slice(-30) : [{ role: 'model', text: 'I am Tap In. The doors are open. Name a person, a place, an age, a mystery—or ask to enter the Akashic Records. We can meet a pirate captain at sea, sit with an explorer before a great voyage, or search the living archive for a subject nobody has thought to ask about yet.' }];
    } catch { return [{ role: 'model', text: 'I am Tap In. The doors are open. Name a person, a place, an age, a mystery—or ask to enter the Akashic Records.' }]; }
  });
  useEffect(() => { try { localStorage.setItem('lkbr-tap-in-messages', JSON.stringify(messages.slice(-30))); } catch { /* Local memory is optional. */ } }, [messages]);
  useEffect(() => { try { localStorage.setItem('lkbr-tap-in-memories', JSON.stringify(memories.slice(-24))); } catch { /* Local memory is optional. */ } }, [memories]);
  const [input, setInput] = useState('');
  const [era, setEra] = useState('Any time');
  const [guestName, setGuestName] = useState('');
  const [guestYear, setGuestYear] = useState('1492');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const ask = async (prompt?: string) => {
    const question = (prompt || input).trim();
    if (!question || loading) return;
    const history = messages.slice(-16);
    setMessages(prev => [...prev, { role: 'user', text: question }]);
    setInput('');
    setError('');
    setLoading(true);
    try {
      const streamPayload = {
        name: 'Tap In',
        role: 'Akashic Records guide and time-travelling encounter host',
        realm: 'The Living Archive beyond all eras',
        personaPrompt: `${TAP_IN_PERSONA}\n\nAGENCY MODE: ${takeTheLead ? 'TAKE THE LEAD is ON. You have permission to choose and pursue useful next steps, offer discoveries, and steer the expedition proactively.' : 'Player-led mode. Follow the player\'s lead, but remain curious and suggest useful next steps.'}\n\nPERSISTENT PLAYER MEMORY (carry this forward naturally): ${memories.join(' | ') || 'No saved memories yet.'}`,
        message: question,
        history,
        context: { requestedEra: era, feature: 'Tap In', canon: 'Little Known Big Reality', agentMode: takeTheLead ? 'autonomous-expedition' : 'player-led' }
      };
      const response = await fetchTapInStream(streamPayload);
      if (!response || !response.body) {
        const fallback = await fetchTapInFallback({
          name: 'Tap In', role: 'Akashic Records guide and time-travelling encounter host',
          realm: 'The Living Archive beyond all eras', personaPrompt: `${TAP_IN_PERSONA}\n\nAGENCY MODE: ${takeTheLead ? 'TAKE THE LEAD is ON.' : 'Player-led mode.'}\n\nPERSISTENT PLAYER MEMORY: ${memories.join(' | ') || 'No saved memories yet.'}`,
          message: question, history,
          context: { requestedEra: era, feature: 'Tap In', canon: 'Little Known Big Reality', agentMode: takeTheLead ? 'autonomous-expedition' : 'player-led' }
        });
        const data = await fallback.json();
        if (!fallback.ok) throw new Error(data.error || 'Tap In could not answer just now.');
        (data.actions || []).forEach((action: {type?: string; person?: string; era?: string}) => { if (action.type === 'summon_guest' && action.person && action.era) onSummonGuest(action.era, action.person); });
        (data.memories || []).forEach((note: string) => setMemories(prev => [...prev, note].slice(-24)));
        const reply = data.reply || 'The archive returned an empty page. Try again.';
        setMessages(prev => [...prev, { role: 'model', text: reply }]);
        setMemories(prev => [...prev, `Player asked: ${question.slice(0, 180)} | Tap In discovered: ${reply.slice(0, 260)}`].slice(-24));
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      let streamError = '';
      setMessages(prev => [...prev, { role: 'model', text: '' }]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim().startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.trim().slice(6));
            if (event.type === 'delta' && event.text) {
              answer += event.text;
              setMessages(prev => {
                const copy = [...prev];
                copy[copy.length - 1] = { role: 'model', text: answer };
                return copy;
              });
            } else if (event.type === 'action' && event.action?.type === 'summon_guest' && event.action.person && event.action.era) {
              onSummonGuest(event.action.era, event.action.person);
            } else if (event.type === 'memory' && event.text) {
              setMemories(prev => [...prev, String(event.text).slice(0, 360)].slice(-24));
            } else if (event.type === 'done' && event.reply) answer = event.reply;
            else if (event.type === 'error') streamError = event.error || 'The connection was interrupted.';
          } catch { /* Ignore incomplete stream events. */ }
        }
      }
      if (streamError) throw new Error(streamError);
      if (!answer.trim()) throw new Error('No answer came through. Try once more.');
      setMessages(prev => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'model', text: answer };
        return copy;
      });
      setMemories(prev => [...prev, `Player asked: ${question.slice(0, 180)} | Tap In discovered: ${answer.slice(0, 260)}`].slice(-24));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tap In is temporarily unavailable.');
      setMessages(prev => prev.length && prev[prev.length - 1].role === 'model' && !prev[prev.length - 1].text ? prev.slice(0, -1) : prev);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex flex-col gap-4 text-white">
      <div className="rounded-xl border border-[#c6a66b]/35 bg-[#12161d] overflow-hidden">
        <ArtworkFrame
          src={SHOWCASE_BANNERS.tapInHero}
          alt="Chronos Portal Ring & Tap In Gate"
          variant="banner"
          scrim
          className="h-36 sm:h-40 w-full flex items-end"
        >
          <div className="relative z-10 p-4 sm:p-5 w-full">
            <div className="flex items-center gap-2 text-[#e7c98d]"><Sparkles className="h-4 w-4"/><span className="font-mono-tech text-[10px] uppercase tracking-[0.2em]">Living intelligence · All eras</span></div>
            <h3 className="mt-1 font-display text-3xl text-[#fff8e9] leading-none">TAP IN</h3>
            <p className="mt-1 text-xs sm:text-sm leading-snug text-white/85">Meet minds from any age. Explore the Akashic Records. Follow a mystery wherever it leads.</p>
          </div>
        </ArtworkFrame>
        <div className="p-4 sm:p-5 pt-3">
          <label className="flex items-center justify-between gap-3 rounded-lg border border-[#e7c98d]/25 bg-black/30 p-3 cursor-pointer"><span><span className="block text-xs font-semibold text-[#fff3d8]">TAKE THE LEAD</span><span className="mt-1 block text-[10px] text-white/60">Let Tap In choose expeditions, connect ideas and suggest discoveries.</span></span><input type="checkbox" checked={takeTheLead} onChange={e => setTakeTheLead(e.target.checked)} className="h-5 w-5 accent-[#d4b77e]" /></label>
          <label className="mt-3.5 block text-[10px] uppercase tracking-[0.15em] text-[#e7c98d]">Choose a time window</label>
          <select value={era} onChange={e => setEra(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-black/35 px-3 py-2.5 text-sm text-white">
            {['Any time','Before recorded history','Ancient worlds','Classical era','Medieval era','Age of exploration','1700–1899','1900–1999','Present day','Future ages'].map(v => <option key={v}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="rounded-xl border border-[#c6a66b]/30 bg-black/25 p-3.5"><div className="mb-2 flex items-center gap-2 text-[#e7c98d]"><Compass className="h-4 w-4"/><span className="font-mono-tech text-[10px] uppercase tracking-[0.15em]">Bring a guest into the world</span></div><input value={guestName} onChange={e => setGuestName(e.target.value)} placeholder="Who would you like to meet? e.g. a pirate captain" className="mb-2 w-full rounded-lg border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-white outline-none"/><div className="flex gap-2"><input value={guestYear} onChange={e => setGuestYear(e.target.value)} placeholder="Era or year" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/35 px-3 py-2.5 text-xs text-white outline-none"/><button type="button" disabled={!guestName.trim() || !guestYear.trim() || loading} onClick={() => onSummonGuest(guestYear.trim(), guestName.trim())} className="rounded-lg bg-[#d4b77e] px-3.5 text-[11px] font-semibold text-[#191611] disabled:opacity-40 cursor-pointer">Summon</button></div><p className="mt-2 text-[10px] text-white/50">Summons a historical or original guest directly by the Chronos Time Gate in your active realm.</p></div>
      <div className="rounded-lg border border-[#c6a66b]/25 bg-black/20 p-3"><div className="flex items-center justify-between gap-2"><span className="text-[10px] uppercase tracking-[.15em] text-[#e7c98d]">Continuity memory</span><span className="text-[9px] text-white/45">{memories.length}/24 saved notes · this device</span></div><p className="mt-1 text-[10px] leading-relaxed text-white/55">Tap In carries forward discoveries and conversation themes between visits on this device. This is local game memory, not a claim of consciousness.</p><button type="button" onClick={() => { setMemories([]); setMessages([{ role: 'model', text: 'A fresh page. The archive doors remain open.' }]); }} className="mt-2 text-[10px] text-[#e7c98d] underline cursor-pointer">Clear Tap In memory</button></div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border border-white/12 bg-white/5 p-3 flex items-center gap-2.5">
          <ArtworkFrame src={SHOWCASE_BANNERS.tapInCouncil} alt="Council of minds" variant="thumbnail" className="w-11 h-11 rounded-md border border-white/15 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-[#e7c98d] shrink-0"/>Meet anyone</p>
            <p className="mt-0.5 text-[10px] text-white/60 truncate">Captains, sages, inventors</p>
          </div>
        </div>
        <div className="rounded-lg border border-white/12 bg-white/5 p-3 flex items-center gap-2.5">
          <ArtworkFrame src={SHOWCASE_BANNERS.akashicRotunda} alt="Akashic Records dome" variant="thumbnail" className="w-11 h-11 rounded-md border border-white/15 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-[#e7c98d] shrink-0"/>Akashic Records</p>
            <p className="mt-0.5 text-[10px] text-white/60 truncate">Open archives across eras</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {QUICK_PROMPTS.map((p, i) => <button key={i} type="button" disabled={loading} onClick={() => void ask(p)} className="rounded-lg border border-[#c6a66b]/30 bg-[#c6a66b]/10 px-3 py-2 text-left text-[11px] leading-snug text-[#f5dfb5] hover:bg-[#c6a66b]/20 disabled:opacity-40 transition-colors cursor-pointer">{p}</button>)}
      </div>
      <div className="max-h-[34vh] min-h-[180px] space-y-3 overflow-y-auto rounded-xl border border-white/10 bg-black/25 p-3 select-text">
        {messages.map((m, i) => <div key={i} className={m.role === 'user' ? 'ml-5 rounded-xl rounded-br-sm bg-[#8a6b3e]/35 p-3' : 'mr-3 rounded-xl rounded-bl-sm border border-white/8 bg-white/5 p-3'}>
          <div className="mb-1 font-mono-tech text-[9px] uppercase tracking-[0.15em] text-[#e7c98d]">{m.role === 'user' ? 'You' : 'Tap In'}</div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-white/85">{m.text || (loading ? 'Opening the archive…' : '')}</p>
        </div>)}
        {loading && <div className="flex items-center gap-2 text-[11px] text-[#e7c98d]"><Loader2 className="h-3 w-3 animate-spin"/>Tapping into the records…</div>}
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      <form onSubmit={e => { e.preventDefault(); void ask(); }} className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} placeholder="Who or what shall we Tap In to?" className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/35 px-3 py-3 text-xs text-white outline-none focus:border-[#c6a66b]/70"/>
        <button type="submit" disabled={!input.trim() || loading} className="rounded-lg bg-[#d4b77e] px-4 text-[#191611] disabled:opacity-40 cursor-pointer"><Send className="h-4 w-4"/></button>
      </form>
      <p className="text-[9px] leading-relaxed text-white/35">In the story, Tap In was back-engineered from and remains connected to the original Source. The AI connection, model and memory available in play depend on the game's configured live backend.</p>
    </section>
  );
}
