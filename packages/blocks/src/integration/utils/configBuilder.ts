import type { MetaData } from '#types/metadata.types';
import { mergeConfigs } from '#utils/mergeConfigs';
import { cleanSegment } from '../collections/paths';

export type Config = {
  site?: SiteConfig;
  metadata?: MetaDataConfig;
  i18n?: I18NConfig;
  analytics?: AnalyticsConfig;
  collections?: RawCollectionsConfig;
};

export interface SiteConfig {
  name: string;
  site?: string;
  base?: string;
  trailingSlash?: boolean;
  googleSiteVerificationId?: string;
}

export interface MetaDataConfig extends Omit<MetaData, 'title'> {
  title?: {
    default: string;
    template: string;
  };
}

export interface I18NLanguage {
  code: string;
  locale: string;
  basePath: string;
  direction: 'ltr' | 'rtl';
  label: string;
}

export interface I18NConfig {
  default: string;
  languages: I18NLanguage[];
}

export interface AnalyticsConfig {
  vendors?: {
    googleAnalytics?: {
      id: string;
      partytown?: boolean;
    };
  };
}

export type PresetName = 'post' | 'caseStudy' | 'event' | 'series' | 'part';
const PRESETS: PresetName[] = ['post', 'caseStudy', 'event', 'series', 'part'];
export type CollectionSort = 'date-desc' | 'date-asc' | 'start-asc' | 'title-asc' | 'order-asc';

const DEFAULT_SORT: Record<PresetName, CollectionSort> = {
  post: 'date-desc',
  caseStudy: 'date-desc',
  event: 'start-asc',
  series: 'title-asc',
  // Parts are ranked structurally (comparePart); sortEntries never reads this.
  part: 'order-asc',
};

export interface ChapterSetting {
  folder: string;
  title: string;
}

export interface RawCollectionSettings {
  preset: PresetName;
  route?: string;
  path?: string;
  sort?: CollectionSort;
  pageSize?: number;
  series?: string;
  chapterSegment?: boolean;
  chapters?: ChapterSetting[];
}

export type RawCollectionsConfig = { timezone?: string } & {
  [name: string]: RawCollectionSettings | string | undefined;
};

export interface CollectionSettings {
  preset: PresetName;
  route?: string;
  /** Content folder relative to the project root (default: `src/content/<name>`). */
  path: string;
  /** Resolved sort (default: `start-asc` for `event`, `title-asc` for `series`, else `date-desc`). */
  sort: CollectionSort;
  pageSize?: number;
  /** Series collection a part collection belongs to. */
  series?: string;
  /** Part collections only: put the chapter folder in part URLs (default `true`). */
  chapterSegment?: boolean;
  /** Part collections without a series: chapter folders and titles, in order (default `[]`). */
  chapters?: ChapterSetting[];
}

export interface CollectionsConfig {
  timezone?: string;
  entries: Record<string, CollectionSettings>;
}

const DEFAULT_SITE_NAME = 'Website';

const getSite = (config: Config) => {
  const _default = {
    name: DEFAULT_SITE_NAME,
    site: undefined,
    base: '/',
    trailingSlash: false,

    googleSiteVerificationId: '',
  };

  return mergeConfigs<SiteConfig>({}, _default, config?.site);
};

const getMetadata = (config: Config) => {
  const siteConfig = getSite(config);

  const _default = {
    title: {
      default: siteConfig?.name || DEFAULT_SITE_NAME,
      template: '%s',
    },
    description: '',
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: 'website',
    },
  };

  return mergeConfigs<MetaDataConfig>({}, _default, config?.metadata);
};

const LANGUAGE_FIELDS = ['code', 'locale', 'basePath', 'direction', 'label'] as const;

const assertI18N = ({ default: defaultCode, languages }: I18NConfig) => {
  if (!Array.isArray(languages) || languages.length === 0) {
    throw new Error('i18n.languages is empty');
  }
  languages.forEach((language, index) => {
    const at = language?.code
      ? `i18n.languages[${index}] ("${language.code}")`
      : `i18n.languages[${index}]`;
    for (const field of LANGUAGE_FIELDS) {
      if (language?.[field] == null || language[field] === '') {
        throw new Error(`${at} is missing "${field}"`);
      }
    }
  });
  const codes = languages.map((language) => language.code);
  if (!codes.includes(defaultCode)) {
    throw new Error(`i18n.default "${defaultCode}" is not one of ${codes.join(', ')}`);
  }
};

