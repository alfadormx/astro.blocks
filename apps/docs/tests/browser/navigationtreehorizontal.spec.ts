import { expect, test, type Locator, type Page } from '@playwright/test';
import { contrastRatio } from './contrast';

const PAGE_URL = '/documentation/composite/NavigationTreeHorizontal';

async function section(page: Page, name: string): Promise<Locator> {
  await page.goto(PAGE_URL);
  return page.locator(`[data-doc-section="${name}"]`);
}

async function tabToProducts(page: Page, root: Locator): Promise<Locator> {
  await page.getByText('Parent chevrons sit after the label by default').click();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const parent = root.getByRole('button', { name: 'Products' });
  await expect(parent).toBeFocused();
  return parent;
}

test('defaultItemConfig iconPosition left renders the chevron before the label', async ({
  page,
}) => {
  const parent = (await section(page, 'icon-left')).locator('[data-nav-parent]').first();

  expect(await parent.evaluate((el) => el.firstElementChild?.tagName.toLowerCase())).toBe('svg');
});

test('default parents render the chevron after the label', async ({ page }) => {
  const parent = (await section(page, 'click')).locator('[data-nav-parent]').first();

  expect(await parent.evaluate((el) => el.lastElementChild?.tagName.toLowerCase())).toBe('svg');
});

test('click trigger opens and closes the dropdown', async ({ page }) => {
  const root = await section(page, 'click');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await expect(dropdown).toBeHidden();
  await root.locator('[data-nav-parent]').first().click();
  // Move away so the hover rule can't be what keeps the dropdown open.
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdown).toBeHidden();
});

test('hover trigger ignores clicks so the dropdown closes when the pointer leaves', async ({
  page,
}) => {
  const root = await section(page, 'icon-left');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await root.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeHidden();
});

test('a display utility in dropdownClass does not open the dropdown', async ({ page }) => {
  const root = await section(page, 'dropdown-class');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await expect(dropdown).toBeHidden();
  await root.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdown).toBeHidden();
});

test('parents keep the chevron over defaultItemConfig.icon', async ({ page }) => {
  const root = await section(page, 'default-icon');
  const parents = root.locator('[data-nav-parent]');

  await expect(parents).toHaveCount(2);
  for (const parent of await parents.all()) {
    await expect(parent.locator('svg[data-icon="heroicons:chevron-down"]')).toHaveCount(1);
  }
  const leaf = root.locator('[data-nav-item]').first().locator('a, button').first();
  await expect(leaf.locator('svg[data-icon="mdi:circle-small"]')).toHaveCount(1);
});

test('iconName swaps the parent chevron', async ({ page }) => {
  const parent = (await section(page, 'icon-name')).locator('[data-nav-parent]').first();

  await expect(parent.locator('svg[data-icon="heroicons:chevron-double-down"]')).toHaveCount(1);
});

test('hover trigger opens the dropdown on keyboard focus and Tab reaches its children', async ({
  page,
}) => {
  const root = await section(page, 'icon-left');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await tabToProducts(page, root);
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(root.getByRole('link', { name: 'Product 1' })).toBeFocused();
});

test('Escape closes a focus-opened hover dropdown until focus re-enters', async ({ page }) => {
  const root = await section(page, 'icon-left');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  const parent = await tabToProducts(page, root);
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdown).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(dropdown).toBeHidden();
  await page.keyboard.press('Shift+Tab');
  await expect(parent).toBeFocused();
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(root.getByRole('link', { name: 'Product 1' })).toBeFocused();
});

test('Escape closes a hovered dropdown until the pointer re-enters', async ({ page }) => {
  const root = await section(page, 'icon-left');
  const parent = root.getByRole('button', { name: 'Products' });
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await parent.hover();
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdown).toBeHidden();
  await page.mouse.move(0, 0);
  await parent.hover();
  await expect(dropdown).toBeVisible();
});

test('focus leaving a hover item closes its dropdown', async ({ page }) => {
  const root = await section(page, 'icon-left');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await tabToProducts(page, root);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await expect(root.getByRole('button', { name: 'Services' })).toBeFocused();
  await expect(dropdown).toBeHidden();
});

test('click trigger keeps a closed dropdown closed under hover', async ({ page }) => {
  const root = await section(page, 'click');
  const parentItem = root.locator('[data-nav-item]:has([data-nav-parent])').first();
  const dropdown = parentItem.locator('[data-nav-dropdown]');

  await parentItem.locator('[data-nav-parent]').click();
  await expect(dropdown).toBeVisible();
  await parentItem.locator('[data-nav-parent]').click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeHidden();
  await parentItem.hover();
  await expect(dropdown).toBeHidden();
});

test('click trigger closes the dropdown on an outside click', async ({ page }) => {
  const root = await section(page, 'click');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  await root.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await expect(dropdown).toBeHidden();
});

