import { describe, expect, expectTypeOf, it } from 'vitest';
import type { ConfiguratorToggleOption } from '~/types/configurator.types';
import type { PricingToggleGroup } from '~/types/pricing.types';
import type { ToggleGroupOption, ToggleGroupProps } from '~/types/togglegroup.types';
import { toggleGroupName, validateToggleGroup } from '~/utils/toggleGroup';

type ValidatedProps = Parameters<typeof validateToggleGroup>[0];

const option = (code: string, extra: Partial<ToggleGroupOption> = {}): ToggleGroupOption => ({
  code,
  label: code,
  ...extra,
});

const props: Pick<ToggleGroupProps, 'group' | 'label' | 'options'> = {
  group: 'g',
  label: 'Group',
  options: [option('a'), option('b')],
};

describe('validateToggleGroup', () => {
  const throwCases: Array<{ name: string; input: ValidatedProps; expected: RegExp }> = [
    { name: 'missing group', input: { ...props, group: '' }, expected: /a group is required/ },
    {
      name: 'no label and no labelledBy',
      input: { ...props, label: undefined },
      expected: /needs a label or labelledBy/,
    },
    { name: 'empty options', input: { ...props, options: [] }, expected: /has no options/ },
    {
      name: 'option without code',
      input: { ...props, options: [option('a'), option('')] },
      expected: /option 1 .* has no code/,
    },
    {
      name: 'duplicate code',
      input: { ...props, options: [option('a'), option('a')] },
      expected: /code "a" is used twice/,
    },
    {
      name: 'two selected',
      input: {
        ...props,
        options: [option('a', { selected: true }), option('b', { selected: true })],
      },
      expected: /2 options selected/,
    },
    {
      name: 'selected and disabled option',
      input: { ...props, options: [option('a', { selected: true, disabled: true })] },
      expected: /both selected and disabled/,
    },
    {
      name: 'selected option in disabled group',
      input: { ...props, disabled: true, options: [option('a', { selected: true }), option('b')] },
      expected: /both selected and disabled/,
    },
    { name: 'message prefix', input: { ...props, group: '' }, expected: /^toggleGroup: / },
  ];

  it.each(throwCases)('throws: $name', ({ input, expected }) => {
    expect(() => validateToggleGroup(input)).toThrow(expected);
  });

  it('accepts a valid group with nothing selected', () => {
    expect(() => validateToggleGroup(props)).not.toThrow();
  });

  it('accepts labelledBy without label', () => {
    expect(() =>
      validateToggleGroup({ ...props, label: undefined, labelledBy: 'heading' })
    ).not.toThrow();
  });
});

describe('toggleGroupName', () => {
  it('returns distinct names for the same group', () => {
    expect(toggleGroupName('g')).not.toBe(toggleGroupName('g'));
  });
});

type OptionImage = NonNullable<ToggleGroupOption['image']>;
type LayerImage = NonNullable<NonNullable<ToggleGroupProps['defaultOptionConfig']>['image']>;
type ConfiguratorOptionImage = NonNullable<ConfiguratorToggleOption['image']>;
type PricingOptionImage = NonNullable<NonNullable<PricingToggleGroup['options']>[number]['image']>;

describe('toggle group option image types', () => {
  it('an option image rejects id and keeps src, alt and class', () => {
    const image: OptionImage = {
      src: '/a.jpg',
      // @ts-expect-error each option renders once per state, so an image id would repeat
      id: 'img',
    };
    expectTypeOf(image).toBeObject();
    expectTypeOf<{ src: string; alt: string; class: string }>().toExtend<OptionImage>();
  });

  it('an option layer image rejects id and keeps src, alt and class', () => {
    const image: LayerImage = {
      src: '/a.jpg',
      // @ts-expect-error a layer image reaches every option in both states
      id: 'img',
    };
    expectTypeOf(image).toBeObject();
    expectTypeOf<{ src: string; alt: string; class: string }>().toExtend<LayerImage>();
  });

  it('a configurator toggle option image rejects id and keeps src, alt and class', () => {
    const image: ConfiguratorOptionImage = {
      src: '/a.jpg',
      // @ts-expect-error Configurator options render through ToggleGroup
      id: 'img',
    };
    expectTypeOf(image).toBeObject();
    expectTypeOf<{ src: string; alt: string; class: string }>().toExtend<ConfiguratorOptionImage>();
  });

  it('a pricing billing option image rejects id and keeps src, alt and class', () => {
    const image: PricingOptionImage = {
      src: '/a.jpg',
      // @ts-expect-error Pricing billing options render through ToggleGroup
      id: 'img',
    };
    expectTypeOf(image).toBeObject();
    expectTypeOf<{ src: string; alt: string; class: string }>().toExtend<PricingOptionImage>();
  });
});
