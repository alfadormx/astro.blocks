import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Container from '~/components/blocks/layout/Container.astro';

const RUNTIME = 'RevealRuntime.astro?astro&type=script';

type Renderable = Parameters<AstroContainer['renderToString']>[0];

const render = async (Component: Renderable, props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Component, { props });
};

const hooks = (html: string) => html.match(/\sdata-reveal(?:="[^"]*")?(?=[\s>])/g) ?? [];
const contentBox = (html: string) => html.match(/<div class="[^"]*\bz-1\b[^"]*"[^>]*>/)?.[0] ?? '';

describe('Container reveal', () => {
  it('marks the content box, not the outer element', async () => {
    const html = await render(Container, { reveal: true });
    expect(contentBox(html)).toMatch(/\sdata-reveal(?=[\s>])/);
    expect(html).not.toMatch(/<section[^>]*data-reveal/);
    expect(hooks(html)).toEqual([' data-reveal']);
  });

  it('renders the runtime ahead of the box', async () => {
    const html = await render(Container, { reveal: true });
    expect(html).toContain(RUNTIME);
    expect(html.indexOf('data-reveal-ready')).toBeGreaterThan(-1);
    expect(html.indexOf('data-reveal-ready')).toBeLessThan(html.indexOf('<section'));
  });

  it.each([{}, { reveal: false }])('writes no hook and no runtime for %o', async (props) => {
    const html = await render(Container, props);
    expect(html).not.toContain('data-reveal');
    expect(html).not.toContain('RevealRuntime');
  });
});
