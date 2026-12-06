import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import PartLayout from '~/components/blocks/composite/PartLayout.astro';
import PartGate from './fixtures/partGate.astro';
import type { SeriesIndex } from '~/types/series.types';

const part = (
  key: string,
  title: string,
  duration: number | undefined,
  position: number,
  current = false
) => ({
  key: `seo/${key}`,
  href: `/courses/seo/${key}`,
  title,
  duration,
  position,
  current,
});

const seo: SeriesIndex = {
  partCount: 3,
  duration: 1020,
  chapters: [
    {
      key: 'basics',
      title: 'Basics',
      duration: 420,
      parts: [part('basics/intro', 'Intro', 120, 1), part('basics/setup', 'Setup', 300, 2, true)],
    },
    {
      key: 'advanced',
      title: 'Advanced',
      duration: 600,
      parts: [part('advanced/links', 'Links', 600, 3)],
    },
  ],
};
const single: SeriesIndex = {
  partCount: 1,
  duration: 0,
  chapters: [{ duration: 0, parts: [part('only', 'Only', undefined, 1, true)] }],
};
const series = { label: 'SEO course', href: '/courses/seo' };
const video = {
  source: {
    provider: 'html5',
    sources: [{ src: '/videos/setup.mp4', type: 'video/mp4' }],
    tracks: [{ kind: 'captions', label: 'English', srcLang: 'en', src: '/videos/setup.en.vtt' }],
  },
};

const render = async (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(PartLayout, {
    props: {
      headline: { title: 'Setup', subtitle: 'Setup lesson' },
      index: seo,
      series,
      seriesNavigation: false,
      ...props,
    },
    slots: { default: '<p>Body text</p>', ...slots },
  });
};

// Quote-aware: Pager classes keep their `>` unescaped.
const attrs = '(?:[^>"]|"[^"]*")*';
const pagers = (html: string) => html.match(/<nav[^>]*data-pager[\s\S]*?<\/nav>/g) ?? [];
const pagerStarts = (html: string) =>
  [...html.matchAll(/<nav[^>]*data-pager/g)].map((m) => m.index);
const pagerHref = (pager: string, which: 'prev' | 'next') =>
  pager
    .match(new RegExp(`<a${attrs}data-pager-link="${which}"${attrs}>`))?.[0]
    .match(/href="([^"]*)"/)?.[1];
const seriesLink = (html: string) => html.match(/<a[^>]*data-part-series[\s\S]*?<\/a>/)?.[0] ?? '';
const headings = [
  { depth: 2, slug: 'tools', text: 'Tools' },
  { depth: 3, slug: 'editor', text: 'Editor' },
];
const tocCell = (html: string) =>
  html.match(/<aside[^>]*data-entry-layout-toc[\s\S]*?<\/aside>/)?.[0] ?? '';
const navCell = (html: string) =>
  html.match(/<div[^>]*data-entry-layout-nav[\s\S]*?<article/)?.[0] ?? '';
const classesOf = (tag: string) => tag.match(/class="([^"]*)"/)?.[1].split(' ') ?? [];
const tagWith = (html: string, hook: string) =>
  html.match(new RegExp(`<[a-z]+[^>]*${hook}(?=[\\s>=])[^>]*>`))?.[0] ?? '';
const currentLink = (html: string) => html.match(/<a[^>]*aria-current="page"[^>]*>/)?.[0] ?? '';
const breadcrumb = (html: string) =>
  html.match(/<[a-z]+[^>]*data-series-navigation-breadcrumb[\s\S]*?<\/nav>/)?.[0] ?? '';

