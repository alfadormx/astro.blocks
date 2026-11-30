import type { HTMLAttributes } from 'astro/types';
import type { ButtonProps } from './button.types';
import type { ContainerProps } from './container.types';
import type { LanguageToggleProps } from './languagetoggle.types';
import type { RichText } from './richtext.types';

export interface LanguageBannerProps extends Omit<HTMLAttributes<'div'>, 'class' | 'hidden'> {
  /** Inline Markdown per language code. The banner shows the suggested language's message, else the page language's; give one for every site language. */
  messages?: Record<string, RichText>;

  /** Language links, merged over a compact toggle (`gap: 'tight'`, small buttons); `preservePath` and `alternates` work as on LanguageToggle. */
  languageToggle?: LanguageToggleProps;

  /** Close button merged over the default icon button (`aria-label`: 'Close'); `false` hides it (default: rendered). */
  closeButton?: ButtonProps | false;

  /** The bar's box, merged over the internal default: a full-width `div` with `bg-surface`, a bottom border and Header's padding. */
  container?: ContainerProps;

  /** Sticks the banner below a sticky Header, reading the `--scroll-padding-top` it writes (default: false) */
  sticky?: boolean;

  /** CSS class merged onto the banner's root, after the internal defaults; with `sticky`, `top-0` cancels the Header offset (e.g. inside a nested scroll box) */
  class?: string;
}