test('a hover-mode parent click closes an open click-mode dropdown', async ({ page }) => {
  const click = await section(page, 'click');
  const dropdown = click.locator('[data-nav-dropdown]').first();

  await click.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page.locator('[data-doc-section="icon-left"] [data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeHidden();
});

test('a leaf click in another nav closes an open click-mode dropdown', async ({ page }) => {
  const click = await section(page, 'click');
  const dropdown = click.locator('[data-nav-dropdown]').first();

  await click.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  const leaf = page
    .locator('[data-doc-section="icon-left"] [data-nav-item]')
    .first()
    .locator('a, button')
    .first();
  // Stay on the page, so a hidden dropdown can't just mean it navigated away.
  await leaf.evaluate((el) => el.addEventListener('click', (e) => e.preventDefault()));
  await leaf.click();
  await page.mouse.move(0, 0);
  await expect(page).toHaveURL(PAGE_URL);
  await expect(dropdown).toBeHidden();
});

test('a vertical-tree toggle closes an open click-mode dropdown', async ({ page }) => {
  const click = await section(page, 'click');
  const dropdown = click.locator('[data-nav-dropdown]').first();

  await click.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page
    .locator('[data-docs-sidebar] [data-navigation-tree] [data-nav-toggle]')
    .first()
    .click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeHidden();
});

for (const mode of ['light', 'dark'] as const) {
  test(`current item text reaches 4.5:1 contrast in the ${mode} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode });
    const root = await section(page, 'current-path');
    await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
    const current = root.locator('[aria-current="page"]').first();

    await expect(current).toHaveText('About');
    expect(await contrastRatio(current)).toBeGreaterThanOrEqual(4.5);
  });
}

test('click trigger still toggles after a view-transition swap', async ({ page }) => {
  const root = await section(page, 'click');
  const dropdown = root.locator('[data-nav-dropdown]').first();

  // The document and its listeners survive a ClientRouter swap; only the event fires again.
  await page.evaluate(() => document.dispatchEvent(new Event('astro:after-swap')));
  await root.locator('[data-nav-parent]').first().click();
  await page.mouse.move(0, 0);
  await expect(dropdown).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdown).toBeHidden();
});

async function productsToggle(page: Page): Promise<{ parent: Locator; dropdown: Locator }> {
  const root = await section(page, 'click');
  const parent = root.getByRole('button', { name: 'Products' });
  const controlsId = await parent.getAttribute('aria-controls');
  expect(controlsId).toBeTruthy();
  const dropdown = page.locator(`[id="${controlsId}"]`);
  await expect(dropdown).toHaveCount(1);
  await expect(dropdown).toHaveAttribute('data-nav-dropdown', '');
  return { parent, dropdown };
}

test('click trigger parents start collapsed and control their own dropdown', async ({ page }) => {
  const root = await section(page, 'click');
  const parents = root.locator('[data-nav-parent]');

  await expect(parents).toHaveCount(2);
  for (const parent of await parents.all()) {
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
    const controlsId = await parent.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    await expect(
      root.locator(`[data-nav-item]:has(> [id="${controlsId}"]) [data-nav-parent]`)
    ).toHaveCount(1);
  }
});

test('click trigger parent aria-expanded follows a click open and close', async ({ page }) => {
  const { parent, dropdown } = await productsToggle(page);

  await parent.click();
  await page.mouse.move(0, 0);
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await expect(dropdown).toBeVisible();
  await parent.click();
  await page.mouse.move(0, 0);
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  await expect(dropdown).toBeHidden();
});

test('click trigger parent aria-expanded resets on Escape', async ({ page }) => {
  const { parent, dropdown } = await productsToggle(page);

  await parent.click();
  await page.mouse.move(0, 0);
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  await expect(dropdown).toBeHidden();
});

test('click trigger parent aria-expanded resets on an outside click', async ({ page }) => {
  const { parent, dropdown } = await productsToggle(page);

  await parent.click();
  await page.mouse.move(0, 0);
  await expect(parent).toHaveAttribute('aria-expanded', 'true');
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await expect(parent).toHaveAttribute('aria-expanded', 'false');
  await expect(dropdown).toBeHidden();
});

test('opening a click trigger parent collapses its open sibling', async ({ page }) => {
  const root = await section(page, 'click');
  const products = root.getByRole('button', { name: 'Products' });
  const services = root.getByRole('button', { name: 'Services' });

  await products.click();
  await expect(products).toHaveAttribute('aria-expanded', 'true');
  await services.click();
  await page.mouse.move(0, 0);
  await expect(services).toHaveAttribute('aria-expanded', 'true');
  await expect(products).toHaveAttribute('aria-expanded', 'false');
});

test('hover trigger parents carry no aria-expanded', async ({ page }) => {
  const root = await section(page, 'icon-left');
  const parents = root.locator('[data-nav-parent]');

  await expect(parents.first()).toBeAttached();
  for (const parent of await parents.all()) {
    await expect(parent).not.toHaveAttribute('aria-expanded');
    await expect(parent).not.toHaveAttribute('aria-controls');
  }
});
