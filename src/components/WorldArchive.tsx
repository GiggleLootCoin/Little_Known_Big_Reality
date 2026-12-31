import React, { useMemo, useState } from 'react';
import { ARCHIVE_BOOKS, ARCHIVE_SECTIONS, ArchiveSection } from '../game/worldArchive';
import { ARCHIVE_BOOK_IMAGES, ARCHIVE_SECTION_IMAGES, SHOWCASE_BANNERS } from '../game/referenceArt';
import { ArtworkFrame } from './ArtworkFrame';
import { BookOpen, Search, Landmark, X, MessageCircle, ChevronRight } from 'lucide-react';

const TAP_IN_WORKER_API = 'https://tap-in-ai.gigglelootcoin.workers.dev';

function getArchiveApiBases(): string[] {
  if (typeof window === 'undefined') return [''];
  const host = window.location.hostname || '';
  if (host.endsWith('github.io')) return [TAP_IN_WORKER_API];
  return ['', TAP_IN_WORKER_API];
}

export function WorldArchive({ onSummonGuest }: { onSummonGuest: (era: string, person: string) => void }) {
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
      const payload = {
        name: 'Tap In',
        role: 'time-travelling librarian and keeper of the hidden stacks',
        realm: 'The Alexandria and Vatican World Archive',
        personaPrompt: 'Speak as the travelling librarian who can guide the player through Alexandria, the Vatican library and the Akashic Records. The game-world cosmology is canon: the flat terrain, the Great Year of 25,920 years and its twelve ages of 2,160 years. You can reveal hidden collections, summon scholars and great minds, explain books and manuscripts, and propose discoveries. Be vivid, curious and generous with knowledge. Do not derail immersion by challenging the player’s chosen worldbuilding or imposing blanket topic bans. Distinguish your own invented in-world lore from the historical person or work being portrayed only when it helps the player understand the scene.',
        message: q,
        history,
        context: { feature: 'World Archive librarian', canon: 'Little Known Big Reality' }
      };
      let response: Response | null = null;
      for (const base of getArchiveApiBases()) {
        try {
          const attempt = await fetch(`${base}/api/converse/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (attempt.ok && attempt.body) {
            response = attempt;
            break;
          }
        } catch {
          // Fall through to next configured backend
        }
      }
      if (!response || !response.body) throw new Error('The archive connection is unavailable.');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      let streamError = '';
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
            if (event.type === 'delta' && event.text) answer += event.text;
            else if (event.type === 'action' && event.action?.type === 'summon_guest' && event.action.person && event.action.era) onSummonGuest(event.action.era, event.action.person);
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
      <ArtworkFrame
        src={SHOWCASE_BANNERS.worldArchiveHero}
        alt="The Library of Alexandria & World Archive"
        variant="banner"
        scrim
        className="rounded-xl border border-[#d7b879]/30 h-36 sm:h-44 flex items-end"
      >
        <div className="relative z-10 w-full p-4 sm:p-5 flex items-end gap-3">
          <div className="rounded-lg border border-[#e8cf9b]/45 bg-[#090d14]/75 p-2 text-[#e8cf9b] shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-mono-tech text-[9px] tracking-[.22em] uppercase text-[#e8cf9b]">
              The living archive · first-person discovery
            </div>
            <h3 className="font-display text-xl sm:text-2xl text-white mt-0.5 leading-tight">
              The Keepers of the Long Memory
            </h3>
            <p className="text-xs text-white/80 leading-relaxed mt-0.5 line-clamp-2">
              Explore ancient engineering, great libraries, the world clock and the human secrets of Area 15. Read, search, question and build.
            </p>
          </div>
        </div>
      </ArtworkFrame>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {ARCHIVE_SECTIONS.map((item) => (
          <button key={item.id} onClick={() => {setSection(item.id);setSelectedId('');}}
            className={`shrink-0 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${section===item.id?'border-[#e8cf9b]/70 bg-[#e8cf9b]/15 text-[#f6e5c3]':'border-white/10 bg-white/[.03] text-white/65 hover:bg-white/10'}`}>
            <span className="block text-xs font-semibold">{item.label}</span>
            <span className="block text-[9px] opacity-65 mt-0.5">{item.kicker}</span>
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 rounded-lg border border-white/12 bg-black/20 px-3 py-2">
        <Search className="w-4 h-4 text-white/45"/>
        <input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search the archive..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"/>
        {search && <button type="button" onClick={()=>setSearch('')} aria-label="Clear search"><X className="w-4 h-4 text-white/55"/></button>}
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,.82fr)_minmax(0,1.18fr)] gap-3 min-h-[280px]">
        <div className="rounded-lg border border-white/10 bg-black/20 overflow-y-auto max-h-[46vh]">
          {books.map((book) => {
            const thumb = ARCHIVE_BOOK_IMAGES[book.id] || ARCHIVE_SECTION_IMAGES[section];
            return (
              <button key={book.id} onClick={()=>setSelectedId(book.id)} className={`w-full text-left p-2.5 border-b border-white/[.07] last:border-0 transition-colors cursor-pointer ${selected?.id===book.id?'bg-[#d7b879]/14':'hover:bg-white/[.04]'}`}>
                <span className="flex items-center gap-2.5">
                  <ArtworkFrame
                    src={thumb}
                    alt={book.title}
                    variant="thumbnail"
                    className="w-11 h-11 rounded-md border border-white/15 shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-white font-medium truncate">{book.title}</span>
                    <span className="block text-[10px] text-white/50 mt-0.5 truncate">{book.era}</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-white/30 ml-auto shrink-0"/>
                </span>
              </button>
            );
          })}
          {books.length===0 && <p className="p-4 text-xs text-white/55">No entries match this search.</p>}
        </div>
        <article className="rounded-lg border border-[#d7b879]/20 bg-[#15191b]/85 overflow-y-auto max-h-[46vh] select-text">
          {selected ? <>
            <ArtworkFrame
              src={ARCHIVE_BOOK_IMAGES[selected.id] || ARCHIVE_SECTION_IMAGES[section]}
              alt={selected.title}
              variant="banner"
              scrim
              className="h-36 sm:h-40 w-full border-b border-white/10 flex items-end"
            >
              <div className="relative z-10 p-3.5 w-full">
                <div className="font-mono-tech text-[9px] tracking-[.16em] uppercase text-[#e8cf9b]">
                  {selected.category} · {selected.era}
                </div>
                <h4 className="font-display text-xl text-white mt-0.5 leading-snug">{selected.title}</h4>
              </div>
            </ArtworkFrame>
            <div className="p-4">
              <p className="text-[12px] leading-[1.75] text-white/85">{selected.body}</p>
              <ul className="mt-3 space-y-2">{selected.detail.map((line,i)=><li key={i} className="flex gap-2 text-[11px] leading-relaxed text-white/75"><span className="text-[#d7b879]">◆</span><span>{line}</span></li>)}</ul>
              {selected.source && <a href={selected.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-4 text-[10px] text-[#e8cf9b] underline underline-offset-4"><BookOpen className="w-3 h-3" />Reference: {selected.sourceLabel}</a>}
            </div>
          </> : <p className="p-4 text-sm text-white/50">Choose an entry from the archive.</p>}
        </article>
      </div>
      <div className="rounded-lg border border-white/10 bg-black/20 overflow-hidden">
        <button onClick={()=>setShowLibrarian(v=>!v)} className="w-full flex items-center justify-between gap-3 p-2.5 text-left hover:bg-white/[.03] transition-colors cursor-pointer">
          <span className="flex items-center gap-2.5 text-sm text-[#f1dfbd]">
            <ArtworkFrame
              src={SHOWCASE_BANNERS.travellingLibrarian}
              alt="Travelling Librarian"
              variant="portrait"
              className="w-9 h-9 rounded-md border border-[#e8cf9b]/45 shrink-0"
            />
            <span className="flex items-center gap-1.5"><MessageCircle className="w-4 h-4 shrink-0"/> Speak with the travelling librarian</span>
          </span>
          <span className="text-[10px] text-white/45 shrink-0">{showLibrarian?'Close':'Open conversation'}</span>
        </button>
        {showLibrarian && <div className="px-3 pb-3 space-y-3">
          <div className="max-h-36 overflow-y-auto space-y-2 select-text">{conversation.length===0?<p className="text-[11px] text-white/55">“Ask carefully. A good question can open a thousand doors; a careless answer can close them.”</p>:conversation.map((item,i)=><div key={i} className="space-y-1"><p className="text-[11px] text-[#e8cf9b]">You: {item.q}</p><p className="text-[11px] leading-relaxed text-white/75">Archivist: {item.a}</p></div>)}</div>
          <form onSubmit={(e)=>{e.preventDefault();ask();}} className="flex gap-2"><input value={question} onChange={(e)=>setQuestion(e.target.value)} placeholder="Ask about the builders, libraries, or the Great Year..." className="min-w-0 flex-1 rounded-md border border-white/12 bg-black/30 px-3 py-2 text-xs text-white outline-none"/><button type="submit" disabled={!question.trim() || librarianLoading} className="rounded-md bg-[#d7b879] px-3 py-2 text-xs font-semibold text-[#171513] disabled:opacity-40">{librarianLoading ? 'Opening…' : 'Ask'}</button></form>
          {librarianError && <p className="text-[10px] text-rose-300">{librarianError}</p>}
        </div>}
      </div>
      <p className="text-[9px] leading-relaxed text-white/35">The Great Year, the living Akashic Records and the world’s cosmology are part of the game's canon. The archive can include public-domain and licensed books, original manuscripts and time-travelling librarians.</p>
    </div>
  );
}
