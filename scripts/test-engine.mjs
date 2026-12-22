// Tests for the grader (src/lib/engine) against the shipped database. Part of `npm test`.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadEngine, loadLib, readJson } from './db/lib.mjs';

const L = await loadLib(); const E = await loadEngine(L);
let n = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error(`✗ ${name}\n  ${e.message}`); process.exitCode = 1; } };
const name = (s, k) => E.lookup(s, k)?.rating.name; const parse = (t) => L.parseLabel(t).flat.map((x) => x.name.toLowerCase());
const eq = assert.equal; const ok = assert.ok;

// ---- nutrition: Nutri-Score points and Yuka's published table ----
test('Nutri-Score points on known foods', () => {
  eq(L.nutriPoints({ kcal: 42, satFat: 0, sugar: 10.6, sodium: 4, fiber: 0, protein: 0 }, 'drink').points, 14); // cola: E
  eq(L.nutriPoints({ kcal: 0, satFat: 0, sugar: 0, sodium: 0, fiber: 0, protein: 0 }, 'drink').points, 0);
  const oats = L.nutriPoints({ kcal: 375, satFat: 1.2, sugar: 1, sodium: 5, fiber: 10, protein: 13 }, 'solid'); eq(oats.points, 5 - 5 - 5); // 4 energy + 1 fat
  const spread = L.nutriPoints({ kcal: 539, satFat: 10.6, sugar: 56.3, sodium: 43, fiber: 0, protein: 6.3 }, 'solid'); eq(spread.points, 26); // protein not counted from 11 bad points
  const cheese = { kcal: 402, satFat: 19, sugar: 0.5, sodium: 650, fiber: 0, protein: 25 }; eq(L.nutriPoints(cheese, 'solid').points - L.nutriPoints(cheese, 'cheese').points, 5);
  eq(L.nutriPoints({ kcal: 884, satFat: 14, sugar: 0, sodium: 2, fiber: 0, protein: 0, fat: 100 }, 'fat').satFat, 1);
  eq(L.nutriPoints({ kcal: 52, satFat: 0, sugar: 10, sodium: 1, fiber: 2.4, protein: 0.3 }, 'solid', 100).points, 2 - 5 - 2);
});
test('points → 0–100 follows the published table', () => {
  for (const [p, s] of [[-5, 100], [-2, 100], [-1, 90], [0, 80], [2, 70], [3, 65], [10, 30], [11, 15], [18, 1], [19, 0], [40, 0]]) eq(L.pointsToScore(p, false), s, `solid ${p}`);
  for (const [p, s] of [[-9, 80], [-3, 77], [0, 68], [1, 65], [2, 57], [5, 33], [6, 15], [9, 3], [10, 0]]) eq(L.pointsToScore(p, true), s, `drink ${p}`);
});

// ---- parsing ----
test('nested lists, headings, percentages and claims', () => {
  assert.deepEqual(parse('INGREDIENTS: Water, Sugar. CONTAINS: MILK. Distributed by Acme Foods, Austin TX'), ['water', 'sugar']);
  ok(parse('Contains 2% or less of: salt, yeast').join() === 'salt,yeast');
  ok(parse('vegetable oil (palm, soybean)').some((x) => /palm/.test(x)));
  const a = E.analyze('Ingredients: water, colors (Yellow 5, 6, Red 40)'); for (const x of ['Tartrazine (Yellow 5)', 'Sunset yellow (Yellow 6)', 'Allura red (Red 40)']) ok(a.concerns.some((c) => c.rating.name === x), x);
  const c = E.analyze('Ingredients: water, sugar. No added nitrites. Paraben-free.'); ok(!c.concerns.some((x) => /nitrite|paraben/i.test(x.rating.name)));
});

