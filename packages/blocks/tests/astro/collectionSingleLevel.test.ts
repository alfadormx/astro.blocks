import { describe, expect, it } from 'vitest';
import {
  collectionIndex,
  findPart,
  partPaths,
  seriesIndex,
  type PartInfo,
} from '~/integration/collections/pages';
import { attr, renderPage, type Component, type RenderOptions } from './fixtures/render';
import SingleLevelPart from './fixtures/singleLevelPart.astro';

const render = async (component: Component, options: RenderOptions = {}) => {
  const html = await renderPage(component, options);
  return {
    entryTitle: attr(html, 'entry-title'),
    metadata: attr(html, 'metadata'),
    alternates: attr(html, 'alternates'),
    part: attr(html, 'part'),
    index: attr(html, 'index'),
    neighbours: attr(html, 'neighbours'),
    layout: attr(html, 'layout'),
  };
};

const ORDER = [
  ['basics', 'setup'],
  ['basics', 'start'],
  ['basics', 'deploy'],
  ['advanced', 'themes'],
  ['advanced', 'links'],
] as const;

const keys = ORDER.map(([chapter, part]) => `${chapter}/${part}`);
const hrefs = keys.map((key) => `/guides/${key}`);
const props = (key: string) => ({ langCode: 'en', collection: 'guides', key });

describe('single-level part collection', () => {
  it('gives one path per part, in config chapter order then order, prefix and title, with no series param', async () => {
    const paths = await partPaths('guides');
    expect(paths).toEqual(
      ORDER.map(([chapter, part]) => ({
        params: { lang: undefined, chapter, part },
        props: props(`${chapter}/${part}`),
      }))
    );
    for (const { params } of paths) expect(params).not.toHaveProperty('series');
  });

  it('hands the partPaths filter parts without a series', async () => {
    const seen: PartInfo<'guides'>[] = [];
    await partPaths('guides', { filter: (p) => (seen.push(p), true) });
    expect(seen.map((p) => p.key)).toEqual(keys);
    for (const info of seen) expect(info).not.toHaveProperty('series');
  });

  it('finds the props partPaths gives the same params', async () => {
    for (const { params, props: expected } of await partPaths('guides')) {
      expect(await findPart('guides', params)).toEqual(expected);
    }
  });

  it.each([{ chapter: 'basics', part: 'nope' }, { part: 'setup' }])(
    'finds no part for %o',
    async (params) => {
      expect(await findPart('guides', params)).toBeUndefined();
    }
  );

  it('indexes chapters from config.yaml, positions across chapters and flags the current part', async () => {
    const index = await seriesIndex('guides', undefined, 'en', 'basics/start');
    expect(
      index.chapters.map((c: { key?: string; title?: string; parts: unknown[] }) => [
        c.key,
        c.title,
        c.parts.length,
      ])
    ).toEqual([
      ['basics', 'Basics', 3],
      ['advanced', 'Advanced', 2],
    ]);
    const parts = index.chapters.flatMap((c) => c.parts);
    expect(parts.map((p) => p.key)).toEqual(keys);
    expect(parts.map((p) => p.position)).toEqual([1, 2, 3, 4, 5]);
    expect(parts.map((p) => p.href)).toEqual(hrefs);
    expect(parts.filter((p) => p.current).map((p) => p.key)).toEqual(['basics/start']);
    expect(index.partCount).toBe(5);
  });

  it('gives an empty index in a language with no parts', async () => {
    expect(await seriesIndex('guides', undefined, 'es')).toEqual({
      chapters: [],
      partCount: 0,
      duration: 0,
    });
  });

  it('refuses seriesIndex with a series key on a part collection without a series', async () => {
    await expect(seriesIndex('guides', 'seo', 'en')).rejects.toThrow(
      'Collection "guides" names no series; seriesIndex takes undefined, not series "seo"'
    );
  });

  it('renders a part with neighbours across chapters', async () => {
    const page = await render(SingleLevelPart, { props: props('basics/deploy') });
    expect(page.entryTitle).toBe('Deploy');
    expect(page.neighbours.prevButton.href).toBe('/guides/basics/start');
    expect(page.neighbours.nextButton.href).toBe('/guides/advanced/themes');
    expect(page.index.partCount).toBe(5);
  });

  it('renders a part with its chapter and no series in part or layout', async () => {
    const page = await render(SingleLevelPart, { props: props('basics/deploy') });
    expect(page.part).toEqual({ position: 3, chapter: { key: 'basics', title: 'Basics' } });
    expect(page.layout).not.toHaveProperty('series');
  });

  it('marks a part as an article', async () => {
    const page = await render(SingleLevelPart, { props: props('basics/deploy') });
    expect(page.metadata.openGraph.type).toBe('article');
  });

  it('points the language toggle to the language home when a part has no translation', async () => {
    const page = await render(SingleLevelPart, { props: props('basics/deploy') });
    expect(page.alternates.hreflang).toEqual({ en: '/guides/basics/deploy' });
    expect(page.alternates.toggle).toEqual({ en: '/guides/basics/deploy', es: '/es' });
  });

  it('lists parts in collectionIndex in tree order, each with its chapter', async () => {
    const entries = await collectionIndex('guides', 'en');
    expect(entries.map((e) => [e.key, e.href, e.chapter])).toEqual(
      ORDER.map(([chapter, part]) => [
        `${chapter}/${part}`,
        `/guides/${chapter}/${part}`,
        { key: chapter, title: chapter === 'basics' ? 'Basics' : 'Advanced' },
      ])
    );
    expect(entries.map((e) => e.data.title)).toEqual([
      'Setup',
      'Start',
      'Deploy',
      'Themes',
      'Links',
    ]);
  });

  it('still refuses a part collection with a series in collectionIndex', async () => {
    await expect(collectionIndex('lessons', 'en')).rejects.toThrow(
      'uses the part preset, which collectionIndex does not serve'
    );
  });
});
