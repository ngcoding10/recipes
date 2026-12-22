// Build the ingredient database the site loads. Run: npm run build:db   (about 10 s)
//
// In  (data/db, see data/db/README.md): names.tsv (every ingredient name counted on real labels),
//     taxonomy.json (Open Food Facts), fda.json (FDA Substances Added to Food), inci.json and
//     annex.json (EU cosmetics inventory and annexes), nutrition-model.json, nutrient-model.json.
// Out (public/data/db): core.json + model.json (what the scanner needs), cosmetics.json,
//     f/*.json and c/*.json (browse and search, by the first two letters of any word), t/*.json
//     (words in other languages, by first letter), stats.json.
//     data/db/unrated.tsv lists names nobody could rate, as a to-do list.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadLib, readJson } from './lib.mjs';
import { buildVocab, iarcNames } from './vocab.mjs';

const L = await loadLib(); const OUT = join(ROOT, 'public/data/db'); const IN = 'data/db/';
const put = (f, v) => { const s = JSON.stringify(v); writeFileSync(join(OUT, f), s); return s.length; };
const vocab = buildVocab(L, readJson(IN + 'taxonomy.json'), readFileSync(join(ROOT, IN, 'extra-names.tsv'), 'utf8'), readFileSync(join(ROOT, IN, 'iarc.tsv'), 'utf8')); const iarc = new Map(iarcNames(L, readFileSync(join(ROOT, IN, 'iarc.tsv'), 'utf8')));
const synonyms = new Map(Object.entries(readJson(IN + 'translations.json').map));