// ---- matching ----
test('names resolve to the right rating', () => {
  for (const [raw, want] of [['modified corn starch', 'Modified starch'], ['peanut butter', 'Nuts and seeds'], ['hydrogenated palm kernel oil', 'Palm oil'], ['partially hydrogenated soybean oil', 'Partially hydrogenated oil (trans fat)'], ['non-hydrogenated shortening', 'Vegetable oil (type not stated)'],
    ['fully hydrogenated cottonseed oil', 'Fully hydrogenated / interesterified fat'], ['caramel color', 'Caramel colour (class not stated)'], ['E150d', 'Caramel IV (sulphite ammonia caramel)'], ['INS 330', 'Citric acid / citrates'], ['organic freeze-dried diced strawberries', 'Fruit'], ['honey smoked turkey breast', 'Processed meat'],
    ['thiamine mononitrate', 'Added vitamins and minerals'], ['thiamine mono-nitrate', 'Added vitamins and minerals'], ['pregelatinized wheat starch', 'Starches (unmodified)'], ['vanilla extract', 'Alcohol-based flavour extracts'], ['glucono delta-lactone', 'Gluconates'], ['hearts of palm', 'Vegetables'], ['cane sugar vinegar', 'Acetic acid / vinegar / acetates'],
    ['uncured bacon', 'Processed meat'], ['disodium EDTA', 'Calcium disodium EDTA'], ['sucarlose', 'Sucralose'], ['tartrazlne', 'Tartrazine (Yellow 5)']]) eq(name(raw), want, raw);
});
test('sodium citrate is never read as nitrite', () => { eq(name('sodium citrate'), 'Citric acid / citrates'); eq(name('sodium nitrite'), 'Sodium nitrite'); });
test('nonsense is left unrated, not guessed', () => { for (const x of ['zzqqplonk', 'blorptastic', 'processed with alkali', '2%']) eq(name(x), undefined, x); const a = E.analyze('Ingredients: water, blorptastic'); eq(a.unrated.length, 1); eq(a.rated, 1); });
test('French, Spanish, German, Italian and Portuguese labels', () => {
  const has = (t, w) => ok(E.analyze(t).flat.some((i) => i.rating?.name === w), `${w} in ${t}`);
  has('Ingrédients : sucre, huile de palme, noisettes', 'Palm oil'); has('Ingredientes: harina de trigo, azúcar, aceite de palma, sal', 'Sugar'); has('Zutaten: Schweinefleisch, Nitritpökelsalz, Gewürze', 'Sodium nitrite');
  has('Ingredienti: farina di frumento, zucchero, uova fresche, sale', 'Eggs'); has('Ingredientes: água, açúcar, conservador benzoato de sódio', 'Water');
});

