/** The grader at build time, for samples and ingredient pages. Reads the same files the browser does. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Engine, type CoreFile } from '../engine/engine';
import { productNutrition } from '../engine/nutrition';
import { SAMPLES } from '../../data/samples';
import { toView, type View } from './view';

const read = <T,>(f: string): T => JSON.parse(readFileSync(join(process.cwd(), 'public/data/db', f), 'utf8'));
let engine: Engine | undefined;
export function buildEngine(): Engine { if (!engine) { engine = new Engine(read<CoreFile>('core.json')); engine.model = read<Engine['model']>('model.json'); } return engine; }
export function sampleView(i = 0): View { const s = SAMPLES[i]; const n = productNutrition(s.row); return toView(buildEngine().analyze(s.text, { kind: 'food', nutrition: n, type: s.type }), n); }
