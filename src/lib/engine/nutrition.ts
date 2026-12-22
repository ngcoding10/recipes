/**
 * Nutritional quality, the way Yuka describes it: Nutri-Score points, then Yuka's own table that
 * turns points into 0–100. Yuka's published table uses the original (2017) Nutri-Score cut-offs
 * (A ends at −1, D at 18; sugary drinks top out at 13.5 g), so that version is used here.
 *
 *   Table: help.yuka.io "How is the Nutri-Score used to obtain the Yuka rating?" (read Dec 2026)
 *   Points: Santé publique France, Nutri-Score 2017 (Rayner/FSA score)
 */
export type FoodType = 'solid' | 'drink' | 'fat' | 'cheese';
/** Per 100 g or 100 ml. */
export interface Nutrition { kcal: number; satFat: number; sugar: number; sodium: number; fiber: number; protein: number; fat?: number; /** Serving size in g or ml, and whether the pack measures in ml. */ serving?: number; ml?: boolean }
/** Compact row written by data-pipeline/nutrition.py. */
export type NutritionRow = [number, number, number, number, number, number, number, 0 | 1, number];
export const productNutrition = (r: NutritionRow | 0 | undefined): Nutrition | null => (r ? { kcal: r[0], satFat: r[1], sugar: r[2], sodium: r[3], fiber: r[4], protein: r[5], serving: r[6] || undefined, ml: !!r[7], fat: r[8] } : null);

/** Nutri-Score group for a USDA shelf category. Milk counts as food, as in the 2017 rules; powders (sold in g) are not drinks. */
export function typeOfCategory(cat: string, ml?: boolean): FoodType {
  if (/^cheese/i.test(cat) || /^processed cheese/i.test(cat)) return 'cheese';
  if (/^(?:butter & spread|vegetable & cooking oils|oils edible|butter\/|fats edible|cooking oils|margarine)/i.test(cat)) return 'fat';
  return /soda|drinks?\b|water|beverages|iced & bottle tea|alcohol|^beer/i.test(cat) && !/powdered|not ready|tisanes|infant|variety/i.test(cat) && ml !== false ? 'drink' : 'solid';
}

const steps = (v: number, cuts: number[]) => { let p = 0; for (const c of cuts) if (v > c) p++; return p; };
const ENERGY = [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350]; // kJ
const SUGAR = [4.5, 9, 13.5, 18, 22.5, 27, 31, 36, 40, 45];
const SATFAT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SODIUM = [90, 180, 270, 360, 450, 540, 630, 720, 810, 900]; // mg
const FIBER = [0.9, 1.9, 2.8, 3.7, 4.7];
const PROTEIN = [1.6, 3.2, 4.8, 6.4, 8];
const D_ENERGY = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270];
const D_SUGAR = [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12, 13.5];
const FAT_RATIO = [10, 16, 22, 28, 34, 40, 46, 52, 58, 64]; // saturated / total fat, %

export interface PointDetail { points: number; energy: number; sugar: number; satFat: number; sodium: number; fiber: number; protein: number; produce: number }

/** Nutri-Score points (−15 best … 40 worst). `produce` = % fruit, vegetables, legumes and nuts. */
export function nutriPoints(n: Nutrition, type: FoodType, produce = 0): PointDetail {
  const kj = n.kcal * 4.184; const drink = type === 'drink';
  const energy = steps(kj, drink ? D_ENERGY : ENERGY);
  const sugar = steps(n.sugar, drink ? D_SUGAR : SUGAR);
  const satFat = type === 'fat' && n.fat ? steps((100 * n.satFat) / n.fat - 1e-9, FAT_RATIO) : steps(n.satFat, SATFAT);
  const sodium = steps(n.sodium, SODIUM);
  const fv = produce > 80 ? (drink ? 10 : 5) : produce > 60 ? (drink ? 4 : 2) : produce > 40 ? (drink ? 2 : 1) : 0;
  const fiber = steps(n.fiber, FIBER); const protein = steps(n.protein, PROTEIN);
  const bad = energy + sugar + satFat + sodium;
  const countProtein = bad < 11 || fv === (drink ? 10 : 5) || type === 'cheese';
  return { points: bad - fv - fiber - (countProtein ? protein : 0), energy, sugar, satFat, sodium, fiber, protein, produce: fv };
}

