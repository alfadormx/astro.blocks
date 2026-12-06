import type { AstroGlobal } from 'astro';
import type { z } from 'astro/zod';
import { getCollection, render, type CollectionEntry, type CollectionKey } from 'astro:content';
import { COLLECTIONS, I18N, SITE } from 'site-config';
import { mergeConfigs } from '#utils/mergeConfigs';
import type { CaseStudyCardProps } from '#types/casestudycard.types';
import type { CollectionListEntry, CollectionListPage } from '#types/collectionlist.types';
import type { EventCardProps } from '#types/eventcard.types';
import type { PostCardProps } from '#types/postcard.types';
import type { MetaData } from '#types/metadata.types';
import type { CaseStudyLayoutProps } from '#types/casestudylayout.types';
import type { EventLayoutProps } from '#types/eventlayout.types';
import type { PostLayoutProps } from '#types/postlayout.types';
import type { TocHeading } from '#types/toc.types';
import type { CollectionSettings, PresetName } from '../utils/configBuilder';
import {
  assertNoReservedSlug,
  comparePart,
  entryAlternates,
  entryUrl,
  filterDrafts,
  filterSeriesDrafts,
  isPast,
  linkEntries,
  linkParts,
  listAlternates,
  listUrl,
  memoByKey,
  paginate,
  resolveEntry,
  sortEntries,
  type EntryParams,
  type LinkedEntry,
  type LinkedPart,
} from './paths';
import type { PresetSchemas } from './presets';
import { readingMinutes } from './readingTime';

export type { EntryParams } from './paths';

export type CollectionName = keyof AstroBlocks.CollectionRegistry;
type PresetOf<N extends CollectionName> = AstroBlocks.CollectionRegistry[N] & PresetName;
type PresetData = { [P in PresetName]: z.output<PresetSchemas[P]> };

/** Entry data of collection `N`: its preset's fields plus its `extend` fields, as `content.config.ts` declares them. */
export type EntryData<N extends CollectionName> = N extends CollectionKey
  ? CollectionEntry<N>['data']
  : PresetData[PresetOf<N>];

// Projections read only base and preset fields.
interface StoredEntry {
  id: string;
  body?: string;
  data: PresetData[PresetName];
}

export interface BlocksEntry<N extends CollectionName = CollectionName> {
  id: string;
  body?: string;
  data: EntryData<N>;
}

export interface DocEntryData {
  headline: { title: string };
  description: string;
  section: string;
  langCode: string;
}

interface LayoutByPreset {
  post: PostLayoutProps;
  caseStudy: CaseStudyLayoutProps;
  event: EventLayoutProps;
  doc: DocEntryData;
  series: never;
  part: never;
}

export interface ListProps {
  langCode: string;
  collection: CollectionName;
  pageNumber: number;
}

export interface EntryProps {
  langCode: string;
  collection: CollectionName;
  key: string;
}

type Lang = (typeof I18N.languages)[number];

