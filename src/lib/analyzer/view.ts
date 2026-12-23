/**
 * What the result screen shows, worked out from a graded label. Plain data only, so the home page
 * can render a sample at build time and the browser can render a pasted label the same way.
 */
import { HAZARDS, type HazardId } from '../../config/hazards';
import { EVERYDAY, type GradeId, type ProfileId } from '../../config/grading';
import type { Analysis, Item, Rating, Source, Tier } from '../engine/engine';
import type { Fact } from '../engine/nutrition';
import { fold } from '../engine/text';
import { iconFor, type IconId } from './icon-map';

export interface Card {
  id: string; name: string; /** The rated group, when the label used another name ("Propylparaben" → "Parabens"). */ group?: string; e?: string; cat: string; icon: IconId; tier: Tier; score: number; additive: boolean; cancer: boolean;
  tags: HazardId[]; sure?: 1 | 2 | 3; is?: string; deal?: string; why: string; evidence: string; sources: Source[];
}
export interface Seg { text: string; id?: string; tier: Tier | null; kids: Seg[] }
export interface View {
  kind: 'food' | 'cosmetic'; profile: ProfileId; score: number; grade: GradeId; label: string; headline: string;
  facts: Fact[]; serving?: number; ml?: boolean; estimated: boolean; produce: number; organic: boolean;
  segs: Seg[]; cards: Record<string, Card>; additives: string[]; others: string[];
  total: number; rated: number; unknown: string[];
  parts?: Analysis['parts']; capped?: number; error?: number;
}

/** Cancer first: it is what decides the score. */
const byWeight = (t: HazardId[]) => [...t].sort((a, b) => +(HAZARDS[b].kind === 'cancer') - +(HAZARDS[a].kind === 'cancer'));
export function cardOf(r: Rating, tier: Tier = r.tier, score = r.score): Card {
  return { id: r.id, name: r.name, e: r.e, cat: r.cat, icon: iconFor(r.cat, r.name), tier, score, additive: r.additive, cancer: !!r.carc, tags: byWeight(r.tags), sure: r.sure, is: r.is, deal: r.deal, why: r.carcWhy ? `${r.carcWhy}. ${r.why}` : r.why, evidence: r.evidence, sources: r.sources.slice(0, 3) };
}

const ACRONYM = /^(?:bht|bha|tbhq|msg|epg|edta|bcaa|dha|epa|mct|imo|dl|ci|peg|ppg|bpa|[a-z]?\d+|e\d+|ii?i?|iv|fd&c|d&c)$/i;
/** "SODIUM NITRITE" → "Sodium nitrite" */
function tidy(s: string): string {
  const t = s.trim().split(/\s+/).map((w) => (ACRONYM.test(w) ? w.toUpperCase() : w.toLowerCase())).join(' '); return t ? t[0].toUpperCase() + t.slice(1) : t;
}
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

function headline(a: Analysis, reds: Item[]): string {
  if (!a.rated) return 'We could not find an ingredient we know in that text.';
  if (reds.length) {
    const c = reds.filter((i) => i.rating!.carc).length; const n = plural(reds.length, 'high-risk ingredient');
    const why = c === reds.length ? (c === 1 ? ' with a cancer link' : ', all with a cancer link') : c ? `, ${c} with a cancer link` : '';
    return a.profile.id === 'norisk' && a.kind === 'food' ? `${n}${why}. One is enough to make it Bad.` : `${n}${why}.`;
  }
  const mild = a.concerns.filter((i) => i.rating!.additive).length;
  if (a.kind === 'cosmetic') return mild ? `Nothing high-risk. ${plural(mild, 'ingredient')} to know about.` : 'Nothing to worry about in here.';
  // "Go easy on the red meat": the everyday foods that cost points
  const easy = [...new Set(a.concerns.filter((i) => i.counted && !i.rating!.additive).map((i) => EVERYDAY[i.rating!.id.slice(1)]?.say ?? (i.rating!.id === 'alcohol' ? 'alcohol' : '')).filter(Boolean))].slice(0, 2);
  const worst = a.facts.filter((f) => !f.good && f.id !== 'fiber' && f.id !== 'protein').sort((x, y) => y.level - x.level)[0];
  const food = easy.length ? ` Go easy on the ${easy.join(' and ')}.` : worst ? ` ${worst.text}${worst.estimated ? ', by our guess' : ''}.` : '';
  return (mild ? `Nothing high-risk. ${plural(mild, 'additive')} worth knowing about.` : 'No risky additives.') + food;
}

export function toView(a: Analysis, nutrition?: { serving?: number; ml?: boolean } | null): View {
  const cards: Record<string, Card> = {};
  const seg = (i: Item): Seg => {
    if (i.rating && i.tier !== null && !cards[i.rating.id]) cards[i.rating.id] = cardOf(i.rating, i.tier, i.score!);
    return { text: i.node.raw || i.node.name, id: i.tier !== null ? i.rating?.id : undefined, tier: i.tier, kids: i.kids.map(seg) };
  };
  const segs = a.items.map(seg);
  // Call an ingredient what the label calls it, unless that is already in our name for it.
  const said = new Map<string, Set<string>>(); for (const i of a.flat) if (i.rating && cards[i.rating.id]) (said.get(i.rating.id) ?? said.set(i.rating.id, new Set()).get(i.rating.id)!).add(tidy(i.node.name));
  for (const [id, names] of said) { const c = cards[id]; const list = [...names]; if (!c.name.includes(' / ') && list.some((n) => fold(c.name).includes(fold(n)) || fold(n).includes(fold(c.name)))) continue; c.group = c.name; c.name = list.length > 2 ? `${list.slice(0, 2).join(', ')} and ${list.length - 2} more` : list.join(' and '); if (c.name.length > 60) { c.name = c.group; c.group = undefined; } } const reds = a.concerns.filter((i) => i.tier === 3);
  return {
    kind: a.kind, profile: a.profile.id, score: a.score, grade: a.grade.id, label: a.grade.label, headline: headline(a, reds),
    facts: a.facts, serving: nutrition?.serving, ml: nutrition?.ml, estimated: !!a.nutrition?.estimated, produce: Math.round(a.produce), organic: a.organic, segs, cards,
    additives: a.concerns.filter((i) => i.rating!.additive).map((i) => i.rating!.id), others: a.concerns.filter((i) => !i.rating!.additive).map((i) => i.rating!.id),
    total: a.total, rated: a.rated, unknown: [...new Set(a.unrated.map((i) => i.node.raw || i.node.name))], parts: a.parts, capped: a.capped, error: a.nutrition?.error,
  };
}
