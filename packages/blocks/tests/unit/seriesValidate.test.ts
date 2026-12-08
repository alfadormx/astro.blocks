import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { satteri } from '@astrojs/markdown-satteri';
import type { AstroConfig } from 'astro';
import { afterEach, describe, expect, it, vi } from 'vitest';
import blocks from '~/integration';
import { validateSeries } from '../../src/integration/collections/validateSeries';
import type { CollectionsConfig } from '../../src/integration/utils/configBuilder';

vi.mock('astro-icon', () => ({
  default: vi.fn(() => ({ name: 'astro-icon', hooks: {} })),
}));

const roots: string[] = [];

function site(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'blocks-series-'));
  roots.push(root);
  for (const [file, contents] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), contents);
  }
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

const series = (folders: string[]) =>
  `---\ntitle: S\ndescription: D\nchapters: [${folders
    .map((f) => `{ folder: ${f}, title: T }`)
    .join(', ')}]\n---\n`;
const part = '---\ntitle: P\ndescription: D\n---\n';
const ordered = '---\ntitle: P\ndescription: D\norder: 1\n---\n';

const COURSES = 'src/content/courses';
const LESSONS = 'src/content/lessons';
const GUIDES = 'src/content/guides';

const single = (chapters?: { folder: string; title: string }[]): CollectionsConfig => ({
  entries: {
    guides: {
      preset: 'part',
      path: GUIDES,
      sort: 'order-asc',
      chapterSegment: true,
      chapters: chapters ?? [],
    },
  },
});

const collections: CollectionsConfig = {
  entries: {
    courses: { preset: 'series', path: COURSES, sort: 'title-asc' },
    lessons: { preset: 'part', series: 'courses', path: LESSONS, sort: 'order-asc' },
  },
};

const validate = (files: Record<string, string>, config: CollectionsConfig = collections) =>
  validateSeries({
    root: site(files),
    collections: config,
    languages: ['en', 'es'],
    defaultLang: 'en',
  });

const validSeo = {
  [`${COURSES}/en/seo.md`]: series(['01-basics']),
  [`${COURSES}/es/seo.md`]: series(['01-basics']),
  [`${LESSONS}/en/seo/01-basics/01-intro.md`]: part,
  [`${LESSONS}/es/seo/01-basics/01-intro.mdx`]: part,
};

