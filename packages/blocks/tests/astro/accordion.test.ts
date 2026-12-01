import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Accordion from '~/components/blocks/primitives/Accordion.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Accordion, { props });
};

describe('Accordion rich text', () => {
  it('renders Markdown emphasis inside an item title', async () => {
    const html = await render({ items: [{ title: 'Is it **free**?', content: 'Yes.' }] });

    expect(html).toMatch(/<span [^>]*>Is it <strong>free<\/strong>\?<\/span>/);
  });
});

describe('Accordion title tag', () => {
  const items = [{ title: 'Is it **free**?', content: 'Yes.' }];

  it('renders a heading titleTag as the summary heading, with no Headline wrapper', async () => {
    const html = await render({ items, titleTag: 'h3' });

    expect(html).toMatch(/<summary [^>]*>\s*<h3 [^>]*>Is it <strong>free<\/strong>\?<\/h3>/);
    expect(html).not.toContain('data-headline');
  });

  it('keeps a consumer titleClass over the heading defaults', async () => {
    const html = await render({ items, titleTag: 'h4', titleClass: 'text-2xl font-bold' });

    expect(html).toMatch(/<h4 class="[^"]*\btext-2xl\b[^"]*\bfont-bold\b[^"]*">/);
    expect(html).not.toMatch(/<h4 class="[^"]*\bfont-semibold\b/);
  });

  it('renders the default span title as a plain element', async () => {
    const html = await render({ items });

    expect(html).toMatch(/<summary [^>]*>\s*<span class="m-0 font-semibold text-normal">/);
  });
});
