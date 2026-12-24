/** Page titles and descriptions, kept to the length search results show. */
export const DESC_MAX = 158;
/** Whole sentences up to `max` characters; if even the first is longer, cut at a word. `more` is added when there is room. */
export function fit(text: string, more = '', max = DESC_MAX): string {
  const t = text.replace(/\s+/g, ' ').trim(); let out = '';
  for (const s of t.match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) ?? [t]) { if ((out + s).trim().length > max) break; out += s; }
  out = out.trim();
  if (out.length < 60 && t.length > max) out = t.slice(0, max - 1).replace(/[\s,;:(]+\S*$/, '') + '…';
  if (out && !/[.!?…]$/.test(out)) out += '.';
  return more && out.length + more.length < max ? `${out} ${more}` : out;
}
/** The first title that fits in a search result, with the site's name after it. A very long name is cut. */
export function pageTitle(...options: string[]) {
  const t = options.find((o) => o.length <= 50) ?? options[options.length - 1];
  return `${t.length > 60 ? t.slice(0, 57).replace(/[\s(,-]+\S*$/, '') + '…' : t} | The Pantry`;
}
