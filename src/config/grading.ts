/**
 * HOW PRODUCTS ARE GRADED: every number the score uses is in this file.
 *
 * To make your own grading later: copy a profile, change its numbers, give it a new id and set
 * DEFAULT_PROFILE to it. Nothing else has to change; the label checker and Products read from here.
 * (Then run `npm run build:products` so the stored product scores follow.)
 *
 * `norisk` (default): Yuka's 60 / 30 / 10 split, but any cancer link, even a "possible" one, is
 * high risk, and one high-risk ingredient is enough to make a product Bad.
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
    id: 'norisk', label: 'No-risk', blurb: 'Even a possible cancer link counts as high risk',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 74, 24], extraRed: 4,
  },
  yuka: {
    id: 'yuka', label: 'Yuka-style', blurb: 'Closer to how the Yuka app grades',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 100, 49], extraRed: 0,
  },
};
export const DEFAULT_PROFILE: ProfileId = 'norisk';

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
