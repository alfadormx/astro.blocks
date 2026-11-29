import type { HeadlineProps } from './headline.types';

/** One heading, shaped like the `headings` Astro's `render(entry)` returns. */
export interface TocHeading {
  depth: number;
  slug: string;
  text: string;
}

export type TocDepth = 1 | 2 | 3 | 4 | 5 | 6;

export interface TocProps {
  /** Headings to list, rendered on the server. When unset, the Toc reads `scope` in the browser. */
  headings?: TocHeading[];
  /**
   * CSS selector of the region scanned for headings when `headings` is unset. Ignored when `headings` is set.
   * @default 'main'
   */
  scope?: string;
  /** Shallowest heading level listed. @default 2 */
  minDepth?: TocDepth;
  /** Deepest heading level listed. @default 3 */
  maxDepth?: TocDepth;
  /** Keeps the Toc in view below a sticky Header; a Toc taller than the viewport scrolls on its own. @default false */
  sticky?: boolean;
  /** Marks the entry of the section in view with `data-active` and `aria-current="location"`. @default true */
  trackActive?: boolean;
  /** Accessible name of the `<nav>`. Defaults to "On this page" in `langCode`. */
  ariaLabel?: string;
  /** Language of the default `ariaLabel`. */
  langCode?: string;
  /** Visible title above the list, rendered through Headline (`h2` by default). */
  headline?: HeadlineProps;
  /** Classes on the `<nav>`. */
  class?: string;
  /** Classes on every `<ol>`; the lists have no markers until you add one (`list-decimal`). @default 'm-0 list-none p-0' */
  listClass?: string;
  /** Classes on nested `<ol>`s, after `listClass`. @default 'pl-3' */
  childrenClass?: string;
  /** Classes on every `<li>`. */
  itemClass?: string;
  /** Classes on every link; style the current entry with `data-active:`. */
  linkClass?: string;
}
