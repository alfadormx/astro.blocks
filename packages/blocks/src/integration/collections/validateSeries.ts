import fs from 'node:fs';
import path from 'node:path';
import { load } from 'js-yaml';
import type { CollectionsConfig } from '../utils/configBuilder';
import { idsLayout, parseEntryId, parsePartKey, partKey, type LanguageLayout } from './paths';

export interface SeriesReport {
  errors: string[];
  warnings: string[];
}

interface SeriesFile {
  file: string;
  /** `undefined` when the front matter can't be read: the zod schema reports it later. */
  folders?: string[];
}

interface ContentFile {
  abs: string;
  lang: string;
  key: string;
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

// The id rule of define.ts's `entryId`, inlined so this module doesn't pull in its `astro/*` imports.
function contentFiles(
  dir: string,
  languages: string[],
  defaultLang: string
): { layout: LanguageLayout; files: ContentFile[] } {
  const names = fs.existsSync(dir)
    ? (fs.readdirSync(dir, { recursive: true }) as string[])
        .map((f) => f.split(path.sep).join('/'))
        .filter((f) => /\.mdx?$/.test(f))
        .sort()
    : [];
  const ids = names.map((f) => f.replace(/\.mdx?$/, ''));
  const layout = idsLayout(ids, languages);
  return {
    layout,
    files: names.map((f, i) => ({
      abs: path.join(dir, f),
      ...parseEntryId(ids[i], layout, defaultLang),
    })),
  };
}

function chapterFolders(abs: string): string[] | undefined {
  const match = FRONT_MATTER.exec(fs.readFileSync(abs, 'utf8'));
  if (!match) return undefined;
  try {
    const fm = load(match[1]) as { chapters?: unknown } | null;
    if (!fm || typeof fm !== 'object') return undefined;
    return Array.isArray(fm.chapters)
      ? fm.chapters
          .map((c: { folder?: unknown } | null) => c?.folder)
          .filter((f): f is string => typeof f === 'string')
      : [];
  } catch {
    return undefined;
  }
}

const sameFolders = (a: string[], b: string[]) =>
  a.length === b.length && a.every((f, i) => f === b[i]);

/** Checks every part collection's paths against its series' `chapters`; errors fail the build, warnings are logged. */
export function validateSeries({
  root,
  collections,
  languages,
  defaultLang,
}: {
  root: string;
  collections: CollectionsConfig;
  languages: string[];
  defaultLang: string;
}): SeriesReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rel = (abs: string) => path.relative(root, abs).split(path.sep).join('/');
  const entries = Object.entries(collections.entries);

  // Series collection → language → series key → file.
  const seriesFiles = new Map<string, Map<string, Map<string, SeriesFile>>>();
  for (const [name, settings] of entries) {
    if (settings.preset !== 'series') continue;
    const byLang = new Map<string, Map<string, SeriesFile>>();
    for (const { abs, lang, key } of contentFiles(
      path.resolve(root, settings.path),
      languages,
      defaultLang
    ).files) {
      if (!byLang.has(lang)) byLang.set(lang, new Map());
      byLang.get(lang)!.set(key, { file: rel(abs), folders: chapterFolders(abs) });
    }
    seriesFiles.set(name, byLang);
  }

  // Series collection → folders that hold its parts, one per part collection and language.
  const partRoots = new Map<string, string[]>();

  for (const [name, settings] of entries) {
    if (settings.preset !== 'part') continue;
    const fail = (message: string) => errors.push(`Collection "${name}": ${message}`);
    const dir = path.resolve(root, settings.path);
    const { layout, files } = contentFiles(dir, languages, defaultLang);
    if (settings.series) {
      const roots = layout === 'multi' ? languages.map((l) => path.join(dir, l)) : [dir];
      partRoots.set(settings.series, [...(partRoots.get(settings.series) ?? []), ...roots]);
    }

    const seen = new Map<string, string>();
    for (const { abs, lang, key } of files) {
      const file = rel(abs);
      let parsed;
      try {
        parsed = parsePartKey(key, settings.series !== undefined, file);
      } catch (error) {
        fail((error as Error).message);
        continue;
      }
      const cleaned = partKey(parsed);
      const twin = seen.get(`${lang}\0${cleaned}`);
      if (twin) {
        fail(`${twin} and ${file} both clean to key "${cleaned}" in ${lang}`);
        continue;
      }
      seen.set(`${lang}\0${cleaned}`, file);

      if (!settings.series || parsed.series === undefined) continue;
      const byLang = seriesFiles.get(settings.series);
      const owner =
        byLang?.get(lang)?.get(parsed.series) ?? byLang?.get(defaultLang)?.get(parsed.series);
      if (!owner) {
        fail(
          `${file} is in series "${parsed.series}", which has no entry in collection "${settings.series}"`
        );
        continue;
      }
      const { folders } = owner;
      if (folders === undefined) continue;
      const { chapterFolder } = parsed;
      if (folders.length === 0 && chapterFolder) {
        fail(
          `${file} is in chapter folder "${chapterFolder}", but ${owner.file} lists no chapters`
        );
      } else if (folders.length > 0 && !chapterFolder) {
        fail(
          `${file} sits directly in series "${parsed.series}", but ${owner.file} lists chapters; move it into a chapter folder`
        );
      } else if (chapterFolder && !folders.includes(chapterFolder)) {
        fail(
          `${file} is in chapter folder "${chapterFolder}", which ${owner.file} does not list in chapters`
        );
      }
    }
  }

  for (const [name, byLang] of seriesFiles) {
    const keys = new Set([...byLang.values()].flatMap((m) => [...m.keys()]));
    const order = [defaultLang, ...languages.filter((l) => l !== defaultLang)];
    for (const key of keys) {
      const translations = order
        .map((lang) => byLang.get(lang)?.get(key))
        .filter((s): s is SeriesFile => s !== undefined);
      const reference = translations.find((s) => s.folders !== undefined);
      if (!reference?.folders) continue;
      for (const other of translations) {
        if (other === reference || other.folders === undefined) continue;
        if (!sameFolders(other.folders, reference.folders)) {
          errors.push(
            `Collection "${name}": ${other.file} lists chapter folders [${other.folders.join(', ')}]; ${reference.file} lists [${reference.folders.join(', ')}]. Translations must list the same folders in the same order`
          );
        }
      }
      const roots = partRoots.get(name) ?? [];
      for (const folder of reference.folders) {
        if (!roots.some((r) => fs.existsSync(path.join(r, key, folder)))) {
          warnings.push(
            `Collection "${name}": ${reference.file} lists chapter folder "${folder}", but no part collection folder has it`
          );
        }
      }
    }
  }

  return { errors, warnings };
}
