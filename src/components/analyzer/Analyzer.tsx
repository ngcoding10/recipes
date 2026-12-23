/** The label checker: paste or photograph a label, get the graded result. Starts on a real sample. */
import { useEffect, useRef, useState } from 'react';
import { PROFILES, type ProfileId } from '../../config/grading';
import type { Nutrition } from '../../lib/engine/nutrition';
import { productNutrition, type FoodType } from '../../lib/engine/nutrition';
import type { Kind } from '../../lib/engine/engine';
import { getEngine, grade } from '../../lib/analyzer/load';
import { EMPTY, filled, readFacts, toNutrition, type Field, type Form } from '../../lib/analyzer/facts';
import { toView, type View } from '../../lib/analyzer/view';
import { typedEarly } from '../../lib/early';
import { SAMPLES, type Sample } from '../../data/samples';
import { CameraIcon } from './icons';
import Result from './Result';

const FIELDS: Array<[Field, string, string]> = [['serving', 'Serving size', 'g'], ['kcal', 'Calories', ''], ['satFat', 'Saturated fat', 'g'], ['sodium', 'Sodium', 'mg'], ['sugar', 'Total sugars', 'g'], ['fiber', 'Fiber', 'g'], ['protein', 'Protein', 'g']];
interface Job { text: string; nutrition: Nutrition | null; type?: FoodType; sample?: string }
const sampleJob = (s: Sample): Job => ({ text: s.text, nutrition: productNutrition(s.row), type: s.type, sample: s.id });

