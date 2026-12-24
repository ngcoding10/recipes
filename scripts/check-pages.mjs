/**
 * Checks the built site in dist/ without a browser: dead links and anchors, missing or repeated titles and descriptions, their length,
 * one h1 per page, words per page, and the sitemap. Run after `npm run build`: `npm run check:pages`. Exits 1 when something is wrong.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL } from '../site.config.mjs';

const DIST = fileURLToPath(new URL('../dist', import.meta.url)); const base = new URL(SITE_URL).pathname.replace(/\/$/, '');
const MIN_WORDS = 90; const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'data' && f !== '_astro') walk(p); } else if (f.endsWith('.html')) files.push(p); } })(DIST);
const text = (h) => h.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&(?:#\d+|\w+);/g, "'").replace(/\s+/g, ' ').trim();
const pages = files.map((f) => {
  const html = readFileSync(f, 'utf8'); const one = (re) => html.match(re)?.[1]?.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&') ?? '';
  return { path: f.slice(DIST.length).replace(/index\.html$/, ''), html, title: one(/<title>([^<]*)/), desc: one(/<meta name="description" content="([^"]*)"/), noindex: /<meta name="robots" content="noindex/.test(html), refresh: /http-equiv="refresh"/.test(html), h1: (html.match(/<h1[\s>]/g) ?? []).length, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])), words: text(html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '').split(' ').length };
});
const by = new Map(pages.map((p) => [p.path, p])); const bad = []; const say = (p, m) => bad.push(`${p}: ${m}`);
for (const p of pages) {
  if (p.refresh) continue;
  if (p.h1 !== 1) say(p.path, `${p.h1} h1 headings`);
  for (const m of p.html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1].replace(/&amp;/g, '&'); if (/^(?:https?:|mailto:|data:)/.test(u)) continue;
    const [path, hash] = u.split('#'); const clean = path.split('?')[0];
    const local = clean === '' ? p.path : clean.startsWith(`${base}/`) ? clean.slice(base.length) : clean === base ? '/' : null;
    if (local === null) { say(p.path, `link outside ${base}/: ${u}`); continue; }
    if (!existsSync(join(DIST, decodeURI(local))) || (statSync(join(DIST, decodeURI(local))).isDirectory() && !by.has(local))) { say(p.path, `dead link ${u}`); continue; }
    if (hash && by.has(local) && !by.get(local).ids.has(hash)) say(p.path, `dead anchor ${u}`);
  }
  if (p.noindex) continue;
  if (p.title.length < 15 || p.title.length > 75) say(p.path, `title is ${p.title.length} characters: ${p.title}`);
  if (p.desc.length < 70 || p.desc.length > 160) say(p.path, `description is ${p.desc.length} characters: ${p.desc}`);
  if (p.words < MIN_WORDS) say(p.path, `only ${p.words} words`);
}
const live = pages.filter((p) => !p.noindex && !p.refresh);
for (const k of ['title', 'desc']) { const seen = new Map(); for (const p of live) { if (seen.has(p[k])) say(p.path, `same ${k} as ${seen.get(p[k])}`); seen.set(p[k], p.path); } }
const map = new Set([...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname.slice(base.length)));
for (const p of live) if (!map.has(p.path)) say(p.path, 'not in the sitemap');
for (const u of map) { if (!by.has(u)) say(u, 'in the sitemap but not on the site'); else if (by.get(u).noindex) say(u, 'in the sitemap but marked noindex'); }
const w = live.map((p) => p.words).sort((a, b) => a - b);
console.log(`${pages.length} pages, ${live.length} for search engines. Words: fewest ${w[0]}, middle ${w[w.length >> 1]}, most ${w[w.length - 1]}.`);
if (bad.length) { console.log(`${bad.length} problems:`); for (const b of bad.slice(0, 60)) console.log(`  ${b}`); process.exit(1); }
console.log('No problems found.');
