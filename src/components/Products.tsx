/** Find a packaged food by brand, name or barcode and open its graded label. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { grade } from '../lib/analyzer/load';
import { toView, type View } from '../lib/analyzer/view';
import { productNutrition, typeOfCategory, type NutritionRow } from '../lib/engine/nutrition';
import { typedEarly } from '../lib/early';
import { FEW, fuzzyOver, withFuzzy } from '../lib/search';
import Result from './analyzer/Result';

/** [display name, key, products, shard, average score] */
type BrandRow = [string, string, number, number, number];
/** [brandIdx, upc, name, category, labelDate, -, -, ingredients, sourceUrl]; the two unused fields are from the old scanner */
type ProductRow = [number, string, string, string, string, unknown, unknown, string, string];
interface Product { key: string; upc: string; name: string; cat: string; date: string; text: string; src: string; score: number; row: NutritionRow | 0 }
interface Shard { b: string[]; by: Map<string, Product[]> }

const compact = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const PAGE = 50;
/**
 * Example brands offered before any search: [key in brands.json, name as shown]. The names are written
 * here rather than looked up, so the buttons are in the page's HTML before the brand index (about 1.4 MB)
 * arrives and the page does not jump when it does.
 */
const SUGGEST: Array<[string, string]> = [
  ['DORITOS', 'Doritos'], ['SKITTLES', 'Skittles'], ['REESES', "Reese's"], ['COREPOWER', 'Core Power'],
  ['DAVID', 'David'], ['COCACOLA', 'Coca-Cola'], ['GATORADE', 'Gatorade'], ['TAKIS', 'Takis'],
  ['OREO', 'Oreo'], ['CELSIUS', 'Celsius'], ['CHOMPS', 'Chomps'], ['CHEEZIT', 'Cheez-It'],
];
const band = (s: number) => (s < 0 ? 'none' : s >= 75 ? 'excellent' : s >= 50 ? 'good' : s >= 25 ? 'poor' : 'bad');
const WORD: Record<string, string> = { excellent: 'Excellent', good: 'Good', poor: 'Poor', bad: 'Bad', none: 'Not graded' };
const shown = (s: number) => (s < 0 ? '–' : String(s));
const json = async <T,>(url: string): Promise<T> => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

