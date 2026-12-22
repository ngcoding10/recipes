/**
 * Authoritative sources behind every ingredient score.
 *
 * Every score the site shows must cite at least one authoritative source: a regulator or agency
 * (IARC/WHO, EFSA, FDA, EU law, the European Commission, California OEHHA, the US NTP, USDA) or a
 * peer-reviewed paper (doi.org). News sites, law-firm blogs, trade sites and Yuka are never shown
 * as the source of a score.
 *
 * Sources are picked by rules, most specific first:
 *   1. keywords in the reason text (IARC group, "NutriNet-Santé", "phosphate", "Red 3", …)
 *   2. the authoritative links already curated for the ingredient page (src/data/source-map.ts,
 *      generated from src/data/ingredient-db.json by scripts/build-source-map.mjs)
 *   3. the European Commission additive database when an E-number is present
 *   4. a category fallback, so nothing scored is ever left without a source.
 *
 * Every URL here is checked live by `npm run check:sources`.
 * This module is imported by client islands: keep it rule-based and compact.
 */
import type { Additive } from '../data/additives';
import type { CarcLevel } from '../data/scores';
import type { DatasetRow } from './label';
import type { IngredientEntry } from './ingredient-db';
import { NAME_SOURCES } from '../data/source-map';

export interface SourceRef { org: string; title: string; url: string }
export type SourceOrg = 'NIH' | 'IARC' | 'WHO' | 'EFSA' | 'FDA' | 'EU' | 'OEHHA' | 'NTP' | 'USDA' | 'Study';

const EFSA_J = 'https://www.efsa.europa.eu/en/efsajournal/pub/';
const ELI = 'https://eur-lex.europa.eu/eli/';
const DOI = 'https://doi.org/';
const CFR = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfcfr/CFRSearch.cfm?fr=';

