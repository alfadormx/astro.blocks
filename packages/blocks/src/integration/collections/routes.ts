import type { CollectionSettings, CollectionsConfig } from '../utils/configBuilder';
import { entryUrl } from './paths';

const trim = (path: string) => path.replace(/^\/+|\/+$/g, '');

/** URL depths after the route for presets with nested URLs; `undefined` keeps the prefix rule. */
function entryDepths(settings: CollectionSettings): number[] | undefined {
  if (settings.preset === 'series') return [1];
  if (settings.preset !== 'part') return undefined;
  const base = settings.series ? 1 : 0;
  // A series without chapters puts no chapter segment in its part URLs.
  return settings.chapterSegment === false ? [base + 1] : [base + 1, base + 2];
}

function routeOf(entries: Record<string, CollectionSettings>, settings: CollectionSettings) {
  if (settings.route || settings.preset !== 'part' || !settings.series) return settings.route;
  return entries[settings.series]?.route;
}

/** Collections with a route (a part collection's own, else its series') whose entry URLs no built page produced and no on-demand route serves. */
export function collectionsWithoutEntryPages(
  { entries }: CollectionsConfig,
  languageBasePaths: string[],
  pathnames: string[],
  onDemand: RegExp[] = []
): [name: string, route: string][] {
  const built = pathnames.map(trim);
  return Object.entries(entries).flatMap(([name, settings]) => {
    const route = routeOf(entries, settings);
    if (!route) return [];
    const depths = entryDepths(settings);
    const prefixes = languageBasePaths.map((base) =>
      [trim(base), trim(route)].filter(Boolean).join('/')
    );
    const hasEntry = built.some((p) =>
      prefixes.some(
        (prefix) =>
          p.startsWith(`${prefix}/`) &&
          !p.startsWith(`${prefix}/page/`) &&
          (!depths || depths.includes(p.slice(prefix.length + 1).split('/').length))
      )
    );
    const servedOnDemand = languageBasePaths.some((base) =>
      (depths ?? [1]).some((depth) =>
        [false, true].some((slash) => {
          const probe = entryUrl(base, route, Array(depth).fill('entry').join('/'), slash);
          return onDemand.some((pattern) => pattern.test(probe));
        })
      )
    );
    return hasEntry || servedOnDemand ? [] : [[name, route] as [string, string]];
  });
}
