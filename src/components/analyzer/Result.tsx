/** The graded label: score, marked-up ingredients, what to watch out for, what is good. */
import { useId, type ReactNode } from 'react';
import { HAZARDS, SURE, type HazardId, type Zone } from '../../config/hazards';
import { TIER_LABEL } from '../../config/grading';
import type { Tier } from '../../lib/engine/engine';
import { cutsOf, PROTEIN_SHARE, type Fact } from '../../lib/engine/nutrition';
import type { Card, Seg, View } from '../../lib/analyzer/view';
import { Body, CatIcon, Chevron, FactIcon, HazardIcon } from './icons';

const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
const RISK = TIER_LABEL;
const upper = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Three bars: how solid the evidence is, so a precaution never looks like a proven harm. */
function Sure({ level }: { level: 1 | 2 | 3 }) {
  return <p className="az-sure"><span className="az-sure__bars" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= level ? 'on' : ''} />)}</span><span><b>How sure?</b> {SURE[level]}</span></p>;
}
function Tags({ tags, max = 9 }: { tags: HazardId[]; max?: number }) {
  return <span className="az-tags">{tags.slice(0, max).map((t) => <span key={t} className={`az-tag az-tag--${HAZARDS[t].kind}`}><HazardIcon id={t} />{HAZARDS[t].label}</span>)}</span>;
}

/** Everything about one ingredient: the figure, the tags, plain words, how sure, sources. */
export function CardBody({ c }: { c: Card }) {
  const zones = [...new Set(c.tags.map((t) => (HAZARDS[t] as { zone?: Zone }).zone).filter((z): z is Zone => !!z))];
  return (
    <div className="az-card" data-tone={c.tier}>
      <div className="az-card__pic">{zones.length ? <Body zones={zones} /> : <span className="az-card__big"><CatIcon id={c.icon} size={56} /></span>}</div>
      <div className="az-card__txt">
        {c.tags.length > 0 && <Tags tags={c.tags} />}
        {c.group && <p className="az-group">Rated as: {c.group}</p>}
        {c.is ? <><p><b>What it is.</b> {c.is}</p><p><b>The deal.</b> {c.deal}</p></> : <p>{upper(c.why)}</p>}
        {c.sure && c.tier > 0 && <Sure level={c.sure} />}
        <details className="az-src"><summary>Where this comes from</summary>
          {c.is && <p>{upper(c.why)}</p>}{c.evidence && <p>{c.evidence}</p>}
          <ul>{c.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.org}: {s.title}</a></li>)}</ul>
        </details>
      </div>
    </div>
  );
}

export function IngredientRow({ c, open, id }: { c: Card; open?: boolean; id?: string }) {
  return (
    <details className="az-ing" data-tone={c.tier} open={open} id={id}>
      <summary>
        <span className="az-pic"><CatIcon id={c.icon} /></span>
        <span className="az-ing__name"><b>{c.name}</b><small>{c.tags.length ? HAZARDS[c.tags[0]].label : upper(c.cat)}</small></span>
        <span className="az-ing__score"><b>{c.score}</b><small>{RISK[c.tier]}</small></span><Chevron />
      </summary>
      <CardBody c={c} />
    </details>
  );
}

function Row({ icon, name, text, value, tone, open, children }: { icon: ReactNode; name: string; text: string; value?: string; tone: Tier | 'g'; open?: boolean; children?: ReactNode }) {
  const head = <><span className="az-pic">{icon}</span><span className="az-row__name"><b>{name}</b><small>{text}</small></span><span className="az-row__val">{value}</span><i className="az-dot" aria-hidden="true" /></>;
  return children ? <details className="az-row" data-tone={tone} open={open}><summary>{head}<Chevron /></summary><div className="az-row__in">{children}</div></details> : <div className="az-row az-row--flat" data-tone={tone}>{head}<span /></div>;
}

