import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Footer from '~/components/blocks/composite/Footer.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Footer, { props });
};

const classOfBlockHolding = (html: string, text: string) =>
  html.match(new RegExp(`<div class="([^"]*)">\\s*(?:<p>)?${text}`))?.[1];

describe('Footer footnote and disclaimer defaults', () => {
  it('colours the footnote and disclaimer with the muted token', async () => {
    const html = await render({ footnote: 'Footnote', disclaimer: 'Disclaimer' });

    expect(html).not.toContain('text-subtle');
    expect(classOfBlockHolding(html, 'Footnote')).toBe('text-sm text-muted');
    expect(classOfBlockHolding(html, 'Disclaimer')).toBe('text-xs text-muted');
  });

  it('gives the footnote no outer margin, so a border-t spans its width', async () => {
    const html = await render({ footnote: 'Footnote', footnoteClass: 'border-t' });

    expect(classOfBlockHolding(html, 'Footnote')).toBe('text-sm text-muted border-t');
  });
});

describe('Footer footnote row', () => {
  it('renders no footnote block without footnote', async () => {
    const html = await render({ socialButtons: [{ label: 'X', href: '#' }] });

    expect(html).toContain('href="#"');
    expect(html).not.toContain('class="text-sm text-muted"');
  });

  it('renders no footnote row with neither footnote nor socialButtons', async () => {
    const html = await render({ languageToggle: {} });

    expect(html).toContain('<footer');
    expect(html).not.toContain('md:justify-between');
  });

  it('pushes social buttons to the end at md so they stay right without a footnote', async () => {
    const html = await render({ socialButtons: [{ label: 'X', href: '#' }] });

    expect(html).toMatch(/<div class="[^"]*\bmd:ml-auto\b[^"]*">/);
  });

  it('keeps the row and the footnote when footnote is set', async () => {
    const html = await render({ footnote: 'Footnote' });

    expect(html).toContain('md:justify-between');
    expect(classOfBlockHolding(html, 'Footnote')).toBe('text-sm text-muted');
  });
});

describe('Footer logo wrapper', () => {
  it('spaces the logo with mb-2 by default', async () => {
    expect(await render({})).toContain('<div class="mb-2">');
  });

  it('merges logoClass over the default spacing', async () => {
    const html = await render({ logoClass: 'mb-6' });

    expect(html).toContain('<div class="mb-6">');
    expect(html).not.toContain('<div class="mb-2">');
  });
});