describe('validateSeries', () => {
  it('reports nothing for a valid series with chapters in two languages', () => {
    expect(validate(validSeo)).toEqual({ errors: [], warnings: [] });
  });

  it('fails a part whose series has no entry, naming the file and the series', () => {
    const file = `${LESSONS}/en/nope/01-a/01-x.md`;
    const { errors } = validate({ ...validSeo, [file]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(file);
    expect(errors[0]).toContain('"nope"');
  });

  it('fails a part in a chapter folder the series does not list', () => {
    const file = `${LESSONS}/en/seo/05-extra/01-x.md`;
    const { errors } = validate({ ...validSeo, [file]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(file);
    expect(errors[0]).toContain('"05-extra"');
  });

  it('fails a part directly in a series that lists chapters', () => {
    const file = `${LESSONS}/en/seo/01-loose.md`;
    const { errors } = validate({ ...validSeo, [file]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(file);
  });

  it('fails a part in a chapter folder when the series lists no chapters', () => {
    const file = `${LESSONS}/en/seo/01-a/01-x.md`;
    const { errors } = validate({ [`${COURSES}/en/seo.md`]: series([]), [file]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(file);
  });

  it('fails a part at the wrong depth, naming the file', () => {
    const file = `${LESSONS}/en/a/b/c/d.md`;
    const { errors } = validate({ ...validSeo, [file]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(file);
  });

  it('fails two parts that clean to the same key, naming both files', () => {
    const first = `${LESSONS}/en/seo/01-basics/01-intro.md`;
    const second = `${LESSONS}/en/seo/01-basics/02-intro.md`;
    const { errors } = validate({ ...validSeo, [second]: part });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(first);
    expect(errors[0]).toContain(second);
  });

  it('fails a translation that lists other chapter folders, naming it', () => {
    const { errors } = validate({
      ...validSeo,
      [`${COURSES}/es/seo.md`]: series(['01-basics', '02-more']),
      [`${LESSONS}/es/seo/02-more/01-x.md`]: part,
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain(`${COURSES}/es/seo.md`);
  });

  it('falls back to the default-language series for a missing translation', () => {
    const withoutEs = Object.fromEntries(
      Object.entries(validSeo).filter(([file]) => file !== `${COURSES}/es/seo.md`)
    );
    expect(validate(withoutEs).errors).toEqual([]);
  });

  it('warns about a listed chapter folder that no language has, naming the series file', () => {
    const { errors, warnings } = validate({
      ...validSeo,
      [`${COURSES}/en/seo.md`]: series(['01-basics', '02-missing']),
      [`${COURSES}/es/seo.md`]: series(['01-basics', '02-missing']),
    });
    expect(errors).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(`${COURSES}/en/seo.md`);
    expect(warnings[0]).toContain('"02-missing"');
  });

  it('skips the chapter checks of parts whose series file has no front matter', () => {
    expect(
      validate({
        [`${COURSES}/en/seo.md`]: 'No front matter.',
        [`${LESSONS}/en/seo/01-a/01-x.md`]: part,
        [`${LESSONS}/en/seo/01-y.md`]: part,
      })
    ).toEqual({ errors: [], warnings: [] });
  });

  describe('part collection without series', () => {
    it('reports nothing for parts at the root when no chapters are listed', () => {
      expect(
        validate({ [`${GUIDES}/01-x.md`]: part, [`${GUIDES}/y.md`]: ordered }, single())
      ).toEqual({ errors: [], warnings: [] });
    });

    it('fails a part in a chapter folder when config lists no chapters', () => {
      const file = `${GUIDES}/basics/x.md`;
      const { errors } = validate({ [file]: ordered }, single());
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain('config.yaml lists no chapters');
    });

    it('fails a part at the root when config lists chapters', () => {
      const file = `${GUIDES}/x.md`;
      const { errors } = validate(
        { [file]: ordered, [`${GUIDES}/basics/y.md`]: ordered },
        single([{ folder: 'basics', title: 'Basics' }])
      );
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain(
        'sits at the collection root, but config.yaml lists chapters; move it into a chapter folder'
      );
    });

    it('fails a part in a folder config does not list', () => {
      const file = `${GUIDES}/extra/x.md`;
      const { errors } = validate(
        { [file]: ordered, [`${GUIDES}/basics/y.md`]: ordered },
        single([{ folder: 'basics', title: 'Basics' }])
      );
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain('which config.yaml does not list in chapters');
    });

    it('matches listed chapter folders by their raw name, prefix included', () => {
      const chapters = [{ folder: '01-basics', title: 'Basics' }];
      expect(validate({ [`${GUIDES}/01-basics/x.md`]: ordered }, single(chapters))).toEqual({
        errors: [],
        warnings: [],
      });
      const file = `${GUIDES}/basics/x.md`;
      const { errors } = validate({ [file]: ordered }, single(chapters));
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
    });

    it('fails once on a language folder, since the collection is single-language', () => {
      const file = `${GUIDES}/en/a/x.md`;
      const { errors } = validate({ [file]: part, [`${GUIDES}/en/a/y.md`]: part }, single());
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain('single-language');
    });

    it('fails a part that sets slug, since its URL is its file path', () => {
      const file = `${GUIDES}/x.md`;
      const { errors } = validate(
        { [file]: '---\ntitle: P\ndescription: D\norder: 1\nslug: other\n---\n' },
        single()
      );
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain('sets slug; its URL is its file path');
    });

    it('warns about a listed chapter folder missing on disk, naming config.yaml', () => {
      const { errors, warnings } = validate(
        { [`${GUIDES}/basics/x.md`]: ordered },
        single([
          { folder: 'basics', title: 'Basics' },
          { folder: 'missing', title: 'Missing' },
        ])
      );
      expect(errors).toEqual([]);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('"missing"');
      expect(warnings[0]).toContain('config.yaml');
    });

    it('still fails a part at the wrong depth, naming the file', () => {
      const deep = `${GUIDES}/a/b/c.md`;
      const { errors } = validate({ [`${GUIDES}/02-y.md`]: part, [deep]: part }, single());
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(deep);
    });

    it('still fails two parts that clean to the same key, naming both files', () => {
      const first = `${GUIDES}/01-x.md`;
      const second = `${GUIDES}/02-x.md`;
      const { errors } = validate({ [first]: part, [second]: part }, single());
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(first);
      expect(errors[0]).toContain(second);
    });

    it('fails a part with neither order nor a numeric file prefix, naming the file', () => {
      const file = `${GUIDES}/x.md`;
      const { errors } = validate({ [file]: part }, single());
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain('Collection "guides"');
      expect(errors[0]).toContain(file);
      expect(errors[0]).toContain('add `order` to its front matter or a numeric prefix');
    });

    it('leaves a part with unreadable front matter to the schema, not the position check', () => {
      expect(validate({ [`${GUIDES}/x.md`]: 'No front matter.' }, single()).errors).toEqual([]);
    });

    it('accepts a part positioned by order alone', () => {
      expect(validate({ [`${GUIDES}/x.md`]: ordered }, single()).errors).toEqual([]);
    });

    it('accepts a part positioned by its numeric file prefix alone', () => {
      expect(validate({ [`${GUIDES}/03-x.md`]: part }, single()).errors).toEqual([]);
    });

    it('still accepts a series part with neither order nor a prefix', () => {
      const { errors } = validate({
        [`${COURSES}/en/seo.md`]: series([]),
        [`${LESSONS}/en/seo/intro.md`]: part,
      });
      expect(errors).toEqual([]);
    });
  });
});

const fixtureConfig = new URL('../fixture/src/config.yaml', import.meta.url);

async function setup(files: Record<string, string>) {
  const root = site({
    'src/config.yaml': fs.readFileSync(fixtureConfig, 'utf8'),
    ...files,
  });
  const logger = { warn: vi.fn(), info: vi.fn() };
  const hook = blocks().hooks['astro:config:setup'] as unknown as (
    options: Record<string, unknown>
  ) => Promise<void>;
  const run = hook({
    config: {
      root: pathToFileURL(`${root}/`),
      integrations: [],
      vite: { plugins: [] },
      markdown: { processor: satteri() },
    } as unknown as AstroConfig,
    logger,
    updateConfig: vi.fn(),
    addWatchFile: vi.fn(),
  });
  return { run, logger };
}

describe('integration series validation', () => {
  it('logs a warning for a listed chapter folder missing on disk', async () => {
    const { run, logger } = await setup({
      [`${COURSES}/en/seo.md`]: series(['01-basics', '02-missing']),
      [`${LESSONS}/en/seo/01-basics/01-intro.md`]: part,
    });
    await run;
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('"02-missing"'));
  });

  it('fails setup on a part with an unknown series, naming the file', async () => {
    const file = `${LESSONS}/en/nope/01-x.md`;
    const { run } = await setup({ [`${COURSES}/en/seo.md`]: series([]), [file]: part });
    await expect(run).rejects.toThrow(file);
  });
});
