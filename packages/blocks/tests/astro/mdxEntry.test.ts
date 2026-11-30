import { getContainerRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { describe, expect, it } from 'vitest';
import BlockEntry from './fixtures/blockEntry.mdx';

const render = async () => {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  return container.renderToString(BlockEntry);
};

describe('mdx entry', () => {
  it('renders a block imported into an mdx entry', async () => {
    expect(await render()).toMatch(/<a[^>]*href="\/mdx-proof"[^>]*>[\s\S]*Proof/);
  });

  it('renders the text of a file imported with ?raw', async () => {
    expect(await render()).toContain('mdx-raw-import-proof');
  });

  it('renders fenced code with the data-code hook and both theme variables', async () => {
    const pre = (await render()).match(/<pre[^>]*data-code[^>]*>/)?.[0] ?? '';
    expect(pre).toContain('--shiki-light-bg');
    expect(pre).toContain('--shiki-dark-bg');
    expect(pre).not.toMatch(/[;"]\s*color:/);
  });

  it('wraps a markdown table in a horizontal scroll container', async () => {
    expect(await render()).toMatch(/<div data-table-scroll[^>]*>\s*<table>/);
  });
});
