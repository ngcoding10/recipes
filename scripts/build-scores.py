#!/usr/bin/env python3
"""
Per-ingredient scores for the curated database (src/data/additives.ts).

Rule (set by the site owner, deliberately strict):
  0        = any cancer link at all. Two strengths, both score 0:
             C "classified": IARC Group 1/2A/2B, NTP, EU CLP carcinogen, or banned on cancer grounds
             L "linked":     carcinogenic contaminant or breakdown product, tumour findings in
                             animal studies, or a cancer association in a human cohort study
  1..100   = everything else, judged on the remaining evidence (hormone activity, gut effects,
             allergy, heart/metabolic links, regulatory restrictions, how well studied it is).
General diet effects (sugar, fat, salt, calories) are not treated as cancer links.

Edit the tables below and run:  python3 scripts/build-scores.py
It writes src/data/scores.ts and fails if any entry is missing or matched twice.
"""
import json, subprocess, sys, tempfile, os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

ZERO = r"""
C|Potassium bromate|IARC Group 2B; banned in the EU, UK and Canada
C|Titanium dioxide (in food)|IARC Group 2B (inhaled); EFSA could not rule out genotoxicity
C|Erythrosine (Red 3)|Thyroid tumours in rats; FDA revoked it under the Delaney Clause (2025)
C|Citrus Red 2|IARC Group 2B
C|Sodium nitrite|Nitrite: IARC Group 2A (forms nitrosamines); processed meat is Group 1
C|Potassium nitrite|Nitrite: IARC Group 2A (forms nitrosamines)
C|Sodium nitrate|Ingested nitrate: IARC Group 2A under nitrosation conditions
C|Potassium nitrate|Ingested nitrate: IARC Group 2A under nitrosation conditions
L|Celery powder|Natural nitrite source: same nitrosamine chemistry as added nitrite
C|BHA|IARC Group 2B; NTP "reasonably anticipated to be a human carcinogen"
L|Azodicarbonamide|Forms semicarbazide and urethane (IARC 2A) when baked
C|Smoke flavouring|EFSA could not rule out genotoxicity (2023); EU phase-out
L|Biphenyl|Sodium o-phenylphenate is IARC Group 2B; bladder tumours in rats
L|Hexamethylenetetramine|Releases formaldehyde (IARC Group 1)
L|Tartrazine|May contain trace benzidine-type contaminants (known carcinogens); the dye itself is not classified
L|Sunset yellow|May contain trace benzidine-type contaminants; adrenal tumour signal in one rat study
L|Allura red|May contain trace benzidine-type contaminants (known carcinogens); the dye itself is not classified
L|Brilliant blue|Kidney tumour signal in one unpublished mouse study; regulators judged it not carcinogenic
L|Indigo carmine|Brain tumour signal in male rats in one study; FDA judged it not conclusive
L|Fast green|Bladder and testis tumour signal in male rats; FDA judged it not conclusive
L|Orange B|Can contain 2-naphthylamine, a known bladder carcinogen; FDA proposed a ban in 1978
C|Caramel IV (|Contains 4-methylimidazole (IARC Group 2B); California Prop 65
L|Caramel III (|Contains 4-methylimidazole (IARC Group 2B) at lower levels than Caramel IV
L|Vegetable carbon|Can carry polycyclic aromatic hydrocarbons; EFSA asked for contamination data
C|Aspartame$|IARC Group 2B (2023)
C|Aspartame-acesulfame|Contains aspartame: IARC Group 2B (2023)
C|Cyclamate|Banned in the US since 1970 after bladder tumours in rats (IARC Group 3)
L|Saccharin|Bladder tumours in rats; mechanism later judged not relevant to humans, delisted 2000
L|Acesulfame K|Cancer association in the NutriNet-Santé cohort (2022); observational
L|Sucralose|Impurity sucralose-6-acetate was genotoxic in vitro (2023); leukaemia signal in one mouse study
L|Sodium benzoate|Can form benzene (IARC Group 1) with vitamin C in drinks
L|Benzoic acid|Can form benzene (IARC Group 1) with vitamin C in drinks
L|Propyl gallate|Suggestive tumour increases in an NTP rat study; not classified
L|TBHQ|Tumour findings in some rodent studies at high dose; NTP and EFSA concluded not carcinogenic
L|BHT|Tumour promotion in some animal studies; IARC Group 3
L|Ethoxyquin|Impurity p-phenetidine is a possible mutagen (EFSA 2015); EU suspended it
L|Hydrolysed vegetable protein|Acid hydrolysis forms 3-MCPD (IARC Group 2B)
C|Alcohol (ethanol)|Ethanol in alcoholic beverages: IARC Group 1 (carrier and toner amounts are far smaller)
L|Carrageenan|Degraded form (poligeenan) is IARC 2B; breast-cancer association in NutriNet-Santé (2024)
L|Processed Eucheuma|Semi-refined carrageenan; degraded carrageenan is IARC 2B
L|Polysorbate 80|Promoted colon tumours in a mouse study (2017); ethoxylated, may carry 1,4-dioxane (IARC 2B)
L|Polysorbates 20|Ethoxylated: may carry 1,4-dioxane and ethylene oxide traces (IARC 2B / 1)
L|Carboxymethylcellulose|Promoted colon tumours in a mouse study (2017)
L|Mono- and diglycerides|Cancer association in the NutriNet-Santé cohort (2024); may carry glycidyl esters
L|Ethoxylated mono-|Ethoxylated: may carry 1,4-dioxane traces (IARC 2B)
C|Talc (in food)|IARC Group 2A (2024)
L|Palm oil|Refining forms glycidyl esters (glycidol is IARC 2A), highest in palm oil
C|Processed meat|IARC Group 1 (colorectal cancer)
C|Red meat|IARC Group 2A
C|Formaldehyde$|IARC Group 1
L|Formaldehyde-releasing|Release formaldehyde (IARC Group 1) into the product
L|Triclosan|Liver tumour promotion in mice (PNAS 2014)
L|Oxybenzone|Equivocal thyroid tumour evidence in an NTP rat study (2020)
C|Benzophenone$|IARC Group 2B; NTP
L|Octocrylene|Breaks down into benzophenone (IARC 2B) as the product ages
C|Titanium dioxide (cosmetic)|IARC Group 2B (inhaled particles: sprays and loose powders)
C|Methyleugenol|IARC Group 2A (2023)
C|Safrole|IARC Group 2B
L|Estragole$|Genotoxic liver carcinogen in rodents (EFSA); not yet classified by IARC
L|Coumarin|Liver and lung tumours in rodents at high dose (NTP); IARC Group 3
L|Synthetic musks|Musk xylene is an EU category 2 carcinogen
L|Hydroquinone|Kidney tumours in rats (NTP "some evidence"); IARC Group 3
C|Lead acetate|Inorganic lead: IARC Group 2A
C|Dibutyl phthalate|IARC Group 2B (2026); toxic to reproduction
C|Dimethyltolylamine|N,N-dimethyl-p-toluidine: IARC Group 2B
C|Melamine|IARC Group 2B
L|Kojic acid|Thyroid and liver tumours in mice; IARC Group 3
C|Cocamide DEA|IARC Group 2B; California Prop 65
L|Ethanolamines|Can form nitrosamines such as NDELA (IARC 2B)
L|Ethoxylated surfactants|Ethoxylation can leave 1,4-dioxane (IARC 2B) and ethylene oxide (Group 1) traces
L|Cyclopentasiloxane|Uterine tumours in rats in a two-year inhalation study
L|Mineral oil hydrocarbons|Aromatic fraction (MOAH) may be genotoxic (EFSA 2023); untreated mineral oils are IARC Group 1
C|Talc (cosmetic)|IARC Group 2A (2024)
C|PFAS|PFOA is IARC Group 1, PFOS Group 2B
L|Microplastics|Can carry residual monomers such as acrylamide and styrene (IARC 2A)
C|Carbon black|IARC Group 2B (inhaled)
C|Coal tar|IARC Group 1
L|Bleached flour$|Bleached with benzoyl peroxide (can break down into benzene, IARC Group 1) or chlorine (forms chloroform, IARC 2B); not allowed in the EU
L|Benzoyl peroxide|Can break down into benzene (IARC Group 1): shown in acne products stored warm (2024)
C|Benzene|IARC Group 1
C|1,4-Dioxane|IARC Group 2B
C|Ethylene oxide|IARC Group 1
C|Acrylamide|IARC Group 2A
C|Furan|IARC Group 2B
C|Benzo[a]pyrene|IARC Group 1
C|Nitrosamines|IARC Group 2A (NDMA) and 2B (NDELA)
C|3-MCPD|Glycidol IARC 2A; 3-MCPD 2B
C|Aflatoxins|IARC Group 1
C|Phthalates|IARC Group 2B (DEHP, BBP, DINP)
C|Vinyl chloride|IARC Group 1
C|Styrene|IARC Group 2A
C|Acrylonitrile|IARC Group 1 (2024)
C|Trichloroethylene|IARC Group 1
C|Tetrachloroethylene|IARC Group 2A
C|Dichloromethane|IARC Group 2A
C|Chloroform|IARC Group 2B
C|Carbon tetrachloride|IARC Group 2B
C|Naphthalene|IARC Group 2B
C|Chlorinated flame retardants|TCPP: IARC Group 2A (2026)
C|Brominated flame retardants|TBBPA: IARC Group 2A
C|Glyphosate|IARC Group 2A
C|Atrazine|IARC Group 2A (2025)
C|Alachlor|IARC Group 2A (2025)
C|Vinclozolin|IARC Group 2B (2025)
C|Chlorpyrifos|Malathion and diazinon: IARC Group 2A
C|MTBE|IARC Group 2B (2025)
C|Butyraldehyde|IARC Group 2B (2026)
C|Acetaldehyde|IARC Group 2B; Group 1 with alcohol
C|Heavy metals|Arsenic, cadmium, chromium VI, nickel compounds: IARC Group 1; lead 2A
C|Pentachlorophenol|IARC Group 1
C|Silica, crystalline|IARC Group 1 (inhaled)
C|Asbestos|IARC Group 1
L|Potassium sorbate|Cancer association in the NutriNet-Santé cohort (BMJ 2026); observational, criticised by the German agency BfR
L|Sorbic acid|Same preservative family as potassium sorbate: cancer association in the NutriNet-Santé cohort (BMJ 2026); observational
L|Sulphites|Cancer association in the NutriNet-Santé cohort (BMJ 2026); observational. IARC Group 3
L|Erythorbates|Cancer association in the NutriNet-Santé cohort (BMJ 2026); observational
L|Acetate preservatives|Cancer association in the NutriNet-Santé cohort (BMJ 2026); observational, and acetates also occur naturally in food
L|Taurine|Leukaemia cells grew faster with taurine in mice (Nature 2025); it has not been shown to start cancer
C|Alcohol-based flavour extracts$|Made with alcohol: US vanilla extract is at least 35% ethanol, and alcohol is IARC Group 1. The amount per serving is very small.
L|Smoked foods$|Smoking deposits polycyclic aromatic hydrocarbons such as benzo[a]pyrene (IARC Group 1); the EU sets limits for smoked foods.
C|Chinese-style salted fish$|Chinese-style salted fish is IARC Group 1 (nasopharyngeal cancer).
C|Traditional Asian pickled vegetables$|Pickled vegetables (traditional Asian) are IARC Group 2B, based on stomach and oesophageal cancer studies in China, Japan and Korea.
C|Aloe vera$|Whole-leaf aloe vera extract taken by mouth is IARC Group 2B (bowel tumours in rats, NTP 2013).
C|Kava$|Kava extract is IARC Group 2B (liver tumours in mice, NTP 2012).
C|Ginkgo biloba$|Ginkgo biloba extract is IARC Group 2B (liver and thyroid tumours in rodents, NTP 2013).
C|Goldenseal$|Goldenseal root powder is IARC Group 2B (liver tumours in rats, NTP 2010).
C|Betel quid and areca nut$|Areca nut and betel quid are IARC Group 1 (mouth and oesophageal cancer).
L|Essential oils rich in estragole, methyleugenol or safrole$|Concentrated sources of estragole, methyleugenol or safrole, which cause liver tumours in rodents (methyleugenol IARC 2A, safrole 2B).
C|Pulegone and beta-myrcene$|Pulegone and beta-myrcene are IARC Group 2B (2018)
L|Arbutin$|Releases hydroquinone, which caused kidney tumours in rats (NTP); the EU caps arbutin levels.
C|Selenium sulfide$|Selenium sulfide is listed by the US NTP as reasonably anticipated to be a human carcinogen (by mouth in rats).
L|Chlorine bleach (hypochlorite)$|Reacts with organic matter to form chloroform (IARC 2B) and other disinfection by-products; the EU banned chlorine as a flour bleach.
L|2-Butoxyethanol$|Caused liver tumours (haemangiosarcoma) in male mice in an NTP study; IARC Group 3.
L|Fluoride$|An NTP rat study (1990) found equivocal evidence of bone tumours in male rats; IARC Group 3. Strong evidence that it prevents tooth decay.
C|Red 2 (amaranth dye)$|The US banned it in 1976 after rat studies suggested tumours; the EU allows it only in aperitif wines and fish roe.
C|Red 2G$|Converts to aniline (IARC 2A) in the body; the EU suspended it in 2007.
"""

