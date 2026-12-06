import { describe, expect, it } from 'vitest';
import type { SeriesIndex } from '~/types/series.types';
import { partNeighbours } from '~/utils/partNeighbours';

const part = (key: string, title: string, position: number, current = false) => ({
  key: `seo/${key}`,
  href: `/courses/seo/${key}`,
  title,
  position,
  current,
});

const seo = (currentKey?: string): SeriesIndex => {
  const flag = (key: string, title: string, position: number) =>
    part(key, title, position, `seo/${key}` === currentKey);
  return {
    partCount: 3,
    duration: 0,
    chapters: [
      {
        key: 'basics',
        title: 'Basics',
        duration: 0,
        parts: [flag('basics/intro', 'Intro', 1), flag('basics/setup', 'Setup', 2)],
      },
      {
        key: 'advanced',
        title: 'Advanced',
        duration: 0,
        parts: [flag('advanced/links', 'Links', 3)],
      },
    ],
  };
};

describe('partNeighbours', () => {
  it('gives the first part only a next button, titled by the next part', () => {
    expect(partNeighbours(seo('seo/basics/intro'))).toEqual({
      nextButton: { href: '/courses/seo/basics/setup', subtitle: 'Setup' },
    });
  });

  it('gives the last part only a previous button', () => {
    expect(partNeighbours(seo('seo/advanced/links'))).toEqual({
      prevButton: { href: '/courses/seo/basics/setup', subtitle: 'Setup' },
    });
  });

  it('crosses chapter boundaries', () => {
    expect(partNeighbours(seo('seo/basics/setup')).nextButton).toEqual({
      href: '/courses/seo/advanced/links',
      subtitle: 'Links',
    });
  });

  it('gives nothing when no part is current', () => {
    expect(partNeighbours(seo())).toEqual({});
  });

  it('gives nothing on a single-part series', () => {
    const single: SeriesIndex = {
      partCount: 1,
      duration: 0,
      chapters: [{ duration: 0, parts: [part('only', 'Only', 1, true)] }],
    };
    expect(partNeighbours(single)).toEqual({});
  });
});