const FACT_NAME: Record<Fact['id'], string> = { sugar: 'Sugar', energy: 'Calories', satFat: 'Saturated fat', sodium: 'Salt', fiber: 'Fiber', protein: 'Protein' };
const unit = (id: Fact['id']) => (id === 'energy' ? ' cal' : id === 'sodium' ? ' mg' : ' g');
const round = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
function FactRow({ f, v }: { f: Fact; v: View }) {
  const drink = !!v.ml; const share = f.share !== undefined; const cuts = share ? PROTEIN_SHARE : cutsOf(f.id, drink); const u = unit(f.id); const per = v.ml ? '100 ml' : '100 g'; const bonus = cuts.length === 2; const last = cuts[cuts.length - 1] * (bonus ? 1.6 : 1.45);
  const known = f.amount !== undefined; const serving = known && v.serving ? (f.amount! * v.serving) / 100 : undefined;
  const edges = [0, ...cuts, last]; const w = 100 / (edges.length - 1); const lo = edges[f.level]; const hi = edges[f.level + 1];
  const now = share ? f.share! : f.amount ?? 0;
  const at = known ? (f.level + Math.min(1, Math.max(0, (now - lo) / (hi - lo || 1)))) * w : (f.level + 0.5) * w;
  const tones = bonus ? ['n', 'g', 0] : [0, 'g', 2, 3]; const tone = (tones[f.level] === 'n' ? 1 : tones[f.level]) as Tier | 'g';
  return (
    <Row icon={<FactIcon id={f.id} />} name={FACT_NAME[f.id]} text={f.text} value={serving !== undefined ? `${round(serving)}${u}` : known ? `${round(f.amount!)}${u}` : 'guess'} tone={tone}>
      <div className="az-gauge" aria-hidden="true"><span className="az-gauge__pin" style={{ left: `${Math.min(98, Math.max(2, at))}%` }} />{tones.map((t, i) => <i key={i} data-tone={t} />)}</div>
      <div className="az-gauge__cuts" aria-hidden="true">{cuts.map((c, i) => <span key={i} style={{ left: `${(i + 1) * w}%` }}>{round(c)}{share ? '%' : u}</span>)}</div>
      <p>{known ? <>{serving !== undefined && <>{round(serving)}{u} in one serving ({round(v.serving!)} {v.ml ? 'ml' : 'g'}), which is </>}{round(f.amount!)}{u} per {per}. {share ? `${f.share}% of the calories come from protein. Under EU rules a food needs 12% to be called a source of protein and 20% to be called high in it.` : `The marks above are per ${per}, from the Nutri-Score scale.`}</>
        : <>This is a guess from the ingredient list and its order. It lands in the right color {f.exact}% of the time. Add the nutrition facts to get the real number.</>}</p>
    </Row>
  );
}

/** The ingredient list set again with every name lit in its rating color. */
function Marked({ segs, onPick }: { segs: Seg[]; onPick: (id: string) => void }) {
  let n = 0;
  // The punctuation after a name travels with it, so no line starts with a comma.
  const walk = (list: Seg[], close = ''): ReactNode => list.map((s, i) => {
    const k = n++; const end = i < list.length - 1 ? ',' : close; const tail = s.kids.length ? ' (' : end;
    const name = s.id ? <button type="button" className="az-mark" data-tone={s.tier ?? undefined} style={{ animationDelay: `${Math.min(k * 28, 620)}ms` }} onClick={() => onPick(s.id!)}>{s.text}</button> : <span className={s.kids.length ? 'az-plain' : 'az-mark az-mark--none'}>{s.text}</span>;
    return <span key={i}><span className="az-w">{name}{tail}</span>{s.kids.length > 0 && walk(s.kids, ')' + end)}{i < list.length - 1 ? ' ' : ''}</span>;
  });
  return <p className="az-label">{walk(segs)}</p>;
}

const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
/** "5 additives, 2 high risk" */
function tally(cards: Card[], one: string, many?: string): string {
  const by = [3, 2, 1].map((t) => cards.filter((c) => c.tier === t).length); const worst = by.findIndex((x) => x > 0);
  const w = ['high risk', 'moderate risk', 'limited risk'][worst]; return cards.length === by[worst] ? `${count(cards.length, one, many)}, ${cards.length > 1 ? 'all ' : ''}${w}` : `${count(cards.length, one, many)}, ${by[worst]} ${w}`;
}

export function ScoreHead({ v, as: H = 'h2' }: { v: View; as?: 'h2' | 'h3' }) {
  return (
    <header className={`az-score az-score--${v.grade}`}>
      <p className="az-score__num"><b>{v.score}</b><span>/100</span></p>
      <div><H className="az-score__word">{v.label}</H><p className="az-score__why">{v.headline}</p></div>
      <div className="az-meter" aria-hidden="true"><i data-tone="3" /><i data-tone="2" /><i data-tone="g" /><i data-tone="0" /><span style={{ left: `${v.score}%` }} /></div>
    </header>
  );
}

