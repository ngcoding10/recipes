/** Build time: which rating belongs to each of the ingredient pages (their names are headings, not label text). */
import type { Rating } from '../engine/engine';
import { INGREDIENTS, type IngredientEntry } from '../ingredient-db';
import { buildEngine } from './server';

/**
 * Pages whose heading, E-number or first alias leads to the wrong rating ("Phosphate" is also a word in riboflavin's name): look up this name
 * instead, so the page says what the label checker says. '' = no rating of its own.
 */
const LOOK_UP: Record<string, string> = {
  'Caramel color (class not stated)': 'caramel color', 'Phosphate (unspecified)': 'phosphate', 'Ferric phosphate / pyrophosphate': 'ferric phosphate', 'Cultured celery powder / juice': 'cultured celery powder',
  'Synthetic dye (other number)': 'artificial color', 'Color lake (unspecified dye)': 'color lake', 'Toffee / butterscotch / fudge': 'toffee', 'Sorbates (other)': 'sodium sorbate', 'Comfrey / pyrrolizidine alkaloid herbs': '',
};

export function ratingOf(d: IngredientEntry): Rating | undefined {
  const e = buildEngine(); const own = LOOK_UP[d.name]; if (own !== undefined) return own ? e.lookup(own)?.rating : undefined;
  const plain = /[/(]/.test(d.name) ? undefined : e.lookup(d.name); if (plain) return plain.rating;
  const bare = d.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  const names = [d.name, bare, ...bare.split(/\s*\/\s*/), ...d.e_numbers, ...d.aliases.slice(0, 6), d.scanner?.name ?? ''].filter((x) => x.length > 1);
  const hits = names.map((n) => e.lookup(n)).filter((h) => !!h); return (hits.find((h) => h.hit.how === 'exact') ?? hits[0])?.rating;
}
export interface PageRow { d: IngredientEntry; r?: Rating }
export const PAGES: PageRow[] = INGREDIENTS.map((d) => ({ d, r: ratingOf(d) }));
