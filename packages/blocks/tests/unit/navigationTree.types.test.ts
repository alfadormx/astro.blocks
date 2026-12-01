import { describe, expectTypeOf, it } from 'vitest';
import type { NavigationTreeProps } from '~/types/navigationtree.types';

describe('NavigationTree expansionStrategy type', () => {
  it('rejects toggleable, which behaves like active-only', () => {
    const props: NavigationTreeProps = {
      items: [],
      // @ts-expect-error toggleable is not a strategy
      expansionStrategy: 'toggleable',
    };
    expectTypeOf(props).toBeObject();
  });

  it('rejects active-siblings, which behaves like active-only', () => {
    const props: NavigationTreeProps = {
      items: [],
      // @ts-expect-error active-siblings is not a strategy
      expansionStrategy: 'active-siblings',
    };
    expectTypeOf(props).toBeObject();
  });
});

describe('NavigationTree expansion strategy names', () => {
  it('rejects first-level, renamed collapsed', () => {
    const props: NavigationTreeProps = {
      items: [],
      // @ts-expect-error first-level is now collapsed
      expansionStrategy: 'first-level',
    };
    expectTypeOf(props).toBeObject();
  });

  it('rejects depth without its maxDepth', () => {
    const props: NavigationTreeProps = {
      items: [],
      // @ts-expect-error the depth strategy is { maxDepth }
      expansionStrategy: 'depth',
    };
    expectTypeOf(props).toBeObject();
  });

  it('rejects a maxDepth beside the strategy', () => {
    const props: NavigationTreeProps = {
      items: [],
      expansionStrategy: 'always',
      // @ts-expect-error maxDepth lives inside the depth strategy
      maxDepth: 1,
    };
    expectTypeOf(props).toBeObject();
  });

  it('accepts collapsed and a depth object', () => {
    const collapsed: NavigationTreeProps = { items: [], expansionStrategy: 'collapsed' };
    const depth: NavigationTreeProps = { items: [], expansionStrategy: { maxDepth: 1 } };
    expectTypeOf(collapsed).toBeObject();
    expectTypeOf(depth).toBeObject();
  });
});
