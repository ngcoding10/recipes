# Ingredient database: inputs

`npm run build:db` turns these into `public/data/db/` (what the site loads). It takes about 7 seconds.

| File | What | Source and licence |
|---|---|---|
| `names.tsv` | Every ingredient name counted on 1,171,475 real labels: seen on 2+ US labels, any Whole Foods label, or 3+ labels elsewhere using known words | USDA FoodData Central, October 2026 (public domain); Open Food Facts (ODbL) |
| `taxonomy.json` | Ingredient families and additive numbers | Open Food Facts taxonomy (ODbL) |
| `translations.json` | 45,000 ingredient words in 17 languages | Open Food Facts taxonomy (ODbL); `scripts/db/synonyms.mjs` |
| `fda.json` | 3,970 Substances Added to Food | US FDA (public domain) |
| `inci.json` | 22,286 cosmetic ingredient names | Open Beauty Facts / EU CosIng (ODbL) |
| `annex.json` | Banned, restricted and approved cosmetic substances | EU CosIng annexes II–VI |
| `nutrition-model.json` | Nutrition estimator | `scripts/db/features.mjs`, then `train-nutrition.py`, on USDA labels |
| `extra-names.tsv` | Names read and rated by hand, one line per rating, for spellings no other list knows | Written by hand from `unrated.tsv` |
| `iarc.tsv` | Every substance the WHO's cancer agency puts in group 1, 2A or 2B (jobs, infections, fuels and dusts left out). Comes right after the hand-reviewed entries, so no rule can file one of these under something harmless | [IARC list of classifications](https://monographs.iarc.who.int/list-of-classifications), 2019 PDF, plus volumes 128 and 134 |
| `unrated.tsv` | Output: names nothing could rate, most common first. The to-do list. | |

**Whole Foods.** 7,294 labels from Whole Foods and its 365 brand are in here, taken from the two open
datasets. wholefoodsmarket.com itself was not crawled: its terms point to Amazon's Conditions of Use, which
exclude robots and collecting product listings.

**What "rated" means.** 343 food ratings are reviewed one by one with sources. Most names are rated as
part of a group ("organic diced carrots" as Vegetables), and the site says so. In a hand check of 250
random names, 10 (4%) had landed in the wrong colour; those were fixed, so expect similar mistakes among rare
names. Weighted by how often names appear on labels it was about 1 in 230.
