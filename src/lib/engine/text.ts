/**
 * Text normalisation shared by the label parser, the matcher and the database build.
 * Everything that is compared anywhere is compared as a `key()`: lower-case, no accents, American
 * spelling, singular words. "Organic Tomatoes*" and "organic tomato" are the same key.
 */

/** Lower-case and drop accents so "crème fraîche", "Azúcar" and "œuf" compare as plain letters. */
export function fold(s: string): string {
  return s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', reg: '', trade: '', deg: '' };

/** Tidy raw label text: markup, entities, OCR confusions, bracket styles, footnote marks. */
export function cleanText(s: string): string {
  return s
    .replace(/<\/?[a-z][^>]{0,200}>/gi, '')
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/&#(\d{2,5});/g, (_, n) => String.fromCharCode(+n))
    .replace(/[‘’ʼ´`]/g, "'").replace(/[“”„«»]/g, '"').replace(/[‐‑‒–—]/g, '-').replace(/\u00ad/g, '')
    .replace(/[{[]/g, '(').replace(/[}\]]/g, ')')
    .replace(/[|]/g, 'l')
    .replace(/[£€]\s?(?=\d{3})/g, 'E')
    .replace(/_/g, ' ')
    .replace(/[®™©†‡¹²³°¤§¶#^~]+(?=\D|$)/g, ' ')
    .replace(/\*+/g, ' ')
    .replace(/[ \t\u00a0\u2000-\u200b\ufeff]+/g, ' ')
    .trim();
}

const KEEP_S = new Set(['molasses', 'asparagus', 'hummus', 'couscous', 'citrus', 'swiss', 'grass', 'bass', 'gas', 'watercress', 'cress', 'lens', 'series', 'species', 'schnapps', 'brussels', 'us', 'bus', 'plus', 'is', 'as', 'vitis', 'cannabis', 'anis', 'ananas', 'des', 'les', 'glass', 'less', 'process', 'swiss', 'texas', 'kansas', 'christmas', 'bourbon', 'gras', 'mas', 'tapas', 'pancreas', 'amaretto', 'jus', 'peas-', 'boneless', 'skinless', 'seedless', 'oats-']);
const IRREGULAR: Record<string, string> = {
  leaves: 'leaf', loaves: 'loaf', halves: 'half', calves: 'calf', cookies: 'cookie', brownies: 'brownie', smoothies: 'smoothie', pies: 'pie', veggies: 'veggie', calories: 'calorie', prairies: 'prairie',
  geese: 'goose', knives: 'knife', olives: 'olive', chives: 'chive', endives: 'endive', cloves: 'clove', chilies: 'chili', chillies: 'chili', chilli: 'chili', chile: 'chili', chiles: 'chili', chilis: 'chili', chilly: 'chili',
  bacteria: 'bacteria', fungi: 'fungi', yoghurt: 'yogurt', yoghourt: 'yogurt', yogourt: 'yogurt', wholewheat: 'whole wheat', wholegrain: 'whole grain', wholemeal: 'whole wheat', colouring: 'coloring', soya: 'soy', maize: 'corn', dioxyde: 'dioxide', whisky: 'whiskey',
  vitamins: 'vitamin', vitamine: 'vitamin', vitamines: 'vitamin', vit: 'vitamin', jalapenos: 'jalapeno', jalepeno: 'jalapeno', jalapeno: 'jalapeno', carrageenin: 'carrageenan', carageenan: 'carrageenan', carrageen: 'carrageenan', riboflavine: 'riboflavin', thiamin: 'thiamine', buttermilk: 'buttermilk', no: 'no',
};

/** Singular form of one lower-case word. */
export function singular(w: string): string {
  const irr = IRREGULAR[w]; if (irr) return irr;
  if (w.length < 4 || !w.endsWith('s') || KEEP_S.has(w) || /(ss|us|is|ous|'s)$/.test(w)) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/oes$/.test(w)) return w.slice(0, -2);
  if (/(ches|shes|xes|sses|zzes)$/.test(w)) return w.slice(0, -2);
  return w.slice(0, -1);
}

const SPELLING: Array<[RegExp, string]> = [
  [/\bcolour/g, 'color'], [/\bflavour/g, 'flavor'], [/\bflavoring/g, 'flavor'], [/\bcoloring/g, 'color'], [/sulph/g, 'sulf'], [/\bfibre/g, 'fiber'], [/aluminium/g, 'aluminum'],
  [/wheatflour/g, 'wheat flour'], [/\bcornflour\b/g, 'corn starch'], [/\bcornstarch/g, 'corn starch'], [/\bcornmeal/g, 'corn meal'], [/\b(on)ionpowder/g, 'onion powder'],
  [/\b(pasteur|homogen|carmel|caramel|stabil|hydrolys|crystall|fertil|steril|ion|oxid|demineral|micron|pulver|deodor)ised\b/g, '$1ized'], [/hydrolysed/g, 'hydrolyzed'], [/stabiliser/g, 'stabilizer'], [/skimmed/g, 'skim'],
  [/\bnon[- ]?fat\b/g, 'nonfat'], [/\blow[- ]?fat\b/g, 'lowfat'], [/\bfat[- ]free\b/g, 'nonfat'], [/\bnon[- ]?gmo\b/g, 'nongmo'], [/\bgluten[- ]free\b/g, 'glutenfree'],
  [/\bf\.? ?d\.? ?(?:&|and|n)? ?c\.?\b/g, 'fd&c'], [/\bd ?& ?c\b/g, 'd&c'], [/\b(red|yellow|blue|green|orange|violet) (?:no|number|num|nr|dye|color|lake|n)? ?(\d{1,2})\b/g, '$1 $2'],
  [/\bvitamin((?!e\b)[a-k]\d{0,2})\b/g, 'vitamin $1'], [/\bvitamin ([a-k]) (\d{1,2})\b/g, 'vitamin $1$2'], [/\be[ -](\d{3,4}[a-z]?)\b/g, 'e$1'], [/\bins ?(\d{3,4}[a-z]?)\b/g, 'e$1'], [/\bmono (?:and )?di ?glyceride/g, 'mono-diglyceride'], [/\bmono- ?(?:and|&) ?di-? ?glyceride/g, 'mono-diglyceride'], [/\bmono ?(?:and|&) ?di-? ?glyceride/g, 'mono-diglyceride'], [/\bmonoglyceride and diglyceride/g, 'mono-diglyceride'],
];

/** Comparison key: folded, American spelling, singular, no punctuation except inside chemical names. */
export function key(raw: string): string {
  let s = fold(raw).replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9&/\-.'%\s]/g, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ').replace(/'s\b/g, '').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  s = s.split(' ').map(singular).join(' ');
  for (const [re, to] of SPELLING) s = s.replace(re, to);
  return s.replace(/(^|\s)[-/&]+(?=\s|$)/g, ' ').replace(/^[-/&.\s%]+|[-/&.\s]+$/g, '').replace(/\s+/g, ' ').trim();
}

/** Bounded Damerau-Levenshtein distance (returns max+1 when exceeded). */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp: number[] = []; let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      cur[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    pp = prev; prev = cur;
  }
  return prev[b.length];
}
