/**
 * Ingredient name → rating target.
 *
 * Order, most certain first:
 *   1. a reviewed entry's own name or alias (src/data/additives.ts)
 *   2. a known food name (vocabulary: Open Food Facts taxonomy, ODbL) such as "rutabaga"
 *   3. the bare name without packing words ("organic diced rutabaga")
 *   4. family rules ("… juice concentrate", "… cheese")
 *   5. the head of the name ("tricolor carrot coins" → carrot)
 *   6. a close misspelling of 1 or 2
 * Every match says how it was made, and nothing is guessed beyond that: the rest is "not rated".
 */
import { RULES } from './families';
import { core, isNoise } from './names';
import { editDistance, key } from './text';

/** "=Name" points at a reviewed entry, "name" at a family. */
export type Target = string;
export type How = 'exact' | 'food' | 'rule' | 'head' | 'typo';
export interface Hit { to: Target; how: How; via: string }

export interface Vocab {
  /** key → target for reviewed names and known foods */
  map: Map<string, Target>;
  /** keys that came from reviewed entries */
  reviewed: Set<string>;
  /** name rules; the food rules unless given */
  rules?: Array<[RegExp, Target]>;
}

const PROCESS = /\b(?:dried|juice|concentrate|sugar|oil|syrup|pickled|candied|extract|sauce|flavor|jam|powder|smoked|salted|marinated|breaded|fried|cured|sweetened|glazed|chip|butter|milk|cheese|broth|stock|soup|vinegar|wine|flour|starch|protein|color|seasoning|salt|fiber|gum)\b/;
const TAIL = /\s(?:puree|paste|powder|pulp|peel|zest|rind|leaf|root|stalk|stem|floret|segment|wedge|ring|cube|slice|flake|granule|crumble|meat|flesh|sprout|shoot|bulb|skin|heart|spear|tip|half|piece|bit|dice|coin|stick|shred|blend|mix|medley|filet|fillet|loin|portion|bean|berry|kernel|seed|fruit|vegetable|solid|green|top|crown|cut|strip|chunk|particle)$/;
const FOODISH = new Set(['=Vegetables', '=Fruit', '=Herbs and spices', '=Nuts and seeds', '=Legumes', '=Fish and seafood', 'mushroom', 'seaweed', 'petal', '=Whole grains', '=Poultry']);

const byRule = (k: string, v: Vocab): Target | undefined => (v.rules ?? RULES).find(([re]) => re.test(k))?.[1];

const cache = new WeakMap<Vocab, Map<string, Hit | null>>();

export function resolve(raw: string, v: Vocab, fuzzy = true): Hit | undefined {
  const k = key(raw); if (!k) return undefined;
  let c = cache.get(v); if (!c) cache.set(v, c = new Map());
  const ck = (fuzzy ? '1' : '0') + k; const had = c.get(ck); if (had !== undefined) return had ?? undefined;
  const hit = find(k, v, fuzzy); if (c.size > 100_000) c.clear(); c.set(ck, hit ?? null);
  return hit;
}

/** Reviewed aliases that read differently on a real label. */
const OVERRIDE: Record<string, Target> = { 'cheese culture': 'culture', 'vanilla flavor': 'flavor', mushroom: 'mushroom' };
const ROLE = /^(?:flavor enhancer|preservative|emulsifier|stabilizer|thickener|acidity regulator|antioxidant|sweetener|raising agent|humectant|color|1\/10 of(?: 1)?) (?!added|blend|agent|and |system)([a-z].{4,})$/;

function find(k: string, v: Vocab, fuzzy: boolean): Hit | undefined {
  const b = core(k);
  if (v.rules) { // cosmetics: INCI names are exact, so only names, rules and typos
    const t = v.map.get(k) ?? v.map.get(b); if (t) return { to: t, how: 'exact', via: k };
    const ci = /\bci (\d{5})\b/.exec(k); const c = ci && v.map.get(ci[0]); if (c) return { to: c, how: 'exact', via: ci[0] };
    const r = byRule(k, v); return r ? { to: r, how: 'rule', via: k } : fuzzy ? typo(k, v) : undefined;
  }
  const over = OVERRIDE[k]; if (over) return { to: over, how: 'rule', via: k };
  const role = ROLE.exec(k); // "flavor enhancer disodium inosinate"
  if (role && !v.map.has(k)) { const h = find(role[1], v, false); if (h && h.how !== 'head') return h; }
  if (/caramel color$/.test(k) && !/\b(?:i|ii|iii|iv|e150)\b/.test(k)) return { to: 'caramel', how: 'rule', via: k };
  if (/peppercorn|(?:white|black) pepper/.test(k)) return { to: '=Herbs and spices', how: 'rule', via: k };
  if (/^glucono/.test(k)) return { to: '=Gluconates', how: 'rule', via: k };
  if (!v.map.has(k) && isNoise(k)) return undefined;
  for (const x of b === k ? [k] : [k, b]) {
    const t = v.map.get(x);
    if (t && (v.reviewed.has(x) || (FOODISH.has(t) && !PROCESS.test(k)))) return { to: t, how: v.reviewed.has(x) ? 'exact' : 'food', via: x };
  }
  const e = /\be(\d{3,4}[a-z]?)\b/.exec(k); // "color e129", "ins 330"
  if (e) { const t = v.map.get('e' + e[1]) ?? v.map.get('e' + e[1].replace(/[a-z]$/, '')); if (t) return { to: t, how: 'exact', via: 'e' + e[1] }; }
  const r = byRule(k, v) ?? (b !== k ? byRule(b, v) : undefined);
  if (r) return { to: r, how: 'rule', via: b };
  const f = v.map.get(k) ?? v.map.get(b);
  if (f) return { to: f, how: 'food', via: b };
  // head of the name: drop trailing cut words, then leading descriptions
  let h = b;
  for (let i = 0; i < 3; i++) { const n = h.replace(TAIL, ''); if (n === h) break; h = n; const t = v.map.get(h); if (t) return { to: t, how: 'head', via: h }; }
  const w = h.split(' ');
  for (let i = 1; i < w.length; i++) { const s = w.slice(i).join(' '); if (s.length < 3) continue; const t = v.map.get(s); if (t) return { to: t, how: 'head', via: s }; }
  if (fuzzy) { const t = typo(b, v); if (t) return t; }
  return undefined;
}

const lengths = new WeakMap<Vocab, Map<number, string[]>>();
/**
 * One edit on names of 6+ letters, two from 12. Only when every equally close name leads to the
 * same rating, so a typo is never read as the wrong ingredient ("sodium nitrate"/"citrate").
 */
function typo(k: string, v: Vocab): Hit | undefined {
  if (k.length < 7 || /\d/.test(k)) return undefined;
  let by = lengths.get(v);
  if (!by) { by = new Map(); for (const x of v.map.keys()) if (x.length >= 6 && !/\d/.test(x)) (by.get(x.length) ?? by.set(x.length, []).get(x.length)!).push(x); lengths.set(v, by); }
  const max = k.length >= 12 ? 2 : 1; let best = max + 1; let to: Target | undefined; let via = ''; let tie = false;
  for (let n = k.length - max; n <= k.length + max; n++) for (const x of by.get(n) ?? []) {
    if (x[0] !== k[0] && x[1] !== k[1]) continue;
    const d = editDistance(k, x, max); if (d > max) continue;
    const t = v.map.get(x)!;
    if (d < best) { best = d; to = t; via = x; tie = false; } else if (d === best && t !== to) tie = true;
  }
  return to && !tie ? { to, how: 'typo', via } : undefined;
}
