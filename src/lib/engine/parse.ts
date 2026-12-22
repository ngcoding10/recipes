/**
 * Label text → a tree of ingredients.
 *
 * Handles what real labels do: nested sub-ingredients, "contains 2% or less of", functional notes
 * ("an emulsifier", "to preserve freshness"), group headings ("Filling:"), shared head words
 * ("palm and soybean oil", "vegetable oil (palm, canola)", "vitamins (B1, B6)"), claims
 * ("no artificial flavors") and allergen or address text after the list.
 */
import { cleanText, fold } from './text';

export interface LabelNode {
  raw: string;         // ingredient text as printed, without its note or percentage
  name: string;        // the same with shared words filled in ("palm" inside "vegetable oil (…)" → "palm oil")
  role?: string;       // printed function: "emulsifier", "for color"
  pct?: number;        // printed percentage
  minor?: boolean;     // listed after "contains 2% or less of"
  kids: LabelNode[];
  top: number;         // index of its top-level ancestor (label order = weight order)
  depth: number;
}
export interface ParsedLabel {
  nodes: LabelNode[];        // top level, in label order
  flat: LabelNode[];         // every node, parents before children
  headings: string[];        // "Bacon cured with:", "Filling:"; not ingredients, but they can name one
  claims: string[];          // "paraben-free" style text that is not an ingredient
  allergens: string;         // text of a separate "Contains: …" statement, if any
  organic: boolean;          // most of the leading ingredients are marked organic
  body: string;              // the text that was read as the ingredient list
}

const HEADING = /(?:^|[^\p{L}])(?:active |other |inactive )?(ingredients?|ingr[eé]dients?|ingredientes|ingredienti|zutaten|ingredi[eë]nten|ingredienser|composi[cç][aã]o|composition|inci)\s*(?:list)?\s*[:\-]?/iu;
const STOP = /(?:^|[\s.,;)])(?:contains?\s*:|contains\s+(?:milk|wheat|soy|egg|tree nuts?|peanuts?|fish|shellfish|sesame|gluten|almonds?|coconut|dairy|allergen)s?\b(?![^.,]{0,25}\b(?:ingredient|derivative|protein|powder|oil|flour|lecithin|less|solids)\b)|allergens?\b|allergy (?:advice|information|warning)|nutrition(?:al)? (?:facts|information|values?)|may contain|storage|store in|manufactured (?:for|by|in|on)|made (?:in a|on (?:shared|equipment)|on the same)|produced (?:by|in|on|for)|processed (?:in a|on)|packed (?:by|for|in a)|packaged in|best (?:before|by|if used)|net w(?:t|eight)|distributed by|dist\. by|imported by|keep (?:refrigerated|frozen|out of)|refrigerate after|directions|how to use|caution|warnings?\b|product of|visit us|www\.|for (?:best|external)|suitable for|puede contener|contiene:|peut contenir|pu[oò] contenere|kann spuren|pode conter|informaci[oó]n nutricional|valeurs nutritionnelles|valori nutrizionali|n[äa]hrwert|conservar en|[àa] conserver|conservare in|consumir preferentemente|[àa] consommer|da consumarsi|mindestens haltbar|fabriqu[ée] par|elaborado por|prodotto da|hergestellt)/iu;

/** Pull the ingredient list out of a whole-label dump (for example, OCR of the back of a pack). */
export function findList(text: string): { body: string; allergens: string } {
  let t = cleanText(text);
  const h = HEADING.exec(t);
  if (h) t = t.slice(h.index + h[0].length);
  let allergens = '';
  const s = STOP.exec(t);
  if (s && s.index > 12) {
    const rest = t.slice(s.index).replace(/^[\s.,;)]+/, '');
    if (/^contains/i.test(rest)) allergens = rest.replace(/^contains\s*:?\s*/i, '').split(/[.\n]/)[0].trim();
    // "Contains: …" in the middle of a list is an allergen note; keep a second list that follows it.
    t = t.slice(0, s.index);
  }
  return { body: t.trim(), allergens };
}

