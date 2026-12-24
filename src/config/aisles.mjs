// The aisles with a page of their own: /aisles/<id>/. `categories` are the USDA FoodData Central food categories in it.
// After changing the categories run `npm run build:insights`. The words for each page are in src/data/aisle-text.ts.
export const AISLES = [
  { id: 'cereal', name: 'Breakfast cereal', categories: ['Cereal', 'Processed Cereal Products'] },
  { id: 'bread', name: 'Bread', categories: ['Breads & Buns'] },
  { id: 'yogurt', name: 'Yogurt', categories: ['Yogurt'] },
  { id: 'plant-milk', name: 'Plant milk', categories: ['Plant Based Milk'] },
  { id: 'cheese', name: 'Cheese', categories: ['Cheese'] },
  { id: 'deli-meat', name: 'Deli meat and sausages', categories: ['Pepperoni, Salami & Cold Cuts', 'Sausages, Hotdogs & Brats', 'Bacon, Sausages & Ribs'] },
  { id: 'nut-butter', name: 'Nut butter', categories: ['Nut & Seed Butters'] },
  { id: 'snack-bars', name: 'Snack and protein bars', categories: ['Snack, Energy & Granola Bars'] },
  { id: 'chips', name: 'Chips and pretzels', categories: ['Chips, Pretzels & Snacks'] },
  { id: 'crackers', name: 'Crackers', categories: ['Crackers & Biscotti'] },
  { id: 'cookies', name: 'Cookies', categories: ['Cookies & Biscuits', 'Biscuits/Cookies'] },
  { id: 'candy', name: 'Candy', categories: ['Candy', 'Confectionery Products'] },
  { id: 'ice-cream', name: 'Ice cream', categories: ['Ice Cream & Frozen Yogurt'] },
  { id: 'soda', name: 'Soda', categories: ['Soda'] },
  { id: 'juice', name: 'Juice and fruit drinks', categories: ['Fruit & Vegetable Juice, Nectars & Fruit Drinks'] },
  { id: 'energy-drinks', name: 'Energy and protein drinks', categories: ['Energy, Protein & Muscle Recovery Drinks'] },
  { id: 'pasta-sauce', name: 'Pasta sauce', categories: ['Prepared Pasta & Pizza Sauces'] },
  { id: 'salad-dressing', name: 'Salad dressing and mayo', categories: ['Salad Dressing & Mayonnaise'] },
  { id: 'soup', name: 'Soup', categories: ['Canned Soup', 'Other Soups', 'Canned Condensed Soup', 'Prepared Soups'] },
  { id: 'frozen-meals', name: 'Frozen meals', categories: ['Frozen Dinners & Entrees'] },
];