// ---- FDA: 3,970 substances. A name we already know keeps its rating; the rest go by technical effect. ----
const fda = readJson(IN + 'fda.json'); const official = new Map(); let fdaNew = 0; // "--delisted" marks colours that lost approval
for (const [name, others, effect, banned] of fda) {
  const clean = name.replace(/\s*--?\s*(?:PROHIBITED|DELISTED).*$/i, '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); const k = L.key(clean); if (!k) continue;
  let hit = L.resolve(clean, vocab, false);
  if (hit?.how === 'head') hit = undefined;
  for (const o of others) { if (hit) break; const h = L.resolve(o, vocab, false); if (h?.how === 'exact') hit = h; }
  if (hit && !(banned && !hit.to.startsWith('='))) { official.set(k, { name: clean, to: hit.to }); continue; }
  const e = effect.toUpperCase();
  const to = banned || /delisted/i.test(name) ? 'prohibited' : /FLAVORING AGENT|FLAVOR ENHANCER/.test(e) ? 'fema' : /ENZYME/.test(e) ? '=Lysozyme / invertase (enzymes)' : /NUTRIENT SUPPLEMENT/.test(e) ? '=Added vitamins and minerals' : /COLOR/.test(e) ? 'color' : /STABILIZER|THICKENER/.test(e) ? 'gumother' : /PH CONTROL/.test(e) ? 'acidother' : 'aid';
  official.set(k, { name: clean, to }); if (!vocab.map.has(k)) { vocab.map.set(k, to); fdaNew++; }
}

// ---- ratings table ----
const orgs = []; const sources = []; const srcIx = new Map();
const src = (refs) => refs.map((r) => {
  const id = r.url + '|' + r.title; let i = srcIx.get(id);
  if (i === undefined) { let o = orgs.indexOf(r.org); if (o < 0) o = orgs.push(r.org) - 1; i = sources.push([o, r.title, r.url]) - 1; srcIx.set(id, i); }
  return i;
});
const SERIOUS = /carcino|cancer|endocrin|hormon|reproducti|\bDNA\b|genotox/i;
const rows = new Map();
for (const r of L.allRatings()) {
  const refs = r.entry ? L.sourcesForAdditive(r.entry) : L.sourcesForFlag(r.name, r.cat, r.why);
  const flags = (r.additive ? 1 : 0) | (L.isTrace(r.id) ? 2 : 0) | (r.published ? 4 : 0) | (r.basis === 'reviewed' ? 8 : 0) | (r.carc || SERIOUS.test(r.why + r.evidence) ? 16 : 0);
  rows.set(r.id, [r.id, r.name, r.cat, r.score, r.yuka, r.why, r.evidence, r.e ?? '', flags, r.carc?.level === 'classified' ? 1 : r.carc ? 2 : 0, r.carc?.why ?? '', src(refs), r.plain ? [r.plain.tags.join(), r.plain.sure, r.plain.is, r.plain.deal] : 0]);
}
// The notes are written in British English; the labels people hold are American, so the site shows American spelling.
const US = [[/colour/g, 'color'], [/Colour/g, 'Color'], [/flavour/g, 'flavor'], [/Flavour/g, 'Flavor'], [/fibre/g, 'fiber'], [/Fibre/g, 'Fiber'], [/([Ss])ulph/g, '$1ulf'], [/ydrolys(e|i)/g, 'ydrolyz$1'], [/ydrolyzis/g, 'ydrolysis'], [/([Aa])luminium/g, '$1luminum'], [/([Tt])umour/g, '$1umor'], [/([Mm])ould/g, '$1old'], [/\b([Aa])naemi/g, '$1nemi'], [/oestro/g, 'estro'], [/diarrhoea/g, 'diarrhea'], [/([Aa])uthoris/g, '$1uthoriz'], [/([Rr])ecognis/g, '$1ecogniz'], [/stabilis/g, 'stabiliz'], [/crystallis/g, 'crystalliz'], [/oxidis/g, 'oxidiz'], [/([Pp])lasticis/g, '$1lasticiz'], [/aramelis/g, 'arameliz'], [/riticise/g, 'riticize'], [/eutralis/g, 'eutraliz'], [/metabolis(e|i)/g, 'metaboliz$1'], [/behaviour/g, 'behavior'], [/([Yy])oghurt/g, '$1ogurt'], [/programme/g, 'program'], [/favour/g, 'favor'], [/\blitre/g, 'liter'], [/caesium/g, 'cesium'], [/whisky/g, 'whiskey']];
const us = (s) => US.reduce((t, [a, b]) => t.replace(a, b), s);
const american = (r) => { for (const i of [1, 2, 5, 6, 10]) r[i] = us(r[i]); if (r[12]) r[12] = [r[12][0], r[12][1], us(r[12][2]), us(r[12][3])]; return r; };
const pack = (map, reviewed, ids) => { // key lists per rating
  const out = [{}, {}]; const ix = new Map(ids.map((id, i) => [id, i]));
  for (const [k, t] of map) { const o = out[reviewed.has(k) ? 0 : 1]; (o[ix.get(t)] ??= []).push(k); }
  return out.map((o) => Object.fromEntries(Object.entries(o).map(([i, ks]) => [i, ks.join('|')])));
};
const onlySkin = (r) => { const d = [].concat(L.rating(r[0])?.entry?.domain ?? 'any'); return !d.includes('any') && !d.includes('food'); };
const foodRows = [...rows.values()].filter((r) => !onlySkin(r));
const foodIds = foodRows.map((r) => r[0]); const foodIx = new Map(foodIds.map((id, i) => [id, i]));
const missing = new Set([...vocab.map.values()].filter((t) => !foodIx.has(t))); if (missing.size) throw new Error('unknown targets: ' + [...missing]);

vocab.danger = L.dangerOf(vocab, (t) => { const r = rows.get(t); return r && { score: r[3], additive: !!(r[8] & 1) }; }); // same hidden-additive check as on a full label

// ---- entries: one per distinct ingredient; spellings and packing words fold into it ----
const lines = readFileSync(join(ROOT, IN, 'names.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t'));
const entries = new Map(); const unrated = []; const seenNames = new Set(); const tally = { mentions: 0, rated: 0, wf: 0, wfRated: 0 };
const pretty = (s) => { s = L.cleanText(s).replace(/\s+/g, ' ').replace(/^[^\p{L}\d]+|[^\p{L}\d)]+$/gu, ''); s = s.toLowerCase().replace(/\b(?:dha|epa|msg|bha|bht|tbhq|mct|edta|datem|bcaa|usda|fd&c|d&c)\b/g, (m) => m.toUpperCase()).replace(/\bvitamin ([a-k]\d{0,2})\b/g, (_, x) => 'vitamin ' + x.toUpperCase()); return s.charAt(0).toUpperCase() + s.slice(1); };
const BASIS = { exact: 0, food: 2, rule: 2, head: 2, typo: 2 }; // 0 own reviewed entry · 1 official list · 2 rated as a group
function add(id, name, to, basis, n, wf, isBare) {
  const e = entries.get(id);
  if (!e) entries.set(id, { name, to, basis, n, wf, v: 1, bare: isBare }); else { e.n += n; e.wf += wf; e.v++; if (isBare && !e.bare) { e.name = name; e.bare = true; e.to = to; e.basis = basis; } }
}
for (const [k, n, wf, us, raw] of lines) {
  const N = +n, W = +wf, U = +us; tally.mentions += U; tally.wf += W;
  if (L.isNoise(k) && !vocab.map.has(k)) { tally.rated += U; tally.wfRated += W; continue; } // no substance named
  let hit = L.resolve(k, vocab, U < 50);
  if (!hit) { const en = synonyms.get(k); if (en) { hit = L.resolve(en, vocab, false); if (hit) { tally.rated += U; tally.wfRated += W; seenNames.add(k); continue; } } unrated.push([k, U, W, raw]); continue; }
  tally.rated += U; tally.wfRated += W; seenNames.add(k);
  if (hit.how === 'typo') { const e = entries.get(L.core(hit.via)); if (e) { e.n += N; e.v++; } continue; }
  const id = L.core(k); add(id, pretty(id === k && L.key(raw) === k ? raw : k), hit.to, hit.to.startsWith('iarc') ? 1 : BASIS[hit.how], N, W, id === k);
}
const fromLabels = entries.size;
for (const [k, o] of official) { const id = L.core(k); seenNames.add(k); if (!entries.has(id)) add(id, pretty(o.name), o.to, 1, 0, 0, true); else if (entries.get(id).basis === 2) entries.get(id).basis = 1; }
const afterFda = entries.size;
for (const [k, t] of vocab.map) { if (/^e\d|^in \d|^\d/.test(k) || iarc.get(k) === t) continue; // the cancer list is for looking names up, not for padding the count
  seenNames.add(k); const id = L.core(k); if (!entries.has(id)) add(id, pretty(k), t, vocab.reviewed.has(k) ? 0 : 2, 0, 0, true); }

