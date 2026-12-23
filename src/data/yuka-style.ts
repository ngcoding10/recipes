/**
 * Yuka-style risk tiers for the reviewed entries in additives.ts: the second, softer grading
 * profile. The default (no-risk) profile ignores the overrides below for anything with a cancer
 * link and calls it high risk, except the everyday foods listed in src/config/grading.ts.
 *
 * Tier: 0 green (risk-free) · 1 yellow (limited) · 2 orange (moderate) · 3 red (high risk).
 *
 * Where a tier comes from, in order:
 *   1. `yuka` on the entry: a tier Yuka itself has published (its help centre change log).
 *   2. TIER_OVERRIDE below: our call, with the reason, for entries where the strict "any cancer
 *      link scores 0" rule would give a silly answer at food doses (vanilla extract, smoked paprika).
 *   3. The entry's evidence: classified carcinogen → red, weaker cancer link → orange, otherwise the
 *      band of its 1–100 score. This mirrors Yuka's published test: red needs serious harm AND strong
 *      evidence AND relevant exposure; orange is for when one of the three is missing.
 */
export type Tier = 0 | 1 | 2 | 3;

export const TIER_OVERRIDE: Record<string, { tier: Tier; score: number; why?: string }> = {
  'Alcohol-based flavour extracts': { tier: 0, score: 86, why: 'Flavour extract carried in alcohol. The amount of alcohol left in a serving is negligible.' },
  'Alcohol (ethanol)': { tier: 1, score: 55, why: 'Alcoholic drinks are IARC Group 1. As a carrier for flavours the amount is tiny.' },
  'Smoked foods': { tier: 1, score: 58, why: 'Smoking leaves traces of PAHs. Occasional amounts, like smoked paprika in a seasoning, add little.' },
  'Traditional Asian pickled vegetables': { tier: 1, score: 62, why: 'IARC Group 2B, based on high traditional intakes. High in salt; also a fermented vegetable.' },
  'Red meat': { tier: 1, score: 58, why: 'IARC Group 2A, probably carcinogenic at high intakes. WCRF advises no more than 350–500 g cooked a week.' },
  'Processed meat': { tier: 3, score: 12, why: 'IARC Group 1: eating it regularly raises colorectal cancer risk.' },
  'Palm oil': { tier: 2, score: 38, why: 'About half saturated fat, and refining can form glycidyl esters. Yuka does not penalise it as an additive; it shows up through saturated fat.' },
  'Bleached flour': { tier: 1, score: 54, why: 'Refined flour whitened with benzoyl peroxide or chlorine. Bleaching is not allowed in the EU.' },
  'Aloe vera': { tier: 1, score: 60, why: 'Whole-leaf extract is IARC Group 2B. The purified inner gel used in most drinks is not classified.' },
  'Ginkgo biloba': { tier: 2, score: 35 }, 'Goldenseal': { tier: 2, score: 35 }, 'Kava': { tier: 3, score: 15 },
  'Essential oils rich in estragole, methyleugenol or safrole': { tier: 1, score: 58, why: 'Contain natural compounds that are carcinogenic in animals at high doses; food use is in traces.' },
  'Estragole': { tier: 2, score: 40 }, 'Coumarin': { tier: 2, score: 42 },
  'Celery powder / cultured celery extract': { tier: 2, score: 30, why: 'A natural source of nitrite. In cured meat it does the same chemistry as added nitrite.' },
  'Vegetable carbon': { tier: 1, score: 60 }, 'Fluoride': { tier: 0, score: 80 },
  'Hydrolysed vegetable protein': { tier: 1, score: 56, why: 'Acid hydrolysis can leave 3-MCPD (IARC Group 2B), which regulators limit. Also a source of free glutamate.' },
  'Vitamin A (retinol and retinyl esters)': { tier: 0, score: 90 },
  'Hexane (solvent-extracted oils)': { tier: 2, score: 40 }, 'Carbon black (cosmetic)': { tier: 2, score: 40 }, 'Arbutin': { tier: 2, score: 40 },
  'Acetate preservatives': { tier: 1, score: 60, why: 'Vinegar in another form. One 2026 cohort study linked it to cancer; Germany\'s BfR doubts the study.' },
  'Baking powder': { tier: 1, score: 62 },
};

/** Reviewed categories that are foods, not additives: Yuka judges these through nutrition only. */
export const FOOD_CATEGORIES = new Set(['ingredient', 'product type', 'protein', 'fat', 'added sugar', 'refined grain', 'refined grain (treated)', 'water', 'vegetable', 'fruit', 'fruit (dried)', 'fruit juice', 'whole grain', 'starch', 'legume', 'nuts / seeds', 'egg', 'dairy', 'dairy (fermented)', 'dairy fat', 'plant milk', 'poultry', 'fish / seafood', 'oil / fat', 'oil (omega-3)', 'broth', 'animal fat', 'leavening', 'yeast', 'algae', 'herb / spice', 'spice', 'condiment', 'condiment (fermented)', 'pickled vegetable', 'cocoa', 'chocolate', 'coffee', 'tea', 'flavour extract', 'smoked food', 'preserved fish', 'oil', 'filler', 'vitamin / mineral fortificant', 'amino acid', 'fibre', 'botanical extract', 'enzyme', 'packaging gas', 'solvent / carrier', 'base ingredient', 'contaminant', 'botanical']);
/** Judged through nutrition or not mentioned by Yuka at all, so listed but not counted as an additive. */
export const NOT_COUNTED = new Set(['Natural flavour', 'Yeast extract', 'Gelatin']);
/** Yuka counts these although they are fats (help centre: "Are hydrogenated oils taken into account?"). */
export const COUNTED_FATS = new Set(['Partially hydrogenated oil (trans fat)', 'Fully hydrogenated / interesterified fat']);
