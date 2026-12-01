import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import NavigationTree from '~/components/blocks/composite/NavigationTree.astro';

const items = [
  { label: 'Docs', href: '/docs', children: [{ label: 'Intro', href: '/docs/intro' }] },
  { label: 'About', href: '/about' },
];

const render = async (path: string, props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(NavigationTree, {
    props: { items, ...props },
    request: new Request(`http://localhost${path}`),
  });
};

const current = (html: string) => html.match(/<[a-z]+\b[^>]*aria-current="page"[^>]*>/g) ?? [];

describe('NavigationTree current page', () => {
  it('marks only the matching link', async () => {
    const tags = current(await render('/docs/intro'));
    expect(tags).toHaveLength(1);
    expect(tags[0]).toMatch(/^<a\b[^>]*href="\/docs\/intro"/);
  });

  it('does not mark a disclosure parent rendered as summary', async () => {
    expect(current(await render('/docs'))).toHaveLength(0);
  });

  it('marks an icon-mode parent, which renders as a link', async () => {
    const tags = current(await render('/docs', { toggleMode: 'icon' }));
    expect(tags).toHaveLength(1);
    expect(tags[0]).toMatch(/href="\/docs"/);
  });
});

describe('NavigationTree childrenClass', () => {
  it('merges onto every children wrapper over the default indent', async () => {
    const nested = [
      { label: 'A', children: [{ label: 'B', children: [{ label: 'C', href: '/c' }] }] },
    ];
    const html = await render('/', {
      items: nested,
      childrenClass: 'pl-2 border-l',
      expansionStrategy: 'always',
    });
    const wrappers = html.match(/<div class="[^"]*"[^>]*data-nav-children/g) ?? [];
    expect(wrappers).toHaveLength(2);
    for (const w of wrappers) expect(w).toMatch(/class="pl-2 border-l"/);
  });
});

const tree = [
  { label: 'A', children: [{ label: 'A1', children: [{ label: 'A1a', href: '/a1a' }] }] },
  { label: 'B', children: [{ label: 'B1', href: '/b1' }] },
  { label: 'C', children: [{ label: 'C1', href: '/c1' }] },
];

const openDetails = (html: string) => (html.match(/<details\b[^>]*\sopen(?=[\s>=])/g) ?? []).length;

describe('NavigationTree expansionStrategy', () => {
  it.each([
    ['always', {}, 4],
    ['active-only', {}, 2],
    ['collapsed', {}, 0],
    [{ maxDepth: 1 }, {}, 3],
  ] as const)('%s opens its own set of parents', async (expansionStrategy, extra, expected) => {
    const html = await render('/a1a', { items: tree, expansionStrategy, ...extra });
    expect(openDetails(html)).toBe(expected);
  });
});

describe('NavigationTree hooks', () => {
  it('emits no data-expansion-strategy attribute', async () => {
    const html = await render('/a1a', { items: tree, expansionStrategy: 'always' });
    expect(html).not.toMatch(/data-expansion-strategy/);
  });
});

const toggleTag = (html: string) =>
  html.match(/<button\b[^>]*data-nav-tree-toggle[^>]*>/)?.[0] ?? '';
const linkTag = (html: string, href: string) =>
  html.match(new RegExp(`<a\\b[^>]*href="${href}"[^>]*>[\\s\\S]*?</a>`))?.[0] ?? '';
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

