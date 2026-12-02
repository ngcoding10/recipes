/**
 * Build-time access to the scanner's matcher, so recipe pages are checked with
 * exactly the same database as the Scan page. Used at build time only.
 */
import extended from '../../public/data/ingredients.json';
import { buildDataset, lookupDataset, matchIngredient, type Dataset } from './label';

let ds: Dataset | null = null;
function dataset(): Dataset {
  if (!ds) ds = buildDataset(extended);
  return ds;
}

export interface IngredientFlag {
  name: string;
  score: number;
  carc: '' | 'classified' | 'linked';
  why: string;
}

/** Check one recipe ingredient line. Returns null when nothing in the database matches. */
export function checkIngredient(item: string): IngredientFlag | null {
  const m = matchIngredient(item, 'food');
  if (m) return { name: m.name, score: m.score, carc: m.carc?.level ?? '', why: m.carc?.why ?? m.why };
  const r = lookupDataset(item, dataset());
  if (r && r.specific) return { name: r.name, score: r.score, carc: r.carc?.level ?? '', why: r.carc?.why ?? r.note };
  return null;
}

import { INGREDIENTS } from './ingredient-db';
import { matchIngredient as matchCurated } from './label';
import { sourcesForAdditive, sourcesForRow, type SourceRef } from './sources';

export interface IngredientNote {
  name: string;
  why: string;
  band: 'limited' | 'moderate' | 'higher';
  bandLabel: string;
  sources: SourceRef[];
  page?: string;
}

/**
 * Calm, sourced notes for a recipe's ingredients. Only ingredients rated under 50 by the database
 * AND backed by at least one authoritative source are listed; nothing unsourced is shown.
 */
export function recipeIngredientNotes(items: string[]): IngredientNote[] {
  const scannerToPage = new Map<string, string>();
  for (const x of INGREDIENTS) if (x.scanner && !scannerToPage.has(x.scanner.name)) scannerToPage.set(x.scanner.name, x.id);
  const out = new Map<string, IngredientNote>();
  for (const item of items) {
    const m = matchCurated(item, 'food');
    let name: string, score: number, why: string, sources: SourceRef[];
    if (m) { name = m.name; score = m.score; why = m.why; sources = sourcesForAdditive(m); }
    else {
      const r = lookupDataset(item, dataset());
      if (!r || !r.specific) continue;
      name = r.name; score = r.score; why = r.note; sources = sourcesForRow(r);
    }
    if (score >= 50 || !sources.length || out.has(name)) continue;
    const band = score < 25 ? 'higher' : 'moderate';
    out.set(name, { name, why: why ? why[0].toUpperCase() + why.slice(1) : '', band, bandLabel: band === 'higher' ? 'Higher concern' : 'Moderate concern', sources: sources.slice(0, 2), page: scannerToPage.get(name) });
  }
  return [...out.values()];
}
