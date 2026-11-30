import { expect, test, type Locator, type Page } from '@playwright/test';

const CONTAINER_URL = '/documentation/layout/Container';
const ITEMS_GRID_URL = '/documentation/composite/ItemsGrid';

const html = (page: Page) => page.locator('html');
const targets = (page: Page, section: string) =>
  page.locator(`[data-doc-section="${section}"] [data-reveal]`);
// Instant: the site's smooth scroll would let rows cross the trigger line in separate batches.
const centre = (target: Locator) =>
  target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
const orders = (locator: Locator) =>
  locator.evaluateAll((els) =>
    els.map((el) => Number((el as HTMLElement).style.getPropertyValue('--reveal-order')))
  );

async function open(page: Page, url = CONTAINER_URL) {
  await page.goto(url);
  await expect(html(page)).toHaveAttribute('data-reveal-observing', '');
}

test.describe('Container reveal', () => {
  test('arms the page with the ready and observing flags', async ({ page }) => {
    await open(page);
    await expect(html(page)).toHaveAttribute('data-reveal-ready', '');
  });

  test('hides a revealed box below the fold', async ({ page }) => {
    await open(page);
    const box = targets(page, 'reveal');
    await expect(box).not.toHaveAttribute('data-revealed');
    await expect(box).toHaveCSS('opacity', '0');
  });

  test('plays once scrolled into view and stays revealed after scrolling away', async ({
    page,
  }) => {
    await open(page);
    const box = targets(page, 'reveal');
    await centre(box);
    await expect(box).toHaveAttribute('data-revealed', '');
    await expect(box).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(box).toHaveAttribute('data-revealed', '');
  });

  test('staggers boxes that enter together in document order', async ({ page }) => {
    await open(page);
    const boxes = targets(page, 'reveal-batch');
    await expect(boxes).toHaveCount(2);
    await centre(boxes.first());
    await expect(boxes.nth(1)).toHaveAttribute('data-revealed', '');
    const [first, second] = await orders(boxes);
    expect(second - first).toBe(1);
  });

  test('reveals a short box ending the page once scrolled to the bottom', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      const box = document.createElement('div');
      box.setAttribute('data-reveal', '');
      box.setAttribute('data-reveal-last', '');
      box.textContent = 'Last';
      box.style.height = '20px';
      document.body.append(box);
      document.dispatchEvent(new Event('astro:after-swap'));
    });
    const last = page.locator('[data-reveal-last]');
    await expect(last).toHaveCSS('opacity', '0');
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    );
    await expect(last).toHaveAttribute('data-revealed', '');
    await expect(last).toHaveCSS('opacity', '1');
  });

  test('shows the content when the runtime fails to load', async ({ page }) => {
    await page.route(
      (url) => url.pathname.endsWith('RevealRuntime.astro') && url.searchParams.has('astro'),
      (route) => route.abort()
    );
    await page.goto(CONTAINER_URL);
    await expect(html(page)).not.toHaveAttribute('data-reveal-ready', { timeout: 6000 });
    await expect(targets(page, 'reveal')).toHaveCSS('opacity', '1');
  });
});

test.describe('Container reveal with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  test('hides and animates nothing', async ({ page }) => {
    await page.goto(CONTAINER_URL);
    await expect(html(page)).not.toHaveAttribute('data-reveal-ready');
    await expect(targets(page, 'reveal')).toHaveCSS('opacity', '1');
  });
});

test.describe('Container reveal without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('leaves every revealed box visible', async ({ page }) => {
    await page.goto(CONTAINER_URL);
    await expect(html(page)).not.toHaveAttribute('data-reveal-ready');
    const boxes = await page.locator('[data-reveal]').all();
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      await expect(box).toHaveCSS('opacity', '1');
    }
  });
});

test.describe('ItemsGrid reveal', () => {
  test('staggers the children in document order without changing the grid layout', async ({
    page,
  }) => {
    await open(page, ITEMS_GRID_URL);
    const grid = page.locator('[data-doc-section="reveal"] [data-reveal="items"]');
    const items = grid.locator(':scope > *');
    await expect(items).toHaveCount(4);
    await expect(items.first()).toHaveCSS('opacity', '0');

    await centre(grid);
    await expect(items.last()).toHaveAttribute('data-revealed', '');
    expect(await orders(items)).toEqual([0, 1, 2, 3]);

    const gridBox = (await grid.boundingBox())!;
    const boxes = await Promise.all((await items.all()).map((item) => item.boundingBox()));
    expect(Math.abs(boxes[3]!.width - gridBox.width)).toBeLessThanOrEqual(1);
    expect(boxes[0]!.width).toBeLessThan(gridBox.width / 2);
    expect(new Set(boxes.slice(0, 3).map((b) => Math.round(b!.height))).size).toBe(1);
  });
});
