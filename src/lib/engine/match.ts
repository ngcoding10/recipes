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
export interface Hit { to: Target; how: How; via: string; /** `via` is a risky additive found inside a longer phrase ("soybean oil with TBHQ"). */ inside?: boolean }

export interface Vocab {
  /** key → target for reviewed names and known foods */
  map: Map<string, Target>;
  /** keys that came from reviewed entries */
  reviewed: Set<string>;
  /** name rules; the food rules unless given */
  rules?: Array<[RegExp, Target]>;
  danger?: Danger;
}

/**
 * High-risk additives must not hide inside a longer phrase: labels print "Red 40 Blue 1" without a
 * comma and "natural flavors polysorbate 80" as one ingredient. These are the names to look for.
 */
export interface Danger { names: Map<string, Array<[string[], Target]>>; score: (t: Target) => number }
const EXTRA_DANGER: Array<[string, Target]> = [['artificial color', 'artcolor'], ['bleached flour', '=Bleached flour'], ['bleached wheat flour', '=Bleached flour'], ['bleached enriched flour', '=Bleached flour'], ['palm oil', '=Palm oil'], ['palm kernel', '=Palm oil'], ['palm fat', '=Palm oil'], ['hydrogenated palm', '=Palm oil'], ['enriched bleached', '=Bleached flour'], ['partially hydrogenated', '=Partially hydrogenated oil (trans fat)']];
/** Names that mean something else inside a phrase: amaranth grain, "0 g trans fat", "chlorine bitartrate" (choline), caramel colour of an unstated class. */
const NOT_DANGER = /^(?:amaranth|trans? fat|chlorine|caramel color|caramel)$/;
/** "Acetic acid ester of monoglycerides" is its own additive, not acetic acid plus monoglycerides. */
const ESTER = /\bester|acetylated|lactylated/;
const NOT_IN = new Set(['no', 'non', 'not', 'without', 'zero', 'free', 'never', 'un']);
const wordsOf = (k: string) => k.split(/[^a-z0-9]+/).filter(Boolean);
export function dangerOf(v: Vocab, rating: (t: Target) => { score: number; additive: boolean } | undefined): Danger {
  const names: Danger['names'] = new Map(); const add = (k: string, t: Target) => { const w = wordsOf(k); if (!w.length || w.join('').length < 3) return; (names.get(w[0]) ?? names.set(w[0], []).get(w[0])!).push([w, t]); };
  for (const k of v.reviewed) { const t = v.map.get(k)!; const r = rating(t); if (r && r.additive && r.score < 25 && !NOT_DANGER.test(k)) add(k, t); }
  for (const [k, t] of EXTRA_DANGER) if (rating(t)) add(k, t);
  for (const l of names.values()) l.sort((a, b) => b[0].length - a[0].length);
  return { names, score: (t) => rating(t)?.score ?? 101 };
}
/** The worst high-risk additive named inside this text, if any. */
export function dangerIn(k: string, d: Danger): { to: Target; via: string } | undefined {
  const w = wordsOf(k); let best: { to: Target; via: string } | undefined; let score = 25;
  for (let i = 0; i < w.length; i++) for (const [a, t] of d.names.get(w[i]) ?? []) {
    if (!a.every((x, j) => w[i + j] === x)) continue;
    const own = ESTER.test(k) && /glyceride|acetic acid/.test(a.join(' '));
    if (!own && !NOT_IN.has(w[i - 1]) && w[i + a.length] !== 'free' && d.score(t) < score) { best = { to: t, via: a.join(' ') }; score = d.score(t); }
    break; // the longest name at this word wins
  }
  return best;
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
  let hit = find(k, v, fuzzy);
  if (v.danger && hit?.how !== 'exact') { const d = dangerIn(k, v.danger); if (d && !(hit && v.danger.score(hit.to) <= v.danger.score(d.to))) hit = { ...d, how: 'rule', inside: true }; }
  if (c.size > 100_000) c.clear(); c.set(ck, hit ?? null);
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
