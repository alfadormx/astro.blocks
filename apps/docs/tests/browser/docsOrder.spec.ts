import { expect, test } from '@playwright/test';
import { docsPages } from './docsPages';

const GROUPS = {
  guides: 'Guides',
  demos: 'Demo sites',
  base: 'Base',
  primitives: 'Primitives',
  layout: 'Layout',
  composite: 'Composite',
  utilities: 'Utilities',
} as const;

const DOCS_ORDER: [href: string, group: keyof typeof GROUPS][] = [
  ['/documentation/guides/Installing', 'guides'],
  ['/documentation/guides/Starting', 'guides'],
  ['/documentation/guides/Composing', 'guides'],
  ['/documentation/guides/Collections', 'guides'],
  ['/documentation/demos/Saas', 'demos'],
  ['/documentation/demos/Portfolio', 'demos'],
  ['/documentation/demos/Local', 'demos'],
  ['/documentation/demos/Jewellery', 'demos'],
  ['/documentation/demos/Academy', 'demos'],
  ['/documentation/base/Colors', 'base'],
  ['/documentation/base/Typography', 'base'],
  ['/documentation/primitives/Accordion', 'primitives'],
  ['/documentation/primitives/Background', 'primitives'],
  ['/documentation/primitives/Badge', 'primitives'],
  ['/documentation/primitives/Button', 'primitives'],
  ['/documentation/primitives/Callout', 'primitives'],
  ['/documentation/primitives/Checkbox', 'primitives'],
  ['/documentation/primitives/CheckboxGroup', 'primitives'],
  ['/documentation/primitives/CodeBlock', 'primitives'],
  ['/documentation/primitives/ContentCarouselItem', 'primitives'],
  ['/documentation/primitives/Headline', 'primitives'],
  ['/documentation/primitives/Image', 'primitives'],
  ['/documentation/primitives/Input', 'primitives'],
  ['/documentation/primitives/LanguageToggle', 'primitives'],
  ['/documentation/primitives/Logo', 'primitives'],
  ['/documentation/primitives/Map', 'primitives'],
  ['/documentation/primitives/ModelViewer', 'primitives'],
  ['/documentation/primitives/Select', 'primitives'],
  ['/documentation/primitives/TextArea', 'primitives'],
  ['/documentation/primitives/ThemeToggle', 'primitives'],
  ['/documentation/primitives/ToggleGroup', 'primitives'],
  ['/documentation/primitives/Vector', 'primitives'],
  ['/documentation/primitives/Video', 'primitives'],
  ['/documentation/layout/Container', 'layout'],
  ['/documentation/layout/FourColumnContainer', 'layout'],
  ['/documentation/layout/Modal', 'layout'],
  ['/documentation/layout/SidebarLeftContainer', 'layout'],
  ['/documentation/layout/SidebarRightContainer', 'layout'],
  ['/documentation/layout/ThreeColumnContainer', 'layout'],
  ['/documentation/layout/TwoColumnContainer', 'layout'],
  ['/documentation/composite/CallToAction', 'composite'],
  ['/documentation/composite/CaseStudyCard', 'composite'],
  ['/documentation/composite/CaseStudyLayout', 'composite'],
  ['/documentation/composite/CollectionList', 'composite'],
  ['/documentation/composite/Configurator', 'composite'],
  ['/documentation/composite/ContactForm', 'composite'],
  ['/documentation/composite/Content', 'composite'],
  ['/documentation/composite/ContentCarousel', 'composite'],
  ['/documentation/composite/EventCard', 'composite'],
  ['/documentation/composite/EventLayout', 'composite'],
  ['/documentation/composite/Example', 'composite'],
  ['/documentation/composite/FactList', 'composite'],
  ['/documentation/composite/Footer', 'composite'],
  ['/documentation/composite/Header', 'composite'],
  ['/documentation/composite/Hero', 'composite'],
  ['/documentation/composite/Item', 'composite'],
  ['/documentation/composite/ItemsContent', 'composite'],
  ['/documentation/composite/ItemsGrid', 'composite'],
  ['/documentation/composite/ItemsTimeline', 'composite'],
  ['/documentation/composite/ItemsTimelineHorizontal', 'composite'],
  ['/documentation/composite/LanguageBanner', 'composite'],
  ['/documentation/composite/LogoCloud', 'composite'],
  ['/documentation/composite/NavigationTree', 'composite'],
  ['/documentation/composite/NavigationTreeHorizontal', 'composite'],
  ['/documentation/composite/Pager', 'composite'],
  ['/documentation/composite/PostCard', 'composite'],
  ['/documentation/composite/PostLayout', 'composite'],
  ['/documentation/composite/Pricing', 'composite'],
  ['/documentation/composite/PartLayout', 'composite'],
  ['/documentation/composite/SeriesCard', 'composite'],
  ['/documentation/composite/SeriesLayout', 'composite'],
  ['/documentation/composite/SeriesNavigation', 'composite'],
  ['/documentation/composite/Tabs', 'composite'],
  ['/documentation/composite/Team', 'composite'],
  ['/documentation/composite/Testimonials', 'composite'],
  ['/documentation/composite/Toc', 'composite'],
  ['/documentation/utilities/CombinationCode', 'utilities'],
];

const hrefs = DOCS_ORDER.map(([href]) => href);

test('the pin lists every docs page once', () => {
  expect(DOCS_ORDER).toHaveLength(77);
  expect(['/documentation', ...hrefs].sort()).toEqual(docsPages);
});

test('the sidebar lists every page in order, each under its group', async ({ page }) => {
  await page.goto('/documentation');
  const sidebar = page.locator('[data-docs-sidebar]');
  const links = await sidebar
    .locator('a[href]')
    .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(links).toEqual(['/documentation', ...hrefs]);

  for (const [key, label] of Object.entries(GROUPS)) {
    const group = sidebar.locator('[data-nav-details]', {
      has: page.locator('summary', { hasText: new RegExp(`^${label}$`) }),
    });
    const inGroup = await group
      .locator('[data-nav-children] a[href]')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(inGroup).toEqual(DOCS_ORDER.filter(([, g]) => g === key).map(([href]) => href));
  }
});

for (const [i, href] of hrefs.entries()) {
  test(`the pager on ${href} links its neighbours`, async ({ page }) => {
    await page.goto(href);
    for (const [which, expected] of [
      ['prev', hrefs[i - 1]],
      ['next', hrefs[i + 1]],
    ] as const) {
      const link = page.locator(`#docs-pager [data-pager-link="${which}"]`);
      if (expected) await expect(link).toHaveAttribute('href', expected);
      else await expect(link).toHaveCount(0);
    }
  });
}
