/**
 * The grader. Loads one data file (public/data/core.json: ratings + vocabulary, built by
 * scripts/db/build.mjs) and turns label text into a graded breakdown. No DOM, no framework:
 * the same code runs in the page, in the build and in the tests.
 */
import type { HazardId } from '../../config/hazards';
import { COSMETIC, DEFAULT_PROFILE, PROFILES, gradeOf, type GradeId, type Profile, type ProfileId } from '../../config/grading';
import { COSMETIC_RULES } from './cosmetic';
import { estimate, looksLikeDrink, producePct, run, shares, vector, type Forest, type NutritionModel, type Weighted } from './estimate';
import { resolve, type Hit, type Target, type Vocab } from './match';
import { isNoise } from './names';
import { fact, nutriGrade, nutriPoints, pointsToScore, type Fact, type FactId, type FoodType, type Nutrition } from './nutrition';
import { parseLabel, type LabelNode } from './parse';
import { fold, key } from './text';

export type Tier = 0 | 1 | 2 | 3;
export interface Source { org: string; title: string; url: string }
export interface Rating {
  id: Target; name: string; cat: string; tier: Tier; score: number; yuka: number; why: string; evidence: string; e?: string;
  /** Plain words, for anything with a tier: hazard tags, how sure (1–3), what it is, what the problem is. */
  tags: HazardId[]; sure?: 1 | 2 | 3; is?: string; deal?: string;
  additive: boolean; trace: boolean; published: boolean; basis: 'reviewed' | 'group'; carc?: 'classified' | 'linked'; carcWhy?: string; serious?: boolean; sources: Source[];
}
export type Kind = 'food' | 'cosmetic';

/** Compact file format; see scripts/db/build.mjs. */
export interface CoreFile {
  built: string;
  orgs: string[];
  sources: Array<[number, string, string]>;
  /** id, name, cat, no-risk score, Yuka-style score, why, evidence, e, flags (1 additive, 2 trace, 4 published, 8 reviewed, 16 serious), carc (0/1/2), cancer reason, source ids, plain [tags, sure, is, deal] or 0 */
  ratings: Array<[string, string, string, number, number, string, string, string, number, 0 | 1 | 2, string, number[], [string, 1 | 2 | 3, string, string] | 0]>;
  reviewed: Record<string, string>;
  foods: Record<string, string>;
}

export interface Item {
  node: LabelNode;
  hit?: Hit;
  rating?: Rating;
  tier: Tier | null;           // under the active profile; null = not rated
  score: number | null;        // 1–100 under the active profile
  noise: boolean;              // no substance named here ("processed with alkali")
  counted: boolean;            // took points off the additives part
  kids: Item[];
}
export interface Part { got: number; max: number }
export interface Analysis {
  kind: Kind;
  profile: Profile;
  score: number;               // 1–100
  grade: { id: GradeId; label: string };
  items: Item[];               // tree, label order
  flat: Item[];                // every real ingredient once per printed mention
  concerns: Item[];            // one per distinct rating with tier ≥ 1, worst first
  total: number; rated: number; unrated: Item[];
  parts?: { nutrition: Part; additives: Part; organic: Part };
  nutrition?: { score: number; grade: string; estimated: boolean; points?: ReturnType<typeof nutriPoints>; type: FoodType; error?: number };
  /** Sugar, calories, saturated fat, salt, fibre, protein: from the nutrition facts, or estimated. */
  facts: Fact[];
  produce: number;             // estimated % fruit, vegetables, legumes and nuts
  organic: boolean;
  drink: boolean;
  capped?: number;
  lines: Array<{ text: string; points: number; tier?: Tier }>;
  claims: string[]; allergens: string;
}
export interface AnalyzeOptions { kind?: Kind | 'auto'; profile?: ProfileId; nutrition?: Nutrition | null; type?: FoodType | 'auto'; organic?: boolean | 'auto' }

