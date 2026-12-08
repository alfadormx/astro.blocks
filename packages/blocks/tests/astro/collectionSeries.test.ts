import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import {
  findPart,
  findSeries,
  partPaths,
  seriesIndex,
  seriesPaths,
} from '~/integration/collections/pages';
import OnDemandPart from './fixtures/onDemandPart.astro';
import OnDemandSeries from './fixtures/onDemandSeries.astro';
import { attr, renderPage, type Component, type RenderOptions } from './fixtures/render';
import StaticPart from './fixtures/staticPart.astro';
import StaticSeries from './fixtures/staticSeries.astro';

const render = async (component: Component, options: RenderOptions = {}) => {
  const html = await renderPage(component, options);
  return {
    html,
    props: attr(html, 'props'),
    metadata: attr(html, 'metadata'),
    alternates: attr(html, 'alternates'),
    part: attr(html, 'part'),
    index: attr(html, 'index'),
    neighbours: attr(html, 'neighbours'),
    layout: attr(html, 'layout'),
  };
};

const status = async (component: Component, params: Record<string, string | undefined>) => {
  const container = await AstroContainer.create();
  const response = await container.renderToResponse(component, {
    params,
    request: new Request('http://localhost/courses/x'),
  });
  return response.status;
};

describe('series pages', () => {
  it('gives one path per series per language it is written in', async () => {
    const paths = await seriesPaths('courses');
    expect(paths.map(({ params }: { params: object }) => params)).toEqual(
      expect.arrayContaining([
        { lang: undefined, series: 'seo' },
        { lang: undefined, series: 'quick' },
        { lang: 'es', series: 'posicionamiento' },
      ])
    );
    expect(paths).toHaveLength(3);
  });

  it('finds the props seriesPaths gives the same path', async () => {
    for (const { params, props } of await seriesPaths('courses')) {
      expect(await findSeries('courses', params)).toEqual(props);
    }
  });

  it('renders an on-demand series with the same metadata and alternates as the static route', async () => {
    const onDemand = await render(OnDemandSeries, {
      params: { lang: 'es', series: 'posicionamiento' },
      path: '/es/courses/posicionamiento',
    });
    const fromProps = await render(StaticSeries, {
      props: { langCode: 'es', collection: 'courses', key: 'seo' },
      path: '/es/courses/posicionamiento',
    });
    expect(onDemand.props).toEqual(fromProps.props);
    expect(onDemand.metadata).toEqual(fromProps.metadata);
    expect(onDemand.alternates).toEqual(fromProps.alternates);
    expect(onDemand.alternates.hreflang).toEqual({
      en: '/courses/seo',
      es: '/es/courses/posicionamiento',
    });
    expect(onDemand.html).toContain('Resumen');
  });

  it('points the toggle at the series list for a language the series is not written in', async () => {
    const page = await render(StaticSeries, {
      props: { langCode: 'en', collection: 'courses', key: 'quick' },
      path: '/courses/quick',
    });
    expect(page.alternates.hreflang).not.toHaveProperty('es');
    expect(page.alternates.toggle.es).toBe('/es/courses');
  });

  it.each([
    { series: 'nope' },
    { series: 'posicionamiento' },
    { lang: 'es', series: 'quick' },
    { lang: 'fr', series: 'seo' },
  ])('answers 404 on demand for %o', async (params) => {
    expect(await status(OnDemandSeries, params)).toBe(404);
  });
});

const section = (html: string, hook: string, tag: string) =>
  html.match(new RegExp(`<${tag}[^>]*${hook}[\\s\\S]*?</${tag}>`))?.[0] ?? '';
const factPairs = (html: string) =>
  [
    ...section(html, 'data-series-facts', 'dl').matchAll(
      /<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g
    ),
  ].map((m) => [m[1].trim(), m[2].trim()]);
const startHref = (html: string) =>
  html.match(/<div[^>]*data-series-start[\s\S]*?href="([^"]*)"/)?.[1];

