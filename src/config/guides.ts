/**
 * The guides, in the order the hub lists them. Each one is a page in src/pages/guides/<slug>.astro.
 * `desc` is used in search results and on the hub: 70 to 155 characters.
 */
export interface GuideInfo { slug: string; title: string; desc: string; date: string }
export const GUIDES: GuideInfo[] = [
  { slug: 'how-to-read-an-ingredient-list', title: 'How to read an ingredient list', desc: 'The order, the brackets, the 2% line and the allergens: the few rules that turn a long ingredient list into something you can read in ten seconds.', date: '2026-12-24' },
  { slug: 'nutrition-facts-in-two-minutes', title: 'Nutrition facts in two minutes', desc: 'Four numbers to check, the 5 and 20 rule, and the serving size trick. How to read the nutrition panel on a US label without a calculator.', date: '2026-12-24' },
  { slug: 'what-416000-labels-say', title: 'What 416,000 food labels say', desc: 'We graded every US label we could get. Which aisles score best, which additives turn up most, and how much difference organic makes.', date: '2026-12-24' },
  { slug: 'names-for-sugar', title: 'The many names for sugar', desc: 'Dextrose, cane juice, rice syrup: the names sugar goes by on US labels, counted, and why some foods list three or four of them at once.', date: '2026-12-24' },
  { slug: 'what-possible-carcinogen-means', title: 'What “possible carcinogen” really means', desc: 'Group 1, 2A, 2B: what the WHO’s cancer list measures, what it does not, and why this site marks even the “possible” ones red.', date: '2026-12-24' },
  { slug: 'food-dyes-on-labels', title: 'Food dyes: where they are and what they are called', desc: 'The synthetic dyes on US labels, their other names, the aisles that use them most, and the deadline for Red 3 in January 2027.', date: '2026-12-24' },
  { slug: 'e-numbers-and-us-names', title: 'E-numbers and their US names', desc: 'E129 is Red 40 and E415 is xanthan gum. A table of the additive numbers you will meet most, with the American names and our rating for each.', date: '2026-12-24' },
  { slug: 'front-of-pack-words', title: 'Words on the front of the pack', desc: 'Natural, organic, light, no sugar added, uncured: which words on a food package have a legal meaning in the US and which are decoration.', date: '2026-12-24' },
  { slug: 'my-food-scored-bad', title: 'My favorite food scored Bad. Now what?', desc: 'A low score is not a diagnosis. How to find out what caused it, when it matters, and how to swap one thing without giving up the food.', date: '2026-12-24' },
];
export const guide = (slug: string): GuideInfo => { const g = GUIDES.find((x) => x.slug === slug); if (!g) throw new Error(`No guide called ${slug} in src/config/guides.ts`); return g; };