# Whole oils (added here, scored like the extended list's oil groups)
OILS = r"""
56|Coconut oil
60|Refined seed oils
72|High-oleic oils
92|Olive oil
88|Avocado oil
80|Cocoa butter and shea butter
90|Nut and seed oils (cosmetic)
90|Vitamin A (retinol
"""

# On-skin scores: ONLY for substances whose concern depends on the route (see docs/SCORING.md § Route).
# Format: score|key  or  C|key|why / L|key|why
TOPICAL = r"""
92|Coconut oil
90|Refined seed oils
92|Olive oil
92|Cocoa butter and shea butter
55|Sodium lauryl sulfate
88|Zinc oxide
L|Vitamin A (retinol|On skin: sped up skin tumours with UV light in an NTP mouse study (2012)
90|Sugar$
90|Dextrose
90|High-fructose
95|Salt$
92|Sorbitol
92|Maltitol
92|Mannitol
92|Lactitol
92|Erythritol
92|Xylitol
92|Maltodextrin
88|Caffeine
90|Phosphate additives
85|Phosphoric acid
92|Monosodium glutamate
92|Disodium guanylate
95|Added vitamins and minerals
92|Whey
92|Soy protein
92|Plant protein isolates$
92|Milk$
90|Cheese$
90|Cream$
90|Butter and ghee$
92|Plant milks$
90|Green tea extract$
92|Aloe vera$
70|Alcohol (ethanol)$
90|Glycyrrhizin (licorice)$
"""

