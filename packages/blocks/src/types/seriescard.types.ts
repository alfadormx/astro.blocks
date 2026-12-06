import type { EntryCardProps } from './entrycard.types';

export interface SeriesCardProps extends EntryCardProps {
  /** Number of parts, shown first in the eyebrow (`3 parts`); `0`, `false` or unset hides it. */
  partCount?: number | false;
  /** Total duration in seconds, shown after the part count (`1 h 05`); `0`, `false` or unset hides it. */
  duration?: number | false;
  /** Visual "Read more" text; hidden from assistive tech, since the title is the link (default: per-language string). */
  readMoreLabel?: string;
}
