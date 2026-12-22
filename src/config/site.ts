/**
 * Site-wide settings that are not code. The public address lives in /site.config.mjs.
 */

/** Where people can write to the site owner. Shown on the Contact, Privacy and Terms pages. */
export const CONTACT_EMAIL = 'nicorgutierrez08@gmail.com';
/** False when CONTACT_EMAIL is not an address: the pages then leave it out instead of showing a placeholder. */
export const HAS_CONTACT_EMAIL = CONTACT_EMAIL.includes('@');

/** Public issue tracker, used for feedback and takedown requests. */
export const FEEDBACK_URL = 'https://github.com/ngcoding10/recipes/issues';
