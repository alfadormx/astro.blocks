import type { ContainerProps, TwoColumnContainerProps } from './container.types';
import type { HeadlineProps } from './headline.types';
import type { ButtonProps } from './button.types';
import type { ItemsGridProps } from './itemsgrid.types';
import type { ImageProps } from './image.types';

export interface ContentProps {
  /** Configuration for the outer Container wrapping the block */
  container?: ContainerProps;
  /** Configuration for the Headline shown above the content; rendered when set */
  headline?: HeadlineProps;
  /** Configuration for the Image in the opposite column; rendered when set, `alt` required. Without it the content takes the full width. Style the column wrapper with `imageClass` */
  image?: ImageProps;
  /** Configuration for the Button rendered below the slotted content */
  action?: ButtonProps;
  /** Classes on the wrapper around `action`, merged over the default 'mb-4 md:mb-6' it takes when the items grid follows */
  actionClass?: string;
  /** Side the image column sits on; used only when `image` is set (default: 'right') */
  imagePosition?: 'left' | 'right';
  /** Custom classes for the wrapper div around the slotted content */
  slotClass?: string;
  /** Configuration for the TwoColumnContainer holding the content and image columns; used only when `image` is set (default: { htmlTag: 'div', content: { air: 'none' }, responsive: true }) */
  twoColumnContainer?: TwoColumnContainerProps;
  /** Configuration for the ItemsGrid below the content; rendered when `items` is non-empty (default: { columns: 1, gap: 'normal', defaultItemConfig: { orientation: 'horizontal' }, class: 'mt-6 md:mt-8' }) */
  itemsGrid?: ItemsGridProps;
  /** Custom classes for the wrapper div around the image column; used only when `image` is set. Style the Image itself with `image.class` */
  imageClass?: string;
}
