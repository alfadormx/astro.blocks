import type { AstroGlobal } from 'astro';
import type { z } from 'astro/zod';
import { getCollection, render, type CollectionEntry, type CollectionKey } from 'astro:content';
import { COLLECTIONS, I18N, SITE } from 'site-config';
import { mergeConfigs } from '#utils/mergeConfigs';
import type { CaseStudyCardProps } from '#types/casestudycard.types';
import type { CollectionListEntry, CollectionListPage } from '#types/collectionlist.types';
import type { EventCardProps } from '#types/eventcard.types';
import type { PostCardProps } from '#types/postcard.types';
import type { SeriesCardProps } from '#types/seriescard.types';
import type { MetaData } from '#types/metadata.types';
import type { CaseStudyLayoutProps } from '#types/casestudylayout.types';
import type { EventLayoutProps } from '#types/eventlayout.types';
import type { PartLayoutProps } from '#types/partlayout.types';
import type { PostLayoutProps } from '#types/postlayout.types';
import type { SeriesLayoutProps } from '#types/serieslayout.types';
import type { TocHeading } from '#types/toc.types';
import type { CollectionSettings, PresetName } from '../utils/configBuilder';
import {
  assertNoReservedSlug,
  buildPartTree,
  buildSeriesTree,
  comparePart,
  eachPart,
  EMPTY_INDEX,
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
  partAlternates,
  partNeighbours,
  partUrl,
  pathOfParams,
  resolveEntry,
  resolvePart,
  seriesIndexOf,
  sortEntries,
  type EntryParams,
  type LinkedEntry,
  type LinkedPart,
  type LocatedPart,
  type SeriesIndex,
  type TreePart,
} from './paths';
import type { PresetSchemas } from './presets';
import { readingMinutes } from './readingTime';

export type {
  EntryParams,
  PartNeighbours,
  SeriesIndex,
  SeriesIndexChapter,
  SeriesIndexPart,
} from './paths';

export type CollectionName = keyof AstroBlocks.CollectionRegistry;
type PresetOf<N extends CollectionName> = AstroBlocks.CollectionRegistry[N] & PresetName;
type PresetData = { [P in PresetName]: z.output<PresetSchemas[P]> };

/** Entry data of collection `N`: its preset's fields plus its `extend` fields, as `content.config.ts` declares them. */
export type EntryData<N extends CollectionName> = N extends CollectionKey
  ? CollectionEntry<N>['data']
  : PresetData[PresetOf<N>];

type SeriesOf<N extends CollectionName> = N extends keyof AstroBlocks.SeriesRegistry
  ? AstroBlocks.SeriesRegistry[N] & CollectionName
  : never;

type PartSeries<N extends CollectionName> = {
  key: string;
  slug: string;
  data: EntryData<SeriesOf<N>>;
};

// Only part collections named in SeriesRegistry have a series; the rest are single-level.
// Distributes so the wide `PartInfo` (every collection) keeps `series` optional.
type WithSeries<N extends CollectionName, S> = N extends unknown
  ? [SeriesOf<N>] extends [never]
    ? { series?: undefined }
    : { series: S }
  : never;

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

interface LayoutByPreset {
  post: PostLayoutProps;
  caseStudy: CaseStudyLayoutProps;
  event: EventLayoutProps;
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

function refusePreset(name: string, preset: PresetName, helper: string): never {
  throw new Error(`Collection "${name}" uses the ${preset} preset, which ${helper} does not serve`);
}

function assertFlatPreset(name: string, helper: string): void {
  const { preset } = settingsOf(name);
  if (preset === 'series' || preset === 'part') refusePreset(name, preset, helper);
}

function assertCardPreset(name: string, helper: string, refused: readonly PresetName[]): void {
  const { preset } = settingsOf(name);
  if (refused.includes(preset)) refusePreset(name, preset, helper);
}

function assertPreset(name: string, preset: 'series' | 'part', helper: string): void {
  const settings = settingsOf(name);
  if (settings.preset !== preset) {
    throw new Error(
      `Collection "${name}" uses the ${settings.preset} preset; ${helper} serves ${preset} collections`
    );
  }
}

const langOf = (code: string): Lang => I18N.languages.find((l: Lang) => l.code === code)!;
const trailingSlash = () => SITE.trailingSlash ?? false;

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
  /** The entry's chapter, in a part collection without a series that lists chapters. */
  chapter?: { key: string; title: string };
}

