import type { NavigationTreeItem } from '#types/navigationtree.types';
import type { SeriesIndex, SeriesIndexPart } from '#types/series.types';
import { formatDuration } from './entryFormat';

export interface SeriesNavigationModel {
  items: NavigationTreeItem[];
  current?: SeriesIndexPart;
}

/** A series index as NavigationTree items (links first, a titled chapter as a group, an implicit chapter's parts at the top level) and its current part. */
export function seriesNavigationItems(
  index: SeriesIndex,
  links: NavigationTreeItem[] = [],
  langCode?: string
): SeriesNavigationModel {
  const part = (p: SeriesIndexPart): NavigationTreeItem => {
    const meta = formatDuration(p.duration, langCode);
    return { label: p.title, href: p.href, ...(meta ? { meta } : {}) };
  };
  const chapters = index.chapters.flatMap((c) =>
    c.title === undefined ? c.parts.map(part) : [{ label: c.title, children: c.parts.map(part) }]
  );
  const current = index.chapters.flatMap((c) => c.parts).find((p) => p.current);
  return { items: [...links, ...chapters], current };
}
