import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import { collectionEntries, findEntry } from '~/integration/collections/pages';
import OnDemandEntry from './fixtures/onDemandEntry.astro';
import StaticEntry from './fixtures/staticEntry.astro';

type Component = Parameters<AstroContainer['renderToString']>[0];

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const attr = (html: string, name: string) => {
  const raw = html.match(new RegExp(`data-${name}="([^"]*)"`))?.[1];
  return raw === undefined ? undefined : JSON.parse(decode(raw));
};

const render = async (
  component: Component,
  {
    props = {},
    params = {},
    path = '/',
  }: { props?: object; params?: Record<string, string | undefined>; path?: string } = {}
) => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(component, {
    props: props as Record<string, unknown>,
    params,
    locals: {},
    request: new Request(`http://localhost${path}`),
  });
  return {
    html,
    layout: attr(html, 'layout'),
    metadata: attr(html, 'metadata'),
    alternates: attr(html, 'alternates'),
  };
};

describe('collection entry pages', () => {
  it('renders an entry from static props with its translations as alternates', async () => {
    const page = await render(StaticEntry, {
      props: { langCode: 'es', collection: 'posts', key: 'hello' },
      path: '/es/blog/hola',
    });
    expect(page.layout.headline.title).toBe('Hola');
    expect(page.alternates.hreflang).toEqual({ en: '/blog/hello', es: '/es/blog/hola' });
  });

  it('finds the props collectionEntries gives the same path', async () => {
    const paths = await collectionEntries('posts');
    expect(paths.length).toBeGreaterThan(0);
    for (const { params, props } of paths) {
      expect(await findEntry('posts', params)).toEqual(props);
    }
  });

  it('finds nothing for an unknown slug', async () => {
    expect(await findEntry('posts', { slug: 'nope' })).toBeUndefined();
  });

  it('renders an on-demand entry with the same layout, metadata and alternates as the static route', async () => {
    const onDemand = await render(OnDemandEntry, {
      params: { lang: 'es', slug: 'hola' },
      path: '/es/blog/hola',
    });
    const fromProps = await render(StaticEntry, {
      props: { langCode: 'es', collection: 'posts', key: 'hello' },
      path: '/es/blog/hola',
    });
    expect(onDemand.layout).toEqual(fromProps.layout);
    expect(onDemand.metadata).toEqual(fromProps.metadata);
    expect(onDemand.alternates).toEqual(fromProps.alternates);
    expect(onDemand.html).toContain('Saludo');
  });

  it.each([
    { slug: 'nope' },
    { lang: 'es', slug: 'only-en' },
    { slug: 'hola' },
    { lang: 'fr', slug: 'hello' },
  ])('answers 404 on demand for %o', async (params) => {
    const container = await AstroContainer.create();
    const response = await container.renderToResponse(OnDemandEntry, {
      params,
      request: new Request('http://localhost/blog/x'),
    });
    expect(response.status).toBe(404);
  });
});