const SOLID: Record<number, number> = { [-1]: 90, 0: 80, 1: 75, 2: 70, 3: 65, 4: 60, 5: 55, 6: 50, 7: 45, 8: 40, 9: 35, 10: 30, 11: 15, 12: 13, 13: 11, 14: 9, 15: 7, 16: 5, 17: 3, 18: 1 };
const LIQUID: Record<number, number> = { [-3]: 77, [-2]: 74, [-1]: 71, 0: 68, 1: 65, 2: 57, 3: 49, 4: 41, 5: 33, 6: 15, 7: 11, 8: 7, 9: 3 };

/** Yuka's published conversion of Nutri-Score points to 0–100. */
export function pointsToScore(points: number, drink: boolean): number {
  const p = Math.round(points);
  return drink ? (p < -3 ? 80 : p > 9 ? 0 : LIQUID[p]) : p < -1 ? 100 : p > 18 ? 0 : SOLID[p];
}
export function nutriGrade(points: number, drink: boolean): 'A' | 'B' | 'C' | 'D' | 'E' {
  return drink ? (points <= 1 ? 'B' : points <= 5 ? 'C' : points <= 9 ? 'D' : 'E') : points <= -1 ? 'A' : points <= 2 ? 'B' : points <= 10 ? 'C' : points <= 18 ? 'D' : 'E';
}

// ---- the rows shown under the score ----
export type FactId = 'sugar' | 'energy' | 'satFat' | 'sodium' | 'fiber' | 'protein';
/** level: 0 best … 3 worst for sugar, calories, fat and salt; 0 little, 1 some, 2 lots for fibre and protein. */
export interface Fact { id: FactId; level: number; points: number; good: boolean; text: string; estimated: boolean; /** Per 100 g or ml: g, kcal or mg. Only when the real figure is known. */ amount?: number; /** Guesses only: how often this lands in the right colour, %. */ exact?: number; /** Protein only: % of the calories that come from it. */ share?: number }
const WORDS: Record<FactId, string[]> = {
  sugar: ['Low sugar', 'A little sugar', 'Quite sweet', 'Way too sweet'],
  energy: ['Low in calories', 'Calories are okay', 'A bit heavy on calories', 'Very high in calories'],
  satFat: ['Low saturated fat', 'Some saturated fat', 'Quite fatty', 'Loaded with saturated fat'],
  sodium: ['Low salt', 'Salt is okay', 'Quite salty', 'Way too salty'],
  fiber: ['Not much fiber', 'Some fiber', 'Lots of fiber'],
  protein: ['Not much protein', 'Some protein', 'Lots of protein'],
};
const isBonus = (id: FactId) => id === 'fiber' || id === 'protein';
/** Nutri-Score points → one of four levels (three for fibre and protein). Same cuts as train-nutrition.py. */
export const levelOf = (id: FactId, p: number): number => (isBonus(id) ? [1.5, 3.5] : [1.5, 3.5, 6.5]).filter((c) => p >= c).length;
/** EU rule for "source of protein" and "high protein" claims: share of the calories, %. */
export const PROTEIN_SHARE = [12, 20];
export function fact(id: FactId, points: number, n?: Nutrition): Fact {
  // A biscuit with 7 g of protein per 100 g is no protein food, so with real numbers the claim rule decides.
  if (id === 'protein' && n && n.kcal > 0) { const share = Math.min(100, Math.round((400 * n.protein) / n.kcal)); const level = PROTEIN_SHARE.filter((c) => share >= c).length; return { id, level, points, estimated: false, amount: n.protein, share, good: level > 0, text: WORDS[id][level] }; }
  const level = levelOf(id, points); return { id, level, points, estimated: !n, amount: n && (id === 'energy' ? n.kcal : n[id]), good: isBonus(id) ? level > 0 : level < 2, text: WORDS[id][level] };
}
/** Where each level starts, per 100 g or ml (sodium in mg, energy in kcal). */
export function cutsOf(id: FactId, drink: boolean): number[] {
  const at = (c: number[], p: number) => c[p - 1];
  if (id === 'fiber') return [at(FIBER, 2), at(FIBER, 4)]; if (id === 'protein') return [at(PROTEIN, 2), at(PROTEIN, 4)];
  const c = id === 'sugar' ? (drink ? D_SUGAR : SUGAR) : id === 'energy' ? (drink ? D_ENERGY : ENERGY).map((x) => Math.round(x / 4.184)) : id === 'satFat' ? SATFAT : SODIUM;
  return [at(c, 2), at(c, 4), at(c, 7)];
}
