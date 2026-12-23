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
    ['fully hydrogenated cottonseed oil', 'Fully hydrogenated / interesterified fat'], ['caramel color', 'Caramel color (class not stated)'], ['E150d', 'Caramel IV (sulfite ammonia caramel)'], ['INS 330', 'Citric acid / citrates'], ['organic freeze-dried diced strawberries', 'Fruit'], ['honey smoked turkey breast', 'Processed meat'],
    ['thiamine mononitrate', 'Added vitamins and minerals'], ['thiamine mono-nitrate', 'Added vitamins and minerals'], ['pregelatinized wheat starch', 'Starches (unmodified)'], ['vanilla extract', 'Alcohol-based flavor extracts'], ['glucono delta-lactone', 'Gluconates'], ['hearts of palm', 'Vegetables'], ['cane sugar vinegar', 'Vinegar'], ['sodium diacetate', 'Acetate preservatives'], ['vanilla bean', 'Herbs and spices'],
    ['uncured bacon', 'Processed meat'], ['disodium EDTA', 'Calcium disodium EDTA'], ['sucarlose', 'Sucralose'], ['tartrazlne', 'Tartrazine (Yellow 5)']]) eq(name(raw), want, raw);
});
test('protein, diet and sugar-free label names', () => {
  for (const [raw, want] of [['guarana seed extract', 'Caffeine (added)'], ['maltitol syrup', 'Maltitol'], ['hydrogenated starch hydrolysate', 'Lactitol / isomalt / polyglycitol'], ['hydrolyzed whey protein isolate', 'Whey / milk proteins'], ['hydrolyzed soy protein', 'Hydrolyzed vegetable protein'], ['vitamin E acetate', 'Added vitamins and minerals'],
    ['monkfruit extract', 'Monk fruit'], ['modified plant-based oil (EPG)', 'Esterified propoxylated glycerol (EPG)'], ['epg', 'Esterified propoxylated glycerol (EPG)'], ['reb', 'Steviol glycosides (stevia)'], ['reb m', 'Steviol glycosides (stevia)'], ['bovine collagen peptides', 'Collagen peptides'], ['medium chain triglycerides', 'MCT oil'], ['MCT oil powder', 'MCT oil'],
    ['isomalto-oligosaccharides', 'Isomalto-oligosaccharides (IMO)'], ['isomalt', 'Lactitol / isomalt / polyglycitol'], ['allulose syrup', 'Allulose'], ['L-carnitine L-tartrate', 'L-carnitine'], ['creatine monohydrate', 'Creatine'], ['acesulfame potassium', 'Acesulfame K'], ['resistant maltodextrin', 'Dietary fibers (inulin, psyllium)'], ['gum base', 'Gum base'], ['bitter orange peel', 'Fruit']]) eq(name(raw), want, raw);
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
  const y = (t) => E.analyze(`Ingredients: tomatoes, water, basil, ${t}`, { nutrition: facts, profile: 'yuka' }).score; const r = (t) => E.analyze(`Ingredients: tomatoes, water, basil, ${t}`, { nutrition: facts }).score;
  eq(y('sucralose'), 49, 'Yuka-style: one high-risk additive caps at 49'); eq(y('xanthan gum'), 84, 'limited risk −6'); eq(y('phosphoric acid'), 75, 'moderate risk −15');
  eq(r('xanthan gum'), 84); eq(r('phosphoric acid'), 74, 'no-risk: moderate risk can never be Excellent'); eq(r('sucralose'), 24, 'no-risk: one high-risk ingredient is Bad'); eq(r('sucralose, aspartame'), 20, 'each further one costs 4 more');
});
const everyday = new Map(Object.entries(L.EVERYDAY).map(([k, v]) => [k.replace('flavour', 'flavor'), v]));
test('an additive with any cancer link, even a possible one, is high risk and makes a food Bad', () => {
  for (const x of readJson('public/data/db/core.json').ratings) if (x[9] && !everyday.has(x[1])) ok(x[3] < 25, `${x[1]} ${x[3]}`);
  for (const x of readJson('public/data/db/cosmetics.json').ratings) if (x[9] && !everyday.has(x[1])) ok(x[3] < 25, `cosmetics: ${x[1]} ${x[3]}`);
  for (const [t, w] of [['aspartame', 'possible'], ['potassium sorbate', 'link'], ['sodium nitrite', 'probable'], ['bacon', 'known'], ['salted fish', 'known'], ['aloe vera whole leaf extract', 'possible'], ['smoke flavor', 'possible']]) { const x = E.lookup(t).rating; if (t !== 'smoke flavor') ok(x.tags.includes(w), `${t}: ${x.tags}`); ok(E.analyze(`Ingredients: oats, water, ${t}`).score < 25, t); }
  ok(E.analyze('Ingredients: oats, water, sugar').score > 24, 'plain sugar is judged by nutrition, not capped');
});
test('everyday foods with a catch lose a few points, not the whole score', () => {
  eq([...everyday.keys()].sort().join('; '), ['Acetate preservatives', 'Alcohol (ethanol)', 'Alcohol-based flavor extracts', 'Aloe vera', 'Bleached flour', 'Essential oils rich in estragole, methyleugenol or safrole', 'Palm oil', 'Red meat', 'Smoked foods', 'Traditional Asian pickled vegetables', 'Wine, beer and spirits in food'].join('; '), 'the list of exceptions grew or shrank');
  const facts = { nutrition: { kcal: 60, satFat: 0.2, sugar: 2, sodium: 60, fiber: 4, protein: 4 } }; const s = (t, o = facts) => E.analyze(`Ingredients: tomatoes, water, basil${t}`, o).score; const base = s('');
  eq(s(', vanilla extract'), base); for (const t of ['beef', 'white wine', 'smoked paprika', 'kimchi', 'acetic acid']) eq(s(`, ${t}`), base - 6, t); for (const t of ['palm oil', 'bleached wheat flour']) eq(s(`, ${t}`), Math.min(74, base - 15), t);
  eq(s(', beef', { ...facts, profile: 'yuka' }), base, 'Yuka judges meat by its nutrition facts only');
  for (const t of ['wine, sugar', 'water, vodka, lime juice']) ok(E.analyze('Ingredients: ' + t).score < 25, t); ok(E.analyze('Ingredients: water, alcohol, vanilla bean extractives').score > 24, 'a bottle of vanilla extract is not a drink');
  const meat = (t, sodium) => E.analyze('Ingredients: ' + t, { nutrition: { kcal: 230, satFat: 4, sugar: 0, sodium, fiber: 0, protein: 28 } }).items[0].rating.name;
  eq(meat('pork, sea salt', 2000), 'Processed meat'); eq(meat('beef, water, salt, spices', 350), 'Red meat'); eq(meat('fried pork rinds, salt', 1900) === 'Processed meat', false); eq(meat('roasted chicken, salt, sugar', 8300), 'Poultry');
  const names = (t) => E.analyze('Ingredients: ' + t).concerns.map((i) => i.rating.name).join(); ok(!names('carrots, celery juice, celery powder').includes('Celery')); ok(names('turkey, water, sea salt, celery powder').includes('Celery')); ok(names('carrots, cultured celery juice').includes('Celery'));
});
test('scores stay in 1–100, and no-risk is never softer than Yuka-style', () => {
  for (const t of ['sugar', 'water', 'Ingredients: pork, salt, sodium nitrite', 'Ingredients: oats, almonds, dates, cinnamon', 'Sugar, corn syrup, red 40, yellow 5, titanium dioxide', 'aspartame, acesulfame K, sucralose, BHA, BHT']) {
    const s = E.analyze(t); const y = E.analyze(t, { profile: 'yuka' }); for (const a of [s, y]) ok(a.score >= 1 && a.score <= 100, t); ok(s.score <= y.score, `${t}: ${s.score} > ${y.score}`);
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
test('every rating is complete', () => {
  for (const f of ['core', 'cosmetics']) for (const r of readJson(`public/data/db/${f}.json`).ratings) { ok(r[3] >= 1 && r[3] <= 100 && r[4] >= 1 && r[4] <= 100, `${f}: ${r[1]} ${r[3]} ${r[4]}`); ok(r[5].length > 5, `${r[1]} has no reason`); ok(r[11].length > 0, `${r[1]} has no source`); }
  for (const r of E.ratings.values()) ok(r.score <= r.yuka, `${r.name}: no-risk ${r.score} is softer than ${r.yuka}`);
});
test('every risky food has a plain explanation, and only cancer links carry a cancer tag', () => {
  const SKIP = /contaminant|solvent|pesticide|herbicide|fungicide|insecticide|flame|monomer|plasticiser|packaging\b(?! gas)|fuel|industrial|sterilant|metabolite/;
  const food = (r) => { const d = [].concat(r.entry?.domain ?? 'any'); return d.includes('any') || d.includes('food'); }; const all = L.allRatings(); const names = new Set([...all.map((r) => r.name), ...Object.values(L.COSMETIC_GROUPS).map((g) => g.label)]);
  assert.deepEqual([...L.PLAIN.keys()].filter((k) => !names.has(k.replace(/^skin:/, ''))), []);
  assert.deepEqual(readJson('public/data/db/cosmetics.json').ratings.filter((r) => r[3] < 50 && !r[12]).map((r) => r[1]), [], 'a risky cosmetic without a plain explanation');
  for (const r of readJson('public/data/db/cosmetics.json').ratings) if (r[12]) eq(!!r[9], r[12][0].split(',').some((t) => L.CANCER_TAGS.includes(t)), `cosmetic: ${r[1]}`);
  assert.deepEqual(all.filter((r) => food(r) && r.score < 75 && !r.plain && !SKIP.test(r.cat)).map((r) => r.name), []);
  for (const r of all) if (r.plain) { eq(!!r.carc, r.plain.tags.some((t) => L.CANCER_TAGS.includes(t)), r.name); for (const t of r.plain.tags) ok(L.HAZARDS[t], `${r.name}: unknown tag ${t}`); ok([1, 2, 3].includes(r.plain.sure) && r.plain.is.length > 10 && r.plain.deal.length > 20, r.name); ok((r.plain.is + r.plain.deal).length < 330, `${r.name}: explanation too long`); }
});
test('an additive nobody has rated never turns green through its group', () => {
  for (const x of ['zorblax gum', 'zorblax wax', 'calcium zorblate silicate', 'zorblax stearate']) ok(!E.lookup(x), x);
  for (const x of ['tara gum', 'magnesium stearate', 'rice starch', 'xantham gum', 'citric acid anhydrous', 'mixed tocopherols']) ok(E.lookup(x), x);
});
test('a risky additive cannot hide inside a longer phrase', () => {
  const reds = (t) => E.analyze('Ingredients: ' + t, { kind: 'food' }).concerns.filter((i) => i.tier === 3).map((i) => i.rating.name).sort();
  assert.deepEqual(reds('water, Red 40 Blue 1'), ['Allura red (Red 40)', 'Brilliant blue (Blue 1)']);
  assert.deepEqual(reds('natural flavors polysorbate 80'), ['Polysorbate 80']); assert.deepEqual(reds('soy lecithin azodicarbonamide'), ['Azodicarbonamide']);
  ok(reds('soybean oil with TBHQ for freshness').some((n) => /TBHQ/.test(n))); ok(reds('soybean oil, BHA and BHT added to help protect flavor').length === 2);
  ok(reds('artificial flavors and colors').includes('Artificial color (not named)')); ok(reds('Sucralose ++Vitamins and Minerals: Calcium Phosphate').includes('Sucralose')); ok(reds('Bacon cured with: water, salt').includes('Processed meat')); ok(reds('ham with natural juices').includes('Processed meat'));
  ok(reds('E 171').length === 1); ok(reds('whole leaf aloe vera juice').length === 1); ok(reds('cultured swiss chard powder').length === 1); ok(reds('tonka bean').length === 1); ok(reds('betel nut').length === 1);
  for (const x of ['puffed amaranth', 'amaranth seed', 'acetylated monoglycerides', 'choline bitartrate', "Frank's hot sauce", 'bacon flavor', 'pepperoni seasoning', 'natural flavors and colors', 'swiss chard']) assert.deepEqual(reds(x), [], x);
  const split = E.analyze('Ingredients: soybean oil with TBHQ', { kind: 'food' }).items; eq(split.length, 2); eq(split[1].rating.tier, 3); eq(split[0].tier, 1, 'the oil is not blamed for the TBHQ');
});
test('names that used to be read wrongly', () => {
  const is = { // expected rating → names as printed
    'Refined (enriched) flour': ['unbromated flour', 'wheat flour-unbleached', 'enriched unbleached unbromated wheat flour'], 'Whole grains': ['unbleached unbromated whole wheat flour'], 'Bleached flour': ['bleached unbromated flour', 'enriched bleach flour'],
    'Flavoring substance': ['santalyl phenylacetate', 'p,alpha,alpha-trimethylbenzyl alcohol', 'geranyl acetate'], 'Tocopherols (vitamin E)': ['dl-alpha-tocopheryl acetate'], 'Acetate preservatives': ['sodium diacetate', 'acetic acid'], 'Alcohol (ethanol)': ['ethyl alcohol'],
    'Allura red (Red 40)': ['cred #40', 'FD&C rd 40', 'red 40lake', 'red fd&c 40', 'red 40 lake', 'color added red 40'], 'Tartrazine (Yellow 5)': ['FD&C colors yellow #5 lake', 'yellow5', 'FD&C 5', 'yelow 5'], 'Sunset yellow (Yellow 6)': ['artificial color yellow #6', 'yellow fd&c 6'], 'Brilliant blue (Blue 1)': ['blu 1', 'blue i lake'], 'Artificial color (not named)': ['fd&c yellow', 'fd&c red 5', 'artificial green color'],
    'Red meat': ['beef including beef juices', 'baby pork back rib in sauce', 'meat from feral swine'], 'Cheese': ['unsmoked provolone cheese', 'provolone cheese not smoked'], 'Processed meat': ['smoked bacon', 'smoked turkey breast', 'uncured smoked ham'], 'Milk': ['condensed skim milk', "full cream cow's milk"], 'Sugar': ['sweetened condensed skim milk', 'condensed milk', 'maraschino cherries', 'yogurt coating', 'cane sugar1'], 'Prepared food': ['breaded chicken patty', 'dark chocolate ice cream', 'egg substitute', 'yogurt pretzel balls'],
    'TBHQ': ['tbqh', 'tenox'], 'Polysorbate 80': ['polisorbate 80'], 'Carrageenan': ['cargeenan'], 'Sucralose': ['sucrlose'], 'Sulfites': ['sulfurous anhydride'], 'Taurine': ['oftaurine'], 'Mono- and diglycerides of fatty acids': ['mono', 'glycerol esters of fatty acids', 'diglycerides of fatty acids'],
    'Smoked foods': ['smoked paprika powder', 'smoked gouda cheese', 'smoked oysters', 'hardwood smoked sugar', 'ground chipotle', 'smoked garlic'],
    'Olive oil': ['oil olive'], 'Artificial flavor': ['natural and artificial pomegranate'], 'Broth and stock': ['chicken soup powder'], 'Vegetables': ['dried wheat grass'], 'Brominated vegetable oil': ['bromonated soybean oil'], 'Gum base': ['chicle'], 'Glycerol ester of wood rosin': ['rosin'], 'Dried fruit': ['raisin', 'golden raisins'], 'Fruit': ['cotton candy grapes'], 'L-carnitine': ['l-cartine'], 'Calcium disodium EDTA': ['calcium disodium ethylenediaminetetraacetic acid'],
    'Maltodextrin': ['malto-dextrins'], 'Sodium / calcium stearoyl lactylate': ['sodium stearyl lactate'], 'Fully hydrogenated / interesterified fat': ['interesterifled soybean oil'], 'Butter and ghee': ['enzyme modified butter'], 'Propionates': ['cultured dextrose'], 'Annatto': ['annatto color'], 'Sodium bicarbonate / carbonates': ['ins 500ii'],
  };
  for (const [name, list] of Object.entries(is)) for (const x of list) eq(E.lookup(x)?.rating.name, name, x);
  for (const x of ['non hydrogenated vegetable oil blend', 'sulfite free coconut', 'non-dairy cocoa butter', 'non-hydrogenated margarine', 'trans fat free shortening', 'non-alcoholic beer']) ok((E.lookup(x)?.rating.tier ?? 0) < 2, x);
  ok(!E.lookup('non-dairy') && !E.lookup('no preservatives added'), 'a claim is not an ingredient');
  ok(E.lookup("no nitrites added")?.rating.name === 'Processed meat', 'only cured meat says this');
});
test('brackets and roles are read in context', () => {
  const sc = (x) => E.analyze('Ingredients: ' + x); const red = (x) => sc(x).concerns.filter((i) => i.tier === 3).map((i) => i.rating.name);
  for (const x of ['sugar, gelatin (pork)', 'collagen peptides (bovine)', 'gelatin (from beef)', 'water, natural flavor (beef)', 'cheese (milk, enzymes (porcine))', 'collagen (grass-fed bovine hide)', 'bovine colostrum', 'oats, amaranth', 'ferrous sulfite', 'hydrolyzed yeast protein']) eq(red(x).join(), '', x);
  for (const x of ['meatballs (beef, water)', 'filling (pork, salt)', 'gelatin, pork', 'pork', 'broth (water, pork)', 'beef (beef, salt)']) ok(x.startsWith('broth') || sc(x).concerns.some((i) => i.rating.name === 'Red meat'), x);
  ok(!red('chocolate, caramel (sugar, corn syrup, milk, butter)').length); ok(red('water, caramel color').length && red('sugar, caramel').length, 'a bare caramel may be the dye');
  for (const x of ['colour (amaranth, tartrazine)', 'colour: amaranth', 'sugar, colour amaranth']) ok(red(x).includes('Red 2 (amaranth dye)'), x);
});
test('an ordinary word next to a risky name does not change its rating', () => {
  const words = [(x) => x + ' powder', (x) => 'natural ' + x, (x) => 'organic ' + x, (x) => 'added ' + x, (x) => x + ' blend', (x) => x + ' solution', (x) => 'contains ' + x, (x) => x + ' (preservative)', (x) => 'less than 2% of ' + x]; let n = 0; const lost = [];
  for (const a of L.ADDITIVES) { const d = [a.domain ?? 'any'].flat(); if (!d.includes('any') && !d.includes('food')) continue;
    for (const al of a.aliases) { if (al.length < 4 || /^(?!cultur).*celery/.test(al) /* depends on the rest of the label */ || al.endsWith('-') || /^e\d|^\d/.test(al) || !(E.lookup(al)?.rating.tier >= 2)) continue; for (const f of words) { n++; if (!E.analyze('Ingredients: ' + f(al)).flat.some((i) => i.rating?.tier >= 2)) lost.push(f(al)); } } }
  ok(n > 6000 && lost.length / n < 0.012, `${lost.length} of ${n} lost: ${lost.slice(0, 12).join('; ')}`);
});
test('no substance on the cancer agency list is filed under something harmless', () => {
  const rows = readFileSync(join(ROOT, 'data/db/iarc.tsv'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')); ok(rows.length > 280);
  for (const l of rows) for (const x of l.split('\t')[1].split('|')) { const r = E.lookup(x)?.rating; ok(r?.carc && r.tier === 3, `${x} → ${r?.name}`); }
  for (const x of ['isoeugenol', 'furfuryl alcohol', 'propylene oxide', 'pyridine', 'myrcene', 'hydrazine', 'serpentaria']) ok(E.analyze(`Ingredients: water, ${x}`).score <= 24, x);
  for (const x of ['raisins', 'mustard', 'nickel-free salt', 'styrian pumpkin seed oil', 'chromium picolinate', 'cobalamin', 'furfuryl acetate', 'coconut oil', 'ion exchange whey protein isolate', 'corn endosperm oil', 'edta']) ok(!E.lookup(x)?.rating.carc, x);
  for (const x of ['perfluorohexane', 'octafluorocyclobutane', 'styrene-divinylbenzene resin', 'glutaraldehyde', 'toluene', 'dimethylamine-epichlorohydrin copolymer']) ok((E.lookup(x)?.rating.tier ?? 0) >= 2, x);
});
test('sugar, calories, fat, salt, fibre and protein rows', () => {
  const f = (t, o) => Object.fromEntries(E.analyze('Ingredients: ' + t, o).facts.map((x) => [x.id, x]));
  const cola = f('carbonated water, high fructose corn syrup, caramel color, phosphoric acid'); eq(cola.sugar.level, 3); ok(cola.sugar.estimated && !cola.sugar.good);
  const oats = f('whole grain rolled oats'); eq(oats.sugar.level, 0); ok(oats.fiber.good); eq(Object.keys(oats).length, 6);
  const real = f('oats, honey', { nutrition: { kcal: 400, satFat: 1, sugar: 30, sodium: 700, fiber: 1, protein: 9 } }); eq(real.sugar.level, 2); eq(real.sodium.level, 3); eq(real.fiber.good, false); eq(real.protein.level, 0, '9% of calories is no protein food'); eq(f('whey protein', { nutrition: { kcal: 380, satFat: 1, sugar: 3, sodium: 100, fiber: 0, protein: 75 } }).protein.level, 2); ok(!real.sugar.estimated);
  for (const x of Object.values(f('water'))) if (x.id !== 'fiber' && x.id !== 'protein') eq(x.level, 0, x.id);
});
test('Yuka-published tiers are applied as published in Yuka-style', () => { const band = (s) => (s < 25 ? 3 : s < 50 ? 2 : s < 75 ? 1 : 0); for (const a of L.ADDITIVES) if (a.yuka) { const r = E.ratings.get('=' + a.name); if (r) { eq(band(r.yuka), { green: 0, yellow: 1, orange: 2, red: 3 }[a.yuka], a.name); ok(r.published, a.name); } } });
test('search shards and stats agree with the build', () => {
  const st = readJson('public/data/db/stats.json'); assert.deepEqual(st, readJson('src/data/db-stats.json')); ok(st.food > 50000 && st.cosmetics > 24000, 'database shrank'); ok(st.usMentionsRated > 99, `coverage ${st.usMentionsRated}`);
  const sh = readJson('public/data/db/f/ca.json'); const max = readJson('public/data/db/core.json').ratings.length; ok(sh.some((r) => r[0] === 'Carrageenan')); ok(sh.every((r) => r.length === 4 && r[1] >= 0 && r[1] < max && r[3] <= 2));
  ok(existsSync(join(ROOT, 'data/db/unrated.tsv')) && readFileSync(join(ROOT, 'data/db/unrated.tsv'), 'utf8').length > 100);
});
test('a 40-ingredient label grades in under 60 ms', () => { const t = 'Ingredients: ' + Array.from({ length: 40 }, (_, i) => ['wheat flour', 'cane sugar', 'organic diced carrots', 'natural flavr', 'guar gum'][i % 5] + (i > 4 ? ' ' + 'abcdefghij'[i % 10] : '')).join(', '); const t0 = performance.now(); E.analyze(t); const ms = performance.now() - t0; ok(ms < 60, `${ms.toFixed(0)} ms`); });

console.log(process.exitCode ? '\nengine tests: failures above' : `engine tests: ${n} passed`);
