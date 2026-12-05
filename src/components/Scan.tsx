import { useEffect, useMemo, useRef, useState } from 'react';
import { analyzeLabel, buildDataset, type Dataset, type LabelAnalysis, type ProductKind, type ScoringMode } from '../lib/label';
import { CARC_LABEL, RISK_LABEL, type Carc } from '../data/additives';
type LabelCheck = { score: number }; type Usage = { used: number; limit: number };
import { useAccount } from '../lib/useAccount';
import { sourcesForAdditive, sourcesForRow, evidenceLabel, type SourceRef } from '../lib/sources';

type Stage = 'idle' | 'ocr' | 'ready' | 'error';
type KindChoice = ProductKind | 'auto';

const KIND_LABEL: Record<ProductKind, string> = { food: 'Food', cosmetic: 'Cosmetic', household: 'Household' };

function ScoreRing({ score, grade, label, sub }: { score: number; grade: string; label: string; sub?: string }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className={`score score--${grade}`}>
      <div className="score__ring" role="img" aria-label={`Score ${score} out of 100, ${label}`}>
        <svg viewBox="0 0 132 132">
          <circle className="score__ring-bg" cx="66" cy="66" r={r} />
          <circle className="score__ring-fg" cx="66" cy="66" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
        </svg>
        <div className="score__num"><strong>{score}</strong><small>/ 100</small></div>
      </div>
      <div>
        <div className="score__grade">{label}</div>
        {sub && <p className="score__sum">{sub}</p>}
      </div>
    </div>
  );
}

function gradeOf(score: number) {
  return score >= 75 ? ['excellent', 'Excellent'] : score >= 50 ? ['good', 'Good'] : score >= 25 ? ['poor', 'Poor'] : ['bad', 'Bad'];
}

/** Shrink a photo before OCR so phones stay fast; returns a Blob. */
async function downscale(file: File, maxSide = 1800): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    if (scale === 1) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.92));
  } finally { URL.revokeObjectURL(url); }
}

function YukaPill(_: { yuka?: string }) { return null; }

/** The regulator or study a rating rests on. Every scored row shows at least one. */
function Sources({ refs }: { refs: SourceRef[] }) {
  if (!refs.length) return null;
  return (
    <div className="ingr__src">Source:{' '}
      {refs.slice(0, 2).map((r, i) => (<span key={r.url}>{i > 0 && ' · '}<a href={r.url} target="_blank" rel="noopener noreferrer">{r.org}: {r.title}</a></span>))}
    </div>
  );
}

interface Props { base: string }

function CarcPill({ carc }: { carc?: Carc }) {
  if (!carc) return null;
  return <span className={`pill ingr__carc ingr__carc--${carc.level}`}>{evidenceLabel(carc.level, carc.why)}</span>;
}

