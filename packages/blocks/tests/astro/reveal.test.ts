import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Hero from '~/components/blocks/composite/Hero.astro';
import ItemsGrid from '~/components/blocks/composite/ItemsGrid.astro';
import ItemsTimeline from '~/components/blocks/composite/ItemsTimeline.astro';
import ItemsTimelineHorizontal from '~/components/blocks/composite/ItemsTimelineHorizontal.astro';
import Testimonials from '~/components/blocks/composite/Testimonials.astro';
import Container from '~/components/blocks/layout/Container.astro';
import Headline from '~/components/blocks/primitives/Headline.astro';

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

const ITEMS = [{ title: 'One' }, { title: 'Two' }];
const OPTIONS = [
  { title: 'One', code: 'one' },
  { title: 'Two', code: 'two' },
];
const TESTIMONIALS = [{ quote: 'Great.', author: { name: 'Ada' } }];

describe('list reveal', () => {
  it.each([
    ['ItemsGrid', ItemsGrid, { items: ITEMS }, /<div class="grid[^"]*"[^>]*>/],
    [
      'ItemsGrid with selection',
      ItemsGrid,
      { items: OPTIONS, selection: { mode: 'single', group: 'g', label: 'Pick one' } },
      /<div[^>]*data-items-grid-selectable[^>]*>/,
    ],
    [
      'ItemsTimeline',
      ItemsTimeline,
      { items: ITEMS },
      /<div class="relative flex flex-col[^"]*"[^>]*>/,
    ],
    [
      'ItemsTimelineHorizontal',
      ItemsTimelineHorizontal,
      { items: ITEMS },
      /<div class="relative flex flex-row[^"]*"[^>]*>/,
    ],
    [
      'Testimonials',
      Testimonials,
      { testimonials: TESTIMONIALS },
      /<div[^>]*data-testimonials[^>]*>/,
    ],
  ] as const)('%s marks its list root for its children', async (_, Component, props, root) => {
    const on = await render(Component, { ...props, reveal: true });
    expect(on.match(root)?.[0]).toContain('data-reveal="items"');
    expect(hooks(on)).toEqual([' data-reveal="items"']);
    expect(on).toContain(RUNTIME);

    const off = await render(Component, props);
    expect(off).not.toContain('data-reveal');
    expect(off).not.toContain('RevealRuntime');
  });

  it('marks the Testimonials carousel as one target', async () => {
    const html = await render(Testimonials, {
      testimonials: [...TESTIMONIALS, ...TESTIMONIALS],
      layout: 'carousel',
      reveal: true,
    });
    expect(html).toMatch(/<div class="@container" data-reveal>/);
    expect(hooks(html)).toEqual([' data-reveal']);
  });
});

const HEADLINE = { tagline: 'Tag', title: 'Title', subtitle: 'Sub' };
const ACTIONS = [{ label: 'Go' }];
const IMAGE = { src: '~/assets/images/hero.jpg', alt: 'Mountains' };

const headlineTag = (html: string) => html.match(/<div[^>]*data-headline[^>]*>/)?.[0] ?? '';
const actionsTag = (html: string) =>
  html.match(/<div class="flex flex-col md:flex-row[^"]*"[^>]*>/)?.[0] ?? '';
const mediaTag = (html: string) => html.match(/<div[^>]*data-hero-media[^>]*>/)?.[0] ?? '';

describe('Headline reveal', () => {
  it('marks its root for tagline, title and subtitle', async () => {
    const html = await render(Headline, { ...HEADLINE, reveal: true });
    expect(headlineTag(html)).toContain('data-reveal="items"');
    expect(html).toContain(RUNTIME);
  });

  it('writes nothing when off', async () => {
    const html = await render(Headline, HEADLINE);
    expect(html).not.toContain('data-reveal');
    expect(html).not.toContain('RevealRuntime');
  });
});

describe('Hero reveal', () => {
  it('centered: hooks the headline parts and the actions row', async () => {
    const html = await render(Hero, { headline: HEADLINE, actions: ACTIONS, reveal: true });
    expect(headlineTag(html)).toContain('data-reveal="items"');
    expect(actionsTag(html)).toMatch(/\sdata-reveal(?=[\s>])/);
    expect(mediaTag(html)).toBe('');
  });

  it('split: also hooks the media column', async () => {
    const html = await render(Hero, {
      layout: 'split',
      image: IMAGE,
      headline: HEADLINE,
      actions: ACTIONS,
      reveal: true,
    });
    expect(headlineTag(html)).toContain('data-reveal="items"');
    expect(actionsTag(html)).toMatch(/\sdata-reveal(?=[\s>])/);
    expect(mediaTag(html)).toMatch(/\sdata-reveal(?=[\s>])/);
  });

  it('lets headline.reveal: false override Hero reveal', async () => {
    const html = await render(Hero, {
      headline: { ...HEADLINE, reveal: false },
      actions: ACTIONS,
      reveal: true,
    });
    expect(headlineTag(html)).not.toContain('data-reveal');
    expect(actionsTag(html)).toMatch(/\sdata-reveal(?=[\s>])/);
  });

  it('keeps container.reveal separate from Hero reveal', async () => {
    const html = await render(Hero, { headline: HEADLINE, container: { reveal: true } });
    expect(hooks(html)).toEqual([' data-reveal']);
    expect(headlineTag(html)).not.toContain('data-reveal');
  });

  it('writes nothing when off', async () => {
    const html = await render(Hero, {
      layout: 'split',
      image: IMAGE,
      headline: HEADLINE,
      actions: ACTIONS,
    });
    expect(html).not.toContain('data-reveal');
    expect(html).not.toContain('RevealRuntime');
  });
});
