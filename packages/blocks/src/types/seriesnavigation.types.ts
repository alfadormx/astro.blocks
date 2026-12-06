import type { ButtonProps } from './button.types';
import type { NavigationTreeItem, NavigationTreeProps } from './navigationtree.types';
import type { SeriesIndex } from './series.types';

export type SeriesNavigationBreakpoint = 'sm' | 'md' | 'lg' | 'xl';

export interface SeriesNavigationProps {
  /** A `seriesIndex()` result: chapters in order, parts in order, the current part flagged. */
  index: SeriesIndex;
  /** The series, as the breadcrumb's first link; unset, the breadcrumb shows the current part only. */
  series?: { label: string; href: string };
  /** Links rendered above the chapters, such as resources or downloads. */
  links?: NavigationTreeItem[];
  /** Language of the duration format and UI strings. */
  langCode?: string;
  /** Keeps the navigation in view under a sticky Header; the panel scrolls on its own. @default false */
  sticky?: boolean;
  /** Below this breakpoint the tree collapses behind the toggle bar. @default 'lg' */
  breakpoint?: SeriesNavigationBreakpoint;
  /** The mobile toggle, merged over the default (menu icon, "Contents"); `false` removes the bar and the collapse. */
  toggleButton?: Omit<ButtonProps, 'as' | 'href' | 'aria-expanded' | 'aria-controls'> | false;
  /** The rendered NavigationTree, merged over the series default (`expansionStrategy: 'always'`). */
  navigationTree?: Omit<NavigationTreeProps, 'items' | 'currentPath'>;
  class?: string;
}
