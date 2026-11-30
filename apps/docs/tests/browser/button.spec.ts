import { expect, test, type Page } from '@playwright/test';
import { contrastRatio } from './contrast';
import { emphasisColour, expectFocusRing } from './focusRing';

const PAGE_URL = '/documentation/primitives/Button';

const INTENTS = [
  'primary',
  'secondary',
  'tertiary',
  'accent',
  'success',
  'warning',
  'error',
  'neutral',
] as const;
type Intent = (typeof INTENTS)[number];
type Variant = 'solid' | 'outline' | 'ghost' | 'link';
type Mode = 'light' | 'dark';

const label = (intent: Intent) => intent[0].toUpperCase() + intent.slice(1);

async function expectIntentContrast(
  page: Page,
  variant: Variant,
  mode: Mode,
  intents: readonly Intent[]
): Promise<void> {
  await page.emulateMedia({ colorScheme: mode });
  await page.goto(PAGE_URL);
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
  const section = page.locator(`[data-doc-section="intent-${variant}"]`);
  // SSR-only block: visibility is the ready signal.
  await expect(section).toBeVisible();
  await expect(section.getByRole('button')).toHaveCount(INTENTS.length);
  for (const intent of intents) {
    const button = section.getByRole('button', { name: label(intent), exact: true });
    expect
      .soft(await contrastRatio(button), `${variant} ${intent} ${mode}`)
      .toBeGreaterThanOrEqual(4.5);
  }
}

test('spread config children never reach the DOM', async ({ page }) => {
  await page.goto(PAGE_URL);
  const control = page.locator('[data-doc-section="children"] :is(a, button)');

  await expect(control).toHaveCount(1);
  await expect(control).not.toHaveAttribute('children');
});

test('a focused neutral nav item shows the emphasis ring', async ({ page }) => {
  await page.goto('/documentation/composite/NavigationTreeHorizontal');
  const item = page.locator('[data-doc-section="click"] [data-nav-parent]').first();

  await item.focus();
  await expectFocusRing(item, await emphasisColour(page));
});

test('a focused neutral tab trigger shows the emphasis ring', async ({ page }) => {
  await page.goto('/documentation/composite/Tabs');
  const tab = page
    .locator('[data-doc-section="horizontal"]')
    .getByRole('tab', { selected: false })
    .first();

  await tab.focus();
  await expectFocusRing(tab, await emphasisColour(page));
});

for (const variant of ['solid', 'outline', 'ghost', 'link'] as const) {
  for (const mode of ['light', 'dark'] as const) {
    test(`${variant} intent text reaches 4.5:1 in ${mode}`, async ({ page }) => {
      await expectIntentContrast(page, variant, mode, INTENTS);
    });
  }
}