SCORES = r"""
3|Partially hydrogenated oil
5|Brominated vegetable oil
10|Boric acid
20|Quinoline yellow
20|Carmoisine
20|Ponceau 4R
32|Green S
30|Brilliant black
30|Brown HT
32|Lithol rubine
72|Caramel II (
86|Plain caramel
50|Canthaxanthin
45|Aluminium (colour)
52|Silver / gold leaf
58|Carmine
72|Annatto
92|Curcumin
96|Riboflavin
93|Chlorophyll
85|Beta-carotene
93|Paprika extract
93|Lycopene
86|Apocarotenal
93|Lutein
96|Beetroot red
96|Anthocyanins
96|Saffron
93|Calcium carbonate
88|Iron oxides
45|Neotame
50|Advantame
76|Neohesperidine
84|Steviol glycosides
85|Thaumatin
70|Monk fruit
60|Allulose
64|Sorbitol
58|Maltitol
64|Mannitol
64|Lactitol
52|Erythritol
47|Xylitol
28|High-fructose corn syrup
42|Dextrose
44|Sugar
44|Maltodextrin
55|Calcium sorbate
82|Natamycin
90|Nisin
60|Dimethyl dicarbonate
82|Ethyl lauroyl arginate
62|Propionates
96|Lactic acid
96|Citric acid
96|Malic
96|Tartaric acid
90|Adipic acid
97|Vinegar
98|Ascorbic acid
92|Tocopherols
24|Octyl / dodecyl gallate
58|Calcium disodium EDTA
93|Rosemary extract
60|Monosodium glutamate
62|Disodium guanylate
80|Yeast extract
48|Artificial flavour
70|Natural flavour
58|Caffeine
86|Cellulose$
80|Methylcellulose
64|Ammonium phosphatides
54|DATEM
62|Sodium / calcium stearoyl lactylate
62|PGPR
76|Polyglycerol esters
60|Propylene glycol esters
60|Sorbitan esters
78|Sucrose esters
62|Sucrose acetate isobutyrate
60|Glycerol ester of wood rosin
93|Lecithin
88|Guar gum
88|Xanthan gum
90|Locust bean gum
95|Pectin
93|Agar
88|Gellan gum
92|Gum arabic
88|Tragacanth
74|Konjac
90|Alginate
64|Propylene glycol alginate
78|Modified starch
72|Polydextrose
60|Polyvinylpyrrolidone
78|Polyvinyl alcohol
88|Gelatin
88|Glycerol$
60|Propylene glycol$
34|Phosphoric acid
40|Phosphate additives
34|Sodium aluminium phosphate
50|Aluminium sulphates
80|Ferrocyanides
66|Silicon dioxide
86|Calcium / magnesium silicate
88|Stearic acid
96|Sodium bicarbonate
60|Baking powder$
90|Calcium / magnesium / potassium chloride
88|Hydroxides
90|Sulphate salts
88|Hydrochloric
60|Stannous chloride
90|Gluconates
62|4-Hexylresorcinol
60|Dimethylpolysiloxane
88|Waxes
50|Hydrogenated poly-1-decene
85|L-cysteine
99|Packaging gases
85|Propellants
82|Quillaia
90|Lysozyme
86|Triethyl citrate
78|Benzyl alcohol
78|Salt
90|Potassium iodate
36|Fully hydrogenated
84|Whey
66|Soy protein
62|Refined (enriched) flour
94|Added vitamins and minerals
55|Synthetic isoparaffins
20|Methylisothiazolinone
20|Parabens (long-chain)
50|Parabens (short-chain)
60|Phenoxyethanol
20|Triclocarban
55|Chlorphenesin
50|Iodopropynyl
86|Mild preservatives
34|Homosalate
45|Octinoxate
40|Isoamyl p-methoxycinnamate
55|Octisalate
10|4-Methylbenzylidene camphor
45|PABA
93|Zinc oxide
80|Avobenzone
8|Lilial
15|HICC
60|Fragrance allergens
50|Parfum
55|Diethyl phthalate
2|Mercury compounds
20|p-Phenylenediamine
35|Resorcinol
24|Toluene
30|Triphenyl phosphate
8|TPO
45|HEMA
25|Glyoxylic acid
55|Theophylline
45|Pentetic acid
80|Alpha-hydroxy
50|Hydrogen peroxide
72|Sodium lauryl sulfate
86|Mild surfactants
20|Cyclotetrasiloxane
78|Dimethicone
65|Lanolin
88|Butylene glycol
50|Aluminium salts
42|Coal-tar / D&C dyes
85|Mica
50|Nanomaterials
88|Hydroxyapatite
60|Essential oils (allergen-rich)$
95|Common safe cosmetic bases
8|Bisphenol A
40|Hexane
100|Water$
98|Vegetables$
98|Fruit$
85|Dried fruit$
60|Fruit juice$
95|Whole grains$
64|White rice, pasta and refined grains$
80|Starches (unmodified)$
96|Legumes$
94|Nuts and seeds$
64|Plant protein isolates$
90|Eggs$
88|Milk$
90|Yogurt and kefir$
70|Cheese$
70|Cream$
58|Butter and ghee$
82|Plant milks$
85|Poultry$
88|Fish and seafood$
90|Fish oil and algal oil$
76|Broth and stock$
50|Animal fats$
85|Yeast$
92|Nutritional yeast$
88|Spirulina and chlorella$
96|Herbs and spices$
88|Cinnamon$
86|Mustard and hot sauce$
70|Soy sauce, fish sauce and miso$
82|Western pickles, olives and sauerkraut$
88|Cocoa$
70|Dark chocolate$
46|Sweetened chocolate$
85|Coffee$
92|Tea$
42|Green tea extract$
15|Zinc pyrithione$
35|Benzophenone-1, -2 and -4$
40|Quaternary ammonium disinfectants and conditioners$
60|Camphor$
85|Menthol$
75|Henna$
75|Isopropyl alcohol$
30|Methanol$
55|Optical brighteners$
75|Sodium percarbonate (oxygen bleach)$
55|Ammonia$
92|Urea$
85|Castor oil$
90|Phytic acid$
55|Patent Blue V$
15|Withdrawn synthetic food dyes$
88|Other xanthophyll colours$
80|Gardenia blue and sandalwood$
90|Tannins$
75|Formic acid and formates$
80|Guaiac resin$
40|Anoxomer$
75|Heptonolactone and thiodipropionates$
90|Peptones$
80|Succistearin$
88|Cyclodextrins$
50|Thermally oxidised soy bean oil (E479b)$
80|Methyl glucoside-coconut oil ester$
80|Sodium thiosulphate$
80|Maltol and ethyl maltol$
95|Amino acids (glycine, leucine)$
20|Veterinary antibiotics (delisted E-numbers)$
60|Gum benzoin and rosin esters (E906, E915)$
78|Fatty acid methyl esters and montan waxes$
25|Nitrogen oxides and nitrosyl chloride$
45|Persulfates$
50|Chlorine dioxide$
60|Acetone peroxide and calcium peroxide$
30|CFC propellant (dichlorodifluoromethane)$
70|Alitame$
65|Glycyrrhizin (licorice)$
80|Tagatose$
80|Cholic acid and bile salts$
85|Ethyl acetate$
85|Dietary fibres (inulin, psyllium)$
42|Esterified propoxylated glycerol (EPG)$
62|MCT oil$
82|Collagen peptides$
54|Isomalto-oligosaccharides (IMO)$
86|Creatine$
70|Beta-alanine$
54|L-carnitine$
10|Yohimbe$
34|Bitter orange (synephrine)$
16|Garcinia cambogia$
42|Ashwagandha$
62|BHB salts (exogenous ketones)$
45|Gum base$
"""

