import type { CollectionEntry } from 'astro:content';
import type { RecipeData } from './types';

/**
 * Map a content-collection entry to the slim shape the React islands use. Every recipe is
 * serialised into the page for the island, so only fields the library, the Cook page and the
 * cards actually read are included (ingredient names only, calories only); the recipe page
 * itself reads the full entry.
 */
export function toRecipeData(entry: CollectionEntry<'recipes'>, base: string): RecipeData {
  const d = entry.data;
  return {
    slug: entry.id,
    id: d.id,
    title: d.title,
    totalTimeMin: d.workingTotalTime ?? d.totalTimeMin,
    totalTimeText: d.totalTimeText,
    cuisine: d.cuisine,
    meal: d.meal,
    mealTags: d.mealTags ?? [],
    protein: d.protein,
    proteinTags: d.proteinTags ?? [],
    difficulty: d.difficulty,
    cost: d.cost,
    dietaryTags: d.dietaryTags ?? [],
    tags: d.tags ?? [],
    equipment: d.equipment,
    cookingMethod: d.cookingMethod,
    flavor: d.flavor,
    verification: d.verification,
    nutrition: (d.workingNutrition?.calories ?? d.nutrition?.calories) ? { calories: d.workingNutrition?.calories ?? d.nutrition?.calories } : undefined,
    keywords: d.keywords ?? [],
    ingredients: (d.ingredients ?? []).map((i) => ({ item: i.item })),
    image: d.image ? `${base}${d.image}` : undefined,
  };
}
