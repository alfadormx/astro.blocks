import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import EntryLayoutBase from '~/components/blocks/composite/EntryLayoutBase.astro';

const render = async (slots: Record<string, string> = {}, props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(EntryLayoutBase, {
    props: { headline: { title: 'Base' }, ...props },
    slots: { default: '<p>Body</p>', ...slots },
  });
};

const tagWith = (html: string, hook: string) =>
  html.match(new RegExp(`<[a-z]+[^>]*${hook}[^>]*>`))?.[0] ?? '';

describe('EntryLayoutBase sidebar regions', () => {
  it('renders no grid wrapper when neither nav nor toc is filled', async () => {
    const html = await render();
    expect(html).not.toContain('data-entry-layout-grid');
    expect(html.trimStart()).toMatch(/^<article/);
  });

  it('puts a filled nav cell before the article and emits no toc cell', async () => {
    const html = await render({ nav: '<p>NAV</p>' });
    expect(html).toContain('data-entry-layout-grid');
    expect(html.indexOf('NAV')).toBeLessThan(html.indexOf('<article'));
    expect(html).not.toContain('data-entry-layout-toc');
  });

  it('puts a filled toc cell after the article, hidden below lg', async () => {
    const html = await render({ toc: '<p>TOC</p>' });
    expect(html.indexOf('</article>')).toBeLessThan(html.indexOf('TOC'));
    expect(
      tagWith(html, 'data-entry-layout-toc')
        .match(/class="([^"]*)"/)?.[1]
        .split(' ')
    ).toEqual(expect.arrayContaining(['hidden', 'lg:block']));
    expect(html).not.toContain('data-entry-layout-nav');
  });

  it('orders start, content and end cells when both are filled', async () => {
    const html = await render({ nav: '<p>NAV</p>', toc: '<p>TOC</p>' });
    expect(html.indexOf('NAV')).toBeLessThan(html.indexOf('data-entry-body'));
    expect(html.indexOf('data-entry-body')).toBeLessThan(html.indexOf('TOC'));
  });

  it('sizes the lg columns to the filled cells only', async () => {
    const cols = async (slots: Record<string, string>) =>
      tagWith(await render(slots), 'data-entry-layout-grid').match(/lg:grid-cols-\[[^\]]*\]/)?.[0];
    expect(await cols({ nav: 'N', toc: 'T' })).toBe('lg:grid-cols-[16rem_minmax(0,1fr)_14rem]');
    expect(await cols({ nav: 'N' })).toBe('lg:grid-cols-[16rem_minmax(0,1fr)]');
    expect(await cols({ toc: 'T' })).toBe('lg:grid-cols-[minmax(0,1fr)_14rem]');
  });
});

describe('EntryLayoutBase meta row', () => {
  it('renders no meta row when the header slot renders nothing', async () => {
    expect(await render({ header: '  ' })).not.toContain('data-entry-meta');
  });

  it('renders the header slot inside the meta row', async () => {
    expect(await render({ header: '<span>META</span>' })).toMatch(
      /data-entry-meta[^>]*>\s*<span>META<\/span>/
    );
  });
});

describe('EntryLayoutBase omitBody', () => {
  it('skips the body wrapper and the default slot when omitBody is set', async () => {
    const html = await render({}, { omitBody: true });
    expect(html).not.toContain('data-entry-body');
    expect(html).not.toContain('Body');
    expect(html).not.toContain('class="prose');
  });

  it('keeps the before and after slots when omitBody is set', async () => {
    const html = await render({ before: '<p>B</p>', after: '<p>A</p>' }, { omitBody: true });
    expect(html).toContain('<p>B</p>');
    expect(html).toContain('<p>A</p>');
    expect(html.indexOf('<p>B</p>')).toBeLessThan(html.indexOf('<p>A</p>'));
  });
});
