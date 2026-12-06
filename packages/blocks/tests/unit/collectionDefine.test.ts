import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import {
  defineBlocksCollections,
  entryId,
  languageLayout,
} from '../../src/integration/collections/define';
import { presetSchemas } from '../../src/integration/collections/presets';

function folder(files: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'collection-'));
  for (const file of files) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), '---\ntitle: x\n---\n');
  }
  return dir;
}

describe('languageLayout', () => {
  it('reads language folders as a multi-language collection', () => {
    expect(languageLayout('posts', folder(['en/a.md', 'es/a.md']), ['en', 'es'])).toBe('multi');
  });

  it('reads loose files as a single-language collection', () => {
    expect(languageLayout('posts', folder(['a.md', 'b.mdx']), ['en', 'es'])).toBe('single');
  });

  it('rejects language folders mixed with loose files', () => {
    const dir = folder(['en/a.md', 'b.md']);
    expect(() => languageLayout('posts', dir, ['en', 'es'])).toThrow(
      `Collection "posts" mixes language folders with other files or folders in ${dir}`
    );
  });

  it('reads non-language folders as a single-language collection', () => {
    expect(languageLayout('docs', folder(['guides/a.md', 'b.md']), ['en', 'es'])).toBe('single');
  });

  it('rejects language folders mixed with other folders', () => {
    expect(() => languageLayout('posts', folder(['en/a.md', 'guides/b.md']), ['en', 'es'])).toThrow(
      /mixes language folders with other files or folders/
    );
  });
});

describe('entryId', () => {
  it('strips .md from a markdown entry path', () => {
    expect(entryId('en/a.md')).toBe('en/a');
  });

  it('strips .mdx from an mdx entry path', () => {
    expect(entryId('guides/b.mdx')).toBe('guides/b');
  });

  it('strips only the final extension', () => {
    expect(entryId('en/x.mdx.md')).toBe('en/x.mdx');
  });
});

const I18N_YAML = `i18n:
  default: 'en'
  languages:
    - { code: 'en', locale: 'en-US', basePath: '/', direction: 'ltr', label: 'English' }
    - { code: 'es', locale: 'es-ES', basePath: '/es', direction: 'ltr', label: 'Español' }
`;

function site(collections: string): string {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  mkdirSync(join(root, 'src'));
  writeFileSync(join(root, 'src/config.yaml'), `${I18N_YAML}collections:\n${collections}`);
  return root;
}

const POSTS_AND_NOTES = '  posts:\n    preset: post\n  notes:\n    preset: post\n';
const schemaOf = (c: unknown) => (c as { schema: z.ZodObject }).schema;
const post = { title: 'T', description: 'D', date: '2026-01-01' };

function notesSchema(ext: z.ZodObject) {
  const cols = defineBlocksCollections({
    root: site(POSTS_AND_NOTES),
    extend: { notes: ext } as never,
  }) as Record<string, unknown>;
  return schemaOf(cols.notes);
}

describe('defineBlocksCollections extend', () => {
  it('keeps the preset schema object for a collection without extend', () => {
    const cols = defineBlocksCollections({
      root: site(POSTS_AND_NOTES),
      extend: { notes: z.object({ series: z.string() }) } as never,
    }) as Record<string, unknown>;
    expect(schemaOf(cols.posts)).toBe(presetSchemas.post);
  });

  it("parses an extended collection's extra field with every base field", () => {
    const out = notesSchema(z.object({ series: z.string().optional() })).parse({
      ...post,
      series: 's',
    });
    expect(out).toMatchObject({ series: 's', title: 'T', tags: [], draft: false });
    expect(out.date).toBeInstanceOf(Date);
  });

  it("applies an extra field's default", () => {
    const out = notesSchema(z.object({ isFree: z.boolean().default(false) })).parse(post);
    expect(out.isFree).toBe(false);
  });

  it('still rejects a missing base field in an extended collection', () => {
    expect(notesSchema(z.object({ series: z.string() })).safeParse({ series: 's' }).success).toBe(
      false
    );
  });

  it('strips unknown keys from an extended collection', () => {
    const out = notesSchema(z.object({ series: z.string().optional() })).parse({
      ...post,
      bogus: 1,
    });
    expect(out).not.toHaveProperty('bogus');
  });

  it('keeps a field-level refinement and transform in an extension', () => {
    const schema = notesSchema(
      z.object({
        level: z.string().refine((s) => s !== 'x'),
        code: z.string().transform((s) => s.toUpperCase()),
      })
    );
    expect(schema.safeParse({ ...post, level: 'x', code: 'a' }).success).toBe(false);
    expect(schema.parse({ ...post, level: 'y', code: 'a' }).code).toBe('A');
  });

  it('rejects an extend key that config.yaml does not declare', () => {
    expect(() =>
      defineBlocksCollections({
        root: site(POSTS_AND_NOTES),
        extend: { notez: z.object({ x: z.string() }) } as never,
      })
    ).toThrow('Collection "notez" in extend is not declared in config.yaml');
  });

  it('rejects an extension with object-level refinements', () => {
    expect(() => notesSchema(z.object({ a: z.string() }).refine(() => true))).toThrow(
      'Collection "notes" extend has object-level refinements, which extend would drop; refine each field instead'
    );
  });

  it('rejects an extension that redefines a base field, naming it', () => {
    expect(() => notesSchema(z.object({ title: z.number() }))).toThrow(
      'Collection "notes" extend redefines base field "title" of preset "post"'
    );
  });

  it('rejects redefining a preset-specific field', () => {
    expect(() => notesSchema(z.object({ date: z.string() }))).toThrow(
      'Collection "notes" extend redefines base field "date" of preset "post"'
    );
  });
});

describe('defineBlocksCollections extend on series and part', () => {
  const COURSES_AND_LESSONS =
    '  courses:\n    preset: series\n  lessons:\n    preset: part\n    series: courses\n';
  const base = { title: 'T', description: 'D' };
  const schemaFor = (name: 'courses' | 'lessons', ext: z.ZodObject) =>
    schemaOf(
      (
        defineBlocksCollections({
          root: site(COURSES_AND_LESSONS),
          extend: { [name]: ext } as never,
        }) as Record<string, unknown>
      )[name]
    );

  it('parses an extra field on a series and still defaults chapters', () => {
    const out = schemaFor('courses', z.object({ level: z.string() })).parse({
      ...base,
      level: 'intro',
    });
    expect(out).toMatchObject({ level: 'intro', chapters: [] });
  });

  it('parses an extra field on a part and keeps duration and order', () => {
    const out = schemaFor('lessons', z.object({ isFree: z.boolean().default(false) })).parse({
      ...base,
      duration: 90,
      order: 2,
    });
    expect(out).toMatchObject({ isFree: false, duration: 90, order: 2 });
  });

  it.each([
    ['courses', 'chapters', 'series'],
    ['lessons', 'duration', 'part'],
    ['lessons', 'order', 'part'],
  ] as const)('rejects %s extend redefining %s', (name, field, preset) => {
    expect(() => schemaFor(name, z.object({ [field]: z.string() }))).toThrow(
      `extend redefines base field "${field}" of preset "${preset}"`
    );
  });
});
