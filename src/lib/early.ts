/**
 * What someone typed or pasted before this part of the page had its script (slow Wi-Fi). React starts from an empty
 * box and would throw it away, so read it once on mount. `sent` is true if they also pressed the button already:
 * the script in Base.astro holds that click back, since the browser would reload the page and lose the text.
 */
export function typedEarly(el: HTMLInputElement | HTMLTextAreaElement | null): { value: string; sent: boolean } {
  const form = el?.form; const sent = form?.dataset.sent === '1';
  if (form) delete form.dataset.sent;
  return { value: el?.value ?? '', sent };
}
