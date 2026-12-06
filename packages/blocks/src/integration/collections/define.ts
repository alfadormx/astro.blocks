import fs from 'node:fs';
import path from 'node:path';
import { defineCollection, type CollectionConfig } from 'astro/content/config';
import { glob } from 'astro/loaders';
import type { z } from 'astro/zod';
import { loadConfigSync } from '../utils/loadConfig';
import {
  getCollections,
  getI18N,
  type CollectionsConfig,
  type Config,
  type PresetName,
} from '../utils/configBuilder';
import { presetSchemas, type PresetSchemas } from './presets';

type Registry = AstroBlocks.CollectionRegistry;
type Name = keyof Registry;
type PresetSchemaOf<N extends Name> = PresetSchemas[Registry[N] & PresetName];
type PresetShape<N extends Name> = PresetSchemaOf<N>['shape'];

/** Extra frontmatter fields per collection, merged into its preset's schema. */
export type ExtendMap = { [N in Name]?: z.ZodObject };

// Undeclared names and base-field keys map to never, so the editor flags the offending key.
type ExtendGuard<E> = {
  [N in keyof E]: N extends Name
    ? E[N] extends z.ZodObject<infer S>
      ? z.ZodObject<{ [K in keyof S]: K extends keyof PresetShape<N> ? never : S[K] }>
      : never
    : never;
};

export type BlocksCollections<E extends ExtendMap = Record<never, never>> = {
  [N in Name]: CollectionConfig<
    N extends keyof E
      ? E[N] extends z.ZodObject<infer S>
        ? z.ZodObject<z.core.util.Extend<PresetShape<N>, S>>
        : PresetSchemaOf<N>
      : PresetSchemaOf<N>
  >;
};

export type LanguageLayout = 'multi' | 'single';

/** Language folders only → `multi`; no language folders → `single` (other folders are part of the key); a mix throws. */
export function languageLayout(name: string, dir: string, languageCodes: string[]): LanguageLayout {
  if (!fs.existsSync(dir)) return 'single';
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const folders = entries.filter((e) => e.isDirectory());
  const files = entries.filter((e) => e.isFile() && /\.mdx?$/.test(e.name));
  const languageFolders = folders.filter((f) => languageCodes.includes(f.name));
  if (languageFolders.length === 0) return 'single';
  if (files.length > 0 || languageFolders.length < folders.length) {
    throw new Error(
      `Collection "${name}" mixes language folders with other files or folders in ${dir}`
    );
  }
  return 'multi';
}

/** Astro's default id uses front-matter `slug`; translations link by file path instead. */
export function entryId(file: string): string {
  return file.replace(/\.mdx?$/, '');
}

type Extension = z.ZodObject;

function checkExtensions(
  extend: Record<string, Extension | undefined>,
  entries: CollectionsConfig['entries']
): void {
  for (const [name, ext] of Object.entries(extend)) {
    if (!ext) continue;
    const settings = entries[name];
    if (!settings) throw new Error(`Collection "${name}" in extend is not declared in config.yaml`);
    if (ext._zod.def.checks?.length) {
      throw new Error(
        `Collection "${name}" extend has object-level refinements, which extend would drop; refine each field instead`
      );
    }
    const base = presetSchemas[settings.preset].shape;
    const field = Object.keys(ext.shape).find((key) => Object.hasOwn(base, key));
    if (field) {
      throw new Error(
        `Collection "${name}" extend redefines base field "${field}" of preset "${settings.preset}"`
      );
    }
  }
}

export function defineBlocksCollections<E extends ExtendMap = Record<never, never>>({
  config = 'src/config.yaml',
  root = process.cwd(),
  extend: extension,
}: {
  config?: string;
  root?: string;
  extend?: E & ExtendGuard<E>;
} = {}): BlocksCollections<E> {
  const extend = (extension ?? {}) as Record<string, Extension | undefined>;
  const raw = loadConfigSync(path.resolve(root, config)) as Config;
  const { entries } = getCollections(raw);
  const languageCodes = getI18N(raw).languages.map((l) => l.code);
  checkExtensions(extend, entries);

  const collections: Record<string, unknown> = {};
  for (const [name, settings] of Object.entries(entries)) {
    const dir = path.resolve(root, settings.path);
    languageLayout(name, dir, languageCodes);
    const preset = presetSchemas[settings.preset] as z.ZodObject;
    const ext = extend[name];
    collections[name] = defineCollection({
      loader: glob({
        base: dir,
        pattern: '**/*.{md,mdx}',
        generateId: ({ entry }) => entryId(entry),
      }),
      schema: ext ? preset.extend(ext.shape) : preset,
    });
  }
  return collections as BlocksCollections<E>;
}
