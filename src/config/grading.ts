/**
 * HOW PRODUCTS ARE GRADED: every number the score uses is in this file.
 *
 * To make your own grading later: copy a profile, change its numbers, give it a new id and set
 * DEFAULT_PROFILE to it. Nothing else has to change; the label checker and Products read from here.
 * (Then run `npm run build:products` so the stored product scores follow.)
 *
 * `norisk` (default): Yuka's 60 / 30 / 10 split, but an additive with any cancer link, even a
 * "possible" one, is high risk, and one high-risk ingredient is enough to make a product Bad.
 * Real food is judged with common sense: see EVERYDAY below.
 *
 * `yuka` follows what Yuka publishes (help.yuka.io, read December 2026; see docs/YUKA.md):
 *   60 points nutrition + 30 points additives + 10 points organic, max 49 with a high-risk additive.
 * Yuka does not publish how many points each additive costs. −30 / −15 for hydrogenated oils and −6
 * for a limited-risk salt additive ARE published, and are used here for red / orange / yellow.
 */
export type ProfileId = 'norisk' | 'yuka';

export interface Profile {
  id: ProfileId;
  label: string;
  blurb: string;
  /** Points out of 100 for each part. */
  weights: { nutrition: number; additives: number; organic: number };
  /** Points an additive takes off, by tier: green, yellow, orange, red. */
  penalty: [number, number, number, number];
  /** Highest possible score when the worst ingredient has this tier. */
  cap: [number, number, number, number];
  /** Each high-risk ingredient after the first lowers the cap by this much. */
  extraRed: number;
}

export const PROFILES: Record<ProfileId, Profile> = {
  norisk: {
    id: 'norisk', label: 'No-risk', blurb: 'Strict on additives, fair to real food',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 74, 24], extraRed: 4,
  },
  yuka: {
    id: 'yuka', label: 'Yuka-style', blurb: 'Closer to how the Yuka app grades',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 100, 49], extraRed: 0,
  },
};
export const DEFAULT_PROFILE: ProfileId = 'norisk';

/**
 * EVERYDAY FOODS: the only exceptions to "any cancer link is high risk". Each has a cancer link on paper, but it
 * depends on eating a lot, on a trace, or on a form that is rarely in food. They keep the tag and the explanation and
 * lose points by their band (50–74: 6 points, 25–49: 15 points and never Excellent) instead of sinking the product.
 * 75 and up means it is not worth a deduction at all. Additives, cured meat and salted fish are left out on purpose.
 * The About page prints this list; an empty label is covered by the line above it. `say` finishes the sentence "Go easy on the …".
 */
export const EVERYDAY: Record<string, { label: string; score: number; say: string; because: string }> = {
  'Red meat': { label: 'Red meat', score: 58, say: 'red meat', because: 'Good protein, iron and B12. High in saturated fat and cholesterol, and the cancer link is about eating a lot.' },
  'Alcohol-based flavour extracts': { label: 'Vanilla and other extracts', score: 80, say: 'extracts', because: 'A teaspoon of vanilla in a whole cake leaves next to no alcohol in a slice. No deduction.' },
  'Alcohol (ethanol)': { label: 'Wine, beer and alcohol in cooking', score: 55, say: 'alcohol', because: 'A splash in a sauce is not a glass of wine. When it is the main ingredient, it is still high risk.' },
  'Wine, beer and spirits in food': { label: '', score: 55, say: 'alcohol', because: 'Same as above.' },
  'Smoked foods': { label: 'Smoked foods', score: 55, say: 'smoked food', because: 'Smoke leaves a little of what cigarette tar has. A pinch of smoked paprika is not much of it.' },
  'Traditional Asian pickled vegetables': { label: 'Kimchi and other Asian pickles', score: 62, say: 'salty pickles', because: 'Good fermented food. The cancer link is from eating a lot of it for years.' },
  'Aloe vera': { label: 'Aloe vera', score: 58, say: 'aloe', because: 'The rat tumors came from whole-leaf extract, not the clear gel most drinks use.' },
  'Essential oils rich in estragole, methyleugenol or safrole': { label: 'Nutmeg, basil and anise oil', score: 55, say: 'strong herb oils', because: 'Used by the drop. A whole bottle would be another story.' },
  'Acetate preservatives': { label: 'Acetic acid and acetates', score: 60, say: 'acetates', because: 'Vinegar in another form, and one shaky study.' },
  'Palm oil': { label: 'Palm oil', score: 35, say: 'palm oil', because: 'Half saturated fat, and refining it creates something your body turns into a probable carcinogen. Costs real points.' },
  'Bleached flour': { label: 'Bleached flour', score: 45, say: 'bleached flour', because: 'White flour treated with chemicals the EU does not allow. Costs real points.' },
};

/** Cosmetics (Yuka's published penalties). Order: serious effect (cancer, hormones), other effect. */
export const COSMETIC = {
  cap: [100, 100, 49, 24] as const,
  mild: { serious: 10, several: 7, one: 2, floor: 50 },
  red: [12, 8] as const, orange: [6, 4] as const, yellow: [3, 2] as const,
};

export const GRADES = [
  { min: 75, id: 'excellent', label: 'Excellent' },
  { min: 50, id: 'good', label: 'Good' },
  { min: 25, id: 'poor', label: 'Poor' },
  { min: 0, id: 'bad', label: 'Bad' },
] as const;
export type GradeId = (typeof GRADES)[number]['id'];
export const gradeOf = (score: number) => GRADES.find((g) => score >= g.min) ?? GRADES[3];
export const TIER_LABEL = ['No known risk', 'Limited risk', 'Moderate risk', 'High risk'] as const;