export default function Scan({ base }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [text, setText] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [ai, setAi] = useState<LabelCheck | null>(null);
  const [aiUsage, setAiUsage] = useState<Usage | null>(null);
  const { account } = useAccount();
  const [aiError, setAiError] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [drag, setDrag] = useState(false);
  const [kind, setKind] = useState<KindChoice>('auto');
  const [mode, setMode] = useState<ScoringMode>('evidence');
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [dsState, setDsState] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Arriving from the Products page with a label to check.
    try { const t = sessionStorage.getItem('pantry.scanText'); if (t) { sessionStorage.removeItem('pantry.scanText'); setPasteMode(true); setText(t); } } catch { /* ignore */ }
  }, []);
  useEffect(() => { try { localStorage.setItem('pantry.scanMode', mode); } catch { /* ignore */ } }, [mode]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // The extended 27k-ingredient list (~320 KB gzipped) loads once, the first time there is text to analyse.
  useEffect(() => {
    if (!text.trim() || dsState !== 'idle') return;
    setDsState('loading');
    const get = (f: string) => fetch(`${base}/data/${f}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    // Synonyms (labels in Spanish, French, Italian, German, Portuguese, Dutch) are optional.
    Promise.all([get('ingredients.json'), get('synonyms.json').catch(() => null)])
      .then(([json, syn]) => { setDataset(buildDataset(json, syn)); setDsState('ready'); })
      .catch(() => setDsState('failed'));
  }, [text, dsState, base]);

  const analysis: LabelAnalysis | null = useMemo(() => (text.trim() ? analyzeLabel(text, { kind, mode, dataset }) : null), [text, kind, mode, dataset]);

  const reset = () => {
    setFile(null); setPreview(''); setStage('idle'); setProgress(0); setStatus(''); setText(''); setAi(null); setAiError(''); setShowAll(false); setKind('auto');
  };

  const onFile = async (f: File | undefined) => {
    if (!f || !f.type.startsWith('image/')) return;
    reset();
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStage('ocr');
    setStatus('Preparing photo…');
    try {
      const blob = await downscale(f);
      setStatus('Loading reader (first time only)…');
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng', 1, {
        logger: (m: any) => {
          if (m.status === 'recognizing text') { setStatus('Reading the label…'); setProgress(m.progress ?? 0); }
          else if (typeof m.status === 'string' && /load|init/.test(m.status)) setStatus('Loading reader (first time only)…');
        },
      });
      const { data } = await worker.recognize(blob);
      await worker.terminate();
      const t = (data.text ?? '').trim();
      setText(t);
      setStage('ready');
      setStatus('');
      if (!t) setPasteMode(true);
    } catch (e: any) {
      setStage('error');
      setStatus(e?.message ?? 'Could not read that photo.');
    }
  };

  const combined = analysis && ai ? Math.round(0.4 * analysis.score + 0.6 * ai.score) : null;
  const shown = combined ?? analysis?.score ?? 0;

  return (
    <div className="scan">
      {/* ------------ Input ------------ */}
      {!file && !pasteMode && (
        <div className="card-surface tools__card">
          <div
            className={`scan__drop${drag ? ' scan__drop--active' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
          >
            <div className="scan__drop-ico">
              <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href="#i-camera" /></svg>
            </div>
            <div className="scan__drop-title">Photograph the ingredients list</div>
            <div className="scan__drop-sub">Food, cosmetics or household products. Fill the frame with the label, hold steady, good light. Reading happens on your device, free.</div>
          </div>
          <div className="tools__actions">
            <button className="btn btn--primary" onClick={() => cameraRef.current?.click()}>
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><use href="#i-camera" /></svg>
              Take a photo
            </button>
            <button className="btn btn--ghost" onClick={() => inputRef.current?.click()}>Choose from gallery</button>
            <button className="btn-link" onClick={() => setPasteMode(true)}>or paste the ingredient text</button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden aria-label="Take a photo of the label" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={inputRef} type="file" accept="image/*" hidden aria-label="Choose a photo of the label" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
      )}

      {(file || pasteMode) && (
        <div className="card-surface tools__card">
          {preview && (
            <div className="scan__preview">
              <img src={preview} alt="Your photo" />
              <button className="btn btn--outline btn--sm scan__preview-x" onClick={reset}>New scan</button>
            </div>
          )}
          {stage === 'ocr' && (
            <div className="scan__progress">
              <span className="spinner spinner--dark" />
              <span>{status}</span>
              <div className="scan__bar"><span style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            </div>
          )}
          {stage === 'error' && <p className="notice notice--red" style={{ marginTop: '0.75rem' }}>{status} You can still paste the text below.</p>}
          {(stage === 'ready' || stage === 'error' || pasteMode) && (
            <div className="field" style={{ marginTop: '0.9rem' }}>
              <label className="field__label" htmlFor="scan-text">{stage === 'ready' ? 'Text we read (fix any mistakes and the score updates)' : 'Ingredient list'}</label>
              <textarea id="scan-text" className="input scan__ocr" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ingredients: sugar, wheat flour, palm oil, cocoa, emulsifier (soy lecithin), E102, salt…  or  Aqua, Glycerin, Parfum, Phenoxyethanol…" />
              {pasteMode && !file && <div className="tools__row"><button className="btn-link" onClick={() => setPasteMode(false)}>Use a photo instead</button></div>}
            </div>
          )}
        </div>
      )}

      {/* ------------ Result ------------ */}
      {analysis && analysis.ingredients.length > 0 && (
        <>
          <div className="card-surface tools__card">
            <div className="scan__modes">
              <div className="scan__mode">
                <span className="field__label" id="scan-kind">Product</span>
                <div className="segmented" role="group" aria-labelledby="scan-kind">
                  {(['auto', 'food', 'cosmetic', 'household'] as KindChoice[]).map((k) => (
                    <button key={k} type="button" className={`segmented__btn${kind === k ? ' segmented__btn--on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>
                      {k === 'auto' ? `Auto (${KIND_LABEL[analysis.detectedKind]})` : KIND_LABEL[k]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <p className="tools__hint">Each ingredient is rated 0 to 100 from published evaluations (IARC, EFSA, FDA, WHO, EU additive rules). Ratings describe the ingredient in general, not the amount in this product.</p>
          </div>

          <div className="card-surface tools__card">
            <ScoreRing
              score={shown}
              grade={gradeOf(shown)[0]}
              label={gradeOf(shown)[1]}
              sub={combined != null
                ? `Combined: ${analysis.score} from the label check and ${ai!.score} from the AI check.`
                : `${KIND_LABEL[analysis.kind]} · ${analysis.ingredients.length} ingredients read · ${analysis.flagged.length} flagged · ${analysis.unknownCount} not in either list.${analysis.kind === 'food' ? ' Label-only score (additives and sugar), nutrition not included.' : ' Worst ingredient sets the band.'}`}
            />
            {analysis.kind === 'food' && dsState === 'loading' && <p className="tools__hint"><span className="spinner spinner--dark" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '0.4rem' }} />Loading the extended ingredient list (27,000 entries)…</p>}
            {analysis.kind === 'food' && dsState === 'failed' && <p className="tools__hint">The extended ingredient list could not be loaded; showing the curated database only.</p>}
            {analysis.negated.length > 0 && <p className="tools__hint">Ignored marketing claims: {analysis.negated.join(', ')}.</p>}
          </div>

          {analysis.flagged.length > 0 ? (
            <div className="card-surface tools__card">
              <h2 className="section-title">Worst ingredients first</h2>
              <ul className="ingr">
                {analysis.flagged.map((g, i) => (
                  <li key={i} className={`ingr__row ingr__row--${g.carc ? 'c' : g.risk}`}>
                    <span className={`ingr__dot risk--${g.carc ? 'c' : g.risk}`} aria-hidden="true" />
                    <div>
                      {g.match ? (
                        <>
                          <div className="ingr__name">{g.match.name}{g.match.code ? ` · ${g.match.code}` : ''} <span className="ingr__raw">{g.fuzzy ? `read from “${g.raw}” (closest spelling)` : g.raw !== g.match.name ? `“${g.raw}”` : ''}</span></div>
                          <CarcPill carc={g.carc} />
                          {g.carc && <div className="ingr__why"><strong>Evidence:</strong> {g.carc.why}</div>}
                          <div className="ingr__why">{g.match.why}</div>
                          {!g.carc && <div className="ingr__ev">{RISK_LABEL[g.risk ?? 0]}{g.match.code ? ` · ${g.match.code}` : ''}</div>}
                          <Sources refs={sourcesForAdditive(g.match)} />
                        </>
                      ) : g.ds ? (
                        <>
                          <div className="ingr__name">{g.ds.name}{g.ds.e ? ` · ${g.ds.e}` : ''} <span className="ingr__raw">{g.fuzzy ? `read from “${g.raw}” (closest spelling)` : g.raw.toLowerCase() !== g.ds.name.toLowerCase() ? `“${g.raw}”` : ''}</span></div>
                          <CarcPill carc={g.carc} />
                          <div className="ingr__why">{g.carc ? <><strong>Evidence:</strong> {g.carc.why}</> : g.ds.note}</div>
                          <div className="ingr__ev">{g.ds.cat}</div>
                          <Sources refs={sourcesForRow(g.ds)} />
                        </>
                      ) : null}
                    </div>
                    <span className="ingr__score">{g.score}/100</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="notice notice--green">No flagged ingredients found in this list.</p>
          )}

          <div className="card-surface tools__card">
            <button className="btn-link" onClick={() => setShowAll((s) => !s)}>{showAll ? 'Hide' : 'Show'} every ingredient ({analysis.ingredients.length})</button>
            {showAll && (
              <ul className="ingr" style={{ marginTop: '0.75rem' }}>
                {analysis.ingredients.map((g, i) => (
                  <li key={i} className={`ingr__row${g.carc ? ' ingr__row--c' : g.risk != null ? ` ingr__row--${g.risk}` : ''}`}>
                    <span className={`ingr__dot risk--${g.carc ? 'c' : g.risk ?? 'u'}`} aria-hidden="true" />
                    <div>
                      <div className="ingr__name">{g.raw}{g.fuzzy && <span className="ingr__raw"> read as {(g.match ?? g.ds)!.name} (closest spelling)</span>}</div>
                      <div className="ingr__why">{g.carc ? `${(g.match ?? g.ds)!.name}: ${g.carc.why}` : g.match ? `${g.match.name}: ${g.match.why}` : g.ds ? `${g.ds.name}: ${g.ds.note}${g.ds.specific ? '' : ' (category default, not counted in the score)'}` : `Not in either list — most likely an ordinary ${analysis.kind === 'food' ? 'food' : 'base'} ingredient.`}</div>
                      <YukaPill yuka={g.match?.yuka} />
                    </div>
                    <span className="ingr__score">{g.score == null ? '—' : `${g.score}/100`}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="scan__legend">
              <span><i className="risk--c" /> 0 · classified or under review</span><span><i className="risk--3" /> 1–24 high</span><span><i className="risk--2" /> 25–49 moderate</span><span><i className="risk--1" /> 50–74 limited</span><span><i className="risk--0" /> 75–100 low</span><span><i className="risk--u" /> Unknown</span>
            </div>
            {analysis.notes.length > 0 && (
              <details style={{ marginTop: '0.75rem' }}>
                <summary className="btn-link" style={{ cursor: 'pointer' }}>How the score was calculated</summary>
                <ul className="ai__list">{analysis.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
              </details>
            )}
          </div>

          <p className="tools__hint">A 0 means IARC, a regulator or a published study has raised a cancer-related concern about the ingredient in general. It does not mean this product is unsafe at the amount on the label. General information, not medical advice.</p>
        </>
      )}
      {analysis && analysis.ingredients.length === 0 && text.trim() && (
        <p className="notice notice--amber">Could not find an ingredient list in that text. Try a closer, straighter photo of the label, or paste the text.</p>
      )}
    </div>
  );
}
