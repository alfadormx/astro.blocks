import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Toc from '~/components/blocks/composite/Toc.astro';

async function render(props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return container.renderToString(Toc as never, {
    props,
    request: new Request('http://localhost/'),
  });
}

const headings = [
  { depth: 1, slug: 'title', text: 'Title' },
  { depth: 2, slug: 'intro', text: 'Intro' },
  { depth: 3, slug: 'detail', text: 'Detail' },
  { depth: 4, slug: 'deep', text: 'Deep' },
  { depth: 2, slug: 'usage', text: 'Usage' },
];

const hrefs = (html: string) => [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
const tags = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>`, 'g'))].map((m) => m[0]);

describe('Toc server mode', () => {
  it('lists only h2 and h3 entries by default', async () => {
    const html = await render({ headings });
    expect(hrefs(html)).toEqual(['intro', 'detail', 'usage']);
  });

  it('links each entry to its slug', async () => {
    const html = await render({ headings });
    expect(html).toMatch(/<a href="#intro"[^>]*>Intro<\/a>/);
    expect(html).toMatch(/<a href="#usage"[^>]*>Usage<\/a>/);
  });

  it('nests h3 entries in an ol inside the h2 item', async () => {
    const html = await render({ headings });
    expect(html).toMatch(
      /<li[^>]*><a href="#intro"[^>]*>Intro<\/a>\s*<ol[^>]*>\s*<li[^>]*><a href="#detail"/
    );
  });

  it('changes the range with minDepth and maxDepth', async () => {
    const html = await render({ headings, minDepth: 1, maxDepth: 4 });
    expect(hrefs(html)).toEqual(['title', 'intro', 'detail', 'deep', 'usage']);
  });

  it('labels the nav "On this page" by default and in Spanish with langCode es', async () => {
    expect(await render({ headings })).toMatch(/<nav[^>]*aria-label="On this page"/);
    expect(await render({ headings, langCode: 'es' })).toMatch(
      /<nav[^>]*aria-label="En esta página"/
    );
  });

  it('uses ariaLabel over the localized default', async () => {
    const html = await render({ headings, ariaLabel: 'Contents', langCode: 'es' });
    expect(html).toMatch(/<nav[^>]*aria-label="Contents"/);
  });

  it('renders the headline as h2 only when set', async () => {
    expect(await render({ headings })).not.toContain('data-headline');
    const html = await render({ headings, headline: { title: 'Contents' } });
    expect(html).toMatch(/<h2[^>]*>Contents<\/h2>/);
  });

  it('puts class on nav, listClass on every ol, childrenClass on nested ols, itemClass on li and linkClass on a', async () => {
    const html = await render({
      headings,
      class: 'nav-x',
      listClass: 'list-x',
      childrenClass: 'kids-x',
      itemClass: 'item-x',
      linkClass: 'link-x',
    });
    expect(tags(html, 'nav')[0]).toContain('class="nav-x"');
    const ols = tags(html, 'ol');
    expect(ols).toHaveLength(2);
    expect(ols[0]).toContain('list-x');
    expect(ols[1]).toContain('list-x');
    expect(ols[1]).toContain('pl-3');
    expect(ols[1]).toContain('kids-x');
    expect(tags(html, 'li').every((li) => li.includes('item-x'))).toBe(true);
    expect(tags(html, 'a').every((a) => a.includes('link-x'))).toBe(true);
  });

  it('renders every list without markers by default', async () => {
    const ols = tags(await render({ headings }), 'ol');
    expect(ols).toHaveLength(2);
    expect(ols.every((ol) => ol.includes('list-none'))).toBe(true);
  });

  it('lets listClass bring the markers back', async () => {
    const ols = tags(await render({ headings, listClass: 'list-decimal' }), 'ol');
    expect(ols.every((ol) => ol.includes('list-decimal') && !ol.includes('list-none'))).toBe(true);
  });

  it('renders nothing when no heading is in range', async () => {
    const html = await render({ headings: [{ depth: 1, slug: 'a', text: 'A' }] });
    expect(html).not.toContain('<nav');
  });
});

describe('Toc scan mode', () => {
  it('renders a hidden nav with the scope and depth range when headings is unset', async () => {
    const html = await render({ scope: '#article', minDepth: 2, maxDepth: 4 });
    const nav = tags(html, 'nav')[0];
    expect(nav).toMatch(/\shidden/);
    expect(nav).toContain('data-toc-scope="#article"');
    expect(nav).toContain('data-toc-min="2"');
    expect(nav).toContain('data-toc-max="4"');
    expect(html).toMatch(/<ol[^>]*data-toc-list[^>]*><\/ol>/);
  });

  it('scans main by default', async () => {
    expect(tags(await render({}), 'nav')[0]).toContain('data-toc-scope="main"');
  });

  it('renders list and item templates carrying the merged classes', async () => {
    const html = await render({
      listClass: 'list-x',
      childrenClass: 'kids-x',
      itemClass: 'item-x',
      linkClass: 'link-x',
    });
    expect(html).toMatch(
      /<template data-toc-template="list"><ol class="[^"]*list-x[^"]*pl-3[^"]*kids-x[^"]*"><\/ol><\/template>/
    );
    expect(html).toMatch(
      /<template data-toc-template="item">\s*<li class="item-x"><a class="[^"]*link-x[^"]*"><\/a><\/li>\s*<\/template>/
    );
  });
});

describe('Toc sticky', () => {
  const offset = 'top-(--scroll-padding-top,0px)';

  it('adds sticky classes only with sticky', async () => {
    expect(tags(await render({ headings }), 'nav')[0]).not.toContain('sticky');
    const nav = tags(await render({ headings, sticky: true }), 'nav')[0];
    expect(nav).toContain('sticky');
    expect(nav).toContain(offset);
    expect(nav).toContain('max-h-[calc(100dvh-var(--scroll-padding-top,0px))]');
    expect(nav).toContain('overflow-y-auto');
  });

  it('lets a consumer top-0 replace the sticky offset', async () => {
    const nav = tags(await render({ headings, sticky: true, class: 'top-0' }), 'nav')[0];
    expect(nav).toContain('top-0');
    expect(nav).not.toContain(offset);
  });
});

describe('Toc tracking flag', () => {
  it('marks the nav for tracking by default in both modes', async () => {
    expect(tags(await render({ headings }), 'nav')[0]).toContain('data-toc-track');
    expect(tags(await render({}), 'nav')[0]).toContain('data-toc-track');
  });

  it('drops the tracking flag with trackActive false', async () => {
    expect(tags(await render({ headings, trackActive: false }), 'nav')[0]).not.toContain(
      'data-toc-track'
    );
  });
});
