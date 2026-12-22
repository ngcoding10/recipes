/** Which little picture stands for an ingredient, from its category. Drawings: components/analyzer/icons.tsx. */
export type IconId = 'dye' | 'sweetener' | 'sugar' | 'preservative' | 'emulsifier' | 'thickener' | 'flavour' | 'antioxidant' | 'acid' | 'oil' | 'meat' | 'fish' | 'smoke' | 'alcohol' | 'vitamin' | 'protein' | 'stimulant' | 'grain' | 'salt' | 'fibre' | 'gas' | 'plant' | 'fruit' | 'dairy' | 'egg' | 'nuts' | 'wax' | 'powder' | 'water' | 'chocolate' | 'prepared' | 'flask';

const MAP: Array<[RegExp, IconId]> = [
  [/^smoked|smoke/, 'smoke'], [/curing/, 'preservative'], [/anti-?oxidant|sequestrant|chelator/, 'antioxidant'], [/colou?r|bleach/, 'dye'], [/sweetener|sugar alcohol|bulking/, 'sweetener'], [/added sugar|^filler/, 'sugar'], [/preservative|antibiotic/, 'preservative'],
  [/emulsif|foaming|surfactant/, 'emulsifier'], [/thicken|gelling|stabili[sz]|starch/, 'thickener'], [/flavou?r|fragrance|essential oil|cooling/, 'flavour'], [/acid|condiment/, 'acid'], [/^alcohol|solvent/, 'alcohol'],
  [/dairy|plant milk/, 'dairy'], [/^egg/, 'egg'], [/oil|fat/, 'oil'], [/product type|poultry|^meat|broth/, 'meat'], [/fish/, 'fish'], [/vitamin|fortificant|mineral|culture|enzyme/, 'vitamin'], [/protein|amino/, 'protein'], [/stimulant|coffee|tea|supplement|botanical/, 'stimulant'],
  [/grain|flour|yeast|leavening/, 'grain'], [/fib(?:re|er)/, 'fibre'], [/gas|propellant|raising/, 'gas'], [/^ingredient|salt/, 'salt'], [/cocoa|chocolate/, 'chocolate'], [/fruit/, 'fruit'], [/nuts/, 'nuts'], [/vegetable|legume|herb|spice|algae|extract/, 'plant'], [/glazing|wax|coating|gum base/, 'wax'], [/water/, 'water'], [/prepared/, 'prepared'], [/caking|humectant|firming|carrier|aid/, 'powder'],
];
export function iconFor(cat: string, name = ''): IconId {
  if (/processed meat|red meat|poultry/i.test(name)) return 'meat';
  if (/caffeine|taurine|carnitine|yohimbe|synephrine/i.test(name)) return 'stimulant';
  const c = cat.toLowerCase(); return MAP.find(([re]) => re.test(c))?.[1] ?? 'flask';
}
