import { describe, expectTypeOf, it } from 'vitest';
import type { ButtonProps } from '~/types/button.types';
import type { CollectionListProps } from '~/types/collectionlist.types';
import type { LayerConfig } from '~/types/config.types';
import type { ConfiguratorProps } from '~/types/configurator.types';
import type { HeadlineProps } from '~/types/headline.types';
import type { ItemsGridProps } from '~/types/itemsgrid.types';
import type { PricingProps } from '~/types/pricing.types';
import type { ToggleGroupProps } from '~/types/togglegroup.types';

type PostCardLayer = NonNullable<CollectionListProps['defaultPostCardConfig']>;
type ItemLayer = NonNullable<ItemsGridProps['defaultItemConfig']>;
type ConfiguratorGridLayer = NonNullable<ConfiguratorProps['defaultItemsGridConfig']>;
type OptionLayer = NonNullable<ToggleGroupProps['defaultOptionConfig']>;
type TierLayer = NonNullable<PricingProps['defaultTierConfig']>;

describe('LayerConfig top level', () => {
  it('rejects id, name and anchorId', () => {
    const button: LayerConfig<ButtonProps> = {
      variant: 'outline',
      // @ts-expect-error a layer reaches every child, so an id would repeat
      id: 'b',
    };
    const named: LayerConfig<ButtonProps> = {
      // @ts-expect-error name is per instance at a layer's top level
      name: 'b',
    };
    const headline: LayerConfig<HeadlineProps> = {
      // @ts-expect-error an anchor id would repeat on every headline
      anchorId: 'h',
    };
    expectTypeOf(button).toBeObject();
    expectTypeOf(named).toBeObject();
    expectTypeOf(headline).toBeObject();
  });
});

describe('LayerConfig nested children', () => {
  it('rejects a card headline anchorId in a CollectionList card layer', () => {
    const layer: PostCardLayer = {
      // @ts-expect-error the anchor id would repeat on every card
      headline: { titleClass: 'text-lg', anchorId: 'post' },
    };
    expectTypeOf(layer).toBeObject();
  });

  it('rejects an image id in an ItemsGrid item layer', () => {
    const layer: ItemLayer = {
      // @ts-expect-error the image id would repeat on every item
      image: { class: 'rounded', id: 'img' },
    };
    expectTypeOf(layer).toBeObject();
  });

  it('rejects an id on an action in a layer actions array', () => {
    const layer: ItemLayer = {
      // @ts-expect-error the action id would repeat on every item
      actions: [{ label: 'Go', id: 'go' }],
    };
    expectTypeOf(layer).toBeObject();
  });

  it('rejects an image id three layers deep in Configurator', () => {
    const layer: ConfiguratorGridLayer = {
      defaultItemConfig: {
        defaultActionConfig: {
          // @ts-expect-error the image id would repeat on every action of every option
          image: { alt: '', id: 'img' },
        },
      },
    };
    expectTypeOf(layer).toBeObject();
  });

  it('keeps an icon name, which picks the icon', () => {
    const layer: OptionLayer = { icon: { name: 'heroicons:check', class: 'size-4' } };
    expectTypeOf(layer).toBeObject();
    expectTypeOf<{ name: string }>().toExtend<NonNullable<OptionLayer['icon']>>();
  });

  it('keeps a nested form name, which may repeat', () => {
    const items: ItemLayer = { actions: [{ label: 'Go', name: 'choice' }] };
    const tier: TierLayer = { action: { label: 'Buy', name: 'plan' } };
    expectTypeOf(items).toBeObject();
    expectTypeOf(tier).toBeObject();
  });

  it('keeps false on nested fields', () => {
    const card: PostCardLayer = { readingTime: false };
    const child: LayerConfig<{ closeButton?: ButtonProps | false }> = { closeButton: false };
    const childButton: LayerConfig<{ closeButton?: ButtonProps | false }> = {
      closeButton: { label: 'Close' },
    };
    expectTypeOf(card).toBeObject();
    expectTypeOf(child).toBeObject();
    expectTypeOf(childButton).toBeObject();
  });

  it('rejects an id inside a nested child that may also be false', () => {
    const child: LayerConfig<{ closeButton?: ButtonProps | false }> = {
      // @ts-expect-error the close button id would repeat
      closeButton: { label: 'Close', id: 'close' },
    };
    expectTypeOf(child).toBeObject();
  });

  it('keeps a tuple a tuple', () => {
    type WithPair = { pair?: [ButtonProps, ButtonProps] };
    const layer: LayerConfig<WithPair> = { pair: [{ label: 'A' }, { label: 'B' }] };
    expectTypeOf(layer).toBeObject();
    expectTypeOf<NonNullable<LayerConfig<WithPair>['pair']>['length']>().toEqualTypeOf<2>();
  });

  it('leaves functions alone', () => {
    type WithHandler = { format?: (value: { id: string }) => string };
    expectTypeOf<NonNullable<LayerConfig<WithHandler>['format']>>().toEqualTypeOf<
      (value: { id: string }) => string
    >();
  });

  it('distributes over a union so a discriminant survives', () => {
    type Discriminated = { kind: 'a'; a?: string } | { kind: 'b'; b?: string };
    const a: LayerConfig<Discriminated> = { kind: 'a', a: 'x' };
    expectTypeOf(a).toBeObject();
    expectTypeOf<LayerConfig<Discriminated>>().toEqualTypeOf<
      { kind?: 'a'; a?: string } | { kind?: 'b'; b?: string }
    >();
  });
});
