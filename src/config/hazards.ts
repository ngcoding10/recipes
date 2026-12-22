/**
 * Hazard tags: the short label and the little picture shown on a risky ingredient.
 * `zone` lights up that part of the body figure. Icon drawings are in src/components/analyzer/icons.tsx.
 */
export type Zone = 'head' | 'neck' | 'chest' | 'liver' | 'gut' | 'kidneys' | 'hips' | 'all';
export interface Hazard { label: string; zone?: Zone; kind: 'cancer' | 'body' | 'info' }

export const HAZARDS = {
  known: { label: 'Known carcinogen', zone: 'all', kind: 'cancer' },
  probable: { label: 'Probable carcinogen', zone: 'all', kind: 'cancer' },
  possible: { label: 'Possible carcinogen', zone: 'all', kind: 'cancer' },
  link: { label: 'Possible cancer link', zone: 'all', kind: 'cancer' },
  dna: { label: 'May damage DNA', zone: 'all', kind: 'body' },
  hormone: { label: 'Endocrine disruptor', zone: 'neck', kind: 'body' },
  hormone2: { label: 'Possible endocrine disruptor', zone: 'neck', kind: 'body' },
  heart: { label: 'Hard on the heart', zone: 'chest', kind: 'body' },
  gut: { label: 'Can upset your gut', zone: 'gut', kind: 'body' },
  liver: { label: 'Hard on the liver', zone: 'liver', kind: 'body' },
  kidney: { label: 'Hard on the kidneys', zone: 'kidneys', kind: 'body' },
  brain: { label: 'Affects brain and nerves', zone: 'head', kind: 'body' },
  nerves: { label: 'Tingles or headaches', zone: 'head', kind: 'body' },
  kids: { label: 'Hyperactivity in kids', zone: 'head', kind: 'body' },
  repro: { label: 'Fertility and pregnancy', zone: 'hips', kind: 'body' },
  bones: { label: 'Weaker bones', zone: 'hips', kind: 'body' },
  immune: { label: 'May bother immunity', zone: 'chest', kind: 'body' },
  allergy: { label: 'Allergy trigger', zone: 'chest', kind: 'body' },
  gout: { label: 'Bad for gout', zone: 'kidneys', kind: 'body' },
  build: { label: 'Builds up in the body', zone: 'all', kind: 'body' },
  metals: { label: 'Can carry heavy metals', zone: 'all', kind: 'body' },
  stim: { label: 'Stimulant', zone: 'chest', kind: 'body' },
  choke: { label: 'Choking risk', zone: 'neck', kind: 'body' },
  sugar: { label: 'Spikes blood sugar', kind: 'info' },
  fat: { label: 'High in saturated fat', zone: 'chest', kind: 'info' },
  salt: { label: 'Salty', kind: 'info' },
  refined: { label: 'Heavily refined', kind: 'info' },
  plastic: { label: 'Plastic or silicone', kind: 'info' },
  mystery: { label: 'Not fully disclosed', kind: 'info' },
  untested: { label: 'Not enough testing', kind: 'info' },
  eu: { label: 'Not allowed in EU food', kind: 'info' },
  us: { label: 'Not allowed in US food', kind: 'info' },
  eucos: { label: 'Banned in EU cosmetics', kind: 'info' },
  skin: { label: 'Can irritate skin', kind: 'info' },
  planet: { label: 'Lingers in nature', kind: 'info' },
} satisfies Record<string, Hazard>;
export type HazardId = keyof typeof HAZARDS;
export const CANCER_TAGS: HazardId[] = ['known', 'probable', 'possible', 'link'];

/** How solid the evidence is. Shown as three bars, so a precaution never looks like a proven harm. */
export const SURE = { 1: 'Early signs', 2: 'Some evidence', 3: 'Well established' } as const;
