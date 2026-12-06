import { describe, expect, it } from 'vitest';
import { collectionPages, getFeatured } from '~/integration/collections/pages';
import type { CollectionListEntry } from '~/types/collectionlist.types';
import { attr, decode, renderPage } from './fixtures/render';
import SeriesListPage from './fixtures/seriesListPage.astro';

const listPage = async (langCode: string, pageNumber: number, extra: object = {}) => {
  const html = await renderPage(SeriesListPage, {
    props: { langCode, collection: 'courses', pageNumber, ...extra },
  });
  return {
    html,
    entries: attr(html, 'entries'),
    page: attr(html, 'page'),
    alternates: attr(html, 'alternates'),
  };
};

type Card = { headline: { title: string } } & Record<string, unknown>;

const eyebrows = (html: string) =>
  [...html.matchAll(/data-entry-card-eyebrow[^>]*>([\s\S]*?)<\/p>/g)].map((m) =>
    decode(m[1]!.trim())
  );

const cards = (html: string) =>
  html.match(/<article[^>]*data-entry-card[\s\S]*?<\/article>/g) ?? [];

describe('series list pages', () => {
  it('gives one path per list page per language', async () => {
    const paths = await collectionPages('courses');
    expect(paths.map(({ params }: { params: object }) => params)).toEqual([
      { lang: undefined, page: undefined },
      { lang: undefined, page: 'page/2' },
      { lang: 'es', page: undefined },
    ]);
  });

  it('renders one SeriesCard per series on page 1, with its title, link, badge and facts', async () => {
    const { html, entries } = await listPage('en', 1);
    expect(cards(html)).toHaveLength(1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      preset: 'series',
      headline: { title: 'Quick tips' },
      href: '/courses/quick',
      badge: { text: 'Free' },
      partCount: 2,
      duration: 60,
    });
    expect(eyebrows(html)).toEqual(['2 parts · 1 min']);
    expect(html).toMatch(/data-entry-card-badge[^>]*>Free</);
    expect(html).toContain('View course');
  });

  it('renders the second page with the pager back to the first', async () => {
    const { html, entries, page } = await listPage('en', 2);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ headline: { title: 'SEO' }, href: '/courses/seo' });
    expect(entries[0]).not.toHaveProperty('badge');
    expect(eyebrows(html)).toEqual(['3 parts · 17 min']);
    expect(page).toEqual({ currentPage: 2, lastPage: 2, url: { prev: '/courses' } });
  });

  it('links page 1 to page 2 in the pager', async () => {
    const { page } = await listPage('en', 1);
    expect(page.url.next).toBe('/courses/page/2');
  });

  it('renders the Spanish list with Spanish facts and slugs', async () => {
    const { html, entries } = await listPage('es', 1);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      headline: { title: 'SEO es' },
      href: '/es/courses/posicionamiento',
    });
    expect(eyebrows(html)).toEqual(['2 partes · 7 min']);
  });

  it('fills list alternates as for posts', async () => {
    expect((await listPage('en', 2)).alternates.hreflang).toEqual({
      en: '/courses/page/2',
      es: '/es/courses',
    });
    expect((await listPage('en', 1)).alternates.hreflang).toEqual({
      en: '/courses',
      es: '/es/courses',
    });
  });

  it('refuses a part collection', async () => {
    await expect(collectionPages('lessons' as never)).rejects.toThrow(
      'which collectionPages does not serve'
    );
  });
});

describe('list sort comparator', () => {
  it('puts free series last, keeping title order within each group', async () => {
    const first = await listPage('en', 1, { freeLast: true });
    const second = await listPage('en', 2, { freeLast: true });
    expect(first.entries.map((e: Card) => e.headline.title)).toEqual(['SEO']);
    expect(second.entries.map((e: Card) => e.headline.title)).toEqual(['Quick tips']);
    expect(first.page.lastPage).toBe(2);
    expect(second.page.lastPage).toBe(2);
  });

  it('leaves the page count and paths unchanged', async () => {
    expect(await collectionPages('courses')).toHaveLength(3);
  });
});

describe('featured series', () => {
  const titles = (entries: CollectionListEntry[]) => entries.map((e) => e.headline.title);

  it('returns featured series with their part count and duration', async () => {
    const featured = await getFeatured('courses', 3, 'en');
    expect(titles(featured)).toEqual(['Quick tips', 'SEO']);
    expect(featured[0]).toMatchObject({ preset: 'series', partCount: 2, duration: 60 });
    expect(featured[1]).toMatchObject({ preset: 'series', partCount: 3, duration: 1020 });
  });

  it('merges the mapper over featured series', async () => {
    const featured = await getFeatured('courses', 3, 'en', {
      card: (d) => ({ badge: d.free ? { text: 'Free' } : undefined }),
    });
    expect(featured[0].badge).toEqual({ text: 'Free' });
    expect(featured[1].badge).toBeUndefined();
  });

  it('filters before taking n', async () => {
    expect(titles(await getFeatured('courses', 1, 'en'))).toEqual(['Quick tips']);
    expect(titles(await getFeatured('courses', 1, 'en', { filter: (d) => !d.free }))).toEqual([
      'SEO',
    ]);
  });

  it('orders featured entries with the comparator', async () => {
    const featured = await getFeatured('courses', 2, 'en', {
      sort: (a, b) => Number(a.free) - Number(b.free),
    });
    expect(titles(featured)).toEqual(['SEO', 'Quick tips']);
  });

  it('refuses a part collection even when nothing is featured', async () => {
    await expect(getFeatured('lessons', 3, 'en')).rejects.toThrow(
      'uses the part preset, which getFeatured does not serve'
    );
  });

  it('refuses a doc collection even when nothing is featured', async () => {
    await expect(getFeatured('guides' as never, 3, 'en')).rejects.toThrow(
      'uses the doc preset, which getFeatured does not serve'
    );
  });
});