const COSMETIC_WORDS = /\b(?:aqua|parfum|dimethicone|phenoxyethanol|cetearyl|cetyl|laureth|carbomer|panthenol|niacinamide|hyaluron\w*|butylene glycol|caprylic|paraben|cocamidopropyl|disodium edta|benzyl alcohol|linalool|limonene|ci \d{5}|octocrylene|avobenzone|homosalate|petrolatum|paraffinum|squalane|ceramide|retinol|peg-\d+|ppg-\d+|copolymer|alcohol denat|glyceryl stearate|crosspolymer|acrylates?|mica|tocopheryl acetate|sodium hydroxide|butyrospermum|isopropyl|stearate|sodium laur\w+|fluoride|salicylic|shampoo|spf)\b/g;
const FOOD_WORDS = /\b(?:sugar|flour|milk|wheat|eggs?|butter|cocoa|cheese|rice|corn syrup|yeast|cream|syrup|starch|vinegar|tomato\w*|chicken|beef|pork|spices?|garlic|onions?|canola|soybean oil|palm oil|natural flavou?rs?|folic acid|niacin|riboflavin|azucar|sucre|zucker|zucchero|harina|farine|mehl|leche|lait|milch|sel|sale)\b/g;
export function detectKind(text: string): Kind {
  const t = fold(text); const c = new Set(t.match(COSMETIC_WORDS)).size; const f = new Set(t.match(FOOD_WORDS)).size;
  return c >= 2 && c > f ? 'cosmetic' : 'food';
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
/** A score's colour band: 0 green, 1 yellow, 2 orange, 3 red. */
export const tierOf = (s: number): Tier => (s < 25 ? 3 : s < 50 ? 2 : s < 75 ? 1 : 0);
export const scoreUnder = (r: Rating, p: Profile): number => (p.id === 'yuka' ? r.yuka : r.score);

function vocabOf(f: CoreFile): Vocab {
  const map = new Map<string, Target>(); const reviewed = new Set<string>();
  for (const [i, s] of Object.entries(f.reviewed)) for (const k of s.split('|')) if (!map.has(k)) { map.set(k, f.ratings[+i][0]); reviewed.add(k); }
  for (const [i, s] of Object.entries(f.foods)) for (const k of s.split('|')) if (!map.has(k)) map.set(k, f.ratings[+i][0]);
  return { map, reviewed };
}
function ratingsOf(f: CoreFile): Map<Target, Rating> {
  return new Map(f.ratings.map((r) => [r[0], {
    id: r[0], name: r[1], cat: r[2], tier: tierOf(r[3]), score: r[3], yuka: r[4], why: r[5], evidence: r[6], e: r[7] || undefined,
    additive: !!(r[8] & 1), trace: !!(r[8] & 2), published: !!(r[8] & 4), basis: r[8] & 8 ? 'reviewed' : 'group', serious: !!(r[8] & 16),
    carc: r[9] === 1 ? 'classified' : r[9] === 2 ? 'linked' : undefined, carcWhy: r[10] || undefined, sources: r[11].map((i) => { const [o, title, url] = f.sources[i]; return { org: f.orgs[o], title, url }; }),
    tags: r[12] ? (r[12][0].split(',') as HazardId[]) : [], sure: r[12] ? r[12][1] : undefined, is: r[12] ? r[12][2] : undefined, deal: r[12] ? r[12][3] : undefined,
  } as Rating]));
}

export class Engine {
  readonly ratings: Map<Target, Rating>;
  readonly vocab: Vocab;
  private cosmetic?: { ratings: Map<Target, Rating>; vocab: Vocab };
  /** Foreign label words → English (Open Food Facts taxonomies, ODbL). */
  synonyms?: Map<string, string>;
  model?: NutritionModel & { drink?: NutritionModel; rows?: Record<FactId, Forest & { exact: number; near: number }> };

  constructor(core: CoreFile) { this.ratings = ratingsOf(core); this.vocab = vocabOf(core); }
  addCosmetics(f: CoreFile): void { this.cosmetic = { ratings: ratingsOf(f), vocab: { ...vocabOf(f), rules: COSMETIC_RULES } }; }
  get hasCosmetics(): boolean { return !!this.cosmetic; }

  /** First letters of words the English names did not explain: which translation files to fetch. */
  untranslated(a: Analysis): string[] {
    const out = new Set<string>();
    for (const i of a.flat) if (!i.rating || i.hit?.how === 'typo' || i.hit?.how === 'head') for (const w of fold(i.node.name).split(/[^a-z0-9]+/)) if (w.length > 1) out.add(/^[a-z]/.test(w) ? w[0] : '0');
    return [...out];
  }

  /** Look up one ingredient name. */
  lookup(name: string, kind: Kind = 'food'): { hit: Hit; rating: Rating } | undefined {
    const c = kind === 'cosmetic' && this.cosmetic ? this.cosmetic : this;
    let hit = resolve(name, c.vocab);
    if (!hit && kind === 'cosmetic' && name.includes('/')) hit = name.split('/').map((p) => resolve(p, c.vocab)).find(Boolean); // "Aqua/Water/Eau"
    if (this.synonyms && (!hit || hit.how === 'typo' || hit.how === 'head')) {
      const en = this.translate(name); const h = en ? resolve(en, c.vocab, false) : undefined;
      if (h) hit = h;
    }
    const r = hit && c.ratings.get(hit.to);
    return hit && r ? { hit, rating: r } : undefined;
  }

  private translate(raw: string): string | undefined {
    const n = key(raw); const whole = this.synonyms!.get(n) ?? this.synonyms!.get(fold(raw).trim()); if (whole) return whole;
    const w = fold(raw).replace(/[^a-z0-9\s-]/g, ' ').trim().split(/\s+/); let changed = false;
    for (let len = Math.min(5, w.length); len; len--) for (let i = 0; i + len <= w.length; i++) {
      const p = w.slice(i, i + len).join(' '); if (p.length < 4 || p.includes('\u0000')) continue;
      const en = this.synonyms!.get(p); if (en) { w.splice(i, len, '\u0000' + en); changed = true; }
    }
    return changed ? w.join(' ').replace(/\u0000/g, '') : undefined;
  }

  analyze(text: string, o: AnalyzeOptions = {}): Analysis {
    const kind: Kind = !o.kind || o.kind === 'auto' ? detectKind(text) : o.kind;
    const profile = PROFILES[o.profile ?? DEFAULT_PROFILE];
    // cosmetic names carry the common name in brackets: "Helianthus Annuus (Sunflower) Seed Oil"
    const parsed = parseLabel(kind === 'cosmetic' ? text.replace(/\s*\([^(),]{2,40}\)\s+(?=[a-z])/gi, ' ') : text);
    const grade = (node: LabelNode): Item => {
      const kids = node.kids.map(grade);
      const noise = isNoise(key(node.name)) && !this.vocab.map.has(key(node.name));
      const found = noise ? undefined : this.lookup(node.name, kind);
      const r = found?.rating; let score = r ? scoreUnder(r, profile) : null; let tier: Tier | null = score === null ? null : tierOf(score);
      // "Seasoning (salt, garlic)" is judged by what is in the brackets, not as a mystery blend.
      if (r && r.basis === 'group' && /prepared|seasoning|Seasoning|Sauce/.test(r.cat + r.name) && kids.some((k) => k.rating)) { tier = null; score = null; }
      return { node, hit: found?.hit, rating: r, tier, score, noise, counted: false, kids };
    };
    const items = parsed.nodes.map(grade); const flat: Item[] = [];
    const walk = (i: Item) => { if (!i.noise || i.kids.length) flat.push(i); i.kids.forEach(walk); }; items.forEach(walk);
    const seen = new Map<Target, Item>();
    for (const i of flat) if (i.rating && i.tier !== null && !seen.has(i.rating.id)) seen.set(i.rating.id, i);
    const real = flat.filter((i) => !i.noise); const unrated = real.filter((i) => !i.rating && !i.kids.length);
    const concerns = [...seen.values()].filter((i) => i.tier! >= 1).sort((a, b) => b.tier! - a.tier! || a.score! - b.score!);
    const base = { kind, profile, items, flat: real, concerns, total: real.length, rated: real.length - unrated.length, unrated, claims: parsed.claims, allergens: parsed.allergens };
    if (kind === 'cosmetic') return { ...base, ...this.scoreCosmetic([...seen.values()]), organic: false, drink: false, facts: [], produce: 0 };
    return { ...base, ...this.scoreFood(items, [...seen.values()], profile, parsed.organic, parsed.body, o) } as Analysis;
  }

  /** What the nutrition estimator sees for a label; train-nutrition uses the same function. */
  features(items: Item[]) {
    const conv = (i: Item): Weighted => ({ target: i.rating?.id, minor: i.node.minor || i.rating?.trace, pct: i.node.pct, kids: i.kids.map(conv) });
    const tree = items.map(conv); const sh = shares(tree);
    const count = items.reduce(function n(a: number, i: Item): number { return a + 1 + i.kids.reduce(n, 0); }, 0);
    return { tree, sh, count, produce: producePct(sh) };
  }

  private scoreFood(items: Item[], distinct: Item[], p: Profile, organicGuess: boolean, body: string, o: AnalyzeOptions) {
    const lines: Analysis['lines'] = []; const W = p.weights;
    const { tree, sh, count, produce } = this.features(items);
    const lone = distinct.length === 1 ? distinct[0].rating!.cat : '';
    let drink = o.type === 'drink';
    if (!o.type || o.type === 'auto') { const d = this.model?.drink; drink = d ? estimate(d, vector(sh, d.targets, false, count)) >= 50 : looksLikeDrink(tree, body); }
    const type: FoodType = o.type && o.type !== 'auto' ? o.type : drink ? 'drink' : /^(?:oil \/ fat|dairy fat|animal fat|fat|oil)$/.test(lone) ? 'fat' : distinct[0]?.rating?.id === '=Cheese' && distinct.length < 9 ? 'cheese' : 'solid';
    let nutrition: Analysis['nutrition']; let facts: Fact[] = [];
    const ROWS: FactId[] = ['sugar', 'energy', 'satFat', 'sodium', 'fiber', 'protein'];
    if (o.nutrition) {
      const pts = nutriPoints(o.nutrition, type, produce);
      nutrition = { score: pointsToScore(pts.points, type === 'drink'), grade: nutriGrade(pts.points, type === 'drink'), estimated: false, points: pts, type };
      facts = ROWS.map((k) => fact(k, pts[k], false));
    } else if (this.model && sh.size) {
      // plain water is the one drink Nutri-Score always gives an A
      const s = lone === 'water' ? 100 : Math.round(estimate(this.model, vector(sh, this.model.targets, type === 'drink', count)));
      nutrition = { score: s, grade: s >= 90 ? 'A' : s >= 68 ? 'B' : s >= 30 ? 'C' : s >= 3 ? 'D' : 'E', estimated: true, type, error: this.model.mae };
      const m = this.model; if (m.rows) { const x = vector(sh, m.targets, type === 'drink', count); facts = ROWS.map((k) => fact(k, lone === 'water' ? 0 : run(m.rows![k], x), true)); }
    }
    const nPts = nutrition ? (W.nutrition * nutrition.score) / 100 : 0;
    let left = W.additives; let worst: Tier = 0;
    for (const i of distinct.filter((x) => x.rating!.additive && x.tier! > 0).sort((a, b) => b.tier! - a.tier!)) {
      const cost = Math.min(left, p.penalty[i.tier!] * (W.additives / 30)); i.counted = true; left -= cost; worst = Math.max(worst, i.tier!) as Tier;
      lines.push({ text: i.rating!.name, points: -Math.round(cost), tier: i.tier! });
    }
    // no-risk: a food with a cancer link (processed meat, palm oil) caps the score like an additive does
    const red = distinct.filter((i) => i.tier === 3 && (i.rating!.additive || (p.id === 'norisk' && i.rating!.carc))); if (red.length) worst = 3;
    const organic = o.organic === undefined || o.organic === 'auto' ? organicGuess : o.organic;
    const raw = nPts + left + (organic ? W.organic : 0); const cap = Math.max(1, p.cap[worst] - (worst === 3 ? p.extraRed * (red.length - 1) : 0));
    const score = distinct.length ? Math.round(clamp(Math.min(raw, cap), 1, 100)) : 0;
    const g = gradeOf(score);
    return { score, grade: { id: g.id, label: g.label }, parts: { nutrition: { got: Math.round(nPts), max: W.nutrition }, additives: { got: Math.round(left), max: W.additives }, organic: { got: organic ? W.organic : 0, max: W.organic } }, nutrition, facts, produce, organic, drink: type === 'drink', capped: raw > cap ? cap : undefined, lines };
  }

  /** Yuka's published cosmetics method: the worst ingredient sets the range, the rest take points off. */
  private scoreCosmetic(distinct: Item[]) {
    const lines: Analysis['lines'] = []; const bad = distinct.filter((i) => i.tier! > 0).sort((a, b) => b.tier! - a.tier! || Number(!!b.rating!.serious) - Number(!!a.rating!.serious));
    const worst = (bad[0]?.tier ?? 0) as Tier; let score: number = COSMETIC.cap[worst];
    const table = { 1: COSMETIC.yellow, 2: COSMETIC.orange, 3: COSMETIC.red } as const;
    bad.forEach((i, n) => {
      const s = !!i.rating!.serious; i.counted = true;
      const cost = worst < 2 ? (s ? COSMETIC.mild.serious : /and|,/.test(i.rating!.why.slice(0, 80)) ? COSMETIC.mild.several : COSMETIC.mild.one) : n === 0 ? 0 : table[i.tier as 1 | 2 | 3][s ? 0 : 1];
      score -= cost; lines.push({ text: i.rating!.name, points: -cost, tier: i.tier! });
    });
    score = distinct.length ? clamp(Math.round(score), worst < 2 ? COSMETIC.mild.floor : 1, 100) : 0;
    const g = gradeOf(score);
    return { score, grade: { id: g.id, label: g.label }, lines, capped: worst > 1 ? COSMETIC.cap[worst] : undefined };
  }
}
