import { describe, expectTypeOf, it } from 'vitest';
import type { NavigationTreeItem } from '~/types/navigationtree.types';
import type { NavigationTreeHorizontalProps } from '~/types/navigationtreehorizontal.types';

describe('NavigationTreeHorizontal items type', () => {
  it('rejects an inline grandchild, which the dropdown never renders', () => {
    const props: NavigationTreeHorizontalProps = {
      items: [
        {
          label: 'Products',
          children: [
            {
              label: 'One',
              // @ts-expect-error a dropdown child has no children
              children: [{ label: 'Deep' }],
            },
          ],
        },
      ],
    };
    expectTypeOf(props).toBeObject();
  });

  it('accepts a shared NavigationTreeItem array', () => {
    const shared: NavigationTreeItem[] = [
      { label: 'A', children: [{ label: 'B', children: [{ label: 'C' }] }] },
    ];
    const props: NavigationTreeHorizontalProps = { items: shared };
    expectTypeOf(props.items).toBeArray();
  });
});
