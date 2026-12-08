import { describe, expect, it } from 'vitest';
import { collectionsWithoutEntryPages } from '../../src/integration/collections/routes';

const config = {
  entries: {
    posts: { preset: 'post' as const, route: '/demos/blog', path: 'x', sort: 'date-desc' as const },
    notes: { preset: 'post' as const, path: 'y', sort: 'date-desc' as const },
  },
};

describe('collectionsWithoutEntryPages', () => {
  it('passes a collection whose entry page was built', () => {
    expect(
      collectionsWithoutEntryPages(config, ['/', '/es'], ['demos/blog/', 'demos/blog/hello/'])
    ).toEqual([]);
  });

  it('counts an entry built only in another language', () => {
    expect(collectionsWithoutEntryPages(config, ['/', '/es'], ['es/demos/blog/hola/'])).toEqual([]);
  });

  it('flags a route with only list pages built', () => {
    expect(
      collectionsWithoutEntryPages(config, ['/', '/es'], ['demos/blog/', 'demos/blog/page/2/'])
    ).toEqual([['posts', '/demos/blog']]);
  });

  it('counts a chaptered part entry of a collection without series as an entry page', () => {
    const docs = {
      entries: {
        docs: {
          preset: 'part' as const,
          route: '/demos/docs',
          path: 'z',
          sort: 'order-asc' as const,
          chapterSegment: true,
          chapters: [],
        },
      },
    };
    expect(
      collectionsWithoutEntryPages(docs, ['/', '/es'], ['demos/docs/guides/introduction'])
    ).toEqual([]);
  });

  it('passes a collection whose entry URLs an on-demand route serves', () => {
    expect(
      collectionsWithoutEntryPages(
        config,
        ['/', '/es'],
        [],
        [/^(?:\/(.*?))?\/demos\/blog\/([^/]+?)\/?$/]
      )
    ).toEqual([]);
  });

  it('passes an on-demand route that requires a trailing slash', () => {
    expect(
      collectionsWithoutEntryPages(config, ['/'], [], [/^\/demos\/blog\/([^/]+?)\/$/])
    ).toEqual([]);
  });

  it('still flags a collection when the on-demand route serves other URLs', () => {
    expect(collectionsWithoutEntryPages(config, ['/'], [], [/^\/shop\/([^/]+?)\/?$/])).toEqual([
      ['posts', '/demos/blog'],
    ]);
  });

  it('skips collections without a route', () => {
    expect(collectionsWithoutEntryPages(config, ['/'], []).map(([name]) => name)).toEqual([
      'posts',
    ]);
  });
});

describe('collectionsWithoutEntryPages for series and parts', () => {
  const series = (lessons: Record<string, unknown> = {}) => ({
    entries: {
      courses: {
        preset: 'series' as const,
        route: '/courses',
        path: 'c',
        sort: 'title-asc' as const,
      },
      lessons: {
        preset: 'part' as const,
        series: 'courses',
        chapterSegment: true,
        path: 'l',
        sort: 'order-asc' as const,
        ...lessons,
      },
    },
  });
  const flagged = (config: ReturnType<typeof series>, built: string[], onDemand: RegExp[] = []) =>
    collectionsWithoutEntryPages(config, ['/', '/es'], built, onDemand);

  it("flags a part collection on its series' route when only series pages are built", () => {
    expect(flagged(series(), ['courses/seo'])).toEqual([['lessons', '/courses']]);
  });

  it.each([
    ['a chaptered part', {}, 'courses/seo/basics/intro'],
    ['a part without chapter segment', { chapterSegment: false }, 'courses/seo/intro'],
    ['a part of a series without chapters', {}, 'courses/quick/one'],
  ])('passes %s', (_, lessons, part) => {
    expect(flagged(series(lessons), ['courses/seo', part])).toEqual([]);
  });

  it('flags a deeper path than chapterSegment: false produces', () => {
    expect(
      flagged(series({ chapterSegment: false }), ['courses/seo', 'courses/seo/basics/intro'])
    ).toEqual([['lessons', '/courses']]);
  });

  it('flags a series with only list pages built', () => {
    expect(flagged(series(), ['courses/page/2', 'courses/seo/basics/intro'])).toEqual([
      ['courses', '/courses'],
    ]);
  });

  it('does not take a series list page for a part of a series without chapters', () => {
    expect(flagged(series(), ['courses/seo', 'courses/page/2'])).toEqual([['lessons', '/courses']]);
  });

  it('passes both on a rest-param on-demand route', () => {
    expect(flagged(series(), [], [/^(?:\/(.*?))?\/courses\/(.*?)\/?$/])).toEqual([]);
  });

  it('passes the series and flags the parts on a one-segment on-demand route', () => {
    expect(flagged(series(), [], [/^\/courses\/([^/]+?)\/?$/])).toEqual([['lessons', '/courses']]);
  });

  it("uses a part collection's own route", () => {
    expect(
      flagged(series({ route: '/lessons' }), ['courses/seo', 'lessons/seo/basics/intro'])
    ).toEqual([]);
    expect(
      flagged(series({ route: '/lessons' }), ['courses/seo', 'courses/seo/basics/intro'])
    ).toEqual([['lessons', '/lessons']]);
  });
});

