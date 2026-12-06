import type { CollectionSort } from '../utils/configBuilder';

export interface RawEntryData {
  title: string;
  slug?: string;
  draft: boolean;
  date?: Date;
  start?: Date;
  end?: Date;
  order?: number;
  chapters?: { folder: string; title: string }[];
  duration?: number;
}

export interface RawEntry {
  id: string;
  data: RawEntryData;
}

export interface LinkedEntry<E extends RawEntry = RawEntry> {
  /** Filename without language folder or extension; shared by an entry's translations. */
  key: string;
  langCode: string;
  slug: string;
  entry: E;
}

export interface Lang {
  code: string;
  basePath: string;
}

export interface ListPage {
  currentPage: number;
  lastPage: number;
  url: { current: string; prev?: string; next?: string; first: string; last: string };
}

export interface Alternates {
  /** Where the language toggle sends each language. */
  toggle: Record<string, string>;
  /** Languages that really have this page, for `<link rel="alternate" hreflang>`. */
  hreflang: Record<string, string>;
}

export type LanguageLayout = 'multi' | 'single';

/** An id whose first folder is a language code (`en/hello`) makes the collection multi-language. */
export function idsLayout(ids: string[], languageCodes: string[]): LanguageLayout {
  return ids.some((id) => id.includes('/') && languageCodes.includes(id.split('/')[0]))
    ? 'multi'
    : 'single';
}

export function layoutOf(entries: RawEntry[], languageCodes: string[]): LanguageLayout {
  return idsLayout(
    entries.map((e) => e.id),
    languageCodes
  );
}

/** `en/hello` → { lang: 'en', key: 'hello' }; single-language ids use `defaultLang`. */
export function parseEntryId(
  id: string,
  layout: LanguageLayout,
  defaultLang: string
): { lang: string; key: string } {
  if (layout === 'single') return { lang: defaultLang, key: id };
  const slash = id.indexOf('/');
  return { lang: id.slice(0, slash), key: id.slice(slash + 1) };
}

export function linkEntries<E extends RawEntry>(
  entries: E[],
  defaultLang: string,
  languageCodes: string[]
): LinkedEntry<E>[] {
  const layout = layoutOf(entries, languageCodes);
  return entries.map((entry) => {
    const { lang, key } = parseEntryId(entry.id, layout, defaultLang);
    return { key, langCode: lang, slug: entry.data.slug ?? key, entry };
  });
}

export function filterDrafts<E extends RawEntry>(entries: E[], prod: boolean): E[] {
  return prod ? entries.filter((e) => !e.data.draft) : entries;
}

export interface PartKey {
  series?: string;
  /** Folder name as on disk (`01-basics`), matched against `chapters[].folder`. */
  chapterFolder?: string;
  chapter?: string;
  part: string;
  prefix?: number;
}

export interface LinkedPart<E extends RawEntry = RawEntry> extends LinkedEntry<E> {
  series?: string;
  chapter?: string;
  part: string;
  rank: number;
}

export interface Chapter<E extends RawEntry = RawEntry> {
  folder?: string;
  key?: string;
  title?: string;
  parts: LinkedPart<E>[];
}

const PREFIX = /^(\d+)-(.+)$/;

/** `01-intro` → { name: 'intro', prefix: 1 }; a name without a numeric prefix is kept whole. */
export function cleanSegment(segment: string): { name: string; prefix?: number } {
  const m = PREFIX.exec(segment);
  return m ? { name: m[2], prefix: Number(m[1]) } : { name: segment };
}

/** Depth after the language folder: with a series, `<series>/<part>` or `<series>/<chapter>/<part>`; without, `<part>` or `<chapter>/<part>`. */
export function parsePartKey(key: string, hasSeries: boolean, file: string): PartKey {
  const segments = key.split('/');
  const rest = hasSeries ? segments.slice(1) : segments;
  if (rest.length < 1 || rest.length > 2) {
    const expected = hasSeries
      ? '<series>/<part> or <series>/<chapter>/<part>'
      : '<part> or <chapter>/<part>';
    throw new Error(
      `Part ${file} is at ${key}, ${segments.length} level(s) deep; expected ${expected}`
    );
  }
  const part = cleanSegment(rest[rest.length - 1]);
  const chapterFolder = rest.length === 2 ? rest[0] : undefined;
  return {
    series: hasSeries ? segments[0] : undefined,
    chapterFolder,
    chapter: chapterFolder && cleanSegment(chapterFolder).name,
    part: part.name,
    prefix: part.prefix,
  };
}