def names():
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, 'a.mjs')
        subprocess.run(['npx', 'esbuild', 'src/data/additives.ts', '--bundle', '--platform=node', '--format=esm', f'--outfile={out}', '--log-level=error'], cwd=ROOT, check=True)
        r = subprocess.run(['node', '-e', f"import('{out}').then(m=>console.log(JSON.stringify(m.ADDITIVES.map(a=>a.name))))"], cwd=ROOT, check=True, capture_output=True, text=True)
        return json.loads(r.stdout)

ALL = names()
result = {}
def find(key):
    exact = key.endswith('$'); k = key.rstrip('$')
    hits = [n for n in ALL if (n == k if exact else n.startswith(k))]
    if len(hits) != 1: sys.exit(f'key {key!r} matched {len(hits)} entries: {hits}')
    if hits[0] in result: sys.exit(f'{hits[0]!r} scored twice')
    return hits[0]

for line in ZERO.strip().splitlines():
    lvl, key, why = line.split('|', 2)
    result[find(key)] = [0, 'classified' if lvl == 'C' else 'linked', why]
for line in (SCORES.strip() + '\n' + OILS.strip()).splitlines():
    sc, key = line.split('|', 1)
    assert 1 <= int(sc) <= 100
    result[find(key)] = [int(sc)]
