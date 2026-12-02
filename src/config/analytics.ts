/**
 * Analytics and error monitoring: ONE config object. Leave a value empty ('') and nothing for
 * that service is loaded at all. Both load only after the page has finished loading and the
 * browser is idle, so they never slow the first paint.
 *
 *   GA_ID       Google Analytics 4 measurement ID, e.g. 'G-XXXXXXXXXX'
 *   SENTRY_DSN  Sentry project DSN, e.g. 'https://abc123@o0.ingest.sentry.io/0'
 *
 * Google Consent Mode v2 is set before GA loads: ad and analytics storage default to 'denied'
 * for visitors in the EEA, the UK and Switzerland, until a consent message (for example the one
 * AdSense provides) grants it.
 */
export const ANALYTICS = {
  GA_ID: '',
  SENTRY_DSN: '',
  /** Sentry browser bundle version (from browser.sentry-cdn.com). */
  SENTRY_VERSION: '8.55.0',
};