export const getI18N = (config: Config) => {
  const _default = {
    default: 'en',
    languages: [
      {
        code: 'en',
        locale: 'en-US',
        basePath: '/',
        direction: 'ltr' as const,
        label: 'English',
      },
    ],
  };

  const value = mergeConfigs<I18NConfig>({}, _default, config?.i18n);
  assertI18N(value);
  return value;
};

const getAnalytics = (config: Config) => {
  const _default = {
    vendors: {},
  };

  return mergeConfigs<AnalyticsConfig>({}, _default, config?.analytics);
};

export const getCollections = (config: Config): CollectionsConfig => {
  const { timezone, ...rest } = config?.collections ?? {};
  const entries: Record<string, CollectionSettings> = {};
  for (const [name, raw] of Object.entries(rest)) {
    if (!raw || typeof raw !== 'object') continue;
    if (!PRESETS.includes(raw.preset)) {
      throw new Error(
        `Collection "${name}" has unknown preset "${raw.preset}"; use one of ${PRESETS.join(', ')}`
      );
    }
    if (raw.preset === 'part' && raw.sort !== undefined) {
      throw new Error(
        `Collection "${name}" sets sort, but part order comes from \`order\` and file-name prefixes`
      );
    }
    if (raw.series !== undefined) {
      if (raw.preset !== 'part') {
        throw new Error(`Collection "${name}" sets series, which only a part collection takes`);
      }
      const target = rest[raw.series];
      if (!target || typeof target !== 'object') {
        throw new Error(
          `Collection "${name}" names series "${raw.series}", which is not declared in config.yaml`
        );
      }
      if (target.preset !== 'series') {
        throw new Error(
          `Collection "${name}" names series "${raw.series}", whose preset is "${target.preset}", not "series"`
        );
      }
    }
    if (raw.chapterSegment !== undefined) {
      if (raw.preset !== 'part') {
        throw new Error(
          `Collection "${name}" sets chapterSegment, which only a part collection takes`
        );
      }
      if (typeof raw.chapterSegment !== 'boolean') {
        throw new Error(
          `Collection "${name}" has chapterSegment ${JSON.stringify(raw.chapterSegment)}; use true or false`
        );
      }
    }
    if (raw.chapters !== undefined) {
      if (raw.preset !== 'part') {
        throw new Error(`Collection "${name}" sets chapters, which only a part collection takes`);
      }
      if (raw.series !== undefined) {
        throw new Error(
          `Collection "${name}" sets chapters, but its chapters come from the series entry in "${raw.series}"`
        );
      }
      if (
        !Array.isArray(raw.chapters) ||
        raw.chapters.some((c) => !c || typeof c.folder !== 'string' || typeof c.title !== 'string')
      ) {
        throw new Error(
          `Collection "${name}" has malformed chapters; use a list of { folder, title } strings`
        );
      }
      const folderOf = new Map<string, string>();
      for (const { folder } of raw.chapters) {
        const key = cleanSegment(folder).name;
        const twin = folderOf.get(key);
        if (twin !== undefined) {
          throw new Error(
            `Collection "${name}" lists chapter folders "${twin}" and "${folder}", which both clean to "${key}"`
          );
        }
        folderOf.set(key, folder);
      }
    }
    entries[name] = {
      preset: raw.preset,
      route: raw.route,
      path: raw.path ?? `src/content/${name}`,
      sort: raw.sort ?? DEFAULT_SORT[raw.preset],
      pageSize: raw.pageSize,
      series: raw.series,
      ...(raw.preset === 'part'
        ? {
            chapterSegment: raw.chapterSegment ?? true,
            ...(raw.series ? {} : { chapters: raw.chapters ?? [] }),
          }
        : {}),
    };
  }
  return { timezone: typeof timezone === 'string' ? timezone : undefined, entries };
};

export default (config: Config) => ({
  SITE: getSite(config),
  I18N: getI18N(config),
  METADATA: getMetadata(config),
  ANALYTICS: getAnalytics(config),
  COLLECTIONS: getCollections(config),
});