topical = {}
for line in TOPICAL.strip().splitlines():
    parts = line.split('|', 2)
    exact = parts[1].endswith('$'); k = parts[1].rstrip('$')
    hits = [n for n in ALL if (n == k if exact else n.startswith(k))]
    if len(hits) != 1: sys.exit(f'topical key {parts[1]!r} matched {hits}')
    topical[hits[0]] = [0, 'classified' if parts[0] == 'C' else 'linked', parts[2]] if parts[0] in 'CL' else [int(parts[0])]
missing = [n for n in ALL if n not in result]
if missing: sys.exit('no score for: ' + '; '.join(missing))

ts = ['// GENERATED by scripts/build-scores.py — edit the tables there, not this file.',
      "export type CarcLevel = 'classified' | 'linked';",
      'export type ScoreSpec = [number] | [0, CarcLevel, string];',
      '/** [score] or [0, level, why]; optional second spec = on-skin score (route-specific, see docs/SCORING.md). */',
      'export const SCORES: Record<string, [ScoreSpec] | [ScoreSpec, ScoreSpec]> = {']
for n in ALL:
    v = [result[n]] + ([topical[n]] if n in topical else [])
    ts.append(f'  {json.dumps(n, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},')
ts.append('};\n')
(ROOT / 'src' / 'data' / 'scores.ts').write_text('\n'.join(ts))
z = sum(1 for v in result.values() if v[0] == 0)
print(f'{len(ALL)} entries scored: {z} at 0 ({sum(1 for v in result.values() if len(v)>1 and v[1]=="classified")} classified, {sum(1 for v in result.values() if len(v)>1 and v[1]=="linked")} linked), {len(ALL)-z} rated 1-100')
