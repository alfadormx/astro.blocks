import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/SeriesNavigation';

async function openNav(page: Page, section = 'mobile'): Promise<Locator> {
  await page.goto(PAGE_URL);
  const root = page.locator(`[data-doc-section="${section}"] [data-series-navigation]`);
  await expect(root).toHaveAttribute('data-series-navigation-ready', '');
  return root;
}

const toggleOf = (root: Locator) => root.locator('[data-series-navigation-toggle]');
const panelOf = (root: Locator) => root.locator('[data-series-navigation-panel]');
const barOf = (root: Locator) => root.locator('[data-series-navigation-bar]');

async function headerBottom(page: Page): Promise<number> {
  return page
    .locator('[data-header]')
    .first()
    .evaluate((h) => h.getBoundingClientRect().bottom);
}

async function scrollIntoArticle(page: Page): Promise<void> {
  await page.evaluate(() => {
    const article = document.getElementById('series-sticky-article')!;
    const box = article.getBoundingClientRect();
    window.scrollTo({ top: box.top + window.scrollY + box.height * 0.6, behavior: 'instant' });
  });
}

test.describe('SeriesNavigation at 390px', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('starts collapsed', async ({ page }) => {
    const root = await openNav(page);
    await expect(panelOf(root)).toBeHidden();
    await expect(panelOf(root)).toHaveAttribute('hidden', '');
    await expect(toggleOf(root)).toHaveAttribute('aria-expanded', 'false');
  });

  test('opens and closes with the toggle', async ({ page }) => {
    const root = await openNav(page);
    await toggleOf(root).click();
    await expect(toggleOf(root)).toHaveAttribute('aria-expanded', 'true');
    await expect(panelOf(root)).toBeVisible();
    await toggleOf(root).click();
    await expect(toggleOf(root)).toHaveAttribute('aria-expanded', 'false');
    await expect(panelOf(root)).toBeHidden();
  });

  test('shows the series and current part in the breadcrumb', async ({ page }) => {
    const root = await openNav(page);
    const breadcrumb = root.locator('[data-series-navigation-breadcrumb]');
    await expect(breadcrumb).toBeVisible();
    await expect(breadcrumb).toHaveText(/SEO course\s*›\s*Setup/);
    await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Setup');
  });

  test('drops hidden when resized to desktop', async ({ page }) => {
    const root = await openNav(page);
    await expect(panelOf(root)).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(() => panelOf(root).getAttribute('hidden')).toBeNull();
    await expect(panelOf(root)).toBeVisible();
    await expect(barOf(root)).toBeHidden();
  });
});

test.describe('SeriesNavigation between lg and xl', () => {
  test.use({ viewport: { width: 1200, height: 900 } });

  test('shows the tree and hides the bar from the lg breakpoint', async ({ page }) => {
    const root = await openNav(page, 'basic');
    await expect(barOf(root)).toBeHidden();
    await expect(panelOf(root)).toBeVisible();
    await expect(panelOf(root).locator('a[aria-current="page"]')).toHaveText(/Setup/);
  });

  test('keeps the bar below its own breakpoint', async ({ page }) => {
    const root = await openNav(page, 'mobile');
    await expect(barOf(root)).toBeVisible();
    await expect(panelOf(root)).toBeHidden();
  });
});

test.describe('SeriesNavigation sticky', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('stays directly below the sticky Header', async ({ page }) => {
    const root = await openNav(page, 'sticky-sidebar');
    await scrollIntoArticle(page);
    await expect
      .poll(async () => {
        const top = await root.evaluate((el) => el.getBoundingClientRect().top);
        return Math.abs(top - (await headerBottom(page)));
      })
      .toBeLessThanOrEqual(1);
  });

  test('sticks at the top without a sticky Header offset', async ({ page }) => {
    const root = await openNav(page, 'sticky-sidebar');
    await page.evaluate(() =>
      document.documentElement.style.setProperty('--scroll-padding-top', '0px')
    );
    await scrollIntoArticle(page);
    await expect
      .poll(() => root.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThanOrEqual(1);
  });
});
