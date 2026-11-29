import { describe, expect, it } from 'vitest';
import { nestHeadings, type TocNode } from '~/utils/toc';

const h = (depth: number, slug: string) => ({ depth, slug, text: slug.toUpperCase() });

const shape = (nodes: TocNode[]): unknown[] =>
  nodes.map((n) => (n.children.length ? [n.slug, shape(n.children)] : n.slug));

describe('nestHeadings', () => {
  it('filters headings outside minDepth and maxDepth', () => {
    const nodes = nestHeadings([h(1, 'a'), h(2, 'b'), h(4, 'c'), h(3, 'd')], 2, 3);
    expect(shape(nodes)).toEqual([['b', ['d']]]);
  });

  it('nests an h3 under the preceding h2', () => {
    const nodes = nestHeadings([h(2, 'a'), h(3, 'b'), h(3, 'c'), h(2, 'd')], 2, 3);
    expect(shape(nodes)).toEqual([['a', ['b', 'c']], 'd']);
  });

  it('nests a skipped level one step under the preceding heading', () => {
    const nodes = nestHeadings([h(2, 'a'), h(4, 'b'), h(3, 'c')], 2, 4);
    expect(shape(nodes)).toEqual([['a', ['b', 'c']]]);
  });

  it('starts a new root when a heading is as shallow as the current root', () => {
    const nodes = nestHeadings([h(3, 'a'), h(2, 'b'), h(3, 'c')], 2, 3);
    expect(shape(nodes)).toEqual(['a', ['b', ['c']]]);
  });

  it('keeps nesting across a filtered heading shallower than minDepth', () => {
    const nodes = nestHeadings([h(2, 'a'), h(1, 'x'), h(3, 'b')], 2, 3);
    expect(shape(nodes)).toEqual([['a', ['b']]]);
  });

  it('returns an empty list when no heading is in range', () => {
    expect(nestHeadings([h(1, 'a'), h(5, 'b')], 2, 3)).toEqual([]);
  });

  it('keeps each heading text', () => {
    expect(nestHeadings([h(2, 'a')], 2, 3)[0].text).toBe('A');
  });
});
