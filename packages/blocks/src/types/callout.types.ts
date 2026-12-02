import type { IconConfig } from './icon.types';
import type { ImageProps } from './image.types';
import type { RichText } from './richtext.types';

export type CalloutIntent =
  'primary' | 'secondary' | 'tertiary' | 'accent' | 'success' | 'warning' | 'error' | 'neutral';

export interface CalloutProps {
  /** Tint, border and default icon colour (default: 'neutral') */
  intent?: CalloutIntent;
  /**
   * Leading icon. Defaults per intent: `heroicons:information-circle` (primary, secondary,
   * tertiary, neutral), `heroicons:light-bulb` (accent), `heroicons:check-circle` (success),
   * `heroicons:exclamation-triangle` (warning), `heroicons:x-circle` (error); a partial config
   * keeps the default name. `false` hides it. Hidden from assistive tech unless `ariaLabel` is set.
   * @default per intent
   */
  icon?: IconConfig | false;
  /** Image shown in place of the icon, such as an author avatar; replaces the icon when set. `alt` is required */
  image?: ImageProps;
  /** Plain-text label above the body, in a `<p>`, never a heading; it names the note for assistive tech */
  title?: string;
  /** Body as Markdown (RichText); HTML passes through. The default slot replaces it when present */
  content?: RichText;
  /** Id on the root `role="note"` element; the title's id is derived from it */
  id?: string;
  /** Classes merged onto the root */
  class?: string;
  /** Classes merged onto the icon wrapper */
  iconClass?: string;
  /** Classes merged onto the title */
  titleClass?: string;
  /** Classes merged onto the body wrapper */
  bodyClass?: string;
}
