import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/SeriesLayout';

async function openSection(page: Page, name: string): Promise<Locator> {
  await page.goto(PAGE_URL);
  const section = page.locator(`[data-doc-section="${name}"]`);
  await expect(section.locator('[data-series-navigation]')).toHaveAttribute(
    'data-series-navigation-ready',
    ''
  );
  return section;
}

test.describe('SeriesLayout at 1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('links Start to the first part', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-series-start] a')).toHaveAttribute('href', '#intro');
  });

  test('lists computed facts, then site facts', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-series-facts] dt')).toHaveText([
      'Parts',
      'Duration',
      'Level',
    ]);
  });

  test('shows the navigation and the Toc beside the body', async ({ page }) => {
    const section = await openSection(page, 'basic');
    await expect(section.locator('[data-entry-layout-nav] [data-series-navigation]')).toBeVisible();
    await expect(section.locator('[data-entry-layout-toc] nav[data-toc]')).toBeVisible();
  });

  test('renders one column with no sidebars when both are off', async ({ page }) => {
    await page.goto(PAGE_URL);
    const section = page.locator('[data-doc-section="no-sidebars"]');
    await expect(section.locator('[data-entry-body]')).toBeVisible();
    await expect(section.locator('[data-entry-layout-grid]')).toHaveCount(0);
  });

  test('shows the overridden Start label', async ({ page }) => {
    const section = await openSection(page, 'start-button');
    await expect(section.locator('[data-series-start] a')).toHaveText('Begin the course');
  });
});

test.describe('SeriesLayout at 390px', () => {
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
