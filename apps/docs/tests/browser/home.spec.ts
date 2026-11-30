import { expect, test } from '@playwright/test';

test.describe('home page reveal', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-reveal-observing', '');
  });

  test('marks the hero, every section headline and grid, and the closing call to action', async ({
    page,
  }) => {
    await expect(page.locator('[data-headline]').first()).toHaveAttribute('data-reveal', 'items');
    for (const id of ['demos', 'layers', 'guides']) {
      await expect(page.locator(`#${id}`)).toHaveAttribute('data-reveal', 'items');
    }
    await expect(page.locator('[data-reveal="items"]')).toHaveCount(9);
    await expect(page.locator('[data-reveal=""]')).toHaveCount(2);
  });

  test('reveals a section once it is scrolled into view', async ({ page }) => {
    const guides = page.locator('#guides');
    await guides.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(guides.locator('> *').first()).toHaveAttribute('data-revealed', '');
  });
});
