import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Badge from '~/components/blocks/primitives/Badge.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Badge, { props });
};

const classesOf = (html: string) =>
  (html.match(/class="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter(Boolean).sort();

const SOLID = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'warning', 'error'];

describe('Badge', () => {
  it('renders the text in a span with the badge hook and its intent', async () => {
    const html = await render({ text: 'Free', intent: 'success' });
    expect(html).toMatch(/<span[^>]*data-badge[^>]*>Free<\/span>/);
    expect(html).toContain('data-intent="success"');
  });

  it('defaults to the neutral outline pill', async () => {
    const html = await render({ text: 'Past' });
    expect(html).toContain('data-intent="neutral"');
    expect(classesOf(html)).toEqual(
      'rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-emphasis'
        .split(' ')
        .sort()
    );
  });

  it.each(SOLID)('fills a %s badge with text picked for contrast', async (intent) => {
    const classes = classesOf(await render({ text: 'New', intent }));
    expect(classes).toEqual(
      expect.arrayContaining([`bg-${intent}`, `border-${intent}`, `text-on-${intent}`])
    );
    expect(classes).not.toContain('text-emphasis');
  });

  it('merges class last and passes other attributes to the root', async () => {
    const html = await render({ text: 'New', class: 'uppercase', 'data-x': '', id: 'b1' });
    expect(classesOf(html)).toContain('uppercase');
    expect(html).toMatch(/<span[^>]*data-x[^>]*>/);
    expect(html).toContain('id="b1"');
  });

  it('keeps a parent slot name off the span', async () => {
    expect(await render({ text: 'New', slot: 'before' })).not.toContain('slot=');
  });
});
