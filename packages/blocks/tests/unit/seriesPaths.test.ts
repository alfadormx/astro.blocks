import { describe, expect, it } from 'vitest';
import {
  comparePart,
  filterDrafts,
  filterSeriesDrafts,
  groupChapters,
  linkEntries,
  linkParts,
  parsePartKey,
  type RawEntry,
} from '../../src/integration/collections/paths';

const entry = (id: string, data: Partial<RawEntry['data']> = {}): RawEntry => ({
  id,
  data: { title: id, draft: false, ...data },
});

const codes = ['en', 'es'];

describe.each(['en', 'es'])('in the %s folder', (lang) => {
  const file = (rest: string) => `${lang}/${rest}`;

  describe('parsePartKey', () => {
    it('reads series, chapter and part, keeping the folder and the prefix', () => {
      expect(parsePartKey('seo/01-basics/01-intro', true, file('seo/01-basics/01-intro'))).toEqual({
        series: 'seo',
        chapterFolder: '01-basics',
        chapter: 'basics',
        part: 'intro',
        prefix: 1,
      });
    });

    it('reads a part directly in its series', () => {
      expect(parsePartKey('seo/01-intro', true, file('seo/01-intro'))).toEqual({
        series: 'seo',
        part: 'intro',
        prefix: 1,
      });
    });

    it('leaves an unnumbered part without a prefix', () => {
      expect(parsePartKey('seo/setup', true, file('seo/setup'))).toEqual({
        series: 'seo',
        part: 'setup',
      });
    });

    it('reads a single part without a series', () => {
      expect(parsePartKey('intro', false, file('intro'))).toEqual({ part: 'intro' });
    });

    it('reads a chapter and part without a series', () => {
      expect(parsePartKey('04-segmentation/02-rfm', false, file('04-segmentation/02-rfm'))).toEqual(
        { chapterFolder: '04-segmentation', chapter: 'segmentation', part: 'rfm', prefix: 2 }
      );
    });

    it.each([
      ['seo', true],
      ['seo/a/b/c', true],
      ['a/b/c', false],
    ])('rejects %s (series: %s) as the wrong depth, naming the file', (key, hasSeries) => {
      expect(() => parsePartKey(key, hasSeries, file(key))).toThrow(file(key));
    });

    it('drops a year-like prefix from a dated file name and ranks by it', () => {
      expect(parsePartKey('2024-recap', false, file('2024-recap'))).toEqual({
        part: 'recap',
        prefix: 2024,
      });
    });
  });

  describe('linkParts', () => {
    it('cleans the key, takes the part name as slug and the folder as language', () => {
      const [part] = linkParts([entry(file('seo/01-basics/01-intro'))], 'en', codes, true);
      expect(part).toMatchObject({
        key: 'seo/basics/intro',
        slug: 'intro',
        langCode: lang,
        series: 'seo',
        chapter: 'basics',
        part: 'intro',
      });
    });

    it('gives translations with different prefixes the same key', () => {
      const parts = linkParts(
        [entry('en/seo/01-basics/01-intro'), entry('es/seo/01-basics/02-intro')],
        'en',
        codes,
        true
      );
      expect(parts.map((p) => p.key)).toEqual(['seo/basics/intro', 'seo/basics/intro']);
    });

    it('takes the slug from front matter and keeps the key', () => {
      const [part] = linkParts(
        [entry(file('seo/01-basics/01-intro'), { slug: 'introduccion' })],
        'en',
        codes,
        true
      );
      expect(part).toMatchObject({ slug: 'introduccion', key: 'seo/basics/intro' });
    });

    it('ranks by order over the prefix, by the prefix without order, last with neither', () => {
      const parts = linkParts(
        [entry(file('seo/01-a'), { order: 5 }), entry(file('seo/02-b')), entry(file('seo/c'))],
        'en',
        codes,
        true
      );
      expect(parts.map((p) => p.rank)).toEqual([5, 2, Infinity]);
    });
  });

  describe('comparePart', () => {
    const rank = (ids: [string, Partial<RawEntry['data']>?][]) =>
      linkParts(
        ids.map(([id, data]) => entry(file(id), data)),
        'en',
        codes,
        true
      )
        .sort(comparePart)
        .map((p) => p.part);

    it('puts an order between two prefixes on one number line', () => {
      expect(rank([['seo/02-b'], ['seo/mid', { order: 1.5 }], ['seo/01-a']])).toEqual([
        'a',
        'mid',
        'b',
      ]);
    });

    it('sorts an unranked part last', () => {
      expect(rank([['seo/loose'], ['seo/01-a']])).toEqual(['a', 'loose']);
    });

    it('breaks equal ranks by title', () => {
      expect(
        rank([
          ['seo/01-z', { title: 'Zeta' }],
          ['seo/01-a', { title: 'Alpha' }],
        ])
      ).toEqual(['a', 'z']);
    });
  });

  describe('groupChapters', () => {
    const seriesOf = (chapters: { folder: string; title: string }[]) =>
      linkEntries([entry(file('seo'), { chapters })], 'en', codes)[0];

    it('orders chapters by the chapters list, not by folder prefix', () => {
      const parts = linkParts(
        [entry(file('seo/01-a/01-x')), entry(file('seo/02-b/01-y'))],
        'en',
        codes,
        true
      );
      const chapters = groupChapters(
        parts,
        seriesOf([
          { folder: '02-b', title: 'B' },
          { folder: '01-a', title: 'A' },
        ]),
        'lessons'
      );
      expect(chapters.map((c) => c.folder)).toEqual(['02-b', '01-a']);
    });

    it('gives each chapter its folder, key and title, with parts in rank order', () => {
      const parts = linkParts(
        [entry(file('seo/01-a/02-y')), entry(file('seo/01-a/01-x'))],
        'en',
        codes,
        true
      );
      const [chapter] = groupChapters(parts, seriesOf([{ folder: '01-a', title: 'A' }]), 'lessons');
      expect(chapter).toMatchObject({ folder: '01-a', key: 'a', title: 'A' });
      expect(chapter.parts.map((p) => p.part)).toEqual(['x', 'y']);
    });

    it("includes only parts of the series' key and language", () => {
      const other = lang === 'en' ? 'es' : 'en';
      const parts = linkParts(
        [
          entry(file('seo/01-a/01-x')),
          entry(file('ads/01-a/01-x')),
          entry(`${other}/seo/01-a/01-x`),
        ],
        'en',
        codes,
        true
      );
      const [chapter] = groupChapters(parts, seriesOf([{ folder: '01-a', title: 'A' }]), 'lessons');
      expect(chapter.parts.map((p) => p.entry.id)).toEqual([file('seo/01-a/01-x')]);
    });

    it('puts every part in one implicit chapter when the series lists none', () => {
      const parts = linkParts(
        [entry(file('seo/02-y')), entry(file('seo/01-x'))],
        'en',
        codes,
        true
      );
      const chapters = groupChapters(parts, seriesOf([]), 'lessons');
      expect(chapters).toHaveLength(1);
      expect(Object.keys(chapters[0])).toEqual(['parts']);
      expect(chapters[0].parts.map((p) => p.part)).toEqual(['x', 'y']);
    });
  });
});

