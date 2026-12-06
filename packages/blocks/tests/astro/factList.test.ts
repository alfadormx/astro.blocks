import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import FactList from '~/components/blocks/composite/FactList.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(FactList, { props });
};

const facts = [
  { icon: { name: 'heroicons:clock' }, label: 'Duration', value: '2 h 30 min' },
  { label: 'Parts', value: 12 },
];

describe('FactList', () => {
  it('renders each fact as a dt/dd pair in a dl', async () => {
    const html = await render({ facts });
    expect(html).toMatch(/<dl[^>]*data-fact-list/);
    expect(html).toMatch(/<dt[^>]*>[\s\S]*?Duration\s*<\/dt>\s*<dd[^>]*>2 h 30 min<\/dd>/);
    expect(html).toMatch(/<dt[^>]*>\s*Parts\s*<\/dt>\s*<dd[^>]*>12<\/dd>/);
  });

  it('renders the icon only for facts that set one, hidden from assistive tech', async () => {
    const html = await render({ facts });
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('names an icon for assistive tech when it has an ariaLabel', async () => {
    const html = await render({
      facts: [{ icon: { name: 'heroicons:clock', ariaLabel: 'Time' }, label: 'D', value: 1 }],
    });
    expect(html).toMatch(/<svg[^>]*aria-label="Time"/);
    expect(html).not.toMatch(/<svg[^>]*aria-hidden/);
  });

  it('renders nothing without facts', async () => {
    expect(await render({ facts: [] })).not.toContain('<dl');
    expect(await render({})).not.toContain('<dl');
  });

  it('lays tiles out with the value above the label', async () => {
    const html = await render({ facts, layout: 'tiles' });
    expect(html).toMatch(/<dl class="[^"]*grid[^"]*"/);
    expect(html).toMatch(/<div class="[^"]*flex-col-reverse[^"]*">\s*<dt/);
  });

  it('merges labelClass, valueClass and class, and passes attributes to the dl', async () => {
    const html = await render({
      facts,
      class: 'mt-8',
      labelClass: 'font-bold',
      valueClass: 'tabular-nums',
      'aria-label': 'Course facts',
    });
    const dl = html.match(/<dl[^>]*>/)?.[0] ?? '';
    expect(dl).toMatch(/class="[^"]*mt-8/);
    expect(dl).toContain('aria-label="Course facts"');
    expect(html).toMatch(/<dt class="[^"]*font-bold/);
    expect(html).toMatch(/<dd class="[^"]*tabular-nums/);
  });

  it('keeps a parent slot name off the dl', async () => {
    expect(await render({ facts, slot: 'before' })).not.toContain('slot=');
  });
});