const ABBR = /(?:^|[\s(,])(?:[a-z]|no|nos|vit|incl|approx|st|spp|sp|var|subsp|ssp|min|max|dr|mt|ca|co|cv|vol|alc|inc|conc|art|nat|org|pwd|veg|hydr|part)$/i;

interface Raw { text: string; kids: Raw[]; label?: boolean }

/** Bracket-aware split. Unbalanced brackets (very common on labels) are closed or ignored. */
function tokenize(t: string): Raw[] {
  const root: Raw[] = []; const stack: Raw[][] = [root]; let buf = '';
  const flush = (label = false) => { const s = buf.trim(); buf = ''; if (s) stack[stack.length - 1].push({ text: s, kids: [], ...(label ? { label } : {}) }); };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '(') {
      const list = stack[stack.length - 1]; const s = buf.trim(); buf = '';
      const node: Raw = s || !list.length ? { text: s, kids: [] } : list[list.length - 1];
      if (s || !list.length) list.push(node);
      stack.push(node.kids);
    } else if (c === ')') { flush(); if (stack.length > 1) stack.pop(); buf = ''; if (/[a-z0-9]/i.test(t[i + 1] ?? '')) buf = ''; }
    else if (c === ',' && /\d/.test(t[i - 1] ?? '') && /\d/.test(t[i + 1] ?? '')) buf += c;     // 2,5% and 1,2-hexanediol
    else if (c === ',' || c === ';' || c === '•' || c === '·' || c === '\n' || c === '\r') flush();
    else if (c === ':') flush(true);
    else if (c === '.' && !/\d/.test(t[i + 1] ?? '') && !ABBR.test(buf)) flush();
    else buf += c;
  }
  flush();
  return root;
}

