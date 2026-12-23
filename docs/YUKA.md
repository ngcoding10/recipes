# How Yuka grades, and how this site follows it

Read from Yuka's own help centre in December 2026. **Published** means Yuka says it. **Inferred**
means Yuka does not say it and we had to choose. Yuka's terms forbid automated collection of its
data, so its ingredient ratings were not copied in bulk: only tiers it announced in its change log are used.
This site is not affiliated with Yuka.

## Food

| Part | Share | How | Status |
|---|---|---|---|
| Nutrition | 60 | Nutri-Score points turned into 0–100 with a published table | Published |
| Additives | 30 | Each additive has a tier: risk-free, limited, moderate, high risk | Published |
| Organic | 10 | Official organic label | Published |

- One **high-risk additive caps the product at 49** (published). A Nutri-Score of D or E also keeps it under 50.
- Bands: 75–100 excellent, 50–74 good, 25–49 poor, 0–24 bad. A non-organic food can reach 90 at most.
- High risk needs all three: a serious effect, strong evidence, and people exceeding safe intake. Moderate means
  one is missing. Limited means a milder effect or thin evidence (published).
- **Points per additive are not published.** We use −30 high, −15 moderate, −6 limited. The −30 and −15 are
  Yuka's published costs for partly and fully hydrogenated oil; −6 is its published cost for a limited-risk
  additive in salt. Using them for every additive is inferred.
- The published table and gauges match the original 2017 Nutri-Score, not the 2023 update. Inferred.
- Yuka ignores the amount of an additive, and does not penalise palm oil by itself: it shows up as saturated fat.
- Not rated by Yuka: alcohol, plain sugar, infant formula, supplements, pet food, anything without nutrition facts.

### Tier changes Yuka has announced

| Date | Change |
|---|---|
| 2023-03 | sucralose high; cyclamates moderate; erythritol, thaumatin, neohesperidine DC limited |
| 2024-03 | E471, E407, E407a high; E460 moderate; guar, xanthan, locust bean, acacia, pectin, beeswax, sodium carbonates limited |
| 2024-08 to 10 | sorbitan esters moderate; octyl and dodecyl gallate high |
| 2025-01 to 05 | ethoxyquin, calcium sorbate, smoke flavouring, E466, E468, E469, E488 high; erythritol, E242 moderate |
| 2025-06 to 08 | E461–E465 and baking powder limited; ammonium phosphatides, Blue 2, Green 3 high |
| 2026-03 to 08 | sulphites, sorbic acid, potassium sorbate high; erythorbates limited |

## Cosmetics (all published)

The worst ingredient sets the range: a high-risk one means 0–24, a moderate one 0–49, otherwise 50 or more.
The others then take points off: 2 to 12 each, more when the concern is cancer or hormones.

## What Yuka shows after a scan, and what we show

Yuka: product name, a colored dot with the score and one word, then **Negatives** and **Positives**. Each row has an icon, a name,
a short verdict ("Too sugary"), the amount and a colored dot. Tapping an additive tells you its job, why it is a concern, and sources.

This site keeps that idea in its own words and design: the score, the label with every ingredient colored, "Watch out for",
"Not a big deal" and "The good stuff", and for each risky ingredient a card with a tag such as "Endocrine disruptor", a body
figure showing where it acts, two or three plain sentences, how sure the science is, and the sources one tap away.

## What this site does differently

- **Its default is stricter.** An additive with any cancer link, even a possible one, is high risk and caps the product at 24. A short list of everyday foods loses a few points instead. Yuka-style is one tap away.

- **It works without nutrition facts.** Yuka refuses to score a product without them. Here nutrition is
  *estimated* from the ingredient list and labelled as an estimate. On brands the model had never seen it is
  off by 12.5 points out of 100 on average (about 7 points of the final score), and that nutrition score lands on the right side of
  50 for 88 of 100 products. Enter the facts from the packet and the real Nutri-Score is used.
- Where Yuka has not announced a tier, ours comes from IARC, EFSA, FDA and EU listings. It can differ from Yuka's.
- `src/config/grading.ts` holds every number of both profiles.

## Making your own grading

Copy a profile in `src/config/grading.ts`, change the weights, penalties and caps, and set `DEFAULT_PROFILE`.
Tiers for single ingredients are in `src/data/yuka-style.ts`. Then run `npm run build:db` and `npm test`.

## Sources

[Food scoring](https://help.yuka.io/l/en/article/ijzgfvi1jq) ·
[Nutri-Score table](https://help.yuka.io/l/en/article/owuc9rbhqs) ·
[Additive tiers](https://help.yuka.io/l/en/article/uell2r13f8) ·
[Tier changes](https://help.yuka.io/l/en/article/emapfusi0n) ·
[Hydrogenated oils](https://help.yuka.io/l/en/article/zng6f5sv6y) ·
[Salt](https://help.yuka.io/l/en/article/0ugjxul5pe) ·
[Drinks](https://help.yuka.io/l/en/article/3sow5h4wxs) ·
[Limits](https://help.yuka.io/l/en/article/wz3cbbztf3) ·
[Not rated](https://help.yuka.io/l/en/article/erodqtx4nx) ·
Cosmetics [1](https://help.yuka.io/l/en/article/ih5pet4ffc) [2](https://help.yuka.io/l/en/article/2t20ixn5y5) [3](https://help.yuka.io/l/en/article/vt1zfwxjxb) ·
[Terms](https://help.yuka.io/l/en/article/c1zr4m81g1)
