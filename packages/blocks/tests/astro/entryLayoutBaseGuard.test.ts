import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import CaseStudyLayout from '~/components/blocks/composite/CaseStudyLayout.astro';
import EventLayout from '~/components/blocks/composite/EventLayout.astro';
import PostLayout from '~/components/blocks/composite/PostLayout.astro';

type Component = Parameters<AstroContainer['renderToString']>[0];

const shared = {
  headline: { title: 'Guard' },
  image: { src: '~/assets/images/hero.jpg', alt: 'Cover' },
  badge: { text: 'Free' },
  tags: ['one', 'two'],
  class: 'guard-root',
};

const stable = (html: string) => html.replace(/\/@fs\/[^"&\s]*/g, '/@fs/<path>');

const render = async (component: Component, props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return stable(
    await container.renderToString(component, {
      props: { ...shared, ...props },
      slots: { default: '<p>Body</p>' },
    })
  );
};

describe('entry layouts keep their markup when the base has no sidebars', () => {
  it('PostLayout', async () => {
    await expect(
      await render(PostLayout, { date: new Date('2026-10-01T12:00:00Z'), author: 'Ada' })
    ).toMatchFileSnapshot('__snapshots__/postLayout.html.snap');
  });

  it('CaseStudyLayout', async () => {
    await expect(
      await render(CaseStudyLayout, {
        client: 'Acme',
        date: new Date('2026-06-10T12:00:00Z'),
        results: [{ label: 'Leads', value: '+40%' }],
        location: { name: 'Remote' },
      })
    ).toMatchFileSnapshot('__snapshots__/caseStudyLayout.html.snap');
  });

  it('EventLayout', async () => {
    await expect(
      await render(EventLayout, {
        start: new Date('2026-11-01T18:00:00Z'),
        end: new Date('2026-11-01T20:00:00Z'),
        registrationUrl: 'https://example.com/r',
        location: { name: 'Online' },
      })
    ).toMatchFileSnapshot('__snapshots__/eventLayout.html.snap');
  });
});
