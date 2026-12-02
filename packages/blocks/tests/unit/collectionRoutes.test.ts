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

  it('counts a nested doc entry as an entry page', () => {
    const docs = {
      entries: {
        docs: {
          preset: 'doc' as const,
          route: '/demos/docs',
          path: 'z',
          sort: 'order-asc' as const,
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

  it('defaults a doc collection to order-asc', async () => {
    const { getCollections } = await import('../../src/integration/utils/configBuilder');
    expect(getCollections({ collections: { docs: { preset: 'doc' } } }).entries.docs.sort).toBe(
      'order-asc'
    );
  });
});
