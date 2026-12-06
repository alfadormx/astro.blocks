import type { ButtonProps } from './button.types';
import type { EntryLayoutProps } from './entrylayout.types';
import type { PagerProps } from './pager.types';
import type { SeriesIndex } from './series.types';
import type { SeriesNavigationProps } from './seriesnavigation.types';
import type { TocHeading, TocProps } from './toc.types';
import type { VideoProps } from './video.types';

export interface PartLayoutProps extends EntryLayoutProps {
  /** The part's series index from `renderPart`, with the current part flagged: feeds the duration, both pagers and the series navigation. */
  index: SeriesIndex;
  /** The series page, as the meta row's link and the navigation breadcrumb; unset, neither shows a series. */
  series?: { label: string; href: string };
  /** Link to the series in the meta row (`data-part-series`); `false` hides it, and it is absent without `series` (default: link variant, arrow toward the start, `series.label`). */
  seriesButton?: Omit<ButtonProps, 'href'> | false;
  /** Video above the body; renders when set, and never when the `locked` slot is filled. */
  video?: VideoProps;
  /** Pager above the video, linking the previous and next part; `false` hides it, and it is absent on a single-part series. */
  topPager?: Omit<PagerProps, 'prevButton' | 'nextButton' | 'langCode'> | false;
  /** Pager below the body, before the tags; `false` hides it, and it is absent on a single-part series. */
  bottomPager?: Omit<PagerProps, 'prevButton' | 'nextButton' | 'langCode'> | false;
  /** Headings of the rendered body, as `renderPart` returns them; listed in the Toc (default: []). */
  headings?: TocHeading[];
  /** Toc in the end-side column, hidden below `lg`; `false` hides it, and it is absent when no heading is within its depths or the `locked` slot is filled (default: sticky, per-language "On this page" title). */
  toc?: Omit<TocProps, 'headings' | 'langCode'> | false;
  /** SeriesNavigation in the start-side column, above the body below `lg`; `false` hides it, and it is absent when the series has no parts (default: sticky, `series` as its breadcrumb). */
  seriesNavigation?: Omit<SeriesNavigationProps, 'index' | 'langCode'> | false;
}
