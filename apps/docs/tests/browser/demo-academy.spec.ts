import { expect, test, type Page } from '@playwright/test';
import { localePaths } from './locales';

const prefixOf = (base: string) => (base === '/' ? '' : base);

const COURSE = {
  '/': {
    slug: 'bread-basics',
    title: 'Bread at home',
    eyebrow: '4 parts · 39 min',
    chapters: ['The dough', 'The oven'],
    first: 'dough/flour',
    lessons: [
      ['dough/flour', 'Flour and water'],
      ['dough/kneading', 'Kneading'],
      ['oven/shaping', 'Shaping'],
    ],
    gated: {
      path: 'oven/scoring',
      title: 'Scoring',
      secret: 'Score the loaf at a shallow angle in one quick stroke.',
      preview: 'Preview as member',
    },
  },
  '/es': {
    slug: 'pan-casero',
    title: 'Pan en casa',
    eyebrow: '4 partes · 39 min',
    chapters: ['La masa', 'El horno'],
    first: 'dough/harina',
    lessons: [
      ['dough/harina', 'Harina y agua'],
      ['dough/amasado', 'Amasado'],
      ['oven/formado', 'Formado'],
    ],
    gated: {
      path: 'oven/cortes',
      title: 'Greñado',
      secret: 'Greña la hogaza en ángulo bajo con un solo corte rápido.',
      preview: 'Ver como miembro',
    },
  },
} as const;

const seriesNav = (page: Page) => page.locator('[data-series-navigation]').first();

async function expectToggle(page: Page) {
  const nav = seriesNav(page);
  await expect(nav).toHaveAttribute('data-series-navigation-ready', '');
  const toggle = nav.locator('[data-series-navigation-toggle]');
  const panel = nav.locator('[data-series-navigation-panel]');
  await expect(panel).toHaveAttribute('hidden', '');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();
  await toggle.click();
  await expect(panel).toBeHidden();
}

for (const base of localePaths) {
  const course = COURSE[base as keyof typeof COURSE];
  const list = `${prefixOf(base)}/demos/academy/courses`;
  const courseUrl = `${list}/${course.slug}`;

  for (const href of [`${prefixOf(base)}/demos/academy`, list]) {
    test(`${href} renders one h1 inside the academy theme`, async ({ page }) => {
      await page.goto(href);
      await expect(page.locator('html')).toHaveAttribute('data-demo', 'academy');
      await expect.poll(() => page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
    });
  }

  test(`${list} lists every course with its part count and duration`, async ({ page }) => {
    await page.goto(list);
    const cards = page.locator('[data-collection-list] [data-entry-card]');
    await expect(cards).toHaveCount(3);
    const card = cards.filter({ hasText: course.title });
    await expect(card.locator('[data-entry-card-eyebrow]')).toContainText(course.eyebrow);
    await expect(card.locator('[data-entry-card-link]')).toHaveAttribute('href', courseUrl);
  });

  test.describe(`course page ${courseUrl} on desktop`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('the list links to the course, which lists chapters and starts at lesson one', async ({
      page,
    }) => {
      await page.goto(list);
      await page.locator('[data-entry-card-link]', { hasText: course.title }).click();
      await expect(page).toHaveURL(new RegExp(`${courseUrl}$`));
      const nav = seriesNav(page);
      await expect(nav).toHaveAttribute('data-series-navigation-ready', '');
      const panel = nav.locator('[data-series-navigation-panel]');
      for (const chapter of course.chapters) await expect(panel).toContainText(chapter);
      await expect(page.locator('[data-series-start] a')).toHaveAttribute(
        'href',
        `${courseUrl}/${course.first}`
      );
    });
  });

  test.describe(`course page ${courseUrl} at 390px`, () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test('the series navigation toggle opens and closes the panel', async ({ page }) => {
      await page.goto(courseUrl);
      await expectToggle(page);
    });
  });

  test.describe(`lesson flow in ${base}`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('list → course → first lesson → next → next across the chapter boundary', async ({
      page,
    }) => {
      await page.goto(list);
      await page.locator('[data-entry-card-link]', { hasText: course.title }).click();
      await page.locator('[data-series-start] a').click();
      for (const [index, [path, title]] of course.lessons.entries()) {
        await expect(page).toHaveURL(new RegExp(`${courseUrl}/${path}$`));
        const nav = seriesNav(page);
        await expect(nav).toHaveAttribute('data-series-navigation-ready', '');
        await expect(
          nav.locator('[data-series-navigation-panel] a[aria-current="page"]')
        ).toContainText(title);
        await expect(
          page.getByRole('heading', { level: 1, name: title, exact: true })
        ).toBeVisible();
        await expect(page.locator('[data-pager]')).toHaveCount(1);
        await expect(page.locator('[data-part-series]')).toHaveAttribute('href', courseUrl);
        if (index < course.lessons.length - 1) {
          await page.locator('[data-pager] [data-pager-link="next"]').click();
        }
      }
    });
  });

  test.describe(`lesson sidebar at 390px in ${base}`, () => {
    test.use({ viewport: { width: 390, height: 800 } });

    test('the toggle opens and closes the lesson navigation', async ({ page }) => {
      await page.goto(`${courseUrl}/${course.lessons[0][0]}`);
      await expectToggle(page);
    });
  });

  test.describe(`gated lesson in ${base}`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });
    const gatedUrl = `${courseUrl}/${course.gated.path}`;

    test('shows the members panel, and neither body nor video', async ({ page }) => {
      await page.goto(gatedUrl);
      await expect(
        page.getByRole('heading', { level: 1, name: course.gated.title, exact: true })
      ).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.querySelectorAll('h1').length)).toBe(1);
      await expect(page.locator('[data-callout]')).toBeVisible();
      await expect(page.locator('[data-entry-body]')).toHaveCount(0);
      await expect(page.locator('[data-video-provider]')).toHaveCount(0);
      await expect(page.locator('[data-entry-layout-toc]')).toHaveCount(0);
      await expect(page.locator('[data-pager]')).toHaveCount(1);
      await expect(page.locator('[data-part-series]')).toHaveAttribute('href', courseUrl);
      const nav = seriesNav(page);
      await expect(nav).toHaveAttribute('data-series-navigation-ready', '');
      await expect(
        nav.locator('[data-series-navigation-panel] a[aria-current="page"]')
      ).toContainText(course.gated.title);
    });

    test('never ships the body in the HTML', async ({ request }) => {
      const response = await request.get(gatedUrl);
      expect(response.status()).toBe(200);
      expect(await response.text()).not.toContain(course.gated.secret);
    });

    test('the preview button unlocks the lesson', async ({ page }) => {
      await page.goto(gatedUrl);
      await page.getByRole('link', { name: course.gated.preview }).click();
      await expect(page).toHaveURL(new RegExp(`${gatedUrl}\\?access=demo$`));
      await expect(page.locator('[data-entry-body]')).toContainText(course.gated.secret);
      await expect(page.locator('[data-video-provider]')).toHaveCount(1);
      await expect(page.locator('[data-callout]')).toHaveCount(0);
    });

    test('an unknown lesson is a 404', async ({ request }) => {
      expect((await request.get(`${courseUrl}/oven/nope`)).status()).toBe(404);
    });
  });
}
