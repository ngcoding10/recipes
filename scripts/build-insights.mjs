// Facts about 416,000 US labels for the Aisles pages, the guides and the ingredient pages:
//
//   npm run build:insights        (about a minute)
//
// Grades every stored label with the site's own grader (src/lib/engine), so the figures always agree with the scores on
// the Products page. Run it after `npm run build:products`. Reads public/data/p and public/data/n; writes src/data/insights.json.
// The aisles and the USDA food categories in each are listed in src/config/aisles.mjs.
import { readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { ROOT, loadEngine, loadLib, readJson } from './db/lib.mjs';
import { AISLES } from '../src/config/aisles.mjs';

const key = (s) => s.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const DYES = /\b(RED|YELLOW|BLUE|GREEN) (NO |NUMBER )?(40|3|5|6|1|2)\b/;
const SUGARS = /^(ORGANIC |RAW |PURE |DRIED |BROWN |CANE |BEET |GOLDEN |EVAPORATED |INVERT |LIGHT |DARK |POWDERED |CONFECTIONERS |GRANULATED |WHITE )*(SUGAR|SUGARS|CANE SUGAR|CANE JUICE|CANE SYRUP|CORN SYRUP|HIGH FRUCTOSE CORN SYRUP|CORN SYRUP SOLIDS|GLUCOSE|GLUCOSE SYRUP|DEXTROSE|FRUCTOSE|SUCROSE|MALTOSE|HONEY|MOLASSES|AGAVE|AGAVE NECTAR|AGAVE SYRUP|MAPLE SYRUP|RICE SYRUP|BROWN RICE SYRUP|TAPIOCA SYRUP|INVERT SYRUP|MALT SYRUP|BARLEY MALT|BARLEY MALT EXTRACT|BARLEY MALT SYRUP|DATE SYRUP|COCONUT SUGAR|FRUIT JUICE CONCENTRATE|APPLE JUICE CONCENTRATE|GRAPE JUICE CONCENTRATE|PEAR JUICE CONCENTRATE|TURBINADO SUGAR|DEMERARA SUGAR|MUSCOVADO SUGAR|TREACLE|SORGHUM|SORGHUM SYRUP)$/;
const aisleOf = new Map(AISLES.flatMap((a) => a.categories.map((c) => [c, a.id])));

if (!isMainThread) {
  const L = await loadLib(); const E = await loadEngine(L);
  const pageOf = new Map(); for (const d of readJson('src/data/ingredient-db.json')) for (const n of [...d.aliases, d.name, ...d.e_numbers]) { const k = key(n); if (k && !pageOf.has(k)) pageOf.set(k, d.id); }
  const rows = []; const pages = new Map(); const names = new Map(); const sugarNames = new Map();
  for (const f of workerData.files) {
    const sh = readJson(`public/data/p/${f}`); const nut = readJson(`public/data/n/${f}`);
    sh.p.forEach((p, i) => {
      const n = L.productNutrition(nut[i]); const a = E.analyze(`Ingredients: ${p[7] ?? ''}`, { kind: 'food', nutrition: n, type: L.typeOfCategory(p[3], n?.ml) });
      if (!a.rated) return;
      const seen = new Set(); const risky = new Map(); let sugars = 0; let firstSugar = false; const sugarSet = new Set();
      a.flat.forEach((it, pos) => {
        const k = key(it.node.name); const id = pageOf.get(k); if (id && !seen.has(id)) { seen.add(id); const x = pages.get(id) ?? { n: 0, cats: {}, pos: [] }; x.n++; x.cats[p[3]] = (x.cats[p[3]] ?? 0) + 1; x.pos.push(Math.round((100 * pos) / Math.max(1, a.flat.length - 1))); pages.set(id, x); }
        if (it.rating?.additive && it.tier >= 1) risky.set(it.rating.id, it.tier);
        if (it.rating && !names.has(it.rating.id)) names.set(it.rating.id, it.rating.name);
        if (SUGARS.test(k)) { sugarSet.add(k); if (pos === 0) firstSugar = true; }
      });
      for (const s of sugarSet) sugarNames.set(s, (sugarNames.get(s) ?? 0) + 1);
      sugars = sugarSet.size;
      rows.push([p[3], a.score, a.total, a.organic ? 1 : 0, [...risky], n ? [n.kcal, n.satFat, n.sugar, n.sodium, n.fiber, n.protein, n.ml ? 1 : 0, n.serving ?? 0] : 0, a.nutrition?.estimated || !n ? 1 : 0, sugars, firstSugar ? 1 : 0, DYES.test(key(p[7] ?? '')) ? 1 : 0, /NATURAL (AND ARTIFICIAL )?FLAVO/.test((p[7] ?? '').toUpperCase()) ? 1 : 0]);
    });
  }
  parentPort.postMessage({ rows, pages: [...pages], names: [...names], sugarNames: [...sugarNames] });
} else {
  const t0 = Date.now(); const files = readdirSync(join(ROOT, 'public/data/p')).filter((f) => f.endsWith('.json')); const n = Math.max(1, availableParallelism());
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { files: files.filter((_, i) => i % n === k) } }); w.on('message', ok); w.on('error', no); })));
  const names = new Map(parts.flatMap((p) => p.names)); const rows = parts.flatMap((p) => p.rows);
  const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
  const pct = (x, of) => (of ? Math.round((1000 * x) / of) / 10 : 0);
  /** Everything we say about one set of products. */
  const describe = (set, top) => {
    const g = [0, 0, 0, 0]; const risk = new Map(); let red = 0, clean = 0, sum = 0; const org = [0, 0], non = [0, 0];
    for (const r of set) {
      sum += r[1]; g[r[1] >= 75 ? 0 : r[1] >= 50 ? 1 : r[1] >= 25 ? 2 : 3]++; for (const [id, t] of r[4]) risk.set(id, [t, (risk.get(id)?.[1] ?? 0) + 1]);
      if (r[4].some(([, t]) => t === 3)) red++; if (!r[4].length) clean++; const o = r[3] ? org : non; o[0]++; o[1] += r[1];
    }
    const real = set.filter((r) => r[5] && !r[6]); const col = (i) => median(real.map((r) => r[5][i]));
    const q = (i, at) => { const s = real.map((r) => r[5][i]).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * at)] : null; };
    return {
      n: set.length, average: Math.round(sum / set.length), grades: g.map((x) => pct(x, set.length)), highRisk: pct(red, set.length), noAdditives: pct(clean, set.length), ingredients: median(set.map((r) => r[2])),
      organic: pct(org[0], set.length), organicAverage: org[0] ? Math.round(org[1] / org[0]) : null, otherAverage: non[0] ? Math.round(non[1] / non[0]) : null,
      per100: { kcal: col(0), satFat: col(1), sugar: col(2), sodium: col(3), fiber: col(4), protein: col(5) }, sugarRange: [q(2, 0.1), q(2, 0.9)], sodiumRange: [q(3, 0.1), q(3, 0.9)], fiberRange: [q(4, 0.1), q(4, 0.9)],
      dyes: pct(set.filter((r) => r[9]).length, set.length), naturalFlavor: pct(set.filter((r) => r[10]).length, set.length), sugarFirst: pct(set.filter((r) => r[8]).length, set.length), sugars3: pct(set.filter((r) => r[7] >= 3).length, set.length), sugarsAny: pct(set.filter((r) => r[7] >= 1).length, set.length),
      additives: [...risk].sort((a, b) => b[1][1] - a[1][1]).slice(0, top).map(([id, [tier, c]]) => ({ name: names.get(id), tier, share: pct(c, set.length) })),
    };
  };
  const aisles = {}; for (const a of AISLES) { const set = rows.filter((r) => aisleOf.get(r[0]) === a.id); aisles[a.id] = describe(set, 10); }
  const catN = new Map(); for (const r of rows) catN.set(r[0], (catN.get(r[0]) ?? 0) + 1);
  const pages = new Map(); for (const [id, x] of parts.flatMap((p) => p.pages)) { const y = pages.get(id) ?? { n: 0, cats: {}, pos: [] }; y.n += x.n; for (const [c, k] of Object.entries(x.cats)) y.cats[c] = (y.cats[c] ?? 0) + k; y.pos.push(...x.pos); pages.set(id, y); }
  const ingredients = {}; for (const [id, x] of [...pages].sort((a, b) => a[0].localeCompare(b[0]))) ingredients[id] = { n: x.n, pos: median(x.pos), cats: Object.entries(x.cats).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, k]) => [c, k, pct(k, catN.get(c))]) };
  const sugar = new Map(); for (const [s, c] of parts.flatMap((p) => p.sugarNames)) sugar.set(s, (sugar.get(s) ?? 0) + c);
  const out = { all: describe(rows, 25), sugarNames: [...sugar].sort((a, b) => b[1] - a[1]).slice(0, 40), sugarNameCount: sugar.size, aisles, ingredients };
  writeFileSync(join(ROOT, 'src/data/insights.json'), JSON.stringify(out)); console.log(`${rows.length} labels, ${Object.keys(ingredients).length} ingredient pages, ${Math.round((Date.now() - t0) / 1000)} s`);
}
