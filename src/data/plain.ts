/**
 * Plain-words explanations: what a risky ingredient is, why it is flagged, and which hazard tags it
 * gets. This is what people read first; the formal evidence and sources stay one tap away.
 *
 * One line per rating:  name | tags | how sure | what it is | the deal
 *   tags      ids from src/config/hazards.ts, most important first
 *   how sure  1 early signs (lab, animals, or one study) · 2 some human evidence or an active
 *             official question · 3 well established or officially classified
 *
 * House style: talk like a friend who read the study. Short sentences, no jargon, no scare words
 * the evidence does not back. If something is only flagged because of the no-risk rule, say so.
 * scripts/test-engine.mjs checks that every risky food rating has a line, that every cancer link has
 * a cancer tag, and that nothing else does.
 */
import type { HazardId } from '../config/hazards';
export interface Plain { tags: HazardId[]; sure: 1 | 2 | 3; is: string; deal: string }

const LINES = `
Potassium bromate|possible,kidney,eu|3|A dough booster that makes bread rise higher.|It gave lab animals tumours and can stay behind in the finished bread. The EU, UK, Canada and China all said no.
Titanium dioxide (in food)|possible,dna,eu|2|White paint pigment, used to make candy and frosting brighter.|It's only there for looks. Europe pulled it from food in 2022 because nobody could show it doesn't damage DNA.
Erythrosine (Red 3)|possible,hormone2|2|The bright cherry-red dye made from petroleum.|It caused thyroid tumours in rats. The US finally ordered it out of food, and companies have until January 2027.
Citrus Red 2|possible,eu|3|A dye sprayed on orange peels so they look riper.|It's a possible carcinogen that exists purely to make an orange look more orange. Wash the peel, and don't zest it.
Sodium nitrite|probable|3|The salt that keeps bacon and deli meat pink.|In your stomach and in a hot pan it can turn into nitrosamines, which cause cancer. It's a big reason processed meat is on the known-carcinogen list.
Potassium nitrite|probable|3|A curing salt for meat, like sodium nitrite.|Same story as sodium nitrite: it can turn into cancer-causing nitrosamines.
Sodium nitrate|probable|3|A slow-acting curing salt for meat.|Your body turns some of it into nitrite, and nitrite can turn into cancer-causing nitrosamines.
Potassium nitrate|probable|3|Saltpetre, the old-school curing salt.|Your body turns some of it into nitrite, and nitrite can turn into cancer-causing nitrosamines.
Celery powder / cultured celery extract|link|2|Nitrite wearing a vegetable costume.|This is how "uncured" bacon gets cured. Celery is loaded with natural nitrate, so the chemistry ends up the same as the regular stuff.
Partially hydrogenated oil (trans fat)|heart,us|3|Oil that's been hardened in a factory. This is trans fat.|One of the clearest bad guys in food. It pushes up bad cholesterol, lowers the good kind and clogs arteries.
Brominated vegetable oil|hormone2,build,us,eu|2|Oil with bromine added, used to keep citrus soda cloudy.|Bromine builds up in your body fat and messed with the thyroid in animal tests. The US banned it in 2024.
BHA (butylated hydroxyanisole)|possible,hormone|2|A lab-made preservative that stops fats going stale.|US health officials say it's reasonably expected to cause cancer in people. It also acts on hormones in lab tests.
Azodicarbonamide|link,eu|2|The "yoga mat chemical" that makes bread fluffy.|Baking breaks it down into urethane, a probable carcinogen. Europe and Australia don't allow it in food.
Smoke flavouring|link,dna|2|Smoke, caught in liquid and bottled.|Europe's food safety agency checked eight of these and couldn't rule out DNA damage from any. They're being phased out there.
Biphenyl / o-phenylphenol / thiabendazole (citrus wax preservatives)|link|2|Mould killers in the wax on citrus peel.|One of them caused bladder tumours in rats. Peel the fruit and you skip most of it.
Hexamethylenetetramine|link|2|A preservative that works by releasing formaldehyde.|Formaldehyde is a known carcinogen. Europe only allows this in one cheese.
Boric acid / borax|repro,us|3|Yes, the cleaning stuff. Once used as a preservative.|It harms fertility and unborn babies in animal tests. It isn't allowed in US food.
Tartrazine (Yellow 5)|kids,allergy,link|2|Neon yellow dye made from petroleum.|In Europe the pack has to warn it can affect kids' attention. It can also set off hives, and traces of cancer-causing leftovers can come with it.
Quinoline yellow|kids,us|2|A greenish-yellow dye.|Europe makes brands warn that it can affect kids' attention. It isn't allowed in US food.
Sunset yellow (Yellow 6)|kids,allergy,link|2|Orange dye made from petroleum.|In Europe the pack has to warn it can affect kids' attention. Traces of cancer-causing leftovers can come with it.
Carmoisine (Azorubine)|kids,us|2|A deep red dye.|Europe makes brands warn that it can affect kids' attention. The US doesn't allow it.
Ponceau 4R|kids,us|2|A strawberry-red dye.|Europe makes brands warn that it can affect kids' attention. The US doesn't allow it.
Allura red (Red 40)|kids,gut,link|2|The most common red dye, made from petroleum.|Linked to hyperactivity in kids, and it inflamed the guts of mice in a 2022 study. Traces of cancer-causing leftovers can come with it.
Brilliant blue (Blue 1)|link|1|Bright blue dye made from petroleum.|One old mouse study hinted at kidney tumours, and regulators weren't convinced. It's only here for the colour, so why risk it.
Indigo carmine (Blue 2)|link|1|Denim-blue food dye.|One rat study saw more brain tumours, and the FDA called it inconclusive. It adds nothing but colour.
Fast green FCF (Green 3)|link,eu|1|A sea-green dye you'll rarely see.|One rat study saw bladder tumours, and the FDA called it inconclusive. Europe doesn't allow it.
Orange B|link,eu|2|An old dye for hot dog casings.|It can carry a known bladder carcinogen. The FDA proposed banning it back in 1978.
Caramel IV (sulphite ammonia caramel)|possible|2|The brown in cola. It isn't real caramel.|It's cooked with ammonia, which makes 4-MEI, a possible carcinogen. California requires a warning above a set amount.
Caramel III (ammonia caramel)|link|2|Brown colouring cooked with ammonia.|It carries some 4-MEI, a possible carcinogen, usually less than cola caramel does.
Caramel colour (class not stated)|link|2|Brown colouring. There are four kinds, and the label isn't saying which.|Two of the four contain 4-MEI, a possible carcinogen. Since they won't tell you, assume it's one of those.
Vegetable carbon|link,us|1|Black colouring made from burnt plants.|Anything charred can carry the same compounds as soot, and some of those cause cancer. The US doesn't allow it as a food colour.
Aspartame|possible|2|The sweetener in most diet sodas.|The WHO's cancer agency called it a possible carcinogen in 2023. The evidence is thin and the official daily limit is still 9 to 14 cans. We go by the word "possible" and mark it red.
Aspartame-acesulfame salt|possible|2|Two artificial sweeteners fused into one.|Half of it is aspartame, which the WHO's cancer agency calls a possible carcinogen.
Cyclamate|link,us|2|An old-school artificial sweetener.|The US banned it in 1970 after bladder tumours in rats. Later studies were less worrying, but the ban never lifted.
Saccharin|link|1|The original pink-packet sweetener.|It caused bladder tumours in rats. Scientists later decided that doesn't carry over to people, so this is flagged purely to play it safe.
Acesulfame K|link,gut|2|An artificial sweetener, usually teamed up with sucralose.|A French study of 100,000 adults linked it to a bit more cancer. That's a link, not proof. Animal studies also show it shifting gut bacteria.
Sucralose|link,dna,gut|2|Sugar with chlorine stuck to it, better known as Splenda.|A leftover from making it damaged DNA in lab tests, and it seems to change gut bacteria and blood sugar in some people.
Sorbic acid|link|2|A mould stopper.|Regulators call it safe. But a big 2026 French study linked this preservative family to more cancer, and Yuka moved it to high risk.
Potassium sorbate|link|2|The mould stopper in nearly everything soft.|Regulators call it safe. But a 2026 study of 105,000 French adults linked it to about 14% more cancer. Not proof, but not nothing.
Calcium sorbate|untested,eu|1|A mould stopper, cousin of potassium sorbate.|Europe dropped it because nobody supplied the DNA safety tests for it.
Sodium benzoate|link,kids|2|A preservative for sodas and sauces.|Mix it with vitamin C and it can form benzene, a known carcinogen. It was also in the mix that made kids more hyper in a UK study.
Benzoic acid / benzoates|link,kids|2|A preservative for sodas and sauces.|Mix it with vitamin C and it can form benzene, a known carcinogen.
Dimethyl dicarbonate|untested|1|A one-time germ killer added to bottled drinks.|It breaks down within hours, leaving a trace of methanol. The amounts are tiny, but it's a harsh chemical to start with.
Sulphites|allergy,link|3|Preservatives that stop wine and dried fruit going brown.|They can set off asthma attacks, which is why labels must list them. A 2026 French study also linked them to slightly more cancer.
Propyl gallate|link,hormone2|1|A lab-made preservative for fats.|Rat studies hinted at tumours and it may act a bit like oestrogen. Nobody has settled it.
Octyl / dodecyl gallate|untested,eu|1|Lab-made preservatives for fats.|Europe took them off the list in 2018 because the safety data never showed up.
TBHQ|link,immune|1|A petroleum-based preservative for fried snacks.|Big doses caused tumours in some animal studies, and newer lab work hints it bothers the immune system.
BHT (butylated hydroxytoluene)|link,hormone2|1|A petroleum-based preservative, common in cereal.|Some animal studies saw tumours grow faster with it, others didn't. It's also on watch for messing with hormones.
Ethoxyquin|link,dna|2|A preservative for animal feed that ends up in fish and poultry.|It comes with an impurity that may damage DNA. Europe suspended it in feed.
Hydrolysed vegetable protein|link|2|Protein broken down with acid until it tastes savoury.|The acid step can leave 3-MCPD behind, a possible carcinogen. It's also a quiet way to add MSG.
Alcohol (ethanol)|known|3|Plain alcohol, often used to carry flavours.|Alcohol is a known carcinogen. As a flavour carrier it's a tiny splash, but it counts under a no-risk rule.
Alcohol-based flavour extracts|known|3|Vanilla and friends, soaked in alcohol.|Vanilla extract is about a third alcohol, and alcohol is a known carcinogen. A serving holds only a trace, so this one is the rule being strict.
Wine, beer and spirits in food|known|3|Booze used as an ingredient.|Alcohol is a known carcinogen. A lot cooks off, never all of it.
Carrageenan|gut,link|2|Seaweed goo that keeps drinks and deli meat smooth.|It inflames the gut in animal studies, and a French study linked it to more breast cancer. Europe keeps it out of infant formula.
Processed Eucheuma seaweed|gut,link|2|A rougher version of carrageenan.|Same worries: gut irritation, and a breakdown product that's a possible carcinogen.
Olestra|gut|3|Fake fat for chips. Your body can't absorb it.|It goes straight through you, which can mean cramps and loose stools. It drags vitamins A, D, E and K out too, so the law makes snack makers add them back.
CBD and hemp extract|liver|2|The non-high part of the cannabis plant, sold in drinks, gummies and oils.|In animal studies it keeps hurting the liver, and nobody has worked out a dose that's safe for it. It can also mix badly with medicines.
Red yeast rice|liver,kidney|2|Rice fermented with a red mould, used as a colour and a cholesterol supplement.|It has a natural statin in it, the same kind of drug doctors prescribe. European experts couldn't find any daily amount they were happy with, and some batches carry a kidney toxin.
Quinine|untested|2|The bitter stuff in tonic water. It started out as a malaria drug.|The amount in a drink is small and capped by law. It's still a drug, and a few people react badly to it.
Polyethylene glycol (PEG)|link|1|A slippery coating used on tablets and some sweets.|It's made with a gas that causes cancer, and traces of a possible carcinogen can be left behind.
Polysorbate 80|gut,link|1|A detergent-like mixer that blends oil and water.|In mice it thinned the gut's protective lining and helped colon tumours grow. The way it's made can also leave a possible carcinogen behind.
Polysorbates 20 / 40 / 60 / 65|gut,link|1|Detergent-like mixers that blend oil and water.|Same family as polysorbate 80, which wore down the gut lining in mice. They can carry traces of a possible carcinogen.
Carboxymethylcellulose|gut,link|2|Cellulose gum, a thickener made from wood or cotton.|In a small human study it changed gut bacteria for the worse. In mice it helped colon tumours grow.
Ammonium phosphatides|untested|1|A lecithin stand-in for cheap chocolate.|Europe's food agency is fine with it. Yuka rates it high risk to be careful, so we do too.
Mono- and diglycerides of fatty acids|link,heart|2|Bits of fat that keep bread soft and ice cream creamy.|A French study of 92,000 adults linked them to more cancer. They can also hide a little trans fat that never shows on the label.
Ethoxylated mono- and diglycerides|link,eu|1|A bread softener treated with ethylene oxide.|It can carry traces of 1,4-dioxane, a possible carcinogen. Europe doesn't allow it.
Talc (in food)|probable|2|Yes, like baby powder. Stops things sticking.|The WHO's cancer agency called talc a probable carcinogen in 2024. That's mostly about breathing it in, but there's no reason to eat it.
Benzoyl peroxide|link,eu|2|Flour bleach. Also acne cream.|It can break down into benzene, a known carcinogen. Europe doesn't allow it in flour.
Bleached flour|link,refined,eu|1|White flour, whitened again with chemicals.|The bleach can be benzoyl peroxide or chlorine, and both can leave traces of cancer-linked by-products. Unbleached flour bakes just fine.
Palm oil|link,fat|2|The cheap solid fat in most packaged snacks.|Refining it creates glycidyl esters, which your body turns into a probable carcinogen. It's also half saturated fat.
Processed meat|known,heart,salt|3|Bacon, ham, hot dogs, deli meat.|A known carcinogen, no "maybe" about it. Eating 50 g a day raises bowel cancer risk by about 18%.
Red meat|probable,heart|2|Beef, pork and lamb.|The WHO's cancer agency calls it a probable carcinogen, mostly when you eat a lot. Under a no-risk rule it still gets flagged.
Formaldehyde|known,allergy|3|The stuff that preserves lab specimens.|A known carcinogen. It has no business in food.
Parabens (long-chain)|hormone|2|Preservatives used mostly in lotions, sometimes in tortillas and cakes.|They act like oestrogen in the body. Europe kicked propylparaben out of food in 2006, and California follows in 2027.
Parabens (short-chain)|hormone2|1|Mild preservatives from the paraben family.|Weaker than their long-chain cousins, but they still nudge oestrogen in lab tests.
Methyleugenol|probable|2|A natural compound in basil and nutmeg oils.|Natural doesn't mean safe: it was upgraded to probable carcinogen in 2023.
Safrole|possible,us,eu|3|The old root beer flavour, from sassafras.|It caused liver tumours in animals. Both the US and EU banned adding it to food.
Estragole|link,dna|2|What makes tarragon and basil smell sweet.|Large amounts damaged DNA and caused liver tumours in rodents. A pinch of herbs is a very different dose.
Coumarin|link,liver|2|The sweet smell in cheap cinnamon.|Too much is rough on the liver, and high doses gave rodents tumours. Ceylon cinnamon has far less.
Mineral oil hydrocarbons (paraffin, petrolatum)|link,build|2|Petroleum oil and wax that makes candy shiny.|Some of it builds up in your body, and part of it may damage DNA.
Smoked foods|link|2|Food that's been smoked.|Smoke leaves behind some of the same compounds as cigarette tar. A dash of smoked paprika is tiny, but it isn't zero.
Chinese-style salted fish|known|3|Fish that's salted and slowly dried.|A known carcinogen, linked to cancer behind the nose.
Traditional Asian pickled vegetables|possible,salt|2|Kimchi-style and other traditional salted pickles.|Eating a lot for years was linked to stomach and throat cancer in Asia. It's also good fermented food, so this one's about playing it safe.
Aloe vera|possible,gut|2|Juice or gel from the aloe plant.|Whole-leaf extract gave rats bowel tumours. The clear inner gel is a different thing, but labels rarely say which one it is.
Kava|possible,liver|3|A calming root drink.|It's been tied to serious liver damage and caused liver tumours in mice.
Ginkgo biloba|possible|2|A memory supplement made from leaves.|The extract caused liver and thyroid tumours in lab animals, and there isn't much proof it helps memory.
Goldenseal|possible|2|A yellow herbal root.|The root powder caused liver tumours in rats.
Betel quid and areca nut|known|3|A nut chewed for a buzz.|A known cause of mouth and throat cancer.
Essential oils rich in estragole, methyleugenol or safrole|link|1|Strong plant oils like basil, tarragon and nutmeg.|They naturally carry compounds that caused liver tumours in rodents. In food it's a drop, not a dose.
Pulegone and beta-myrcene|possible|2|Natural compounds in mint oils and hops.|Both are listed as possible carcinogens from animal studies.
Chlorine bleach (hypochlorite)|link|2|Bleach, used to disinfect.|It reacts with food to make traces of chloroform, a possible carcinogen.
Fluoride|link|1|The cavity fighter in toothpaste and some water.|One old rat study had an unclear bone tumour signal, so the no-risk rule flags it. It really does protect teeth, so talk to a dentist before skipping it.
Amaranth (Red 2)|possible,us|2|An old red dye.|The US banned it in 1976 after rat studies pointed to tumours.
Red 2G|probable,eu|3|A red dye once used in sausages.|Your body turns it into aniline, a probable carcinogen. Europe pulled it in 2007.
Withdrawn synthetic food dyes|untested,us,eu|2|Dyes that aren't allowed in food any more.|Regulators took them off the list over safety. They shouldn't be in anything you buy.
Veterinary antibiotics (delisted E-numbers)|untested,eu|2|Antibiotics once used as preservatives.|Using antibiotics in food helps breed resistant bacteria. They're off the list now.
Prohibited in US food|us|3|Something the FDA has banned from food.|It's on the FDA's do-not-use list. It shouldn't be here at all.
Heavy metals (lead, cadmium, arsenic, chromium VI, nickel)|known,brain,metals|3|Toxic metals from soil, water and pipes.|There's no safe amount of lead, and arsenic and cadmium are known carcinogens.
Taurine|link,stim|1|The energy drink amino acid. Your body makes some too.|In mice, leukaemia cells that were already there grew faster on taurine. Nobody has shown it starts cancer, so this is us playing it safe.
Acetate preservatives|link|1|Vinegar's cousins, added so food keeps longer.|A big 2026 French study linked them to about 15% more cancer. Germany's food safety agency thinks the study is shaky, so this one's a caution.
Erythorbates|link|1|A vitamin C lookalike that keeps cured meat pink.|A 2026 French study linked it to about 12% more cancer. It also turns up mostly in processed meat, which is a problem by itself.
Artificial colour (not named)|kids,link,mystery|2|A synthetic dye, and the label won't say which.|Most of the common ones are linked to hyperactivity in kids and can carry traces of cancer-causing leftovers.
Pearlescent pigment (mica)|possible,dna,eu|1|Edible glitter.|The sparkle usually comes from titanium dioxide, which Europe banned from food.
Green S|allergy,us|1|A green dye.|Purely for looks. The US doesn't allow it.
Brilliant black (Black PN)|allergy,us|1|A black dye.|Purely for looks. The US doesn't allow it.
Brown HT|allergy,us|1|A chocolate-brown dye.|Usually there to fake the look of cocoa. The US doesn't allow it.
Lithol rubine BK|allergy|1|A red dye for cheese rind.|Don't eat the rind and you skip it.
Patent Blue V|allergy,us|2|A bright blue dye.|It can cause allergic reactions, rarely serious ones. The US doesn't allow it in food.
Aluminium (colour)|brain,metals|2|A silver metal coating.|It adds to the aluminium you already get from food. Too much is hard on the nervous system.
Silver / gold leaf|untested|1|Actual metal, for decoration.|Nobody has proper safety data on eating silver. Gold just passes through.
Canthaxanthin|build|2|A pink-orange dye, also fed to farmed salmon.|High doses leave tiny crystals in the back of the eye.
Carmine / cochineal|allergy|3|Red colour made from crushed insects.|It can cause real allergic reactions. Also not vegetarian, in case that matters to you.
Annatto|allergy|2|Orange colour from a tropical seed.|Natural and mostly fine. A few people react to it.
Caramel II (caustic sulphite caramel)|refined|1|Brown colouring cooked with sulphites.|No 4-MEI in this kind, so it's one of the better caramels. Still only there for colour.
Colour (type not stated)|mystery|1|A colour, and that's all the label says.|Could be beet juice, could be a petroleum dye. You can't tell, so it loses points.
Erythritol|heart|2|A zero-calorie sugar alcohol, big in keto snacks.|People with more of it in their blood had more heart attacks and strokes, and a normal serving made blood stickier for a while. Not settled, but worth watching.
Xylitol|heart,gut|2|A sugar alcohol from birch or corn, big in gum.|The same team that flagged erythritol found the same heart signal here in 2024. Too much sends you to the toilet, and it's deadly for dogs.
Sorbitol|gut|3|A sugar alcohol in sugar-free gum and bars.|Your gut can't absorb much, so more than about 20 g gives you gas or a sprint to the toilet.
Maltitol|gut,sugar|3|The sugar alcohol in most "sugar-free" chocolate.|It still raises blood sugar about half as much as sugar does, and it's famous for stomach trouble.
Mannitol|gut|3|A sugar alcohol used in mints.|Even 10 to 20 g can work like a laxative.
Lactitol / isomalt / polyglycitol|gut|3|Sugar alcohols in sugar-free candy.|Fine in small amounts. Eat the whole bag and you'll regret it.
Neotame|gut,untested|1|Aspartame's much stronger cousin.|A 2024 lab study found it damaged human gut cells. Nobody has long-term results in people.
Advantame|untested|1|A super-strong sweetener related to aspartame.|Only a speck is used, but there's very little long-term research.
Alitame|untested,eu|1|A super-strong artificial sweetener.|Rare, barely studied, and not allowed in Europe.
Neohesperidine DC|untested|1|A sweetener made from bitter orange peel.|Used in tiny amounts. It looks fine, there just isn't much research.
Thaumatin|untested|1|A sweet protein from an African fruit.|Digested like any protein. It looks fine, there just isn't much research.
Allulose|untested,gut,eu|1|A rare sugar your body barely absorbs.|Popular in keto snacks. Europe couldn't confirm it's safe in 2025 because the company never sent the missing data. Too much upsets the stomach.
Monk fruit|untested|1|A sweetener from a small Asian melon.|One of the better sweeteners. Europe said in 2019 there wasn't enough research on the concentrated extract, and US approval leans on company data.
Isomalto-oligosaccharides (IMO)|sugar|2|Syrup pretending to be fibre, common in "low net carb" bars.|The FDA refused to call it fibre, twice. Much of it digests like plain sugar.
Polydextrose|gut|2|Lab-made fibre used to bulk up diet snacks.|Mostly harmless, but it can bloat you and act like a laxative.
Esterified propoxylated glycerol (EPG)|gut,untested|1|Fat rebuilt in a lab so your body can't digest it. It's how some protein bars cut calories.|It lowered people's beta-carotene and vitamin K in an 8-week trial, and bigger amounts upset stomachs. There's no long-term research yet.
MCT oil|gut,fat|2|Fast-burning fat split out of coconut or palm oil.|It's pure saturated fat, and more than a spoonful can mean cramps and a quick trip to the toilet.
Plant protein isolates|metals|2|Protein pulled out of peas, rice or wheat.|Plants soak up lead from soil, and it gets concentrated along with the protein. In Consumer Reports' 2025 tests, plant powders averaged nine times the lead of dairy ones.
Soy protein|metals,allergy|2|Protein pulled out of soybeans, usually with a petroleum solvent.|A common allergen that can carry traces of heavy metals from soil. Tofu and edamame are the better way to eat soy.
Whey / milk proteins|allergy|3|Protein filtered from milk.|One of the cleaner proteins. Only a problem with a milk allergy.
Gum base|plastic,mystery|2|The chewy part of gum. Mostly synthetic rubber and plastic.|The label doesn't have to say what's in it. A 2025 pilot study counted about 100 bits of microplastic per gram coming off as people chewed.
L-carnitine|heart|2|A supplement sold for fat burning.|Your gut bacteria turn it into TMAO, which is tied to clogged arteries.
Beta-alanine|nerves|2|The pre-workout ingredient that makes your skin prickle.|The tingling is weird but seems harmless. Long-term research is thin.
BHB salts (exogenous ketones)|gut,salt|1|Ketones in a scoop.|They bring a lot of salt, often upset the stomach, and nobody has tracked them for long.
Yohimbe|heart,brain,eu|3|A stimulant bark in fat burners and pre-workouts.|Tied to heart attacks, racing heartbeats and seizures. Europe banned it from supplements.
Bitter orange (synephrine)|heart,stim|2|The stand-in for ephedra in fat burners.|It can push up blood pressure and heart rate, especially mixed with caffeine.
Garcinia cambogia|liver|3|A fruit extract sold for weight loss.|It's been tied to serious liver injury, including people needing transplants. Skip it.
Ashwagandha|liver,hormone2|2|A calming root for stress and sleep.|Rare, but people have had real liver injuries from it. It can also shift thyroid hormones.
Caffeine (added)|stim,heart|3|Added caffeine, sometimes hiding as guarana.|Up to 400 mg a day is fine for most adults. The trouble is stacking it: one can may hold 200 to 300 mg. Not for kids or pregnancy.
Green tea extract|liver|3|Green tea, concentrated into a pill-strength dose.|A cup of tea is great. The extract, in big doses, has injured people's livers.
Herbal or supplement ingredient|mystery|1|A plant or supplement extract.|How it affects you depends on the dose, and the label usually won't tell you the dose.
High-fructose corn syrup|sugar,liver|3|Cheap liquid sugar made from corn.|Your liver handles the fructose, and too much turns into liver fat.
Dextrose / glucose syrup|sugar|3|Sugar going by another name.|It goes straight to your blood sugar.
Sugar|sugar|3|Sugar. You know this one.|A bit is fine. If it's in the first three ingredients, it's basically candy.
Unrefined sweeteners|sugar|3|Honey, maple, agave and friends.|They sound healthier, but your body still sees sugar.
Fruit juice concentrate|sugar|3|Fruit with the water and fibre taken out.|What's left is mostly sugar with a fruit halo.
Fruit juice|sugar|2|Fruit without the chewing.|You get the sugar of several fruits and almost none of the fibre.
Maltodextrin|sugar,gut|2|Starch chopped up into a white filler powder.|It spikes blood sugar faster than table sugar, and lab studies hint it bothers the gut lining.
Sweetened chocolate|sugar,fat|3|Chocolate, though often half of it is sugar.|A treat. Darker means less sugar.
Dark chocolate|sugar|2|Mostly cocoa with a little sugar.|The better chocolate. It can carry some cadmium from the soil, so a square or two, not a bar.
Refined (enriched) flour|refined,sugar|3|White flour with the good parts removed.|The fibre's gone, so it acts a lot like sugar. A few vitamins get sprinkled back in.
White rice, pasta and refined grains|refined|3|Grains with the fibre polished off.|Fine as part of a meal, just not filling for long.
Artificial flavour|mystery|2|A lab-made flavour mix.|It can be dozens of chemicals, and the label won't name a single one.
Natural flavour|mystery|2|A flavour mix that started out as something natural.|"Natural" does a lot of work here. It can hold solvents and dozens of compounds, all undisclosed.
Flavour (type not stated)|mystery|2|A flavour, natural or not. They don't say.|You can't check what you can't see.
Flavouring substance|mystery,untested|1|A single flavour chemical.|Used in tiny amounts, and hardly any have been studied by themselves.
Additive, not named|mystery|2|The label says what it does, not what it is.|"Preservative" could mean almost anything. They're supposed to tell you.
Cellulose|gut|1|Wood pulp or cotton fibre, powdered.|It's filler that passes straight through. Yuka flags it because of possible nano-sized bits.
Sorbitan esters|gut|1|Mixers that blend oil and water.|Low worry. They belong to the emulsifier family people are looking at for gut health.
Phosphoric acid|kidney,bones,heart|2|The sharp bite in cola.|Too much phosphate strains the kidneys and heart, and it's linked to weaker bones.
Phosphate additives|kidney,heart|2|Salts that keep meat juicy and cheese smooth.|Your body absorbs nearly all of it, unlike the phosphate in real food. High levels are hard on kidneys and blood vessels.
Sodium aluminium phosphate|brain,metals|2|Baking powder made with aluminium.|Many people already get close to the weekly aluminium limit from food.
Aluminium sulphates / aluminium silicates|brain,metals|2|Aluminium salts that keep things firm or powdery.|Another small dose of aluminium on top of what you already eat.
Hydrogenated poly-1-decene|untested|1|A synthetic wax that makes candy shiny.|It's basically lab-made mineral oil. Rare.
Fully hydrogenated / interesterified fat|fat,heart|2|Oil that's been hardened into a solid.|It's not trans fat, but it's still a heavily processed saturated fat.
Vegetable oil (type not stated)|mystery,fat|2|Some oil. They won't say which.|It's often palm or soybean, whichever was cheaper that week.
Coconut oil|fat|3|Fat pressed from coconut.|Over 80% saturated fat, more than butter. It raises bad cholesterol.
Refined seed oils|refined|1|Canola, soybean, sunflower and similar.|The fats themselves are fine for your heart. The heavy refining is the downside: it can leave traces of unwanted compounds.
High-oleic oils|refined|1|Seed oils bred to be more like olive oil.|One of the better cheap oils.
Animal fats|fat|3|Lard, tallow and bacon fat.|Mostly saturated fat.
Butter and ghee|fat|3|Butter. No mystery here.|About two thirds saturated fat. Fine in cooking amounts.
Cream|fat|3|The fatty part of milk.|Mostly saturated fat, otherwise simple food.
Milk fat ingredients|fat|3|Fat taken from milk.|Mostly saturated fat, otherwise simple food.
Cheese|fat,salt|3|Milk, curdled, salted and aged.|Good protein and calcium, with a fair bit of saturated fat and salt.
Hexane (solvent-extracted oils)|nerves|1|A petroleum solvent used to pull oil out of seeds.|Nearly all of it evaporates. Heavy exposure harms nerves, but that's factory workers, not eaters.
Propionates|sugar|2|The mould stopper in sliced bread.|In a small human study it pushed up the hormones that raise blood sugar.
Calcium disodium EDTA|gut|1|A metal grabber that keeps colours and flavours stable.|It can grab minerals like iron and zinc too. Amounts are small.
Monosodium glutamate (MSG)|nerves|1|Pure savoury flavour.|It's safe for most people. A few get headaches or flushing from a lot of it. Mostly it's a sign of heavily processed food.
Disodium guanylate / inosinate|gout|2|Flavour boosters that team up with MSG.|Avoid these if you get gout, because they raise uric acid.
Methylcellulose and cellulose ethers|gut|1|A plant-fibre thickener, common in fake meat.|Passes through undigested. It can make you gassy.
DATEM and other E472 esters|gut,heart|1|A dough conditioner for fluffy bread.|It upset gut bacteria in lab tests, and huge doses scarred rats' hearts.
Sodium / calcium stearoyl lactylate|gut|1|Keeps factory bread soft for weeks.|Low worry. In lab tests it lowered some helpful gut bacteria.
PGPR|gut|1|Lets chocolate makers use less cocoa butter.|Low worry, mostly a sign of cheap chocolate.
Propylene glycol esters of fatty acids|gut|1|A mixer that keeps cakes light.|Low worry in normal amounts.
Propylene glycol alginate|gut|1|A seaweed thickener with propylene glycol attached.|Keeps beer foamy and dressings smooth. Low worry.
Propylene glycol|kidney|1|A solvent that carries flavours and keeps food moist. Also in vape juice.|Fine in small amounts. Europe allows far less than the US does.
Sucrose acetate isobutyrate|untested|1|Keeps citrus drinks cloudy.|Low worry. It's what replaced brominated oil.
Glycerol ester of wood rosin|untested|1|Pine tree resin that keeps citrus drinks cloudy.|Low worry, just an odd thing to drink.
Guar gum|gut|2|A thickener from a bean.|Pretty tame. A lot of it can bloat you.
Xanthan gum|gut|2|A thickener made by fermenting sugar.|Pretty tame. A lot of it can loosen things up.
Locust bean gum|gut|1|A thickener from carob seeds.|Pretty tame. It can make you gassy.
Pectin|gut|1|The fruit fibre that sets jam.|One of the good ones. Only a lot of it causes gas.
Gum arabic|gut|1|Dried tree sap that feeds good gut bacteria.|One of the good ones. A lot can bloat you.
Konjac|gut,choke|2|A very stretchy root fibre.|Filling and low-cal. It swells a lot, and mini jelly cups made with it have choked people.
Polyvinylpyrrolidone (PVP)|plastic|1|A synthetic polymer used in tablets and to clear wine.|It passes through without being absorbed. Low worry.
Silicon dioxide|untested|1|Very fine sand that stops powder clumping.|Probably fine. Europe wants better data on the nano-sized bits.
Sodium bicarbonate / carbonates|salt|1|Baking soda.|Fine. It just adds some sodium.
Baking powder|kidney,mystery|1|Baking soda plus an acid.|The acid is usually a phosphate, sometimes an aluminium one, and labels rarely say which.
Stannous chloride|gut|1|A tin salt that keeps canned asparagus pale.|Rare. A lot of tin upsets the stomach.
4-Hexylresorcinol|untested|1|Stops shrimp getting black spots.|It mostly stays on the shell. Low worry.
Dimethylpolysiloxane|plastic|1|Silicone that stops frying oil foaming.|Your body doesn't absorb it. Just a strange thing to find in fries.
Sodium lauryl sulfate|gut|1|The foamy detergent from shampoo, in tiny amounts.|It irritates skin and can irritate the gut. Food uses very little.
Soy sauce, fish sauce and miso|salt|3|Fermented and very salty.|Great flavour. One tablespoon of soy sauce is around 900 mg of sodium.
Ammonia|untested|1|A cleaning gas, used in tiny amounts to process food.|Almost none is left by the time you eat it.
Persulfates|allergy|2|Hair bleach. Also once used on flour.|They can trigger asthma, mostly in people who work with them.
Thermally oxidised soy bean oil (E479b)|untested|1|Oil cooked on purpose until it changes.|There's very little research on it.
Gum benzoin and rosin esters (E906, E915)|allergy|1|Tree resins that add shine.|Low worry. Rarely causes a reaction.
Chlorine dioxide|untested|1|A disinfectant for water and flour.|It leaves traces that regulators keep limits on.
Acetone peroxide and calcium peroxide|untested,eu|1|Dough bleachers.|Used up during baking. Europe doesn't allow them.
Glycyrrhizin (licorice)|heart|3|The sweet part of real liquorice.|Eat it often and it raises blood pressure and drains potassium.
Anoxomer|untested,eu|1|A synthetic preservative.|Europe dropped it because the safety data wasn't there.
Nitrogen oxides and nitrosyl chloride|untested,eu|1|Gases once used to bleach flour.|No longer allowed for this in many countries.
CFC propellant (dichlorodifluoromethane)|untested|1|An old spray-can gas.|It wrecked the ozone layer and was phased out.
Carbon monoxide|mystery,eu|2|A gas that keeps packed meat looking fresh and red.|The amount won't hurt you. The trick will: meat can look fine after it has gone off.
Prepared food|mystery|1|A ready-made food with its own ingredients.|It's only as good as what's inside it. Check the brackets.
Sauce or dressing|salt,sugar|1|A sauce with its own recipe.|Usually brings extra salt, sugar or oil.
Seasoning blend|salt,mystery|1|A spice mix, often mostly salt.|The label rarely says what's in it.
`;

export const PLAIN = new Map<string, Plain>(LINES.trim().split('\n').map((l) => {
  const [name, tags, sure, is, deal] = l.split('|');
  return [name, { tags: tags.split(',') as HazardId[], sure: Number(sure) as 1 | 2 | 3, is, deal }];
}));
