import type { BadgeProps } from './badge.types';
import type { HeadlineProps } from './headline.types';
import type { ImageProps } from './image.types';
import type { RichText } from './richtext.types';

/** Fields every entry card shares. */
export interface EntryCardProps {
  /** Card title; the title text is the card's one link and its accessible name, so a Markdown link in it is invalid (default: htmlTag 'h3'). */
  headline: HeadlineProps;
  /** Entry URL; the whole card is one link. */
  href: string;
  /** Excerpt under the title, as inline Markdown (RichText); a link in it would nest inside the card's link. */
  description?: RichText;
  /** Cover image above the title. */
  image?: ImageProps;
  /** Badge in the row above the title, such as "Free" or "New" (`data-entry-card-badge`). */
  badge?: BadgeProps;
  /** Tags in the card footer (default: []). */
  tags?: string[];
  /** Language of the card's dates and UI strings (default: the site's default language). */
  langCode?: string;
  /** Classes on the card root (`data-entry-card`). */
  class?: string;
  /** Classes on the eyebrow line above the title (`data-entry-card-eyebrow`). */
  eyebrowClass?: string;
  /** Classes on the tags list (`data-entry-card-tags`). */
  tagsClass?: string;
}
