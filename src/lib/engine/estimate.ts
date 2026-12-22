/**
 * Nutrition estimated from the ingredient list alone, for when there are no nutrition facts.
 * Ingredients are listed by weight, so their order carries most of the signal. The weights were
 * fitted on USDA labels that print both (scripts/db/train-nutrition.py) and are shipped as data.
 */
import type { Target } from './match';

/** The part of a graded ingredient this module needs. */
export interface Weighted { target?: Target; minor?: boolean; pct?: number; kids: Weighted[] }

const DECAY = 0.62; // each ingredient weighs about this much of the one before it

/** Rough share of the food's weight for each rating target (sums to 1). */
export function shares(nodes: Weighted[]): Map<Target, number> {
  const out = new Map<Target, number>();
  const spread = (list: Weighted[], total: number) => {
    const real = list.filter((n) => n.target || n.kids.length); if (!real.length) return;
    let w = 1; const ws = real.map((n) => { const x = n.minor ? Math.min(w, 0.01) : w; w *= DECAY; return x; });
    const sum = ws.reduce((a, b) => a + b, 0);
    real.forEach((n, i) => {
      const s = (total * ws[i]) / sum;
      if (n.kids.some((k) => k.target)) spread(n.kids, s); else if (n.target) out.set(n.target, (out.get(n.target) ?? 0) + s);
    });
  };
  spread(nodes, 1);
  return out;
}

const PRODUCE = new Set(['=Vegetables', '=Fruit', '=Dried fruit', '=Legumes', '=Nuts and seeds', '=Fruit juice', 'mushroom', 'vegconc', '=Olive oil', '=Western pickles, olives and sauerkraut']);
/** Estimated % of fruit, vegetables, legumes and nuts, which Nutri-Score rewards above 40%. */
export function producePct(s: Map<Target, number>): number { let p = 0; for (const [t, x] of s) if (PRODUCE.has(t)) p += x; return Math.round(p * 100); }

export interface Tree { f: number[]; t: number[]; l: number[]; r: number[]; v: number[] }
export interface Forest { base: number; trees: Tree[] }
export interface NutritionModel extends Forest { targets: Target[]; mae: number }

/** Features: share per target, then position-free facts. Must match train-nutrition.py. */
export function vector(s: Map<Target, number>, targets: Target[], drink: boolean, count: number): Float32Array {
  const x = new Float32Array(targets.length + 2);
  targets.forEach((t, i) => { x[i] = s.get(t) ?? 0; });
  x[targets.length] = drink ? 1 : 0; x[targets.length + 1] = count;
  return x;
}
export function run(m: Forest, x: Float32Array): number {
  let y = m.base;
  for (const t of m.trees) { let i = 0; while (t.f[i] >= 0) i = x[t.f[i]] <= t.t[i] ? t.l[i] : t.r[i]; y += t.v[i]; }
  return y;
}
/** Estimated Yuka-style nutrition score, 0–100. */
export const estimate = (m: NutritionModel, x: Float32Array): number => Math.max(0, Math.min(100, run(m, x)));

const WATERY = /^(?:=Water|=Fruit juice|=Tea|=Coffee|=Plant milks|=Packaging gases)$/;
/** Guess whether a list is a drink: a watery first ingredient and nothing starchy or meaty after it. */
export function looksLikeDrink(nodes: Weighted[], text: string): boolean {
  const first = nodes.find((n) => n.target)?.target ?? '';
  if (!WATERY.test(first) && !/^\W*carbonated/i.test(text)) return false;
  if (/carbonated|juice from concentrate|brewed|sparkling|cold[- ]pressed/i.test(text.slice(0, 200))) return true;
  const all = [...shares(nodes)]; const bulk = all.filter(([t]) => /flour|rice, pasta|Legumes|Cheese|Red meat|Poultry|Fish|Vegetables|Nuts|Eggs|starch|Starches|oil|Oil|sauce|prepared|Soy sauce|Acetic|Broth|Mustard|=Salt|Tomato/.test(t)).reduce((a, [, x]) => a + x, 0);
  return bulk < 0.12;
}