/** id → [org, short title, url]. Pages render "{org}: {title}", so a title never repeats its org. */
export const REGISTRY: Record<string, [SourceOrg, string, string]> = {
  // IARC / WHO
  iarc: ['IARC', 'Monographs: list of classifications', 'https://monographs.iarc.who.int/list-of-classifications'],
  iarc_talc: ['IARC', 'Monographs Vol. 136: talc and acrylonitrile (2024)', 'https://www.iarc.who.int/news-events/iarc-monographs-evaluate-the-carcinogenicity-of-talc-and-acrylonitrile-iarc-monographs-volume-136'],
  iarc_tcpp: ['IARC', 'Monographs Vol. 141: TCPP, butyraldehyde and cumyl hydroperoxide (2026)', 'https://www.iarc.who.int/news-events/iarc-monographs-evaluation-of-the-carcinogenicity-of-trischloropropyl-phosphate-butyraldehyde-and-cumyl-hydroperoxide/'],
  iarc_meug: ['IARC', 'Q&A on methyleugenol and isoeugenol (2023)', 'https://www.iarc.who.int/wp-content/uploads/2023/07/QA-for-Methyleugenol-and-Isoeugenol.pdf'],
  who_meat: ['WHO', 'Q&A on red and processed meat', 'https://www.who.int/news-room/questions-and-answers/item/cancer-carcinogenicity-of-the-consumption-of-red-meat-and-processed-meat'],
  who_asp: ['WHO', 'Aspartame hazard and risk assessment, with IARC and JECFA (2023)', 'https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released'],
  who_alc: ['WHO', 'Fact sheet: alcohol', 'https://www.who.int/news-room/fact-sheets/detail/alcohol'],
  who_sugar: ['WHO', 'Guideline: sugars intake for adults and children (2015)', 'https://www.who.int/publications/i/item/9789241549028'],
  who_nss: ['WHO', 'Guideline: use of non-sugar sweeteners (2023)', 'https://www.who.int/publications/i/item/9789240073616'],
  who_tfa: ['WHO', 'REPLACE: eliminating industrial trans fat', 'https://www.who.int/teams/nutrition-and-food-safety/replace-trans-fat'],
  who_sfa: ['WHO', 'Guideline: saturated and trans fatty acid intake (2023)', 'https://www.who.int/publications/i/item/9789240073630'],
  who_salt: ['WHO', 'Fact sheet: sodium reduction', 'https://www.who.int/news-room/fact-sheets/detail/sodium-reduction'],
  // OEHHA / NTP
  oehha: ['OEHHA', 'California Proposition 65 list', 'https://oehha.ca.gov/proposition-65/proposition-65-list'],
  oehha_4mei: ['OEHHA', 'Proposition 65: 4-methylimidazole (4-MEI)', 'https://oehha.ca.gov/proposition-65/chemicals/4-methylimidazole'],
  ntp_roc: ['NTP', 'Report on Carcinogens', 'https://ntp.niehs.nih.gov/research/assessments/cancer/roc'],
  ntp_tr: ['NTP', 'Technical Reports (rodent studies)', 'https://ntp.niehs.nih.gov/publications/reports/tr'],
  // FDA
  fda_fas: ['FDA', 'Food Additive Status List', 'https://www.fda.gov/food/food-additives-petitions/food-additive-status-list'],
  fda_cas: ['FDA', 'Color Additive Status List', 'https://www.fda.gov/industry/color-additive-inventories/color-additive-status-list'],
  fda_review: ['FDA', 'Select chemicals in the food supply under review', 'https://www.fda.gov/food/food-chemical-safety/list-select-chemicals-food-supply-under-fda-review'],
  fda_tfa: ['FDA', 'Trans fat', 'https://www.fda.gov/food/food-additives-petitions/trans-fat'],
  fda_red3: ['FDA', 'FD&C Red No. 3 (authorization revoked 2025)', 'https://www.fda.gov/industry/color-additives/fdc-red-no-3'],
  fda_bvo: ['FDA', 'Brominated vegetable oil (authorization revoked 2024)', 'https://www.fda.gov/food/food-additives-petitions/brominated-vegetable-oil-bvo'],
  fda_benzene: ['FDA', 'Q&A on benzene in soft drinks and other beverages', 'https://www.fda.gov/food/environmental-contaminants-food/questions-and-answers-occurrence-benzene-soft-drinks-and-other-beverages'],
  fda_sweet: ['FDA', 'Aspartame and other sweeteners in food', 'https://www.fda.gov/food/food-additives-petitions/aspartame-and-other-sweeteners-food'],
  fda_gras: ['FDA', 'Generally Recognized as Safe (GRAS)', 'https://www.fda.gov/food/food-ingredients-packaging/generally-recognized-safe-gras'],
  fda_additives: ['FDA', 'Food additives and GRAS ingredients: information for consumers', 'https://www.fda.gov/food/food-ingredients-packaging/food-additives-and-gras-ingredients-information-consumers'],
  fda_allergy: ['FDA', 'Food allergies', 'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies'],
  fda_supp: ['FDA', 'Select dietary supplement ingredients', 'https://www.fda.gov/food/dietary-supplements/information-select-dietary-supplement-ingredients-and-other-substances'],
  fda_tianeptine: ['FDA', 'Tianeptine in dietary supplements', 'https://www.fda.gov/food/information-select-dietary-supplement-ingredients-and-other-substances/tianeptine-dietary-supplements'],
  fda_bpo: ['FDA', 'Testing of acne products for benzene and voluntary recalls (2025)', 'https://www.fda.gov/drugs/drug-alerts-and-statements/limited-number-voluntary-recalls-initiated-after-fda-testing-acne-products-benzene-findings-show'],
  fda_triclosan: ['FDA', 'Antibacterial soap: triclosan removed from consumer washes (2016 rule)', 'https://www.fda.gov/consumers/consumer-updates/skip-antibacterial-soap-use-plain-soap-and-water'],
  fda_cosm: ['FDA', 'Prohibited and restricted ingredients in cosmetics', 'https://www.fda.gov/cosmetics/cosmetics-laws-regulations/prohibited-restricted-ingredients-cosmetics'],
  cfr_flav: ['FDA', '21 CFR 101.22: labeling of spices, flavorings and colorings', CFR + '101.22'],
  cfr_fort: ['FDA', '21 CFR 104.20: nutrient fortification policy', CFR + '104.20'],
  cfr_cycl: ['FDA', '21 CFR 189.135: cyclamate prohibited in food', CFR + '189.135'],
  // USDA
  dga: ['USDA', 'Dietary Guidelines for Americans', 'https://www.dietaryguidelines.gov/'],
  // EFSA
  efsa_fa: ['EFSA', 'Food additives', 'https://www.efsa.europa.eu/en/topics/topic/food-additives'],
  efsa_drv: ['EFSA', 'Dietary reference values for nutrients', 'https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values'],
  efsa_caff: ['EFSA', 'Opinion on the safety of caffeine, 2015', EFSA_J + '4102'],
  efsa_phos: ['EFSA', 'Re-evaluation of phosphates (E 338–452), 2019', EFSA_J + '5674'],
  efsa_sulph: ['EFSA', 'Follow-up on sulphites (E 220–228), 2022', EFSA_J + '7594'],
  efsa_mcpd: ['EFSA', '3-MCPD and glycidyl fatty acid esters, 2018 update', EFSA_J + '5083'],
  efsa_tio2: ['EFSA', 'Safety assessment of titanium dioxide (E 171), 2021', EFSA_J + '6585'],
  efsa_smoke: ['EFSA', 'Smoke flavourings (2023 assessments)', 'https://www.efsa.europa.eu/en/topics/topic/smoke-flavourings'],
  efsa_moh: ['EFSA', 'Mineral oil hydrocarbons in food, 2023 update', EFSA_J + '8215'],
  efsa_al: ['EFSA', 'Safety of aluminium from dietary intake, 2008', EFSA_J + '754'],
  efsa_sio2: ['EFSA', 'Re-evaluation of silicon dioxide (E 551), 2018', EFSA_J + '5088'],
  efsa_sio2b: ['EFSA', 'Silicon dioxide (E 551) follow-up, 2024', EFSA_J + '8880'],
  efsa_gtc: ['EFSA', 'Safety of green tea catechins, 2018', EFSA_J + '5239'],
  efsa_nitrite: ['EFSA', 'Re-evaluation of nitrites (E 249–250), 2017', EFSA_J + '4786'],
  efsa_nitrate: ['EFSA', 'Re-evaluation of nitrates (E 251–252), 2017', EFSA_J + '4787'],
  efsa_nitros: ['EFSA', 'N-nitrosamines in food, 2023', EFSA_J + '7884'],
  efsa_prop: ['EFSA', 'Re-evaluation of propionic acid and propionates (E 280–283), 2014', EFSA_J + '3779'],
  efsa_glut: ['EFSA', 'Re-evaluation of glutamates (E 620–625), 2017', EFSA_J + '4910'],
  efsa_carr: ['EFSA', 'Re-evaluation of carrageenan (E 407), 2018', EFSA_J + '5238'],
  efsa_bht: ['EFSA', 'Re-evaluation of BHT (E 321), 2012', EFSA_J + '2588'],
  efsa_asp: ['EFSA', 'Re-evaluation of aspartame (E 951), 2013', EFSA_J + '3496'],
  efsa_eryth: ['EFSA', 'Re-evaluation of erythritol (E 968), 2023', EFSA_J + '8430'],
  efsa_sacch: ['EFSA', 'Re-evaluation of saccharin (E 954), 2024', EFSA_J + '9044'],
  efsa_neot: ['EFSA', 'Re-evaluation of neotame (E 961), 2025', EFSA_J + '9480'],
  efsa_sucr: ['EFSA', 'Re-evaluation of sucralose (E 955), 2026', EFSA_J + '9854'],
  efsa_sucr_pls: ['EFSA', 'Summary: re-evaluation of sucralose (E 955)', 'https://www.efsa.europa.eu/en/plain-language-summary/re-evaluation-sucralose-e-955-food-additive'],
  efsa_acek: ['EFSA', 'Re-evaluation of acesulfame K (E 950)', 'https://www.efsa.europa.eu/en/node/19722'],
  efsa_sweet26: ['EFSA', 'Update on the re-evaluation of sweeteners, July 2026', 'https://www.efsa.europa.eu/sites/default/files/2026-07/Annex%20II_10.1%20Update%20on%20the%20re-evaluation%20of%20sweeteners_%201-2%20July%202026.pdf'],
  // EU law and the European Commission
  ec_db: ['EU', 'Food additives database (European Commission)', 'https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en'],
  ec_flav: ['EU', 'Food flavourings (European Commission)', 'https://food.ec.europa.eu/food-safety/food-improvement-agents/flavourings_en'],
  ec_novel: ['EU', 'Novel food (European Commission)', 'https://food.ec.europa.eu/food-safety/novel-food_en'],
  ec_smoke: ['EU', 'Withdrawal of smoke flavourings (European Commission)', 'https://ec.europa.eu/newsroom/sante/items/827828/en'],
  cosing: ['EU', 'CosIng cosmetic ingredient database (European Commission)', 'https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database_en'],
  sccs: ['EU', 'Scientific Committee on Consumer Safety (SCCS)', 'https://health.ec.europa.eu/scientific-committees/scientific-committee-consumer-safety-sccs_en'],
  eu_1333: ['EU', 'Regulation (EC) 1333/2008 on food additives', ELI + 'reg/2008/1333/oj'],
  eu_1334: ['EU', 'Regulation (EC) 1334/2008 on flavourings', ELI + 'reg/2008/1334/oj'],
  eu_1169: ['EU', 'Regulation (EU) 1169/2011 on food information (labelling)', ELI + 'reg/2011/1169/oj'],
  eu_1223: ['EU', 'Regulation (EC) 1223/2009 on cosmetic products', ELI + 'reg/2009/1223/oj'],
  eu_clp: ['EU', 'Regulation (EC) 1272/2008 on classification and labelling (CLP)', ELI + 'reg/2008/1272/oj'],
  eu_915: ['EU', 'Regulation (EU) 2023/915 on contaminants in food', ELI + 'reg/2023/915/oj'],
  eu_tfa: ['EU', 'Regulation (EU) 2019/649 on trans fat', ELI + 'reg/2019/649/oj'],
  eu_nitrite: ['EU', 'Regulation (EU) 2023/2108 on nitrites and nitrates', ELI + 'reg/2023/2108/oj/eng'],
  eu_tio2: ['EU', 'Regulation (EU) 2022/63 withdrawing titanium dioxide E171', ELI + 'reg/2022/63/oj'],
  eu_smoke: ['EU', 'Implementing Regulation (EU) 2024/2067 on smoke flavourings', ELI + 'reg_impl/2024/2067/oj/eng'],
  eu_ethoxyquin: ['EU', 'Implementing Regulation (EU) 2017/962 suspending ethoxyquin', ELI + 'reg_impl/2017/962/oj'],
  eu_paraben: ['EU', 'Regulation (EU) 358/2014 on parabens in cosmetics', ELI + 'reg/2014/358/oj'],
  eu_hexane: ['EU', 'Directive 2009/32/EC on extraction solvents', ELI + 'dir/2009/32/oj'],
  eu_azo: ['EU', 'Regulation (EU) 232/2012 on colour levels (Southampton colours)', ELI + 'reg/2012/232/oj'],
  eu_al: ['EU', 'Regulation (EU) 380/2012 on aluminium-containing additives', ELI + 'reg/2012/380/oj'],
  eu_sorb: ['EU', 'Regulation (EU) 2018/98 removing calcium sorbate E203', ELI + 'reg/2018/98/oj'],
  eu_annatto: ['EU', 'Regulation (EU) 2020/771 on annatto E160b', ELI + 'reg/2020/771/oj'],
  eu_gtc: ['EU', 'Regulation (EU) 2022/2340 on green tea catechins', ELI + 'reg/2022/2340/oj'],
  eu_ryr: ['EU', 'Regulation (EU) 2022/860 on red yeast rice monacolins', ELI + 'reg/2022/860/oj'],
  eu_adc: ['EU', 'Directive 2004/1/EC suspending azodicarbonamide', ELI + 'dir/2004/1/oj'],
  // Peer-reviewed studies
  d_emul_cancer: ['Study', 'Sellem et al., PLOS Medicine 2024: emulsifiers and cancer (NutriNet-Santé)', DOI + '10.1371/journal.pmed.1004338'],
  d_emul_t2d: ['Study', 'Salame et al., Lancet Diabetes Endocrinol 2024: emulsifiers and type 2 diabetes', DOI + '10.1016/S2213-8587(24)00086-X'],
  d_ns_cancer: ['Study', 'Debras et al., PLOS Medicine 2022: artificial sweeteners and cancer (NutriNet-Santé)', DOI + '10.1371/journal.pmed.1003950'],
  d_ns_cell: ['Study', 'Suez et al., Cell 2022: non-nutritive sweeteners and glucose tolerance', DOI + '10.1016/j.cell.2022.07.016'],
  d_southampton: ['Study', 'McCann et al., Lancet 2007: food additives and hyperactivity (Southampton)', DOI + '10.1016/S0140-6736(07)61306-3'],
  d_emul_mice: ['Study', 'Chassaing et al., Nature 2015: dietary emulsifiers and gut microbiota in mice', DOI + '10.1038/nature14232'],
  d_cmc_human: ['Study', 'Chassaing et al., Gastroenterology 2022: carboxymethylcellulose feeding study', DOI + '10.1053/j.gastro.2021.11.006'],
  d_preserv: ['Study', 'NutriNet-Santé, BMJ 2026: preservatives and cancer', DOI + '10.1136/bmj-2025-084917'],
  d_xylitol: ['Study', 'Witkowski et al., European Heart Journal 2024: xylitol and cardiovascular events', DOI + '10.1093/eurheartj/ehae244'],
  d_taurine: ['Study', 'Sharma et al., Nature 2025: taurine and leukaemia', DOI + '10.1038/s41586-025-09018-7'],
  d_carnitine: ['Study', 'Koeth et al., Nature Medicine 2013: L-carnitine, TMAO and atherosclerosis', DOI + '10.1038/nm.3145'],
  d_neotame: ['Study', 'Shil et al., Frontiers in Nutrition 2024: neotame and gut cells', DOI + '10.3389/fnut.2024.1366409'],
  d_metals: ['Study', 'Bandara et al., Toxicology Reports 2020: heavy metals in protein powders', DOI + '10.1016/j.toxrep.2020.08.001'],
  efsa_allulose: ['EFSA', 'Safety of D-allulose as a novel food, 2025', EFSA_J + '9468'],
  efsa_cbd: ['EFSA', 'Update of the statement on the safety of cannabidiol, 2026', EFSA_J + '9862'],
  efsa_ryr: ['EFSA', 'Safety of monacolins from red yeast rice, 2025', EFSA_J + '9276'],
  cfr_olestra: ['FDA', '21 CFR 172.867: olestra', CFR + '172.867'],
  cfr_quinine: ['FDA', '21 CFR 172.575: quinine', CFR + '172.575'],
  efsa_monk: ['EFSA', 'Safety of monk fruit extract as a food additive, 2019', EFSA_J + '5921'],
  fda_epg: ['FDA', 'GRAS notice response: esterified propoxylated glycerol', 'https://www.fda.gov/media/125929/download'],
  fda_fiber: ['FDA', 'Guidance on dietary fiber', 'https://www.fda.gov/food/constituent-updates/fda-releases-guidance-fiber-and-several-other-key-issues'],
  fda_lead: ['FDA', 'Lead in food and foodwares', 'https://www.fda.gov/food/environmental-contaminants-food/lead-food-and-foodwares'],
  cfr_gum: ['FDA', '21 CFR 172.615: chewing gum base', CFR + '172.615'],
  nih_yohimbe: ['NIH', 'NCCIH: yohimbe', 'https://www.nccih.nih.gov/health/yohimbe'],
  nih_bitter: ['NIH', 'NCCIH: bitter orange', 'https://www.nccih.nih.gov/health/bitter-orange'],
  eu_yohimbe: ['EU', 'Regulation (EU) 2019/650: yohimbe', ELI + 'reg/2019/650/oj'],
  livertox_garc: ['NIH', 'LiverTox: Garcinia cambogia', 'https://www.ncbi.nlm.nih.gov/books/NBK548087/'],
  livertox_ash: ['NIH', 'LiverTox: ashwagandha', 'https://www.ncbi.nlm.nih.gov/books/NBK548536/'],
  d_erythritol: ['Study', 'Witkowski et al., Nature Medicine 2023: erythritol and cardiovascular events', DOI + '10.1038/s41591-023-02223-9'],
  d_red40: ['Study', 'Kwon et al., Nature Communications 2022: Allura Red and colitis in mice', DOI + '10.1038/s41467-022-35309-y'],
  d_phos: ['Study', 'Ritz et al., Dtsch Arztebl Int 2012: phosphate additives in food', DOI + '10.3238/arztebl.2012.0049'],
};