const FN = 'emulsif\\w*|preservatives?|antioxidants?|colou?rs?|colou?rings?|stabili[sz]\\w*|thicken\\w*|gelling agents?|acidity regulators?|acids?|acidulants?|acidifiers?|humectants?|firming agents?|sweeteners?|flavou?r enhancers?|anti-?\\s?caking(?: agents?)?|glazing agents?|raising agents?|leavening(?: agents?)?|dough conditioners?|bulking agents?|flour treatment agents?|mold inhibitors?|anti-?foam\\w*(?: agents?)?|sequestrants?|processing aids?|release agents?|carriers?|texturi[sz]ers?|flow agents?|free-?flow agents?|crystalli[sz]ation inhibitors?|enzymes? modifiers?|ph (?:control|adjuster)\\w*|color retention agents?|curing agents?|nutrients?|vitamins? and minerals?|minerals?|vitamins?|cultures?|coating agents?|propellants?|packaging gas\\w*';
const ROLE_WHOLE = new RegExp(`^(?:contains?\\s+)?(?:added\\s+)?(?:used\\s+)?(?:as\\s+)?(?:an?\\s+|the\\s+|permitted\\s+)?(?:natural(?:ly)?\\s+|artificial\\s+|synthetic\\s+)?(?:${FN})$`, 'i');
const PURPOSE = /(?:^|\s)(?:\(?(?:added|used)\s+)?(?:(?:to|for|as|which|that|helps?)\s+(?:an?\s+|the\s+|help\s+|better\s+|added\s+|natural\s+|extra\s+|its\s+)*(?:preserv\w*|maintain\w*|retain\w*|protect\w*|ensur\w*|prevent\w*|promot\w*|improv\w*|enhanc\w*|control\w*|reduc\w*|stabili[sz]\w*|slow\w*|delay\w*|inhibit\w*|colou?r\w*|flavou?r\w*|fresh\w*|textur\w*|taste|thicken\w*|anti-?\s?\w+|quality|moist\w*|tender\w*|leaven\w*|emulsif\w*|sweet\w*|acid\w*|smooth\w*|crisp\w*|consistency|dust\w*|separat\w*|clarity|firm\w*|mold\b|spoil\w*|processing|bind\w*|release|nutrition|keep\w*|dough|caking|sour\w*|tart\w*)|preserves?\s+(?:freshness|color|flavor|quality)|maintains?\s+\w+|prevents?\s+\w+|controls?\s+(?:acidity|ph)|retains?\s+\w+)\b.*$/i;
const PHRASE_ONLY = /^(?:and|or|of|the|with|less|more|each|following|the following|ingredients?|contains?|natural|organic|added|percent|or less|and less|or more|less than|made with|made from|product|approx\w*|contents?|trace\w*|other|blend|mix|total|per serving|daily value|source|average|vegan|vegetarian|kosher|halal|pareve|dairy|raw|usa|italy|eu|non gmo|gmo|gluten free|certified|quot|undefined|x|n\/a|none|ml|mg|mcg|iu|kcal|kj)$/i;
const CLAIM = /(?:^|\s)(?:no|without|free of|free from|does not contain|contains no|0\s?%|zero|not? (?:added|from))\s+\S|\b\w+[- ]free$|^(?:all|100%) natural$|\bnot treated with\b|\bno significant difference\b|\bnot bioengineered\b/i;
const NOT_CLAIM = /^(?:sugar|fat|lactose|caffeine|gluten|dairy|cage|glutenfree)[- ]free\s+\S+|cage[- ]free|no\.? ?\d/i;

const PREFIXES: RegExp[] = [
  /^(?:this product\s+)?(?:also\s+)?(?:may\s+)?(?:contain(?:s|ing)?|includes?|including|consists? of|composed of|comprised of|made (?:with|from|of)|prepared with|derived from|such as)\b(?:\s+(?:at least|only))?\s*/i,
  /^(?:less than|<|under|not more than|no more than|up to|at least|minimum|min|max|approx(?:imately)?|about|and)?\s*(?:\d+(?:[.,/]\d+)?|one|two|1\/2)\s*(?:%|percent)\s*(?:or less|and less|or more|max(?:imum)?|min(?:imum)?)?\s*(?:by weight\s*)?(?:of\b\s*)?/i,
  /^(?:or less|less than|or more|and less|than(?= (?:of|the|\d)))\s*(?:of\b\s*)?/i,
  /^(?:one or more|any|each|all|some|either|both)\s+(?:or more\s+)?(?:of\b\s*)(?:the\b\s*)?(?:following\b\s*)?/i,
  /^(?:the\s+)?following\b\s*(?:ingredients?|oils?)?\s*/i,
  /^(?:and\/or|and|or|&|\+|with|plus|of|the|an?|our|in|on|from:|also|then|topped with|coated (?:with|in)|covered (?:with|in)|cooked in|fried in|cured with|seasoned with|sweetened with|colou?red with|preserved with|flavou?red with|treated with|enriched with|fortified with|rubbed with|basted with|dusted with|sprinkled with|added)\s+(?=\S)/i,
  /^[-\s%.*+>=:/"'\\]+/,
];
const MINOR = /(?:less than|<|under|no(?:t)? more than)\s*(?:\d|1\/2|one|two)|(?:\d|one|two)\s*(?:%|percent)?\s*(?:%\s*)?(?:or|and) less|or less of/i;

const OIL_SRC = /^(?:(?:organic|refined|non-?hydrogenated|unhydrogenated|expeller[- ]pressed|cold[- ]pressed|high[- ]oleic|mid[- ]oleic|low[- ]linolenic|partially hydrogenated|fully hydrogenated|hydrogenated|interesterified|fractionated|modified|sustainable|rspo|certified|bleached|deodori[sz]ed|and|\/)\s+)*(?:palm|palm kernel|palm fruit|palm olein|palm stearin?|soy|soya|soybean|soya bean|canola|sunflower|sunflower seed|safflower|cottonseed|cotton seed|corn|maize|coconut|olive|rapeseed|rape seed|rape|peanut|groundnut|sesame|grapeseed|rice bran|avocado|shea|shea nut|illipe|sal|mango kernel|flaxseed|linseed|walnut|vegetable)$/i;
const GRAIN_SRC = /^(?:(?:organic|whole|whole grain|modified|enriched|bleached|unbleached|native|waxy)\s+)*(?:wheat|corn|maize|rice|brown rice|white rice|tapioca|cassava|potato|barley|oat|rye|spelt|millet|sorghum|buckwheat|quinoa|pea|chickpea|arrowroot|amaranth|soy|durum|semolina|teff|lentil)$/i;
const LECI_SRC = /^(?:soy|soya|sunflower|rapeseed|canola|egg)$/i;
const VIT = /^(?:a|c|d|d2|d3|e|k|k1|k2|b ?\d{1,2})$/i;
const HEADS: Array<[RegExp, RegExp, string]> = [
  [/\b(?:oils?|shortenings?|fats?|margarine)\b/i, OIL_SRC, 'oil'],
  [/\bflours?\b/i, GRAIN_SRC, 'flour'], [/\bstarch(?:es)?\b/i, GRAIN_SRC, 'starch'], [/\bmaltodextrins?\b/i, GRAIN_SRC, 'maltodextrin'], [/\blecithins?\b/i, LECI_SRC, 'lecithin'],
  [/\bvitamins?\b/i, VIT, 'vitamin'],
];

const COMPOUND = /\b(?:mono-?\s*(?:and|&|\/|,)\s*di-?\s*(?:glycerides?|esters?(?: of [a-z ]+)?)|mono-?glycerides and di-?glycerides|(?:natural|artificial)(?:ly)?\s*(?:and|&|\/|,)\s*(?:natural|artificial)(?:ly)?|f\.?\s?d\.?\s*(?:&|and)\s*c|d\s*(?:&|and)\s*c|half\s*(?:and|&|n)\s*half|macaroni (?:and|&) cheese|mac (?:and|&) cheese|sweet (?:and|&) sour|bread (?:and|&) butter|cookies (?:and|&) cr[eè]me?|m\s*&\s*ms?|salt (?:and|&) vinegar|(?:fruits?|vegetables?)\s*(?:and|&)\s*(?:fruits?|vegetables?)\s+(?:juice|concentrate|extract|powder|puree)|vegetable (?:and|&|and\/or) (?:palm|animal) (?:oil|fat)s?|sodium and calcium|calcium and sodium|white and black pepper|black and white pepper)\b/gi;

/** "palm and soybean oil" → ["palm oil", "soybean oil"]; compound names stay whole. */
function splitJoined(s: string): string[] {
  const held: string[] = [];
  const t = s.replace(COMPOUND, (m) => { held.push(/^(?:natural|artificial)/i.test(m) ? 'natural and artificial' : m); return `\u0001${held.length - 1}\u0002`; });
  const parts = t.split(/\s*\band\s*\/\s*or\b\s*|\s+(?:and|or|y|et|und)\s+|\s*&\s*|\s+\/\s+|\s+with\s+(?!live|pulp|bran|germ|juice|skin|bone|alkali|added|natural|other)|\s+\+\s+/i)
    .map((p) => p.replace(/\u0001(\d+)\u0002/g, (_, i) => held[+i]).trim()).filter(Boolean);
  if (parts.length < 2) return parts;
  const last = parts[parts.length - 1];
  for (const [head, src, word] of HEADS) {
    if (word === 'vitamin') { if (/^vitamins?\s/i.test(parts[0])) return parts.map((p, i) => (i && VIT.test(p) ? `vitamin ${p}` : p)); continue; }
    if (new RegExp(`\\b${word}s?$`, 'i').test(last) || (word === 'oil' && head.test(last))) return parts.map((p, i) => (i < parts.length - 1 && src.test(p) ? `${p} ${word}` : p));
  }
  return parts;
}

function context(name: string, parent: string): string {
  for (const [head, src, word] of HEADS) if (head.test(parent) && src.test(name)) return word === 'vitamin' ? `vitamin ${name}` : `${name} ${word}`;
  if (/^(?:no\.?\s*)?\d{1,2}(?:\s*lake)?$/i.test(name)) { const c = /\b(red|yellow|blue|green)\b/i.exec(parent); if (c) return `${c[1]} ${name}`; }
  return name;
}

const MAX_NODES = 220;

export function parseLabel(text: string): ParsedLabel {
  const { body, allergens } = findList(text);
  const claims: string[] = []; const headings: string[] = []; const flat: LabelNode[] = [];
  let count = 0;

  const build = (raws: Raw[], parent: string, depth: number, minorIn: boolean, top: number): LabelNode[] => {
    const out: LabelNode[] = []; let minor = minorIn; let role = ''; let sib = '';
    for (const r of raws) {
      if (count >= MAX_NODES) break;
      let s = r.text.replace(/\s+/g, ' ').trim();
      if (MINOR.test(s)) minor = true;
      let pct: number | undefined;
      const pm = /(?:^|\s)\(?(\d{1,3}(?:[.,]\d+)?)\s?%/.exec(s);
      if (pm && !MINOR.test(s)) { const v = parseFloat(pm[1].replace(',', '.')); if (v > 0 && v <= 100) pct = v; }
      if (CLAIM.test(s) && !NOT_CLAIM.test(s) && !r.kids.length) { claims.push(s); continue; }
      // leading phrases ("contains 2% or less of the following") may stack
      for (let g = 0; g < 6; g++) { const b = s; for (const re of PREFIXES) s = s.replace(re, ''); if (s === b) break; }
      s = s.replace(/\s*\(?\b\d{1,3}(?:[.,]\d+)?\s?%\)?\s*/g, ' ').replace(/\s+\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|g|iu|ml)\b.*$/i, '').trim();
      let own = '';
      const pur = PURPOSE.exec(s); if (pur) { own = pur[0].trim(); if (/\s(?:and|with)\s/i.test(own)) headings.push(own); s = s.slice(0, pur.index).trim(); }
      const tail = new RegExp(`[-,]?\\s+(?:an?|as an?)\\s+(?:natural\\s+)?((?:${FN})(?:\\s+agent)?)$`, 'i').exec(s); if (tail) { own ||= tail[1]; s = s.slice(0, tail.index).trim(); }
      s = s.replace(/^[-–\s.:'"\\/]+|[-–\s.:'"\\/]+$/g, '').replace(/\s*\bprocessed with alkali\b.*$/i, '');
      // "Vitamins (A, C)" and "Yellow 5, 6": too short to read without what came before
      if (/\bvitamins?\b/i.test(parent + ' ' + role) && VIT.test(s)) s = `vitamin ${s}`;
      if (/^(?:no\.?\s*)?\d{1,2}$/.test(s)) { const c = /\b(red|yellow|blue|green) (?:no\.? ?|#)?\d{1,2}\b/i.exec(out[out.length - 1]?.name ?? ''); if (c) s = `${c[1]} ${s}`; }
      const isRole = s !== '' && ROLE_WHOLE.test(s);
      if (r.label && !isRole && !HEADS.some(([h]) => h.test(s))) {
        // "Filling:" is a heading, not an ingredient
        headings.push(s); role = ''; continue;
      }
      if (r.label) { if (isRole) role = s; sib = isRole ? '' : s; if (!isRole) headings.push(s); continue; }
      if (isRole || !s || PHRASE_ONLY.test(s) || !/[a-z]{2}|^[a-z][ -]?\d/i.test(s)) {
        // a bare function word: its bracket holds the real ingredients ("emulsifiers (E471, E322)")
        if (r.kids.length) {
          const kids = build(r.kids, isRole ? s : parent, depth, minor, depth === 0 ? top + out.length : top);
          for (const k of kids) if (isRole && !k.role) k.role = s;
          // "Colors (…)" / "Minerals (…)" with nothing readable inside still says something
          if (kids.length) { out.push(...kids); continue; }
        }
        if (!(isRole && depth === 0 && /colou?r|mineral|vitamin|enzyme|culture|dough conditioner/i.test(s))) continue;
      }
      const pieces = splitJoined(s);
      pieces.forEach((p, i) => {
        p = p.replace(/^(?:an?|the|or|and|of|with)\s+/i, '').replace(/^[-\s.'"]+|[-\s.'"]+$/g, '').trim();
        // "artificial flavors and colors": the colours are artificial too, and worth keeping
        if (i && /^colou?rs?$/i.test(p) && /artificial/i.test(pieces[0]) && !/natural/i.test(pieces[0])) p = `artificial ${p}`;
        if (p.length < 2 || PHRASE_ONLY.test(p) || (ROLE_WHOLE.test(p) && pieces.length > 1 && !/artificial colou?r/i.test(p))) return;
        const last = i === pieces.length - 1;
        const node: LabelNode = { raw: p, name: context(p, sib && !HEADS.some(([h]) => h.test(p)) ? sib : parent), kids: [], top: depth === 0 ? top + out.length : top, depth };
        if (own && last) node.role = own.toLowerCase(); else if (role && i === 0) node.role = role.toLowerCase();
        if (pct != null && pieces.length === 1) node.pct = pct;
        if (minor) node.minor = true;
        count++;
        out.push(node);
        if (last && r.kids.length) {
          node.kids = build(r.kids, p, depth + 1, minor, node.top);
          const only = r.kids.length === 1 ? r.kids[0].text.trim() : '';
          const kp = /^(?:min\.?\s*)?(\d{1,3}(?:[.,]\d+)?)\s?%$/i.exec(only);
          if (kp) node.pct = parseFloat(kp[1].replace(',', '.'));
          else if (!node.role && only && !node.kids.length) node.role = r.kids[0].text.toLowerCase().replace(/^(?:an?|as an?|for|added for)\s+/i, '');
        }
      });
      role = '';
    }
    return out;
  };
  const nodes = build(tokenize(body), '', 0, false, 0);
  nodes.forEach((n, i) => { const set = (x: LabelNode) => { x.top = i; x.kids.forEach(set); }; set(n); });
  const walk = (n: LabelNode) => { flat.push(n); n.kids.forEach(walk); };
  nodes.forEach(walk);

  const lead = nodes.slice(0, 5).filter((n) => !/^(?:water|salt|sea salt|filtered water|purified water|carbonated water)$/i.test(n.raw));
  const org = lead.filter((n) => /\borganic\b|\bbio\b/i.test(fold(n.raw)) || (n.kids.length > 0 && n.kids.every((k) => /\borganic\b/i.test(k.raw)))).length;
  return { nodes, flat, headings, claims, allergens, organic: lead.length > 0 && org / lead.length >= 0.8, body };
}
