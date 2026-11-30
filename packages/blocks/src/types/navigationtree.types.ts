import type { ButtonProps } from './button.types';
import type { LayerConfig } from './config.types';

/** A navigation entry: Button props plus optional nested `children` rendered as a sub-tree. */
export type NavigationTreeItem = Omit<ButtonProps, 'as'> & { children?: NavigationTreeItem[] };

/** Which parents start expanded: `'always'` every parent, `'active-only'` the active item's ancestors, `'first-level'` none, `'depth'` parents above `maxDepth`. Every parent can still be toggled open or closed. */
export type ExpansionStrategy = 'always' | 'active-only' | 'first-level' | 'depth';

export type ToggleMode =
  | 'button' // Whole button toggles children (default, mobile-friendly)
  | 'icon'; // Only icon toggles, button navigates to href

export interface NavigationTreeProps {
  /** The list of navigation items to render, each a ButtonProps optionally with nested `children` for sub-trees. */
  items: NavigationTreeItem[];
  /** The path used to determine which item is active (default: `Astro.url.pathname`). */
  currentPath?: string;
  /** The current nesting depth, compared against `maxDepth` and passed down to sub-trees (default: `0`). */
  level?: number;
  /** Additional CSS class(es) applied to the root `<nav>` element (default: `''`). */
  class?: string;
  /** Classes merged onto the wrapper around each item's children, at every depth (default: `'pl-4'`). */
  childrenClass?: string;
  /** The icon name shown on items that have children (default: `'mdi:chevron-right'`). */
  iconName?: string;
  /** Whether the expand icon rotates when its item is expanded (default: `true`). */
  rotateIconOnExpand?: boolean;
  /** Whether clicking the whole button or only the icon toggles children; in 'button' mode a parent renders as the `<summary>` of a native `<details>` and its `href` is ignored (default: `'button'`). */
  toggleMode?: ToggleMode;
  /** Button config merged into every item, in every state, under the state layers. */
  defaultItemConfig?: LayerConfig<Omit<ButtonProps, 'as'>>;
  /** Button config merged over `defaultItemConfig` on non-active items. */
  inactiveItemConfig?: LayerConfig<Omit<ButtonProps, 'as'>>;
  /** Button config merged over `defaultItemConfig` on the active item; the active item also gets `aria-current="page"` when it renders as a link, which this layer or the item can override. */
  activeItemConfig?: LayerConfig<Omit<ButtonProps, 'as'>>;
  /** The strategy that decides which parents start expanded; every tree toggles whatever its strategy (default: `'active-only'`). */
  expansionStrategy?: ExpansionStrategy;
  /** The maximum depth expanded when `expansionStrategy` is `'depth'` (default: `Infinity`). */
  maxDepth?: number;
}
