import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/LanguageBanner';

type ShiftEntry = PerformanceEntry & { value: number; hadRecentInput: boolean };
type ClsWindow = Window & { __cls?: number };

async function preferLanguages(page: Page, languages: string[]): Promise<void> {
  await page.addInitScript((langs: string[]) => {
    Object.defineProperty(navigator, 'languages', { get: () => langs, configurable: true });
    Object.defineProperty(navigator, 'language', { get: () => langs[0] ?? '', configurable: true });
  }, languages);
}

async function openBanner(page: Page, languages: string[], section = 'basic'): Promise<Locator> {
  await preferLanguages(page, languages);
  await page.goto(PAGE_URL);
  const banner = page.locator(`[data-doc-section="${section}"] [data-language-banner]`);
  await expect(banner).toHaveAttribute('data-language-banner-ready', '');
  return banner;
}

test.describe('LanguageBanner detection', () => {
  test('shows the suggested language to a visitor who prefers another offered language', async ({
    page,
  }) => {
    const banner = await openBanner(page, ['es-MX', 'en']);
    await expect(banner).toBeVisible();
    await expect(banner.locator('[data-language-banner-message="es"]')).toBeVisible();
    await expect(banner.locator('[data-language-banner-message="en"]')).toBeHidden();
    await expect(banner.locator('a[lang="es"]')).toHaveAttribute('href', '/es');
  });

  test('stays hidden when the preferred language is the page language', async ({ page }) => {
    await expect(await openBanner(page, ['en-US'])).toBeHidden();
  });

  test('stays hidden when no preferred language is offered', async ({ page }) => {
    await expect(await openBanner(page, ['fr'])).toBeHidden();
  });

  test('showing the banner keeps cumulative layout shift below 0.1', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as ClsWindow;
      w.__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as ShiftEntry[]) {
          if (!entry.hadRecentInput) w.__cls = (w.__cls ?? 0) + entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    const banner = await openBanner(page, ['es-MX', 'en']);
    await expect(banner).toBeVisible();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    );
    expect(await page.evaluate(() => (window as ClsWindow).__cls ?? 0)).toBeLessThan(0.1);
  });
});

const DISMISSED_KEY = 'blocks-language-banner-dismissed';

test('the docs simulate button reveals the example banner for a visitor of the page language', async ({
  page,
}) => {
  const banner = await openBanner(page, ['en-US'], 'messages');
  await expect(banner).toBeHidden();
  await page.locator('[data-doc-section="messages"] [data-simulate-language]').click();
  await expect(banner).toBeVisible();
  await expect(banner.locator('[data-language-banner-message="es"]')).toBeVisible();
});

test.describe('LanguageBanner dismissal', () => {
  test('closing hides the banner and keeps it hidden after a reload', async ({ page }) => {
    const banner = await openBanner(page, ['es-MX', 'en']);
    await banner.locator('[data-language-banner-close]').click();
    await expect(banner).toBeHidden();
    await page.reload();
    await expect(banner).toHaveAttribute('data-language-banner-ready', '');
    await expect(banner).toBeHidden();
  });

  test('shows and closes without errors when storage throws', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      // Dev-server asset failures (e.g. Vite's 504 Outdated Optimize Dep) aren't the banner's.
      if (message.type() === 'error' && !message.text().startsWith('Failed to load resource'))
        errors.push(message.text());
    });
    await page.addInitScript((key: string) => {
      const { getItem, setItem } = Storage.prototype;
      Storage.prototype.getItem = function (this: Storage, k: string) {
        if (k === key) throw new DOMException('Storage denied', 'SecurityError');
        return getItem.call(this, k);
      };
      Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
        if (k === key) throw new DOMException('Storage denied', 'SecurityError');
        setItem.call(this, k, v);
      };
    }, DISMISSED_KEY);
    const banner = await openBanner(page, ['es-MX', 'en']);
    await expect(banner).toBeVisible();
    await banner.locator('[data-language-banner-close]').click();
    await expect(banner).toBeHidden();
    expect(errors).toEqual([]);
  });
});

type Box = { x: number; y: number; width: number; height: number };

function overlaps(a: Box, b: Box) {
  return (
    a.x + a.width > b.x + 0.5 &&
    b.x + b.width > a.x + 0.5 &&
    a.y + a.height > b.y + 0.5 &&
    b.y + b.height > a.y + 0.5
  );
}

test.describe('LanguageBanner placement', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('in flow, the banner pushes the next element down instead of covering it', async ({
    page,
  }) => {
    const banner = await openBanner(page, ['es-MX', 'en']);
    await expect(banner).toBeVisible();
    const bannerBox = (await banner.boundingBox())!;
    const nextBox = (await banner
      .locator('xpath=following-sibling::*[not(self::script)][1]')
      .boundingBox())!;
    expect(overlaps(bannerBox, nextBox)).toBe(false);
    expect(nextBox.y).toBeGreaterThanOrEqual(bannerBox.y + bannerBox.height - 0.5);
  });

  test('a sticky banner stays directly below the sticky Header', async ({ page }) => {
    const banner = await openBanner(page, ['es-MX', 'en'], 'sticky');
    await expect(banner).toBeVisible();
    await page.evaluate(() => {
      const article = document.getElementById('language-banner-sticky-article')!;
      const box = article.getBoundingClientRect();
      window.scrollTo({ top: box.top + window.scrollY + box.height * 0.6, behavior: 'instant' });
    });
    await expect
      .poll(async () => {
        const top = await banner.evaluate((el) => el.getBoundingClientRect().top);
        const offset = await page.evaluate(
          () =>
            parseFloat(
              getComputedStyle(document.documentElement).getPropertyValue('--scroll-padding-top')
            ) || 0
        );
        return Math.abs(top - offset);
      })
      .toBeLessThanOrEqual(1);
  });
});
