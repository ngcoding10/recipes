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
  for (const k of v.reviewed) { const t = v.map.get(k)!; const r = rating(t); if (r && r.additive && r.score < 25 && !t.startsWith('iarc') && !NOT_DANGER.test(k)) add(k, t); }
  for (const [k, t] of EXTRA_DANGER) if (rating(t)) add(k, t);
  for (const l of names.values()) l.sort((a, b) => b[0].length - a[0].length);
  return { names, score: (t) => rating(t)?.score ?? 101 };
}
/** The worst high-risk additive named inside this text, if any. */
export function dangerIn(k: string, d: Danger): { to: Target; via: string } | undefined {
  if (/naturally[- ]occur/.test(k)) return undefined; // "no nitrites except those naturally occurring in celery"
  const w = wordsOf(k); let best: { to: Target; via: string } | undefined; let score = 50;
  const denied = (i: number) => { let j = i - 1; while (j > 0 && /^(?:added|artificial)$/.test(w[j])) j--; return NOT_IN.has(w[j]); };
  for (let i = 0; i < w.length; i++) for (const [a, t] of d.names.get(w[i]) ?? []) {
    if (!a.every((x, j) => w[i + j] === x)) continue;
    if (a[0] === 'bleach' && w.includes('flour')) continue; // "bleach flour" is bleached flour
    const own = ESTER.test(k) && /glyceride|acetic acid/.test(a.join(' '));
    if (!own && !denied(i) && w[i + a.length] !== 'free' && (d.score(t) < score || (best?.to === 'artcolor' && d.score(t) <= score))) { best = { to: t, via: a.join(' ') }; score = d.score(t); }
    break; // the longest name at this word wins
  }
  return best;
}

const PROCESS = /\b(?:dried|juice|concentrate|sugar|oil|syrup|pickled|candied|extract|sauce|flavor|jam|powder|smoked|salted|marinated|breaded|fried|cured|sweetened|glazed|chip|butter|milk|cheese|broth|stock|soup|vinegar|wine|flour|starch|protein|color|seasoning|salt|fiber|gum)\b/;
const TAIL = /\s(?:puree|paste|powder|pulp|peel|zest|rind|leaf|root|stalk|stem|floret|segment|wedge|ring|cube|slice|flake|granule|crumble|meat|flesh|sprout|shoot|bulb|skin|heart|spear|tip|half|piece|bit|dice|coin|stick|shred|blend|mix|medley|filet|fillet|loin|portion|bean|berry|kernel|seed|fruit|vegetable|solid|green|top|crown|cut|strip|chunk|particle)$/;
const FOODISH = new Set(['=Vegetables', '=Fruit', '=Herbs and spices', '=Nuts and seeds', '=Legumes', '=Fish and seafood', 'mushroom', 'seaweed', 'petal', '=Whole grains', '=Poultry']);

/** Claims, not ingredients: "no preservatives added", "non-dairy". ("No nitrites added" is only printed on cured meat, so that one keeps its rule.) */
const CLAIM = /^(?:(?:contain |with )?(?:no|without|zero) (?:added |artificial )?(?:sulfite|msg|preservative|color|flavor|sweetener|sugar)(?: added)?|non-? ?dairy|dairy-? ?free|unsulfited|unsulfured|sulfite-? ?free)$/;
/** "Sulfite free coconut" is coconut, "enzyme modified butter" is butter, "no sugar added cherries" are cherries. */
const LEAD = /^(?:enzyme-? ?modified|no sugar added|no added sugar|non-? ?dairy|dairy-? ?free|unsulfited|sulfite-? ?free|(?:no|without) (?:added )?sulfite) (.{3,})$/;
/** Stand-ins are recipes of their own, not the food they copy. */
const STANDIN = /^(?!.*(?:flavor|vanilla|cocoa|choc|cultur(?:e|es)$|enzyme|probiotic|lactic|vitamin|season|broth|rennet|protein|white chip|salt|sugar|gluten)).*(?:\bimitation\b|\bsurimi\b|\b(?:non-? ?dairy|dairy-? ?free|vegan|plant-? ?based|egg-?less)\b.*\b(?:frozen dessert|whipped|cream|cheese|mozzarella|cheddar|chicken|beef|pork|meat|burger|egg|topping|butter|base|dressing)\b|\b(?:egg|milk|cream|cheese|mozzarella|chicken|meat|beef|crab) (?:substitute|replacer|alternative|analog)\b)/;