export default function Products({ base }: { base: string }) {
  const [brands, setBrands] = useState<BrandRow[] | null>(null); const [q, setQ] = useState(''); const [brandKey, setBrandKey] = useState(''); const [filter, setFilter] = useState('');
  const [sort, setSort] = useState<'best' | 'worst' | 'name'>('best'); const [open, setOpen] = useState<string | null>(null); const [limit, setLimit] = useState(PAGE);
  const [shard, setShard] = useState<Shard | null>(null); const [loading, setLoading] = useState(false); const [notice, setNotice] = useState('');
  const cache = useRef(new Map<number, Promise<Shard>>()); const ready = useRef(false); const box = useRef<HTMLInputElement>(null);

  const loadShard = (i: number) => {
    let p = cache.current.get(i);
    if (!p) {
      p = Promise.all([json<{ b: string[]; p: ProductRow[] }>(`${base}/data/p/${i}.json`), json<number[]>(`${base}/data/s/${i}.json`), json<Array<NutritionRow | 0>>(`${base}/data/n/${i}.json`)]).then(([f, s, n]) => {
        const by = new Map<string, Product[]>();
        f.p.forEach((x, j) => { const b = f.b[x[0]]; const it = { key: x[1] || `${x[2]}|${x[4]}`, upc: x[1], name: x[2], cat: x[3], date: x[4], text: x[7], src: x[8], score: s[j], row: n[j] }; (by.get(b) ?? by.set(b, []).get(b)!).push(it); });
        return { b: f.b, by };
      });
      p.catch(() => cache.current.delete(i)); cache.current.set(i, p);
    }
    return p;
  };

  useEffect(() => {
    json<BrandRow[]>(`${base}/data/brands.json`).then(setBrands).catch(() => setNotice('The product list could not be loaded. Check your connection and reload.'));
    const p = new URLSearchParams(window.location.search); const early = typedEarly(box.current);
    setQ(early.value || (p.get('q') ?? '')); setBrandKey(p.get('brand') ?? ''); setFilter(p.get('f') ?? ''); setOpen(p.get('open')); if (p.get('upc')) void lookupUpc(p.get('upc')!); else if (early.sent && /^[\d\s]{6,}$/.test(early.value)) void lookupUpc(early.value);
    ready.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready.current) return; const p = new URLSearchParams();
    if (q.trim() && !brandKey) p.set('q', q.trim()); if (brandKey) p.set('brand', brandKey); if (brandKey && filter.trim()) p.set('f', filter.trim()); if (open) p.set('open', open);
    const qs = p.toString(); window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [q, brandKey, filter, open]);

  const brandByKey = useMemo(() => new Map((brands ?? []).map((b) => [b[1], b])), [brands]); const brand = brandByKey.get(brandKey);
  useEffect(() => {
    if (!brand) { setShard(null); return; }
    let live = true; setLoading(true); setLimit(PAGE);
    loadShard(brand[3]).then((s) => { if (live) setShard(s); }).catch(() => { if (live) setNotice('This brand could not be loaded. Try again.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brand]);

  async function lookupUpc(raw: string) {
    const upc = raw.replace(/\D/g, '').replace(/^0+/, ''); if (upc.length < 6) return; setNotice(''); setLoading(true);
    try {
      const m = await json<Record<string, number>>(`${base}/data/upc/${upc.slice(-3).padStart(3, '0')}.json`).catch(() => ({}) as Record<string, number>); const si = m[upc];
      if (si == null) { setNotice(`We don't have barcode ${raw.trim()}. Paste or photograph its ingredient list on the home page instead.`); return; }
      const s = await loadShard(si); for (const [b, list] of s.by) if (list.some((x) => x.upc === upc)) { setQ(''); setFilter(''); setBrandKey(b); setOpen(upc); break; }
    } catch { setNotice('That barcode could not be looked up. Try again.'); } finally { setLoading(false); }
  }

  // Typo-tolerant brand index (35,000 names): built on the first search the normal matching cannot answer.
  const brandFuzzy = useMemo(() => fuzzyOver(brands ?? [], (b) => b[0], (b) => b[2]), [brands]);
  const match = useMemo(() => {
    const query = q.trim(); if (!brands || !query || /^\d{6,14}$/.test(query.replace(/\s/g, ''))) return null; const words = query.split(/\s+/);
    for (let k = words.length; k >= 1; k--) {
      const head = compact(words.slice(0, k).join('')); if (head.length < 2) continue;
      const found = [...brands.filter((b) => b[1] === head), ...brands.filter((b) => b[1] !== head && b[1].startsWith(head)).sort((a, b) => b[2] - a[2])];
      if (found.length) return { brands: found.slice(0, 18), total: found.length, rest: words.slice(k).join(' ') };
    }
    const c = compact(query); const inner = c.length >= 3 ? brands.filter((b) => b[1].includes(c)).sort((a, b) => b[2] - a[2]) : [];
    if (inner.length >= FEW) return { brands: inner.slice(0, 18), total: inner.length, rest: '' };
    // Little or nothing found: brands a close misspelling away ("dorritos"), whole query first, then its first words.
    for (let k = words.length; k >= 1; k--) {
      const near = brandFuzzy.search(words.slice(0, k).join(' '), { limit: 18 }); if (!near.length) continue;
      if (k === words.length) { const all = withFuzzy(inner, query, brandFuzzy, { limit: 18 }); return { brands: all.slice(0, 18), total: all.length, rest: '' }; }
      if (!inner.length) return { brands: near, total: near.length, rest: words.slice(k).join(' ') };
    }
    return { brands: inner.slice(0, 18), total: inner.length, rest: '' };
  }, [q, brands, brandFuzzy]);

  const pick = (key: string, rest = '') => { setBrandKey(key); setFilter(rest); setOpen(null); };
  const submit = (e: { preventDefault: () => void }) => { e.preventDefault(); const digits = q.replace(/\s/g, ''); if (/^\d{6,14}$/.test(digits)) return void lookupUpc(digits); if (match?.brands.length) pick(match.brands[0][1], match.rest); };

  const all = useMemo(() => (shard && brand ? shard.by.get(brand[1]) ?? [] : []), [shard, brand]);
  const productFuzzy = useMemo(() => fuzzyOver(all, (p) => [p.name, p.cat]), [all]);
  const products = useMemo(() => {
    const words = filter.toUpperCase().split(/\s+/).filter(Boolean);
    let list = words.length ? all.filter((p) => words.every((w) => (p.name + ' ' + p.cat).toUpperCase().includes(w))) : all.slice(); const exact = list.length; const none = sort === 'worst' ? 101 : -1; const v = (p: Product) => (p.score < 0 ? none : p.score);
    list.sort((a, b) => (sort === 'name' ? 0 : sort === 'best' ? v(b) - v(a) : v(a) - v(b)) || a.name.localeCompare(b.name));
    if (open) { const i = list.findIndex((p) => p.key === open); if (i >= limit) list.unshift(...list.splice(i, 1)); }
    if (words.length && exact < FEW) list = withFuzzy(list, filter, productFuzzy, { limit: 30 });
    return list;
  }, [all, productFuzzy, filter, sort, open, limit]);
  // All of them until the index arrives; after that, only brands that are really in it.
  const suggestions = useMemo(() => (brands ? SUGGEST.filter(([k]) => brandByKey.has(k)) : SUGGEST), [brands, brandByKey]);
  const sub = (b: BrandRow) => `${b[2].toLocaleString()} ${b[2] === 1 ? 'product' : 'products'}${b[4] >= 0 ? `, average ${b[4]}` : ''}`;

  return (
    <div className="pr">
      <form className="db-search" onSubmit={submit} role="search">
        <label className="visually-hidden" htmlFor="prod-q">Brand, product or barcode</label>
        <input id="prod-q" ref={box} type="search" className="input" placeholder="Brand, brand + product, or barcode" value={q} autoComplete="off" onChange={(e) => { setQ(e.target.value); setNotice(''); if (brandKey) setBrandKey(''); setOpen(null); }} />
        <button type="submit" className="btn btn--primary">Search</button>
      </form>
      {notice && <p className="notice notice--amber" role="status">{notice}</p>}
      {/* Only while someone is waiting for the list: the starting view below needs nothing from it. */}
      {!brands && !notice && (q.trim() !== '' || brandKey !== '') && <p className="tools__hint" role="status">Loading the brand list…</p>}

      {!q.trim() && (brands ? !brand : !brandKey && !notice) && <div className="pr__try"><p>Try one:</p><div className="az-look__try">{suggestions.map(([key, name]) => <button key={key} type="button" className="choice" onClick={() => pick(key)}>{name}</button>)}</div></div>}

      {brands && q.trim() && !brand && match && (match.brands.length ? <>
        <p className="db-meta" role="status"><strong>{match.total.toLocaleString()}</strong> {match.total === 1 ? 'brand' : 'brands'}{match.rest && <>, showing products matching “{match.rest}”</>}</p>
        <ul className="pr__brands">{match.brands.map((b) => <li key={b[1]}><button type="button" onClick={() => pick(b[1], match.rest)}><span className={`sc sc--${band(b[4])}`}>{shown(b[4])}</span><span><b>{b[0]}</b><small>{sub(b)}</small></span></button></li>)}</ul>
      </> : <p className="notice notice--info" role="status">No brand by that name. Try the one printed on the packet, or paste its ingredient list on the home page.</p>)}

      {brand && <section>
        <div className="brand-head"><h2>{brand[0]}</h2><span className="db-meta">{sub(brand)}</span><button type="button" className="btn-link" onClick={() => { setBrandKey(''); setOpen(null); }}>All brands</button></div>
        <div className="db-search">
          <label className="visually-hidden" htmlFor="prod-f">Filter this brand's products</label>
          <input id="prod-f" type="search" className="input" placeholder={`Search in ${brand[0]}`} value={filter} autoComplete="off" onChange={(e) => { setFilter(e.target.value); setLimit(PAGE); }} />
          <div className="pr__sort" role="group" aria-label="Sort">{([['best', 'Best first'], ['worst', 'Worst first'], ['name', 'A to Z']] as const).map(([v, l]) => <button key={v} type="button" className="choice" aria-pressed={sort === v} onClick={() => setSort(v)}>{l}</button>)}</div>
        </div>
        {loading && !shard && <p className="tools__hint" role="status">Loading products…</p>}
        {shard && <>
          <p className="db-meta" role="status"><strong>{products.length.toLocaleString()}</strong> {products.length === 1 ? 'product' : 'products'}</p>
          <ul className="pr__list">{products.slice(0, limit).map((p) => <Item key={p.key + p.date + p.name} p={p} base={base} isOpen={open === p.key} onToggle={() => setOpen((o) => (o === p.key ? null : p.key))} />)}</ul>
          {products.length > limit && <button type="button" className="btn btn--outline more" onClick={() => setLimit((l) => l + PAGE * 2)}>Show more ({(products.length - limit).toLocaleString()} left)</button>}
        </>}
      </section>}
    </div>
  );
}

function Item({ p, base, isOpen, onToggle }: { p: Product; base: string; isOpen: boolean; onToggle: () => void }) {
  const [view, setView] = useState<View | null>(null); const [failed, setFailed] = useState(false); const ref = useRef<HTMLLIElement>(null); const id = `prod-${p.key.replace(/\W+/g, '-')}`; const g = band(p.score); const year = Number(p.date.slice(0, 4));
  useEffect(() => {
    if (!isOpen || view) return; let live = true; const n = productNutrition(p.row);
    grade(base, `Ingredients: ${p.text}`, { kind: 'food', nutrition: n, type: typeOfCategory(p.cat, n?.ml) }).then((a) => { if (live) setView(toView(a, n)); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [isOpen, view, p, base]);
  useEffect(() => { if (isOpen && ref.current && ref.current.getBoundingClientRect().top > innerHeight) ref.current.scrollIntoView({ block: 'start' }); }, [isOpen]);
  return (
    <li ref={ref} className={isOpen ? 'pr__item pr__item--open' : 'pr__item'}>
      <button type="button" className="pr__row" aria-expanded={isOpen} aria-controls={id} onClick={onToggle}>
        <span className={`sc sc--${g}`}>{shown(p.score)}</span><span><b>{p.name}</b><small>{WORD[g]}{p.cat ? `, ${p.cat.toLowerCase()}` : ''}</small></span>
      </button>
      {isOpen && <div className="az-out pr__out" id={id}>
        {failed ? <p className="notice notice--red">The ingredient data could not be loaded. Check your connection and try again.</p> : !view ? <p className="az-note" role="status">Grading…</p> : p.score < 0 ? <p className="notice notice--info">This label's ingredient list is empty or unreadable, so there is no score.</p> : <Result v={view} as="h3" />}
        <p className="az-note">{p.upc && <>Barcode {p.upc}. </>}{p.src ? <>Label from <a href={p.src} rel="noopener noreferrer">the brand or retailer</a>, checked in November 2026.</> : <>Label from USDA FoodData Central, dated {p.date}.{year < 2024 && ' The recipe may have changed since, so check the packet.'}</>}</p>
      </div>}
    </li>
  );
}
