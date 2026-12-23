/**
 * One rating per ingredient, under both grading profiles:
 *   noRisk (the default): any cancer link, even a possible one, is high risk, except the short list of
 *   everyday foods in src/config/grading.ts. Never softer than Yuka-style.
 *   yuka: the tier Yuka published, or its published test applied to our evidence.
 */
import { ADDITIVES, type Additive, type Carc } from '../../data/additives';
import { PLAIN, type Plain } from '../../data/plain';
import { EVERYDAY } from '../../config/grading';
import { COUNTED_FATS, FOOD_CATEGORIES, NOT_COUNTED, TIER_OVERRIDE, type Tier } from '../../data/yuka-style';
import { FAMILIES } from './families';
import type { Target } from './match';

export interface Rating {
  id: Target;
  name: string;
  cat: string;
  score: number;                 // no-risk, 1–100; its colour band is the tier
  yuka: number;                  // Yuka-style, 1–100
  why: string;
  evidence: string;
  e?: string;
  additive: boolean;             // counts in the additives share of a product score
  published: boolean;            // the Yuka-style tier was published by Yuka itself
  basis: 'reviewed' | 'group';   // its own entry, or rated as part of a food family
  carc?: Carc;
  plain?: Plain;
  entry?: Additive;
}

const BAND: Record<Tier, [number, number]> = { 3: [1, 24], 2: [25, 49], 1: [50, 74], 0: [75, 100] };
export const tierOf = (s: number): Tier => (s < 25 ? 3 : s < 50 ? 2 : s < 75 ? 1 : 0);
const PUBLISHED: Record<string, Tier> = { green: 0, yellow: 1, orange: 2, red: 3 };
/** Cancer evidence, strongest first → no-risk score. All of it is in the red band. */
const CANCER: Record<string, number> = { known: 2, probable: 4, possible: 6, link: 12 };
export const carcScore = (c: Carc, tags: string[] = []): number => CANCER[tags.find((t) => CANCER[t]) ?? (c.level === 'classified' ? 'possible' : 'link')];

function rateEntry(a: Additive): Rating {
  const o = TIER_OVERRIDE[a.name]; const plain = PLAIN.get(a.name); const every = EVERYDAY[a.name];
  const own: Tier = a.carc ? (a.carc.level === 'classified' ? 3 : 2) : tierOf(a.score);
  const tier = a.yuka ? PUBLISHED[a.yuka] : o ? o.tier : own;
  const [lo, hi] = BAND[tier];
  // Keep our own number when it already sits in the tier's band; otherwise the nearest sensible point in it.
  const base = o && !a.yuka ? o.score : a.carc ? (tier === 3 ? (a.carc.level === 'classified' ? 5 : 15) : Math.round((lo + hi) / 2)) : a.score;
  const yuka = Math.max(lo, Math.min(hi, base));
  const score = Math.min(yuka, every ? every.score : a.carc ? carcScore(a.carc, plain?.tags) : a.score);
  const carc = every && every.score >= 75 ? undefined : a.carc; // too little of it to put a cancer tag on
  const cat = a.cat ?? 'other';
  const additive = COUNTED_FATS.has(a.name) || (!FOOD_CATEGORIES.has(cat) && !NOT_COUNTED.has(a.name));
  return { id: '=' + a.name, name: a.name, cat, score, yuka, why: a.why ?? '', evidence: a.evidence ?? '', e: a.code || undefined, additive, published: !!a.yuka, basis: 'reviewed', carc, plain, entry: a };
}

const RATINGS = new Map<Target, Rating>();
for (const a of ADDITIVES) if (!RATINGS.has('=' + a.name)) RATINGS.set('=' + a.name, rateEntry(a));
for (const [id, f] of Object.entries(FAMILIES)) {
  const plain = PLAIN.get(f.label);
  const every = EVERYDAY[f.label];
  RATINGS.set(id, { id, name: f.label, cat: f.cat, score: every ? every.score : f.carc ? carcScore(f.carc, plain?.tags) : f.score, yuka: f.score, why: f.why, evidence: '', additive: !!f.additive, published: false, basis: 'group', carc: f.carc, plain });
}

export function rating(t: Target): Rating | undefined { return RATINGS.get(t); }
export function allRatings(): Rating[] { return [...RATINGS.values()]; }

/** Used in traces whatever its place on the list: vitamins, enzymes, colours, gums, preservatives. */
const BULK_ADDITIVE = /^(?:Modified starch|Polydextrose|Glycerol|Allulose|Erythritol|Xylitol|Sorbitol|Maltitol|Mannitol|Lactitol .*|Isomalt|Fully hydrogenated .*|Partially hydrogenated .*|Food acids and salts|Prepared food)$/;
export function isTrace(t: Target): boolean {
  const r = RATINGS.get(t); if (!r) return false;
  return t === '=Added vitamins and minerals' || t === 'culture' || r.cat === 'enzyme' || r.cat === 'vitamin / mineral fortificant' || r.cat === 'colour (natural)' || (r.additive && !BULK_ADDITIVE.test(r.name));
}