describe('filterSeriesDrafts', () => {
  const series = (drafts: { en?: boolean; es?: boolean }) =>
    linkEntries(
      Object.entries(drafts).map(([lang, draft]) => entry(`${lang}/seo`, { draft })),
      'en',
      codes
    );
  const parts = (entries: RawEntry[]) => linkParts(entries, 'en', codes, true);
  const ids = (list: { entry: RawEntry }[]) => list.map((p) => p.entry.id);
  const bothLanguages = [entry('en/seo/01-a'), entry('es/seo/01-a')];

  it("drops a draft series' parts in its language only", () => {
    const kept = filterSeriesDrafts(
      parts(bothLanguages),
      series({ en: true, es: false }),
      'en',
      true
    );
    expect(ids(kept)).toEqual(['es/seo/01-a']);
  });

  it("keeps a draft part's siblings once filterDrafts has dropped it", () => {
    const entries = [entry('en/seo/01-a', { draft: true }), entry('en/seo/02-b')];
    const kept = filterSeriesDrafts(
      parts(filterDrafts(entries, true)),
      series({ en: false }),
      'en',
      true
    );
    expect(ids(kept)).toEqual(['en/seo/02-b']);
  });

  it('keeps every part in dev, even under a draft series', () => {
    const all = parts(bothLanguages);
    expect(filterSeriesDrafts(all, series({ en: true, es: true }), 'en', false)).toBe(all);
  });

  it('falls back to the default-language series when a translation is missing', () => {
    expect(
      ids(filterSeriesDrafts(parts(bothLanguages), series({ en: false }), 'en', true))
    ).toEqual(['en/seo/01-a', 'es/seo/01-a']);
    expect(ids(filterSeriesDrafts(parts(bothLanguages), series({ en: true }), 'en', true))).toEqual(
      []
    );
  });

  it('does not fall back when the same-language series is a draft', () => {
    const kept = filterSeriesDrafts(
      parts([entry('es/seo/01-a')]),
      series({ en: false, es: true }),
      'en',
      true
    );
    expect(kept).toEqual([]);
  });

  it('drops a part whose series is missing in its language and the default', () => {
    expect(filterSeriesDrafts(parts(bothLanguages), [], 'en', true)).toEqual([]);
  });

  it('keeps a part of a collection without series', () => {
    const loose = linkParts([entry('en/01-a')], 'en', codes, false);
    expect(filterSeriesDrafts(loose, series({ en: true }), 'en', true)).toEqual(loose);
  });
});
