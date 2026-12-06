import { describe, expect, it } from 'vitest';
import {
  buildSeriesTree,
  eachPart,
  filterDrafts,
  filterSeriesDrafts,
  linkEntries,
  linkParts,
  partAlternates,
  partNeighbours,
  partSegments,
  partUrl,
  pathOfParams,
  resolvePart,
  seriesIndexOf,
  type RawEntry,
} from '../../src/integration/collections/paths';

const entry = (id: string, data: Partial<RawEntry['data']> = {}): RawEntry => ({
  id,
  data: { title: id, draft: false, ...data },
});

const codes = ['en', 'es'];
const langs = [
  { code: 'en', basePath: '/' },
  { code: 'es', basePath: '/es' },
];

const chapters = (...titles: string[]) =>
  titles.map((title, i) => ({ folder: `0${i + 1}-${['basics', 'advanced'][i]}`, title }));

const rawSeries = [
  entry('en/seo', { chapters: chapters('Basics', 'Advanced') }),
  entry('es/seo', { slug: 'posicionamiento', chapters: chapters('Fundamentos', 'Avanzado') }),
  entry('en/quick'),
];

const rawParts = [
  entry('en/seo/01-basics/01-intro', { title: 'Intro', duration: 120 }),
  entry('en/seo/01-basics/02-setup', { title: 'Setup', duration: 300 }),
  entry('en/seo/02-advanced/01-links', { title: 'Links', duration: 600 }),
  entry('es/seo/01-basics/01-intro', { title: 'Introducción', duration: 120 }),
  entry('es/seo/01-basics/02-setup', { title: 'Configuración', slug: 'configuracion' }),
  entry('en/quick/01-one', { title: 'One', duration: 60 }),
  entry('en/quick/02-two', { title: 'Two' }),
];

const series = (raw = rawSeries) => linkEntries(raw, 'en', codes);
const parts = (raw = rawParts) => linkParts(raw, 'en', codes, true);
const tree = ({ raw = rawParts, owners = rawSeries, chapterSegment = true } = {}) =>
  buildSeriesTree(parts(raw), series(owners), codes, 'en', chapterSegment, 'lessons');

const located = (t: ReturnType<typeof tree>, key: string, lang: string) =>
  eachPart(t).find(({ part }) => part.key === key && part.langCode === lang)!;

describe('partSegments and partUrl', () => {
  it('puts the chapter between series and part', () => {
    expect(partUrl('/', '/courses', partSegments('seo', 'basics', 'intro', true), false)).toBe(
      '/courses/seo/basics/intro'
    );
  });

  it('drops the chapter when chapterSegment is off', () => {
    expect(partUrl('/', '/courses', partSegments('seo', 'basics', 'intro', false), false)).toBe(
      '/courses/seo/intro'
    );
  });

  it('uses the language prefix and the translated slugs', () => {
    const { part } = located(tree(), 'seo/basics/setup', 'es');
    expect(partUrl('/es', '/courses', part.segments, false)).toBe(
      '/es/courses/posicionamiento/basics/configuracion'
    );
  });

  it('puts no chapter segment in a series without chapters, even with chapterSegment on', () => {
    expect(located(tree(), 'quick/one', 'en').part.segments).toEqual(['quick', 'one']);
  });

  it('adds a trailing slash when asked', () => {
    expect(partUrl('/', '/courses', ['seo', 'intro'], true)).toBe('/courses/seo/intro/');
  });
});

