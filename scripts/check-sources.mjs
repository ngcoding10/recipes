// Checks that every ingredient score on the site cites an authoritative source, and that every
// source link is live.
//   node scripts/check-sources.mjs              → coverage + live link check (exit 1 on failure)
//   node scripts/check-sources.mjs --offline    → coverage only
//   node scripts/check-sources.mjs --verbose    → also list how each note was sourced
//
// Coverage: every curated scanner entry, every extended-dataset row (reported per distinct
// (category, note) pair), every ingredient page and every distinct product flag gets 1–4 sources,
// all from the registry in src/lib/sources.ts and all on an allowed host.
// Links: every registry URL is fetched (browser User-Agent, redirects followed). HTTP 200 is
// required. Hosts that refuse scripts are checked another way: EUR-Lex documents against the EU
// Publications Office, journal articles against the DOI register. 403 is otherwise accepted only
// from EFSA and its Wiley journal host.
import { readFileSync, mkdtempSync } from 'node:fs';
import { execFileSync, execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OFFLINE = process.argv.includes('--offline');
const VERBOSE = process.argv.includes('--verbose');
const tmp = mkdtempSync(join(tmpdir(), 'check-sources-'));
const bundle = (src, out) => execFileSync('npx', ['--no-install', 'esbuild', src, '--bundle', '--platform=node', '--format=esm', `--outfile=${tmp}/${out}`, '--log-level=error'], { cwd: ROOT });
bundle('src/lib/sources.ts', 's.mjs');
bundle('src/lib/label.ts', 'l.mjs');
bundle('src/data/additives.ts', 'a.mjs');
const S = await import(`${tmp}/s.mjs`);
const { buildDataset } = await import(`${tmp}/l.mjs`);
const { ADDITIVES } = await import(`${tmp}/a.mjs`);

const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const registryUrls = new Set(Object.values(S.REGISTRY).map((r) => r[2]));
const problems = [];
const tally = {};
const BANNED = /toxic|poison|dangerous|cancer link/i;

function check(kind, label, refs) {
  const t = (tally[kind] ??= { total: 0, specific: 0, 'e-number': 0, category: 0 });
  t.total++;
  t[S.sourceBasis(refs)]++;
  if (!Array.isArray(refs) || refs.length < 1 || refs.length > 4) problems.push(`${kind} "${label}": ${refs?.length ?? 0} sources`);
  for (const r of refs) {
    if (!registryUrls.has(r.url)) problems.push(`${kind} "${label}": URL not in registry: ${r.url}`);
    if (!S.isAllowedSourceUrl(r.url)) problems.push(`${kind} "${label}": host not allowed: ${r.url}`);
    if (!r.title || !r.org) problems.push(`${kind} "${label}": missing title/org`);
  }
  return refs;
}

// 1. curated scanner entries
const carcReasons = new Map();
for (const a of ADDITIVES) {
  check('curated', a.name, S.sourcesForAdditive(a));
  if (a.carc) carcReasons.set(a.carc.why, a.carc.level);
  if (a.topical?.carc) carcReasons.set(a.topical.carc.why, a.topical.carc.level);
}

// 2. extended dataset: every row must be sourced; report per (cat, note) pair and per note
const ds = buildDataset(read('public/data/ingredients.json'));
const pairs = new Map();
let rowFail = 0;
for (const row of ds.rows) {
  const refs = S.sourcesForRow(row);
  if (!refs.length) rowFail++;
  const k = `${row.cat}\u0000${row.note}`;
  if (!pairs.has(k)) pairs.set(k, { row, refs });
  if (row.carc) carcReasons.set(row.carc.why, row.carc.level);
}
if (rowFail) problems.push(`dataset: ${rowFail} rows without sources`);
for (const { row, refs } of pairs.values()) check('dataset pair', `${row.cat} / ${row.note}`, refs);
const noteBasis = new Map();
for (const { row, refs } of pairs.values()) {
  const b = S.sourceBasis(refs);
  const prev = noteBasis.get(row.note);
  if (!prev || prev === 'category' || (prev === 'e-number' && b === 'specific')) noteBasis.set(row.note, b);
}
const noteTally = { total: noteBasis.size, specific: 0, 'e-number': 0, category: 0 };
for (const b of noteBasis.values()) noteTally[b]++;

// 3. ingredient pages
for (const e of read('src/data/ingredient-db.json')) {
  check('ingredient page', e.name, S.sourcesForIngredientEntry(e));
  if (e.scanner?.carc) carcReasons.set(e.scanner.carcWhy, e.scanner.carc);
}

// 4. product flags
const flags = new Map();
for (const f of read('public/data/flags.json')) flags.set(`${f[0]}\u0000${f[3]}\u0000${f[4]}`, f);
for (const f of flags.values()) {
  check('flag', f[0], S.sourcesForFlag(f[0], f[3], f[4]));
  if (f[2]) carcReasons.set(f[4], f[2] === 'C' ? 'classified' : 'linked');
}

// 5. wording
const labels = new Map();
for (const [why, level] of carcReasons) {
  const l = S.evidenceLabel(level, why);
  labels.set(l, (labels.get(l) ?? 0) + 1);
  if (!l) problems.push(`evidenceLabel empty for ${level}: ${why}`);
  if (BANNED.test(l)) problems.push(`evidenceLabel uses banned wording: "${l}"`);
}
for (const l of Object.values(S.TIER_LABEL)) if (BANNED.test(l)) problems.push(`TIER_LABEL uses banned wording: "${l}"`);

console.log('Coverage (specific = from the reason or the ingredient page; e-number = EC database only; category = fallback)');
for (const [k, t] of Object.entries(tally)) console.log(`  ${k.padEnd(16)} ${String(t.total).padStart(5)}  specific ${t.specific}  e-number ${t['e-number']}  category ${t.category}`);
console.log(`  ${'dataset notes'.padEnd(16)} ${String(noteTally.total).padStart(5)}  specific ${noteTally.specific}  e-number ${noteTally['e-number']}  category ${noteTally.category}`);
console.log(`  dataset rows     ${ds.rows.length}, all sourced: ${rowFail === 0}`);
console.log('\nEvidence labels for zero scores:');
for (const [l, n] of [...labels].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${l}`);
if (VERBOSE) {
  console.log('\nDataset notes:');
  for (const [n, b] of noteBasis) console.log(`  ${b.padEnd(9)} ${n}`);
}

// 6. live links
if (!OFFLINE) {
  const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
  const BOT_BLOCKERS = /^(www\.)?efsa\.europa\.eu$|^efsa\.onlinelibrary\.wiley\.com$|^onlinelibrary\.wiley\.com$/;
  const fetchStatus = (url, accept = 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8') => new Promise((resolve) => {
    execFile('curl', ['-s', '-o', '/dev/null', '-L', '--max-redirs', '10', '--max-time', '45', '-A', UA,
      '-H', `Accept: ${accept}`, '-H', 'Accept-Language: en',
      '-w', '%{http_code} %{url_effective}', url], (err, stdout) => {
      const [code, final] = (stdout || '000 ').split(' ');
      resolve({ url, code: Number(code), final: final || url });
    });
  });
  /** For pages that answer scripts with a robot check: does the official register know this document? */
  const registered = async (url) => {
    const eli = url.match(/eur-lex\.europa\.eu\/eli\/(reg|dir|dec|reg_impl|reg_del)\/(\d{4})\/(\d+)\//);
    const api = eli ? `https://publications.europa.eu/resource/celex/3${eli[2]}${eli[1].startsWith('reg') ? 'R' : eli[1] === 'dir' ? 'L' : 'D'}${eli[3].padStart(4, '0')}` : url.startsWith('https://doi.org/') ? url.replace('doi.org/', 'doi.org/api/handles/') : null;
    return api ? (await fetchStatus(api, eli ? 'application/rdf+xml' : 'application/json')).code === 200 : false;
  };
  const ids = Object.keys(S.REGISTRY);
  const results = [];
  const queue = [...ids];
  const attempt = async (url) => {
    let r = await fetchStatus(url);
    for (let i = 0; i < 2 && r.code !== 200 && r.code !== 404; i++) r = await fetchStatus(url);
    return r;
  };
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const id = queue.shift();
      results.push({ id, ...(await attempt(S.REGISTRY[id][2])) });
    }
  }));
  console.log('\nRegistry links:');
  for (const id of ids) {
    const r = results.find((x) => x.id === id);
    const host = new URL(r.final).host;
    const blocked = /unblock\.federalregister\.gov|captcha/i.test(r.final);
    const viaRegister = !blocked && (r.code === 202 || r.code === 403) && !BOT_BLOCKERS.test(host) && (await registered(r.url));
    const ok = !blocked && (r.code === 200 || viaRegister || (r.code === 403 && BOT_BLOCKERS.test(host)));
    console.log(`  ${ok ? (viaRegister ? 'reg' : 'ok ') : 'BAD'} ${r.code} ${id.padEnd(14)} ${r.url}${r.final !== r.url ? `  → ${r.final}` : ''}`);
    if (!ok) problems.push(`link ${id}: HTTP ${r.code} ${r.url}${blocked ? ' (bot-block page)' : ''}`);
  }
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('\nAll scores sourced' + (OFFLINE ? ' (links not checked: --offline).' : '; all links live.'));
