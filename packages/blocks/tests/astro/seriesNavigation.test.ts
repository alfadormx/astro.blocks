import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import SeriesNavigation from '~/components/blocks/composite/SeriesNavigation.astro';
import { seriesIndex } from '~/integration/collections/pages';
import { safelist } from './fixtures/safelist';

const render = async (props: Record<string, unknown>, path = '/elsewhere') => {
  const container = await AstroContainer.create();
  return container.renderToString(SeriesNavigation, {
    props,
    request: new Request(`http://localhost${path}`),
  });
};

const summaries = (html: string) =>
  [...html.matchAll(/<summary[^>]*>[\s\S]*?<span[^>]*>([^<]+)</g)].map((m) => m[1].trim());
const linkHrefs = (html: string) => [...html.matchAll(/<a[^>]*href="([^"]+)"/g)].map((m) => m[1]);
const currentCount = (html: string) => html.match(/aria-current="page"/g)?.length ?? 0;
const tagWith = (html: string, hook: string) =>
  html.match(new RegExp(`<[a-z]+[^>]*${hook}[^>]*>`))?.[0] ?? '';
const attrOf = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const breadcrumb = (html: string) =>
  html.match(/<nav[^>]*data-series-navigation-breadcrumb[\s\S]*?<\/nav>/)?.[0] ?? '';

const seo = () => seriesIndex('lessons', 'seo', 'en', 'seo/basics/setup');

describe('SeriesNavigation tree', () => {
  it('renders chapters as summaries and parts as links, in order', async () => {
    const html = await render({ index: await seo() });
    expect(summaries(html)).toEqual(['Basics', 'Advanced']);
    expect(linkHrefs(html)).toEqual([
      '/courses/seo/basics/intro',
      '/courses/seo/basics/setup',
      '/courses/seo/advanced/links',
    ]);
  });

  it('marks only the current part with aria-current', async () => {
    const html = await render({ index: await seo(), toggleButton: false });
    expect(currentCount(html)).toBe(1);
    expect(tagWith(html, 'aria-current="page"')).toContain('href="/courses/seo/basics/setup"');
  });

  it("marks nothing when no part is current, even on that part's URL", async () => {
    const index = await seriesIndex('lessons', 'seo', 'en');
    const html = await render({ index }, '/courses/seo/basics/setup');
    expect(currentCount(html)).toBe(0);
  });

  it("renders an implicit chapter's parts without details", async () => {
    const html = await render({ index: await seriesIndex('lessons', 'quick', 'en') });
    expect(linkHrefs(html)).toEqual(['/courses/quick/one', '/courses/quick/two']);
    expect(html).not.toContain('<details');
  });

  it('hides chapters with no parts in the language', async () => {
    const html = await render({ index: await seriesIndex('lessons', 'seo', 'es') });
    expect(summaries(html)).toEqual(['Fundamentos']);
    expect(html).not.toContain('Avanzado');
  });

  it('renders links before the first chapter', async () => {
    const html = await render({
      index: await seo(),
      links: [{ label: 'Resources', href: '#resources' }],
    });
    expect(html.indexOf('#resources')).toBeGreaterThan(-1);
    expect(html.indexOf('#resources')).toBeLessThan(html.indexOf('<summary'));
  });

  it('merges navigationTree over the series default', async () => {
    const html = await render({ index: await seo(), navigationTree: { childrenClass: 'pl-8' } });
    expect(html).toContain('pl-8');
    expect(html).toContain('<details open');
  });
});

describe('SeriesNavigation durations', () => {
  it("shows each part's duration", async () => {
    const html = await render({ index: await seo() });
    for (const duration of ['2 min', '5 min', '10 min']) expect(html).toContain(`>${duration}<`);
    const quick = await render({ index: await seriesIndex('lessons', 'quick', 'en') });
    expect(quick.match(/ min</g)).toHaveLength(1);
    expect(quick).toContain('>1 min<');
  });

  it('shows the duration beside the title, not under it', async () => {
    const html = await render({ index: await seo(), toggleButton: false });
    expect(html.match(/data-button-meta/g)).toHaveLength(3);
    expect(html).not.toMatch(/<span class="[^"]*opacity-90[^"]*">\d+ min</);
  });
});

describe('SeriesNavigation mobile bar', () => {
  it('renders a toggle controlling the panel', async () => {
    const html = await render({ index: await seo() });
    const toggle = tagWith(html, 'data-series-navigation-toggle');
    const panel = tagWith(html, 'data-series-navigation-panel');
    expect(attrOf(toggle, 'aria-controls')).toBe(attrOf(panel, 'id'));
    expect(attrOf(panel, 'id')).toBeTruthy();
    expect(attrOf(toggle, 'aria-expanded')).toBe('true');
  });

  it('renders the breadcrumb with the series link and the current part', async () => {
    const html = await render({
      index: await seo(),
      series: { label: 'SEO', href: '/courses/seo' },
    });
    const crumb = breadcrumb(html);
    expect(crumb.indexOf('href="/courses/seo"')).toBeGreaterThan(-1);
    expect(crumb.indexOf('href="/courses/seo"')).toBeLessThan(crumb.indexOf('Setup'));
    expect(crumb).toMatch(/<li[^>]*aria-current="page"[^>]*>\s*Setup\s*<\/li>/);
    expect(currentCount(html)).toBe(2);
  });

  it('shows only the current part without series', async () => {
    const crumb = breadcrumb(await render({ index: await seo() }));
    expect(crumb).toContain('Setup');
    expect(crumb).not.toContain('<a');
  });

  it('renders no breadcrumb without a series or a current part', async () => {
    const html = await render({ index: await seriesIndex('lessons', 'seo', 'en') });
    expect(html).toContain('data-series-navigation-bar');
    expect(html).not.toContain('data-series-navigation-breadcrumb');
  });

  it('renders no bar with toggleButton false', async () => {
    const html = await render({ index: await seo(), toggleButton: false });
    expect(html).not.toContain('data-series-navigation-bar');
    expect(html).not.toContain('data-breakpoint');
  });

  it.each(['sm', 'md', 'lg', 'xl'])(
    'hides the bar from %s up with a safelisted class',
    async (breakpoint) => {
      const html = await render({ index: await seo(), breakpoint });
      const barClasses = (attrOf(tagWith(html, 'data-series-navigation-bar'), 'class') ?? '').split(
        /\s+/
      );
      expect(barClasses).toContain(`${breakpoint}:hidden`);
      expect(safelist.has(`${breakpoint}:hidden`)).toBe(true);
    }
  );
});

describe('SeriesNavigation sticky', () => {
  it('adds the sticky classes only when sticky', async () => {
    const sticky = await render({ index: await seo(), sticky: true });
    const rootClasses = attrOf(tagWith(sticky, 'data-series-navigation[ >]'), 'class') ?? '';
    expect(rootClasses.split(/\s+/)).toEqual(
      expect.arrayContaining(['sticky', 'top-(--scroll-padding-top,0px)'])
    );
    expect(attrOf(tagWith(sticky, 'data-series-navigation-panel'), 'class')).toContain(
      'overflow-y-auto'
    );

    const plain = await render({ index: await seo() });
    expect(attrOf(tagWith(plain, 'data-series-navigation[ >]'), 'class')).toBeUndefined();
    expect(plain).not.toContain('overflow-y-auto');
    expect(plain).not.toContain('top-(--scroll-padding-top');
  });
});
