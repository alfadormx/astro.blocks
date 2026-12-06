import { describe, expect, it } from 'vitest';
import { getFeatured } from '~/integration/collections/pages';
import CollectionListPage from './fixtures/collectionListPage.astro';
import NotesEntry from './fixtures/notesEntry.astro';
import NotesList from './fixtures/notesList.astro';
import { attr, renderPage } from './fixtures/render';
import StaticEntry from './fixtures/staticEntry.astro';

type Card = Record<string, unknown>;

const POSTS_CARD_KEYS = [
  'date',
  'description',
  'headline',
  'href',
  'langCode',
  'preset',
  'readingTime',
  'tags',
];

const entryPage = async (key: string) => {
  const html = await renderPage(NotesEntry, {
    props: { langCode: 'en', collection: 'notes', key },
  });
  return { layout: attr(html, 'layout'), entry: attr(html, 'entry') };
};

const listEntries = async (collection: string): Promise<Card[]> =>
  attr(
    await renderPage(CollectionListPage, { props: { langCode: 'en', collection, pageNumber: 1 } }),
    'entries'
  );

describe('extended collection pages', () => {
  it('renders an extended entry with its extra fields in entry data', async () => {
    const { layout, entry } = await entryPage('free');
    expect(entry).toMatchObject({ series: 'Basics', isFree: true });
    expect(layout.headline.title).toBe('Free note');

    const posts = attr(
      await renderPage(StaticEntry, {
        props: { langCode: 'en', collection: 'posts', key: 'hello' },
      }),
      'layout'
    );
    expect(Object.keys(layout).sort()).toEqual(Object.keys(posts).sort());
  });

  it('defaults an absent extra field on an extended entry', async () => {
    const { entry } = await entryPage('paid');
    expect(entry.isFree).toBe(false);
  });

  it('lists an extended collection with the same card shape as an unextended one', async () => {
    const notes = await listEntries('notes');
    const posts = await listEntries('posts');
    expect(notes.map((e) => e.headline)).toEqual([{ title: 'Free note' }, { title: 'Paid note' }]);
    for (const entry of [...notes, ...posts]) expect(entry.preset).toBe('post');
    const keys = (e: Card) => Object.keys(e).sort();
    for (const entry of notes) expect(keys(entry)).toEqual(keys(posts[0]));
    for (const entry of notes) {
      expect(entry).not.toHaveProperty('series');
      expect(entry).not.toHaveProperty('isFree');
    }
  });
});

describe('card mapper', () => {
  const mappedList = async () => {
    const html = await renderPage(NotesList, {
      props: { langCode: 'en', collection: 'notes', pageNumber: 1 },
    });
    const [free, paid] = attr(html, 'entries') as Card[];
    return { html, free, paid };
  };

  it('shows the mapped badge on the free entry only', async () => {
    const { html, free, paid } = await mappedList();
    const badges = html.match(/<[^>]*data-entry-card-badge[^>]*>[\s\S]*?<\/span>/g) ?? [];
    expect(badges).toHaveLength(1);
    expect(badges[0]).toContain('Free');
    expect(free.badge).toEqual({ text: 'Free' });
    expect(paid).not.toHaveProperty('badge');
  });

  it('keeps the projected value when the mapper returns undefined', async () => {
    const { free, paid } = await mappedList();
    expect(free.description).toBe('A free note');
    expect(paid.description).toBe('No series');
  });

  it('keeps routing keys from the projection', async () => {
    const { free, paid } = await mappedList();
    const plain = await listEntries('notes');
    expect([free, paid].map(({ href, langCode }) => ({ href, langCode }))).toEqual(
      plain.map(({ href, langCode }) => ({ href, langCode }))
    );
  });

  it('renders a list without arguments as before', async () => {
    const posts = await listEntries('posts');
    expect(Object.keys(posts[0]).sort()).toEqual(POSTS_CARD_KEYS);
  });

  it('sorts a post list with the comparator', async () => {
    const render = (extra: object = {}) =>
      renderPage(NotesList, {
        props: { langCode: 'en', collection: 'notes', pageNumber: 1, ...extra },
      });
    const sorted = await render({ titleDesc: true });
    const plain = await render();
    expect((attr(sorted, 'entries') as Card[]).map((e) => (e.headline as Card).title)).toEqual([
      'Paid note',
      'Free note',
    ]);
    expect(attr(sorted, 'page').lastPage).toBe(attr(plain, 'page').lastPage);
  });

  it('merges the mapper over featured entries', async () => {
    const featured = await getFeatured('notes', 3, 'en', {
      card: (data) => ({ badge: data.isFree ? { text: 'Free' } : undefined }),
    });
    expect(featured.map((e) => e.headline.title)).toEqual(['Free note']);
    expect(featured[0].badge).toEqual({ text: 'Free' });
    expect(featured[0].href).toBe('/notes/free');
  });
});
