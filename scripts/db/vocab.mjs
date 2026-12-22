// Name → rating target, from the reviewed entries and the Open Food Facts ingredient taxonomy (ODbL).
/** data/db/iarc.tsv → [key, rating id] */
export const iarcNames = (L, text) => text.split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => { const [g, names] = l.split('\t'); return names.split('|').map((n) => [L.key(n), 'iarc' + g.toLowerCase()]); });
export function buildVocab(L, tax, extra = '', iarc = '') {
  const map = new Map(); const reviewed = new Set();
  const set = (k, t, rev) => { if (!k || k.length < 2 || map.has(k)) return; map.set(k, t); if (rev) reviewed.add(k); };
  const food = (a) => { const d = [].concat(a.domain ?? 'any'); return d.includes('any') || d.includes('food'); };
  for (const a of L.ADDITIVES) if (food(a)) {
    set(L.key(a.name.replace(/\(.*?\)/g, '')), '=' + a.name, true);
    for (const al of [...a.aliases, a.code ?? '']) if (!al.endsWith('-')) set(L.key(al), '=' + a.name, true);
  }
  // the cancer agency's list comes right after the reviewed entries, so no rule or group can file one of these under something harmless
  for (const [k, t] of iarcNames(L, iarc)) set(k, t, true);
  // taxonomy branch → target; first match on the node or any ancestor wins
  const ROOT = [['e(?=\\d)', null], ['mushroom', 'mushroom'], ['algae|seaweed', 'seaweed'], ['herb|spice', '=Herbs and spices'], ['legume|pulse|soya|bean', '=Legumes'], ['nut|seed', '=Nuts and seeds'], ['dried-fruit', '=Dried fruit'], ['fruit-juice-concentrate', 'juiceconc'], ['juice', '=Fruit juice'], ['vegetable', '=Vegetables'], ['fruit', '=Fruit'],
    ['fish|shellfish|seafood|crustacean|mollusc', '=Fish and seafood'], ['poultry', '=Poultry'], ['cheese', '=Cheese'], ['meat', '=Red meat'], ['egg', '=Eggs'], ['dairy|milk', '=Milk'], ['rice|pasta', '=White rice, pasta and refined grains'], ['flour', '=Refined (enriched) flour'], ['cereal', '=Whole grains'], ['oil-and-fat|vegetable-oil', 'fatunspec'], ['added-sugar', '=Sugar'], ['sweetener', 'unspecadd'], ['vinegar', '=Vinegar'],
    ['alcohol', 'alcohol'], ['salt', '=Salt'], ['vitamins|minerals', '=Added vitamins and minerals'], ['chocolate', '=Sweetened chocolate'], ['coffee', '=Coffee'], ['ferment', 'culture'], ['amino-acids', 'peptide'], ['enzyme', '=Lysozyme / invertase (enzymes)'], ['flavouring', 'flavor'], ['condiment|sauce', 'sauce'], ['dough|bread|biscuit|filling|coating|preparation', 'prepared'], ['protein', 'proteinother'], ['fiber|prebiotics', '=Dietary fibres (inulin, psyllium)'], ['starch', '=Starches (unmodified)'], ['extract', 'extract'], ['water', '=Water']]
    .map(([r, t]) => [new RegExp('^en:(?:' + r + ')' + (t === null ? '' : '$')), t]);
  for (const [names, e, anc] of tax) {
    let t;
    if (e) t = map.get('e' + e) ?? map.get('e' + e.replace(/[ivx]+$/, '').replace(/[a-z]$/, ''));
    else {
      const chain = ['en:' + names[0].toLowerCase().replace(/[^a-z0-9]+/g, '-'), ...anc];
      for (const [r, to] of ROOT) if (chain.some((x) => r.test(x))) { t = to; if (to === null) { const c = chain.find((x) => /^en:e\d/.test(x)).slice(3); t = map.get(c) ?? map.get(c.replace(/[a-z]+$/, '')); } break; }
    }
    if (t) for (const n of names) set(L.key(n), t, !!e);
  }
  // names added by hand (data/db/extra-names.tsv); these win over the taxonomy, never over a reviewed entry
  for (const line of extra.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [to, names] = line.split('\t'); const t = to.startsWith('~') ? map.get(L.key(to.slice(1))) ?? L.resolve(to.slice(1), { map, reviewed }, false)?.to : to; if (!t || !names) throw new Error('extra-names.tsv: ' + line.slice(0, 60));
    for (const n of names.split(',')) { const k = L.key(n); if (k.length >= 2 && !reviewed.has(k)) map.set(k, t); }
  }
  return { map, reviewed };
}