export const partKey = (p: Pick<PartKey, 'series' | 'chapter' | 'part'>) =>
  [p.series, p.chapter, p.part].filter(Boolean).join('/');

export function linkParts<E extends RawEntry>(
  entries: E[],
  defaultLang: string,
  languageCodes: string[],
  hasSeries: boolean
): LinkedPart<E>[] {
  const layout = layoutOf(entries, languageCodes);
  return entries.map((entry) => {
    const { lang, key } = parseEntryId(entry.id, layout, defaultLang);
    const parsed = parsePartKey(key, hasSeries, entry.id);
    return {
      key: partKey(parsed),
      langCode: lang,
      slug: entry.data.slug ?? parsed.part,
      entry,
      series: parsed.series,
      chapter: parsed.chapter,
      part: parsed.part,
      rank: entry.data.order ?? parsed.prefix ?? Infinity,
    };
  });
}

// Compared with `<`: subtracting two unranked parts gives `Infinity - Infinity`, which is NaN.
export function comparePart(a: LinkedPart, b: LinkedPart): number {
  if (a.rank !== b.rank) return a.rank < b.rank ? -1 : 1;
  return a.entry.data.title.localeCompare(b.entry.data.title);
}

/** One series translation's parts, by its `chapters` list; with no chapters, one implicit chapter. */
export function groupChapters<E extends RawEntry>(
  parts: LinkedPart<E>[],
  series: LinkedEntry
): Chapter<E>[] {
  const own = parts
    .filter((p) => p.series === series.key && p.langCode === series.langCode)
    .sort(comparePart);
  const chapters = series.entry.data.chapters ?? [];
  if (chapters.length === 0) return [{ parts: own }];
  return chapters.map(({ folder, title }) => {
    const key = cleanSegment(folder).name;
    return { folder, key, title, parts: own.filter((p) => p.chapter === key) };
  });
}

/** In production, drops parts whose series (same language, else the default language) is a draft or missing. */
export function filterSeriesDrafts<E extends RawEntry>(
  parts: LinkedPart<E>[],
  series: LinkedEntry[],
  defaultLang: string,
  prod: boolean
): LinkedPart<E>[] {
  if (!prod) return parts;
  const find = (key: string, lang: string) =>
    series.find((s) => s.key === key && s.langCode === lang);
  return parts.filter((p) => {
    if (p.series === undefined) return true;
    const owner = find(p.series, p.langCode) ?? find(p.series, defaultLang);
    return owner !== undefined && !owner.entry.data.draft;
  });
}

const time = (d: Date | undefined) => d?.getTime() ?? 0;

/** An event is past once its end (or start, without an end) is before `now`. */
export function isPast(entry: RawEntry, now: Date): boolean {
  return time(entry.data.end ?? entry.data.start) < now.getTime();
}

export function sortEntries<E extends RawEntry>(
  entries: LinkedEntry<E>[],
  sort: CollectionSort,
  now: Date
): LinkedEntry<E>[] {
  const list = [...entries];
  const by = (f: (a: E, b: E) => number) => list.sort((a, b) => f(a.entry, b.entry));
  switch (sort) {
    case 'date-desc':
      return by((a, b) => time(b.data.date) - time(a.data.date));
    case 'date-asc':
      return by((a, b) => time(a.data.date) - time(b.data.date));
    case 'title-asc':
      return by((a, b) => a.data.title.localeCompare(b.data.title));
    case 'order-asc':
      return by(
        (a, b) =>
          (a.data.order ?? 0) - (b.data.order ?? 0) || a.data.title.localeCompare(b.data.title)
      );
    case 'start-asc': {
      const upcoming = list.filter((l) => !isPast(l.entry, now));
      const past = list.filter((l) => isPast(l.entry, now));
      upcoming.sort((a, b) => time(a.entry.data.start) - time(b.entry.data.start));
      past.sort((a, b) => time(b.entry.data.start) - time(a.entry.data.start));
      return [...upcoming, ...past];
    }
  }
}

