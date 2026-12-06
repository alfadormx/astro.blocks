import type { ButtonProps } from './button.types';
import type { EntryLayoutProps } from './entrylayout.types';
import type { Fact, FactListProps } from './factlist.types';
import type { SeriesIndex } from './series.types';
import type { SeriesNavigationProps } from './seriesnavigation.types';
import type { TocHeading, TocProps } from './toc.types';

export interface SeriesLayoutProps extends EntryLayoutProps {
  /** The series' `index` from `renderSeries`: feeds the part count, the total duration and the Start link. */
  index: SeriesIndex;
  /** Site facts, such as level or language, rendered after the computed parts and duration (default: []). */
  facts?: Fact[];
  /** The facts list (`data-series-facts`) above the body; `false` hides it, computed facts included. */
  factList?: Omit<FactListProps, 'facts'> | false;
  /** Label of the part-count fact (default: per-language "Parts"). */
  partsLabel?: string;
  /** Label of the total-duration fact (default: per-language "Duration"). */
  durationLabel?: string;
  /** Start link to the first part (`data-series-start`); `false` hides it, and it is absent when the series has no parts (default: solid primary, per-language "Start"). */
  startButton?: Omit<ButtonProps, 'href'> | false;
  /** Headings of the rendered body, as `renderSeries` returns them; listed in the Toc (default: []). */
  headings?: TocHeading[];
  /** Toc in the end-side column, hidden below `lg`; `false` hides it, and it is absent when no heading is within its depths (default: sticky, per-language "On this page" title). */
  toc?: Omit<TocProps, 'headings' | 'langCode'> | false;
  /** SeriesNavigation in the start-side column, above the body below `lg`; `false` hides it, and it is absent when the series has no parts (default: sticky). */
  seriesNavigation?: Omit<SeriesNavigationProps, 'index' | 'langCode'> | false;
}