/**
 * Peer-reviewed papers cited on ingredient pages whose publishers (BMJ, NEJM, AHA, ACS, OUP, Science,
 * AACR, Taylor & Francis, PNAS) refuse automated requests with HTTP 403, so the link check cannot
 * confirm them. They are left out of the registry; each affected score keeps a regulator source.
 */
export const UNVERIFIABLE_URLS = [
  DOI + '10.1136/bmj-2023-076058',
  DOI + '10.1136/bmj-2022-071204',
  DOI + '10.1158/0008-5472.CAN-16-1359',
  DOI + '10.1126/scitranslmed.aav0120',
  DOI + '10.1161/CIRCULATIONAHA.114.010236',
  DOI + '10.1093/eurheartj/ehae244',
  DOI + '10.1080/10937404.2023.2213903',
  DOI + '10.1289/EHP13984',
  DOI + '10.1073/pnas.1419119111',
  DOI + '10.1021/acs.chemrestox.0c00461',
  DOI + '10.1056/NEJMoa1800389',
  DOI + '10.1161/CIR.0000000000000510',
  DOI + '10.1056/NEJMc2400528',
];

/** Ingredient-page URLs that are authoritative but spelled differently from the registry. */
export const URL_ALIAS: Record<string, string> = {
  'https://monographs.iarc.who.int/wp-content/uploads/2019/02/List_of_Classifications.pdf': 'iarc',
  'https://oehha.ca.gov/sites/default/files/media/downloads/proposition-65/p65chemicalslist.pdf': 'oehha',
  'https://www.who.int/indonesia/news/detail/14-07-2023-aspartame-hazard-and-risk-assessment-results-released': 'who_asp',
  'https://www.nature.com/articles/s41591-023-02223-9': 'd_erythritol',
  'https://efsa.europa.eu/en/efsajournal/pub/8880': 'efsa_sio2b',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC11483555/': 'efsa_sio2b',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC11565076/': 'efsa_sacch',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC12231243': 'efsa_neot',
  'https://pubmed.ncbi.nlm.nih.gov/41710869/': 'efsa_sucr',
  'https://www.fda.gov/food/dietary-supplement-ingredient-directory/tianeptine-dietary-supplements': 'fda_tianeptine',
  'https://eur-lex.europa.eu/eli/reg/2023/2108/oj/eng': 'eu_nitrite',
};