describe('series layout', () => {
  const seoEn = () =>
    render(StaticSeries, {
      props: { langCode: 'en', collection: 'courses', key: 'seo' },
      path: '/courses/seo',
    });
  const seoEs = () =>
    render(StaticSeries, {
      props: { langCode: 'es', collection: 'courses', key: 'seo' },
      path: '/es/courses/posicionamiento',
    });

  it('returns layout props for a series', async () => {
    const { layout } = await seoEn();
    expect(layout.headline).toEqual({ title: 'SEO', subtitle: 'SEO course' });
    expect(layout.langCode).toBe('en');
    expect(layout.index.partCount).toBe(3);
    expect(layout.headings.map((h: { text: string }) => h.text)).toContain('Overview');
  });

  it('renders the series page with facts, Start and Toc', async () => {
    const { html } = await seoEn();
    expect(factPairs(html)).toEqual([
      ['Parts', '3'],
      ['Duration', '17 min'],
    ]);
    expect(startHref(html)).toBe('/courses/seo/basics/intro');
    expect(section(html, 'data-entry-layout-toc', 'aside')).toContain('href="#overview"');
    expect(html).toContain('data-series-navigation');
  });

  it('labels a Spanish series page in Spanish', async () => {
    const { html, layout } = await seoEs();
    expect(factPairs(html)[0]).toEqual(['Partes', '2']);
    expect(section(html, 'data-entry-layout-toc', 'aside')).toContain('href="#resumen"');
    expect(startHref(html)).toBe(layout.index.chapters[0].parts[0].href);
  });

  it('gives the same layout on demand', async () => {
    const onDemand = await render(OnDemandSeries, {
      params: { lang: 'es', series: 'posicionamiento' },
      path: '/es/courses/posicionamiento',
    });
    expect(onDemand.layout).toEqual((await seoEs()).layout);
  });
});

type PartPath = { params: Record<string, string | undefined>; props: object };

