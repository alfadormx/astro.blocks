import { z } from 'astro/zod';
import type { CollectionEntry } from 'astro:content';
import { describe, expectTypeOf, it } from 'vitest';
import type { defineBlocksCollections } from '~/integration/collections/define';
import type {
  BlocksEntry,
  getFeatured,
  IndexEntry,
  PartInfo,
  partPaths,
  renderList,
  renderPart,
} from '~/integration/collections/pages';

declare const define: typeof defineBlocksCollections;
declare const paths: typeof partPaths;
declare const list: typeof renderList;
declare const featured: typeof getFeatured;

describe('extended collection types', () => {
  it('types extra fields on getCollection entries', () => {
    expectTypeOf<CollectionEntry<'notes'>['data']['series']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<CollectionEntry<'notes'>['data']['isFree']>().toEqualTypeOf<boolean>();
  });

  it('types extra fields on collectionIndex and renderEntry data', () => {
    expectTypeOf<IndexEntry<'notes'>['data']['isFree']>().toEqualTypeOf<boolean>();
    expectTypeOf<BlocksEntry<'notes'>['data']['series']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<IndexEntry<'notes'>['data']['date']>().toEqualTypeOf<Date>();
  });

  it('leaves an unextended collection without extra fields', () => {
    // @ts-expect-error posts is not extended
    expectTypeOf<IndexEntry<'posts'>['data']['isFree']>();
  });

  it('rejects an extension that redefines a base field', () => {
    // @ts-expect-error title belongs to the preset
    const bad = () => define({ extend: { notes: z.object({ title: z.string() }) } });
    expectTypeOf(bad).toBeFunction();
  });

  it('rejects an extend key that is not a declared collection', () => {
    // @ts-expect-error notez is not in the registry
    const bad = () => define({ extend: { notez: z.object({ x: z.string() }) } });
    expectTypeOf(bad).toBeFunction();
  });

  it('types the card mapper argument with extra fields', () => {
    const ok = () =>
      list({} as never, 'notes', {
        card: (d) => ({ badge: d.isFree ? { text: 'Free' } : undefined }),
      });
    expectTypeOf(ok).toBeFunction();
  });

  it('types the card mapper on a series collection', () => {
    const ok = () =>
      list({} as never, 'courses', {
        card: (d) => ({ badge: d.free ? { text: 'Free' } : undefined, partCount: false }),
      });
    expectTypeOf(ok).toBeFunction();
  });

  it('rejects a series card mapper that sets href', () => {
    // @ts-expect-error href is owned by routing
    const bad = () => list({} as never, 'courses', { card: () => ({ href: '/x' }) });
    expectTypeOf(bad).toBeFunction();
  });

  it('types the sort comparator with extra fields', () => {
    const ok = () =>
      list({} as never, 'courses', { sort: (a, b) => Number(a.free) - Number(b.free) });
    expectTypeOf(ok).toBeFunction();
  });

  it('types getFeatured filter and sort with extra fields', () => {
    const ok = () =>
      featured('courses', 3, 'en', {
        filter: (d) => !d.free,
        sort: (a, b) => Number(a.free) - Number(b.free),
      });
    expectTypeOf(ok).toBeFunction();
  });

  it('rejects a card mapper that sets href', () => {
    // @ts-expect-error href is owned by routing
    const bad = () => featured('notes', 3, 'en', { card: () => ({ href: '/x' }) });
    expectTypeOf(bad).toBeFunction();
  });

  it("types a part's series with the series collection's extra fields", () => {
    expectTypeOf<PartInfo<'lessons'>['series']['data']['free']>().toEqualTypeOf<boolean>();
    const ok = () => paths('lessons', { filter: (p) => p.series.data.free });
    expectTypeOf(ok).toBeFunction();
  });

  it("types renderPart's series data with the series collection's extra fields", () => {
    type Rendered = Awaited<ReturnType<typeof renderPart<'lessons'>>>;
    expectTypeOf<Rendered['part']['series']['data']['free']>().toEqualTypeOf<boolean>();
  });

  it('gives a part collection without a series no series', () => {
    expectTypeOf<PartInfo<'guides'>['series']>().toEqualTypeOf<undefined>();
    type Rendered = Awaited<ReturnType<typeof renderPart<'guides'>>>;
    expectTypeOf<Rendered['part']['series']>().toEqualTypeOf<undefined>();
  });

  it('keeps series optional on a part from any collection', () => {
    expectTypeOf<undefined>().toExtend<PartInfo['series']>();
  });

  it('types the optional chapter on collectionIndex entries', () => {
    expectTypeOf<IndexEntry<'notes'>['chapter']>().toEqualTypeOf<
      { key: string; title: string } | undefined
    >();
  });
});