// ---- cosmetics ----
const cmap = new Map(); const crev = new Set(); const cset = (k, t, rev) => { if (!k || k.length < 2 || cmap.has(k)) return; cmap.set(k, t); if (rev) crev.add(k); };
const skin = (a) => { const d = [].concat(a.domain ?? 'any'); return d.includes('any') || d.includes('cosmetic'); };
const cosmeticFirst = [...L.ADDITIVES].filter(skin).sort((a, b) => Number(!a.domain) - Number(!b.domain));
for (const a of cosmeticFirst) { cset(L.key(a.name.replace(/\(.*?\)/g, '')), '=' + a.name, true); for (const al of a.aliases) if (!al.endsWith('-')) cset(L.key(al), '=' + a.name, true); }
for (const [k, t] of iarc) cset(k, t, true);
const annex = readJson(IN + 'annex.json'); const inci = readJson(IN + 'inci.json');
const hair = new Set(inci.filter((x) => x[1] === 'hair-dyeing').map((x) => L.key(x[0]))); const ckey = (n) => L.key(n);
const plainRow = (p) => (p ? [p.tags.join(), p.sure, p.is, p.deal] : 0);
const crow = new Map(Object.entries(L.COSMETIC_GROUPS).map(([id, f]) => [id, [id, f.label, f.cat, f.score, f.score, f.why, '', '', 1 | (id === 'c:banned' ? 16 : 0), 0, '', src([{ org: 'EU', title: 'CosIng: cosmetic ingredient database', url: 'https://ec.europa.eu/growth/tools-databases/cosing/' }]), plainRow(L.PLAIN.get(f.label))]]));
const byRule = (k) => L.COSMETIC_RULES.find(([re]) => re.test(k))?.[1];
const cosEntries = new Map(); const cadd = (name, to, basis) => { const id = ckey(name); if (id && !cosEntries.has(id)) cosEntries.set(id, { name: pretty(name), to, basis }); };
for (const [a, to] of [['II', 'c:banned'], ['VI', 'c:uv'], ['V', 'c:preservative'], ['III', 'c:restricted'], ['IV', 'c:colorant']]) for (const n of annex[a]) {
  const k = ckey(n); const t = cmap.get(k) ?? (to === 'c:restricted' && hair.has(k) ? 'c:hairdye' : to); cset(k, t); cadd(n, t, crev.has(k) ? 0 : 1);
}
const FN = { perfuming: 'c:fragrance', masking: 'c:fragrance', flavouring: 'c:fragrance', 'hair-dyeing': 'c:hairdye', cleansing: 'c:surfactant', surfactant: 'c:surfactant', 'cosmetic-colorant': 'c:colorant', preservative: 'c:preservative', 'uv-absorber': 'c:other', 'uv-filter': 'c:uv' };
const extraC = {};
for (const [n, fn, res] of inci) {
  const k = ckey(n); let t = cmap.get(k); let basis = t ? (crev.has(k) ? 0 : 1) : 2;
  if (!t && /^II\/(?!358|360|416)/.test(res)) { t = 'c:banned'; basis = 1; }
  if (!t && /^III|^II\/(?:358|360)/.test(res)) { t = hair.has(k) ? 'c:hairdye' : 'c:restricted'; basis = 1; }
  if (!t) { t = byRule(k); if (!t || t === 'c:plant') t = FN[fn] ?? t ?? 'c:other'; if (t !== byRule(k)) cset(k, t); }
  else cset(k, t);
  cadd(n, t, basis);
}
for (const a of cosmeticFirst) cadd(a.name.replace(/\s*\(.*?\)/g, ''), '=' + a.name, 0);
// on-skin scores: the topical score where one exists
const cosRows = [...new Set([...cmap.values(), ...L.COSMETIC_RULES.map((r) => r[1])])].map((id) => {
  if (crow.has(id)) return crow.get(id);
  const r = [...rows.get(id)]; const a = L.rating(id).entry; const t = a?.topical;
  if (t && !a.yuka) {
    const c = t.carc?.level === 'classified';
    r[3] = t.carc ? L.carcScore(t.carc) : t.score; r[4] = t.carc ? (c ? 15 : 37) : t.score; r[5] = t.carc ? t.carc.why : t.score >= 75 ? 'No concern identified for use on skin.' : r[5];
    r[6] = t.carc ? r[6] : ''; r[8] = (r[8] & ~16) | (t.carc ? 16 : 0); r[9] = t.carc ? (c ? 1 : 2) : 0; r[10] = t.carc?.why ?? ''; r[12] = plainRow(L.PLAIN.get('skin:' + a.name)); // the usual plain words are about eating it
  }
  return r;
});
const cosIds = cosRows.map((r) => r[0]); const cosIx = new Map(cosIds.map((id, i) => [id, i]));

