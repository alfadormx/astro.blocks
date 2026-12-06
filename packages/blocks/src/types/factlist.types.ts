import type { HTMLAttributes } from 'astro/types';
import type { IconConfig } from './icon.types';

/** One key/value fact, such as a duration or a level. */
export interface Fact {
  /** Icon before the label; decorative unless `ariaLabel` is set. */
  icon?: IconConfig;
  /** Plain-text name of the fact (`<dt>`). */
  label: string;
  /** Plain-text value (`<dd>`); format durations and numbers before passing them. */
  value: string | number;
}

export interface FactListProps extends Omit<HTMLAttributes<'dl'>, 'class' | 'children'> {
  /** Facts in order; an empty or missing list renders nothing (default: []). */
  facts?: Fact[];
  /** `rows`: one fact per line, label at the start and value at the end. `tiles`: a grid of boxes, value large above the label (default: 'rows'). */
  layout?: 'rows' | 'tiles';
  /** Classes on the `<dl>` (`data-fact-list`), merged over the layout's defaults. */
  class?: string;
  /** Classes on every label (`<dt>`). */
  labelClass?: string;
  /** Classes on every value (`<dd>`). */
  valueClass?: string;
}