describe('NavigationTree icon toggle', () => {
  it('renders the toggle as a button named by its parent link', async () => {
    const html = await render('/about', { toggleMode: 'icon' });
    const tag = toggleTag(html);
    expect(attr(tag, 'type')).toBe('button');
    expect(attr(tag, 'aria-labelledby')).toBe(attr(linkTag(html, '/docs'), 'id'));
    expect(attr(tag, 'aria-labelledby')).toBeTruthy();
  });

  it('names the toggle of a parent that has only an aria-label', async () => {
    const html = await render('/about', {
      toggleMode: 'icon',
      items: [
        {
          'aria-label': 'Docs',
          href: '/docs',
          image: { src: '/x.svg', alt: '' },
          children: [{ label: 'Intro', href: '/docs/intro' }],
        },
      ],
    });
    const linkId = attr(linkTag(html, '/docs'), 'id');
    expect(linkId).toBeTruthy();
    expect(attr(toggleTag(html), 'aria-labelledby')).toBe(linkId);
  });

  it('keeps an id set on a parent item for its link and names the toggle by it', async () => {
    const html = await render('/about', {
      toggleMode: 'icon',
      items: [
        {
          id: 'docs-link',
          label: 'Docs',
          href: '/docs',
          children: [{ label: 'Intro', href: '/docs/intro' }],
        },
      ],
    });
    expect(attr(linkTag(html, '/docs'), 'id')).toBe('docs-link');
    expect(attr(toggleTag(html), 'aria-labelledby')).toBe('docs-link');
  });

  it('renders the toggle before the parent link', async () => {
    const html = await render('/about', { toggleMode: 'icon' });
    expect(html.indexOf('data-nav-tree-toggle')).toBeLessThan(html.indexOf('href="/docs"'));
  });

  it('keeps the chevron and the expanded state off the parent link', async () => {
    const link = linkTag(await render('/about', { toggleMode: 'icon' }), '/docs');
    expect(link).not.toMatch(/<svg|aria-expanded|aria-controls/);
  });

  it('drops a layer icon from the parent link', async () => {
    const html = await render('/about', {
      toggleMode: 'icon',
      defaultItemConfig: { icon: { name: 'mdi:circle-small' } },
    });
    expect(linkTag(html, '/docs')).not.toMatch(/<svg/);
    expect(linkTag(html, '/about')).toMatch(/<svg/);
  });

  it('merges toggleClass onto the toggle', async () => {
    const tag = toggleTag(await render('/about', { toggleMode: 'icon', toggleClass: 'left-0' }));
    expect(attr(tag, 'class')).toMatch(/\bleft-0\b/);
    expect(attr(tag, 'class')).not.toMatch(/\bleft-4\b/);
  });

  it('marks rotation on the toggle only while rotateIconOnExpand is on', async () => {
    expect(toggleTag(await render('/about', { toggleMode: 'icon' }))).toMatch(/data-rotate-icon/);
    expect(
      toggleTag(await render('/about', { toggleMode: 'icon', rotateIconOnExpand: false }))
    ).not.toMatch(/data-rotate-icon/);
  });
});

describe('NavigationTree icon toggle state', () => {
  it('renders aria-expanded true on a parent of the current page', async () => {
    const tag = toggleTag(await render('/docs/intro', { toggleMode: 'icon' }));
    expect(attr(tag, 'aria-expanded')).toBe('true');
  });

  it('renders aria-expanded false on a collapsed parent', async () => {
    const tag = toggleTag(await render('/about', { toggleMode: 'icon' }));
    expect(attr(tag, 'aria-expanded')).toBe('false');
  });

  it('points aria-controls at the children region', async () => {
    const html = await render('/about', { toggleMode: 'icon' });
    const id = attr(toggleTag(html), 'aria-controls');
    expect(id).toBeTruthy();
    expect(html).toMatch(new RegExp(`<div\\b[^>]*id="${id}"[^>]*data-nav-children`));
  });

  it('gives each rendered tree its own region ids', async () => {
    const first = toggleTag(await render('/about', { toggleMode: 'icon' }));
    const second = toggleTag(await render('/about', { toggleMode: 'icon' }));
    expect(attr(first, 'aria-controls')).not.toBe(attr(second, 'aria-controls'));
  });

  it('leaves button-mode parents to the native disclosure', async () => {
    expect(await render('/about')).not.toMatch(/aria-expanded|aria-controls/);
  });
});

describe('NavigationTree nested levels', () => {
  const toggles = (html: string) => html.match(/<button\b[^>]*data-nav-tree-toggle[^>]*>/g) ?? [];

  it('renders one navigation landmark per tree', async () => {
    const html = await render('/a1a', { items: tree, expansionStrategy: 'always' });
    expect(html.match(/<nav\b/g)).toHaveLength(1);
  });

  it('passes toggleClass to the toggles of nested parents', async () => {
    const html = await render('/a1a', { items: tree, toggleMode: 'icon', toggleClass: 'left-0' });
    const tags = toggles(html);
    expect(tags).toHaveLength(4);
    for (const tag of tags) expect(attr(tag, 'class')).toMatch(/\bleft-0\b/);
  });

  it('gives nested toggles unique regions they control', async () => {
    const html = await render('/a1a', { items: tree, toggleMode: 'icon' });
    const ids = toggles(html).map((tag) => attr(tag, 'aria-controls'));
    expect(new Set(ids).size).toBe(4);
    for (const id of ids)
      expect(html).toMatch(new RegExp(`<div\\b[^>]*id="${id}"[^>]*data-nav-children`));
  });

  it('opens nested parents by depth with a maxDepth strategy', async () => {
    const html = await render('/b1', {
      items: tree,
      toggleMode: 'icon',
      expansionStrategy: { maxDepth: 1 },
    });
    const expanded = toggles(html).map((tag) => attr(tag, 'aria-expanded'));
    expect(expanded).toEqual(['true', 'false', 'true', 'true']);
  });
});