export function withTrailingSlash(path: string, trailingSlash: boolean): string {
  if (trailingSlash) return path.endsWith('/') ? path : `${path}/`;
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

const langPrefix = (basePath: string) => (basePath === '/' ? '' : basePath.replace(/\/$/, ''));

export function entryUrl(
  langBasePath: string,
  route: string,
  slug: string,
  trailingSlash: boolean
): string {
  return withTrailingSlash(`${langPrefix(langBasePath)}${route}/${slug}`, trailingSlash);
}

/** A route's `lang` and `slug` params, as `collectionEntries` emits them. */
export interface EntryParams {
  lang?: string;
  slug?: string;
}

const langSegment = (basePath: string) => langPrefix(basePath).replace(/^\//, '');

/** Inverts the `lang` param: absent is the root language (else the default), set is a basePath segment. */
export function languageOfParam(
  langs: Lang[],
  defaultLang: string,
  lang?: string
): Lang | undefined {
  if (lang === undefined) {
    return (
      langs.find((l) => langSegment(l.basePath) === '') ?? langs.find((l) => l.code === defaultLang)
    );
  }
  return langs.find((l) => langSegment(l.basePath) === lang);
}

/** Every route param but `lang`, joined in route order: `[series]/[chapter]/[part]` and `[...path]` give the same path. */
export function pathOfParams(params: Record<string, string | undefined>): string {
  return Object.entries(params)
    .filter(([name, value]) => name !== 'lang' && value)
    .map(([, value]) => value)
    .join('/');
}

/** The entry a route's params point to: its slug in that language only, never another language's. */
export function resolveEntry<E extends RawEntry>(
  linked: LinkedEntry<E>[],
  langs: Lang[],
  defaultLang: string,
  params: EntryParams
): LinkedEntry<E> | undefined {
  const lang = languageOfParam(langs, defaultLang, params.lang);
  if (!lang || !params.slug) return undefined;
  return linked.find((l) => l.langCode === lang.code && l.slug === params.slug);
}

export interface TreePart<E extends RawEntry = RawEntry> extends LinkedPart<E> {
  /** 1-based, per language, continuous across chapters. */
  position: number;
  /** URL segments after the route: series slug, chapter key when shown, part slug. */
  segments: string[];
}

export interface TreeChapter<E extends RawEntry = RawEntry> {
  key?: string;
  title?: string;
  parts: TreePart<E>[];
}

export interface TreeSeries<E extends RawEntry = RawEntry, S extends RawEntry = RawEntry> {
  key: string;
  langCode: string;
  /** This language's series entry, else the default language's. */
  series: LinkedEntry<S>;
  chapters: TreeChapter<E>[];
}

export type SeriesTree<E extends RawEntry = RawEntry, S extends RawEntry = RawEntry> = TreeSeries<
  E,
  S
>[];

export interface LocatedPart<E extends RawEntry = RawEntry, S extends RawEntry = RawEntry> {
  series: TreeSeries<E, S>;
  chapter: TreeChapter<E>;
  part: TreePart<E>;
}

export const partSegments = (
  seriesSlug: string,
  chapter: string | undefined,
  partSlug: string,
  chapterSegment: boolean
) =>
  [seriesSlug, chapterSegment ? chapter : undefined, partSlug].filter(
    (s): s is string => s !== undefined
  );

export function partUrl(
  langBasePath: string,
  route: string,
  segments: string[],
  trailingSlash: boolean
): string {
  return withTrailingSlash(
    `${langPrefix(langBasePath)}${route}/${segments.join('/')}`,
    trailingSlash
  );
}

/** Per language, per series with parts in it: chapters in list order with positioned parts; chapters with no parts are left out. */
export function buildSeriesTree<E extends RawEntry, S extends RawEntry>(
  parts: LinkedPart<E>[],
  series: LinkedEntry<S>[],
  languageCodes: string[],
  defaultLang: string,
  chapterSegment: boolean,
  collection: string
): SeriesTree<E, S> {
  const find = (key: string, lang: string) =>
    series.find((s) => s.key === key && s.langCode === lang);
  const tree: SeriesTree<E, S> = [];
  for (const langCode of languageCodes) {
    const own = parts.filter((p) => p.langCode === langCode);
    for (const key of new Set(own.map((p) => p.series!))) {
      const owner = find(key, langCode) ?? find(key, defaultLang);
      if (!owner) continue;
      let position = 0;
      // groupChapters scopes by the series entry's language; a fallback owner is relabelled to this one.
      const chapters = groupChapters(own, { ...owner, langCode })
        .filter((c) => c.parts.length > 0)
        .map((c) => ({
          key: c.key,
          title: c.title,
          parts: c.parts.map((p) => ({
            ...p,
            position: ++position,
            segments: partSegments(owner.slug, p.chapter, p.slug, chapterSegment),
          })),
        }));
      tree.push({ key, langCode, series: owner, chapters });
    }
  }
  assertUniquePartUrls(tree, collection);
  return tree;
}

export const eachPart = <E extends RawEntry, S extends RawEntry>(
  tree: SeriesTree<E, S>
): LocatedPart<E, S>[] =>
  tree.flatMap((series) =>
    series.chapters.flatMap((chapter) => chapter.parts.map((part) => ({ series, chapter, part })))
  );

function assertUniquePartUrls(tree: SeriesTree, collection: string): void {
  const seen = new Map<string, string>();
  for (const { part } of eachPart(tree)) {
    const id = `${part.langCode}:${part.segments.join('/')}`;
    const other = seen.get(id);
    if (other) {
      throw new Error(
        `Collection "${collection}": parts "${other}" and "${part.key}" share the URL /${part.segments.join('/')} in ${part.langCode}`
      );
    }
    seen.set(id, part.key);
  }
}

/** The part a route's params point to, in that language only; any other depth or segment misses. */
export function resolvePart<E extends RawEntry, S extends RawEntry>(
  tree: SeriesTree<E, S>,
  langs: Lang[],
  defaultLang: string,
  params: Record<string, string | undefined>
): LocatedPart<E, S> | undefined {
  const lang = languageOfParam(langs, defaultLang, params.lang);
  const path = pathOfParams(params);
  if (!lang || !path) return undefined;
  return eachPart(tree).find(
    ({ part }) => part.langCode === lang.code && part.segments.join('/') === path
  );
}

export interface SeriesIndexPart {
  key: string;
  href: string;
  title: string;
  duration?: number;
  position: number;
  current: boolean;
}

export interface SeriesIndexChapter {
  key?: string;
  title?: string;
  /** Seconds; parts without a duration count 0. */
  duration: number;
  parts: SeriesIndexPart[];
}

export interface SeriesIndex {
  chapters: SeriesIndexChapter[];
  partCount: number;
  /** Seconds; parts without a duration count 0. */
  duration: number;
}

export interface PartNeighbours {
  prevButton?: { href: string; subtitle: string };
  nextButton?: { href: string; subtitle: string };
}

export const EMPTY_INDEX: SeriesIndex = { chapters: [], partCount: 0, duration: 0 };

export function seriesIndexOf(
  series: TreeSeries | undefined,
  urlOf: (part: TreePart) => string,
  currentKey?: string
): SeriesIndex {
  if (!series) return EMPTY_INDEX;
  const chapters = series.chapters.map((c) => {
    const parts = c.parts.map((p) => ({
      key: p.key,
      href: urlOf(p),
      title: p.entry.data.title,
      duration: p.entry.data.duration,
      position: p.position,
      current: p.key === currentKey,
    }));
    return {
      key: c.key,
      title: c.title,
      duration: parts.reduce((s, p) => s + (p.duration ?? 0), 0),
      parts,
    };
  });
  return {
    chapters,
    partCount: chapters.reduce((n, c) => n + c.parts.length, 0),
    duration: chapters.reduce((s, c) => s + c.duration, 0),
  };
}

/** Previous and next part across chapter boundaries, as Pager buttons; none when `currentKey` isn't in the index. */
export function partNeighbours(index: SeriesIndex, currentKey: string): PartNeighbours {
  const flat = index.chapters.flatMap((c) => c.parts);
  const i = flat.findIndex((p) => p.key === currentKey);
  if (i < 0) return {};
  const button = (p: SeriesIndexPart) => ({ href: p.href, subtitle: p.title });
  return {
    ...(i > 0 ? { prevButton: button(flat[i - 1]) } : {}),
    ...(i < flat.length - 1 ? { nextButton: button(flat[i + 1]) } : {}),
  };
}

/** Page 1 is the route itself; later pages are `<route>/page/<n>`. */
export function listUrl(
  langBasePath: string,
  route: string,
  page: number,
  trailingSlash: boolean
): string {
  const base = `${langPrefix(langBasePath)}${route}`;
  return withTrailingSlash(page > 1 ? `${base}/page/${page}` : base || '/', trailingSlash);
}

/** `pageSize` unset puts everything on one page; page 1 has no `page/1` param. */
export function paginate<T>(
  items: T[],
  pageSize: number | undefined,
  pageUrl: (page: number) => string
): { param: string | undefined; items: T[]; page: ListPage }[] {
  if (items.length === 0) return [];
  const size = pageSize && pageSize > 0 ? pageSize : items.length;
  const lastPage = Math.ceil(items.length / size);
  return Array.from({ length: lastPage }, (_, i) => {
    const n = i + 1;
    return {
      param: n === 1 ? undefined : `page/${n}`,
      items: items.slice(i * size, n * size),
      page: {
        currentPage: n,
        lastPage,
        url: {
          current: pageUrl(n),
          prev: n > 1 ? pageUrl(n - 1) : undefined,
          next: n < lastPage ? pageUrl(n + 1) : undefined,
          first: pageUrl(1),
          last: pageUrl(lastPage),
        },
      },
    };
  });
}

export function assertNoReservedSlug(linked: LinkedEntry[], collection: string): void {
  if (linked.some((l) => l.slug === 'page')) {
    throw new Error(`slug \`page\` is reserved in collection \`${collection}\``);
  }
}

/** Toggle: each translation's URL, else that language's list, else its home. hreflang: translations only. */
export function entryAlternates(
  key: string,
  linked: LinkedEntry[],
  langs: Lang[],
  route: string,
  trailingSlash: boolean,
  langsWithList: ReadonlySet<string>
): Alternates {
  const toggle: Record<string, string> = {};
  const hreflang: Record<string, string> = {};
  for (const lang of langs) {
    const translation = linked.find((l) => l.key === key && l.langCode === lang.code);
    if (translation) {
      toggle[lang.code] = hreflang[lang.code] = entryUrl(
        lang.basePath,
        route,
        translation.slug,
        trailingSlash
      );
    } else if (langsWithList.has(lang.code)) {
      toggle[lang.code] = listUrl(lang.basePath, route, 1, trailingSlash);
    } else {
      toggle[lang.code] = withTrailingSlash(lang.basePath, trailingSlash);
    }
  }
  return { toggle, hreflang };
}

/** Toggle: the translation, else that language's series page, else its series list, else its home. hreflang: translations only. */
export function partAlternates(
  key: string,
  seriesKey: string,
  tree: SeriesTree,
  series: LinkedEntry[],
  langs: Lang[],
  route: string,
  seriesRoute: string,
  trailingSlash: boolean,
  langsWithSeriesList: ReadonlySet<string>
): Alternates {
  const toggle: Record<string, string> = {};
  const hreflang: Record<string, string> = {};
  const parts = eachPart(tree);
  for (const lang of langs) {
    const translation = parts.find(({ part }) => part.key === key && part.langCode === lang.code);
    const owner = series.find((s) => s.key === seriesKey && s.langCode === lang.code);
    if (translation) {
      toggle[lang.code] = hreflang[lang.code] = partUrl(
        lang.basePath,
        route,
        translation.part.segments,
        trailingSlash
      );
    } else if (owner) {
      toggle[lang.code] = entryUrl(lang.basePath, seriesRoute, owner.slug, trailingSlash);
    } else if (langsWithSeriesList.has(lang.code)) {
      toggle[lang.code] = listUrl(lang.basePath, seriesRoute, 1, trailingSlash);
    } else {
      toggle[lang.code] = withTrailingSlash(lang.basePath, trailingSlash);
    }
  }
  return { toggle, hreflang };
}

/** Same page number where that language has it, else page 1; a language with no list links home. */
export function listAlternates(
  pageNumber: number,
  lastPageByLang: Record<string, number>,
  langs: Lang[],
  route: string,
  trailingSlash: boolean
): Alternates {
  const toggle: Record<string, string> = {};
  const hreflang: Record<string, string> = {};
  for (const lang of langs) {
    const last = lastPageByLang[lang.code];
    if (!last) {
      toggle[lang.code] = withTrailingSlash(lang.basePath, trailingSlash);
      continue;
    }
    const page = pageNumber <= last ? pageNumber : 1;
    toggle[lang.code] = hreflang[lang.code] = listUrl(lang.basePath, route, page, trailingSlash);
  }
  return { toggle, hreflang };
}

/** One shared load per key while `enabled`; a rejected load is forgotten so the next call retries. */
export function memoByKey<T>(
  load: (key: string) => Promise<T>,
  enabled: boolean
): (key: string) => Promise<T> {
  if (!enabled) return load;
  const cache = new Map<string, Promise<T>>();
  return (key) => {
    let hit = cache.get(key);
    if (!hit) {
      hit = load(key).catch((error: unknown) => {
        cache.delete(key);
        throw error;
      });
      cache.set(key, hit);
    }
    return hit;
  };
}
