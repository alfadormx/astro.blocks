import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import SeriesLayout from '~/components/blocks/composite/SeriesLayout.astro';
import type { SeriesIndex } from '~/types/series.types';

const part = (key: string, title: string, duration: number, position: number) => ({
  key: `seo/${key}`,
  href: `/courses/seo/${key}`,
  title,
  duration,
  position,
  current: false,
});

const seo: SeriesIndex = {
  partCount: 3,
  duration: 1020,
  chapters: [
    {
      key: 'basics',
      title: 'Basics',
      duration: 420,
      parts: [part('basics/intro', 'Intro', 120, 1), part('basics/setup', 'Setup', 300, 2)],
    },
    {
      key: 'advanced',
      title: 'Advanced',
      duration: 600,
      parts: [part('advanced/links', 'Links', 600, 3)],
    },
  ],
};
const empty: SeriesIndex = { chapters: [], partCount: 0, duration: 0 };

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(SeriesLayout, {
    props: {
      headline: { title: 'SEO course', subtitle: 'Rank better' },
      index: seo,
      seriesNavigation: false,
      ...props,
    },
    slots: { default: '<p>Body text</p>' },
  });
};

const factList = (html: string) => html.match(/<dl[^>]*data-series-facts[\s\S]*?<\/dl>/)?.[0] ?? '';
const facts = (html: string) =>
  [...factList(html).matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map(
    (m) => [m[1].trim(), m[2].trim()]
  );
const headings = [
  { depth: 2, slug: 'overview', text: 'Overview' },
  { depth: 3, slug: 'goals', text: 'Goals' },
];
const tocCell = (html: string) =>
  html.match(/<aside[^>]*data-entry-layout-toc[\s\S]*?<\/aside>/)?.[0] ?? '';
const navCell = (html: string) =>
  html.match(/<div[^>]*data-entry-layout-nav[\s\S]*?data-series-navigation-panel/)?.[0] ?? '';
const classesOf = (tag: string) => tag.match(/class="([^"]*)"/)?.[1].split(' ') ?? [];
const tocNav = (html: string) => tocCell(html).match(/<nav[^>]*data-toc[^>]*>/)?.[0] ?? '';
const navRoot = (html: string) =>
  navCell(html).match(/<div[^>]*data-series-navigation(?=[\s>])[^>]*>/)?.[0] ?? '';
const start = (html: string) => html.match(/<div[^>]*data-series-start[\s\S]*?<\/a>/)?.[0] ?? '';

