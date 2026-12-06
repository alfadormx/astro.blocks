import { describe, expect, it } from 'vitest';
import type { SeriesIndex, SeriesIndexPart } from '~/types/series.types';
import { seriesNavigationItems } from '~/utils/seriesNavigation';

const part = (key: string, overrides: Partial<SeriesIndexPart> = {}): SeriesIndexPart => ({
  key,
  href: `/s/${key}`,
  title: key.toUpperCase(),
  position: 1,
  current: false,
  ...overrides,
});

const titled: SeriesIndex = {
  chapters: [
    {
      key: 'a',
      title: 'Chapter A',
      duration: 0,
      parts: [part('a1'), part('a2', { current: true })],
    },
    { key: 'b', title: 'Chapter B', duration: 0, parts: [part('b1')] },
  ],
  partCount: 3,
  duration: 0,
};

const implicit: SeriesIndex = {
  chapters: [{ duration: 0, parts: [part('one'), part('two')] }],
  partCount: 2,
  duration: 0,
};

describe('seriesNavigationItems', () => {
  it("puts a titled chapter's parts under a group item", () => {
    const { items } = seriesNavigationItems(titled);
    expect(items).toEqual([
      {
        label: 'Chapter A',
        children: [
          { label: 'A1', href: '/s/a1' },
          { label: 'A2', href: '/s/a2' },
        ],
      },
      { label: 'Chapter B', children: [{ label: 'B1', href: '/s/b1' }] },
    ]);
  });

  it("spreads an implicit chapter's parts at the top level", () => {
    expect(seriesNavigationItems(implicit).items).toEqual([
      { label: 'ONE', href: '/s/one' },
      { label: 'TWO', href: '/s/two' },
    ]);
  });

  it('puts links before the chapters', () => {
    const links = [{ label: 'Resources', href: '#resources' }];
    const { items } = seriesNavigationItems(implicit, links);
    expect(items.map((i) => i.label)).toEqual(['Resources', 'ONE', 'TWO']);
  });

  it('returns the part flagged current, or none', () => {
    expect(seriesNavigationItems(titled).current?.key).toBe('a2');
    expect(seriesNavigationItems(implicit).current).toBeUndefined();
  });

  it('gives a part its duration as meta', () => {
    const index: SeriesIndex = {
      chapters: [{ duration: 720, parts: [part('one', { duration: 720 })] }],
      partCount: 1,
      duration: 720,
    };
    expect(seriesNavigationItems(index, [], 'es').items).toEqual([
      { label: 'ONE', href: '/s/one', meta: '12 min' },
    ]);
  });

  it('omits meta without a duration', () => {
    expect(seriesNavigationItems(implicit).items[0]).not.toHaveProperty('meta');
  });
});
