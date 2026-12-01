import { expect, test } from '@playwright/test';

const BUTTON = '/documentation/primitives/Button';

test('the sidebar holds every section and marks only the current page', async ({ page }) => {
  await page.goto(BUTTON);
  await expect(page.locator('[data-header] nav')).toHaveCount(0);

  const sidebar = page.locator('[data-docs-sidebar]');
  await expect(sidebar.locator('summary')).toHaveText([
    'Guides',
    'Demo sites',
    'Base',
    'Primitives',
    'Layout',
    'Composite',
    'Utilities',
  ]);
  await expect(sidebar.getByRole('link', { name: 'Button', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(sidebar.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(sidebar.getByRole('link', { name: 'Container', exact: true })).toBeVisible();
});

test('the header and footer link back to the home page', async ({ page }) => {
  await page.goto(BUTTON);
  await expect(
    page.locator('[data-header]').getByRole('link', { name: 'Home', exact: true })
  ).toHaveAttribute('href', '/');
  await expect(
    page.locator('footer').getByRole('link', { name: 'Home', exact: true })
  ).toHaveAttribute('href', '/');
});

test('Overview is current in the sidebar and has no pager', async ({ page }) => {
  await page.goto('/documentation');
  const sidebar = page.locator('[data-docs-sidebar]');
  await expect(sidebar.getByRole('link', { name: 'Overview', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.locator('#docs-pager')).toHaveCount(0);
});

test('the docs layout keywords replace the site keywords', async ({ page }) => {
  await page.goto('/documentation');
  await expect(page.locator('meta[name="keywords"]')).toHaveAttribute(
    'content',
    'astro, astroblocks, components, layouts, ui, design system, accessible, modern'
  );
});

test('the pager crosses a section boundary', async ({ page }) => {
  await page.goto('/documentation/layout/Container');
  const previous = page.locator('#docs-pager a[rel="prev"]');
  await expect(previous).toHaveAttribute('href', '/documentation/primitives/Video');
  await previous.click();
  await expect(page).toHaveURL(/\/documentation\/primitives\/Video$/);
});

test.describe('below md', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the menu opens and navigates', async ({ page }) => {
    await page.goto(BUTTON);
    // The Modal script sets this flag once its handlers are attached: the post-init signal.
    await page.waitForFunction(
      () => (window as { __modalInitialized?: boolean }).__modalInitialized === true
    );
    await page.locator('[data-modal-trigger="docs-menu"]').click();
    const menu = page.getByRole('dialog', { name: 'Documentation menu' });
    await expect(menu).toBeVisible();
    await menu.getByRole('link', { name: 'Container', exact: true }).click();
    await expect(page).toHaveURL(/\/documentation\/layout\/Container$/);
  });
});

test.describe('article Toc', () => {
  const INSTALLING = '/documentation/guides/Installing';
  const toc = '[data-docs-toc] [data-toc]';

  test('lists the page sections beside the article on a wide window', async ({ page }) => {
    await page.setViewportSize({ width: 1680, height: 900 });
    await page.goto(INSTALLING);
    const nav = page.locator(toc);
    await expect(nav).toBeVisible();
    await expect(nav).toHaveAttribute('data-toc-ready', '');
    await expect(nav.locator('a').first()).toHaveAttribute('href', '#install');
    const main = (await page.locator('main').boundingBox())!;
    const box = (await nav.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(main.x + main.width - 1);
  });

  test('is hidden when a third column would narrow the article', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto(INSTALLING);
    await expect(page.locator(toc)).toBeHidden();
  });

  test('marks the section scrolled under the Header', async ({ page }) => {
    await page.setViewportSize({ width: 1680, height: 900 });
    await page.goto(INSTALLING);
    const nav = page.locator(toc);
    await expect(nav).toHaveAttribute('data-toc-ready', '');
    const href = await nav.locator('a').nth(1).getAttribute('href');
    await nav.locator(`a[href="${href}"]`).click();
    await expect(nav.locator('[data-active]')).toHaveAttribute('href', href!);
  });

  test('is absent on the Overview', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/documentation');
    await expect(page.locator('[data-docs-toc]')).toHaveCount(0);
  });
});