describe('buildSeriesTree', () => {
  it('keeps chapter list order with positions continuous across chapters', () => {
    const seo = tree().find((s) => s.key === 'seo' && s.langCode === 'en')!;
    expect(seo.chapters.map((c) => c.title)).toEqual(['Basics', 'Advanced']);
    expect(seo.chapters.flatMap((c) => c.parts.map((p) => [p.part, p.position]))).toEqual([
      ['intro', 1],
      ['setup', 2],
      ['links', 3],
    ]);
  });

  it('numbers a language over its own parts, with no gap for an untranslated one', () => {
    const seo = tree().find((s) => s.key === 'seo' && s.langCode === 'es')!;
    expect(seo.chapters.flatMap((c) => c.parts.map((p) => p.position))).toEqual([1, 2]);
  });

  it('leaves out chapters with no parts in that language', () => {
    const seo = tree().find((s) => s.key === 'seo' && s.langCode === 'es')!;
    expect(seo.chapters.map((c) => c.title)).toEqual(['Fundamentos']);
  });

  it("uses the default language's series for a language the series is not written in", () => {
    const t = tree({ owners: rawSeries.filter((s) => s.id !== 'es/seo') });
    const { series: owner, chapter, part } = located(t, 'seo/basics/setup', 'es');
    expect(owner.series.langCode).toBe('en');
    expect(chapter.title).toBe('Basics');
    expect(part.segments).toEqual(['seo', 'basics', 'configuracion']);
  });

  it('throws on two parts sharing a URL, naming both', () => {
    const raw = [entry('en/seo/01-basics/01-intro'), entry('en/seo/02-advanced/01-intro')];
    expect(() => tree({ raw, chapterSegment: false })).toThrow(
      /parts "seo\/basics\/intro" and "seo\/advanced\/intro" share the URL \/seo\/intro in en/
    );
  });
});

describe('resolvePart', () => {
  it('finds a part from named params', () => {
    expect(
      resolvePart(tree(), langs, 'en', { series: 'seo', chapter: 'basics', part: 'intro' })?.part
        .key
    ).toBe('seo/basics/intro');
  });

  it('finds a part from a rest param', () => {
    expect(
      resolvePart(tree(), langs, 'en', { lang: 'es', path: 'posicionamiento/basics/configuracion' })
        ?.part.key
    ).toBe('seo/basics/setup');
  });

  it.each([
    { path: 'nope/basics/intro' },
    { path: 'seo/nope/intro' },
    { path: 'seo/basics/nope' },
    { path: 'seo/intro' },
    { path: 'seo/basics/intro/x' },
    { lang: 'es', path: 'seo/basics/intro' },
    { lang: 'es', path: 'posicionamiento/advanced/links' },
    { lang: 'fr', path: 'seo/basics/intro' },
    {},
  ])('misses %o', (params) => {
    expect(resolvePart(tree(), langs, 'en', params)).toBeUndefined();
  });

  it('misses a draft part in production', () => {
    const raw = rawParts.map((p) =>
      p.id === 'en/seo/01-basics/01-intro' ? { ...p, data: { ...p.data, draft: true } } : p
    );
    const t = buildSeriesTree(
      linkParts(filterDrafts(raw, true), 'en', codes, true),
      series(),
      codes,
      'en',
      true,
      'lessons'
    );
    expect(resolvePart(t, langs, 'en', { path: 'seo/basics/intro' })).toBeUndefined();
    expect(resolvePart(t, langs, 'en', { path: 'seo/basics/setup' })).toBeDefined();
  });

  it('misses the parts of a draft series in production', () => {
    const raw = rawSeries.map((s) =>
      s.id === 'en/quick' ? { ...s, data: { ...s.data, draft: true } } : s
    );
    const t = buildSeriesTree(
      filterSeriesDrafts(parts(), series(raw), 'en', true),
      series(filterDrafts(raw, true)),
      codes,
      'en',
      true,
      'lessons'
    );
    expect(resolvePart(t, langs, 'en', { path: 'quick/one' })).toBeUndefined();
    expect(resolvePart(t, langs, 'en', { path: 'seo/basics/intro' })).toBeDefined();
  });
});

describe('partAlternates', () => {
  const alternates = (key: string, seriesKey: string, withList = new Set(['en', 'es'])) =>
    partAlternates(
      key,
      seriesKey,
      tree(),
      series(),
      langs,
      '/courses',
      '/courses',
      false,
      withList
    );

  it('links every translation in both maps', () => {
    expect(alternates('seo/basics/setup', 'seo')).toEqual({
      toggle: {
        en: '/courses/seo/basics/setup',
        es: '/es/courses/posicionamiento/basics/configuracion',
      },
      hreflang: {
        en: '/courses/seo/basics/setup',
        es: '/es/courses/posicionamiento/basics/configuracion',
      },
    });
  });

  it("toggles to that language's series page when the part is not translated", () => {
    const { toggle, hreflang } = alternates('seo/advanced/links', 'seo');
    expect(toggle.es).toBe('/es/courses/posicionamiento');
    expect(hreflang).not.toHaveProperty('es');
  });

  it('toggles to the series list when the series is not translated either', () => {
    expect(alternates('quick/one', 'quick').toggle.es).toBe('/es/courses');
  });

  it('toggles home when that language has no series list', () => {
    expect(alternates('quick/one', 'quick', new Set(['en'])).toggle.es).toBe('/es');
  });
});

