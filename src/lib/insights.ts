/** Build time: figures from 416,000 graded labels (src/data/insights.json, made by scripts/build-insights.mjs). */
import raw from '../data/insights.json';
import { AISLES } from '../config/aisles.mjs';
import { PAGES } from './analyzer/pages';

export interface AdditiveShare { name: string; tier: 1 | 2 | 3; share: number }
export interface AisleStats {
  n: number; average: number; /** % Excellent, Good, Poor, Bad */ grades: [number, number, number, number]; highRisk: number; noAdditives: number; ingredients: number;
  organic: number; organicAverage: number | null; otherAverage: number | null;
  per100: { kcal: number; satFat: number; sugar: number; sodium: number; fiber: number; protein: number };
  sugarRange: [number, number]; sodiumRange: [number, number]; fiberRange: [number, number];
  dyes: number; naturalFlavor: number; sugarFirst: number; sugars3: number; sugarsAny: number; additives: AdditiveShare[];
}
interface Found { n: number; pos: number; cats: Array<[string, number, number]> }
export const INSIGHTS = raw as unknown as { all: AisleStats; sugarNames: Array<[string, number]>; sugarNameCount: number; aisles: Record<string, AisleStats>; ingredients: Record<string, Found> };

export interface Aisle { id: string; name: string; s: AisleStats }
export const AISLE_LIST: Aisle[] = AISLES.map((a: { id: string; name: string }) => ({ id: a.id, name: a.name, s: INSIGHTS.aisles[a.id] }));
export const BEST_FIRST = [...AISLE_LIST].sort((a, b) => b.s.average - a.s.average || a.name.localeCompare(b.name));

/** The ingredient page that explains a rating, by the rating's name: the most common ingredient that has it. */
const pageByRating = new Map<string, string>();
for (const { d, r } of [...PAGES].sort((a, b) => b.d.products - a.d.products)) if (r && !pageByRating.has(r.name)) pageByRating.set(r.name, d.id);
export const pageOf = (rating: string) => pageByRating.get(rating);

const FOOD: Record<string, string> = {
  'Oriental, Mexican & Ethnic Sauces': 'Asian and Mexican sauces', 'Popcorn, Peanuts, Seeds & Related Snacks': 'popcorn, nuts and seeds', 'Cakes, Cupcakes, Snack Cakes': 'cakes', 'Biscuits/Cookies': 'cookies', 'Cookies & Biscuits': 'cookies',
  'Fruit & Vegetable Juice, Nectars & Fruit Drinks': 'juice and fruit drinks', 'Ketchup, Mustard, BBQ & Cheese Sauce': 'ketchup, mustard and BBQ sauce', 'Non Alcoholic Beverages  Ready to Drink': 'ready-to-drink beverages', 'Meat/Poultry/Other Animals  Prepared/Processed': 'prepared meat',
  'Breads & Buns': 'bread', 'Candy': 'candy', 'Pepperoni, Salami & Cold Cuts': 'cold cuts', 'Pickles, Olives, Peppers & Relishes': 'pickles and olives', 'Seasoning Mixes, Salts, Marinades & Tenderizers': 'seasoning mixes', 'Ice Cream & Frozen Yogurt': 'ice cream', 'Chips, Pretzels & Snacks': 'chips and pretzels',
  'Croissants, Sweet Rolls, Muffins & Other Pastries': 'pastries', 'Energy, Protein & Muscle Recovery Drinks': 'energy and protein drinks', "Frozen Appetizers & Hors D'oeuvres": 'frozen appetizers', 'Snack, Energy & Granola Bars': 'snack bars', 'Prepared Pasta & Pizza Sauces': 'pasta sauce', 'Salad Dressing & Mayonnaise': 'salad dressing and mayo',
};
/** "Chewing Gum & Mints" → "chewing gum and mints" */
export const foodName = (c: string) => FOOD[c] ?? FOOD[c.replace(' - ', '  ')] ?? c.toLowerCase().replace(/ & /g, ' and ').replace(/\s*\/\s*/g, ' and ').replace(/\s+/g, ' ');
const aisleByCategory = new Map(AISLES.flatMap((a: { id: string; categories: string[] }) => a.categories.map((c) => [c, a.id] as const)));

export interface Where { list: Array<{ food: string; share: number; aisle?: string }>; place: 'near the start' | 'in the middle' | 'near the end' }
/** Which foods an ingredient turns up in, for its page. Nothing when we found it on too few labels to say. */
export function whereFound(id: string): Where | undefined {
  const x = INSIGHTS.ingredients[id]; if (!x || x.n < 20) return;
  const seen = new Set<string>(); const list = x.cats.filter(([, n, p]) => n >= 5 && p >= 0.1).map(([c, , p]) => ({ food: foodName(c), share: p, aisle: aisleByCategory.get(c) })).filter((c) => !seen.has(c.food) && seen.add(c.food));
  if (list.length) return { list: list.slice(0, 3).sort((a, b) => b.share - a.share), place: x.pos < 34 ? 'near the start' : x.pos < 67 ? 'in the middle' : 'near the end' };
}