export default function Result({ v, as }: { v: View; as?: 'h2' | 'h3' }) {
  const uid = slug(useId()); const card = (id: string) => v.cards[id]; const dom = (id: string) => `i${uid}${slug(id)}`;
  const adds = v.additives.map(card); const others = v.others.map(card); const worst = (adds[0]?.tier ?? 0) as Tier; const main = [...adds, ...others].sort((a, b) => b.tier - a.tier || a.score - b.score)[0];
  const fine = Object.values(v.cards).filter((c) => c.tier === 0); const badFacts = v.facts.filter((f) => !f.good && f.id !== 'fiber' && f.id !== 'protein').sort((a, b) => b.level - a.level); const goodFacts = v.facts.filter((f) => f.good);
  const pick = (id: string) => {
    const el = document.getElementById(dom(id)); if (!el) return;
    for (let p: HTMLElement | null = el; p; p = p.parentElement) if (p instanceof HTMLDetailsElement) p.open = true;
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.querySelector('summary')?.focus({ preventScroll: true });
  };
  const list = (cs: Card[]) => <div className="az-list">{cs.map((c) => <IngredientRow key={c.id} c={c} id={dom(c.id)} open={c === main && c.tier > 1} />)}</div>;
  const word = v.kind === 'cosmetic' ? 'ingredient' : 'additive';
  const addRow = adds.length > 0 && <Row icon={<CatIcon id="flask" />} name={v.kind === 'cosmetic' ? 'Ingredients to know' : 'Additives'} text={tally(adds, word)} value={String(adds.length)} tone={worst} open={worst > 1}>{list(adds)}</Row>;
  const otherWorst = (others[0]?.tier ?? 0) as Tier;
  const otherRow = others.length > 0 && <Row icon={<CatIcon id="prepared" />} name="Other ingredients" text={tally(others, 'ingredient') + (others.some((c) => c.cancer) ? ', cancer link' : '')} value={String(others.length)} tone={otherWorst} open={main && !main.additive && main.tier > 2}>{list(others)}</Row>;
  const watch = [worst > 1 && addRow, otherWorst > 1 && otherRow, ...badFacts.map((f) => <FactRow key={f.id} f={f} v={v} />)].filter(Boolean);
  const good = [...goodFacts.map((f) => <FactRow key={f.id} f={f} v={v} />), !adds.length && v.rated > 0 && <Row key="na" icon={<CatIcon id="antioxidant" />} name="Additives" text={v.kind === 'cosmetic' ? 'Nothing to flag' : 'No risky additives'} value="0" tone={0} />, v.produce >= 40 && <Row key="fv" icon={<CatIcon id="fruit" />} name="Fruit, veg, beans and nuts" text="Makes up a good part of it" value={`~${v.produce}%`} tone={0} />, v.organic && <Row key="org" icon={<CatIcon id="plant" />} name="Organic" text="Marked organic on the label" value="+10" tone={0} />].filter(Boolean);
  const okay = [worst === 1 && addRow, otherWorst === 1 && otherRow].filter(Boolean);
  return (
    <div className="az-result">
      <ScoreHead v={v} as={as} />
      <section className="az-sec"><h3 className="az-h">What's in it</h3><Marked segs={v.segs} onPick={pick} />
        <p className="az-note">Tap any ingredient to see what it is.{v.unknown.length > 0 && <> We don't know {v.unknown.length === 1 ? 'one of these' : `${v.unknown.length} of these`} yet, so {v.unknown.length === 1 ? 'it is' : 'they are'} left out of the score: {v.unknown.slice(0, 5).join(', ')}{v.unknown.length > 5 ? '…' : ''}.</>}</p></section>
      {watch.length > 0 && <section className="az-sec"><h3 className="az-h">Watch out for</h3>{watch.map((x, i) => <div key={i}>{x}</div>)}</section>}
      {okay.length > 0 && <section className="az-sec"><h3 className="az-h">Not a big deal</h3>{okay.map((x, i) => <div key={i}>{x}</div>)}</section>}
      {good.length > 0 && <section className="az-sec"><h3 className="az-h">The good stuff</h3>{good.map((x, i) => <div key={i}>{x}</div>)}</section>}
      {fine.length > 0 && <details className="az-more"><summary>{count(fine.length, 'ingredient')} with no known risk<Chevron /></summary>{list(fine)}</details>}
      {v.parts && <details className="az-more"><summary>How this score was worked out<Chevron /></summary>
        <table className="az-sum"><tbody>
          <tr><th scope="row">Nutrition{v.estimated && <small>Guessed from the ingredients, usually within about {Math.round(v.error ?? 13)} points out of 100</small>}</th><td>{v.parts.nutrition.got} / {v.parts.nutrition.max}</td></tr>
          <tr><th scope="row">Additives</th><td>{v.parts.additives.got} / {v.parts.additives.max}</td></tr>
          <tr><th scope="row">Organic</th><td>{v.parts.organic.got} / {v.parts.organic.max}</td></tr>
          {v.capped !== undefined && <tr><th scope="row">Highest score allowed<small>{worst === 3 || otherWorst === 3 ? 'Because of the high-risk ingredients' : 'Because of a moderate-risk additive'}</small></th><td>{v.capped}</td></tr>}
        </tbody></table></details>}
    </div>
  );
}
