import type { ContainerProps } from './container.types';
import type { HeadlineProps } from './headline.types';
import type { ItemsGridProps } from './itemsgrid.types';

export interface ItemsContentProps {
  /** Configuration for the outer Container wrapping the block (default: {}). */
  container?: ContainerProps;
  /** Configuration for the Headline rendered above the items grid; rendered when set. */
  headline?: HeadlineProps;
  /** Configuration for the ItemsGrid, including columns, items, and default item config; the grid renders when its `items` is non-empty (default: { columns: 2, defaultItemConfig: { orientation: 'horizontal' } }). */
  itemsGrid?: ItemsGridProps;
}
