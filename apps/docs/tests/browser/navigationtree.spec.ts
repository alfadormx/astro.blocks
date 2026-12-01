import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/NavigationTree';

async function section(page: Page, name = 'default-config'): Promise<Locator> {
  await page.goto(PAGE_URL);
  return page.locator(`[data-doc-section="${name}"]`);
}

const itemControls = (root: Locator): Locator =>
  root.locator('[data-navigation-tree] :is(a, button, summary)');

const NOT_ROTATED = 'none';

test('defaultItemConfig class reaches every item', async ({ page }) => {
  const root = await section(page);
  const controls = itemControls(root);

  await expect(root.locator(`a[href="${PAGE_URL}"]`)).toHaveClass(/\btracking-wide\b/);
  for (const control of await controls.all()) {
    await expect(control).toHaveClass(/\btracking-wide\b/);
  }
});

test('activeItemConfig class reaches the active item', async ({ page }) => {
  const root = await section(page);

  await expect(root.locator(`a[href="${PAGE_URL}"]`)).toHaveClass(/\bunderline\b/);
});

test('defaultItemConfig icon renders on leaf items while parents keep the chevron', async ({
  page,
}) => {
  const root = await section(page);
  const parents = root.locator('[data-nav-toggle]');

  await expect(
    root.locator('a[href="/documentation/installation"] svg[data-icon="mdi:circle-small"]')
  ).toHaveCount(1);
  await expect(parents.first()).toBeAttached();
  for (const parent of await parents.all()) {
    await expect(parent.locator('svg[data-icon="mdi:chevron-right"]')).toHaveCount(1);
  }
});

test('activeItemConfig class overrides the active weight', async ({ page }) => {
  const overridden = (await section(page, 'active-weight')).locator(`a[href="${PAGE_URL}"]`);
  const fallback = page.locator(`[data-doc-section="default-config"] a[href="${PAGE_URL}"]`);

  await expect(overridden).toHaveCSS('font-weight', '400');
  await expect(fallback).toHaveCSS('font-weight', '600');
});

test('clicking a parent collapses and expands its children and rotates its icon', async ({
  page,
}) => {
  const root = await section(page);
  const details = root.locator('[data-nav-details]').first();
  const parent = details.locator('> [data-nav-toggle]');
  const children = details.locator('> [data-nav-children]');
  const icon = parent.locator('svg');

  await expect(details).toHaveAttribute('open', '');
  await expect(children).toBeVisible();
  await expect(icon).not.toHaveCSS('transform', NOT_ROTATED);

  await parent.click();
  await expect(details).not.toHaveAttribute('open');
  await expect(children).toBeHidden();
  await expect(icon).toHaveCSS('transform', NOT_ROTATED);

  await parent.click();
  await expect(details).toHaveAttribute('open', '');
  await expect(children).toBeVisible();
});

test('a collapsed parent keeps its icon unrotated while its ancestor is open', async ({ page }) => {
  await page.goto(PAGE_URL);
  const root = page.locator('[data-doc-section="toggleable"]');
  const closedChild = root
    .locator('[data-nav-details][open] [data-nav-details]:not([open])')
    .first();

  await expect(closedChild).toBeAttached();
  await expect(closedChild.locator('> [data-nav-toggle] svg')).toHaveCSS('transform', NOT_ROTATED);
});

