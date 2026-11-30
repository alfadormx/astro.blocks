import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ToggleGroup from '~/components/blocks/primitives/ToggleGroup.astro';
import type { ImageProps } from '~/types/image.types';

const src = '~/assets/images/hero.jpg';

const render = async () => {
  const container = await AstroContainer.create();
  return container.renderToString(ToggleGroup, {
    props: {
      group: 'font',
      label: 'Font',
      appearance: 'cell',
      options: [
        {
          code: 'a',
          label: 'A',
          hideLabel: true,
          image: { src, id: 'option-img' } as ImageProps,
        },
        { code: 'b', label: 'B' },
      ],
      defaultOptionConfig: { image: { src, id: 'layer-img' } as ImageProps },
    },
  });
};

const ids = (html: string) => [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
const images = (html: string) => html.match(/<img\b/g) ?? [];

describe('ToggleGroup option image ids', () => {
  it('renders the option and layer images in both states', async () => {
    expect(images(await render())).toHaveLength(4);
  });

  it('renders each id once when option and layer images carry ids', async () => {
    const html = await render();
    const all = ids(html);
    expect(images(html)).toHaveLength(4);
    expect(new Set(all).size).toBe(all.length);
  });

  it('drops consumer image ids from every option copy', async () => {
    const html = await render();
    const all = ids(html);
    expect(images(html)).toHaveLength(4);
    expect(all).not.toContain('option-img');
    expect(all).not.toContain('layer-img');
  });
});
