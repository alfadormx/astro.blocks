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
