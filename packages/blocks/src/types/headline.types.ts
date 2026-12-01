import type { RichText } from './richtext.types';

export interface HeadlineProps {
  /** Small label shown above the title */
  tagline?: string;
  /** Main headline text as inline Markdown (RichText); block syntax stays text. A `title` slot replaces it */
  title?: RichText;
  /** Supporting text shown below the title, as inline Markdown (RichText) inside one paragraph */
  subtitle?: RichText;
  /** Custom classes for the tagline element */
  taglineClass?: string;
  /** Custom classes for the title element */
  titleClass?: string;
  /** Custom classes for the subtitle element */
  subtitleClass?: string;
  /** Custom classes for the root element */
  class?: string;
  /** Text alignment; `'inherit'` sets none, so the title follows its container (default: 'left') */
  align?: 'left' | 'center' | 'right' | 'inherit';
  /** Id on the headline wrapper, for deep links and tables of contents. */
  anchorId?: string;
  /** Heading element for the title; sets semantics only, not size — resize with `titleClass` (default: 'h2') */
  htmlTag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  /** Fades tagline, title and subtitle in one after another as they scroll into view (default: false) */
  reveal?: boolean;
}