for (const key of ['Enter', 'Space'] as const) {
  test(`${key} toggles a focused parent`, async ({ page }) => {
    const root = await section(page);
    const details = root.locator('[data-nav-details]').first();

    await details.locator('> [data-nav-toggle]').focus();
    await page.keyboard.press(key);
    await expect(details).not.toHaveAttribute('open');
    await page.keyboard.press(key);
    await expect(details).toHaveAttribute('open', '');
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('clicking a parent toggles its children', async ({ page }) => {
    const root = await section(page);
    const details = root.locator('[data-nav-details]').first();

    await details.locator('> [data-nav-toggle]').click();
    await expect(details).not.toHaveAttribute('open');
    await expect(details.locator('> [data-nav-children]')).toBeHidden();
  });
});

test('current path detection expands the parent of the page and labels the active link after it', async ({
  page,
}) => {
  const root = await section(page, 'current-path');
  const active = root.locator(`a[href="${PAGE_URL}"]`);

  await expect(active).toBeVisible();
  await expect(active).toHaveText('NavigationTree');
  await expect(active).toHaveAttribute('aria-current', 'page');
  await expect(root.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(root.locator('[data-nav-details]:has(a[href="' + PAGE_URL + '"])')).toHaveAttribute(
    'open',
    ''
  );
});

async function iconSection(page: Page) {
  const root = await section(page, 'icon-toggle');
  const parentItem = root.locator('[data-has-children="true"]').first();
  return {
    root,
    parentItem,
    toggle: root.getByRole('button', { name: 'Documentation', exact: true }),
    link: root.getByRole('link', { name: 'Documentation', exact: true }),
    region: parentItem.locator('> [data-nav-children]'),
  };
}

test('icon toggle mode expands from the toggle and navigates from the link', async ({ page }) => {
  const { toggle, link, region } = await iconSection(page);

  await expect(region).toBeHidden();
  await toggle.click();
  await expect(region).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${PAGE_URL}$`));

  await link.click();
  await expect(page).toHaveURL(/\/documentation\/?$/);
});

test('icon toggle mode rotates the chevron of the toggled parent', async ({ page }) => {
  const { toggle } = await iconSection(page);
  const icon = toggle.locator('svg');

  await expect(icon).toHaveCSS('transform', NOT_ROTATED);
  await toggle.click();
  await expect(icon).not.toHaveCSS('transform', NOT_ROTATED);
  await toggle.click();
  await expect(icon).toHaveCSS('transform', NOT_ROTATED);
});

test('icon toggle mode keeps the chevron out of the link', async ({ page }) => {
  const { link } = await iconSection(page);

  await expect(link.locator('svg')).toHaveCount(0);
  await expect(link).not.toHaveAttribute('aria-expanded');
});

test('icon toggle mode exposes each parent initial state through aria-expanded and aria-controls', async ({
  page,
}) => {
  const { root } = await iconSection(page);
  const parentItems = root.locator('[data-has-children="true"]');

  await expect(parentItems.first()).toBeAttached();
  for (const parentItem of await parentItems.all()) {
    const toggle = parentItem.locator('> div > [data-nav-tree-toggle]');
    const region = parentItem.locator('> [data-nav-children]');
    const expanded = await toggle.getAttribute('aria-expanded');
    const controlsId = await toggle.getAttribute('aria-controls');

    expect(expanded).toMatch(/^(true|false)$/);
    expect(controlsId).toBeTruthy();
    await expect(page.locator(`[id="${controlsId}"]`)).toHaveCount(1);
    await expect(region).toHaveAttribute('id', controlsId!);
    await expect(parentItem).toHaveAttribute('data-expanded', expanded!);
  }
});

test('icon toggle mode updates aria-expanded when the toggle is clicked', async ({ page }) => {
  const { toggle, region } = await iconSection(page);

  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(region).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(region).toBeHidden();
});

async function tabIntoIconTree(page: Page, root: Locator) {
  await root
    .locator('[data-navigation-tree]')
    .first()
    .evaluate((nav: HTMLElement) => {
      nav.tabIndex = -1;
      nav.focus();
    });
  await page.keyboard.press('Tab');
}

for (const key of ['Enter', 'Space'] as const) {
  test(`icon toggle mode: ${key} on the focused toggle flips its subtree`, async ({ page }) => {
    const { root, toggle, region } = await iconSection(page);

    await tabIntoIconTree(page, root);
    await expect(toggle).toBeFocused();
    await page.keyboard.press(key);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(region).toBeVisible();
    await page.keyboard.press(key);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(region).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${PAGE_URL}$`));
  });
}

test('icon toggle mode: Enter on the link after the toggle navigates', async ({ page }) => {
  const { root, link } = await iconSection(page);

  await tabIntoIconTree(page, root);
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/documentation\/?$/);
});

test('button mode parents leave their state to the native disclosure', async ({ page }) => {
  const root = await section(page);

  for (const summary of await root.locator('[data-nav-toggle]').all()) {
    await expect(summary).not.toHaveAttribute('aria-expanded');
  }
});
