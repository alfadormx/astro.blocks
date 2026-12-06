import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/PartLayout';

async function openSection(page: Page, name: string, withNav = true): Promise<Locator> {
  await page.goto(PAGE_URL);
  const section = page.locator(`[data-doc-section="${name}"]`);
  if (withNav) {
    await expect(section.locator('[data-series-navigation]')).toHaveAttribute(
      'data-series-navigation-ready',
      ''
    );
  }
  return section;
}

test.describe('PartLayout at 1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('links both pagers to the neighbours of the current part', async ({ page }) => {
    const section = await openSection(page, 'basic');
    const pagers = section.locator('[data-pager]');
    await expect(pagers).toHaveCount(2);
    await expect(pagers.first().locator('[data-pager-link="next"]')).toHaveAttribute(
      'href',
      '#links'
    );
    await expect(pagers.first().locator('[data-pager-link="prev"]')).toHaveAttribute(
      'href',
      '#intro'
    );
  });

  test('marks the current part in the navigation', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-entry-layout-nav] a[aria-current="page"]')).toHaveAttribute(
      'href',
      new RegExp(`${PAGE_URL}/?$`, 'i')
    );
  });

  test('shows the Toc beside the body', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-entry-layout-toc] nav[data-toc]')).toBeVisible();
  });

  test('links the series in the meta row', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-part-series]')).toHaveAttribute('href', '#series');
  });

  test('shows the paywall between the pagers with no body, video or Toc when gated', async ({
    page,
  }) => {
    const section = await openSection(page, 'gated');
    await expect(section.locator('[data-paywall]')).toBeVisible();
    await expect(section.locator('[data-entry-body]')).toHaveCount(0);
    await expect(section.locator('[data-video-provider]')).toHaveCount(0);
    await expect(section.locator('[data-entry-layout-toc]')).toHaveCount(0);
    await expect(section.locator('[data-pager]')).toHaveCount(2);
  });

  test('names each pager landmark apart', async ({ page }) => {
    const section = await openSection(page, 'pager-labels', false);
    const pagers = section.locator('[data-pager]');
    await expect(pagers.first()).toHaveAttribute('aria-label', 'Lesson pages, top');
    await expect(pagers.last()).toHaveAttribute('aria-label', 'Lesson pages, bottom');
  });

  test('keeps only the bottom pager when topPager is false', async ({ page }) => {
    const section = await openSection(page, 'no-top-pager', false);
    const pager = section.locator('[data-pager]');
    await expect(pager).toHaveCount(1);
    const pagerBox = await pager.boundingBox();
    const bodyBox = await section.locator('[data-entry-body]').boundingBox();
    expect(pagerBox!.y).toBeGreaterThanOrEqual(bodyBox!.y + bodyBox!.height);
  });
});

test.describe('PartLayout at 390px', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('hides the Toc and stacks the navigation bar above the body', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-entry-layout-toc]')).toBeHidden();
    const toggle = section.locator('[data-series-navigation-toggle]');
    await expect(toggle).toBeVisible();
    const toggleBox = await toggle.boundingBox();
    const bodyBox = await section.locator('[data-entry-body]').boundingBox();
    expect(toggleBox!.y + toggleBox!.height).toBeLessThanOrEqual(bodyBox!.y);
  });
});
