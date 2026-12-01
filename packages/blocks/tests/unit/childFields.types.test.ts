import { describe, expectTypeOf, it } from 'vitest';
import type { ContainerItem } from '~/types/container.types';

describe('Container items', () => {
  it('rejects style, which nothing renders', () => {
    // @ts-expect-error style has no effect on an item
    const item: ContainerItem = { content: 'x', style: { color: 'red' } };
    expectTypeOf(item).toBeObject();
  });
});
