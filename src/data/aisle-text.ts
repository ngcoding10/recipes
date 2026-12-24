/**
 * The words on the aisle pages. Every figure comes from src/data/insights.json through `s`, so the text stays right when
 * the labels are graded again. `lede` is also the page's description in search results: keep it under 155 characters.
 * Facts that are not from our labels (FDA definitions, daily values) are the ones listed on the guide pages with their sources.
 */
import type { AisleStats } from '../lib/insights';

export interface AisleText { lede: string; about: (s: AisleStats) => string[]; pick: (s: AisleStats) => string[] }
const share = (s: AisleStats, name: string) => Math.round(s.additives.find((a) => a.name.toLowerCase().includes(name.toLowerCase()))?.share ?? 0);
const r = Math.round;

export const AISLE_TEXT: Record<string, AisleText> = {
  cereal: {
    lede: 'Shredded wheat with one ingredient sits next to cereal that is a third sugar. What the labels of 9,000 cereals say, and how to pick one.',
    about: (s) => [
      `Few aisles are this wide. One cereal in ten has ${s.sugarRange[0]} g of sugar or less in 100 g, and one in ten has ${s.sugarRange[1]} g or more. The front of the box won't tell you which one you're holding. The sugar line will.`,
      `The most common additive with a high-risk rating here is BHT, on ${share(s, 'BHT')}% of labels. It keeps the oils in the grain from going stale. Some brands put it in the bag instead of the food, and then the label says "BHT added to packaging".`,
      `The long names at the end, like pyridoxine hydrochloride or cyanocobalamin, are usually vitamins sprayed on after baking. They look worse than they are.`,
    ],
    pick: (s) => [
      `Compare sugar per 100 g, not per serving. One box calls 30 g a serving and the next one 60 g.`,
      `Look for a whole grain first: whole wheat, oats, or whole grain corn. "Wheat flour" on its own is white flour.`,
      `Count the sugars. ${r(s.sugars3)}% of cereals list three or more kinds, and each one sits lower in the list than a single sugar would.`,
      `Half a bowl of plain cereal and half a bowl of the sweet one is a fair deal.`,
    ],
  },
  bread: {
    lede: 'Bread needs flour, water, yeast and salt. The middle loaf in the store has 24 ingredients. What the other 20 do, from 10,000 labels.',
    about: (s) => [
      `Half of all breads have ${s.ingredients} ingredients or more. Most of the extras keep a loaf soft and stop mold, because it has to survive a truck, a shelf and a week in your kitchen.`,
      `Propionates, the mold stoppers, are on ${share(s, 'Propionates')}% of labels. Mono- and diglycerides, which keep the crumb soft, are on ${share(s, 'Mono- and diglycerides')}%. We rate the second one high risk because of a large French study that linked it to cancer. That's a link and not proof, but one is enough to pull a loaf down to Bad here.`,
      `Salt is the quiet one. The middle loaf has ${s.per100.sodium} mg of sodium in 100 g, about what you get in three slices. Nobody thinks of bread as salty, and people eat it every day.`,
    ],
    pick: () => [
      `"Whole wheat flour" should be first. "Enriched wheat flour" is white flour with some vitamins put back.`,
      `A short list usually means a fresher loaf. It also goes moldy sooner, so slice it and freeze half.`,
      `Avoid potassium bromate and azodicarbonamide. Few breads still use them, and neither is allowed in food in the EU.`,
      `Brown isn't a clue. Molasses or caramel color can make white bread look whole grain.`,
    ],
  },
  yogurt: {
    lede: 'Plain yogurt is milk and cultures. Flavored yogurt can be a dessert. What 6,000 yogurt labels say about sugar, sweeteners and thickeners.',
    about: (s) => [
      `Yogurt does well here: ${r(s.grades[0])}% of labels come out Excellent. Plain ones are close to perfect. The trouble starts with flavor.`,
      `Milk has its own sugar, about 4 or 5 g in 100 g of plain yogurt, so the total never reaches zero. The middle yogurt has ${s.per100.sugar} g, which means about half of it was added.`,
      `Pectin is the most common additive, on ${share(s, 'Pectin')}% of labels. It's a fiber from fruit that thickens the fruit layer, and it barely costs anything. "Light" yogurts are different. They often swap sugar for sucralose or acesulfame K, and we rate both high risk.`,
    ],
    pick: () => [
      `Read the "Includes … g Added Sugars" line. It leaves out the milk's own sugar.`,
      `Buy plain and add fruit or a spoon of jam yourself. You will almost always use less than the factory does.`,
      `"Live and active cultures" means the bacteria were alive when it was packed.`,
      `Greek and skyr are strained, so they have more protein and usually need no thickener at all.`,
    ],
  },
  'plant-milk': {
    lede: 'Oat, almond, soy and coconut milk, by the label: how much is water, what the phosphates are for, and which one has real protein.',
    about: (s) => [
      `Plant milk is mostly water. That isn't a trick, since cow's milk is too. The difference is protein: the middle carton has ${s.per100.protein} g in 100 ml, and cow's milk has a little over 3 g. Soy is the one that comes close.`,
      `Phosphates are on ${share(s, 'Phosphate additives')}% of labels. Some keep the drink from splitting in hot coffee. Some are calcium phosphate, added so the carton has as much calcium as milk. Gums keep it from settling into layers.`,
      `The sugar line is worth a look. An unsweetened carton has close to none, and a sweetened or barista one can have ${s.sugarRange[1]} g in 100 ml. Oat milk has some even when nothing was added, because the oats' starch breaks down into sugar while it's made.`,
    ],
    pick: () => [
      `The word to look for is "unsweetened". "Original" usually means sweetened.`,
      `If it replaces milk for a child, ask a pediatrician first and check protein, calcium and vitamin D. Most nut milks have very little protein.`,
      `Shake the carton. Added calcium sinks to the bottom.`,
      `Plenty of brands leave out carrageenan now, so it's easy to avoid if you want to.`,
    ],
  },
  cheese: {
    lede: 'Cheese is short on additives and long on salt. Why most cheese scores Poor here, and how to spot the real thing on the label.',
    about: (s) => [
      `Most cheese has a short, honest list: milk, cultures, salt, enzymes. It still scores low, because the points are for nutrition and cheese is dense. The middle one has ${s.per100.satFat} g of saturated fat and ${s.per100.sodium} mg of sodium in 100 g.`,
      `Our formula doesn't count calcium, which is cheese's best argument. So read a Poor here as "a little goes a long way", not as "bad food".`,
      `Shredded cheese has cellulose or starch to keep it from clumping. Orange cheese gets its color from annatto, a seed. Slices sold as "pasteurized process cheese food" are cheese melted with emulsifying salts, and those are often phosphates.`,
    ],
    pick: (s) => [
      `Buy a block and grate it. You skip the anti-clumping powder, and it melts better.`,
      `Check the word after "cheese". "Cheese product" and "cheese food" have less cheese in them.`,
      `Salt varies a lot, from about ${s.sodiumRange[0]} mg to ${s.sodiumRange[1]} mg in 100 g. Swiss is usually low. Feta, halloumi and processed slices are high.`,
      `Strong cheese goes further. Two spoons of parmesan do what a handful of mild cheddar does.`,
    ],
  },
  'deli-meat': {
    lede: 'Ham, salami, bacon and hot dogs: what nitrite does, why "uncured" can still mean cured, and what the WHO really said about it.',
    about: (s) => [
      `Deli meat scores low here, and that's on purpose. The WHO's cancer agency lists processed meat as a known cause of bowel cancer. That list is about how sure the evidence is, not how big the risk is: eating 50 g every day was linked to about 18% more bowel cancer. An occasional sandwich is not the same thing.`,
      `Sodium nitrite is on ${share(s, 'Sodium nitrite')}% of labels. It keeps the meat pink and stops dangerous bacteria, which is a real job. It can also turn into nitrosamines, and those cause cancer.`,
      `"Uncured" and "no nitrites added" usually mean celery powder, on ${share(s, 'Celery powder')}% of labels. Celery is full of natural nitrate, so the result is much the same. The small print has to say so: "except those naturally occurring in celery powder".`,
    ],
    pick: (s) => [
      `Roast a chicken or some beef on Sunday and slice it for sandwiches. It isn't cured, and it's cheaper.`,
      `Compare salt. One label in ten is above ${s.sodiumRange[1]} mg of sodium in 100 g.`,
      `Use it for flavor, like a little bacon in beans, not as the main thing on the plate.`,
      `Canned tuna, eggs, hummus and leftovers all go in a lunch box too.`,
    ],
  },
  'nut-butter': {
    lede: 'Good peanut butter has one or two ingredients. What the others are for, and why a chocolate spread is closer to frosting.',
    about: (s) => [
      `This aisle has some of the shortest lists in the store. The middle jar has ${s.ingredients} ingredients, and the best ones have one: peanuts.`,
      `What gets added is sugar, salt and a hardened oil. Fully hydrogenated oil is on ${share(s, 'Fully hydrogenated')}% of labels. It stops the oil from rising to the top, so you never have to stir. It isn't trans fat, but it's nearly all saturated.`,
      `By US rules a jar can only be called peanut butter if it's at least 90% peanuts. A "spread" can have less. Chocolate hazelnut spread usually starts its list with sugar, and one jar in ten here has more than ${s.sugarRange[1]} g of sugar in 100 g.`,
    ],
    pick: () => [
      `Turn the jar around. "Peanuts, salt" is all you need.`,
      `If there's oil on top, that's a good sign. Stir it once, then keep the jar in the fridge.`,
      `Skip "reduced fat". The fat is usually replaced with sugar and starch, and the calories hardly change.`,
      `Two tablespoons is a serving. It's less than it sounds, and it's about 190 calories.`,
    ],
  },
  'snack-bars': {
    lede: 'Granola bar, protein bar or candy bar? The label can tell you in five seconds. What 7,500 bar labels have in common.',
    about: (s) => [
      `The wrapper says oats and nuts. The list often says syrup. ${r(s.sugars3)}% of bars have three or more kinds of sugar, because syrup is the glue that holds a bar together.`,
      `The middle bar has ${s.per100.sugar} g of sugar in 100 g. That's about ${r(s.per100.sugar * 0.4)} g in a 40 g bar.`,
      `Protein bars have less sugar and more chemistry. They lean on sweeteners like sucralose, sugar alcohols like maltitol and erythritol, and added fibers like chicory root. Fiber and sugar alcohols can give you gas or worse if you eat a lot of them, which is why two protein bars in a row feel like a mistake.`,
    ],
    pick: () => [
      `Read the first three ingredients. Nuts, oats or dates is a good start. Two syrups in the first three is candy.`,
      `Compare sugar with protein. If there's far more sugar, it's a treat, and that's fine as long as you know.`,
      `Look at the size. Some bars weigh 20 g and some 80 g, so the numbers per bar can't be compared directly.`,
      `A handful of nuts and a piece of fruit does the same job for less money.`,
    ],
  },
  chips: {
    lede: 'Plain chips have three ingredients. The nacho ones can have thirty. What 10,000 bags have in them, and where the salt and dyes are.',
    about: (s) => [
      `More than half of this aisle has no additive worth flagging. Potatoes, oil and salt is a complete recipe, and so is corn, oil and salt.`,
      `Flavor changes that. Cheese, barbecue and hot varieties bring MSG (${share(s, 'Monosodium glutamate')}% of labels), artificial flavor and dyes. A synthetic dye is on ${r(s.dyes)}% of labels here.`,
      `One thing is never on the label. Frying or baking potatoes at high heat makes acrylamide, which the WHO's cancer agency lists as a probable carcinogen. Every potato chip has some, and darker ones have more. We can't score what isn't printed, so remember it for all of them.`,
    ],
    pick: (s) => [
      `Go for plain salted. If you want flavor, put your own dip next to it.`,
      `Salt runs from ${s.sodiumRange[0]} mg to ${s.sodiumRange[1]} mg of sodium in 100 g. Pretzels are often saltier than chips.`,
      `"Baked" means less fat, not fewer ingredients. Many baked chips are made from potato flakes, starch and sugar.`,
      `Pour some in a bowl. A serving is 28 g, about 15 chips, and nobody has ever stopped at 15 from the bag.`,
    ],
  },
  crackers: {
    lede: 'Crackers look plain, but half of them score Bad. What the labels of 3,900 crackers show about salt, white flour and preservatives.',
    about: (s) => [
      `A cracker is flour, oil and salt, baked dry. Because there's hardly any water left, everything in it is concentrated: the middle box has ${s.per100.sodium} mg of sodium in 100 g.`,
      `Baking soda is the most common additive, on ${share(s, 'Sodium bicarbonate')}% of labels, and it's harmless. TBHQ, on ${share(s, 'TBHQ')}%, is the one to notice. It's a preservative that keeps the oil from going stale. Sulfites, on ${share(s, 'Sulfites')}%, relax the dough, and they can set off asthma in people who are sensitive to them.`,
      `Fiber tells the good ones from the rest. White-flour crackers have almost none, and the best whole grain ones have ${s.fiberRange[1]} g in 100 g.`,
    ],
    pick: () => [
      `A whole grain should come first, such as whole wheat or whole rye. "Made with whole grain" can mean a spoonful.`,
      `Rye crispbreads are usually the simplest box on the shelf: rye flour, water, salt.`,
      `Look for "TBHQ for freshness" at the end of the list. Many brands do without it.`,
      `If you're putting cheese on top, buy the lower-salt version. You won't notice.`,
    ],
  },
  cookies: {
    lede: 'Cookies are a treat and the scores say so. What separates a simple cookie from a chemistry set, from 14,000 labels.',
    about: (s) => [
      `Nearly every cookie scores Bad here, and that's no surprise. The middle one is ${r(s.per100.sugar)}% sugar. A cookie doesn't need to be health food. The useful question is what you're getting besides the butter and sugar.`,
      `Often it's a lot: half of these labels have ${s.ingredients} ingredients or more. Artificial flavor is on ${share(s, 'Artificial flavor')}%, a hardened oil on ${share(s, 'Fully hydrogenated')}%, and a synthetic dye on ${r(s.dyes)}%. The dyes are mostly in sprinkles and frosting.`,
      `Hardened oil is what makes a cookie last for months at room temperature. Butter costs more and goes stale faster, so butter on the label tells you something about the rest.`,
    ],
    pick: () => [
      `Shortbread is a good test. It should be flour, butter, sugar and salt.`,
      `Skip the frosted and sprinkled ones if you want to avoid dyes. The plain version of the same brand often has none.`,
      `Freeze a roll of homemade dough and bake two at a time.`,
      `Buy the ones you love, not the ones that were on sale. You'll eat fewer.`,
    ],
  },
  candy: {
    lede: 'Two out of three candy labels list a synthetic dye. Which dyes are in there, what is changing in 2027, and what to buy instead.',
    about: (s) => [
      `Candy is sugar, so the score is no shock. The middle bag is ${r(s.per100.sugar)}% sugar, and sugar is the first ingredient on ${r(s.sugarFirst)}% of labels. What makes this aisle different is color.`,
      `A synthetic dye is on ${r(s.dyes)}% of labels, more than in any other aisle here. Red 40 leads with ${share(s, 'Red 40')}%, then Blue 1 and Yellow 5. None of them do anything for the taste. Titanium dioxide, a white pigment that Europe took out of food in 2022, is on ${share(s, 'Titanium dioxide')}%.`,
      `Red 3 is on its way out. The FDA took back its permission in January 2025, and food companies have until January 2027 to stop using it. It was on ${share(s, 'Red 3')}% of these labels, so older bags may still have it.`,
    ],
    pick: () => [
      `Look for color from fruit and vegetable juice, turmeric, beet or spirulina. More brands are switching every year.`,
      `Chocolate usually has no dye at all, unless it has a colored shell.`,
      `The same candy can have a different recipe in another country, so read the one in your hand.`,
      `Small packs help more than willpower does.`,
    ],
  },
  'ice-cream': {
    lede: 'Ice cream needs milk, cream, sugar and maybe eggs. The middle tub has 23 ingredients. What the gums do and how to find a simple one.',
    about: (s) => [
      `Ice cream uses more gums than any other aisle here. Guar gum is on ${share(s, 'Guar gum')}% of labels and carrageenan on ${share(s, 'Carrageenan')}%. They hold the water in place so it doesn't freeze into crystals when the tub half melts on the way home.`,
      `The other half of the trick is air. By US rules real ice cream has at least 10% milk fat. A tub that says "frozen dairy dessert" doesn't meet the rule, and it's usually lighter and cheaper to make.`,
      `Sugar is about the same everywhere: ${s.per100.sugar} g in 100 g for the middle tub, and rarely under ${s.sugarRange[0]} g. So choose by ingredients and by how much you like it.`,
    ],
    pick: () => [
      `Look for a list you could cook from: cream, milk, sugar, egg yolks, vanilla. A few brands sell exactly that.`,
      `Compare the weight of a serving. If one brand's two-thirds of a cup weighs 90 g and another's 130 g, the first one is selling you air.`,
      `Bright colors mean dyes. Vanilla, coffee and chocolate rarely need any.`,
      `Sorbet has no milk and often fewer additives, but just as much sugar.`,
    ],
  },
  soda: {
    lede: 'Sugar, caramel color, caffeine and preservatives: what 6,900 soda labels have in them, and what changes when you go diet.',
    about: (s) => [
      `The middle soda has ${s.per100.sugar} g of sugar in 100 ml. A 12-ounce can is 355 ml, so that's about ${r(s.per100.sugar * 3.55)} g, or ${r((s.per100.sugar * 3.55) / 4)} teaspoons. The daily value for added sugar on US labels is 50 g.`,
      `Caramel color is on ${share(s, 'Caramel color')}% of labels. It isn't cooked sugar like at home. Two of the four kinds are made with ammonia, and that leaves a little 4-MEI, a possible carcinogen. Sodium benzoate, on ${share(s, 'Sodium benzoate')}%, is a preservative that can form traces of benzene when there's vitamin C in the same drink.`,
      `Diet soda removes the sugar and brings in aspartame, acesulfame K or sucralose. In our system that means Bad again, for a different reason. Weigh it yourself: the evidence against a can of sugar a day is stronger than the evidence against the sweeteners.`,
      `Brominated vegetable oil was in some citrus sodas for decades. The FDA banned it in 2024. Our labels go back to 2017, so you'll still see it on a few.`,
    ],
    pick: () => [
      `Try sparkling water with a splash of juice. You get the bubbles and about a tenth of the sugar.`,
      `If you want the real thing, buy the small 7.5-ounce cans.`,
      `Caffeine is in more than cola. Some orange sodas and root beers have it, so check the list if it's for a child.`,
      `"Made with cane sugar" is still sugar. Your body can't tell much difference between that and corn syrup.`,
    ],
  },
  juice: {
    lede: '100% juice, nectar, cocktail or drink? The names mean different things. What 8,400 juice labels say about sugar and real fruit.',
    about: (s) => [
      `Here's the awkward part: the middle juice has ${s.per100.sugar} g of sugar in 100 ml, about the same as soda. In 100% juice it all comes from the fruit, along with some vitamins. But the fiber is gone, and a glass takes three or four oranges you'd never eat in one go.`,
      `The name tells you what you're buying. "Juice" on its own is 100% juice. "Drink", "cocktail", "punch" and "nectar" are water and sweetener with some juice in it. US labels have to print the percentage, usually just above the nutrition facts.`,
      `Additives are rare here: ${r(s.noAdditives)}% of labels have none worth flagging. When there is something, it's often sucralose, used to cut the sugar in fruit drinks.`,
    ],
    pick: () => [
      `Find the "contains …% juice" line first. Anything under 100% has something else making it sweet.`,
      `"From concentrate" is fine. Water was taken out for shipping and put back.`,
      `Grape and white grape juice are the sweetest. Juice blends use them to sweeten without the word sugar.`,
      `Half a glass of juice, topped up with water, is still a nice drink. Whole fruit is better still.`,
    ],
  },
  'energy-drinks': {
    lede: 'Energy drinks, protein shakes and recovery powders: what the labels tell you, and the one number they often leave out.',
    about: (s) => [
      `This aisle mixes two things. Energy drinks are flavored water with caffeine. Protein drinks are closer to thin milkshakes. Both lean on sweeteners: sucralose is on ${share(s, 'Sucralose')}% of labels and acesulfame K on ${share(s, 'Acesulfame K')}%.`,
      `Caffeine has to be on the ingredient list when it's added. The amount doesn't, though many brands print it anyway. The FDA says up to 400 mg a day is fine for most healthy adults, and one big can may have half of that or more. Guarana and yerba mate are caffeine too, so they add to the total.`,
      `Protein shakes need help to stay smooth. That's what the carrageenan (${share(s, 'Carrageenan')}%), cellulose gum and phosphates are for.`,
    ],
    pick: () => [
      `Look for the caffeine in mg on the can. If it isn't there, treat it as strong.`,
      `Pediatricians say energy drinks aren't for children or teenagers. Neither is a good idea with alcohol, during pregnancy, or if you have a heart condition.`,
      `For protein, milk is hard to beat: about 8 g in a cup, and one ingredient.`,
      `If it's a powder, the scores are for the dry powder, so they look harsher than the glass you drink.`,
    ],
  },
  'pasta-sauce': {
    lede: 'One of the best aisles in the store: most pasta sauce scores Good or better. How to find the jar that is just tomatoes and herbs.',
    about: (s) => [
      `Good news for once. ${r(s.grades[0] + s.grades[1])}% of pasta sauces score Good or Excellent, and ${r(s.noAdditives)}% have no additive worth flagging. Tomatoes are acidic and jars are heated, so they keep without much help.`,
      `The things to compare are salt and sugar. Sodium runs from ${s.sodiumRange[0]} mg to ${s.sodiumRange[1]} mg in 100 g, and half a cup is about 125 g. Tomatoes have some sugar of their own, so look at the added sugars line instead of the total.`,
      `Cream and cheese sauces are a different food. They have the saturated fat you'd expect, plus gums and phosphates to keep them smooth.`,
    ],
    pick: () => [
      `Tomatoes should be first. "Tomato puree (water, tomato paste)" is fine too, just thinner.`,
      `Olive oil costs more than soybean or canola oil, so brands that use it say so on the front. Check that it isn't third in a blend.`,
      `A can of crushed tomatoes, garlic, olive oil and 20 minutes makes a better sauce for less.`,
      `Too salty? Add a can of plain tomatoes and you've got two dinners.`,
    ],
  },
  'salad-dressing': {
    lede: 'The salad is healthy. The dressing is mostly oil, salt and preservatives. What 5,600 labels show, and a two-minute alternative.',
    about: (s) => [
      `Two thirds of dressings and mayos score Bad. Oil is a lot of calories in a small space, and the middle bottle has ${s.per100.sodium} mg of sodium in 100 g.`,
      `Oil and vinegar want to separate, so ${share(s, 'Xanthan gum')}% of labels have xanthan gum to hold them together. Calcium disodium EDTA, on ${share(s, 'EDTA')}%, stops the oil from turning. Potassium sorbate (${share(s, 'Potassium sorbate')}%) and sodium benzoate (${share(s, 'Sodium benzoate')}%) keep mold away once the bottle is open.`,
      `Watch the "fat free" ones. Without oil, something else has to make it thick and tasty, and that's usually sugar, starch and more salt.`,
    ],
    pick: () => [
      `Make your own: three spoons of olive oil, one of vinegar or lemon, a little mustard, salt. Shake it in a jar.`,
      `Refrigerated dressings often skip the preservatives, because the fridge does that job.`,
      `"Made with olive oil" can mean a splash. See which oil comes first.`,
      `A serving is two tablespoons. Dip the fork in the dressing instead of pouring it.`,
    ],
  },
  soup: {
    lede: 'Soup can be the best or the worst thing in the cupboard, and salt decides. What 6,800 soup labels say, and how to compare them.',
    about: (s) => [
      `Soup splits down the middle: ${r(s.grades[0] + s.grades[1])}% of labels score Good or better and ${r(s.grades[3])}% score Bad. Salt and flavor boosters make most of the difference.`,
      `MSG is on ${share(s, 'Monosodium glutamate')}% of labels, and hydrolyzed vegetable protein, which does a similar job, on ${share(s, 'Hydrolyzed vegetable protein')}%. We're relaxed about the first and strict about the second, because making it can leave traces of substances linked to cancer.`,
      `Be careful with the numbers for dry and condensed soup. They're for what's in the packet, before you add water, so instant noodles and bouillon look saltier than the bowl you eat. A whole bowl of instant noodles is still often more than half a day's salt.`,
    ],
    pick: () => [
      `"Low sodium" means 140 mg or less per serving. "Reduced sodium" only means 25% less than the usual version, which can still be a lot.`,
      `Check how many servings are in the can. It's often two, and most people eat both.`,
      `Bean and lentil soups bring fiber and protein, so they fill you up.`,
      `Use half the seasoning packet. You can always add more.`,
    ],
  },
  'frozen-meals': {
    lede: 'The middle frozen dinner has 45 ingredients. That sounds bad, but a fifth of them score Excellent. How to find those.',
    about: (s) => [
      `Long lists are normal here, because a frozen dinner is several recipes in one box: the sauce, the pasta and the chicken each have their own. So the count matters less than what's in it. ${r(s.grades[0])}% of these labels are Excellent and ${r(s.grades[3])}% are Bad.`,
      `Salt adds up quietly. The middle meal has ${s.per100.sodium} mg of sodium in 100 g, so a 300 g tray is about ${r(s.per100.sodium * 3 / 10) * 10} mg. The limit for a whole day is 2,300 mg.`,
      `Freezing is a preservative by itself, which is why the additives here are mostly for texture. Phosphates (${share(s, 'Phosphate additives')}%) keep the meat juicy, and gums and starches keep the sauce from splitting when you reheat it.`,
    ],
    pick: () => [
      `Aim for less than 600 mg of sodium and at least 15 g of protein in the tray.`,
      `Bowls with beans, grains and vegetables do best. Breaded and creamy ones do worst.`,
      `Add a handful of frozen vegetables. They have one ingredient, and they stretch the salt over more food.`,
      `Cook double when you do cook, and freeze it. That's a frozen meal with your own label.`,
    ],
  },
};
