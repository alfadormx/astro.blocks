import { describe, expectTypeOf, it } from 'vitest';
import type { ContainerItem } from '~/types/container.types';
import type { EventCardProps } from '~/types/eventcard.types';
import type { TeamProps } from '~/types/team.types';
import type { TestimonialAuthor } from '~/types/testimonials.types';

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

describe('Team grid', () => {
  it('rejects a flat columns', () => {
    // @ts-expect-error grid fields live in itemsGrid
    const props: TeamProps = { members: [], columns: 2 };
    expectTypeOf(props).toBeObject();
  });

  it('rejects a flat gap', () => {
    // @ts-expect-error grid fields live in itemsGrid
    const props: TeamProps = { members: [], gap: 'loose' };
    expectTypeOf(props).toBeObject();
  });

  it('rejects a flat fillLastRow', () => {
    // @ts-expect-error grid fields live in itemsGrid
    const props: TeamProps = { members: [], fillLastRow: true };
    expectTypeOf(props).toBeObject();
  });

  it('rejects a root class, since Team renders no root element', () => {
    // @ts-expect-error grid classes live in itemsGrid.class
    const props: TeamProps = { members: [], class: 'x' };
    expectTypeOf(props).toBeObject();
  });

  it('takes the grid through itemsGrid', () => {
    const team: TeamProps = {
      members: [],
      itemsGrid: { columns: 2, gap: 'loose', fillLastRow: true, class: 'x' },
    };
    expectTypeOf(team).toBeObject();
  });

  it('keeps members and the member layer out of itemsGrid', () => {
    // @ts-expect-error members are Team's own
    const team: TeamProps = { members: [], itemsGrid: { items: [] } };
    expectTypeOf(team).toBeObject();
  });

  it('keeps selection out of itemsGrid, since member cards carry their own links', () => {
    const team: TeamProps = {
      members: [],
      // @ts-expect-error a selectable grid would nest controls inside member links
      itemsGrid: { selection: { mode: 'single', group: 'team' } },
    };
    const selected: TeamProps = {
      members: [],
      // @ts-expect-error no selection, so no selected-state layer
      itemsGrid: { selectedItemConfig: {} },
    };
    expectTypeOf(team).toBeObject();
    expectTypeOf(selected).toBeObject();
  });
});

describe('Testimonial author photo', () => {
  it('is named image, after its block', () => {
    const author: TestimonialAuthor = { name: 'Ana', image: { src: '/a.jpg', alt: '' } };
    // @ts-expect-error avatar is now image
    const old: TestimonialAuthor = { name: 'Ana', avatar: { src: '/a.jpg', alt: '' } };
    expectTypeOf(author).toBeObject();
    expectTypeOf(old).toBeObject();
  });
});
