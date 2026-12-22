/** Build time: which rating belongs to each of the ingredient pages (their names are headings, not label text). */
import type { Rating } from '../engine/engine';
import { INGREDIENTS, type IngredientEntry } from '../ingredient-db';
import { buildEngine } from './server';

export function ratingOf(d: IngredientEntry): Rating | undefined {
  const e = buildEngine(); const plain = /[/(]/.test(d.name) ? undefined : e.lookup(d.name); if (plain) return plain.rating;
  const bare = d.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  const names = [d.name, bare, ...bare.split(/\s*\/\s*/), ...d.e_numbers, ...d.aliases.slice(0, 6), d.scanner?.name ?? ''].filter((x) => x.length > 1);
  const hits = names.map((n) => e.lookup(n)).filter((h) => !!h); return (hits.find((h) => h.hit.how === 'exact') ?? hits[0])?.rating;
}
export interface PageRow { d: IngredientEntry; r?: Rating }
export const PAGES: PageRow[] = INGREDIENTS.map((d) => ({ d, r: ratingOf(d) }));
