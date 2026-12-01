import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Team from '~/components/blocks/composite/Team.astro';
import { gridColumnsClass, gridGapClass } from '~/utils/itemsGrid';

const members = [{ title: 'Ana' }, { title: 'Ben' }, { title: 'Cy' }];

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(Team, { props: { members, ...props } });
};

const gridClass = (html: string) => html.match(/<div class="(grid mx-auto[^"]*)"/)?.[1] ?? '';

describe('Team grid', () => {
  it('lays members out in three columns by default', async () => {
    expect(gridClass(await render())).toContain(gridColumnsClass(3, true));
  });

  it('passes itemsGrid to the members grid', async () => {
    const grid = gridClass(
      await render({ itemsGrid: { columns: 2, gap: 'loose', class: 'max-w-3xl' } })
    );

    expect(grid).toContain(gridColumnsClass(2, true));
    expect(grid).toContain(gridGapClass('loose'));
    expect(grid).toContain('max-w-3xl');
  });

  it('spans a lone last member across the row with itemsGrid.fillLastRow', async () => {
    expect(await render({ itemsGrid: { columns: 2, fillLastRow: true } })).toContain(
      'col-span-full'
    );
  });
});