describe('part pages', () => {
  it('gives one path per part per language, with the chapter only where the series has chapters', async () => {
    const params = (await partPaths('lessons')).map((p: PartPath) => p.params);
    expect(params).toEqual(
      expect.arrayContaining([
        { lang: undefined, series: 'seo', chapter: 'basics', part: 'intro' },
        { lang: undefined, series: 'seo', chapter: 'advanced', part: 'links' },
        { lang: undefined, series: 'quick', part: 'one' },
        { lang: 'es', series: 'posicionamiento', chapter: 'basics', part: 'configuracion' },
      ])
    );
    expect(params).toHaveLength(7);
    expect(params).not.toContainEqual(expect.objectContaining({ lang: 'es', part: 'links' }));
  });

  it('keeps the parts the filter accepts', async () => {
    const paths = await partPaths('lessons', { filter: (p) => p.data.free });
    expect(paths.map((p: PartPath) => p.params)).toEqual([
      { lang: undefined, series: 'seo', chapter: 'basics', part: 'intro' },
      { lang: 'es', series: 'posicionamiento', chapter: 'basics', part: 'intro' },
    ]);
  });

  it('finds the props partPaths gives, from named params and from a rest param', async () => {
    for (const { params, props } of (await partPaths('lessons')) as PartPath[]) {
      const { lang, ...segments } = params;
      expect(await findPart('lessons', params)).toEqual(props);
      expect(await findPart('lessons', { lang, path: Object.values(segments).join('/') })).toEqual(
        props
      );
    }
  });

  it('renders an on-demand part with the same metadata, alternates and position as the static route', async () => {
    const onDemand = await render(OnDemandPart, {
      params: { lang: 'es', path: 'posicionamiento/basics/configuracion' },
      path: '/es/courses/posicionamiento/basics/configuracion',
    });
    const fromProps = await render(StaticPart, {
      props: { langCode: 'es', collection: 'lessons', key: 'seo/basics/setup' },
      path: '/es/courses/posicionamiento/basics/configuracion',
    });
    expect(onDemand.props).toEqual(fromProps.props);
    expect(onDemand.metadata).toEqual(fromProps.metadata);
    expect(onDemand.alternates).toEqual(fromProps.alternates);
    expect(onDemand.part).toEqual(fromProps.part);
    expect(onDemand.part.series.href).toBe('/es/courses/posicionamiento');
    expect(onDemand.alternates.hreflang).toEqual({
      en: '/courses/seo/basics/setup',
      es: '/es/courses/posicionamiento/basics/configuracion',
    });
    expect(onDemand.part.position).toBe(2);
    expect(onDemand.part.chapter.title).toBe('Fundamentos');
    expect(onDemand.html).toContain('Herramientas');
  });

  it('gives a part its series href, equal on demand', async () => {
    const en = await render(StaticPart, {
      props: { langCode: 'en', collection: 'lessons', key: 'seo/basics/setup' },
      path: '/courses/seo/basics/setup',
    });
    const es = await render(StaticPart, {
      props: { langCode: 'es', collection: 'lessons', key: 'seo/basics/setup' },
      path: '/es/courses/posicionamiento/basics/configuracion',
    });
    expect(en.part.series.href).toBe('/courses/seo');
    expect(es.part.series.href).toBe('/es/courses/posicionamiento');
  });

  it('marks a part with a series as an article', async () => {
    const page = await render(StaticPart, {
      props: { langCode: 'en', collection: 'lessons', key: 'seo/basics/setup' },
      path: '/courses/seo/basics/setup',
    });
    expect(page.metadata.openGraph.type).toBe('article');
  });

  it("toggles an untranslated part to that language's series page", async () => {
    const page = await render(StaticPart, {
      props: { langCode: 'en', collection: 'lessons', key: 'seo/advanced/links' },
      path: '/courses/seo/advanced/links',
    });
    expect(page.alternates.toggle.es).toBe('/es/courses/posicionamiento');
    expect(page.alternates.hreflang).not.toHaveProperty('es');
  });

  it.each([
    { path: 'nope/basics/intro' },
    { path: 'seo/nope/intro' },
    { path: 'seo/basics/nope' },
    { path: 'seo/intro' },
    { path: 'seo/basics/intro/x' },
    { lang: 'es', path: 'posicionamiento/advanced/links' },
    { path: 'posicionamiento/basics/intro' },
    { lang: 'fr', path: 'seo/basics/intro' },
  ])('answers 404 on demand for %o', async (params) => {
    expect(await status(OnDemandPart, params)).toBe(404);
  });

  it('refuses a series collection', async () => {
    await expect(partPaths('courses' as never)).rejects.toThrow('serves part collections');
  });
});

// Quote-aware: Pager classes keep their `>` unescaped.
const attrs = '(?:[^>"]|"[^"]*")*';
const pagerHref = (html: string, which: 'prev' | 'next') =>
  html
    .match(new RegExp(`<a${attrs}data-pager-link="${which}"${attrs}>`))?.[0]
    .match(/href="([^"]*)"/)?.[1];

