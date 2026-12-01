import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/layout/Modal';

async function openPage(page: Page): Promise<void> {
  await page.goto(PAGE_URL);
  // The Modal script sets this flag once its handlers are attached: the post-init signal.
  await page.waitForFunction(
    () => (window as { __modalInitialized?: boolean }).__modalInitialized === true
  );
}

async function openByKeyboard(page: Page, id: string): Promise<Locator> {
  const trigger = page.locator(`[data-modal-trigger="${id}"]`);
  await trigger.focus();
  await page.keyboard.press('Enter');
  const modal = page.locator(`#${id}`);
  await expect(modal).toBeVisible();
  await expect.poll(() => focusInside(modal), 'focus moves inside the dialog').toBe(true);
  return trigger;
}

function focusInside(modal: Locator): Promise<boolean> {
  return modal.evaluate((el) => el.contains(document.activeElement));
}

test('closeButton aria-label reaches the close button', async ({ page }) => {
  await page.goto(PAGE_URL);
  await page.locator('[data-modal-trigger="labelled-modal"]').click();
  const close = page.locator('#labelled-modal [data-modal-close][aria-label]');

  await expect(close).toBeVisible();
  await expect(close).toHaveAttribute('aria-label', 'Dismiss dialog');
});

test('default close button keeps its built-in aria-label', async ({ page }) => {
  await page.goto(PAGE_URL);
  await page.locator('[data-modal-trigger="modal-basic"]').click();
  const close = page.locator('#modal-basic [data-modal-close][aria-label]');

  await expect(close).toBeVisible();
  await expect(close).toHaveAttribute('aria-label', 'Close modal');
});

test('following a link inside an open modal closes it', async ({ page }) => {
  await page.goto(PAGE_URL);
  await page.locator('[data-modal-trigger="modal-link"]').click();
  const modal = page.locator('#modal-link');
  await expect(modal).toBeVisible();
  await modal.getByRole('link', { name: 'Jump to the target' }).click();
  await expect(modal).toBeHidden();
  await expect(page).toHaveURL(/#link-closes-target$/);
});

test('a modifier-click on a link inside a modal leaves it open', async ({ page }) => {
  await page.goto(PAGE_URL);
  await page.locator('[data-modal-trigger="modal-link"]').click();
  const modal = page.locator('#modal-link');
  await modal
    .getByRole('link', { name: 'Jump to the target' })
    .click({ modifiers: ['ControlOrMeta'] });
  await expect(modal).toBeVisible();
});

test('a new-tab link inside a modal leaves it open', async ({ page }) => {
  await page.goto(PAGE_URL);
  await page.locator('[data-modal-trigger="modal-link"]').click();
  const modal = page.locator('#modal-link');
  const popup = page.waitForEvent('popup');
  await modal.getByRole('link', { name: 'Open the target in a new tab' }).click();
  await popup;
  await expect(modal).toBeVisible();
});

test.describe('open state', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page);
  });

  test('a closed modal is a dialog without open, and its trigger opens it as a modal', async ({
    page,
  }) => {
    const modal = page.locator('dialog#modal-basic[data-modal]');
    await expect(modal).not.toHaveAttribute('open');
    await expect(modal).toBeHidden();

    await page.locator('[data-modal-trigger="modal-basic"]').click();
    await expect(modal).toHaveAttribute('open', '');
    await expect(modal).toBeVisible();
    expect(await modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  });

  test('the close button and Escape remove open', async ({ page }) => {
    const modal = page.locator('#modal-basic');
    const trigger = page.locator('[data-modal-trigger="modal-basic"]');

    await trigger.click();
    await modal.locator('[data-modal-close][aria-label]').click();
    await expect(modal).not.toHaveAttribute('open');

    await trigger.click();
    await expect(modal).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(modal).not.toHaveAttribute('open');
  });
});

