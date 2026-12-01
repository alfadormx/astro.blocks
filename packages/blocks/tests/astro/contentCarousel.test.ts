import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import ContentCarousel from '~/components/blocks/composite/ContentCarousel.astro';

const imgStyles = (html: string) =>
  [...html.matchAll(/<img\b[^>]*\sstyle="([^"]*)"/g)].map((m) => m[1]);

describe('ContentCarousel', () => {
  it('local-asset slides keep the 16:9 aspect ratio without a fixed px height', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(ContentCarousel, {
      props: {
        items: [{ src: '~/assets/images/hero.jpg', alt: 'Brand refresh' }],
      },
    });
    const styles = imgStyles(html);
    expect(styles).toHaveLength(1);
    for (const style of styles) {
      expect(style).not.toMatch(/(^|[;\s])height:\s*\d+(\.\d+)?px/);
      expect(style).toContain(`aspect-ratio: ${16 / 9}`);
    }
  });
});

const hasHook = (html: string, hook: string) =>
  new RegExp(`<[a-z]+\\b[^>]*\\s${hook}[\\s>=]`).test(html);

describe('ContentCarousel prev and next buttons', () => {
  const items = [
    { src: 'https://images.unsplash.com/photo-1?w=10', alt: 'A', width: 800, height: 450 },
    { src: 'https://images.unsplash.com/photo-2?w=10', alt: 'B', width: 800, height: 450 },
  ];
  const render = async (props: Record<string, unknown>) => {
    const container = await AstroContainer.create();
    return container.renderToString(ContentCarousel, { props: { items, ...props } });
  };

  it('renders both by default', async () => {
    const html = await render({});
    expect(hasHook(html, 'data-carousel-prev')).toBe(true);
    expect(hasHook(html, 'data-carousel-next')).toBe(true);
  });

  it('hides both when false over their classed internal defaults', async () => {
    const html = await render({ prevButton: false, nextButton: false });
    expect(hasHook(html, 'data-carousel-prev')).toBe(false);
    expect(hasHook(html, 'data-carousel-next')).toBe(false);
  });
});
