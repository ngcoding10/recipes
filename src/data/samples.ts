/** Example labels for the home page. Real US labels (USDA FoodData Central, 2022–2023), shown without the brand. */
import type { FoodType, NutritionRow } from '../lib/engine/nutrition';
export interface Sample { id: string; name: string; text: string; row: NutritionRow; type: FoodType }
export const SAMPLES: Sample[] = [
  { id: 'bar', name: 'Protein bar', type: 'solid', row: [382, 6.4, 1.8, 91, 5.5, 36.4, 55, 0, 16.4], text: 'Milk protein blend (calcium caseinate, whey protein concentrate, whey protein isolate), glycerin, bovine collagen hydrolysate, maltitol, polydextrose, water, cocoa butter, roasted hazelnut pieces, dry whole milk, sunflower oil, unsweetened chocolate, cocoa processed with alkali, natural and artificial flavors, sunflower lecithin, sucralose.' },
  { id: 'cola', name: 'Diet cola', type: 'drink', row: [0, 0, 0, 10, 0, 0, 355, 1, 0], text: 'Carbonated water, caramel color, phosphoric acid, potassium benzoate (preserves freshness), sucralose, acesulfame potassium, natural flavor, citric acid.' },
  { id: 'yogurt', name: 'Vanilla yogurt', type: 'solid', row: [93, 0.4, 15, 48, 0, 2.6, 227, 0, 0.9], text: 'Cultured pasteurized grade A low fat milk, sugar, water, modified food starch, calcium phosphate, natural flavor, pectin, carrageenan, citric acid, potassium sorbate (to maintain freshness), turmeric and annatto extract (color), vitamin A palmitate, vitamin D3.' },
  { id: 'oats', name: 'Oats with fruit', type: 'solid', row: [419, 1.6, 14.5, 137, 9.7, 19.4, 62, 0, 12.9], text: 'Oats, almonds, dates, egg whites, apples, natural flavors, cinnamon.' },
];
