import type { LayerConfig } from './config.types';
import type { HeadlineProps } from './headline.types';
import type { ItemProps } from './item.types';
import type { ItemsGridProps } from './itemsgrid.types';

/** A person card: name as `title`, role and bio as `content` (HTML), photo as `image`, links as `actions`. */
export type TeamMember = Omit<
  ItemProps,
  | 'icon'
  | 'orientation'
  | 'showConnector'
  | 'showConnectorLeft'
  | 'showConnectorRight'
  | 'connectorStyle'
  | 'connectorClass'
>;

export interface TeamProps {
  /** Headline above the members; not rendered when omitted (default: { htmlTag: 'h2', align: 'center' }) */
  headline?: HeadlineProps;
  /** The people. Each renders as an Item with an h3 name (`titleTag: 'h3'`) and a decorative photo (`image.alt: ''`); give every link an `aria-label` naming the person, e.g. 'Ana on LinkedIn' */
  members: TeamMember[];
  /** ItemsGrid config for the members' grid: `columns`, `gap`, `fillLastRow`, `class` and the rest; members come from `members` and their shared defaults from `defaultMemberConfig`; no `selection`, since member cards carry their own links (default: { columns: 3 }) */
  itemsGrid?: Omit<
    ItemsGridProps,
    'items' | 'defaultItemConfig' | 'selection' | 'selectedItemConfig'
  >;
  /** Photo crop: round, or a square with rounded corners (default: 'circle') */
  imageShape?: 'square' | 'circle';
  /** Item props merged under every member, over the internal defaults (ghost, neutral, sm, rounded links in a centred row; use `defaultActionConfig` to restyle every link) */
  defaultMemberConfig?: LayerConfig<TeamMember>;
}