export default function Analyzer({ base, first }: { base: string; first: View }) {
  const [text, setText] = useState(''); const [form, setForm] = useState<Form>(EMPTY); const [auto, setAuto] = useState(false);
  const [job, setJob] = useState<Job>(() => sampleJob(SAMPLES[0])); const [view, setView] = useState(first);
  const [profile, setProfile] = useState<ProfileId>(first.profile); const [kind, setKind] = useState<Kind | 'auto'>('auto');
  const [busy, setBusy] = useState(''); const [progress, setProgress] = useState(0); const [error, setError] = useState('');
  const box = useRef<HTMLTextAreaElement>(null); const out = useRef<HTMLDivElement>(null); const camera = useRef<HTMLInputElement>(null); const run = useRef(0);

  // Fetch the grader as soon as someone shows interest, so the first grade feels instant.
  const warm = () => { getEngine(base).catch(() => {}); };
  const start = async (j: Job, p = profile, k = kind, move = false) => {
    const me = ++run.current; setError(''); setBusy('Grading');
    try {
      const a = await grade(base, j.text, { profile: p, kind: j.sample ? 'food' : k, nutrition: j.nutrition, type: j.type });
      if (me !== run.current) return;
      if (!a.rated) { setError('We could not find an ingredient list in that. Paste just the ingredients, or try a closer, straighter photo.'); return; }
      setJob(j); setView(toView(a, j.nutrition));
      if (move) requestAnimationFrame(() => { const el = out.current; if (!el) return; const r = el.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.45) el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); });
    } catch { if (me === run.current) setError('The ingredient data could not be loaded. Check your connection and try again.'); } finally { if (me === run.current) setBusy(''); }
  };
  const submit = (t = text, f = form) => {
    if (!t.trim()) { setError('Paste an ingredient list first.'); box.current?.focus(); return; }
    let n: Nutrition | null = null; const read = !filled(f) || auto ? readFacts(t) : null; const use = read ?? f;
    if (read) { setForm(read); setAuto(true); }
    if (filled(use)) { const x = toNutrition(use); if (!x.nutrition) { setError(`To use the nutrition facts we also need: ${x.missing.map((m) => FIELDS.find((y) => y[0] === m)![1].toLowerCase()).join(', ')}.`); return; } n = x.nutrition; }
    void start({ text: t, nutrition: n }, profile, kind, true);
  };
  const onPhoto = async (file?: File) => {
    if (!file) return; setError(''); warm();
    try { const { readPhoto } = await import('../../lib/analyzer/photo'); const t = await readPhoto(file, (s, d) => { setBusy(s); setProgress(d); }); setBusy(''); setProgress(0); if (!t) { setError('No text found in that photo. Try a closer, straighter one in good light.'); return; } setText(t); submit(t); }
    catch (e) { setBusy(''); setProgress(0); setError(e instanceof Error && e.message ? e.message : 'That photo could not be read. You can paste the text instead.'); }
  };
  useEffect(() => { // a label typed before the script arrived, or handed over by the Products page or a shared link
    const early = typedEarly(box.current); if (early.value.trim()) { setText(early.value); warm(); if (early.sent) submit(early.value); }
    try { const t = sessionStorage.getItem('pantry.scanText'); if (t) { sessionStorage.removeItem('pantry.scanText'); setText(t); submit(t); } } catch { /* private mode */ }
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500)); idle(() => { if (matchMedia('(min-width: 900px)').matches) warm(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickSample = (s: Sample) => { setText(''); setForm(EMPTY); setAuto(false); void start(sampleJob(s)); };
  const setField = (k: Field, v: string) => { setAuto(false); setForm((f) => ({ ...f, [k]: v })); };
  const sample = SAMPLES.find((s) => s.id === job.sample);
  return (
    <div className="az" onPointerEnter={warm}>
      <form className="az-in" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <label className="az-in__lab" htmlFor="az-text">Ingredient list</label>
        <textarea id="az-text" ref={box} className="az-in__box" rows={7} value={text} onFocus={warm} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-describedby={error ? 'az-err' : undefined}
          placeholder="Paste it here: water, sugar, palm oil, soy lecithin, Red 40…" />
        <div className="az-in__go">
          <button type="submit" className="btn btn--primary" disabled={!!busy}>{busy ? 'Working…' : 'Grade this label'}</button>
          <button type="button" className="btn btn--outline" disabled={!!busy} onClick={() => camera.current?.click()}><CameraIcon />Use a photo</button>
          <input ref={camera} type="file" accept="image/*" hidden aria-label="Photo of the label" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <div role="status" className="az-in__status">{busy && busy !== 'Grading' && <><span>{busy}{progress > 0 ? ` ${Math.round(progress * 100)}%` : '…'}</span><progress max={1} value={progress || undefined} /></>}</div>
        {error && <p className="notice notice--red" id="az-err" role="alert">{error}</p>}
        <details className="az-facts" open={auto || undefined}>
          <summary>Add nutrition facts <small>optional, for real sugar and calorie numbers</small></summary>
          {auto && <p className="az-note">We read these from your text. Fix anything that looks off, then grade again.</p>}
          <fieldset><legend className="visually-hidden">Nutrition facts</legend>
            <div className="az-facts__per" role="group" aria-label="Amounts are"><button type="button" className="choice" aria-pressed={form.per === 'serving'} onClick={() => setForm((f) => ({ ...f, per: 'serving' }))}>Per serving</button><button type="button" className="choice" aria-pressed={form.per === '100'} onClick={() => setForm((f) => ({ ...f, per: '100' }))}>Per 100 g</button></div>
            {FIELDS.filter(([k]) => k !== 'serving' || form.per === 'serving').map(([k, l, u]) => <label key={k}><span>{l}</span><span className="az-facts__in"><input inputMode="decimal" autoComplete="off" value={form[k]} onChange={(e) => setField(k, e.target.value)} />{k === 'serving' ? <button type="button" onClick={() => setForm((f) => ({ ...f, ml: !f.ml }))} aria-label={`Serving size in ${form.ml ? 'milliliters' : 'grams'}, switch`}>{form.ml ? 'ml' : 'g'}</button> : <em>{u}</em>}</span></label>)}
          </fieldset>
        </details>
        <div className="az-try"><p>No packet handy? Try a real one:</p><div>{SAMPLES.map((s) => <button key={s.id} type="button" className="choice" aria-pressed={job.sample === s.id} onClick={() => pickSample(s)}>{s.name}</button>)}</div></div>
      </form>

      <div className="az-out" ref={out} tabIndex={-1} aria-live="polite" aria-busy={busy === 'Grading'} aria-label="Result">
        <p className="az-out__tag">{sample ? <><b>{sample.name}</b> A real US label, brand left off</> : <><b>Your label</b> {view.rated} of {view.total} ingredients recognized{view.kind === 'cosmetic' ? ', graded as a cosmetic' : ''}</>}</p>
        <Result key={`${job.text}|${view.profile}|${view.kind}|${view.score}`} v={view} />
        <div className="az-mode">
          {view.kind === 'food' && <div role="group" aria-label="How to grade">{(Object.keys(PROFILES) as ProfileId[]).map((p) => <button key={p} type="button" className="choice" aria-pressed={profile === p} onClick={() => { setProfile(p); void start(job, p); }}>{PROFILES[p].label}</button>)}<small>{PROFILES[profile].blurb}</small></div>}
          {!sample && <div role="group" aria-label="What is it"><button type="button" className="choice" aria-pressed={view.kind === 'food'} onClick={() => { setKind('food'); void start(job, profile, 'food'); }}>Food</button><button type="button" className="choice" aria-pressed={view.kind === 'cosmetic'} onClick={() => { setKind('cosmetic'); void start(job, profile, 'cosmetic'); }}>Cosmetic</button></div>}
        </div>
        <p className="az-note">General information about ingredients, not medical advice.</p>
      </div>
    </div>
  );
}
