/**
 * Google AdSense: ONE config object. While ADSENSE_CLIENT is empty no ad code loads and nothing shows.
 *
 *   ADSENSE_CLIENT  your publisher ID, e.g. 'ca-pub-1234567890123456' (AdSense > Account > Settings)
 *   AD_SLOTS        ad space name -> ad unit ID (AdSense > Ads > By ad unit > Display ads). 'default' is used
 *                   for every space without its own. The spaces: home, ingredient, guide (and recipe-top, recipe-bottom if the recipes come back).
 *                   With no unit IDs at all, the spaces stay empty and Auto ads (switched on in AdSense) place the ads.
 *
 * Setting the ID also publishes ads.txt and the <meta name="google-adsense-account"> tag. Steps: GO-LIVE.md.
 */
export const ADSENSE_CLIENT: string = '';
export const AD_SLOTS: Record<string, string> = {};

/** True for a real publisher ID, so a typo or a leftover placeholder never loads anything. */
export const ADS_ON = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);
