import { I18N } from 'site-config';
import type { ButtonProps } from '@alfadormx/blocks/types/button';
import type { CollectionListProps } from '@alfadormx/blocks/types/collectionlist';
import type { HeadlineProps } from '@alfadormx/blocks/types/headline';
import type { NavigationTreeItem } from '@alfadormx/blocks/types/navigationtree';
import { collectionUrl } from '@alfadormx/blocks/collections';

type Language = (typeof I18N.languages)[number];
type AcademyCopy = AstroBlocks.CopyRegistry['academy'];

/** Small spaced capitals, the label style of every button. */
const CAPS = 'uppercase tracking-[0.15em] text-xs font-semibold';

/** Square brown outline button for secondary actions. */
export const OUTLINE: ButtonProps = {
  variant: 'outline',
  intent: 'neutral',
  shape: 'square',
  class: `${CAPS} border border-normal text-normal px-6 py-3 hover:bg-normal hover:text-background`,
};

/** Square honey button for the one main action of a section. */
export const HONEY: ButtonProps = {
  variant: 'solid',
  intent: 'primary',
  shape: 'square',
  class: `${CAPS} px-6 py-3`,
};

/** Bare capitals with a trailing arrow, beside a main button. */
export const TEXT_LINK: ButtonProps = {
  variant: 'link',
  intent: 'neutral',
  icon: { name: 'heroicons:arrow-right' },
  iconPosition: 'right',
  class: `${CAPS} text-muted no-underline hover:text-normal`,
};

/** Left-aligned serif section title with a muted lead. */
export const SECTION_HEADLINE: HeadlineProps = {
  align: 'left',
  class: 'my-0 space-y-4',
  titleClass: 'font-title text-4xl md:text-5xl font-semibold tracking-tight leading-tight mb-0',
  subtitleClass: 'text-base text-muted max-w-xl',
};

/** White course cards with a hairline border on the cream band. */
export const COURSE_CARD: CollectionListProps['defaultSeriesCardConfig'] = {
  class: 'bg-background border border-border rounded-none overflow-hidden',
  image: { widths: [400, 800], sizes: '(min-width: 1024px) 33vw, 100vw' },
  eyebrowClass: 'text-muted text-xs uppercase tracking-[0.15em]',
  headline: { titleClass: 'font-title text-2xl font-semibold leading-snug mb-0' },
};

/** Serif body headings and a quiet Toc title, shared by course and lesson pages. */
export const ENTRY = {
  bodyClass: 'prose-headings:font-title prose-headings:font-semibold prose-headings:tracking-tight',
  toc: { headline: { titleClass: 'font-title text-lg font-semibold mb-0' } },
};

/** White sheet holding a course or lesson on the cream page. */
export const SHEET = 'bg-background border border-border px-4 py-8 md:px-10 md:py-12';

export function academyHome(langCode: string): string {
  const lang = I18N.languages.find((l: Language) => l.code === langCode);
  const prefix = lang && lang.basePath !== '/' ? lang.basePath : '';
  return `${prefix}/demos/academy`;
}

const trim = (path: string) => path.replace(/\/$/, '');

export function academyNav(
  langCode: string,
  currentPath: string,
  nav: AcademyCopy['nav']
): NavigationTreeItem[] {
  const courses = collectionUrl('courses', langCode);
  const current = trim(currentPath);
  const active = current === trim(courses) || current.startsWith(`${trim(courses)}/`);
  return [
    active
      ? { label: nav.courses, href: courses, 'aria-current': 'page' as const }
      : { label: nav.courses, href: courses },
    { label: nav.about, href: `${academyHome(langCode)}#about` },
  ];
}
