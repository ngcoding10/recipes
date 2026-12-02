/**
 * Build-time only: runs the real label checker on one real ingredient list so the home page
 * shows the actual product, not a mock-up. The text is a store-brand vanilla almond granola
 * label from USDA FoodData Central (brand left out on purpose: it is an example, not a review).
 */
import extended from '../../public/data/ingredients.json';
import synonyms from '../../public/data/synonyms.json';
import { analyzeLabel, buildDataset, type GradedIngredient } from './label';
import { sourcesForAdditive, sourcesForRow, type SourceRef } from './sources';

export const DEMO_LABEL =
  'Whole rolled oats, cane sugar, expeller pressed canola oil, rice flour, cornstarch, almonds, honey, salt, natural flavor, barley malt syrup, spices.';
export const DEMO_PRODUCT = 'Vanilla almond granola';

export interface DemoRow {
  label: string;
  raw: string;
  score: number;
  band: 'low' | 'limited' | 'moderate' | 'higher';
  why: string;
  sources: SourceRef[];
}

const bandOf = (s: number): DemoRow['band'] => (s < 25 ? 'higher' : s < 50 ? 'moderate' : s < 75 ? 'limited' : 'low');

function toRow(g: GradedIngredient): DemoRow | null {
  if (g.score == null) return null;
  const label = g.match?.name ?? g.ds?.name ?? g.raw;
  const why = g.match?.why ?? g.ds?.note ?? '';
  const sources = g.match ? sourcesForAdditive(g.match) : g.ds ? sourcesForRow(g.ds) : [];
  return { label, raw: g.raw, score: g.score, band: bandOf(g.score), why, sources };
}

export function demoAnalysis() {
  const ds = buildDataset(extended, synonyms as any);
  const a = analyzeLabel(DEMO_LABEL, { kind: 'food', dataset: ds });
  const flagged = a.flagged.map(toRow).filter(Boolean) as DemoRow[];
  return {
    product: DEMO_PRODUCT,
    text: DEMO_LABEL,
    score: a.score,
    grade: a.gradeLabel,
    gradeKey: a.grade,
    total: a.ingredients.length,
    flagged,
  };
}
