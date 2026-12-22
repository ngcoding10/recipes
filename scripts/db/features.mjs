// Turn USDA labels that print both ingredients and nutrition facts into training rows.
//   node scripts/db/features.mjs train.ndjson feat.ndjson
// train.ndjson: one label per line from USDA FoodData Central branded foods:
//   {t: ingredients, kcal, sat, sug, na, fib, pro, fat (per 100 g), type: solid|drink|fat|cheese, fold: 0-9 by brand}
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const N = 4;
if (isMainThread) {
  const [inp, out] = process.argv.slice(2); const parts = []; let done = 0;
  for (let i = 0; i < N; i++) new Worker(new URL(import.meta.url), { workerData: { i, inp } }).on('message', (m) => { parts[i] = m; if (++done === N) writeFileSync(out, parts.join('\n')); });
} else {
  const { loadLib, loadEngine } = await import('./lib.mjs'); const L = await loadLib(); const E = await loadEngine(L); E.model = undefined; E.synonyms = undefined;
  const rows = readFileSync(workerData.inp, 'utf8').split('\n').filter((l, i) => l && i % N === workerData.i); const out = [];
  for (const l of rows) {
    const r = JSON.parse(l); const { sh, count, produce } = E.features(E.analyze('Ingredients: ' + r.t, { kind: 'food' }).items); if (!sh.size) continue;
    const pt = L.nutriPoints({ kcal: r.kcal, satFat: r.sat, sugar: r.sug, sodium: r.na, fiber: r.fib, protein: r.pro, fat: r.fat }, r.type, produce).points;
    out.push(JSON.stringify({ y: L.pointsToScore(pt, r.type === 'drink'), ty: r.type, n: count, f: +r.fold, s: [...sh].map(([a, b]) => [a, +b.toFixed(4)]), v: [r.kcal, r.sug, r.sat, r.na, r.fib, r.pro] }));
  }
  parentPort.postMessage(out.join('\n'));
}
