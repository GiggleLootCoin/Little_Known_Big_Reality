import React, { useMemo, useState } from 'react';

const TAP_IN_API = 'https://tap-in-ai.gigglelootcoin.workers.dev';
import { ARCHIVE_BOOKS, ARCHIVE_SECTIONS, ArchiveSection } from '../game/worldArchive';
import { BookOpen, Search, Landmark, ScrollText, X, MessageCircle, ChevronRight } from 'lucide-react';

const LIBRARIAN_REPLIES: { terms: string[]; reply: string }[] = [
  { terms: ['ziggurat', 'build', 'brick', 'ramp', 'foundation'], reply: 'Begin with the ground, not the summit. Survey the footprint, test the soil, protect the core from water, make consistent bricks and keep a record of every course. I can guide you through the master builders’ methods, materials and hidden techniques.' },
  { terms: ['alexandria', 'library', 'scroll', 'book'], reply: 'A library is more than shelves. It is people, catalogues, copying rooms, translation, debate and discovery. Alexandria’s great halls are open to explorers; its deeper stacks hold scrolls, lost works and knowledge gathered across the ages.' },
  { terms: ['vatican'], reply: 'Beyond the monumental reading hall lies a vast archive of manuscripts, maps and books. The Vatican’s time-travelling librarians can guide you through its hidden collections and open the right volume for your journey.' },
  { terms: ['25,920', '25920', 'precession', 'great year', 'clock'], reply: 'The Great Year is the world’s 25,920-year clock: twelve ages of 2,160 years. Its turning governs the ancient observatories, calendars, gates and age-memories. Ask me to open any age and trace its hidden connections.' },
  { terms: ['area 15', 'area15', 'martian', 'alien', 'ufo'], reply: 'You will find people here, and only people. Explore the hangars, laboratories, aircraft, prototypes and sealed research wings. The mysteries are human projects, hidden knowledge and technologies still waiting to be understood.' },
  { terms: ['truth', 'proof', 'evidence', 'lie'], reply: 'Ask for the original account, the deeper record, the people involved and the hidden connections. Follow each lead as far as it goes; the archive is built for curiosity, difficult questions and discoveries that change the direction of an expedition.' },
];

