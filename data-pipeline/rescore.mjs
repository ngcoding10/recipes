// Grade every product with the CURRENT grader (src/lib/engine), so Products and the label checker
// always agree. Run after any change to the ratings, the rules or src/config/grading.ts:
//
//   npm run build:products
//
// Reads each product shard in public/data/p (label text) and public/data/n (nutrition facts, see
// nutrition.py) and writes public/data/s/<shard>.json: one score per product, same order, -1 when
// the label has nothing to grade. Also refreshes the average per brand in public/data/brands.json
// and the counts in src/data/product-stats.json. The full breakdown is worked out in the page when
// a product is opened, so it is not stored. (Fields 5 and 6 of a product row are the old scanner's
// score and flags; nothing reads them any more.)
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ROOT, loadEngine, loadLib, readJson } from '../scripts/db/lib.mjs';

if (!isMainThread) {
  const L = await loadLib(); const E = await loadEngine(L); const out = [];
  for (const f of workerData.files) {
    const sh = readJson(`public/data/p/${f}`); const nut = readJson(`public/data/n/${f}`);
    const scores = sh.p.map((p, i) => {
      const n = L.productNutrition(nut[i]); const a = E.analyze(`Ingredients: ${p[7] ?? ''}`, { kind: 'food', nutrition: n, type: L.typeOfCategory(p[3], n?.ml) }); const s = a.rated ? a.score : -1;
      out.push([sh.b[p[0]], s, a.concerns.some((x) => x.rating.carc) ? 1 : 0, nut[i] ? 1 : 0]); return s;
    });
    writeFileSync(join(ROOT, `public/data/s/${f}`), JSON.stringify(scores));
  }
  parentPort.postMessage(out);
} else {
  const t0 = Date.now(); mkdirSync(join(ROOT, 'public/data/s'), { recursive: true });
  const files = readdirSync(join(ROOT, 'public/data/p')).filter((f) => f.endsWith('.json')); const n = Math.max(1, availableParallelism());
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { files: files.filter((_, i) => i % n === k) } }); w.on('message', ok); w.on('error', no); })));
  const brand = new Map(); const g = { bad: 0, poor: 0, good: 0, excellent: 0 }; let products = 0, unreadable = 0, carc = 0, facts = 0;
  for (const [b, s, c, f] of parts.flat()) {
    products++; carc += c; facts += f; if (s < 0) { unreadable++; continue; }
    g[s >= 75 ? 'excellent' : s >= 50 ? 'good' : s >= 25 ? 'poor' : 'bad']++; const x = brand.get(b) ?? [0, 0]; x[0]++; x[1] += s; brand.set(b, x);
  }
  const brands = readJson('public/data/brands.json'); for (const b of brands) { const x = brand.get(b[1]); b[4] = x ? Math.round(x[1] / x[0]) : -1; }
  writeFileSync(join(ROOT, 'public/data/brands.json'), JSON.stringify(brands));
  const stats = { products, brands: brands.length, shards: files.length, withNutrition: facts, unreadable, cancerLinked: carc, gradeCounts: g };
  writeFileSync(join(ROOT, 'src/data/product-stats.json'), JSON.stringify(stats)); console.log(stats, `${Math.round((Date.now() - t0) / 1000)} s`);
}