/** Every entry in `langCode`, in the collection's sort order, with its URL; a part collection without a series lists its parts in chapter, then part order, each with its chapter. */
export async function collectionIndex<N extends CollectionName>(
  name: N,
  langCode: string
): Promise<IndexEntry<N>[]> {
  const { preset, series } = settingsOf(name);
  if (preset === 'part' && !series) {
    const href = partHref(name);
    return eachPart(await loadTree(name))
      .filter(({ part }) => part.langCode === langCode)
      .map(({ chapter, part }) => ({
        key: part.key,
        href: href(part),
        data: part.entry.data as EntryData<N>,
        ...(chapter.key !== undefined
          ? { chapter: { key: chapter.key, title: chapter.title! } }
          : {}),
      }));
  }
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
  assertCardPreset(name, 'collectionPages', ['part']);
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

function toCardEntry(
  name: string,
  l: LinkedEntry<StoredEntry>,
  facts?: SeriesFacts
): CollectionListEntry {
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
    case 'series':
      return { preset, ...base, partCount: facts?.partCount ?? 0, duration: facts?.duration ?? 0 };
    case 'part':
      return refusePreset(name, preset, 'a card');
  }
}

interface CardPropsByPreset {
  post: PostCardProps;
  caseStudy: CaseStudyCardProps;
  event: EventCardProps;
  series: SeriesCardProps;
}

type CardlessPreset = 'part';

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

/** Orders two entries of collection `N`; applied after the config.yaml sort, which it keeps for ties. */
export type EntrySort<N extends CollectionName> = (a: EntryData<N>, b: EntryData<N>) => number;

export interface RenderListOptions<N extends CollectionName> extends CardOptions<N> {
  sort?: EntrySort<N>;
}

function applySort<N extends CollectionName, E extends LinkedEntry<StoredEntry>>(
  entries: E[],
  sort: EntrySort<N> | undefined
): E[] {
  if (!sort) return entries;
  return [...entries].sort((a, b) =>
    sort(a.entry.data as EntryData<N>, b.entry.data as EntryData<N>)
  );
}

function toMappedCard<N extends CollectionName>(
  name: string,
  l: LinkedEntry<StoredEntry>,
  card: CardMapper<N> | undefined,
  facts?: SeriesFacts
): CollectionListEntry {
  const projected = toCardEntry(name, l, facts);
  if (!card) return projected;
  const { href, langCode, preset } = projected;
  return mergeConfigs<CollectionListEntry>({}, projected, card(l.entry.data as EntryData<N>), {
    href,
    langCode,
    preset,
  } as Partial<CollectionListEntry>);
}

/** Entries and pager for the current list page; also fills the language toggle's alternates. `sort` reorders entries before pagination, keeping page counts. Name the collection to type the `card` mapper's and `sort` comparator's arguments. */
export async function renderList<N extends CollectionName = CollectionName>(
  astro: AstroGlobal,
  _name?: N,
  { card, sort }: RenderListOptions<N> = {}
): Promise<{ langCode: string; entries: CollectionListEntry[]; page: CollectionListPage }> {
  const { langCode, collection, pageNumber } = astro.props as ListProps;
  assertCardPreset(collection, 'renderList', ['part']);
  const all = await linked(collection);
  const facts =
    settingsOf(collection).preset === 'series' ? await seriesFactsOf(collection) : undefined;
  const lang = I18N.languages.find((l: Lang) => l.code === langCode)!;
  const pages = pagesFor(collection, applySort(all, sort), lang);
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
    entries: current.items.map((l) => toMappedCard(collection, l, card, facts?.(l))),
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
): PostLayoutProps | CaseStudyLayoutProps | EventLayoutProps {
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
    case 'series':
    case 'part':
      return refusePreset(name, preset, 'renderEntry');
  }
}

function toSeriesLayout(
  l: LinkedEntry<StoredEntry>,
  index: SeriesIndex,
  headings: TocHeading[]
): SeriesLayoutProps {
  const data = l.entry.data;
  return {
    headline: { title: data.title, subtitle: data.description },
    image: imageOf(data.cover),
    tags: data.tags,
    langCode: l.langCode,
    index,
    headings,
  };
}

