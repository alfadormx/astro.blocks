// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import blocks from '@alfadormx/blocks/integration';

/**
 * Vercel Web Analytics and Speed Insights on every docs page without a tag in the
 * library Layout, which other sites share and must not depend on @vercel/*.
 * @type {import('astro').AstroIntegration}
 */
const vercelInsights = {
  name: 'vercel-insights',
  hooks: {
    'astro:config:setup': ({ command, injectScript }) => {
      if (command !== 'build') return;
      injectScript(
        'page',
        `import { inject } from '@vercel/analytics'; inject({ framework: 'astro' });
import { injectSpeedInsights } from '@vercel/speed-insights'; injectSpeedInsights({ framework: 'astro' });`
      );
    },
  },
};

// https://astro.build/config
export default defineConfig({
  adapter: vercel(),
  redirects: {
    '/documentation/Composing': '/documentation/guides/Composing',
    '/documentation/Collections': '/documentation/guides/Collections',
  },
  integrations: [
    blocks({ config: './src/config.yaml', css: './src/styles/global.css' }),
    vercelInsights,
  ],
});
