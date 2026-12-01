import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// docs/composition-contract.md, rule 5: `show*` stays only for position-derived values and for
// generated parts that have no instance field.
const SHOW_FLAGS = new Set([
  'item.types.ts:showConnector',
  'item.types.ts:showConnectorLeft',
  'item.types.ts:showConnectorRight',
  'contentcarousel.types.ts:showIndicators',
  'textarea.types.ts:showCounter',
  'map.types.ts:showMarker',
]);

const STATE_WORDS = ['default', 'active', 'inactive', 'selected', 'disabled', 'highlighted'];

const root = new URL('../../src/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

function files(dir: string, ext: RegExp): string[] {
  return readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}${e.name}/`, ext) : ext.test(e.name) ? [`${dir}${e.name}`] : []
  );
}

const typeFiles = files('types/', /\.ts$/).map((path) => ({
  name: path.slice('types/'.length),
  source: read(path),
}));

const componentFiles = files('components/', /\.(astro|ts)$/).map((path) => ({
  path,
  source: read(path),
}));

const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bimport\.meta\.glob\(\s*)(['"])([^'"]+)\1/g;
const specifiers = (source: string) => [...source.matchAll(SPECIFIER)].map((m) => m[2]);

const srcLibraryFiles = [
  ...files('components/', /\.(astro|ts)$/),
  ...files('utils/', /\.ts$/),
  ...files('layouts/', /\.astro$/),
].map((path) => ({ path, source: read(path) }));

const integrationFiles = files('integration/', /\.ts$/).map((path) => ({
  path,
  source: read(path),
}));

const docsRoot = new URL('../../../../apps/docs/src/content/documentation/', import.meta.url);
const INTERNAL_MARKER = /^---\n\/\/ Internal to ([^:\n]+):/;
const blockName = (path: string) => path.slice(path.lastIndexOf('/') + 1, -'.astro'.length);

const blocks = files('components/blocks/', /\.astro$/).map((path) => {
  const source = read(path);
  const section = path.split('/')[2];
  return {
    path,
    hasDocsPage: existsSync(new URL(`${section}/${blockName(path)}.mdx`, docsRoot)),
    parents: source.match(INTERNAL_MARKER)?.[1].split(/,\s*/) ?? null,
  };
});
const internals = blocks.flatMap(({ path, parents }) => (parents ? [{ path, parents }] : []));

function resolveSpecifier(from: string, specifier: string): string | null {
  if (specifier.startsWith('#components/')) return specifier.slice('#'.length);
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  return new URL(specifier, new URL(from, root)).href.slice(root.href.length);
}

const srcImports = files('', /\.(astro|ts)$/).map((from) => ({
  name: from.slice(from.lastIndexOf('/') + 1).replace(/\.(astro|ts)$/, ''),
  targets: specifiers(read(from)).map((s) => resolveSpecifier(from, s)),
}));
const importersOf = (path: string) =>
  srcImports.filter((f) => f.targets.includes(path)).map((f) => f.name);

function fields(source: string): { name: string; type: string }[] {
  return [...source.matchAll(/^\s+(\w+)\??:\s*([^;]*);/gm)].map((m) => ({
    name: m[1],
    type: m[2].replace(/\s+/g, ' ').trim(),
  }));
}

const allFields = typeFiles.flatMap((f) =>
  fields(f.source).map((field) => ({ file: f.name, ...field }))
);
const where = ({ file, name }: { file: string; name: string }) => `${file}:${name}`;

describe('composition contract', () => {
  it('the import scan reads every import form and skips plain strings', () => {
    expect(
      specifiers(
        [
          `import a from '~/a';`,
          `import "~/b.css";`,
          `const c = import('~/c');`,
          `type D = typeof import("~/d");`,
          `import.meta.glob(\n  '~/e/**'\n);`,
          `x.startsWith('~/assets/images');`,
          `x.replace('~/', '/src/');`,
        ].join('\n')
      )
    ).toEqual(['~/a', '~/b.css', '~/c', '~/d', '~/e/**']);
  });

  it('library code never imports through ~/ or ../', () => {
    const bad = [
      ...srcLibraryFiles.flatMap((f) =>
        specifiers(f.source)
          .filter((s) => s.startsWith('~/') || s.startsWith('../'))
          .map((s) => `${f.path}: ${s}`)
      ),
      ...integrationFiles.flatMap((f) =>
        specifiers(f.source)
          .filter((s) => s.startsWith('~/'))
          .map((s) => `${f.path}: ${s}`)
      ),
    ];
    expect(bad).toEqual([]);
  });

  it('types files import only sibling types files or Astro', () => {
    const imports = typeFiles.flatMap((f) =>
      [...f.source.matchAll(/from '([^']+)'/g)].map((m) => `${f.name}: ${m[1]}`)
    );
    expect(imports.filter((i) => !/: (\.\/[\w.]+\.types|astro|astro\/types)$/.test(i))).toEqual([]);
  });

  it('every layer field is named for a state and typed LayerConfig', () => {
    const prefix = new RegExp(`^(${STATE_WORDS.join('|')})[A-Z]\\w*Config$`);
    const layers = allFields.filter((f) => f.name.endsWith('Config'));
    expect(layers.length).toBeGreaterThan(0);
    expect(
      layers.filter((f) => !prefix.test(f.name) || !f.type.startsWith('LayerConfig<')).map(where)
    ).toEqual([]);
  });

  it('only layer fields are typed LayerConfig', () => {
    expect(
      allFields
        .filter((f) => f.type.startsWith('LayerConfig<') && !f.name.endsWith('Config'))
        .map(where)
    ).toEqual([]);
  });

  it('instance types never wrap block props in Partial', () => {
    const hits = typeFiles.flatMap((f) =>
      [...f.source.matchAll(/Partial<\s*(?:Omit<\s*)?\w*Props\b/g)].map(() => f.name)
    );
    expect(hits).toEqual([]);
  });

  it('show flags appear only on the named exception list', () => {
    expect(
      allFields
        .filter((f) => /^show[A-Z]/.test(f.name))
        .map(where)
        .sort()
    ).toEqual([...SHOW_FLAGS].sort());
  });

  it('air is padding inside Container only', () => {
    expect(allFields.filter((f) => f.name === 'air').map((f) => f.file)).toEqual([
      'container.types.ts',
    ]);
  });

  it('flow direction is always named orientation', () => {
    expect(
      allFields
        .filter((f) => /'horizontal' \| 'vertical'/.test(f.type) && f.name !== 'orientation')
        .map(where)
    ).toEqual([]);
  });

  it('only HeadlineTitle renders a heading element', () => {
    const nonHeadingTags = new Set(['ContainerTag', 'LabelTag', 'TextTag']);
    const hits = componentFiles
      .filter((f) => f.path.endsWith('.astro') && !f.path.endsWith('/HeadlineTitle.astro'))
      .flatMap((f) =>
        [...f.source.matchAll(/<(h[1-6]|[A-Z]\w*Tag)(?=[\s/>])/g)]
          .filter((m) => !nonHeadingTags.has(m[1]))
          .map((m) => `${f.path}: <${m[1]}>`)
      );
    expect(hits).toEqual([]);
  });

  it('component class strings carry no important utilities', () => {
    const hits = componentFiles.flatMap((f) => [
      ...[...f.source.matchAll(/(['"`])((?:(?!\1)[^\n])*)\1/g)]
        .flatMap((m) => m[2].split(/\s+/))
        .filter((token) => /^[a-z][\w:/[\].-]*!$/.test(token))
        .map((token) => `${f.path}: ${token}`),
      ...[...f.source.matchAll(/!important/g)].map(() => `${f.path}: !important`),
    ]);
    expect(hits).toEqual([]);
  });

  it('every block without a docs page opens with an Internal to marker', () => {
    expect(blocks.filter((b) => !b.hasDocsPage && b.parents === null).map((b) => b.path)).toEqual(
      []
    );
  });

  it('finds the internal components by their marker', () => {
    expect(internals.map((b) => b.path)).toContain('components/blocks/primitives/Field.astro');
  });

  it('no internal component has a docs page', () => {
    expect(blocks.filter((b) => b.parents && b.hasDocsPage).map((b) => b.path)).toEqual([]);
  });

  it.each(internals.map((b) => [b.path, b] as const))(
    '%s is imported by exactly the parents its marker names',
    (_, internal) => {
      expect(importersOf(internal.path).sort()).toEqual([...internal.parents].sort());
    }
  );

  it('no internal component declares its Props as a bare alias of a public type', () => {
    const hits = internals
      .filter(({ path }) => /^type Props = [\w.]+;$/m.test(read(path)))
      .map(({ path }) => path);
    expect(hits).toEqual([]);
  });

  it('Item reuses CellProps for its box fields', () => {
    const item = typeFiles.find((f) => f.name === 'item.types.ts')!.source;
    expect(item).toMatch(/export interface ItemProps extends CellProps\b/);
    expect(
      fields(item)
        .map((f) => f.name)
        .filter((name) => ['background', 'spacing', 'border', 'class'].includes(name))
    ).toEqual([]);
  });

  it('focus ring colours come from focusRingClass', () => {
    const ring =
      /\b(?:focus|focus-visible|focus-within|has-focus-visible):ring-(?:primary|secondary|tertiary|accent|success|warning|error|info|neutral|emphasis)\b/g;
    const hits = srcLibraryFiles
      .filter((f) => f.path !== 'utils/intentStyles.ts')
      .flatMap((f) => [...f.source.matchAll(ring)].map((m) => `${f.path}: ${m[0]}`));
    expect(hits).toEqual([]);
  });

  it('component classes use semantic colour tokens, not raw palette colours', () => {
    const palette =
      /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|shadow|divide|decoration|caret|placeholder)-(?:black|white|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/g;
    const hits = componentFiles.flatMap((f) =>
      [...f.source.matchAll(palette)].map((m) => `${f.path}: ${m[0]}`)
    );
    expect(hits).toEqual([]);
  });
});
