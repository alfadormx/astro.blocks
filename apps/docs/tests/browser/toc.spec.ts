import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE_URL = '/documentation/composite/Toc';

async function openToc(page: Page, section: string, url = PAGE_URL): Promise<Locator> {
  await page.goto(url);
  const nav = page.locator(`[data-doc-section="${section}"] [data-toc]`);
  await expect(nav).toHaveAttribute('data-toc-ready', '');
  return nav;
}

async function hrefs(nav: Locator): Promise<string[]> {
  return nav.locator('a').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
}

async function headerBottom(page: Page): Promise<number> {
  return page
    .locator('[data-header]')
    .first()
    .evaluate((h) => h.getBoundingClientRect().bottom);
}

async function scrollUnderHeader(page: Page, id: string): Promise<void> {
  await page.evaluate((target) => {
    const header = document.querySelector<HTMLElement>('[data-header]')!;
    const top = document.getElementById(target)!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top - header.getBoundingClientRect().bottom + 2,
      behavior: 'instant',
    });
  }, id);
}

test.describe('Toc scan', () => {
  test('scan lists in-scope headings that have an id', async ({ page }) => {
    const nav = await openToc(page, 'browser-scan');
    await expect(nav).toBeVisible();
    expect(await hrefs(nav)).toEqual(['#installing', '#from-the-registry', '#configuring']);
  });

  test('scan skips headings without an id, outside the scope, and inside the Toc', async ({
    page,
  }) => {
    const nav = await openToc(page, 'browser-scan');
    const list = nav.locator('[data-toc-list]');
    await expect(list).not.toContainText('No id');
    await expect(list).not.toContainText('Outside the scope');
    await expect(list).not.toContainText('On this page');
  });

  test('scan nests an h3 under its h2', async ({ page }) => {
    const nav = await openToc(page, 'browser-scan');
    const parent = nav.locator('li', { has: page.locator('> a[href="#installing"]') });
    await expect(parent.locator('> ol > li > a[href="#from-the-registry"]')).toHaveCount(1);
  });

  test('scan rebuilds after astro:after-swap', async ({ page }) => {
    await openToc(page, 'browser-scan');
    await page.evaluate(() => {
      const original = document.querySelector<HTMLElement>(
        '[data-doc-section="browser-scan"] [data-toc]'
      )!;
      const clone = original.cloneNode(true) as HTMLElement;
      clone.querySelector('[data-toc-list]')!.replaceChildren();
      clone.hidden = true;
      delete clone.dataset.tocReady;
      const added = document.createElement('h2');
      added.id = 'added';
      added.textContent = 'Added';
      document.getElementById('toc-scan-article')!.append(added);
      original.replaceWith(clone);
      document.dispatchEvent(new Event('astro:after-swap'));
    });
    const nav = page.locator('[data-doc-section="browser-scan"] [data-toc]');
    await expect(nav).toHaveAttribute('data-toc-ready', '');
    expect(await hrefs(nav)).toEqual([
      '#installing',
      '#from-the-registry',
      '#configuring',
      '#added',
    ]);
  });

  test('server mode sets data-toc-ready', async ({ page }) => {
    const nav = await openToc(page, 'markdown-headings');
    expect(await hrefs(nav)).toContain('#browser-scan');
  });
});

test.describe('Toc sticky', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('sticky Toc stays directly below the sticky Header', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await page.evaluate(() => {
      const article = document.getElementById('toc-sticky-article')!;
      const box = article.getBoundingClientRect();
      window.scrollTo({ top: box.top + window.scrollY + box.height * 0.6, behavior: 'instant' });
    });
    await expect
      .poll(async () => {
        const top = await nav.evaluate((el) => el.getBoundingClientRect().top);
        return Math.abs(top - (await headerBottom(page)));
      })
      .toBeLessThanOrEqual(1);
  });

  test('sticky Toc sticks at the top without a sticky Header offset', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--scroll-padding-top', '0px');
      const article = document.getElementById('toc-sticky-article')!;
      const box = article.getBoundingClientRect();
      window.scrollTo({ top: box.top + window.scrollY + box.height * 0.6, behavior: 'instant' });
    });
    await expect
      .poll(() => nav.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThanOrEqual(1);
  });

  test('clicking an entry lands its heading below the Header', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await nav.locator('a[href="#sticky-options"]').click();
    await expect(page).toHaveURL(/#sticky-options$/);
    let last = -1;
    await expect
      .poll(async () => {
        const y = await page.evaluate(() => window.scrollY);
        const stable = y === last;
        last = y;
        return stable;
      })
      .toBe(true);
    const top = await page.evaluate(
      () => document.getElementById('sticky-options')!.getBoundingClientRect().top
    );
    const bottom = await headerBottom(page);
    expect(top).toBeGreaterThanOrEqual(bottom - 1);
    expect(top).toBeLessThan(bottom + 40);
  });
});

test.describe('Toc tracking', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  const ids = [
    'sticky-overview',
    'sticky-setup',
    'sticky-usage',
    'sticky-usage-sidebar',
    'sticky-options',
    'sticky-faq',
  ];

  test('no entry is active before the first heading passes', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await expect(nav.locator('[data-active]')).toHaveCount(0);
  });

  test('scrolling past a heading marks only its entry', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    for (const id of ids.slice(0, -1)) {
      await scrollUnderHeader(page, id);
      const active = nav.locator('[data-active]');
      await expect(active).toHaveCount(1);
      await expect(active).toHaveAttribute('href', `#${id}`);
      await expect(active).toHaveAttribute('aria-current', 'location');
    }
  });

  test('the last entry is active at the page bottom', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await page.evaluate(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
    );
    const active = nav.locator('[data-active]');
    await expect(active).toHaveCount(1);
    await expect(active).toHaveAttribute('href', `#${ids[ids.length - 1]}`);
  });

  test('trackActive false never marks a link', async ({ page }) => {
    const nav = await openToc(page, 'no-tracking');
    await scrollUnderHeader(page, 'sticky-in-a-sidebar');
    await expect(page.locator('[data-doc-section="markdown-headings"] [data-active]')).toHaveCount(
      1
    );
    await expect(nav.locator('[data-active]')).toHaveCount(0);
  });

  test('a tall sticky Toc keeps its active link in view', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 240 });
    const nav = await openToc(page, 'sticky-sidebar');
    await scrollUnderHeader(page, 'sticky-faq');
    expect(await nav.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    const active = nav.locator('[data-active]');
    await expect(active).toHaveCount(1);
    await expect
      .poll(async () => {
        const n = (await nav.boundingBox())!;
        const a = (await active.boundingBox())!;
        return a.y >= n.y - 1 && a.y + a.height <= n.y + n.height + 1;
      })
      .toBe(true);
  });

  test('tracking still works after astro:after-swap', async ({ page }) => {
    const nav = await openToc(page, 'sticky-sidebar');
    await scrollUnderHeader(page, 'sticky-setup');
    await expect(nav.locator('[data-active]')).toHaveCount(1);
    await page.evaluate(() => document.dispatchEvent(new Event('astro:after-swap')));
    await scrollUnderHeader(page, 'sticky-options');
    const active = nav.locator('[data-active]');
    await expect(active).toHaveCount(1);
    await expect(active).toHaveAttribute('href', '#sticky-options');
  });
});

test('SidebarRightContainer documentation page lists its two sections', async ({ page }) => {
  const nav = await openToc(
    page,
    'documentation-page',
    '/documentation/layout/SidebarRightContainer'
  );
  expect(await hrefs(nav)).toEqual(['#getting-started', '#api-keys']);
});
