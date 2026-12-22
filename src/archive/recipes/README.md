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

## Add a new recipe

1. Create `recipes/r0123-short-name.md` (lowercase, dashes).
2. Paste the template below and fill it in. Only `id`, `title` and the
   ingredient `item` fields are required; delete any line you don't need.
3. Push. The build validates every file and stops with the exact field to fix if
   something is wrong.

```markdown
---
id: "R0123"
title: "Lemon Garlic Chicken Thighs"
description: "One-pan, 30 minutes, very garlicky."
servings: 4
totalTimeMin: 30
cuisine: "Mediterranean"
meal: "Dinner"
mealTags: ["dinner", "lunch"]          # breakfast | brunch | lunch | dinner | snack | dessert | side | appetizer | drink
protein: "Chicken"
proteinTags: ["chicken"]
difficulty: "Easy"                     # Easy | Medium | Hard
cost: "$$"                             # $ | $$ | $$$
tags: ["quick", "one-pan", "high-protein", "hot"]   # anything; low-calorie, cold, hot, meal-prep, air-fryer…
keywords: ["lemon", "garlic", "sheet pan"]
source: "https://www.instagram.com/reel/…/"
provenance: "Creator-stated"           # Creator-stated | Editorially completed | Culinary reconstruction
ingredients:
  - { amount: 800, unit: "g", us: "1 3/4 lb", item: "bone-in chicken thighs" }
  - { amount: 4, unit: "clove", item: "garlic, minced" }
  - { amount: 1, item: "lemon, juiced", note: "plus zest" }
  - { item: "salt and pepper", note: "to taste" }
workingInstructions:
  - "Heat the oven to 425°F (220°C)."
  - "Toss everything together on a sheet pan and roast 25–30 minutes until the thighs reach 165°F (74°C)."
storage: { fridge: "3 days", freezer: "2 months", reheat: "Oven 350°F until hot" }
workingNutrition: { calories: "~420", protein: "38 g", carbs: "4 g", fat: "28 g", basis: "per serving" }
---
```

**Pictures.** Every recipe has a 960×600 card image in `public/images/<slug>.jpg`
(`image: "/images/<slug>.jpg"` in the frontmatter). They are AI-generated from
the title and description with Pollinations' Flux model. To make one for a new
recipe, run `POLLINATIONS_TOKEN=<key> node scripts/gen-images.mjs` with a free
key from enter.pollinations.ai (only recipes without an image are generated;
`--force` redoes them all, `--only=slug1,slug2` picks specific ones). Without a
key it falls back to the weaker anonymous model. Drop in your own photo under
the same name any time to replace one.

The full schema (every optional field, including the two-layer
`sourceIngredients` / `workingIngredients` model) is in
[`src/content.config.ts`](../../content.config.ts). Unknown fields are ignored, so
declare new ones there first.

---

## Import recipes from Instagram

1. Collect the links. Fastest for a big backlog: Instagram → Settings →
   Accounts Center → Your information and permissions → Download your
   information → choose **Saved** → JSON. The export contains
   `saved_posts.json` with every saved post's URL. For a handful, Share →
   Copy link on each reel works too.
2. Put the URLs one per line in a text file and run
   `python3 scripts/ig-extract.py links.txt --out /somewhere/packets`
   (needs `pip install yt-dlp faster-whisper` and ffmpeg). For each link it
   saves the caption, a speech-to-text transcript of the audio, and a few
   video frames for on-screen text, as one JSON packet.
3. Those packets are what the recipe files get written from: caption first
   (creator-stated), transcript second, frames when the recipe is only shown
   on screen. Anything still missing is estimated and labelled as such.
