import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Header from '~/components/blocks/composite/Header.astro';

const render = async (props: Record<string, unknown>, slots?: Record<string, string>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Header, { props, slots });
};

const zone = (html: string, side: 'left' | 'right') => {
  const start = html.indexOf(`data-header-zone="${side}"`);
  const end = side === 'left' ? html.indexOf('data-header-zone="right"') : html.length;
  return html.slice(start, end);
};

describe('Header languageToggle', () => {
  it('renders a LanguageToggle in the right zone, before the theme toggle', async () => {
    const right = zone(await render({ languageToggle: {}, themeToggle: {} }), 'right');

    expect(right).toContain('data-language-toggle');
    expect(right.indexOf('data-language-toggle')).toBeLessThan(right.indexOf('data-theme-toggle'));
  });

  it('renders no LanguageToggle when languageToggle is unset', async () => {
    expect(await render({ themeToggle: {} })).not.toContain('data-language-toggle');
  });
});

describe('Header site slots', () => {
  const nav = { items: [{ label: 'Nav', href: '/n' }] };

  it('renders both zones with data-header-zone when Header has no children', async () => {
    const html = await render({ logo: false });

    expect(html).toContain('data-header-zone="left"');
    expect(html).toContain('data-header-zone="right"');
  });

  it('renders right slot content last in the right zone', async () => {
    const html = await render(
      {
        rightNavigationTreeHorizontal: nav,
        languageToggle: {},
        themeToggle: {},
        rightButtons: [{ label: 'Btn', href: '/b' }],
      },
      { right: '<span data-probe="right"></span>' }
    );
    const right = zone(html, 'right');
    const probe = right.indexOf('data-probe="right"');

    expect(probe).toBeGreaterThan(-1);
    for (const marker of [
      'data-nav-trigger',
      'data-language-toggle',
      'data-theme-toggle',
      'href="/b"',
    ]) {
      expect(right.indexOf(marker)).toBeGreaterThan(-1);
      expect(right.indexOf(marker)).toBeLessThan(probe);
    }
  });

  it('renders left slot content first in the left zone', async () => {
    const html = await render(
      { leftButtons: [{ label: 'Btn', href: '/b' }], leftNavigationTreeHorizontal: nav },
      { left: '<span data-probe="left"></span>' }
    );
    const left = zone(html, 'left');
    const probe = left.indexOf('data-probe="left"');

    expect(probe).toBeGreaterThan(-1);
    expect(probe).toBeLessThan(left.indexOf('href="/b"'));
    expect(probe).toBeLessThan(left.indexOf('data-nav-trigger'));
    expect(zone(html, 'right')).not.toContain('data-probe');
  });

  it('adds no markup to a zone when its slot is empty', async () => {
    const props = { rightButtons: [{ label: 'Btn', href: '/b' }] };
    const withoutSlots = await render(props);
    const withLeftOnly = await render(props, { left: '<span></span>' });

    expect(zone(withLeftOnly, 'right')).toBe(zone(withoutSlots, 'right'));
    expect(withoutSlots).not.toContain('<slot');
  });
});
