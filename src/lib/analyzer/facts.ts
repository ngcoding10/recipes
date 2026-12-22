/** Reads a nutrition panel out of pasted or photographed text, and turns form entries into figures per 100 g. */
import type { Nutrition } from '../engine/nutrition';

export type Field = 'serving' | 'kcal' | 'satFat' | 'sodium' | 'sugar' | 'fiber' | 'protein';
export type Form = Record<Field, string> & { per: 'serving' | '100'; ml: boolean };
export const EMPTY: Form = { serving: '', kcal: '', satFat: '', sodium: '', sugar: '', fiber: '', protein: '', per: 'serving', ml: false };

const num = (s: string | undefined) => { const n = parseFloat((s ?? '').replace(/(\d),(\d{3})\b/, '$1$2').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : undefined; };
const N = '(?:less than|<)?\\s*([\\d.,]+)';

/** Null unless calories, saturated fat, sugar, sodium and a serving size (or "per 100 g") can all be read. */
export function readFacts(text: string): Form | null {
  const t = text.replace(/\s+/g, ' '); const f = (re: string) => new RegExp(re, 'i').exec(t)?.[1];
  const per100 = /per\s*100\s*(?:g|ml)\b/i.test(t) && !/serving size/i.test(t);
  const size = /serving size[^()]{0,40}?\(?\s*(\d[\d.]*)\s*(g|ml)\b/i.exec(t);
  const salt = num(f(`\\bsalt\\s*:?\\s*${N}\\s*g\\b`));
  const v: Form = {
    serving: size?.[1] ?? '', per: per100 ? '100' : 'serving', ml: size ? size[2].toLowerCase() === 'ml' : /per\s*100\s*ml/i.test(t),
    kcal: f(`calories\\s*:?\\s*(?!from)${N}`) ?? f(`([\\d.,]+)\\s*kcal`) ?? '', satFat: f(`(?:saturated(?: fat)?|sat\\.? fat|saturates)\\s*:?\\s*${N}\\s*g\\b`) ?? '',
    sodium: f(`sodium\\s*:?\\s*${N}\\s*mg\\b`) ?? (salt !== undefined ? String(Math.round(salt * 400)) : ''), sugar: f(`(?:total sugars?|sugars?)\\s*:?\\s*${N}\\s*g\\b`) ?? '',
    fiber: f(`(?:dietary fib(?:er|re)|fib(?:er|re))\\s*:?\\s*${N}\\s*g\\b`) ?? '', protein: f(`proteins?\\s*:?\\s*${N}\\s*g\\b`) ?? '',
  };
  return v.kcal && v.satFat && v.sodium && v.sugar && (v.serving || per100) ? v : null;
}

/** Figures per 100 g or ml, or why the form cannot be used yet. Fibre and protein may stay empty. */
export function toNutrition(v: Form): { nutrition?: Nutrition; missing: Field[] } {
  const need: Field[] = v.per === 'serving' ? ['serving', 'kcal', 'satFat', 'sodium', 'sugar'] : ['kcal', 'satFat', 'sodium', 'sugar'];
  const missing = need.filter((k) => num(v[k]) === undefined || (k === 'serving' && !num(v[k]))); if (missing.length) return { missing };
  const size = num(v.serving); const k = v.per === 'serving' ? 100 / size! : 1; const g = (f: Field) => Math.round((num(v[f]) ?? 0) * k * 100) / 100;
  return { missing, nutrition: { kcal: g('kcal'), satFat: g('satFat'), sodium: g('sodium'), sugar: g('sugar'), fiber: g('fiber'), protein: g('protein'), serving: size || undefined, ml: v.ml ? true : undefined } };
}
export const filled = (v: Form) => (['kcal', 'satFat', 'sodium', 'sugar'] as Field[]).some((k) => v[k].trim() !== '');
