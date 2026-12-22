# Recipes, put away

The recipe library, the recipe pages, "cook from my pantry" and the new-recipe tool are not part of the
site at the moment. Nothing was deleted: the 88 recipes are still in `/recipes`, their pictures in
`public/images`, their components in `src/components`, and accounts and saved recipes in the backend.

To bring them back, set `RECIPES = true` in `/site.config.mjs` and rebuild. That adds these pages again,
at their old addresses, plus the library at `/cook/`:

| File | Address |
|---|---|
| `library.astro` | `/cook/` (it used to be the home page) |
| `recipe.astro` | `/<recipe>/` |
| `pantry.astro` | `/pantry/` |
| `new.astro` | `/new/` |

The recipe tools still use the older ingredient scanner (`src/lib/label.ts`), not the current grader.
