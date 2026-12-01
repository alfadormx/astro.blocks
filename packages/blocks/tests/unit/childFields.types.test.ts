import { describe, expectTypeOf, it } from 'vitest';
import type { ContainerItem } from '~/types/container.types';
import type { EventCardProps } from '~/types/eventcard.types';

const headline = { title: 'T' };

describe('Container items', () => {
  it('rejects style, which nothing renders', () => {
    // @ts-expect-error style has no effect on an item
    const item: ContainerItem = { content: 'x', style: { color: 'red' } };
    expectTypeOf(item).toBeObject();
  });
});

describe('EventCard location', () => {
  it('takes the venue name only', () => {
    const card: EventCardProps = {
      headline,
      href: '/e',
      start: new Date(),
      // @ts-expect-error the card shows no address
      location: { name: 'Hall', address: '1 Main St' },
    };
    const named: EventCardProps = {
      headline,
      href: '/e',
      start: new Date(),
      location: { name: 'Hall' },
    };
    expectTypeOf(card).toBeObject();
    expectTypeOf(named).toBeObject();
  });
});
