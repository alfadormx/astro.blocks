import { defineConfig } from 'astro/config';
import blocks from '../../src/integration/index.ts';

// Vitest runs Astro's Vite config as a dev server, which reads the content store from
// `.astro/`; `astro sync` writes it to `cacheDir`. Pointing both at one folder lets the
// container specs read the collections `test:astro` syncs first.
export default defineConfig({ cacheDir: './.astro', integrations: [blocks()] });