/** Hosts whose pages may be cited as the source of a score. */
export const ALLOWED_HOSTS = [
  'monographs.iarc.who.int', 'www.iarc.who.int', 'www.who.int', 'oehha.ca.gov', 'ntp.niehs.nih.gov',
  'www.nccih.nih.gov', 'www.ncbi.nlm.nih.gov', 'www.fda.gov', 'www.accessdata.fda.gov', 'www.ecfr.gov', 'www.dietaryguidelines.gov', 'www.usda.gov',
  'www.efsa.europa.eu', 'efsa.europa.eu', 'efsa.onlinelibrary.wiley.com', 'eur-lex.europa.eu',
  'food.ec.europa.eu', 'ec.europa.eu', 'health.ec.europa.eu', 'single-market-economy.ec.europa.eu',
  'doi.org', 'pubmed.ncbi.nlm.nih.gov', 'pmc.ncbi.nlm.nih.gov',
];

let byUrl: Map<string, string> | undefined;
function idForUrl(url: string): string | undefined {
  if (!byUrl) {
    byUrl = new Map(Object.entries(URL_ALIAS));
    for (const [id, r] of Object.entries(REGISTRY)) byUrl.set(r[2], id);
  }
  return byUrl.get(url) ?? byUrl.get(url.replace(/\/$/, '')) ?? byUrl.get(url + '/');
}
export function isAllowedSourceUrl(url: string): boolean {
  const m = /^https:\/\/([^/]+)\//.exec(url + '/');
  return !!m && ALLOWED_HOSTS.includes(m[1]);
}

