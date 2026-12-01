import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { SITE } from 'site-config';
import { describe, expect, it } from 'vitest';
import Metadata from '~/components/meta/Metadata.astro';
import SiteVerification from '~/components/meta/SiteVerification.astro';

type Component = Parameters<AstroContainer['renderToString']>[0];

const render = async (
  component: Component,
  path = '/',
  props: Record<string, unknown> = {},
  locals: Record<string, unknown> = {}
) => {
  const container = await AstroContainer.create({ astroConfig: { site: SITE.site } });
  return container.renderToString(component, {
    props,
    locals,
    request: new Request(`http://localhost${path}`),
  });
};

const hreflangs = (html: string) =>
  Object.fromEntries(
    [...html.matchAll(/<link[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map((m) => [m[1], m[2]])
  );

const canonicalOf = (html: string) =>
  html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1] ??
  html.match(/<link[^>]*href="([^"]+)"[^>]*rel="canonical"/)?.[1];
const ogUrlOf = (html: string) =>
  html.match(/<meta[^>]*property="og:url"[^>]*content="([^"]+)"/)?.[1] ??
  html.match(/<meta[^>]*content="([^"]+)"[^>]*property="og:url"/)?.[1];
const ogMeta = (html: string, property: string) =>
  html.match(new RegExp(`<meta[^>]*property="${property}"[^>]*content="([^"]*)"`))?.[1] ??
  html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*property="${property}"`))?.[1];
const keywordsOf = (html: string) =>
  html.match(/<meta[^>]*name="keywords"[^>]*content="([^"]*)"/)?.[1] ??
  html.match(/<meta[^>]*content="([^"]*)"[^>]*name="keywords"/)?.[1];

describe('SiteVerification', () => {
  it('renders nothing when no verification id is configured', async () => {
    expect((await render(SiteVerification)).trim()).toBe('');
  });
});

describe('Metadata', () => {
  it('contains no placeholder verification id or twitter handle', async () => {
    const html = await render(Metadata);
    expect(html).not.toContain('some-verification-id');
    expect(html).not.toContain('@yourhandle');
  });

  it('emits the configured author and no placeholder author', async () => {
    const html = await render(Metadata);
    expect(html).toMatch(
      /<meta[^>]*name="author"[^>]*content="Fixture Author"|<meta[^>]*content="Fixture Author"[^>]*name="author"/
    );
    expect(html).not.toContain('Your Name');
  });

  it.each(['/documentation/primitives/button', '/demos/jewellery/configurator'])(
    'derives the canonical from the request path %s',
    async (path) => {
      const canonical = canonicalOf(await render(Metadata, path));
      expect(canonical).toBeDefined();
      expect(new URL(canonical!).pathname).toBe(path);
    }
  );

  it('drops the trailing slash from a non-root canonical', async () => {
    const canonical = canonicalOf(await render(Metadata, '/documentation/'));
    expect(new URL(canonical!).pathname).toBe('/documentation');
  });

  it('sets og:url to the derived canonical', async () => {
    const html = await render(Metadata, '/documentation/primitives/button');
    expect(ogUrlOf(html)).toBe(canonicalOf(html));
  });

  it('prefers an explicit canonical prop over the derived one', async () => {
    const explicit = 'https://astroblocks.alfador.mx/es';
    const html = await render(Metadata, '/documentation', { canonical: explicit });
    expect(canonicalOf(html)).toBe(explicit);
    expect(ogUrlOf(html)).toBe(explicit);
  });

  it('lists every language at the same path on a static page, plus x-default', async () => {
    expect(hreflangs(await render(Metadata, '/es/pricing'))).toEqual({
      en: `${SITE.site}/pricing`,
      es: `${SITE.site}/es/pricing`,
      'x-default': `${SITE.site}/pricing`,
    });
  });

  it('lists only the languages the page helpers report', async () => {
    const html = await render(
      Metadata,
      '/blog/only-en',
      {},
      {
        blocksAlternates: { toggle: { es: '/es/blog' }, hreflang: { en: '/blog/only-en' } },
      }
    );
    expect(hreflangs(html)).toEqual({
      en: `${SITE.site}/blog/only-en`,
      'x-default': `${SITE.site}/blog/only-en`,
    });
  });

  it('omits x-default when the default language lacks the page', async () => {
    const html = await render(
      Metadata,
      '/es/blog/solo',
      {},
      {
        blocksAlternates: { toggle: {}, hreflang: { es: '/es/blog/solo' } },
      }
    );
    expect(Object.keys(hreflangs(html))).toEqual(['es']);
  });

  it('emits twitter:image as an absolute URL on the site', async () => {
    const html = await render(Metadata, '/documentation');
    const image =
      html.match(/<meta[^>]*name="twitter:image"[^>]*content="([^"]+)"/)?.[1] ??
      html.match(/<meta[^>]*content="([^"]+)"[^>]*name="twitter:image"/)?.[1];
    expect(image).toBe(`${SITE.site}/twitter-image.png`);
  });

  it('emits no hreflang links when alternates is false', async () => {
    expect(await render(Metadata, '/documentation', { alternates: false })).not.toContain(
      'hreflang'
    );
  });
});

const ldScripts = (html: string) =>
  [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1])
  );

describe('Metadata structuredData', () => {
  it('emits no JSON-LD script without structuredData', async () => {
    expect(await render(Metadata)).not.toContain('application/ld+json');
  });

  it('emits one JSON-LD script for a single object', async () => {
    const data = { '@context': 'https://schema.org', '@type': 'CafeOrCoffeeShop', name: 'Olmo' };
    expect(ldScripts(await render(Metadata, '/', { structuredData: data }))).toEqual([data]);
  });

  it('emits one JSON-LD script per object in an array', async () => {
    const a = { '@type': 'Organization', name: 'A' };
    const b = { '@type': 'WebSite', name: 'B' };
    expect(ldScripts(await render(Metadata, '/', { structuredData: [a, b] }))).toEqual([a, b]);
  });

  it('keeps a value containing </script> inside its own script element', async () => {
    const data = { name: '</script><script>alert(1)</script>' };
    const html = await render(Metadata, '/', { structuredData: data });
    expect(html).not.toContain('</script><script>alert(1)');
    expect(ldScripts(html)).toEqual([data]);
  });
});

describe('Metadata Open Graph image', () => {
  it.each(['/og-image.png', '~/assets/images/hero.jpg'])(
    'keeps alt and type for %s',
    async (url) => {
      const html = await render(Metadata, '/', {
        openGraph: { images: [{ url, alt: 'A view of Paris', type: 'image/jpeg' }] },
      });

      expect(ogMeta(html, 'og:image')).toMatch(/^https:\/\/fixture\.example\//);
      expect(ogMeta(html, 'og:image:alt')).toBe('A view of Paris');
      expect(ogMeta(html, 'og:image:type')).toBe('image/jpeg');
    }
  );
});

describe('Metadata site defaults', () => {
  it('renders the site keywords when the page sets none', async () => {
    expect(keywordsOf(await render(Metadata))).toBe('fixture, astro, blocks');
  });

  it('replaces the site keywords with shorter page keywords', async () => {
    expect(keywordsOf(await render(Metadata, '/', { keywords: ['page'] }))).toBe('page');
  });

  it('gives a page image none of the site image fields', async () => {
    const html = await render(Metadata, '/', {
      openGraph: { images: [{ url: '/page-image.png', alt: 'Page' }] },
    });

    expect(ogMeta(html, 'og:image:alt')).toBe('Page');
    expect(ogMeta(html, 'og:image:type')).toBeUndefined();
    expect(ogMeta(html, 'og:image:height')).toBe('626');
  });
});
