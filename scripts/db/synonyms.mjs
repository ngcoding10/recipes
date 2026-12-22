// Build data/db/translations.json: ingredient words in other languages → English.
// scripts/db/build.mjs then splits it by first letter into public/data/db/t/.
//   node scripts/db/synonyms.mjs <additives.txt> <ingredients.txt>
// Source: Open Food Facts taxonomies (ODbL), github.com/openfoodfacts/openfoodfacts-server/tree/main/taxonomies
//
// A translation can never make a rating wrong by accident:
//   * the English name must be one the grader rates;
//   * a word that already means something in English here is skipped;
//   * a word with two English meanings is kept only if both get the same rating.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadLib, readJson } from './lib.mjs';
import { buildVocab } from './vocab.mjs';

const LANGS = ['fr', 'es', 'it', 'de', 'pt', 'nl', 'pl', 'sv', 'da', 'nb', 'ro', 'cs', 'hr', 'fi', 'hu', 'ca', 'tr'];
const L = await loadLib(); const v = buildVocab(L, readJson('data/db/taxonomy.json'));
const found = new Map(); const clash = new Set(); let blocks = 0;
for (const file of process.argv.slice(2)) for (const block of readFileSync(file, 'utf8').split(/\n\s*\n/)) {
  const names = {}; for (const l of block.split('\n')) { const m = /^([a-z]{2}):\s*(.+)$/.exec(l); if (m) (names[m[1]] ??= []).push(...m[2].split(/,(?!\d)/).map((s) => s.replace(/\\/g, '').trim()).filter(Boolean)); }
  if (!names.en) continue; blocks++;
  let en, to; for (const n of names.en) { const h = L.resolve(n, v, false); if (h && h.how !== 'head') { en = L.key(n); to = h.to; break; } } if (!en) continue;
  for (const lang of LANGS) for (const n of names[lang] ?? []) {
    const f = L.fold(n).replace(/[^a-z0-9\s/&-]/g, ' ').replace(/\s+/g, ' ').trim(); if (f.length < 3 || f.length > 60 || /^\d+$/.test(f)) continue;
    const own = v.map.get(L.key(f)) ?? L.resolve(f, v, false)?.to; if (own) { continue; }
    const had = found.get(f); if (had && had.to !== to) clash.add(f); else if (!had) found.set(f, { en, to });
  }
}
for (const f of clash) found.delete(f);
const map = Object.fromEntries([...found].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([f, x]) => [f, x.en]));
writeFileSync(join(ROOT, 'data/db/translations.json'), JSON.stringify({ source: 'Open Food Facts taxonomies, Open Database License (ODbL), https://world.openfoodfacts.org', langs: LANGS, map }));
console.log({ blocks, words: found.size, ambiguousDropped: clash.size, bytes: JSON.stringify(map).length });
