import type { ConnectorStyle, TimelineItemProps } from './itemstimeline.types';
import type { LayerConfig } from './config.types';

export type { ConnectorStyle } from './itemstimeline.types';

export interface ItemsTimelineHorizontalProps {
  /** The list of items rendered horizontally in the timeline (default: []). */
  items: TimelineItemProps[];
  /** The connector line style applied between timeline items (default: 'solid'). */
  connectorStyle?: ConnectorStyle;
  /** The horizontal spacing between timeline items (default: 'normal'). */
  gap?: 'none' | 'tight' | 'normal' | 'loose';
  /** Additional CSS classes merged onto the timeline wrapper element (default: ''). */
  class?: string;
  /** Default item props merged into every item before its own values are applied. */
  defaultItemConfig?: LayerConfig<TimelineItemProps>;
  /** Fades each item in as it scrolls into view, staggered with the others entering at the same time (default: false) */
  reveal?: boolean;
}
