import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
/** Bundle the engine (TypeScript) and import it. */
export async function loadLib() {
  const out = join(mkdtempSync(join(tmpdir(), 'engine-')), 'lib.mjs');
  execFileSync('npx', ['--no-install', 'esbuild', 'scripts/db/build-entry.ts', '--bundle', '--platform=node', '--format=esm', `--outfile=${out}`, '--log-level=error'], { cwd: ROOT });
  return import(out);
}
/** The shipped engine, loaded the way the site loads it. */
export async function loadEngine(L) {
  const e = new L.Engine(readJson('public/data/db/core.json'));
  e.model = readJson('public/data/db/model.json');
  e.addCosmetics(readJson('public/data/db/cosmetics.json'));
  e.synonyms = new Map(Object.entries(readJson('data/db/translations.json').map));
  return e;
}
