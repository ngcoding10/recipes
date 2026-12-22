/**
 * HOW PRODUCTS ARE GRADED: every number the score uses is in this file.
 *
 * To make your own grading later: copy a profile, change its numbers, give it a new id and set
 * DEFAULT_PROFILE to it. Nothing else has to change; Scan and Products both read from here.
 * (Then run `npm run build:products` so the stored product scores follow.)
 *
 * The `yuka` profile follows what Yuka publishes (help.yuka.io, read December 2026; see docs/YUKA.md):
 *   60 points nutrition + 30 points additives + 10 points organic, max 49 with a high-risk additive.
 * Yuka does not publish how many points each additive costs. −30 / −15 for hydrogenated oils and −6
 * for a limited-risk salt additive ARE published, and are used here for red / orange / yellow.
 */
export type ProfileId = 'yuka' | 'strict';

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
  /** 'tier' uses the Yuka-style tiers; 'strict' treats any cancer link as red. */
  rule: 'tier' | 'strict';
}

export const PROFILES: Record<ProfileId, Profile> = {
  yuka: {
    id: 'yuka', label: 'Yuka-style', blurb: 'Nutrition 60, additives 30, organic 10',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 100, 49], rule: 'tier',
  },
  strict: {
    id: 'strict', label: 'Strict', blurb: 'Any cancer link counts as high risk',
    weights: { nutrition: 60, additives: 30, organic: 10 }, penalty: [0, 6, 15, 30], cap: [100, 100, 72, 25], rule: 'strict',
  },
};
export const DEFAULT_PROFILE: ProfileId = 'yuka';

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