const byRule = (k: string, v: Vocab): Target | undefined => (v.rules ?? RULES).find(([re]) => re.test(k))?.[1];

const cache = new WeakMap<Vocab, Map<string, Hit | null>>();

export function resolve(raw: string, v: Vocab, fuzzy = true): Hit | undefined {
  const k = key(raw); if (!k) return undefined;
  let c = cache.get(v); if (!c) cache.set(v, c = new Map());
  const ck = (fuzzy ? '1' : '0') + k; const had = c.get(ck); if (had !== undefined) return had ?? undefined;
  let hit = find(k, v, fuzzy);
  const mark = !hit && !v.rules && /^(.*[a-z]{4})[1-9]$/.exec(k); if (mark && !/(?:omega|vegd)$/.test(mark[1])) hit = find(mark[1], v, fuzzy); // a footnote number stuck to the name: "cane sugar1"
  if (!hit && !v.rules && k.endsWith(' solution')) hit = find(k.slice(0, -9), v, fuzzy);
  if (v.danger && hit?.how !== 'exact') { const d = dangerIn(k, v.danger); const vague = hit?.to === 'artcolor' && d && d.to !== 'artcolor'; if (d && (vague || !(hit && v.danger.score(hit.to) <= v.danger.score(d.to)))) hit = { ...d, how: 'rule', inside: true }; }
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
  if (CLAIM.test(k) || CLAIM.test(b)) return undefined;
  if (STANDIN.test(b)) return { to: 'prepared', how: 'rule', via: b };
  const lead = LEAD.exec(k) ?? LEAD.exec(b); // the full name first: without its packing words "sulfite free coconut" would read "sulfite coconut"
  if (lead && !/flavor/.test(b)) { const h = find(lead[1], v, false); if (h) return { ...h, how: 'rule' }; }
  const e = /\be(\d{3,4}[a-z]?)\b/.exec(k); // "color e129", "ins 330"
  if (e) { const t = v.map.get('e' + e[1]) ?? v.map.get('e' + e[1].replace(/[a-z]$/, '')); if (t) return { to: t, how: 'exact', via: 'e' + e[1] }; }
  const r = byRule(k, v) ?? (b !== k ? byRule(b, v) : undefined);
  if (r) return { to: r, how: 'rule', via: b };
  const f = v.map.get(k) ?? v.map.get(b);
  if (f) return { to: f, how: 'food', via: b };
  // head of the name: drop trailing cut words, then leading descriptions
  let h = b;
  for (let i = 0; i < 3; i++) { const n = h.replace(TAIL, ''); if (n === h) break; h = n; const t = v.map.get(h); if (t && !t.startsWith('iarc')) return { to: t, how: 'head', via: h }; }
  const w = h.split(' ');
  for (let i = 1; i < w.length; i++) { const s = w.slice(i).join(' '); if (s.length < 3) continue; const t = v.map.get(s); if (t && !t.startsWith('iarc')) return { to: t, how: 'head', via: s }; }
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
  if (!by) { by = new Map(); for (const [x, t] of v.map) if (x.length >= 6 && !/\d/.test(x) && !t.startsWith('iarc')) (by.get(x.length) ?? by.set(x.length, []).get(x.length)!).push(x); lengths.set(v, by); }
  const max = k.length >= 12 ? 2 : 1; let best = max + 1; let to: Target | undefined; let via = ''; let tie = false;
  for (let n = k.length - max; n <= k.length + max; n++) for (const x of by.get(n) ?? []) {
    if (x[0] !== k[0] && x[1] !== k[1]) continue;
    const d = editDistance(k, x, max); if (d > max) continue;
    const t = v.map.get(x)!;
    if (d < best) { best = d; to = t; via = x; tie = false; } else if (d === best && t !== to) tie = true;
  }
  return to && !tie ? { to, how: 'typo', via } : undefined;
}
