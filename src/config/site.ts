/**
 * Site-wide settings that are not code. The public address lives in /site.config.mjs.
 */

/** Where people can write to the site owner. Shown on the Contact, Privacy and Terms pages.
 *  TODO(owner): replace the placeholder with the real address. */
export const CONTACT_EMAIL = 'CONTACT_EMAIL_TBD';
/** False while CONTACT_EMAIL is still the placeholder: the pages then leave the address out instead of showing it. */
export const HAS_CONTACT_EMAIL = CONTACT_EMAIL.includes('@');

/** Public issue tracker, used for feedback and takedown requests. */
export const FEEDBACK_URL = 'https://github.com/ngcoding10/recipes/issues';