function toPartLayout(
  located: LocatedPart<StoredEntry, StoredEntry>,
  index: SeriesIndex,
  headings: TocHeading[],
  series: { label: string; href: string } | undefined
): PartLayoutProps {
  const data = located.part.entry.data as PresetData['part'];
  return {
    headline: { title: data.title, subtitle: data.description },
    image: imageOf(data.cover),
    tags: data.tags,
    langCode: located.part.langCode,
    ...(series ? { series } : {}),
    index,
    headings,
    ...(data.video ? { video: { source: data.video } } : {}),
  };
}

function metadataOf(preset: PresetName, data: StoredEntry['data']): Partial<MetaData> {
  const image = data.ogImage ?? data.cover;
  const post = preset === 'post' ? (data as PresetData['post']) : undefined;
  const article = preset === 'post' || preset === 'part';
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

async function renderBody(l: LinkedEntry<StoredEntry>) {
  const { Content, headings } = await render(l.entry as never);
  return { Content, headings: headings as TocHeading[], readingTime: readingMinutes(l.entry.body) };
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
  const { Content, headings, readingTime } = await renderBody(current);

  const langsWithList = new Set<string>(
    I18N.languages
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
    headings,
    langCode,
    readingTime,
    layout: toLayout(collection, current, readingTime) as LayoutByPreset[PresetOf<N>],
    metadata: metadataOf(preset, current.entry.data),
  };
}

export interface FeaturedOptions<N extends CollectionName> extends RenderListOptions<N> {
  /** Keeps an entry when true; applied with `featured`, before `n`. */
  filter?: (data: EntryData<N>) => boolean;
}

/** Up to `n` featured entries in `langCode`, as list entries for CollectionList: `filter` and `sort` apply before `n`, then the `card` mapper merges over each. */
export async function getFeatured<N extends CollectionName>(
  name: N,
  n: number,
  langCode: string,
  { card, sort, filter }: FeaturedOptions<N> = {}
): Promise<CollectionListEntry[]> {
  assertCardPreset(name, 'getFeatured', ['part']);
  const all = await linked(name);
  const picked = applySort(
    inLang(all, langCode).filter(
      (l) => l.entry.data.featured && (!filter || filter(l.entry.data as EntryData<N>))
    ),
    sort
  ).slice(0, n);
  const facts = settingsOf(name).preset === 'series' ? await seriesFactsOf(name) : undefined;
  return picked.map((l) => toMappedCard(name, l, card, facts?.(l)));
}

export type SeriesProps = EntryProps;
export type RouteParams = Record<string, string | undefined>;

/** `getStaticPaths` for `[series].astro`: one path per series per language it is written in. */
export async function seriesPaths(name: CollectionName) {
  assertPreset(name, 'series', 'seriesPaths');
  const all = await linked(name);
  return I18N.languages.flatMap((lang: Lang) =>
    inLang(all, lang.code).map((l) => ({
      params: { lang: langParam(lang), series: l.slug },
      props: { langCode: lang.code, collection: name, key: l.key } as SeriesProps,
    }))
  );
}

/** The series a request's params point to; `undefined` for an unknown slug, a missing translation or a draft in production. */
export async function findSeries(
  name: CollectionName,
  params: RouteParams
): Promise<SeriesProps | undefined> {
  assertPreset(name, 'series', 'findSeries');
  const found = resolveEntry(await linked(name), I18N.languages, I18N.default, {
    lang: params.lang,
    slug: pathOfParams(params),
  });
  return found && { langCode: found.langCode, collection: name, key: found.key };
}

/** The current series (from `seriesPaths` props, or `found` from `findSeries`), its rendered body, metadata, index and `layout` (the `SeriesLayout` props); also fills the alternates. The index comes from the first part collection in config.yaml that names this series. */
export async function renderSeries<N extends CollectionName>(
  astro: AstroGlobal,
  _name?: N,
  found?: SeriesProps
) {
  const { langCode, collection, key } = found ?? (astro.props as SeriesProps);
  assertPreset(collection, 'series', 'renderSeries');
  const all = await linked(collection);
  const current = all.find((l) => l.key === key && l.langCode === langCode);
  if (!current) throw new Error(`No series "${key}" in ${langCode} for collection "${collection}"`);
  const body = await renderBody(current);
  const langsWithList = new Set<string>(
    I18N.languages.filter((l: Lang) => inLang(all, l.code).length > 0).map((l: Lang) => l.code)
  );
  astro.locals.blocksAlternates = entryAlternates(
    key,
    all,
    I18N.languages,
    settingsOf(collection).route,
    trailingSlash(),
    langsWithList
  );
  const partCollection = partCollectionOf(collection);
  const index = partCollection
    ? await seriesIndex(partCollection as CollectionName, key, langCode)
    : EMPTY_INDEX;
  return {
    entry: current.entry as unknown as BlocksEntry<N>,
    Content: body.Content,
    headings: body.headings,
    langCode,
    metadata: metadataOf('series', current.entry.data),
    index,
    layout: toSeriesLayout(current, index, body.headings),
  };
}

export type PartProps = EntryProps;

export type PartInfo<N extends CollectionName = CollectionName> = {
  key: string;
  langCode: string;
  slug: string;
  data: EntryData<N>;
  position: number;
  chapter: { key?: string; title?: string };
} & WithSeries<N, PartSeries<N>>;

type PartPlace<N extends CollectionName> = {
  position: number;
  chapter: { key?: string; title?: string };
} & WithSeries<N, PartSeries<N> & { href: string }>;

/** Part URL base: the collection's own `route`, else its series collection's, else `/<series>`, else `/<name>`. */
function partRoute(name: string): string {
  const { route, series } = COLLECTIONS.entries[name];
  if (route) return route;
  return series ? (COLLECTIONS.entries[series]?.route ?? `/${series}`) : `/${name}`;
}

const partHref = (name: string) => (p: TreePart) =>
  partUrl(langOf(p.langCode).basePath, partRoute(name), p.segments, trailingSlash());

// Same lifetime as loadLinked: one tree per part collection per process in production.
const loadTree = memoByKey(
  async (name) => {
    const { series, chapterSegment, chapters } = settingsOf(name);
    const codes = I18N.languages.map((l: Lang) => l.code);
    if (!series) {
      return buildPartTree<StoredEntry, StoredEntry>(
        (await linked(name)) as LinkedPart<StoredEntry>[],
        chapters ?? [],
        codes,
        chapterSegment ?? true,
        name
      );
    }
    const [parts, owners] = await Promise.all([linked(name), linked(series)]);
    return buildSeriesTree(
      parts as LinkedPart<StoredEntry>[],
      owners,
      codes,
      I18N.default,
      chapterSegment ?? true,
      name
    );
  },
  import.meta.env.PROD
);

function partCollectionOf(seriesName: string): string | undefined {
  return Object.entries(COLLECTIONS.entries as Record<string, CollectionSettings>).find(
    ([, s]) => s.preset === 'part' && s.series === seriesName
  )?.[0];
}

type SeriesFacts = Pick<SeriesIndex, 'partCount' | 'duration'>;

// One tree load per list; the (key, language) lookup is seriesIndex's, so cards and series pages agree.
async function seriesFactsOf(
  seriesName: string
): Promise<(l: LinkedEntry<StoredEntry>) => SeriesFacts> {
  const partCollection = partCollectionOf(seriesName);
  if (!partCollection) return () => EMPTY_INDEX;
  const tree = await loadTree(partCollection);
  return (l) => {
    const { partCount, duration } = seriesIndexOf(
      tree.find((s) => s.key === l.key && s.langCode === l.langCode),
      partHref(partCollection)
    );
    return { partCount, duration };
  };
}

const partInfo = <N extends CollectionName>({
  series,
  chapter,
  part,
}: LocatedPart<StoredEntry, StoredEntry>): PartInfo<N> =>
  ({
    key: part.key,
    langCode: part.langCode,
    slug: part.slug,
    data: part.entry.data as EntryData<N>,
    position: part.position,
    chapter: { key: chapter.key, title: chapter.title },
    ...(series.series
      ? { series: { key: series.key!, slug: series.series.slug, data: series.series.entry.data } }
      : {}),
  }) as PartInfo<N>;

/** `getStaticPaths` for `[series]/[chapter]/[part].astro` (or `[series]/[part].astro`), or `[chapter]/[part].astro` for a collection without a series; `filter` keeps a subset, such as the free parts. */
export async function partPaths<N extends CollectionName>(
  name: N,
  { filter }: { filter?: (part: PartInfo<N>) => boolean } = {}
) {
  assertPreset(name, 'part', 'partPaths');
  const { chapterSegment } = settingsOf(name);
  return eachPart(await loadTree(name))
    .filter((located) => !filter || filter(partInfo<N>(located)))
    .map(({ series, chapter, part }) => ({
      params: {
        lang: langParam(langOf(part.langCode)),
        ...(series.series ? { series: series.series.slug } : {}),
        ...(chapterSegment !== false && chapter.key ? { chapter: chapter.key } : {}),
        part: part.slug,
      },
      props: { langCode: part.langCode, collection: name, key: part.key } as PartProps,
    }));
}

/** The part a request's params point to, as `renderPart` props; `undefined` for an unknown series, chapter or part, a missing translation or a draft in production. */
export async function findPart(
  name: CollectionName,
  params: RouteParams
): Promise<PartProps | undefined> {
  assertPreset(name, 'part', 'findPart');
  const found = resolvePart(await loadTree(name), I18N.languages, I18N.default, params);
  return found && { langCode: found.part.langCode, collection: name, key: found.part.key };
}

/** The current part (from `partPaths` props, or `found` from `findPart`), its rendered body, metadata, place in its series and `layout`, the PartLayout props; also fills the alternates. */
export async function renderPart<N extends CollectionName>(
  astro: AstroGlobal,
  _name?: N,
  found?: PartProps
) {
  const { langCode, collection, key } = found ?? (astro.props as PartProps);
  assertPreset(collection, 'part', 'renderPart');
  const tree = await loadTree(collection);
  const located = eachPart(tree).find(({ part }) => part.key === key && part.langCode === langCode);
  if (!located) throw new Error(`No part "${key}" in ${langCode} for collection "${collection}"`);
  const seriesName = settingsOf(collection).series;
  const owners = seriesName ? await linked(seriesName) : [];
  const langsWithSeriesList = new Set<string>(
    I18N.languages.filter((l: Lang) => inLang(owners, l.code).length > 0).map((l: Lang) => l.code)
  );
  astro.locals.blocksAlternates = partAlternates(
    key,
    located.series.key,
    tree,
    owners,
    I18N.languages,
    partRoute(collection),
    seriesName ? settingsOf(seriesName).route : partRoute(collection),
    trailingSlash(),
    langsWithSeriesList
  );
  const body = await renderBody(located.part);
  const info = partInfo<N>(located);
  const index = seriesIndexOf(located.series, partHref(collection), key);
  const seriesLink =
    seriesName && info.series
      ? {
          label: info.series.data.title,
          href: entryUrl(
            langOf(langCode).basePath,
            settingsOf(seriesName).route,
            info.series.slug,
            trailingSlash()
          ),
        }
      : undefined;
  return {
    entry: located.part.entry as unknown as BlocksEntry<N>,
    Content: body.Content,
    headings: body.headings,
    langCode,
    metadata: metadataOf('part', located.part.entry.data),
    readingTime: body.readingTime,
    part: {
      position: info.position,
      chapter: info.chapter,
      ...(seriesLink ? { series: { ...info.series!, href: seriesLink.href } } : {}),
    } as PartPlace<N>,
    index,
    neighbours: partNeighbours(index),
    layout: toPartLayout(located, index, body.headings, seriesLink),
  };
}

/** A series' chapters and parts in `langCode` (`seriesKey` undefined for a part collection without a series), with positions, URLs, part count and total duration; `currentKey` flags one part. */
export async function seriesIndex(
  partCollection: CollectionName,
  seriesKey: string | undefined,
  langCode: string,
  currentKey?: string
): Promise<SeriesIndex> {
  assertPreset(partCollection, 'part', 'seriesIndex');
  const { series } = settingsOf(partCollection);
  if (series && seriesKey === undefined) {
    throw new Error(
      `Collection "${partCollection}" names series "${series}"; seriesIndex needs a series key`
    );
  }
  if (!series && seriesKey !== undefined) {
    throw new Error(
      `Collection "${partCollection}" names no series; seriesIndex takes undefined, not series "${seriesKey}"`
    );
  }
  const tree = await loadTree(partCollection);
  return seriesIndexOf(
    tree.find((s) => s.key === seriesKey && s.langCode === langCode),
    partHref(partCollection),
    currentKey
  );
}
