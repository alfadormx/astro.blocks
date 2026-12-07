import { expect, test, type Locator, type Page } from '@playwright/test';
import { DEMOS } from '../../src/pages/[...lang]/demos/preview/_demos';
import { contrastRatio, selectionContrastRatio } from './contrast';

const MODES = ['light', 'dark'] as const;
type Mode = (typeof MODES)[number];
const AA = 4.5;

const INTENTS = ['primary', 'secondary', 'tertiary', 'accent', 'success', 'warning', 'error'];
const CALLOUT_INTENTS = [...INTENTS, 'neutral'];
const NON_TEXT = 3;
const label = (intent: string) => intent[0].toUpperCase() + intent.slice(1);

async function open(page: Page, url: string, mode: Mode): Promise<void> {
  await page.emulateMedia({ colorScheme: mode });
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
}

async function expectLegible(target: Locator, name: string, ratio?: number): Promise<void> {
  const measured = ratio ?? (await contrastRatio(target));
  test
    .info()
    .annotations.push({ type: 'contrast', description: `${name}: ${measured.toFixed(2)}` });
  expect.soft(measured, name).toBeGreaterThanOrEqual(AA);
}

for (const mode of MODES) {
  test(`a selected neutral ToggleGroup cell reaches 4.5:1 in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/ToggleGroup', mode);
    for (const variant of ['solid', 'outline', 'ghost']) {
      const root = page.locator(
        `[data-selection-group="togglegroup-doc-cell-neutral-${variant}"][data-toggle-group]`
      );
      await expect(root).toHaveAttribute('data-toggle-group-ready', '');
      const selected = root.locator('[data-option-code="no"] [data-option-variant="selected"]');
      await expect(selected).toBeVisible();
      await expectLegible(selected, `neutral ${variant} selected ${mode}`);
      await selected.hover();
      await expectLegible(selected, `neutral ${variant} selected hover ${mode}`);
    }
  });

  test(`selected text reaches 4.5:1 in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/Button', mode);
    const paragraph = page.locator('main p').first();
    await expectLegible(paragraph, `::selection ${mode}`, await selectionContrastRatio(paragraph));
  });

  test(`ghost Button hover reaches 4.5:1 in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/Button', mode);
    const section = page.locator('[data-doc-section="intent-ghost"]');
    await expect(section).toBeVisible();
    for (const intent of INTENTS) {
      const button = section.getByRole('button', { name: label(intent), exact: true });
      await button.hover();
      await expectLegible(button, `ghost ${intent} hover ${mode}`);
    }
  });

  test(`link Button hover reaches 4.5:1 in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/Button', mode);
    const section = page.locator('[data-doc-section="intent-link"]');
    await expect(section).toBeVisible();
    for (const intent of INTENTS) {
      const button = section.getByRole('button', { name: label(intent), exact: true });
      const rest = await button.evaluate((el) => getComputedStyle(el).color);
      await button.hover();
      await expectLegible(button, `link ${intent} hover ${mode}`);
      const hover = await button.evaluate((el) => {
        document.getAnimations().forEach((animation) => animation.finish());
        return getComputedStyle(el).color;
      });
      test.info().annotations.push({
        type: 'link-hover',
        description: `${intent} ${mode}: rest ${rest} → hover ${hover}`,
      });
    }
  });

  test(`Callout title, body and icon are legible on every tint in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/Callout', mode);
    const section = page.locator('[data-doc-section="intents"]');
    await expect(section).toBeVisible();
    for (const intent of CALLOUT_INTENTS) {
      const callout = section.locator(`[data-callout][data-intent="${intent}"]`);
      await expectLegible(
        callout.locator('[data-callout-title]'),
        `callout ${intent} title ${mode}`
      );
      await expectLegible(
        callout.locator('[data-callout-body] > *').first(),
        `callout ${intent} body ${mode}`
      );
      const icon = callout.locator('[data-callout-icon]');
      const ratio = await contrastRatio(icon);
      test.info().annotations.push({
        type: 'contrast',
        description: `callout ${intent} icon ${mode}: ${ratio.toFixed(2)}`,
      });
      expect.soft(ratio, `callout ${intent} icon ${mode}`).toBeGreaterThanOrEqual(NON_TEXT);
    }
  });

  test(`Badge text is legible on every intent in ${mode}`, async ({ page }) => {
    await open(page, '/documentation/primitives/Badge', mode);
    const section = page.locator('[data-doc-section="intents"]');
    await expect(section).toBeVisible();
    for (const intent of CALLOUT_INTENTS) {
      await expectLegible(
        section.locator(`[data-badge][data-intent="${intent}"]`),
        `badge ${intent} ${mode}`
      );
    }
  });

  for (const demo of DEMOS) {
    test(`the ${demo} preview bar reaches 4.5:1 in ${mode}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, `/demos/preview/${demo}`, mode);
      const bar = page.locator('header').first();
      await expect(bar).toBeVisible();
      const sizes = bar.getByRole('radiogroup');
      for (const cell of await sizes.locator('[data-option-variant]:visible').all()) {
        const name = await cell.innerText();
        await expectLegible(cell, `${demo} bar size "${name}" ${mode}`);
      }
      const logo = bar.getByRole('link').first();
      await expectLegible(logo, `${demo} bar logo ${mode}`);
      await logo.hover();
      await expectLegible(logo, `${demo} bar logo hover ${mode}`);
      const exits = bar.locator('[data-preview-exit]');
      await expect(exits).toHaveCount(2);
      for (const button of await exits.all()) {
        const name = (await button.getAttribute('aria-label')) ?? (await button.innerText());
        await expectLegible(button, `${demo} bar button "${name}" ${mode}`);
        await button.hover();
        await expectLegible(button, `${demo} bar button "${name}" hover ${mode}`);
      }
      await expectLegible(bar.getByRole('link').first(), `${demo} bar logo ${mode}`);
    });

    test(`the ${demo} header theme toggle reaches 4.5:1 in ${mode}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await open(page, `/demos/${demo}`, mode);
      const toggles = page.locator('header [data-theme-toggle]:visible');
      test.skip((await toggles.count()) === 0, `${demo} has no theme toggle`);
      const toggle = toggles.first();
      await expectLegible(toggle, `${demo} theme toggle ${mode}`);
      await toggle.hover();
      await expectLegible(toggle, `${demo} theme toggle hover ${mode}`);
    });
  }
}
