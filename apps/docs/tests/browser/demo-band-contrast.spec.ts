import { expect, test, type ElementHandle, type Locator, type Page } from '@playwright/test';
import { contrastRatio } from './contrast';

const MODES = ['light', 'dark'] as const;
type Mode = (typeof MODES)[number];
const AA = 4.5;

const DEMOS = ['saas', 'portfolio', 'local', 'jewellery', 'academy'];

/** Pages with full-width tertiary bands outside the footer, and how many each has. */
const BAND_PAGES: Record<string, number> = {
  '/demos/saas': 3,
  '/demos/local': 3,
  '/demos/local/events': 1,
  '/demos/portfolio': 1,
  '/demos/jewellery': 2,
};

const VIEWPORTS = {
  desktop: { width: 1280, height: 720 },
  mobile: { width: 390, height: 844 },
};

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

async function expectControlsLegible(
  page: Page,
  scope: Locator,
  label: string,
  mode: Mode,
  layer?: ElementHandle<Element>
): Promise<void> {
  const controls = scope.getByRole('link').or(scope.getByRole('button'));
  await expect(controls.first()).toBeVisible();
  for (const control of await controls.all()) {
    const name = (await control.getAttribute('aria-label')) ?? (await control.innerText());
    await control.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expectLegible(control, `${label} "${name}" rest ${mode}`, layer);
    await control.hover();
    await expectLegible(control, `${label} "${name}" hover ${mode}`, layer);
  }
}

/**
 * Tags every full-width block outside the footer that is painted with the demo's tertiary, the
 * fill each demo keeps dark in both themes, either on itself or on an absolute background layer.
 * Returns a label per band, in document order.
 */
function markTertiaryBands(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (colour: string) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data];
    };
    const probe = document.body.appendChild(document.createElement('div'));
    probe.style.backgroundColor = 'var(--color-tertiary)';
    const tertiary = rgba(getComputedStyle(probe).backgroundColor);
    probe.remove();
    const isTertiary = (el: Element) => {
      const [r, g, b, a] = rgba(getComputedStyle(el).backgroundColor);
      return a >= 128 && [r, g, b].every((v, i) => Math.abs(v - tertiary[i]) <= 2);
    };

    const labels: string[] = [];
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('footer') || el.closest('[data-test-band]')) continue;
      if (el.getBoundingClientRect().width < document.documentElement.clientWidth * 0.9) continue;
      const layer = [...el.children].find(
        (child) => getComputedStyle(child).position === 'absolute' && isTertiary(child)
      );
      if (!layer && !isTertiary(el)) continue;
      el.setAttribute('data-test-band', String(labels.length));
      layer?.setAttribute('data-test-band-layer', '');
      const heading = el.querySelector('h1, h2')?.textContent?.trim();
      labels.push(el.matches('[data-header]') ? 'header' : (heading ?? el.tagName.toLowerCase()));
    }
    return labels;
  });
}

for (const mode of MODES) {
  for (const demo of DEMOS) {
    test(`every ${demo} footer link reaches 4.5:1 at rest and on hover in ${mode}`, async ({
      page,
    }) => {
      await open(page, `/demos/${demo}`, mode);
      const footer = page.getByRole('contentinfo');
      await expectControlsLegible(page, footer, demo, mode, await backgroundLayer(footer));
    });
  }

  for (const [viewport, size] of Object.entries(VIEWPORTS)) {
    for (const [url, count] of Object.entries(BAND_PAGES)) {
      test(`every link on ${url}'s dark bands reaches 4.5:1 at rest and on hover in ${mode} on ${viewport}`, async ({
        page,
      }) => {
        await page.setViewportSize(size);
        await open(page, url, mode);
        const labels = await markTertiaryBands(page);
        expect(labels).toHaveLength(count);
        for (const [index, label] of labels.entries()) {
          const band = page.locator(`[data-test-band="${index}"]`);
          const layer = band.locator(':scope > [data-test-band-layer]');
          const handle = (await layer.count()) ? await layer.elementHandle() : undefined;
          await expectControlsLegible(page, band, `${url} ${label}`, mode, handle);
        }
      });
    }
  }
}
