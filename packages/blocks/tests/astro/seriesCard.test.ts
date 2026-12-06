import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import SeriesCard from '~/components/blocks/composite/SeriesCard.astro';

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(SeriesCard, {
    props: {
      headline: { title: 'SEO' },
      href: '/courses/seo',
      partCount: 3,
      duration: 3900,
      ...props,
    },
  });
};

const anchors = (html: string) => html.match(/<a\b[\s\S]*?<\/a>/g) ?? [];
const eyebrow = (html: string) =>
  html.match(/data-entry-card-eyebrow[^>]*>([\s\S]*?)<\/p>/)?.[1]!.trim();

describe('SeriesCard', () => {
  it('shows the part count and total duration in the eyebrow', async () => {
    expect(eyebrow(await render())).toBe('3 parts · 1 h 05');
  });

  it('writes the eyebrow in Spanish for es', async () => {
    expect(eyebrow(await render({ langCode: 'es' }))).toBe('3 partes · 1 h 05');
  });

  it('uses the singular for one part', async () => {
    expect(eyebrow(await render({ partCount: 1, duration: 720 }))).toBe('1 part · 12 min');
  });

  it.each([0, false])('hides the part count when partCount is %s', async (partCount) => {
    expect(eyebrow(await render({ partCount }))).toBe('1 h 05');
  });

  it.each([0, false])('hides the duration when duration is %s', async (duration) => {
    expect(eyebrow(await render({ duration }))).toBe('3 parts');
  });

  it('renders no eyebrow when both are hidden', async () => {
    expect(await render({ partCount: false, duration: 0 })).not.toContain(
      'data-entry-card-eyebrow'
    );
  });

  it('renders exactly one link, whose text is the title', async () => {
    const links = anchors(await render());
    expect(links).toHaveLength(1);
    expect(links[0]!).toMatch(/href="\/courses\/seo"/);
    expect(links[0]!.replace(/<[^>]+>/g, '').trim()).toBe('SEO');
  });

  it('renders a badge in the eyebrow row', async () => {
    const html = await render({ badge: { text: 'Free', intent: 'success' } });
    const row = html.match(/data-entry-card-eyebrow[\s\S]*?<\/div>/)?.[0] ?? '';
    expect(row).toContain('data-entry-card-badge');
  });

  it('hides the read-more text from assistive tech', async () => {
    expect(await render()).toMatch(/<span[^>]*aria-hidden="true"[^>]*>\s*Read more/);
  });

  it('uses the Spanish read-more text for es', async () => {
    expect(await render({ langCode: 'es' })).toContain('Leer más');
  });

  it('lets readMoreLabel override the read-more text', async () => {
    expect(await render({ readMoreLabel: 'View course' })).toMatch(
      /<span[^>]*aria-hidden="true"[^>]*>\s*View course/
    );
  });
});