describe('PartLayout main column', () => {
  it('renders the title as an h1 and the description as the subtitle', async () => {
    const html = await render();
    expect(html).toMatch(/<h1[^>]*>\s*Setup\s*<\/h1>/);
    expect(html).toContain('Setup lesson');
  });

  it('renders the body inside the typography hook', async () => {
    expect(await render()).toMatch(/data-entry-body[^>]*>\s*<p>Body text<\/p>/);
  });

  it('renders the cover with the badge over it', async () => {
    const html = await render({
      image: { src: '~/assets/images/hero.jpg', alt: 'Cover' },
      badge: { text: 'Free' },
    });
    expect(html).toContain('data-entry-cover');
    expect(html).toContain('data-entry-layout-badge');
  });

  it('links the series in the meta row', async () => {
    const html = await render();
    const link = seriesLink(html);
    expect(link).toContain('href="/courses/seo"');
    expect(link).toContain('SEO course');
    const at = html.indexOf('data-part-series');
    expect(html.indexOf('data-entry-meta')).toBeLessThan(at);
    expect(at).toBeLessThan(html.indexOf('</header>'));
  });

  it('lets seriesButton change the label but not the href', async () => {
    const link = seriesLink(
      await render({ seriesButton: { label: 'All lessons', href: '/x' } as never })
    );
    expect(link).toContain('href="/courses/seo"');
    expect(link).toContain('All lessons');
  });

  it('renders no series link when seriesButton is false', async () => {
    expect(await render({ seriesButton: false })).not.toContain('data-part-series');
  });

  it('renders no series link without series', async () => {
    expect(await render({ series: undefined })).not.toContain('data-part-series');
  });

  it("shows the current part's duration in the meta row", async () => {
    expect(await render()).toMatch(/data-part-duration[^>]*>\s*5 min\s*</);
  });

  it('renders no duration item when the current part has none', async () => {
    expect(await render({ index: single })).not.toContain('data-part-duration');
  });

  it('renders no meta row with neither series nor duration', async () => {
    expect(await render({ index: single, series: undefined })).not.toContain('data-entry-meta');
  });

  it('renders the video with its tracks after the top pager and before the body', async () => {
    const html = await render({ video });
    expect(html).toContain('data-video-provider="html5"');
    const tracks = html.match(/<track[^>]*>/g) ?? [];
    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toContain('src="/videos/setup.en.vtt"');
    expect(html.indexOf('data-pager')).toBeLessThan(html.indexOf('data-video-provider'));
    expect(html.indexOf('data-video-provider')).toBeLessThan(html.indexOf('data-entry-body'));
  });

  it('renders no video without video', async () => {
    expect(await render()).not.toContain('data-video-provider');
  });

  it('renders a pager before and after the body, linking the neighbours', async () => {
    const html = await render({ tags: ['seo'] });
    const found = pagers(html);
    expect(found).toHaveLength(2);
    for (const pager of found) {
      expect(pagerHref(pager, 'prev')).toBe('/courses/seo/basics/intro');
      expect(pagerHref(pager, 'next')).toBe('/courses/seo/advanced/links');
      expect(pager).toContain('Intro');
      expect(pager).toContain('Links');
    }
    const [top, bottom] = pagerStarts(html);
    const body = html.indexOf('data-entry-body');
    expect(top).toBeLessThan(body);
    expect(bottom).toBeGreaterThan(body);
    expect(bottom).toBeLessThan(html.indexOf('data-entry-layout-tags'));
  });

  it('drops the top pager when topPager is false', async () => {
    const html = await render({ topPager: false });
    const starts = pagerStarts(html);
    expect(starts).toHaveLength(1);
    expect(starts[0]).toBeGreaterThan(html.indexOf('data-entry-body'));
  });

  it('drops the bottom pager when bottomPager is false', async () => {
    const html = await render({ bottomPager: false });
    const starts = pagerStarts(html);
    expect(starts).toHaveLength(1);
    expect(starts[0]).toBeLessThan(html.indexOf('data-entry-body'));
  });

  it('labels each pager with its own ariaLabel', async () => {
    const found = pagers(
      await render({
        topPager: { ariaLabel: 'Lesson pages, top' },
        bottomPager: { ariaLabel: 'Lesson pages, bottom' },
      })
    );
    expect(found[0]).toContain('aria-label="Lesson pages, top"');
    expect(found[1]).toContain('aria-label="Lesson pages, bottom"');
  });

  it("lets each pager instance style its own nav but not its links' targets", async () => {
    const found = pagers(await render({ topPager: { class: 'x-top' } }));
    expect(found[0]).toContain('x-top');
    expect(found[1]).not.toContain('x-top');
    for (const pager of found) {
      expect(pagerHref(pager, 'prev')).toBe('/courses/seo/basics/intro');
      expect(pagerHref(pager, 'next')).toBe('/courses/seo/advanced/links');
    }
  });

  it('renders no pager on a single-part series', async () => {
    expect(await render({ index: single })).not.toContain('data-pager');
  });
});