test.describe('focus', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page);
  });

  test('opening by keyboard moves focus inside the dialog', async ({ page }) => {
    await openByKeyboard(page, 'modal-basic');
    expect(await focusInside(page.locator('#modal-basic'))).toBe(true);
  });

  test('Tab and Shift+Tab never reach the page behind', async ({ page }) => {
    await openByKeyboard(page, 'modal-complex');
    const modal = page.locator('#modal-complex');
    const outside = () =>
      modal.evaluate((el) => {
        const active = document.activeElement;
        return active !== null && active !== document.body && !el.contains(active);
      });

    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(key);
        expect(await outside(), `${key} #${i + 1} left the dialog`).toBe(false);
      }
    }
  });

  test('content behind the modal cannot be focused or clicked', async ({ page }) => {
    await openByKeyboard(page, 'modal-no-backdrop');
    const modal = page.locator('#modal-no-backdrop');
    const behind = page.locator('[data-modal-trigger="modal-sm"]');

    await behind.evaluate((el) => {
      el.addEventListener('click', () => el.setAttribute('data-test-clicked', ''));
      (el as HTMLElement).focus();
    });
    expect(await focusInside(modal)).toBe(true);

    const box = (await behind.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(behind).not.toHaveAttribute('data-test-clicked');
    await expect(modal).toBeVisible();
    await expect(page.locator('#modal-sm')).toBeHidden();
  });

  test('Escape returns focus to the trigger', async ({ page }) => {
    const trigger = await openByKeyboard(page, 'modal-basic');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-basic')).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('the close button returns focus to the trigger', async ({ page }) => {
    const trigger = await openByKeyboard(page, 'modal-basic');
    await page.locator('#modal-basic [data-modal-close][aria-label]').click();
    await expect(page.locator('#modal-basic')).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe('closing', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page);
  });

  test('closeOnEscape false keeps the modal open on Escape', async ({ page }) => {
    await openByKeyboard(page, 'modal-no-escape');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-no-escape')).toHaveAttribute('open', '');
    await expect(page.locator('#modal-no-escape')).toBeVisible();
  });

  test('a backdrop click closes the modal', async ({ page }) => {
    await page.locator('[data-modal-trigger="modal-basic"]').click();
    await page.mouse.click(5, 5);
    await expect(page.locator('#modal-basic')).toBeHidden();
  });

  test('closeOnBackdrop false keeps the modal open on a backdrop click', async ({ page }) => {
    await page.locator('[data-modal-trigger="modal-no-backdrop"]').click();
    await page.mouse.click(5, 5);
    await expect(page.locator('#modal-no-backdrop')).toBeVisible();
  });
});

test.describe('naming', () => {
  test('the dialog takes its accessible name from a consumer aria-label', async ({ page }) => {
    await openPage(page);
    await page.locator('[data-modal-trigger="modal-basic"]').click();
    await expect(page.getByRole('dialog', { name: 'Modal title' })).toBeVisible();
  });

  test('opening an unnamed modal warns once in development', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().includes('[Modal]')) warnings.push(msg.text());
    });
    await openPage(page);
    const modal = page.locator('#modal-basic');
    await modal.evaluate((el) => el.removeAttribute('aria-label'));
    const trigger = page.locator('[data-modal-trigger="modal-basic"]');

    await trigger.click();
    await page.keyboard.press('Escape');
    await trigger.click();
    await expect(modal).toBeVisible();

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('modal-basic');
  });

  test('a named modal opens without a warning', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().includes('[Modal]')) warnings.push(msg.text());
    });
    await openPage(page);
    await page.locator('[data-modal-trigger="modal-basic"]').click();
    await expect(page.locator('#modal-basic')).toBeVisible();
    expect(warnings).toEqual([]);
  });
});

test('open renders the modal open, as a modal, on load', async ({ page }) => {
  await page.route(PAGE_URL, async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      'id="modal-basic"',
      'id="modal-basic" data-open-on-load'
    );
    await route.fulfill({ response, body });
  });
  await openPage(page);
  const modal = page.locator('#modal-basic');
  await expect(modal).toBeVisible();
  expect(await modal.evaluate((el) => el.matches(':modal'))).toBe(true);
  expect(await focusInside(modal)).toBe(true);
});
