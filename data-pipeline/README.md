# Product and ingredient database pipeline

Builds the data behind the Products and Ingredients pages. The site does not run these scripts. It only reads their output:

| File | What it is |
|---|---|
| `public/data/brands.json` | brand index: name, key, product count, file, average score |
| `public/data/p/*.json` | 416,454 product labels grouped by brand, loaded one brand at a time |
| `public/data/n/*.json` | nutrition facts per 100 g or ml, same order (394,925 products have them) |
| `public/data/s/*.json` | scores, same order; -1 means the label could not be read |
| `public/data/upc/*.json` | barcode to product file |
| `src/data/ingredient-db.json` | 552 ingredients with regulatory research |
| `src/data/product-stats.json` | counts shown on the pages |

## Grading everything again

`npm run build:products` (`rescore.mjs`, about a minute) grades every stored label with the site's own grader and rewrites
`s/`, `brands.json` and `product-stats.json`. Run it after changing a rating, a rule or `src/config/grading.ts`,
and then `npm run build:insights` so the figures on the guide and aisle pages follow.
`nutrition.py` made `n/` from USDA FoodData Central.

## How the labels were collected (November 2026)

1. `s5_build.py` and `s7_site_export.py` parse USDA FoodData Central branded food labels (newest label per barcode) plus 158 labels checked on brand and retailer pages, and collect the ingredient research (IARC, Prop 65, NTP, FDA, state laws, EU and EFSA).
2. `score_memo.ts` scores every product with **the site's own scanner** (`src/lib/label.ts`, food mode, evidence scoring), so a product's score here matches what the Scan page gives for the same label. It runs on a copy of `label.ts` whose matchers cache their results. The output is identical but runs about 8 times faster.
3. `fix.ts` re-scores labels the scanner could not read because the word "ingredients" appears inside the list. 84 are still unreadable and show as not scored.
4. `post.ts` writes the files above and gives each ingredient its scanner score.

The steps above used the older scanner; its scores are no longer in use, and `flags.json` is a leftover of it. The scripts use
absolute paths from the machine that built them, and need the raw USDA data, which is too large for this repo.