describe('PartLayout sidebars', () => {
  it('lists in-range headings in a sticky Toc in the end cell', async () => {
    const toc = tocCell(await render({ headings }));
    expect(toc).toContain('href="#tools"');
    expect(toc).toContain('data-toc');
    expect(classesOf(tagWith(toc, 'data-toc'))).toContain('sticky');
  });

  it('titles the Toc "On this page", and "En esta página" in Spanish', async () => {
    expect(tocCell(await render({ headings }))).toContain('On this page');
    expect(tocCell(await render({ headings, langCode: 'es' }))).toContain('En esta página');
  });

  it('renders no end cell when toc is false', async () => {
    expect(await render({ headings, toc: false })).not.toContain('data-entry-layout-toc');
  });

  it('renders no end cell when no heading is within the Toc depths', async () => {
    expect(await render({ headings: [{ depth: 5, slug: 'x', text: 'X' }] })).not.toContain(
      'data-entry-layout-toc'
    );
  });

  it('renders no end cell without headings', async () => {
    expect(await render()).not.toContain('data-entry-layout-toc');
  });

  it('lets the toc instance switch sticky off', async () => {
    const toc = tocCell(await render({ headings, toc: { sticky: false } }));
    expect(toc).toContain('data-toc');
    expect(classesOf(tagWith(toc, 'data-toc'))).not.toContain('sticky');
  });

  it('shows the series navigation, sticky, in the start cell with the current part marked', async () => {
    const nav = navCell(await render({ seriesNavigation: undefined }));
    expect(nav).toContain('data-series-navigation');
    expect(classesOf(tagWith(nav, 'data-series-navigation'))).toContain('sticky');
    expect(currentLink(nav)).toContain('href="/courses/seo/basics/setup"');
  });

  it('shows the series in the navigation breadcrumb', async () => {
    const crumb = breadcrumb(navCell(await render({ seriesNavigation: undefined })));
    expect(crumb).toContain('href="/courses/seo"');
    expect(crumb).toContain('SEO course');
  });

  it('lets the seriesNavigation instance override the breadcrumb series and sticky', async () => {
    const html = await render({
      seriesNavigation: { series: { label: 'Other', href: '/other' }, sticky: false },
    });
    const nav = navCell(html);
    expect(breadcrumb(nav)).toContain('href="/other"');
    expect(classesOf(tagWith(nav, 'data-series-navigation'))).not.toContain('sticky');
    expect(seriesLink(html)).toContain('href="/courses/seo"');
  });

  it('renders no start cell when seriesNavigation is false', async () => {
    expect(await render()).not.toContain('data-entry-layout-nav');
  });

  it('renders no start cell for an empty index', async () => {
    expect(
      await render({
        index: { chapters: [], partCount: 0, duration: 0 },
        seriesNavigation: undefined,
      })
    ).not.toContain('data-entry-layout-nav');
  });
});

describe('PartLayout locked slot', () => {
  const locked = { locked: '<div data-paywall>Subscribe to read</div>' };
  const gatedProps = { video, headings, seriesNavigation: undefined, tags: ['seo'] };
  const secret = { default: '<p>Secret body</p>' };

  it('renders the locked slot bare between the pagers', async () => {
    const html = await render(gatedProps, { ...secret, ...locked });
    const [top, bottom] = pagerStarts(html);
    const at = html.indexOf('data-paywall');
    expect(at).toBeGreaterThan(-1);
    expect(top).toBeLessThan(at);
    expect(bottom).toBeGreaterThan(at);
    expect(html).not.toContain('class="prose');
  });

  it('leaves out the body, its wrapper and the video when locked is filled, even when the page passes both', async () => {
    const html = await render(gatedProps, { ...secret, ...locked });
    expect(html).not.toContain('Secret body');
    expect(html).not.toContain('data-entry-body');
    expect(html).not.toContain('data-video-provider');
    expect(html).not.toContain('<track');
  });

  it('drops the Toc when locked is filled', async () => {
    const html = await render(gatedProps, { ...secret, ...locked });
    expect(html).not.toContain('data-entry-layout-toc');
    expect(html).not.toContain('href="#tools"');
  });

  it('keeps the headline, meta row, both pagers and the navigation when locked is filled', async () => {
    const html = await render(gatedProps, { ...secret, ...locked });
    expect(html).toContain('<h1');
    expect(html).toContain('data-part-series');
    expect(html).toContain('data-part-duration');
    expect(pagers(html)).toHaveLength(2);
    expect(currentLink(navCell(html))).toContain('href="/courses/seo/basics/setup"');
    expect(html).toContain('data-entry-layout-tags');
  });

  it('renders the body and video when locked is empty', async () => {
    const html = await render(gatedProps, secret);
    expect(html).toContain('Secret body');
    expect(html).toContain('data-video-provider');
  });
});

describe('PartLayout locked slot written behind a condition', () => {
  const renderGate = async (canRead: boolean) => {
    const container = await AstroContainer.create();
    return container.renderToString(PartGate, { props: { canRead } });
  };

  it('renders the body in its wrapper when the locked expression renders nothing', async () => {
    const html = await renderGate(true);
    expect(html).toMatch(/data-entry-body[^>]*>\s*<p>Readable body<\/p>/);
    expect(html).not.toContain('data-paywall');
  });

  it('renders the paywall and no body wrapper when the locked expression renders', async () => {
    const html = await renderGate(false);
    expect(html).toContain('data-paywall');
    expect(html).not.toContain('Readable body');
    expect(html).not.toContain('data-entry-body');
  });
});