describe('series index and neighbours', () => {
  it('indexes a series with positions, hrefs, durations and the current part', async () => {
    const index = await seriesIndex('lessons', 'seo', 'en', 'seo/basics/setup');
    expect(index.chapters.map((c) => [c.key, c.parts.length])).toEqual([
      ['basics', 2],
      ['advanced', 1],
    ]);
    expect(index.partCount).toBe(3);
    expect(index.duration).toBe(1020);
    expect(
      index.chapters.flatMap((c) => c.parts.filter((p) => p.current).map((p) => p.key))
    ).toEqual(['seo/basics/setup']);
    expect(index.chapters[0].parts[0].href).toBe('/courses/seo/basics/intro');
  });

  it("indexes only a language's own parts", async () => {
    const index = await seriesIndex('lessons', 'seo', 'es');
    expect(index.partCount).toBe(2);
    expect(index.chapters.map((c) => c.title)).toEqual(['Fundamentos']);
  });

  it('refuses seriesIndex without a series key on a part collection with a series', async () => {
    await expect(seriesIndex('lessons', undefined, 'en')).rejects.toThrow(
      'Collection "lessons" names series "courses"; seriesIndex needs a series key'
    );
  });

  it('renders Pager links to the neighbours, equal on demand', async () => {
    const fromProps = await render(StaticPart, {
      props: { langCode: 'en', collection: 'lessons', key: 'seo/basics/setup' },
      path: '/courses/seo/basics/setup',
    });
    const onDemand = await render(OnDemandPart, {
      params: { path: 'seo/basics/setup' },
      path: '/courses/seo/basics/setup',
    });
    expect(pagerHref(fromProps.html, 'prev')).toBe('/courses/seo/basics/intro');
    expect(pagerHref(fromProps.html, 'next')).toBe('/courses/seo/advanced/links');
    expect(onDemand.index).toEqual(fromProps.index);
    expect(onDemand.neighbours).toEqual(fromProps.neighbours);
  });

  it('indexes a series page from the part collection that names it', async () => {
    const page = await render(StaticSeries, {
      props: { langCode: 'en', collection: 'courses', key: 'quick' },
      path: '/courses/quick',
    });
    expect(page.index.chapters[0].title).toBeUndefined();
    expect(page.index.partCount).toBe(2);
    expect(page.index.duration).toBe(60);
  });
});

describe('part layout', () => {
  const setup = (langCode: 'en' | 'es') =>
    render(StaticPart, {
      props: { langCode, collection: 'lessons', key: 'seo/basics/setup' },
      path:
        langCode === 'en'
          ? '/courses/seo/basics/setup'
          : '/es/courses/posicionamiento/basics/configuracion',
    });
  const quickOne = () =>
    render(StaticPart, {
      props: { langCode: 'en', collection: 'lessons', key: 'quick/one' },
      path: '/courses/quick/one',
    });

  it('returns layout props for a part', async () => {
    const page = await setup('en');
    expect(page.layout.headline).toEqual({ title: 'Setup', subtitle: 'Setup lesson' });
    expect(page.layout.langCode).toBe('en');
    expect(page.layout.series).toEqual({ label: 'SEO', href: '/courses/seo' });
    expect(page.layout.index).toEqual(page.index);
    expect(
      page.layout.index.chapters.flatMap((c: { parts: { current: boolean; key: string }[] }) =>
        c.parts.filter((p) => p.current).map((p) => p.key)
      )
    ).toEqual(['seo/basics/setup']);
    expect(page.layout.headings.map((h: { text: string }) => h.text)).toEqual(['Tools']);
    expect(page.layout).not.toHaveProperty('video');
  });

  it("puts the part's video on its layout", async () => {
    expect((await quickOne()).layout.video).toEqual({
      source: {
        provider: 'html5',
        sources: [{ src: '/videos/one.mp4', type: 'video/mp4' }],
        tracks: [{ kind: 'captions', label: 'English', srcLang: 'en', src: '/videos/one.en.vtt' }],
      },
    });
  });

  it('renders the part page with the video, two pagers and the current part marked', async () => {
    const { html } = await quickOne();
    expect(html).toContain('data-video-provider="html5"');
    expect(html.match(/<track/g) ?? []).toHaveLength(1);
    const pagers = html.match(/<nav[^>]*data-pager[\s\S]*?<\/nav>/g) ?? [];
    expect(pagers).toHaveLength(2);
    for (const pager of pagers) {
      expect(pagerHref(pager, 'prev')).toBeUndefined();
      expect(pagerHref(pager, 'next')).toBe('/courses/quick/two');
    }
    expect(html).toMatch(/<a(?=[^>]*aria-current="page")(?=[^>]*href="\/courses\/quick\/one")/);
  });

  it('gives the same layout on demand', async () => {
    const onDemand = await render(OnDemandPart, {
      params: { lang: 'es', path: 'posicionamiento/basics/configuracion' },
      path: '/es/courses/posicionamiento/basics/configuracion',
    });
    const fromProps = await setup('es');
    expect(onDemand.layout).toEqual(fromProps.layout);
    expect(onDemand.layout.series.href).toBe('/es/courses/posicionamiento');
  });
});