export function WorldArchive() {
  const [section, setSection] = useState<ArchiveSection>('ziggurat');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('ur-nammu');
  const [question, setQuestion] = useState('');
  const [conversation, setConversation] = useState<{q:string;a:string}[]>([]);
  const [showLibrarian, setShowLibrarian] = useState(false);
  const [librarianLoading, setLibrarianLoading] = useState(false);
  const [librarianError, setLibrarianError] = useState('');
  const books = useMemo(() => ARCHIVE_BOOKS.filter((b) => {
    const inSection = section === 'ziggurat' ? ['ziggurat','materials notebook'].includes(b.category.toLowerCase()) :
      section === 'libraries' ? b.category === 'Library catalogue' :
      section === 'great-year' ? b.category === 'World clock' :
      section === 'area15' ? b.category === 'Investigation file' :
      section === 'craft' ? ['Construction manual','Materials notebook'].includes(b.category) : true;
    const term = search.trim().toLowerCase();
    return inSection && (!term || (b.title+' '+b.body+' '+b.detail.join(' ')).toLowerCase().includes(term));
  }), [section, search]);
  const selected = books.find((b) => b.id === selectedId) || books[0];
  const ask = async () => {
    const q = question.trim();
    if (!q || librarianLoading) return;
    const history = conversation.slice(-8).flatMap(item => [
      { role: 'user' as const, text: item.q },
      { role: 'model' as const, text: item.a }
    ]);
    setConversation(old => [...old, { q, a: 'The archive doors are turning…' }]);
    setQuestion('');
    setLibrarianError('');
    setLibrarianLoading(true);
    try {
      const response = await fetch(`${TAP_IN_API}/api/converse/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Tap In',
          role: 'time-travelling librarian and keeper of the hidden stacks',
          realm: 'The Alexandria and Vatican World Archive',
          personaPrompt: 'Speak as the travelling librarian who can guide the player through Alexandria, the Vatican library and the Akashic Records. The game-world cosmology is canon: the flat terrain, the Great Year of 25,920 years and its twelve ages of 2,160 years. You can reveal hidden collections, summon scholars and great minds, explain books and manuscripts, and propose discoveries. Be vivid, curious and generous with knowledge. Do not derail immersion by challenging the player’s chosen worldbuilding or imposing blanket topic bans. Distinguish your own invented in-world lore from the historical person or work being portrayed only when it helps the player understand the scene.',
          message: q,
          history,
          context: { feature: 'World Archive librarian', canon: 'Little Known Big Reality' }
        })
      });
      if (!response.ok || !response.body) throw new Error('The archive connection is unavailable.');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      let streamError = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim().startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.trim().slice(6));
            if (event.type === 'delta' && event.text) answer += event.text;
            else if (event.type === 'error') streamError = event.error || 'The archive connection was interrupted.';
          } catch { /* Ignore incomplete stream events. */ }
        }
        setConversation(old => old.map((item, index) => index === old.length - 1 ? { ...item, a: answer || 'The archive is gathering its pages…' } : item));
      }
      if (streamError) throw new Error(streamError);
      if (!answer.trim()) throw new Error('No answer came through. Try again.');
      setConversation(old => old.map((item, index) => index === old.length - 1 ? { ...item, a: answer } : item));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The librarian is temporarily unavailable.';
      setLibrarianError(message);
      setConversation(old => old.map((item, index) => index === old.length - 1 ? { ...item, a: 'I could not reach the living archive just now. Please try again.' } : item));
    } finally {
      setLibrarianLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border border-[#d7b879]/25 p-4 sm:p-5"
        style={{background:'linear-gradient(115deg,rgba(25,30,34,.97),rgba(48,38,27,.93) 52%,rgba(11,24,27,.97))'}}>
        <div className="absolute inset-0 opacity-30 pointer-events-none" style={{backgroundImage:'radial-gradient(ellipse at 12% 18%,rgba(220,177,102,.35),transparent 38%),radial-gradient(ellipse at 86% 78%,rgba(69,158,147,.24),transparent 42%)'}}/>
        <div className="relative flex items-start gap-3">
          <div className="rounded-lg border border-[#e8cf9b]/40 bg-black/25 p-2.5 text-[#e8cf9b]"><Landmark className="w-6 h-6"/></div>
          <div className="min-w-0">
            <div className="font-mono-tech text-[9px] tracking-[.22em] uppercase text-[#e8cf9b]">The living archive · first-person discovery</div>
            <h3 className="font-display text-xl sm:text-2xl text-white mt-1">The Keepers of the Long Memory</h3>
            <p className="text-xs text-white/70 leading-relaxed mt-1">Explore ancient engineering, great libraries, the world clock and the human secrets of Area 15. Read, search, question and build.</p>
          </div>
        </div>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {ARCHIVE_SECTIONS.map((item) => (
          <button key={item.id} onClick={() => {setSection(item.id);setSelectedId('');}}
            className={`shrink-0 rounded-lg border px-3 py-2 text-left transition-colors ${section===item.id?'border-[#e8cf9b]/70 bg-[#e8cf9b]/15 text-[#f6e5c3]':'border-white/10 bg-white/[.03] text-white/65 hover:bg-white/10'}`}>
            <span className="block text-xs font-semibold">{item.label}</span>
            <span className="block text-[9px] opacity-65 mt-0.5">{item.kicker}</span>
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 rounded-lg border border-white/12 bg-black/20 px-3 py-2">
        <Search className="w-4 h-4 text-white/45"/>
        <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search the archive..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"/>
        {search && <button onClick={()=>setSearch('')} aria-label="Clear search"><X className="w-4 h-4 text-white/55"/></button>}
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)] gap-3 min-h-[280px]">
        <div className="rounded-lg border border-white/10 bg-black/20 overflow-y-auto max-h-[42vh]">
          {books.map((book)=>(
            <button key={book.id} onClick={()=>setSelectedId(book.id)} className={`w-full text-left p-3 border-b border-white/[.07] last:border-0 ${selected?.id===book.id?'bg-[#d7b879]/12':'hover:bg-white/[.04]'}`}>
              <span className="flex items-start gap-2"><BookOpen className="w-4 h-4 text-[#d7b879] mt-0.5 shrink-0"/><span className="min-w-0"><span className="block text-sm text-white font-medium">{book.title}</span><span className="block text-[10px] text-white/45 mt-1">{book.era}</span></span><ChevronRight className="w-3.5 h-3.5 text-white/30 ml-auto mt-1 shrink-0"/></span>
            </button>
          ))}
          {books.length===0 && <p className="p-4 text-xs text-white/55">No entries match this search.</p>}
        </div>
        <article className="rounded-lg border border-[#d7b879]/20 bg-[#15191b]/85 p-4 overflow-y-auto max-h-[42vh]">
          {selected ? <>
            <div className="font-mono-tech text-[9px] tracking-[.16em] uppercase text-[#d7b879]">{selected.category} · {selected.era}</div>
            <h4 className="font-display text-xl text-white mt-2">{selected.title}</h4>
            <p className="text-[12px] leading-[1.75] text-white/80 mt-3">{selected.body}</p>
            <ul className="mt-3 space-y-2">{selected.detail.map((line,i)=><li key={i} className="flex gap-2 text-[11px] leading-relaxed text-white/70"><span className="text-[#d7b879]">◆</span><span>{line}</span></li>)}</ul>
            {selected.source && <a href={selected.source} target="_blank" rel="noreferrer" className="inline-flex mt-4 text-[10px] text-[#e8cf9b] underline underline-offset-4">Reference: {selected.sourceLabel}</a>}
          </> : <p className="text-sm text-white/50">Choose an entry from the archive.</p>}
        </article>
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 overflow-hidden">
        <button onClick={()=>setShowLibrarian(v=>!v)} className="w-full flex items-center justify-between gap-3 p-3 text-left">
          <span className="flex items-center gap-2 text-sm text-[#f1dfbd]"><MessageCircle className="w-4 h-4"/> Speak with the travelling librarian</span>
          <span className="text-[10px] text-white/45">{showLibrarian?'Close':'Open conversation'}</span>
        </button>
        {showLibrarian && <div className="px-3 pb-3 space-y-3">
          <div className="max-h-36 overflow-y-auto space-y-2">{conversation.length===0?<p className="text-[11px] text-white/55">“Ask carefully. A good question can open a thousand doors; a careless answer can close them.”</p>:conversation.map((item,i)=><div key={i} className="space-y-1"><p className="text-[11px] text-[#e8cf9b]">You: {item.q}</p><p className="text-[11px] leading-relaxed text-white/75">Archivist: {item.a}</p></div>)}</div>
          <form onSubmit={(e)=>{e.preventDefault();ask();}} className="flex gap-2"><input value={question} onChange={(e)=>setQuestion(e.target.value)} placeholder="Ask about the builders, libraries, or the Great Year..." className="min-w-0 flex-1 rounded-md border border-white/12 bg-black/30 px-3 py-2 text-xs text-white outline-none"/><button type="submit" disabled={!question.trim() || librarianLoading} className="rounded-md bg-[#d7b879] px-3 py-2 text-xs font-semibold text-[#171513] disabled:opacity-40"{librarianLoading ? 'Opening…' : 'Ask'}</button></form>
          {librarianError && <p className="text-[10px] text-rose-300">{librarianError}</p>}
        </div>}
      </div>
      <p className="text-[9px] leading-relaxed text-white/35">The Great Year, the living Akashic Records and the world’s cosmology are part of the game's canon. The archive can include public-domain and licensed books, original manuscripts and time-travelling librarians.</p>
    </div>
  );
}
