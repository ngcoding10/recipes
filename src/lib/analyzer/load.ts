/** Loads the grader and its data once, when the page first needs it (about 180 KB compressed). */
import type { Analysis, AnalyzeOptions, CoreFile, Engine, Rating } from '../engine/engine';
import { fold } from '../engine/text';

let engine: Promise<Engine> | undefined; const letters = new Map<string, Promise<void>>(); let cosmetics: Promise<void> | undefined;
const get = async <T,>(url: string): Promise<T> => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.json(); };

export function getEngine(base: string): Promise<Engine> {
  engine ??= Promise.all([import('../engine/engine'), get<CoreFile>(`${base}/data/db/core.json`), get<Engine['model']>(`${base}/data/db/model.json`)])
    .then(([m, core, model]) => { const e = new m.Engine(core); e.model = model; return e; })
    .catch((err) => { engine = undefined; throw err; });
  return engine;
}

/** Grade a label. Cosmetic data and foreign-language words are fetched only when the label needs them. */
export async function grade(base: string, text: string, o: AnalyzeOptions = {}): Promise<Analysis> {
  const [e, m] = await Promise.all([getEngine(base), import('../engine/engine')]);
  const kind = !o.kind || o.kind === 'auto' ? m.detectKind(text) : o.kind;
  if (kind === 'cosmetic' && !e.hasCosmetics) { cosmetics ??= get<CoreFile>(`${base}/data/db/cosmetics.json`).then((f) => e.addCosmetics(f)).catch((err) => { cosmetics = undefined; throw err; }); await cosmetics; }
  let a = e.analyze(text, { ...o, kind });
  const need = e.untranslated(a).filter((l) => !letters.has(l));
  if (need.length) {
    e.synonyms ??= new Map();
    for (const l of need) letters.set(l, get<Record<string, string>>(`${base}/data/db/t/${l}.json`).then((t) => { for (const [k, v] of Object.entries(t)) e.synonyms!.set(k, v); }).catch(() => { letters.delete(l); }));
    await Promise.all(need.map((l) => letters.get(l))); a = e.analyze(text, { ...o, kind });
  }
  return a;
}

// ---- looking up one ingredient ----
/** name, rating index, times seen on labels, basis (0 reviewed, 1 rule, 2 group) */
type Row = [string, number, number, number];
const shards = new Map<string, Promise<Row[]>>();
export interface Match { name: string; rating: Rating; seen: number }

export async function search(base: string, q: string, limit = 8): Promise<Match[]> {
  const e = await getEngine(base); const words = fold(q).split(/[^a-z0-9]+/).filter(Boolean); if (!words.length || words.join('').length < 2) return [];
  const w = [...words].sort((a, b) => b.length - a.length)[0]; const p = w.slice(0, 2); const list = [...e.ratings.values()];
  let s = shards.get(p); if (!s) { s = get<Row[]>(`${base}/data/db/f/${p}.json`).catch(() => []); shards.set(p, s); }
  const rows = await s; const full = words.join(' '); const best = e.lookup(q); const out: Match[] = []; const seen = new Set<string>();
  const add = (name: string, rating: Rating, n: number) => { const k = fold(name); if (!seen.has(k)) { seen.add(k); out.push({ name, rating, seen: n }); } };
  const hits = rows.filter((r) => { const n = fold(r[0]).split(/[^a-z0-9]+/); return words.every((x) => n.some((y) => y.startsWith(x))); });
  const rank = (r: Row) => { const n = fold(r[0]); return n === full ? 0 : n.startsWith(full) ? 1 : 2; };
  hits.sort((a, b) => rank(a) - rank(b) || b[2] - a[2]);
  if (best && (!hits.length || (best.hit.how !== 'typo' && best.hit.how !== 'head' && rank(hits[0]) > 0))) add(best.rating.name, best.rating, 0);
  for (const r of hits) { if (out.length >= limit) break; add(r[0], list[r[1]], r[2]); }
  return out;
}
