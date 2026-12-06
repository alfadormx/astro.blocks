import type { SeriesIndex, SeriesIndexPart } from '#types/series.types';

export interface PartNeighbours {
  prevButton?: { href: string; subtitle: string };
  nextButton?: { href: string; subtitle: string };
}

/** Previous and next part of the one flagged `current`, across chapter boundaries, as Pager buttons; none when no part is current. */
export function partNeighbours(index: SeriesIndex): PartNeighbours {
  const flat = index.chapters.flatMap((c) => c.parts);
  const i = flat.findIndex((p) => p.current);
  if (i < 0) return {};
  const button = (p: SeriesIndexPart) => ({ href: p.href, subtitle: p.title });
  return {
    ...(i > 0 ? { prevButton: button(flat[i - 1]) } : {}),
    ...(i < flat.length - 1 ? { nextButton: button(flat[i + 1]) } : {}),
  };
}
