import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Content from '~/components/blocks/composite/Content.astro';

const render = async (props: Record<string, unknown>, slots?: Record<string, string>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Content, { props, slots });
};

const image = { src: '~/assets/images/hero.jpg', alt: 'Hero' };

describe('Content headline', () => {
  it('renders no headline without headline', async () => {
    const html = await render({ image });

    expect(html).toContain('<img');
    expect(html).not.toContain('data-headline');
  });

  it('renders the headline when set', async () => {
    const html = await render({ headline: { title: 'Title' }, image });

    expect(html).toContain('data-headline');
  });
});

describe('Content image column', () => {
  it('renders a single content column and no image without image', async () => {
    const html = await render({}, { default: '<p>Body</p>' });

    expect(html).toContain('data-content-main');
    expect(html).not.toContain('data-content-image');
    expect(html).not.toContain('<img');
    expect(html).toContain('<p>Body</p>');
  });

  it('renders the content and image columns with image, content first by default', async () => {
    const html = await render({ image }, { default: '<p>Body</p>' });

    expect(html).toContain('data-content-main');
    expect(html).toContain('data-content-image');
    expect(html).toContain('<img');
    expect(html.indexOf('data-content-main')).toBeLessThan(html.indexOf('data-content-image'));
  });

  it('puts the image column first with imagePosition left', async () => {
    const html = await render({ image, imagePosition: 'left' });

    expect(html).toContain('data-content-main');
    expect(html.indexOf('data-content-image')).toBeGreaterThan(-1);
    expect(html.indexOf('data-content-image')).toBeLessThan(html.indexOf('data-content-main'));
  });

  it('throws when image has no alt', async () => {
    await expect(render({ image: { src: '~/assets/images/hero.jpg' } })).rejects.toThrow();
  });
});

describe('Content with every field set', () => {
  it('renders the headline, both columns, the action and the items grid', async () => {
    const html = await render(
      {
        headline: { title: 'Title' },
        image,
        action: { label: 'Go', href: '#' },
        itemsGrid: { items: [{ title: 'One' }] },
      },
      { default: '<p>Body</p>' }
    );

    expect(html).toContain('data-headline');
    expect(html).toContain('data-content-main');
    expect(html).toContain('data-content-image');
    expect(html).toContain('Go');
    expect(html).toContain('@container');
  });
});

describe('Content action wrapper', () => {
  const action = { label: 'Go', href: '#' };

  it('merges actionClass onto the wrapper around the action', async () => {
    const html = await render({ action, actionClass: 'mt-2' });

    expect(html).toMatch(/<div class="mt-2">\s*(?:<div class="contents">\s*)?<a\b/);
  });

  it('merges actionClass over the spacing above the items grid', async () => {
    const html = await render({
      action,
      actionClass: 'mb-10',
      itemsGrid: { items: [{ title: 'One' }] },
    });

    expect(html).toMatch(/<div class="md:mb-6 mb-10">\s*(?:<div class="contents">\s*)?<a\b/);
  });
});

describe('Content image widths', () => {
  it('replaces the internal widths with the image widths', async () => {
    const html = await render({
      image: { src: 'https://images.unsplash.com/photo-1?w=10', alt: 'Hero', widths: [300] },
    });
    expect(html).toMatch(/\s300w\b/);
    expect(html).not.toMatch(/\s(400|768)w\b/);
  });
});
