import type { CollectionsConfig } from '../utils/configBuilder';
import { entryUrl } from './paths';

const trim = (path: string) => path.replace(/^\/+|\/+$/g, '');

/** Collections with a `route` whose entry URLs (`<lang><route>/<slug>`) no built page produced and no on-demand route serves. */
export function collectionsWithoutEntryPages(
  { entries }: CollectionsConfig,
  languageBasePaths: string[],
  pathnames: string[],
  onDemand: RegExp[] = []
): [name: string, route: string][] {
  const built = pathnames.map(trim);
  return Object.entries(entries).flatMap(([name, { route }]) => {
    if (!route) return [];
    const prefixes = languageBasePaths.map((base) =>
      [trim(base), trim(route)].filter(Boolean).join('/')
    );
    const hasEntry = built.some((p) =>
      prefixes.some((prefix) => p.startsWith(`${prefix}/`) && !p.startsWith(`${prefix}/page/`))
    );
    const servedOnDemand = languageBasePaths.some((base) =>
      [false, true].some((slash) => {
        const probe = entryUrl(base, route, 'entry', slash);
        return onDemand.some((pattern) => pattern.test(probe));
      })
    );
    return hasEntry || servedOnDemand ? [] : [[name, route] as [string, string]];
  });
}
