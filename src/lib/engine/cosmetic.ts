/**
 * Groups and name rules for cosmetics. Reviewed entries (additives.ts) come first, then the EU
 * CosIng annexes, then these. "Not restricted" means only that: no EU limit was found, and
 * nobody here has reviewed the ingredient on its own.
 */
import type { Family } from './families';

export const COSMETIC_GROUPS: Record<string, Family> = {
  'c:banned': { label: 'Banned in EU cosmetics', cat: 'prohibited', score: 6, why: 'On Annex II of the EU Cosmetics Regulation: not allowed in cosmetics sold in the EU.', additive: true },
  'c:restricted': { label: 'Restricted in EU cosmetics', cat: 'restricted', score: 62, why: 'On Annex III of the EU Cosmetics Regulation: allowed only within limits or with a warning.', additive: true },
  'c:hairdye': { label: 'Restricted hair dye', cat: 'hair dye', score: 40, why: 'Oxidative and direct hair dyes are EU-restricted, and many are strong skin sensitisers.', additive: true },
  'c:preservative': { label: 'EU-approved preservative', cat: 'preservative', score: 60, why: 'On Annex V: allowed as a cosmetic preservative within limits. Preservatives are a common cause of contact allergy.', additive: true },
  'c:uv': { label: 'EU-approved UV filter', cat: 'UV filter', score: 62, why: 'On Annex VI: allowed as a sunscreen filter within limits.', additive: true },
  'c:colorant': { label: 'EU-approved colorant', cat: 'colorant', score: 76, why: 'On Annex IV: allowed as a cosmetic colour.', additive: true },
  'c:fragrance': { label: 'Fragrance ingredient', cat: 'fragrance', score: 66, why: 'Used for scent. Fragrance ingredients are a common cause of contact allergy.', additive: true },
  'c:surfactant': { label: 'Cleansing agent', cat: 'surfactant', score: 76, why: 'Surfactant with no EU restriction listed. Strong cleansers can dry or irritate skin.', additive: true },
  'c:plant': { label: 'Plant extract or oil', cat: 'botanical', score: 80, why: 'Plant-derived ingredient with no EU restriction listed. Any plant extract can cause a reaction in sensitive skin.', additive: true },
  'c:other': { label: 'Cosmetic ingredient, no EU restriction', cat: 'cosmetic ingredient', score: 78, why: 'On the EU inventory (CosIng) with no ban or limit found. It has not been reviewed individually here.', additive: true },
};

export const COSMETIC_RULES: Array<[RegExp, string]> = ([
  ['\\bnano\\b', '=Nanomaterials (labelled [nano])'],
  ['^(?:parfum|fragrance|perfume|aroma|flavor)\\b|\\bfragrance$', '=Parfum / fragrance (undisclosed)'],
  ['fluoro|\\bptfe\\b|perfluor', '=PFAS / fluorinated ingredients'],
  ['(?:propyl|butyl|isobutyl|isopropyl|pentyl|benzyl|phenyl)paraben', '=Parabens (long-chain)'], ['(?:methyl|ethyl)paraben', '=Parabens (short-chain)'],
  ['isothiazolinone', '=Methylisothiazolinone / methylchloroisothiazolinone'], ['dmdm|hydantoin|quaternium-15|imidazolidinyl|bronopol|formaldehyde', '=Formaldehyde-releasing preservatives'],
  ['cyclopentasiloxane|cyclomethicone|cyclohexasiloxane', '=Cyclopentasiloxane (D5) / cyclomethicone'], ['cyclotetrasiloxane', '=Cyclotetrasiloxane (D4)'],
  ['(?:methicone|siloxane|silsesquioxane|dimethiconol|trimethylsiloxysilicate|silicone)', '=Dimethicone and non-volatile silicones'],
  ['\\bpeg\\b|\\bppg\\b|(?:laure|cetea?re|oleth|steare|cete|isoce|trideceth|myre|pare|c\\d+-\\d+ pare)(?:th)?-\\d+|eth-\\d+\\b|laureth|\\bsodium (?:myreth|trideceth|pareth)', '=Ethoxylated surfactants (SLES, laureth, ceteareth, PEGs)'],
  ['polysorbate|\\bsorbitan .*peg', '=Ethoxylated surfactants (SLES, laureth, ceteareth, PEGs)'],
  ['(?:cop|p)olymer\\b|acrylates|\\bnylon|polyethylene$|polyurethane|carbomer|polyquaternium|styrene/', '=Microplastics / synthetic polymers'],
  ['petrolatum|paraffin|mineral oil|microcristallina|microcrystalline wax|ozokerite|ceresin', '=Mineral oil hydrocarbons (paraffin, petrolatum)'],
  ['isododecane|isohexadecane|isoparaffin|hydrogenated poly', '=Synthetic isoparaffins'],
  ['(?:trimonium|dimonium|alkonium|pyridinium) (?:chloride|methosulfate|bromide)', '=Quaternary ammonium disinfectants and conditioners'],
  ['\\b(?:cocamide|lauramide|oleamide) (?:dea|diethanolamine)', '=Cocamide DEA'], ['^aluminum (?:chlor|sesqui|zirc)|aluminum zirconium', '=Aluminium salts (antiperspirant)'],
  ['^(?:red|yellow|blue|green|orange|violet) \\d|\\bd&c|\\blake$', '=Coal-tar / D&C dyes'],
  ['betaine$|glucoside$|sarcosinate|taurate|isethionate|glutamate$|sulfosuccinate|amphoacetate', '=Mild surfactants'],
  ['(?:lavandula|citrus|mentha|eucalyptus|melaleuca|cananga|pelargonium|cymbopogon|rosmarinus|syzygium|cinnamomum).*oil', '=Essential oils (allergen-rich)'],
  ['\\b(?:seed|kernel|nut|fruit|germ) (?:oil|butter)\\b|\\bbutter$', '=Nut and seed oils (cosmetic)'],
  ['\\b(?:extract|leaf|root|flower|bark|fruit|seed|juice|powder|ferment|filtrate|water|wax|oil|starch|protein|callus|callu)\\b', 'c:plant'],
  ['sulfate$|sulfonate$', 'c:surfactant'],
] as Array<[string, string]>).map(([r, t]) => [new RegExp(r), t]);
