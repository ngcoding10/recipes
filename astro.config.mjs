// @ts-check
import { rm } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { RECIPES, SITE_URL } from './site.config.mjs';

// `site` and `base` both come from SITE_URL in site.config.mjs; change the address there only.
const url = new URL(SITE_URL);

/** Adds the recipe pages only when RECIPES is on; otherwise leaves their pictures out of the build too. */
const recipes = {
  name: 'recipes-archive',
  hooks: {
    /** @param {{ injectRoute: (r: { pattern: string; entrypoint: string }) => void }} o */
    'astro:config:setup': ({ injectRoute }) => {
      if (RECIPES) for (const [pattern, file] of [['/cook', 'library'], ['/pantry', 'pantry'], ['/new', 'new'], ['/[slug]', 'recipe']]) injectRoute({ pattern, entrypoint: `./src/archive/recipes/${file}.astro` });
    },
    /** @param {{ dir: URL }} o */
    'astro:build:done': async ({ dir }) => { if (!RECIPES) await rm(new URL('images/', dir), { recursive: true, force: true }); },
  },
};

export default defineConfig({
  site: url.origin,
  base: url.pathname.replace(/\/$/, '') || '/',
  trailingSlash: 'ignore',
  integrations: [react(), recipes],
  build: { format: 'directory' },
  vite: {
    // The Firebase SDK is large but loads only on demand (dynamic import), never
    // with the page, so the default 500 KB chunk warning does not apply to it.
    build: { chunkSizeWarningLimit: 800 },
  },
});
