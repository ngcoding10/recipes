# The Pantry

Paste a food label, get a score from 1 to 100, and find out what the odd ingredients are.

The site is static (GitHub Pages) and does its work in the visitor's browser: the label text and photos
are never uploaded.

- **Live site:** https://ngcoding10.github.io/recipes/ (a second copy on ASCoding is possible but not set up; see [`docs/ASCODING.md`](docs/ASCODING.md))
- **Built with:** [Astro](https://astro.build) and React islands, no CSS framework. Look and feel: [`DESIGN.md`](DESIGN.md)
- **How it grades:** [`docs/SCORING.md`](docs/SCORING.md), and how that compares to Yuka: [`docs/YUKA.md`](docs/YUKA.md)

## Pages

| Page | What it does |
|---|---|
| **Check a label** (`/`) | Paste, photograph or type a label. Score, what's in it, sugar, calories, fat, salt, and a plain-words card for every risky ingredient. Recognizes cosmetics by itself. |
| **Ingredients** (`/ingredients/`) | Search 52,321 food ingredient names, plus 552 pages with what the FDA, the EU and the WHO say. |
| **Products** (`/products/`) | 416,454 US foods by brand, name or barcode, graded the same way ([where the data comes from](data-pipeline/README.md)). |
| **Guides** (`/guides/`) | Nine short guides to reading labels. List and descriptions: `src/config/guides.ts`; one file each in `src/pages/guides/`. |
| **Aisle by aisle** (`/aisles/`) | Twenty supermarket aisles, ranked and explained. Categories: `src/config/aisles.mjs`; words: `src/data/aisle-text.ts`; figures: `src/data/insights.json`. |
| **How it works** (`/about/`) | The method and its limits, for visitors. |
| **Settings and data** (`/account/`) | Light or dark, and data saved by the old recipe tools. |

The **recipe library** is put away, not deleted: `RECIPES = true` in `site.config.mjs` brings it back
([how](src/archive/recipes/README.md)).

## Change how it grades

1. Every number (weights, points per additive, caps, bands) is in [`src/config/grading.ts`](src/config/grading.ts). Copy a
   profile, change it, and set `DEFAULT_PROFILE`.
2. The rating of a single ingredient is in `src/data/additives.ts` with its score in `scripts/build-scores.py`, plus
   `src/data/yuka-style.ts` and the groups in `src/lib/engine/families.ts`.
3. The plain-words cards are in [`src/data/plain.ts`](src/data/plain.ts), one line each. The tags are in `src/config/hazards.ts`.
4. Rebuild and check:

```bash
npm run build:data
npm run build:db
npm test
npm run build:products
npm run build:insights
```

## Where things are

| Path | What |
|---|---|
| `src/lib/engine/` | The grader: `parse.ts` reads the label, `match.ts` and `families.ts` find each name, `grade.ts` and `nutrition.ts` do the points, `estimate.ts` guesses missing nutrition facts |
| `src/lib/analyzer/`, `src/components/analyzer/` | The label checker's screen: loading, photo reading, result, icons |
| `data/db/` | Inputs of the ingredient database ([README](data/db/README.md)). `unrated.tsv` is the to-do list |
| `public/data/db/` | The built database the site loads (small files, on demand) |
| `public/data/p/`, `n/`, `s/` | Product labels, their nutrition facts and their scores |
| `src/lib/label.ts` | The older scanner. Only the archived recipe tools use it |

## Commands

| Command | What |
|---|---|
| `npm run dev` | Preview at http://localhost:4321/recipes |
| `npm run build` | Production build into `dist/` |
| `npm test` | Grader, old label scanner and search tests |
| `npm run build:db` | Rebuild the ingredient database (about 7 seconds) |
| `npm run build:products` | Grade all products again (about a minute) |
| `npm run build:insights` | Count the figures on the guide, aisle and ingredient pages again (about a minute). Run it after `build:products` |
| `npm run check:pages` | After a build: dead links, titles, descriptions, thin pages and the sitemap |
| `npm run check:sources` | Open every source link and check it still works |

## Publish

Own domain, Google Search Console and Google AdSense: [`GO-LIVE.md`](GO-LIVE.md) (ads are set in `src/config/ads.ts`, off until an ID is there).

Every push rebuilds and deploys through the **Actions** tab; the live site updates
a minute or two after the green ✓.

> The `github-pages` environment is locked to the
> `claude/recipe-library-site-y0b77e` branch, so that is the branch that
> publishes. A push to `main` only runs the tests and the build. To publish from `main` instead: **Settings → Environments →
> github-pages → Deployment branches** → "No restriction", and change the branch name in the `deploy` job of
> `.github/workflows/deploy.yml`.

## Accounts and AI (recipe tools only)

- **Signed out:** your pantry list and saved recipes stay in this browser. The AI features (New
  recipe, the AI label check) ask you to sign in.
- **Signed in with Google:** the pantry and saved recipes sync through Firestore
  (`pantry_users/{uid}`), and AI requests go to the backend's Cloud Functions
  (`pantryGenerateRecipe`, `pantryCheckLabel`), which hold the prompts and the API key and apply
  a per-account and site-wide daily limit. Firestore rules let each account read and write only
  its own data. *Delete my Pantry data* on the Account page removes all of it.
- **While `FIREBASE_CONFIG` is `null`** (the shared project is not created yet) the site is
  local-only and the AI features say that sign-in is not set up yet.
- There is no backend code and no secret in this repo. **Never commit a key here**; it is public.

| File | What |
|---|---|
| `src/config/firebase.ts` | The public Firebase web config and App Check site key (null = off) |
| `src/lib/core.js` | The shared Firebase module, an unchanged copy from the backend repo |
| `src/lib/fuzzy.js`, `search.ts` | Typo-tolerant search for every search box (`fuzzy.js` is an unchanged copy from the backend repo); tests in `scripts/test-search.mjs` |
| `src/lib/firebase.ts`, `store.ts` | Lazy Firebase, sign-in, pantry and saved-recipe storage |
| `src/lib/ai.ts`, `ai-shared.ts` | Calls to the AI Cloud Functions, and the types of what they return |
| `scripts/export-zero-list.mjs` | `npm run export:zero-list`: the score-0 food ingredients, for the backend |
| [`docs/BACKEND.md`](docs/BACKEND.md) | Where the backend lives and how to test against its emulators |

## Credits

USDA FoodData Central (public domain) for labels and nutrition facts; [Open Food Facts](https://world.openfoodfacts.org) and
Open Beauty Facts for ingredient names and translations, under the
[Open Database License](https://opendatacommons.org/licenses/odbl/1-0/); FDA and EU CosIng lists. Not connected to Yuka.
