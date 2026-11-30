import { satteri } from '@astrojs/markdown-satteri';
import type { AstroConfig } from 'astro';
import { describe, expect, it, vi } from 'vitest';
import blocks from '~/integration';
import { responsiveTables } from '~/integration/markdown/responsiveTables';

const setupWith = async (processor: unknown) => {
  const setup = blocks().hooks['astro:config:setup'] as unknown as (
    options: Record<string, unknown>
  ) => Promise<void>;
  await setup({
    config: {
      root: new URL('../fixture/', import.meta.url),
      integrations: [],
      vite: { plugins: [] },
      markdown: { processor },
    } as unknown as AstroConfig,
    logger: { warn: vi.fn(), info: vi.fn() },
    updateConfig: vi.fn(),
    addWatchFile: vi.fn(),
  });
};

describe('integration markdown', () => {
  it("adds the responsive tables plugin after a site's own Sätteri plugins", async () => {
    const own = { name: 'site-plugin' };
    const processor = satteri({ hastPlugins: [own] });
    await setupWith(processor);
    expect(processor.options.hastPlugins).toEqual([own, responsiveTables]);
  });

  it('registers the responsive tables plugin once across repeated setups', async () => {
    const processor = satteri();
    await setupWith(processor);
    await setupWith(processor);
    expect(processor.options.hastPlugins).toEqual([responsiveTables]);
  });

  it('leaves a non-Sätteri processor untouched', async () => {
    const processor = { name: 'unified', options: {}, createRenderer: () => undefined };
    await setupWith(processor);
    expect(processor.options).toEqual({});
  });
});