// ---------------------------------------------------------------------------
// Rules. Tier 0 = specific to the reason; 1 = the classification list the reason names;
// 2 = links curated for the ingredient page; 3 = general rule; 4 = E-number database;
// 5 = category fallback.
type Rule = [RegExp, string, 0 | 1 | 3];
const RULES: Rule[] = [
  // carcinogen classifications
  [/processed meat|red meat|\bbacon\b|salami|hot dog|pepperoni/, 'who_meat', 0],
  [/aspartame(?! relative|-derived)/, 'who_asp', 0],
  [/\btalc\b/, 'iarc_talc', 0],
  [/acrylonitrile/, 'iarc_talc', 0],
  [/tcpp|tris\(?chloropropyl|butyraldehyde|cumyl hydroperoxide/, 'iarc_tcpp', 0],
  [/methyleugenol|methyl eugenol|isoeugenol/, 'iarc_meug', 0],
  [/4-?mei\b|4-methylimidazole|caramel colou?r|caramel (iii|iv)|class iii|ammonia caramel/, 'oehha_4mei', 0],
  [/alcoholic|\bethanol\b|made with alcohol|alcohol is iarc|^alcohol\b/, 'who_alc', 0],
  [/iarc|group [12][ab]?\b|(?<!not )carcinogen/, 'iarc', 1],
  [/report on carcinogens|reasonably anticipated|ntp known|(?:^|; )ntp(?=;|$|\s*\|)/m, 'ntp_roc', 1],
  [/1,4-dioxane|ethylene oxide/, 'ntp_roc', 1],
  [/ntp (?:rat|mouse|stud|tr-|\d{4}|"some)|an ntp|tr-\d{3}|ntp and efsa|ntp 1982/, 'ntp_tr', 0],
  [/prop(osition)? ?65|california prop/, 'oehha', 1],
  // studies
  [/nutrinet.*(2024)|emulsifier.*nutrinet|mono-? and diglycerides.*cohort|carrageenan.*nutrinet/, 'd_emul_cancer', 0],
  [/(acesulfame|sweetener).*nutrinet|nutrinet.*2022/, 'd_ns_cancer', 0],
  [/southampton|hyperactiv|activity and attention/, 'd_southampton', 0],
  [/southampton|hyperactiv|activity and attention|azo dye/, 'eu_azo', 3],
  [/nature 2015|gut mucus|mucus layer/, 'd_emul_mice', 0],
  [/gastroenterology 202|human feeding study/, 'd_cmc_human', 0],
  [/\bpropionates?\b|sci\.? transl/, 'efsa_prop', 0],
  [/(?<!similar to )erythritol|nature medicine 2023/, 'd_erythritol', 0],
  [/bmj 2026/, 'd_preserv', 0], [/xylitol.*(?:heart|clot)|eur heart j 2024/, 'd_xylitol', 0], [/taurine/, 'd_taurine', 0], [/carnitine/, 'd_carnitine', 0], [/neotame.*gut cells|front nutr 2024/, 'd_neotame', 0],
  [/heavy metals in protein/, 'd_metals', 0], [/lead in food/, 'fda_lead', 3], [/allulose/, 'efsa_allulose', 0], [/monk fruit/, 'efsa_monk', 0], [/propoxylated glycerol/, 'fda_epg', 0], [/isomalto-oligosaccharide/, 'fda_fiber', 0], [/gum base/, 'cfr_gum', 0],
  [/yohimb/, 'nih_yohimbe', 0], [/yohimb/, 'eu_yohimbe', 3], [/bitter orange|synephrine/, 'nih_bitter', 0], [/garcinia/, 'livertox_garc', 0], [/ashwagandha/, 'livertox_ash', 0],
  [/cannabidiol|hemp extract/, 'efsa_cbd', 0], [/monacolin/, 'efsa_ryr', 0], [/olestra/, 'cfr_olestra', 0], [/^quinine|quinine \|/, 'cfr_quinine', 0],
  [/sucralose/, 'efsa_sucr', 0],
  [/benzoyl peroxide|acne products/, 'fda_bpo', 0],
  [/allura|red 40|nat\.? commun/, 'd_red40', 0],
  [/triclosan|pnas 2014/, 'fda_triclosan', 0],
  [/deutsches|cola-type phosphate/, 'd_phos', 0],
  // EFSA opinions
  [/(?<!organo)(?<!phenyl )phosphat(?!id)|phosphoric|ammonium phosphatides/, 'efsa_phos', 0],
  [/(?<!caramel.{0,40})(?:sulphit|sulfit)|sulphur dioxide|sulfur dioxide|metabisulph|metabisulf|thiosulphate/, 'efsa_sulph', 0],
  [/glycidyl|3-mcpd|mcpd|acid hydroly|hydroly[sz]ed (vegetable|soy|plant) protein|palm oil|palm kernel/, 'efsa_mcpd', 0],
  [/glycidyl|3-mcpd|mcpd|acid hydroly/, 'eu_915', 3],
  [/titanium dioxide|\be171\b|pearlescent/, 'efsa_tio2', 0],
  [/titanium dioxide|\be171\b/, 'eu_tio2', 3],
  [/smoke flavou?r|liquid smoke|\bsmoke\b|smoked/, 'efsa_smoke', 0],
  [/smoke flavou?r|liquid smoke/, 'ec_smoke', 3],
  [/smoked|benzo\[a\]pyrene|pahs?\b|polycyclic aromatic/, 'eu_915', 3],
  [/mineral oil|moah|paraffin|petrolatum|hydrogenated poly-1-decene/, 'efsa_moh', 0],
  [/alumin(i)?um/, 'efsa_al', 0],
  [/alumin(i)?um.*(leaven|phosphate|sponge)|sodium alumin/, 'eu_al', 3],
  [/silicon dioxide|(?<!amorphous )silica\b(?!, crystalline)|nano-sized fraction|anti-caking agent; efsa/, 'efsa_sio2', 0],
  [/green tea|catechin|egcg/, 'efsa_gtc', 0],
  [/green tea|catechin|egcg/, 'eu_gtc', 3],
  [/nitrite|uncured|celery powder|cultured celery/, 'efsa_nitrite', 0],
  [/nitrate/, 'efsa_nitrate', 0],
  [/nitrosamine|nitrosation|ndma|ndela/, 'efsa_nitros', 0],
  [/nitrite|nitrate/, 'eu_nitrite', 3],
  [/glutamate|\bmsg\b|umami/, 'efsa_glut', 0],
  [/carrageenan|eucheuma|poligeenan/, 'efsa_carr', 0],
  [/\bbht\b|butylated hydroxytoluene/, 'efsa_bht', 0],
  [/\bbha\b|butylated hydroxyanisole/, 'fda_review', 0],
  [/caffeine|guarana|energy-drink|energy drink|(?<!chewed )stimulant|theophylline|yerba|kola nut/, 'efsa_caff', 0],
  [/ethoxyquin|p-phenetidine/, 'eu_ethoxyquin', 0],
  [/paraben/, 'eu_paraben', 0],
  [/hexane|extraction solvent|solvent-extracted|expeller/, 'eu_hexane', 0],
  [/azodicarbonamide|semicarbazide/, 'eu_adc', 0],
  [/calcium sorbate|sorbate salt withdrawn/, 'eu_sorb', 0],
  [/annatto/, 'eu_annatto', 0],
  [/red yeast rice|monacolin/, 'eu_ryr', 0],
  // FDA actions
  [/trans fat|partially hydrogenated|\bpho\b|hydrogenated oils?\b/, 'fda_tfa', 0],
  [/trans fat|partially hydrogenated|\bpho\b/, 'eu_tfa', 3],
  [/trans fat|partially hydrogenated|who replace/, 'who_tfa', 3],
  [/red 3|erythrosine|delaney/, 'fda_red3', 0],
  [/brominated vegetable oil|\bbvo\b/, 'fda_bvo', 0],
  [/benzoate|benzoic|benzene.*(?:vitamin c|drinks|beverage)/, 'fda_benzene', 0],
  [/cyclamate/, 'cfr_cycl', 0],
  [/saccharin|cyclamate|neotame|advantame|acesulfame|aspartame|sucralose|monk fruit|luo han|stevia|steviol/, 'fda_sweet', 3],
  [/saccharin/, 'efsa_sacch', 0],
  [/neotame/, 'efsa_neot', 0],
  [/aspartame/, 'efsa_asp', 3],
  [/acesulfame/, 'efsa_acek', 3],
  [/tianeptine/, 'fda_tianeptine', 0],
  [/fd&c|red 40|yellow [56]|blue [12]\b|green 3|citrus red|orange b|synthetic (fd&c )?dye|synthetic colou?r|unspecified synthetic|coal-tar|d&c dyes|artificial colou?r|azo dye|tartrazine|sunset yellow|benzidine/, 'fda_cas', 3],
  // diet guidance
  [/non-sugar sweetener|nss guideline|plant-derived sweetener|high-intensity sweetener|stevia|steviol|monk fruit|thaumatin|neohesperidine|sweetener; jecfa/, 'who_nss', 3],
  [/added sugar|free sugar|sugars? guideline|\bsyrup|honey|molasses|juice concentrate|fruit juice|sweetened chocolate|\bsugar\.|^sugar\b|^(?:cane|brown|raw|coconut|beet|invert|powdered|icing|turbinado|demerara) sugar/, 'who_sugar', 3],
  [/trans[- ]fat|saturated fat|\bldl\b|hardened fat|fat blend/, 'who_sfa', 3],
  [/^salt\b|sodium on the nutrition|very salty|mostly salt|salt concern|\(sodium\)|who <5 g/, 'who_salt', 3],
  [/dietary guidelines|refined grain|whole grain|refined carbohydrate|glyc(a)?emic|bran and germ|whole (fruit|vegetables)|monounsaturated|omega-3|linoleic/, 'dga', 3],
  [/sugar alcohol|polyol|laxative|sorbitol|maltitol|mannitol|lactitol|isomalt|glycyrrhizin|liquorice|licorice|phenylalanine/, 'eu_1169', 3],
  [/undisclosed|flavou?r substances|natural flavou?r|artificial flavou?r|21 cfr 101\.22/, 'cfr_flav', 3],
  [/flavou?ring|undisclosed (synthetic )?(flavor|composition)/, 'eu_1334', 3],
  [/allerg|anaphyla|hypersensitiv/, 'fda_allergy', 3],
  [/allerg|anaphyla/, 'eu_1169', 3],
  [/fortif|vitamin or mineral|enrichment/, 'cfr_fort', 3],
  [/fortif|vitamin or mineral|upper intake|tolerable upper/, 'efsa_drv', 3],
  [/\bgras\b|generally recognized/, 'fda_gras', 3],
  [/supplement|liver injury|adverse event/, 'fda_supp', 3],
  [/novel food|not authori[sz]ed.*novel/, 'ec_novel', 3],
  // cosmetics and chemicals
  [/sccs|cosmetic|eu annex|annex (ii|iii|iv|v|vi)\b|leave-on|rinse-off/, 'eu_1223', 3],
  [/sccs/, 'sccs', 3],
  [/clp|cmr\b|repr\.? ?1b|toxic to reproduction/, 'eu_clp', 3],
];

/** Category fallback, so every score has at least one source. */
function categoryFallback(cat: string, cosmetic: boolean): string[] {
  const c = cat.toLowerCase();
  if (cosmetic || /uv filter|fragrance|surfactant|silicone|hair|nail|skin|emollient|exfoliant|cosmetic|toothpaste|anti-dandruff|antiperspirant|film former|pigment|chelator|base ingredient|nano|cooling/.test(c)) return ['cosing', 'eu_1223'];
  if (/processed meat|product type|red meat/.test(c)) return ['who_meat'];
  if (/sugar alcohol|polyol|rare sugar|humectant/.test(c)) return ['eu_1169', 'efsa_fa'];
  if (/high-intensity sweetener|^sweetener/.test(c)) return ['who_nss', 'fda_sweet'];
  if (/added sugar|syrup|chocolate|fruit juice/.test(c)) return ['who_sugar'];
  if (/flavou?r enhancer/.test(c)) return ['fda_fas', 'ec_db'];
  if (/flavou?r/.test(c)) return ['cfr_flav', 'eu_1334'];
  if (/colou?r/.test(c)) return ['fda_cas', 'ec_db'];
  if (/vitamin|mineral fortif|fortificant/.test(c)) return ['cfr_fort', 'efsa_drv'];
  if (/stimulant|caffeine/.test(c)) return ['efsa_caff', 'fda_supp'];
  if (/botanical|extract|supplement|algae/.test(c)) return ['fda_supp'];
  if (/solvent|contaminant|pesticide|herbicide|fungicide|insecticide|flame|monomer|plasticiser|packaging|fuel|industrial|mineral (dust|fibre)|disinfect|bleach|laundry|alkali|household/.test(c)) return ['eu_clp', 'iarc'];
  if (/treatment|bleach|oxidis|propellant/.test(c)) return ['fda_fas', 'ec_db'];
  if (/oil|fat|butter|grain|flour|starch|carbohydrate|filler|protein|dairy|egg|meat|poultry|fish|legume|nut|seed|vegetable|fruit|broth|condiment|pickle|cocoa|coffee|tea|yeast|leaven|spice|herb|water|ingredient|fiber|fibre/.test(c)) return ['dga'];
  return ['fda_fas', 'ec_db'];
}

// ---------------------------------------------------------------------------
type Picked = Map<string, number>;
function add(p: Picked, id: string, tier: number) {
  if (!REGISTRY[id]) return;
  const t = p.get(id);
  if (t === undefined || tier < t) p.set(id, tier);
}
function applyRules(p: Picked, text: string) {
  const t = text.toLowerCase();
  for (const [re, id, tier] of RULES) if (re.test(t)) add(p, id, tier);
}
function applyName(p: Picked, name: string | undefined) {
  if (!name) return;
  const ids = NAME_SOURCES[name.toLowerCase()];
  if (ids) for (const id of ids.split(' ')) add(p, id, 2);
}
/** Food-intake sources that do not apply to a cosmetic or household product. */
const FOOD_ONLY = ['fda_allergy', 'eu_1169', 'who_sugar', 'who_salt', 'who_sfa', 'dga', 'cfr_flav', 'eu_1334'];
function finish(p: Picked, cat: string, cosmetic: boolean, eNumber: boolean): SourceRef[] {
  if (cosmetic) for (const id of FOOD_ONLY) p.delete(id);
  if (eNumber) add(p, 'ec_db', 4);
  if (p.size === 0) for (const id of categoryFallback(cat, cosmetic)) add(p, id, 5);
  return [...p.entries()]
    .sort((a, b) => a[1] - b[1])
    .slice(0, 4)
    .map(([id]) => { const [org, title, url] = REGISTRY[id]; return { org, title, url }; });
}

export type SourceBasis = 'specific' | 'e-number' | 'category';
const BASIS = new WeakMap<SourceRef[], SourceBasis>();
/** How a list of sources was chosen: from the reason/ingredient ('specific'), only the E-number database, or the category fallback. */
export function sourceBasis(refs: SourceRef[]): SourceBasis { return BASIS.get(refs) ?? 'specific'; }
function mark(refs: SourceRef[], p: Picked): SourceRef[] {
  const tiers = [...p.values()];
  BASIS.set(refs, tiers.every((t) => t === 5) ? 'category' : tiers.every((t) => t >= 4) ? 'e-number' : 'specific');
  return refs;
}

const isCosmetic = (d: unknown): boolean => {
  const arr = Array.isArray(d) ? d : d ? [d] : [];
  return arr.length > 0 && arr.every((x) => x === 'cosmetic' || x === 'household');
};

/** Sources for a curated scanner entry (src/data/additives.ts). */
export function sourcesForAdditive(a: Additive): SourceRef[] {
  const p: Picked = new Map();
  applyRules(p, [a.name, a.carc?.why ?? '', a.why, a.evidence ?? ''].join(' | '));
  applyName(p, a.name);
  return mark(finish(p, a.cat, isCosmetic(a.domain), !!a.code), p);
}

/** Sources for a row of the extended dataset (public/data/ingredients.json). */
export function sourcesForRow(row: DatasetRow): SourceRef[] {
  const p: Picked = new Map();
  const worst = /^Scored as its worst part: (.+)$/.exec(row.note)?.[1];
  const generic = /^No substance-specific evidence reviewed/.test(row.note);
  applyRules(p, generic ? row.name : `${row.name} | ${worst ?? row.note}`);
  applyName(p, row.name);
  applyName(p, worst);
  return mark(finish(p, row.cat, false, !!row.e), p);
}

/** Sources for an ingredient page (src/data/ingredient-db.json). */
export function sourcesForIngredientEntry(e: IngredientEntry): SourceRef[] {
  const p: Picked = new Map();
  const s = e.scanner;
  applyRules(p, [e.name, e.evidence_note, s?.carcWhy ?? '', s?.why ?? '', s?.evidence ?? ''].join(' | '));
  if (/^(1|2A|2B|3)$/.test(e.iarc_group)) add(p, 'iarc', 1);
  if (/cancer|reproductive|both/.test(e.prop65)) add(p, 'oehha', 1);
  if (/known|reasonably/.test(e.ntp_roc)) add(p, 'ntp_roc', 1);
  for (const u of e.sources) {
    const id = idForUrl(u);
    if (id && id !== 'iarc' && id !== 'oehha' && id !== 'ntp_roc' && id !== 'ec_db' && id !== 'efsa_fa') add(p, id, 2);
  }
  applyName(p, s?.name);
  return mark(finish(p, e.class || e.group || '', false, e.e_numbers.length > 0), p);
}

/** Sources for a product flag ([name, score, 'C'|'L'|'', category, why, page id] in flags.json). */
export function sourcesForFlag(name: string, category: string, why: string): SourceRef[] {
  const p: Picked = new Map();
  applyRules(p, `${name} | ${why}`);
  applyName(p, name);
  return mark(finish(p, category, false, false), p);
}

// ---------------------------------------------------------------------------
// Calm, factual wording for display.

/** Score bands for 1–100, keyed like riskClass(): '0' = 75–100 … '3' = 1–24. */
export const TIER_LABEL: Record<'0' | '1' | '2' | '3', string> = {
  '0': 'Low concern',
  '1': 'Limited concern',
  '2': 'Moderate concern',
  '3': 'Higher concern',
};
export function tierLabel(score: number): string {
  return TIER_LABEL[score >= 75 ? '0' : score >= 50 ? '1' : score >= 25 ? '2' : '3'];
}

/** Short evidence label for a score of 0, e.g. "IARC Group 2B" or "Banned by FDA (2025)". */
export function evidenceLabel(carcLevel: CarcLevel | '' | undefined, why = ''): string {
  const w = why;
  if (carcLevel === 'classified') {
    const fda = /(?:FDA (?:revoked|ban(?:ned)?)|US banned it|Banned in the US|banned (?:in|by) the US)\D{0,40}?((?:19|20)\d\d)/i.exec(w)
      ?? /((?:19|20)\d\d)\D{0,20}Delaney/i.exec(w);
    if (fda || /Delaney/i.test(w)) return fda ? `Banned by FDA (${fda[1]})` : 'Banned by FDA';
    const g = /IARC(?: Group)? (1|2A|2B)\b/i.exec(w) ?? /\bGroup (1|2A|2B)\b/.exec(w);
    if (g) return g[1] === '1' ? 'Classified by IARC (Group 1)' : `IARC Group ${g[1].toUpperCase()}`;
    if (/NTP|Report on Carcinogens|reasonably anticipated/i.test(w)) return 'Listed in the US NTP Report on Carcinogens';
    if (/genotoxic/i.test(w) && /EFSA/.test(w)) return 'EFSA could not rule out effects on DNA (genetic safety)';
    if (/Prop(osition)? ?65/i.test(w)) return 'Listed under California Proposition 65';
    if (/EU (?:CLP|category)|carcinogen \(?(?:1B|2)\)?/i.test(w)) return 'Classified under EU chemical law';
    return 'Classified as a possible carcinogen';
  }
  if (carcLevel === 'linked') {
    if (/cohort|observational|association/i.test(w)) return 'Limited evidence (observational study)';
    if (/contaminant|impurit|can (?:form|carry|contain|break)|forms |releases?|may carry|refining|breaks? down|ethoxylat|nitrosamine/i.test(w)) return 'Limited evidence (trace by-product or contaminant)';
    if (/\brats?\b|mice|mouse|rodent|animal/i.test(w)) return 'Limited evidence (animal studies)';
    return 'Limited evidence (animal or observational studies)';
  }
  return '';
}
