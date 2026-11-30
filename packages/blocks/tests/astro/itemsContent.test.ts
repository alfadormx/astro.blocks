import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ItemsContent from '~/components/blocks/composite/ItemsContent.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(ItemsContent, { props });
};

const items = [{ title: 'One' }, { title: 'Two' }];

describe('ItemsContent children render on presence', () => {
  it('renders no headline without headline', async () => {
    const html = await render({ itemsGrid: { items } });

    expect(html).toContain('One');
    expect(html).not.toContain('data-headline');
  });

  it('renders no items grid without itemsGrid', async () => {
    const html = await render({ headline: { title: 'Title' } });

    expect(html).toContain('data-headline');
    expect(html).not.toContain('@container');
  });

  it('renders no items grid when itemsGrid has no items', async () => {
    const html = await render({ headline: { title: 'Title' }, itemsGrid: { columns: 3 } });

    expect(html).toContain('data-headline');
    expect(html).not.toContain('@container');
  });

  it('renders the headline and the items grid when both are set', async () => {
    const html = await render({ headline: { title: 'Title' }, itemsGrid: { items } });

    expect(html).toContain('data-headline');
    expect(html).toContain('@container');
    expect(html).toContain('One');
  });
});
