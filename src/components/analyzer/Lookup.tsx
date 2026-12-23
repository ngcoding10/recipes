/** Look up any one ingredient in the database (about 50,000 food names, loaded a slice at a time). */
import { useEffect, useRef, useState } from 'react';
import { getEngine, search, type Match } from '../../lib/analyzer/load';
import { cardOf } from '../../lib/analyzer/view';
import { typedEarly } from '../../lib/early';
import { SearchIcon } from './icons';
import { IngredientRow } from './Result';

export default function Lookup({ base, picks, autoFocus }: { base: string; picks: string[]; autoFocus?: boolean }) {
  const [q, setQ] = useState(''); const [hits, setHits] = useState<Match[] | null>(null); const [error, setError] = useState(false); const n = useRef(0); const box = useRef<HTMLInputElement>(null);
  useEffect(() => { const s = typedEarly(box.current).value || new URLSearchParams(location.search).get('q'); if (s) setQ(s); }, []);
  useEffect(() => {
    const me = ++n.current; if (q.trim().length < 2) { setHits(null); return; }
    const t = setTimeout(() => { search(base, q).then((h) => { if (me === n.current) { setHits(h); setError(false); } }).catch(() => { if (me === n.current) setError(true); }); }, 90);
    return () => clearTimeout(t);
  }, [q, base]);
  return (
    <div className="az-look">
      <form role="search" onSubmit={(e) => e.preventDefault()} className="az-look__form">
        <SearchIcon /><label className="visually-hidden" htmlFor="az-q">Ingredient name or E-number</label>
        <input id="az-q" ref={box} type="search" value={q} autoFocus={autoFocus} onFocus={() => { getEngine(base).catch(() => {}); }} onChange={(e) => setQ(e.target.value)} placeholder="Ingredient or E-number" autoComplete="off" spellCheck={false} />
      </form>
      <div className="az-look__try">{picks.map((p) => <button key={p} type="button" className="choice" aria-pressed={q.toLowerCase() === p.toLowerCase()} onClick={() => setQ(p)}>{p}</button>)}</div>
      <div aria-live="polite" className="az-look__out">
        {error && <p className="notice notice--red">The ingredient data could not be loaded. Check your connection and try again.</p>}
        {hits && !hits.length && !error && <p className="notice notice--info">Nothing by that name yet. Check the spelling, or try the first part of the word.</p>}
        {hits && hits.map((h, i) => { const c = cardOf(h.rating); const same = h.name.toLowerCase() === h.rating.name.toLowerCase(); return <IngredientRow key={h.name + h.rating.id} c={same ? c : { ...c, name: h.name, group: h.rating.name }} open={i === 0 && h.rating.tier > 0} />; })}
      </div>
    </div>
  );
}

