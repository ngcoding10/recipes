# How a product is graded

Numbers live in [`src/config/grading.ts`](../src/config/grading.ts). This page explains them.

## A product: 1 to 100

| Part | Points | How |
|---|---|---|
| Nutrition | 60 | Nutri-Score points from calories, sugar, saturated fat and salt against fiber, protein, fruit and veg |
| Additives | 30 | Minus 6, 15 or 30 for each limited, moderate or high-risk additive |
| Organic | 10 | Only when the label says so |

75+ is Excellent, 50+ Good, 25+ Poor, below that Bad.

There are two ways to grade, and people can switch on the result:

| | No-risk (default) | Yuka-style |
|---|---|---|
| An additive with a cancer link of any strength | High risk | Follows Yuka's published tiers |
| Highest score with one high-risk ingredient | 24, and 4 less for each extra one | 49 |
| Highest score with a moderate-risk ingredient | 74 | No limit |

Without nutrition facts, the nutrition part is guessed from the ingredient list and marked as a guess.
On brands the model had never seen it was off by 12.6 points out of 100 on average, and on the right side of 50 for 88%.

## An ingredient: 1 to 100

| Score | Tier | Meaning |
|---|---|---|
| 1–24 | High risk | An additive with any cancer link, or strong evidence of another harm |
| 25–49 | Moderate | Real evidence of a problem, short of the above |
| 50–74 | Limited | Minor, or only for some people |
| 75–100 | No known risk | Nothing found worth flagging |

**The cancer rule.** An additive is high risk when IARC, the US NTP or the EU lists it as a known, probable or
possible carcinogen, when a study of the ingredient itself links it to cancer, or when making it can leave a
cancer-causing substance behind. The site owner chose this on purpose. What counts and what doesn't is spelled out in
[section 1 of the older rulebook](SCORING-ARCHIVED-SCANNER.md#1-the-zero-rule).

**Everyday foods.** Real food is judged with common sense (the owner's call, December 2026). The short list in `EVERYDAY`,
`src/config/grading.ts`, loses points by its band instead of capping the product: 6 points for red meat, cooking alcohol,
smoked foods, kimchi, aloe, acetates and strong herb oils; 15 points for palm oil and bleached flour, which also can't be
Excellent; nothing for vanilla and other extracts. The About page prints the same list. Cured meat, salted fish and
every other additive stay high risk. Alcohol as the main ingredient is still high risk, and celery powder counts as a
cure only when there is meat on the label. Red meat or poultry with 1,000 mg of sodium or more per 100 g on its nutrition
facts is rated as cured meat, which catches prosciutto labelled just "pork, sea salt".

**How sure.** Every card shows one to three bars: early signs, some evidence, well established. A red rating with one bar
is a precaution, and the card says so.

## Finding the ingredient

1. Exact name, in 17 languages, or an additive number.
2. Close misspellings.
3. A rule or the last word: "organic diced carrots" is rated as Vegetables.
4. A risky additive named inside a longer phrase wins: "soybean oil with TBHQ" shows both.
5. An additive with a word never seen on a real label stays unrated. It is listed as unknown, never shown as safe.

## Known limits

- Amounts are not on a label, so a trace and a spoonful get the same rating.
- Most names are rated through their group. In a hand check of 250 random names, 10 were in the wrong color. Those are fixed, but expect a similar rate among rare names.
- Cosmetics are graded the way Yuka publishes: the worst ingredient sets the range, the others take points off.
