/**
 * schema.org/Recipe structured data (JSON-LD) for a recipe page, built only from fields the
 * recipe actually has. https://developers.google.com/search/docs/appearance/structured-data/recipe
 */
import type { CollectionEntry } from 'astro:content';

type Ingredient = { amount?: number; unit?: string; us?: string; item: string; note?: string };

/** Minutes as an ISO 8601 duration, e.g. 75 → "PT1H15M". */
function duration(min?: number): string | undefined {
  if (min == null || !Number.isFinite(min) || min <= 0) return undefined;
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}`;
}

/** The first number in a free-text value such as "~600" or "42 g". */
function num(s?: string): string | undefined {
  const m = s?.match(/\d+(?:\.\d+)?/);
  return m ? m[0] : undefined;
}

function ingredientLine(i: Ingredient): string {
  const qty = i.amount != null ? [i.amount, i.unit].filter((x) => x != null && x !== '').join(' ') : i.us ?? '';
  return [qty, i.item].filter(Boolean).join(' ') + (i.note ? `, ${i.note}` : '');
}

/**
 * @param aboutUrl The site's About page: the recipe write-ups are The Pantry's own (each one credits the
 *                 creator's original video in `isBasedOn`), so The Pantry is the author.
 */
export function recipeJsonLd(entry: CollectionEntry<'recipes'>, pageUrl: string, imageUrl?: string, aboutUrl?: string): string {
  const d = entry.data;
  const ingredients: Ingredient[] = d.ingredients ?? [];
  const steps = (d.workingInstructions?.length ? d.workingInstructions : d.sourceInstructions) ?? [];
  const yieldCount = d.workingYield ?? d.servings;
  // Google reads the number of servings as a plain number, and the nutrition below is per serving. A recipe
  // that makes countable things ("Makes 8 bites", nutrition per bite) adds that wording as a second yield.
  const itemUnit = d.yieldUnit && d.yieldUnit !== 'servings' ? d.yieldUnit : undefined;
  const recipeYield = yieldCount ? (itemUnit ? [String(yieldCount), `${yieldCount} ${itemUnit}`] : String(yieldCount)) : undefined;
  const nut = d.workingNutrition ?? d.nutrition;
  const calories = num(d.workingNutrition?.calories ?? d.nutrition?.calories);
  const grams = (s?: string) => (num(s) ? `${num(s)} g` : undefined);

  const nutrition = calories || nut?.protein || nut?.carbs || nut?.fat
    ? {
        '@type': 'NutritionInformation',
        calories: calories ? `${calories} calories` : undefined,
        proteinContent: grams(nut?.protein),
        carbohydrateContent: grams(nut?.carbs),
        fatContent: grams(nut?.fat),
      }
    : undefined;

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: d.title,
    description: d.description,
    image: imageUrl ? [imageUrl] : undefined,
    author: { '@type': 'Organization', name: 'The Pantry', url: aboutUrl },
    url: pageUrl,
    recipeCategory: d.mealTags?.length ? d.mealTags.join(', ') : d.meal,
    recipeCuisine: d.cuisine,
    keywords: d.keywords?.length ? d.keywords.join(', ') : undefined,
    prepTime: duration(d.workingPrepTime),
    cookTime: duration(d.workingCookTime),
    totalTime: duration(d.workingTotalTime ?? d.totalTimeMin),
    recipeYield,
    recipeIngredient: ingredients.length ? ingredients.map(ingredientLine) : undefined,
    recipeInstructions: steps.length ? steps.map((text) => ({ '@type': 'HowToStep', text })) : undefined,
    nutrition,
    isBasedOn: d.source,
  };
  // Drop empty fields; escape "<" so the JSON can never close its <script> tag.
  return JSON.stringify(data, (_k, v) => (v === undefined || v === '' ? undefined : v)).replace(/</g, '\\u003c');
}