describe('pathOfParams', () => {
  it('joins every param but lang in route order, skipping empty ones', () => {
    expect(
      pathOfParams({ lang: 'es', series: 'seo', chapter: undefined, part: 'intro', x: '' })
    ).toBe('seo/intro');
  });
});

describe('seriesIndexOf', () => {
  const index = (key: string, lang: string, currentKey?: string) =>
    seriesIndexOf(
      tree().find((s) => s.key === key && s.langCode === lang),
      (p) => `/${p.segments.join('/')}`,
      currentKey
    );

  it('lists chapters and parts in order, with continuous positions and URLs', () => {
    const { chapters } = index('seo', 'en');
    expect(chapters.map((c) => [c.key, c.title])).toEqual([
      ['basics', 'Basics'],
      ['advanced', 'Advanced'],
    ]);
    expect(chapters.flatMap((c) => c.parts.map((p) => [p.title, p.position, p.href]))).toEqual([
      ['Intro', 1, '/seo/basics/intro'],
      ['Setup', 2, '/seo/basics/setup'],
      ['Links', 3, '/seo/advanced/links'],
    ]);
  });

  it("numbers a language's parts without gaps", () => {
    expect(index('seo', 'es').chapters.flatMap((c) => c.parts.map((p) => p.position))).toEqual([
      1, 2,
    ]);
  });

  it('flags only the current part', () => {
    const flags = (currentKey?: string) =>
      index('seo', 'en', currentKey).chapters.flatMap((c) => c.parts.map((p) => p.current));
    expect(flags('seo/basics/setup')).toEqual([false, true, false]);
    expect(flags()).toEqual([false, false, false]);
  });

  it('sums durations per chapter and per series, counting a missing one as 0', () => {
    const seo = index('seo', 'en');
    expect(seo.chapters.map((c) => c.duration)).toEqual([420, 600]);
    expect(seo.duration).toBe(1020);
    expect(seo.partCount).toBe(3);
    expect(index('quick', 'en')).toMatchObject({ duration: 60, partCount: 2 });
  });

  it('gives a series without chapters one chapter with no key or title', () => {
    const { chapters } = index('quick', 'en');
    expect(chapters).toHaveLength(1);
    expect(chapters[0].key).toBeUndefined();
    expect(chapters[0].title).toBeUndefined();
  });

  it('gives an empty index for a missing series', () => {
    expect(seriesIndexOf(undefined, () => '')).toEqual({ chapters: [], partCount: 0, duration: 0 });
  });
});

describe('partNeighbours', () => {
  const seo = seriesIndexOf(
    tree().find((s) => s.key === 'seo' && s.langCode === 'en'),
    (p) => `/${p.segments.join('/')}`
  );

  it('gives the first part only a next button, titled by the next part', () => {
    expect(partNeighbours(seo, 'seo/basics/intro')).toEqual({
      nextButton: { href: '/seo/basics/setup', subtitle: 'Setup' },
    });
  });

  it('gives the last part only a previous button', () => {
    expect(partNeighbours(seo, 'seo/advanced/links')).toEqual({
      prevButton: { href: '/seo/basics/setup', subtitle: 'Setup' },
    });
  });

  it('crosses chapter boundaries', () => {
    expect(partNeighbours(seo, 'seo/basics/setup').nextButton).toEqual({
      href: '/seo/advanced/links',
      subtitle: 'Links',
    });
  });

  it('gives nothing for an unknown part', () => {
    expect(partNeighbours(seo, 'nope')).toEqual({});
  });
});
