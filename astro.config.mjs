// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { SITE_URL } from './site.config.mjs';

// `site` and `base` both come from SITE_URL in site.config.mjs; change the address there only.
const url = new URL(SITE_URL);

export default defineConfig({
  site: url.origin,
  base: url.pathname.replace(/\/$/, '') || '/',
  trailingSlash: 'ignore',
  integrations: [react()],
  build: {
    format: 'directory',
  },
  vite: {
    // The Firebase SDK is large but loads only on demand (dynamic import), never
    // with the page, so the default 500 KB chunk warning does not apply to it.
    build: { chunkSizeWarningLimit: 800 },
  },
});