describe('SeriesLayout main column', () => {
  it('renders the title as an h1 and the description as the subtitle', async () => {
    const html = await render();
    expect(html).toMatch(/<h1[^>]*>\s*SEO course\s*<\/h1>/);
    expect(html).toContain('Rank better');
  });

  it('renders the cover with the badge over it', async () => {
    const html = await render({
      image: { src: '~/assets/images/hero.jpg', alt: 'Cover' },
      badge: { text: 'Free' },
    });
    expect(html).toContain('data-entry-cover');
    expect(html).toContain('data-entry-layout-badge');
  });

  it('renders the body inside the typography hook', async () => {
    expect(await render()).toMatch(/data-entry-body[^>]*>\s*<p>Body text<\/p>/);
  });

  it('lists parts and total duration as computed facts', async () => {
    expect(facts(await render())).toEqual([
      ['Parts', '3'],
      ['Duration', '17 min'],
    ]);
  });

  it('renders site facts after the computed ones', async () => {
    expect(facts(await render({ facts: [{ label: 'Level', value: 'Beginner' }] }))).toEqual([
      ['Parts', '3'],
      ['Duration', '17 min'],
      ['Level', 'Beginner'],
    ]);
  });

  it('lets partsLabel and durationLabel replace the computed labels', async () => {
    expect(facts(await render({ partsLabel: 'Lessons', durationLabel: 'Length' }))).toEqual([
      ['Lessons', '3'],
      ['Length', '17 min'],
    ]);
  });

  it('labels the computed facts in Spanish', async () => {
    expect(facts(await render({ langCode: 'es' }))).toEqual([
      ['Partes', '3'],
      ['Duración', '17 min'],
    ]);
  });

  it('applies factList layout and class to the list', async () => {
    const list = factList(await render({ factList: { layout: 'tiles', class: 'x-facts' } }));
    expect(list.match(/<dl[^>]*>/)?.[0]).toContain('x-facts');
    expect(list.match(/<dl[^>]*>/)?.[0]).toContain('grid');
  });

  it('hides the whole list, site facts included, when factList is false', async () => {
    const html = await render({ factList: false, facts: [{ label: 'Level', value: 'Beginner' }] });
    expect(html).not.toContain('data-series-facts');
    expect(html).not.toContain('Beginner');
  });

  it('renders no list for an empty index and no site facts', async () => {
    expect(await render({ index: empty })).not.toContain('data-series-facts');
  });

  it('renders site facts alone for an empty index', async () => {
    expect(
      facts(await render({ index: empty, facts: [{ label: 'Level', value: 'Beginner' }] }))
    ).toEqual([['Level', 'Beginner']]);
  });

  it('links Start to the first part', async () => {
    const link = start(await render());
    expect(link).toContain('href="/courses/seo/basics/intro"');
    expect(link).toContain('Start');
  });

  it('lets startButton change the label but not the href', async () => {
    const link = start(await render({ startButton: { label: 'Begin', href: '/x' } as never }));
    expect(link).toContain('href="/courses/seo/basics/intro"');
    expect(link).toContain('Begin');
  });

  it('renders no Start link when startButton is false', async () => {
    expect(await render({ startButton: false })).not.toContain('data-series-start');
  });

  it('renders no Start link when the index has no parts', async () => {
    expect(await render({ index: empty })).not.toContain('data-series-start');
  });

  it('places facts, then Start, then the body', async () => {
    const html = await render();
    expect(html.indexOf('data-series-facts')).toBeLessThan(html.indexOf('data-series-start'));
    expect(html.indexOf('data-series-start')).toBeLessThan(html.indexOf('data-entry-body'));
  });
});

describe('SeriesLayout sidebars', () => {
  it('lists in-range headings in a sticky Toc in the end cell', async () => {
    const html = await render({ headings });
    expect(tocCell(html)).toContain('href="#overview"');
    expect(classesOf(tocNav(html))).toContain('sticky');
  });

  it('titles the Toc in the layout language', async () => {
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

  it('lets toc depths decide the end cell', async () => {
    const html = await render({
      headings: [{ depth: 4, slug: 'deep', text: 'Deep' }],
      toc: { maxDepth: 4 },
    });
    expect(tocCell(html)).toContain('href="#deep"');
  });

  it('lets the toc instance switch sticky off', async () => {
    const html = await render({ headings, toc: { sticky: false } });
    expect(tocNav(html)).not.toBe('');
    expect(classesOf(tocNav(html))).not.toContain('sticky');
  });

  it('shows the series navigation, sticky, in the start cell', async () => {
    const html = await render({ seriesNavigation: undefined });
    expect(navCell(html)).toContain('data-series-navigation');
    expect(classesOf(navRoot(html))).toContain('sticky');
    expect(html).not.toContain('aria-current="page"');
  });

  it('renders no start cell when seriesNavigation is false', async () => {
    expect(await render({ seriesNavigation: false })).not.toContain('data-entry-layout-nav');
  });

  it('renders no start cell for an empty index', async () => {
    expect(await render({ index: empty, seriesNavigation: undefined })).not.toContain(
      'data-entry-layout-nav'
    );
  });

  it('lets the seriesNavigation instance switch sticky off', async () => {
    const html = await render({ seriesNavigation: { sticky: false } });
    expect(navRoot(html)).not.toBe('');
    expect(classesOf(navRoot(html))).not.toContain('sticky');
  });
});
