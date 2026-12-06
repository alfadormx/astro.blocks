import type { CollectionsConfig } from '../utils/configBuilder';

export function collectionRegistryDts({ entries }: CollectionsConfig): string {
  const member = (name: string, value: string) =>
    `      ${JSON.stringify(name)}: ${JSON.stringify(value)};`;
  const presets = Object.entries(entries).map(([name, { preset }]) => member(name, preset));
  const series = Object.entries(entries).flatMap(([name, { preset, series }]) =>
    preset === 'part' && series ? [member(name, series)] : []
  );
  return [
    'declare global {',
    '  namespace AstroBlocks {',
    '    interface CollectionRegistry {',
    ...presets,
    '    }',
    '    interface SeriesRegistry {',
    ...series,
    '    }',
    '  }',
    '}',
    'export {};',
    '',
  ].join('\n');
}
