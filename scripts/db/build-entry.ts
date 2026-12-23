// Everything the build and test scripts need from the TypeScript side, bundled by lib.mjs.
export * from '../../src/lib/engine/engine';
export { parseLabel } from '../../src/lib/engine/parse';
export { cleanText, editDistance, fold, key } from '../../src/lib/engine/text';
export { core, isNoise } from '../../src/lib/engine/names';
export { dangerOf, resolve } from '../../src/lib/engine/match';
export { FAMILIES, RULES } from '../../src/lib/engine/families';
export { COSMETIC_GROUPS, COSMETIC_RULES } from '../../src/lib/engine/cosmetic';
export { allRatings, carcScore, isTrace, rating } from '../../src/lib/engine/grade';
export { nutriGrade, nutriPoints, pointsToScore, productNutrition, typeOfCategory } from '../../src/lib/engine/nutrition';
export { estimate, looksLikeDrink, producePct, shares, vector } from '../../src/lib/engine/estimate';
export { TIER_OVERRIDE } from '../../src/data/yuka-style';
export { PLAIN } from '../../src/data/plain';
export { CANCER_TAGS, HAZARDS } from '../../src/config/hazards';
export { ADDITIVES } from '../../src/data/additives';
export { sourcesForAdditive, sourcesForFlag } from '../../src/lib/sources';
export { COSMETIC, EVERYDAY, GRADES, PROFILES, gradeOf } from '../../src/config/grading';
