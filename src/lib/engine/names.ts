/** Words that describe how an ingredient was grown, cut or packed, not what it is. */
const DROP = new Set(('organic certified biodynamic nongmo glutenfree gmo natural naturally all pure purified premium quality select selected choice fancy finest fresh freshly frozen dried dry dehydrated freeze sun air oven vine tree ripened ripe raw cooked precooked pre parboiled blanched steamed boiled '
  + 'roasted toasted fire flame grilled baked fried smoked-free chopped diced sliced minced crushed cut cracked ground milled stoneground stone shredded grated crumbled mashed pureed pressed squeezed expeller cold expelled mechanically physically solvent extracted refined unrefined unbleached undeutched virgin extra filtered unfiltered ultrafiltered '
  + 'pasteurized unpasteurized homogenized ultra uht micron micronized granulated instant instantized agglomerated spray drum kosher halal pareve non peeled unpeeled pitted seeded seedless shelled unshelled hulled dehulled boneless skinless trimmed deveined tailless whole-muscle wild caught farmed farm raised cage free range grass fed hormone antibiotic pastured '
  + 'fair trade rainforest alliance sustainable sustainably sourced local imported domestic american california californian hawaiian italian spanish french mexican indian turkish thai australian canadian washington oregon florida texas brazilian peruvian madagascar tahitian greek-style european english style type grade aaa aa a uncured salted unsalted lightly sweetened unsweetened plain regular standard '
  + 'fine finely coarse coarsely large small medium mini jumbo baby young mature tender crisp crispy crunchy soft hard thick thin long short grain-free rehydrated reconstituted soaked sprouted germinated activated fermented-free pre-cooked quick rolled-free flash infused enriched-free food edible real genuine authentic traditional old fashioned classic original gourmet artisan '
  + 'dark-free piece bit chunk slice strip flake granule crystal cube shred half kernel-free particle chip-free').split(' ').map((w) => w.trim()).filter((w) => w && !w.endsWith('-free')));
/** …except in these phrases, where the word changes what the thing is. */
const KEEP_PHRASE = /\b(?:natural (?:flavor|color|smoke|vitamin|and artificial)|grape ?seed|dry (?:milk|yeast|whey|cream|malt|mustard|roast)|whole (?:wheat|milk|egg|grain|oat)|hard (?:cider|candy)|cut oat|baby (?:corn|back)|soft (?:drink|wheat)|fire ball|food (?:starch|color|glaze|grade)|ground (?:beef|pork|turkey|chicken|nut)|short(?:ening)?bread|sweetened condensed|greek)\b/;

/** The bare ingredient: "organic freeze dried diced strawberries" → "strawberry". */
export function core(k: string): string {
  const keep = KEEP_PHRASE.exec(k)?.[0].split(' ') ?? [];
  const w = k.split(' ').filter((x) => keep.includes(x) || !DROP.has(x.replace(/-/g, '')));
  const out = w.join(' ').replace(/^(?:and|or|of|with|in|from|the|by|for)\s+|\s+(?:and|or|of|with|in|from|the|by|for|added)$/g, '').trim();
  return out.length >= 2 ? out : k;
}

const NOISE = new Set(('red green yellow blue white black brown pink orange golden liquid powder powdered live active diluted dilute puree concentrate concentrated blend mix mixed leaf root stem seed part source ingredient product flavored colored alkalized processed treated alkali enriched bleached distilled fortified standardized reduced cultured cured hot cold mild sharp sweet sour bitter light lite low high free sodium-free '
  + 'to for of in on by at as from the a an and or if used with per each may contain contained containing made min minimum max maximum percent less than more least one two three i ii iii iv v vi x xx quot span class allergen com www org net http https sector smile slat varying variable proportion proportions trace amount find out ra see farming agriculture origin make flowing retard spoilage provide tartness added nutrient specie variety stabilized').split(' '));
/** True when a segment holds no substance at all ("processed with alkali", "red", "to retard spoilage"). */
export function isNoise(k: string): boolean {
  if (/\bbitter orange\b|\bgreen s\b/.test(k)) return false; // colour and taste words, but a real thing together
  return k.split(' ').every((w) => NOISE.has(w) || DROP.has(w.replace(/-/g, '')) || /^[\d.,%/-]+$/.test(w) || w.length < 2);
}
