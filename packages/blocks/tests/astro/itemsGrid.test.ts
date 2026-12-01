import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ItemsGrid from '~/components/blocks/composite/ItemsGrid.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(ItemsGrid, { props });
};

const linkHrefs = (html: string) =>
  [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]);

const defaultItemConfig = {
  actions: [
    { label: 'Layer one', href: '#layer-one' },
    { label: 'Layer two', href: '#layer-two' },
  ],
};

describe('ItemsGrid layer actions', () => {
  it("renders only an item's own actions over a longer layer list", async () => {
    const html = await render({
      defaultItemConfig,
      items: [{ title: 'Own', actions: [{ label: 'Own', href: '#own' }] }],
    });
    expect(linkHrefs(html)).toEqual(['#own']);
  });

  it('gives the layer list to an item without actions', async () => {
    const html = await render({ defaultItemConfig, items: [{ title: 'Plain' }] });
    expect(linkHrefs(html)).toEqual(['#layer-one', '#layer-two']);
  });

  it('clears the layer list for an item with empty actions', async () => {
    const html = await render({ defaultItemConfig, items: [{ title: 'None', actions: [] }] });
    expect(linkHrefs(html)).toEqual([]);
  });
});
