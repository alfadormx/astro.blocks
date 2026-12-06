import type { SeriesIndex } from '@alfadormx/blocks/types/series';

// A hash link is never the current page, so the current part takes the page's own path.
export const courseIndex = (currentHref: string): SeriesIndex => ({
  partCount: 4,
  duration: 2880,
  chapters: [
    {
      key: 'basics',
      title: 'Basics',
      duration: 900,
      parts: [
        {
          key: 'intro',
          href: '#intro',
          title: 'Introduction',
          duration: 240,
          position: 1,
          current: false,
        },
        {
          key: 'setup',
          href: currentHref,
          title: 'Setup',
          duration: 660,
          position: 2,
          current: true,
        },
      ],
    },
    {
      key: 'advanced',
      title: 'Advanced',
      duration: 1980,
      parts: [
        {
          key: 'links',
          href: '#links',
          title: 'Link building',
          duration: 1080,
          position: 3,
          current: false,
        },
        {
          key: 'audit',
          href: '#audit',
          title: 'Site audit',
          duration: 900,
          position: 4,
          current: false,
        },
      ],
    },
  ],
});