const langParam = (lang: Lang) =>
  lang.basePath === '/' ? undefined : lang.basePath.replace(/^\//, '');

// One build sees one `now`, so list order and "Past" badges agree across pages.
const BUILD_NOW = new Date();

function settingsOf(name: string): CollectionSettings & { route: string } {
  const settings = COLLECTIONS.entries[name];
  if (!settings) throw new Error(`Collection "${name}" is not declared in config.yaml`);
  return { ...settings, route: settings.route ?? `/${name}` };
}

function refusePreset(name: string, preset: 'series' | 'part', helper: string): never {
  throw new Error(`Collection "${name}" uses the ${preset} preset, which ${helper} does not serve`);
}

function assertFlatPreset(name: string, helper: string): void {
  const { preset } = settingsOf(name);
  if (preset === 'series' || preset === 'part') refusePreset(name, preset, helper);
}

// A production build or server reads a content store fixed at build time, so one load per process serves every page and request.
const loadLinked = memoByKey(
  async (name): Promise<LinkedEntry<StoredEntry>[]> => {
    const { preset, series } = settingsOf(name);
    const codes = I18N.languages.map((l: Lang) => l.code);
    const entries = filterDrafts(
      (await getCollection(name as CollectionKey)) as unknown as StoredEntry[],
      import.meta.env.PROD
    );
    let all: LinkedEntry<StoredEntry>[];
    if (preset === 'part') {
      let parts = linkParts(entries, I18N.default, codes, series !== undefined);
      // Dev filters nothing, so it skips loading the series collection.
      if (series && import.meta.env.PROD) {
        const owners = (await getCollection(series as CollectionKey)) as unknown as StoredEntry[];
        parts = filterSeriesDrafts(
          parts,
          linkEntries(owners, I18N.default, codes),
          I18N.default,
          import.meta.env.PROD
        );
      }
      all = parts;
    } else {
      all = linkEntries(entries, I18N.default, codes);
    }
    assertNoReservedSlug(all, name);
    return all;
  },
  import.meta.env.PROD
);

async function linked(name: string): Promise<LinkedEntry<StoredEntry>[]> {
  const all = await loadLinked(name);
  const { preset, sort } = settingsOf(name);
  return preset === 'part'
    ? [...(all as LinkedPart<StoredEntry>[])].sort(comparePart)
    : sortEntries(all, sort, BUILD_NOW);
}

const inLang = <E extends LinkedEntry<StoredEntry>>(all: E[], code: string) =>
  all.filter((l) => l.langCode === code);

function pagesFor(name: string, all: LinkedEntry<StoredEntry>[], lang: Lang) {
  const { route, pageSize } = settingsOf(name);
  return paginate(inLang(all, lang.code), pageSize, (n) =>
    listUrl(lang.basePath, route, n, SITE.trailingSlash ?? false)
  );
}

/** URL of a collection's first list page in `langCode`, from its `route` in config.yaml. */
export function collectionUrl(name: CollectionName, langCode: string): string {
  const lang =
    I18N.languages.find((l: Lang) => l.code === langCode) ??
    I18N.languages.find((l: Lang) => l.code === I18N.default)!;
  return listUrl(lang.basePath, settingsOf(name).route, 1, SITE.trailingSlash ?? false);
}

export interface IndexEntry<N extends CollectionName = CollectionName> {
  key: string;
  href: string;
  data: EntryData<N>;
}

/** Every entry in `langCode`, in the collection's sort order, with its URL. */
export async function collectionIndex<N extends CollectionName>(
  name: N,
  langCode: string
): Promise<IndexEntry<N>[]> {
  assertFlatPreset(name, 'collectionIndex');
  const all = await linked(name);
  const { route } = settingsOf(name);
  const lang = I18N.languages.find((l: Lang) => l.code === langCode)!;
  return inLang(all, langCode).map((l) => ({
    key: l.key,
    href: entryUrl(lang.basePath, route, l.slug, SITE.trailingSlash ?? false),
    data: l.entry.data as EntryData<N>,
  }));
}

/** `getStaticPaths` for `[...page].astro`: one path per language per list page. */
export async function collectionPages(name: CollectionName) {
  assertFlatPreset(name, 'collectionPages');
  const all = await linked(name);
  return I18N.languages.flatMap((lang: Lang) =>
    pagesFor(name, all, lang).map(({ param, page }) => ({
      params: { lang: langParam(lang), page: param },
      props: { langCode: lang.code, collection: name, pageNumber: page.currentPage } as ListProps,
    }))
  );
}

/** `getStaticPaths` for `[slug].astro`: one path per entry per language it is written in. */
export async function collectionEntries(name: CollectionName) {
  assertFlatPreset(name, 'collectionEntries');
  const all = await linked(name);
  return I18N.languages.flatMap((lang: Lang) =>
    inLang(all, lang.code).map((l) => ({
      params: { lang: langParam(lang), slug: l.slug },
      props: { langCode: lang.code, collection: name, key: l.key } as EntryProps,
    }))
  );
}

/** The entry a request's `lang` and `slug` params point to, as `renderEntry` props; `undefined` when there is none. */
export async function findEntry(
  name: CollectionName,
  params: EntryParams
): Promise<EntryProps | undefined> {
  assertFlatPreset(name, 'findEntry');
  const found = resolveEntry(await linked(name), I18N.languages, I18N.default, params);
  return found && { langCode: found.langCode, collection: name, key: found.key };
}

const eventZone = (data: PresetData['event']) => data.timezone ?? COLLECTIONS.timezone ?? 'UTC';

function imageOf(cover: { src: string; alt: string } | undefined) {
  return cover ? { src: cover.src, alt: cover.alt } : undefined;
}

function toCardEntry(name: string, l: LinkedEntry<StoredEntry>): CollectionListEntry {
  const { preset, route } = settingsOf(name);
  const data = l.entry.data;
  const base = {
    headline: { title: data.title },
    href: entryUrl(
      I18N.languages.find((lang: Lang) => lang.code === l.langCode)?.basePath ?? '/',
      route,
      l.slug,
      SITE.trailingSlash ?? false
    ),
    description: data.description,
    image: imageOf(data.cover),
    tags: data.tags,
    langCode: l.langCode,
  };
  switch (preset) {
    case 'post': {
      const post = data as PresetData['post'];
      return { preset, ...base, date: post.date, readingTime: readingMinutes(l.entry.body) };
    }
    case 'caseStudy': {
      const study = data as PresetData['caseStudy'];
      return { preset, ...base, client: study.client };
    }
    case 'event': {
      const event = data as PresetData['event'];
      return {
        preset,
        ...base,
        start: event.start,
        end: event.end,
        timezone: eventZone(event),
        location: event.location,
        past: isPast(l.entry, BUILD_NOW),
      };
    }
    case 'doc':
      throw new Error(`Collection "${name}" uses the doc preset, which has no card or list page`);
    case 'series':
    case 'part':
      return refusePreset(name, preset, 'a card');
  }
}

interface CardPropsByPreset {
  post: PostCardProps;
  caseStudy: CaseStudyCardProps;
  event: EventCardProps;
}

type CardlessPreset = 'doc' | 'series' | 'part';

/** Maps an entry's data to card props merged over the projected card; an `undefined` value keeps the projection. */
export type CardMapper<N extends CollectionName> = [PresetOf<N>] extends [CardlessPreset]
  ? never
  : (data: EntryData<N>) => Partial<
      Omit<CardPropsByPreset[Exclude<PresetOf<N>, CardlessPreset>], 'href' | 'langCode'>
    > & {
      href?: never;
      langCode?: never;
      preset?: never;
    };

export interface CardOptions<N extends CollectionName> {
  card?: CardMapper<N>;
}

function toMappedCard<N extends CollectionName>(
  name: string,
  l: LinkedEntry<StoredEntry>,
  card: CardMapper<N> | undefined
): CollectionListEntry {
  const projected = toCardEntry(name, l);
  if (!card) return projected;
  const { href, langCode, preset } = projected;
  return mergeConfigs<CollectionListEntry>({}, projected, card(l.entry.data as EntryData<N>), {
    href,
    langCode,
    preset,
  } as Partial<CollectionListEntry>);
}

/** Entries and pager for the current list page; also fills the language toggle's alternates. Name the collection to type the `card` mapper's argument. */
export async function renderList<N extends CollectionName = CollectionName>(
  astro: AstroGlobal,
  _name?: N,
  { card }: CardOptions<N> = {}
): Promise<{ langCode: string; entries: CollectionListEntry[]; page: CollectionListPage }> {
  const { langCode, collection, pageNumber } = astro.props as ListProps;
  assertFlatPreset(collection, 'renderList');
  const all = await linked(collection);
  const lang = I18N.languages.find((l: Lang) => l.code === langCode)!;
  const pages = pagesFor(collection, all, lang);
  const current = pages[pageNumber - 1];

  const lastPageByLang = Object.fromEntries(
    I18N.languages.map((l: Lang) => [l.code, pagesFor(collection, all, l).length])
  );
  astro.locals.blocksAlternates = listAlternates(
    pageNumber,
    lastPageByLang,
    I18N.languages,
    settingsOf(collection).route,
    SITE.trailingSlash ?? false
  );

  return {
    langCode,
    entries: current.items.map((l) => toMappedCard(collection, l, card)),
    page: {
      currentPage: current.page.currentPage,
      lastPage: current.page.lastPage,
      url: { prev: current.page.url.prev, next: current.page.url.next },
    },
  };
}

function toLayout(
  name: string,
  l: LinkedEntry<StoredEntry>,
  readingTime: number
): PostLayoutProps | CaseStudyLayoutProps | EventLayoutProps | DocEntryData {
  const { preset } = settingsOf(name);
  const data = l.entry.data;
  const base = {
    headline: { title: data.title },
    image: imageOf(data.cover),
    tags: data.tags,
    langCode: l.langCode,
  };
  switch (preset) {
    case 'post': {
      const post = data as PresetData['post'];
      return {
        ...base,
        date: post.date,
        updated: post.updated,
        author: post.author,
        readingTime,
      } satisfies PostLayoutProps;
    }
    case 'caseStudy': {
      const study = data as PresetData['caseStudy'];
      return {
        ...base,
        client: study.client,
        date: study.date,
        results: study.results,
        location: study.location,
        gallery: study.gallery,
      } satisfies CaseStudyLayoutProps;
    }
    case 'event': {
      const event = data as PresetData['event'];
      return {
        ...base,
        start: event.start,
        end: event.end,
        timezone: eventZone(event),
        location: event.location,
        registrationUrl: event.registrationUrl,
      } satisfies EventLayoutProps;
    }
    case 'doc': {
      const doc = data as PresetData['doc'];
      return {
        headline: base.headline,
        description: doc.description,
        section: doc.section,
        langCode: l.langCode,
      } satisfies DocEntryData;
    }
    case 'series':
    case 'part':
      return refusePreset(name, preset, 'renderEntry');
  }
}

function metadataOf(preset: PresetName, data: StoredEntry['data']): Partial<MetaData> {
  const image = data.ogImage ?? data.cover;
  const post = preset === 'post' ? (data as PresetData['post']) : undefined;
  const article = preset === 'post' || preset === 'doc';
  return {
    title: { default: data.title },
    description: data.description,
    openGraph: {
      type: article ? 'article' : 'website',
      description: data.description,
      ...(image ? { images: [{ url: image.src, alt: image.alt }] } : {}),
      ...(post
        ? {
            article: {
              publishedTime: post.date.toISOString(),
              modifiedTime: post.updated?.toISOString(),
              authors: post.author ? [post.author] : undefined,
              tags: post.tags,
            },
          }
        : {}),
    },
  };
}

/** The current entry (from `getStaticPaths` props, or `entry` from `findEntry`), its rendered body and headings, layout props and metadata; also fills the alternates. */
export async function renderEntry<N extends CollectionName>(
  astro: AstroGlobal,
  _name?: N,
  entry?: EntryProps
) {
  const { langCode, collection, key } = entry ?? (astro.props as EntryProps);
  const all = await linked(collection);
  const current = all.find((l) => l.key === key && l.langCode === langCode);
  if (!current) throw new Error(`No entry "${key}" in ${langCode} for collection "${collection}"`);

  const { preset, route } = settingsOf(collection);
  const { Content, headings } = await render(current.entry as never);
  const readingTime = readingMinutes(current.entry.body);

  const langsWithList = new Set<string>(
    preset === 'doc'
      ? []
      : I18N.languages
          .filter((l: Lang) => pagesFor(collection, all, l).length > 0)
          .map((l: Lang) => l.code)
  );
  astro.locals.blocksAlternates = entryAlternates(
    key,
    all,
    I18N.languages,
    route,
    SITE.trailingSlash ?? false,
    langsWithList
  );

  return {
    entry: current.entry as unknown as BlocksEntry<N>,
    Content,
    headings: headings as TocHeading[],
    langCode,
    readingTime,
    layout: toLayout(collection, current, readingTime) as LayoutByPreset[PresetOf<N>],
    metadata: metadataOf(preset, current.entry.data),
  };
}

/** Up to `n` featured entries in `langCode`, as list entries for CollectionList, each merged with the `card` mapper's output. */
export async function getFeatured<N extends CollectionName>(
  name: N,
  n: number,
  langCode: string,
  { card }: CardOptions<N> = {}
): Promise<CollectionListEntry[]> {
  const all = await linked(name);
  return inLang(all, langCode)
    .filter((l) => l.entry.data.featured)
    .slice(0, n)
    .map((l) => toMappedCard(name, l, card));
}
