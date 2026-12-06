import type { HTMLAttributes } from 'astro/types';

export type BadgeIntent =
  'primary' | 'secondary' | 'tertiary' | 'accent' | 'success' | 'warning' | 'error' | 'neutral';

export interface BadgeProps extends Omit<HTMLAttributes<'span'>, 'class' | 'children'> {
  /** Plain-text label, such as "Free" or "New". */
  text: string;
  /** Colour: `neutral` is an outlined pill on the surface; every other intent is a solid pill whose text colour is picked for contrast (default: 'neutral'). */
  intent?: BadgeIntent;
  /** Classes merged onto the pill (`data-badge`). */
  class?: string;
}