describe('getCollections', () => {
  it('rejects an unknown preset by name', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() => getCollections({ collections: { posts: { preset: 'posst' as never } } })).toThrow(
      'Collection "posts" has unknown preset "posst"'
    );
  });

  it('resolves path and sort defaults', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(
      getCollections({ collections: { timezone: 'UTC', events: { preset: 'event' } } })
    ).toEqual({
      timezone: 'UTC',
      entries: {
        events: {
          preset: 'event',
          path: 'src/content/events',
          sort: 'start-asc',
          route: undefined,
          pageSize: undefined,
        },
      },
    });
  });

  it('rejects the removed doc preset', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() => getCollections({ collections: { docs: { preset: 'doc' as never } } })).toThrow(
      'Collection "docs" has unknown preset "doc"; use one of post, caseStudy, event, series, part'
    );
  });

  it('passes series through on a part collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    const { entries } = getCollections({
      collections: {
        courses: { preset: 'series' },
        lessons: { preset: 'part', series: 'courses' },
      },
    });
    expect(entries.lessons.series).toBe('courses');
    expect(entries.courses.sort).toBe('title-asc');
    expect(entries.lessons.sort).toBe('order-asc');
  });

  it('gives a part collection without series an empty chapters list by default', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(
      getCollections({ collections: { guides: { preset: 'part' } } }).entries.guides.chapters
    ).toEqual([]);
  });

  it('passes chapters through in order on a part collection without series', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    const chapters = [
      { folder: 'basics', title: 'Basics' },
      { folder: '02-advanced', title: 'Advanced' },
    ];
    expect(
      getCollections({ collections: { guides: { preset: 'part', chapters } } }).entries.guides
        .chapters
    ).toEqual(chapters);
  });

  it('rejects chapters on a part collection with a series', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({
        collections: {
          courses: { preset: 'series' },
          lessons: {
            preset: 'part',
            series: 'courses',
            chapters: [{ folder: 'basics', title: 'Basics' }],
          },
        },
      })
    ).toThrow(
      'Collection "lessons" sets chapters, but its chapters come from the series entry in "courses"'
    );
  });

  it('rejects chapters on a collection that is not a part collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({
        collections: { posts: { preset: 'post', chapters: [{ folder: 'a', title: 'A' }] } },
      })
    ).toThrow('Collection "posts" sets chapters, which only a part collection takes');
  });

  it.each([
    ['a chapter with a non-string folder', [{ folder: 1, title: 'A' }]],
    ['a string', 'guides'],
  ])('rejects malformed chapters: %s', async (_, chapters) => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({ collections: { guides: { preset: 'part', chapters: chapters as never } } })
    ).toThrow(
      'Collection "guides" has malformed chapters; use a list of { folder, title } strings'
    );
  });

  it.each([
    ['folders that clean to one key', ['basics', '01-basics'], '"basics" and "01-basics"'],
    ['the same folder twice', ['basics', 'basics'], '"basics" and "basics"'],
  ])('rejects chapters listing %s, naming both folders', async (_, folders, named) => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    const chapters = folders.map((folder) => ({ folder, title: folder }));
    expect(() => getCollections({ collections: { guides: { preset: 'part', chapters } } })).toThrow(
      `Collection "guides" lists chapter folders ${named}, which both clean to "basics"`
    );
  });

  it('gives a part collection with a series no chapters key', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    const { entries } = getCollections({
      collections: {
        courses: { preset: 'series' },
        lessons: { preset: 'part', series: 'courses' },
      },
    });
    expect('chapters' in entries.lessons).toBe(false);
  });

  it('rejects a series that names an undeclared collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({ collections: { lessons: { preset: 'part', series: 'courses' } } })
    ).toThrow('Collection "lessons" names series "courses", which is not declared in config.yaml');
  });

  it('rejects a series that names a collection of another preset', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({
        collections: { posts: { preset: 'post' }, lessons: { preset: 'part', series: 'posts' } },
      })
    ).toThrow('Collection "lessons" names series "posts", whose preset is "post", not "series"');
  });

  it('rejects series on a collection that is not a part collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({
        collections: {
          courses: { preset: 'series' },
          posts: { preset: 'post', series: 'courses' },
        },
      })
    ).toThrow('Collection "posts" sets series, which only a part collection takes');
  });

  it('rejects chapterSegment on a collection that is not a part collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({ collections: { posts: { preset: 'post', chapterSegment: false } } })
    ).toThrow('Collection "posts" sets chapterSegment, which only a part collection takes');
  });

  it('rejects a chapterSegment that is not a boolean', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({
        collections: { lessons: { preset: 'part', chapterSegment: 'no' as never } },
      })
    ).toThrow('Collection "lessons" has chapterSegment "no"; use true or false');
  });

  it('resolves chapterSegment to true on a part collection and keeps false', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    const { entries } = getCollections({
      collections: {
        lessons: { preset: 'part' },
        tips: { preset: 'part', chapterSegment: false },
        posts: { preset: 'post' },
      },
    });
    expect(entries.lessons.chapterSegment).toBe(true);
    expect(entries.tips.chapterSegment).toBe(false);
    expect(entries.posts).not.toHaveProperty('chapterSegment');
  });

  it('rejects sort on a part collection', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(() =>
      getCollections({ collections: { lessons: { preset: 'part', sort: 'title-asc' } } })
    ).toThrow(
      'Collection "lessons" sets sort, but part order comes from `order` and file-name prefixes'
    );
  });
});