foodRows.forEach(american); cosRows.forEach(american);

// ---- write ----
rmSync(OUT, { recursive: true, force: true }); mkdirSync(join(OUT, 'f'), { recursive: true }); mkdirSync(join(OUT, 'c')); mkdirSync(join(OUT, 't'));
const built = new Date().toISOString().slice(0, 10); const sizes = {};
const file = (rs, map, rev) => { const [reviewed, foods] = pack(map, rev, rs.map((r) => r[0])); const used = [...new Set(rs.flatMap((r) => r[11]))]; const ix = new Map(used.map((s, i) => [s, i])); return { built, orgs, sources: used.map((i) => sources[i]), ratings: rs.map((r) => [...r.slice(0, 11), r[11].map((i) => ix.get(i)), r[12]]), reviewed, foods }; };
// words that only occur in additive names matched by their group and rated green (Engine.stranger)
const mapWords = new Set([...vocab.map.keys()].flatMap((k) => k.split(/[^a-z]+/))); const greenAdd = new Set(foodRows.filter((r) => (r[8] & 1) && r[3] >= 75).map((r) => r[0]));
const extraWords = new Set(); for (const [k] of lines) { const h = L.resolve(k, vocab); if (h && greenAdd.has(h.to) && (h.how === 'rule' || h.how === 'head')) for (const w of h.via.split(/[^a-z]+/)) if (w.length > 3 && !mapWords.has(w)) extraWords.add(w); }
sizes.core = put('core.json', { ...file(foodRows, vocab.map, vocab.reviewed), words: [...extraWords].sort().join(' ') }); sizes.cosmetics = put('cosmetics.json', file(cosRows, cmap, crev)); sizes.model = put('model.json', { ...readJson(IN + 'nutrition-model.json'), rows: readJson(IN + 'nutrient-model.json').rows });
function shards(dir, list, ix) {
  const by = new Map();
  for (const e of list) { const row = [e.name, ix.get(e.to), e.n ?? 0, e.basis]; for (const p of new Set(L.fold(e.name).split(/[^a-z0-9]+/).filter((w) => w.length > 1).map((w) => w.slice(0, 2)))) (by.get(p) ?? by.set(p, []).get(p)).push(row); }
  let bytes = 0; let max = 0; for (const [p, r] of by) { r.sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1)); const s = put(`${dir}/${p}.json`, r); bytes += s; max = Math.max(max, s); }
  return { files: by.size, bytes, max };
}
const list = [...entries.values()].filter((e) => e.name.length > 1 && !/^\d+$/.test(e.name));
sizes.f = shards('f', list, foodIx); sizes.c = shards('c', [...cosEntries.values()], cosIx);
const letters = {}; for (const [k, en] of synonyms) (letters[/^[a-z]/.test(k) ? k[0] : '0'] ??= {})[k] = en;
sizes.t = Object.entries(letters).map(([l, m]) => put(`t/${l}.json`, m)).reduce((a, b) => a + b, 0);
const top = list.filter((e) => e.n > 0).sort((a, b) => b.n - a.n).slice(0, 400).map((e) => [e.name, foodIx.get(e.to), e.n, e.basis]); sizes.top = put('top.json', top);
for (const e of list) if (!foodIx.has(e.to)) throw new Error(`"${e.name}" points at "${e.to}", which is not a food rating`);
const tierCount = (l, rs, ix) => [0, 1, 2, 3].map((t) => l.filter((e) => L.tierOf(rs[ix.get(e.to)][3]) === t).length);
const basisCount = (l) => [0, 1, 2].map((b) => l.filter((e) => e.basis === b).length);
const stats = { built, words: synonyms.size, languages: readJson(IN + 'translations.json').langs.length, food: list.length, cosmetics: cosEntries.size, names: seenNames.size, wholeFoods: list.filter((e) => e.wf > 0).length, reviewed: foodRows.filter((r) => r[8] & 8).length, explained: foodRows.filter((r) => r[12]).length, foodTiers: tierCount(list, foodRows, foodIx), cosmeticTiers: tierCount([...cosEntries.values()], cosRows, cosIx), foodBasis: basisCount(list), cosmeticBasis: basisCount([...cosEntries.values()]), labels: 1171475, usMentionsRated: +(100 * tally.rated / tally.mentions).toFixed(2), wfMentionsRated: +(100 * tally.wfRated / tally.wf).toFixed(2), wfLabels: 7294 };
put('stats.json', stats); writeFileSync(join(ROOT, 'src/data/db-stats.json'), JSON.stringify(stats, null, 1) + '\n');
unrated.sort((a, b) => b[1] - a[1]); writeFileSync(join(ROOT, IN, 'unrated.tsv'), 'name\tus_labels\twhole_foods_labels\tas_printed\n' + unrated.map((u) => u.join('\t')).join('\n') + '\n');
console.log(stats, sizes, { fromLabels, addedByFda: afterFda - fromLabels, addedByVocabulary: entries.size - afterFda, fdaNew, unrated: unrated.length });
