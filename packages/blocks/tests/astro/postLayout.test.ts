import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import PostLayout from '~/components/blocks/composite/PostLayout.astro';

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(PostLayout, {
    props: { headline: { title: 'Hello' }, date: new Date('2026-10-01T12:00:00Z'), ...props },
    slots: { default: '<p>Body text</p>' },
  });
};

describe('PostLayout', () => {
  it('renders the title as an h1', async () => {
    expect(await render()).toMatch(/<h1[^>]*>\s*Hello\s*<\/h1>/);
  });

  it('renders the body inside the typography hook', async () => {
    expect(await render()).toMatch(/data-entry-body[^>]*>\s*<p>Body text<\/p>/);
  });

  it('merges bodyClass onto the body wrapper', async () => {
    expect(await render({ bodyClass: 'max-w-none' })).toMatch(
      /<div class="prose max-w-none" data-entry-body>/
    );
  });

  it('renders the date as a machine-readable time', async () => {
    expect(await render()).toContain('<time datetime="2026-10-01T12:00:00.000Z">');
  });

  it('shows updated, author and reading time when set', async () => {
    const html = await render({
      updated: new Date('2026-10-20T12:00:00Z'),
      author: 'Ada',
      readingTime: 3,
    });
    expect(html).toMatch(/Updated\s*<time datetime="2026-10-20/);
    expect(html).toContain('By Ada');
    expect(html).toContain('3 min read');
  });

  it('hides the reading time when false', async () => {
    expect(await render({ readingTime: false })).not.toContain('min read');
  });

  it('formats dates in the layout language', async () => {
    expect(await render({ langCode: 'es', updated: new Date('2026-10-20') })).toContain(
      'Actualizado'
    );
  });

  it('marks the meta line with data-entry-meta', async () => {
    expect(await render()).toMatch(
      /<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-emphasis" data-entry-meta>/
    );
  });

  it('merges metaClass over the meta line defaults', async () => {
    expect(await render({ metaClass: 'gap-x-6' })).toMatch(
      /<div class="flex flex-wrap items-center gap-y-1 text-sm text-emphasis gap-x-6" data-entry-meta>/
    );
  });

  const image = { src: '~/assets/images/hero.jpg', alt: 'Cover' };

  it('overlays the badge on the cover when there is one', async () => {
    const html = await render({ image, badge: { text: 'Free', intent: 'success' } });
    const cover = html.match(/<div[^>]*data-entry-cover[^>]*>[\s\S]*?<\/span>/)?.[0] ?? '';
    expect(cover).toContain('<img');
    expect(cover).toMatch(
      /<span[^>]*class="[^"]*absolute[^"]*"[^>]*data-entry-layout-badge|<span[^>]*data-entry-layout-badge[^>]*class="[^"]*absolute/
    );
    expect(cover).toMatch(/>Free<\/span>$/);
  });

  it('puts the badge above the title when there is no cover', async () => {
    const html = await render({ badge: { text: 'New' } });
    expect(html).not.toContain('data-entry-cover');
    expect(html.indexOf('data-entry-layout-badge')).toBeLessThan(html.indexOf('<h1'));
  });

  it('leaves the cover unwrapped without a badge', async () => {
    const html = await render({ image });
    expect(html).not.toContain('data-entry-cover');
    expect(html).not.toContain('data-entry-layout-badge');
  });
});