// ---- scoring ----
test('weights, red cap and organic points', () => {
  const facts = { kcal: 60, satFat: 0, sugar: 3, sodium: 20, fiber: 3, protein: 4 };
  const clean = E.analyze('Ingredients: tomatoes, water, basil', { nutrition: facts }); eq(clean.score, 90); eq(clean.nutrition.estimated, false);
  eq(E.analyze('Ingredients: tomatoes, water, basil', { nutrition: facts, organic: true }).score, 100);
  eq(E.analyze('Ingredients: tomatoes, water, basil, sucralose', { nutrition: facts }).score, 49, 'one high-risk additive caps at 49');
  eq(E.analyze('Ingredients: tomatoes, water, basil, xanthan gum', { nutrition: facts }).score, 84, 'limited risk −6');
  eq(E.analyze('Ingredients: tomatoes, water, basil, phosphoric acid', { nutrition: facts }).score, 75, 'moderate risk −15');
});
test('scores stay in 1–100, and strict is never softer', () => {
  for (const t of ['sugar', 'water', 'Ingredients: pork, salt, sodium nitrite', 'Ingredients: oats, almonds, dates, cinnamon', 'Sugar, corn syrup, red 40, yellow 5, titanium dioxide', 'aspartame, acesulfame K, sucralose, BHA, BHT']) {
    const y = E.analyze(t); const s = E.analyze(t, { profile: 'strict' }); ok(y.score >= 1 && y.score <= 100, t); ok(s.score <= y.score, `${t}: strict ${s.score} > ${y.score}`);
  }
});
test('sane order: whole foods beat candy and hot dogs', () => {
  const s = (t) => E.analyze(t).score; const good = Math.min(s('Ingredients: whole grain rolled oats'), s('Ingredients: chickpeas, water, salt'), s('Ingredients: apples')); const bad = Math.max(s('Ingredients: sugar, corn syrup, palm oil, red 40, artificial flavor'), s('Ingredients: beef, water, corn syrup, salt, sodium nitrite'));
  ok(good >= 60, `good ${good}`); ok(bad < 25, `bad ${bad}`);
});
test('cosmetics: a red ingredient keeps it under 25, orange under 50, clean at 50 or more', () => {
  const s = (t) => E.analyze(t, { kind: 'cosmetic' }); ok(s('aqua, glycerin, methylisothiazolinone').score < 25); ok(s('aqua, glycerin, phenoxyethanol').score < 50); ok(s('aqua, glycerin, xanthan gum, parfum').score >= 50); ok(s('aqua, glycerin').score >= 90);
  eq(E.analyze('Aqua, Glycerin, Cetearyl Alcohol, Dimethicone, Phenoxyethanol, Parfum').kind, 'cosmetic'); eq(E.analyze('Wheat flour, sugar, butter, eggs, salt').kind, 'food');
  eq(s('Helianthus Annuus (Sunflower) Seed Oil').flat.length, 1);
});

// ---- database integrity ----
test('every rating is complete and in its colour band', () => {
  const band = [[75, 100], [50, 74], [25, 49], [1, 24]];
  for (const f of ['core', 'cosmetics']) for (const r of readJson(`public/data/db/${f}.json`).ratings) { ok(r[4] >= band[r[3]][0] && r[4] <= band[r[3]][1], `${f}: ${r[1]} tier ${r[3]} score ${r[4]}`); ok(r[6].length > 5, `${r[1]} has no reason`); ok(r[11].length > 0, `${r[1]} has no source`); }
});
test('Yuka-published tiers are applied as published', () => { for (const a of L.ADDITIVES) if (a.yuka) { const r = E.ratings.get('=' + a.name); if (r) { eq(r.tier, { green: 0, yellow: 1, orange: 2, red: 3 }[a.yuka], a.name); ok(r.published, a.name); } } });
test('search shards and stats agree with the build', () => {
  const st = readJson('public/data/db/stats.json'); assert.deepEqual(st, readJson('src/data/db-stats.json')); ok(st.food > 50000 && st.cosmetics > 24000, 'database shrank'); ok(st.usMentionsRated > 99, `coverage ${st.usMentionsRated}`);
  const sh = readJson('public/data/db/f/ca.json'); const max = readJson('public/data/db/core.json').ratings.length; ok(sh.some((r) => r[0] === 'Carrageenan')); ok(sh.every((r) => r.length === 4 && r[1] >= 0 && r[1] < max && r[3] <= 2));
  ok(existsSync(join(ROOT, 'data/db/unrated.tsv')) && readFileSync(join(ROOT, 'data/db/unrated.tsv'), 'utf8').length > 100);
});
test('a 40-ingredient label grades in under 60 ms', () => { const t = 'Ingredients: ' + Array.from({ length: 40 }, (_, i) => ['wheat flour', 'cane sugar', 'organic diced carrots', 'natural flavr', 'guar gum'][i % 5] + (i > 4 ? ' ' + 'abcdefghij'[i % 10] : '')).join(', '); const t0 = performance.now(); E.analyze(t); const ms = performance.now() - t0; ok(ms < 60, `${ms.toFixed(0)} ms`); });

console.log(process.exitCode ? '\nengine tests: failures above' : `engine tests: ${n} passed`);
