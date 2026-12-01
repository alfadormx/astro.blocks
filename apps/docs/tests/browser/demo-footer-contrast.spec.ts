import { expect, test, type ElementHandle, type Locator, type Page } from '@playwright/test';
import { contrastRatio } from './contrast';

const MODES = ['light', 'dark'] as const;
type Mode = (typeof MODES)[number];
const AA = 4.5;

const DEMOS = ['saas', 'portfolio', 'local', 'jewellery'];

async function open(page: Page, url: string, mode: Mode): Promise<void> {
  await page.emulateMedia({ colorScheme: mode });
  await page.goto(url);
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
  // The dev toolbar sits over the bottom centre, where a centred footer toggle lands.
  await page.addStyleTag({ content: 'astro-dev-toolbar { display: none !important; }' });
}

async function backgroundLayer(footer: Locator): Promise<ElementHandle<Element> | undefined> {
  const handle = await footer.evaluateHandle(
    (el) =>
      [...el.children].find((child) => getComputedStyle(child).position === 'absolute') ?? null
  );
  return handle.asElement() ?? undefined;
}

async function expectLegible(
  target: Locator,
  name: string,
  layer?: ElementHandle<Element>
): Promise<void> {
  const measured = await contrastRatio(target, layer);
  test
    .info()
    .annotations.push({ type: 'contrast', description: `${name}: ${measured.toFixed(2)}` });
  expect.soft(measured, name).toBeGreaterThanOrEqual(AA);
}

for (const mode of MODES) {
  for (const demo of DEMOS) {
    test(`every ${demo} footer link reaches 4.5:1 at rest and on hover in ${mode}`, async ({
      page,
    }) => {
      await open(page, `/demos/${demo}`, mode);
      const footer = page.getByRole('contentinfo');
      const links = footer.getByRole('link').or(footer.getByRole('button'));
      await expect(links.first()).toBeVisible();
      const layer = await backgroundLayer(footer);
      for (const link of await links.all()) {
        const name = (await link.getAttribute('aria-label')) ?? (await link.innerText());
        await link.scrollIntoViewIfNeeded();
        await page.mouse.move(0, 0);
        await expectLegible(link, `${demo} "${name}" rest ${mode}`, layer);
        await link.hover();
        await expectLegible(link, `${demo} "${name}" hover ${mode}`, layer);
      }
    });
  }
}
