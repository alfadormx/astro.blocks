# Online academy

Crumb School is a fictional baking school, and its site is one of the demo sites built only from this library. It sells three short courses (bread, cut-out cookies and fruit tarts), each split into chapters of short lessons. The first lessons of every course are free and static; the last one is for members and renders on demand. Courses and lessons are two Markdown collections, so adding a lesson is adding a file. This guide walks the home page from top to bottom, then the course list, a course, a free lesson and the members-only lesson, and pulls each section apart into the blocks it is made of. Open the live demo beside it as you read.

<!-- mdx
import ItemsGrid from '@alfadormx/blocks/composite/ItemsGrid.astro';
import CodeBlock from '@alfadormx/blocks/primitives/CodeBlock.astro';

<ItemsGrid
  columns={2}
  gap="tight"
  class="mb-12"
  defaultItemConfig={{
    orientation: 'horizontal',
    class: 'h-full',
    contentClass: 'w-full h-full',
    actionsClass: 'mt-0 md:mt-0 h-full',
    defaultActionConfig: {
      variant: 'outline',
      intent: 'neutral',
      width: 'full',
      class: 'h-full items-start justify-start text-left font-normal',
      labelClass: 'text-normal',
      subtitleClass: 'text-sm text-muted',
    },
  }}
  items={[
    {
      actions: [
        {
          label: 'Online academy',
          subtitle:
            'A course list, chaptered course pages, free lessons and a gated lesson rendered on demand.',
          href: '/demos/preview/academy',
          target: '_blank',
          image: {
            src: '~/assets/images/demos/academy/hero.jpg',
            alt: '',
            width: 480,
            height: 270,
            layout: 'cover',
          },
          imageSize: 'aspect-video w-full object-cover rounded',
        },
      ],
    },
  ]}
/>
-->

## The big picture

The site has a home page, a course list, one page per course and one page per lesson, in English and Spanish. Every page shares one layout with a light sticky header and a quiet footer. Its look is a home kitchen: a white page with cream bands, warm brown type, Fraunces headings over Montserrat, square brown outline buttons and one honey button per section. Course and lesson pages sit in a white sheet on the cream page.

### Courses and lessons as collections

A course is a `series` entry and a lesson is a `part` entry that names its series. Both are declared by preset in `config.yaml`, and the course route decides every URL below it: `/demos/academy/courses/<course>/<chapter>/<lesson>`. [Series and parts](/documentation/guides/Collections#series-and-parts) explains both presets.

<!-- mdx
<CodeBlock
  code={`collections:
  courses: { preset: series, route: /demos/academy/courses }
  lessons: { preset: part, series: courses }`}
  lang="yaml"
  title="src/config.yaml"
/>
-->

Whether a course is popular and whether a lesson is free are the site's own fields, added with `extend` in `src/content.config.ts`. The part preset already has `duration` and `video`.

<!-- mdx
<CodeBlock
  code={[
    "import { z } from 'astro/zod';",
    "import { defineBlocksCollections } from '@alfadormx/blocks/content';",
    '',
    'export const collections = defineBlocksCollections({',
    '  extend: {',
    '    courses: z.object({ popular: z.boolean().default(false) }),',
    '    lessons: z.object({ free: z.boolean().default(false) }),',
    '  },',
    '});',
  ].join('\n')}
  lang="ts"
  title="src/content.config.ts"
/>
-->

Each course lists its `chapters`, and its lessons sit in one folder per chapter, such as `src/content/lessons/en/bread-basics/02-oven/02-scoring.md`. The Spanish files translate the titles and set a `slug`; the folders stay the same, so the chapter segment of a URL is the same in both languages.

### Things that are shared by every page

- **Theme by tokens.** `_theme.css` overrides semantic tokens on `[data-demo='academy']`: a white `background`, a cream `surface`, warm brown `normal` and `muted`, a honey `primary` and a dark brown `tertiary`. Fraunces sets the headings and Montserrat the body. The dark theme mixes the same browns with black, and keeps `tertiary` dark because the demo preview bar uses it. Read [Colors](/documentation/base/Colors) for the token names.
- **Shared prop objects.** `_site.ts` exports `OUTLINE` (the square brown outline [Button](/documentation/primitives/Button)), `HONEY` (the square honey one), `TEXT_LINK`, `SECTION_HEADLINE`, `COURSE_CARD` (the white hairline course card), `ENTRY` (serif headings in course and lesson bodies, a quiet Toc title) and `SHEET` (the white sheet class string), plus the navigation.
- **Copy by language.** Every word outside the collections lives in `src/copy/academy/en.yaml` and `es.yaml`, read with `useCopy(Astro, 'academy')`.
- **Invented content.** The school, its teacher, its students and its reviews are placeholders; the photos come from Pexels and the lesson video is a stand-in.

## The home page, from top to bottom

### 1. Header and menu

![The header, pulled apart into its layers](images/01-header.svg)

**What you see:** a cream bar that stays at the top, with the serif brand name, two links, a theme toggle and a "Join today" outline button. On phones the links fold into a menu that slides in from the right.

**Built from:** [Header](/documentation/composite/Header) with `isSticky` and a `bg-surface/95 backdrop-blur` background. The text logo takes `order-first` so it sits before `leftNavigationTreeHorizontal`. `rightButtons` holds the `OUTLINE` join button and a burger that opens a [Modal](/documentation/layout/Modal) with a [NavigationTree](/documentation/composite/NavigationTree). "All courses" carries `aria-current` on every course and lesson page.

### 2. Hero

![The hero, pulled apart into its layers](images/02-hero.svg)

**What you see:** on the cream band, a short honey rule, a large serif promise, one sentence, a honey "Start for free" button and a "View courses" text link; on the right, a tall photo of hands kneading dough.

**Built from:** [Hero](/documentation/composite/Hero) with `layout="split"`. The honey rule is the headline's own `before:` pseudo-element, set in `headline.class`, so no extra element is needed. The actions are `HONEY` and `TEXT_LINK`, both pointing at the course list.

### 3. About the teacher

![The about section, pulled apart into its layers](images/03-about.svg)

**What you see:** on white, a photo of a baker at the table, then "Baking is a skill, not a gift", a bold lead, a muted paragraph and a "See the courses" outline button.

**Built from:** [Content](/documentation/composite/Content) with `imagePosition="left"` and a loose `twoColumnContainer`. Its slot holds a Headline with `anchorId="about"`, which the header's About link jumps to, two paragraphs and an `OUTLINE` Button.

### 4. Popular courses

![The popular courses, pulled apart into their layers](images/04-courses.svg)

**What you see:** on the cream band, a heading with a "View all courses" button beside it, then the three courses as white cards: a photo, the part count and total time, a Popular badge on the bread course, the title, a line and "View course".

**Built from:** a Container holding a Headline, a Button and a [CollectionList](/documentation/composite/CollectionList). The entries come from `getFeatured('courses', 3, langCode, { card })`; for a series collection the list draws a [SeriesCard](/documentation/composite/SeriesCard) per course and computes the parts and minutes from the lessons. The `card` mapper adds a [Badge](/documentation/primitives/Badge) when `popular` is set, and `defaultSeriesCardConfig` spreads `COURSE_CARD` for the hairline white card.

### 5. Why it works

![The three features, pulled apart into their layers](images/05-features.svg)

**What you see:** three short promises in a row between two brown rules: small steps, home ovens, watch then bake.

**Built from:** [ItemsGrid](/documentation/composite/ItemsGrid) with `columns={3}` and `border-y`, inside the same cream Container. The items have no icons; `defaultItemConfig` sets the serif title and small muted text.

### 6. Reviews

![The reviews, pulled apart into their layers](images/06-reviews.svg)

**What you see:** "What students say about the courses" over four short quotes in two columns, each with a honey quote mark and a name, with no cards around them.

**Built from:** [Testimonials](/documentation/composite/Testimonials) with `columns={2}`, still inside the cream Container. `defaultTestimonialConfig` removes the card (`bg-transparent border-0 shadow-none p-0`) and sets the quote and author text, so the quote mark is the block's own.

### 7. Call to action

![The call to action, pulled apart into its layers](images/07-cta.svg)

**What you see:** on white, a small "Courses" tagline, "Ready to bake your first loaf?" and one outline "Start for free" button, all centred.

**Built from:** [CallToAction](/documentation/composite/CallToAction) with `surface="plain"`, so it draws no card, a centred headline with a serif tagline, and one `OUTLINE` action.

### 8. Newsletter

![The newsletter form, pulled apart into its layers](images/08-newsletter.svg)

**What you see:** below a hairline, "One new recipe every month", one email field and a honey "Subscribe" button.

**Built from:** [ContactForm](/documentation/composite/ContactForm) with a single `email` field, a `mailto` action and a `HONEY` `submitButton`. A form block with one field is a newsletter sign-up.

### 9. Footer

![The footer, pulled apart into its layers](images/09-footer.svg)

**What you see:** the brand name, the two navigation links, one line about the school, a credit line, Instagram and YouTube icons and the language switch.

**Built from:** [Footer](/documentation/composite/Footer) reusing the header's text logo, the navigation as `secondaryButtons` styled as links, a `disclaimer`, two `socialButtons`, `languageToggle={{}}` and a `footnote`.

## The course pages

### 10. Course list

![The course list, pulled apart into its layers](images/10-course-list.svg)

**What you see:** "All courses" on the cream band and every course as the same white card as on the home page, with paging when there are more.

**Built from:** a Container with an `h1` Headline and a paginated CollectionList. `collectionPages('courses')` builds the pages and `renderList` returns the entries, with the same `card` mapper and `COURSE_CARD` as the home page.

### 11. Course page

![A course page, pulled apart into its layers](images/11-course.svg)

**What you see:** in a white sheet, the chapters and their lessons with durations on the left; in the middle the cover with a Popular badge, the title, a line, three facts (parts, duration, access), a full-width honey Start button and the course description; on the right, "On this page".

**Built from:** [SeriesLayout](/documentation/composite/SeriesLayout), spread from `renderSeries`, whose `layout` carries the cover, the [SeriesNavigation](/documentation/composite/SeriesNavigation) of chapters, the Parts and Duration facts and the Start link to the first lesson. The page adds `badge`, one fact of its own (`facts`), and `startButton={{ ...HONEY, width: 'full' }}`. The body is the course's Markdown, and the [Toc](/documentation/composite/Toc) lists its headings.

### 12. Free lesson

![A free lesson, pulled apart into its layers](images/12-lesson.svg)

**What you see:** the same chapter list with the current lesson in honey; the lesson title, a line, a link back to the course with the duration, the video, the lesson text and a "Next" link; "On this page" on the right.

**Built from:** [PartLayout](/documentation/composite/PartLayout), spread from `renderPart`. Free lessons are static: `partPaths('lessons', { filter: (p) => p.data.free })` builds a path only for lessons with `free: true`. `layout` carries the series link, the navigation with the current lesson marked, the headings and the `video` from the front matter. `topPager={false}` keeps only the [Pager](/documentation/composite/Pager) below the body.

### 13. Members-only lesson

![The members-only lesson, pulled apart into its layers](images/13-locked.svg)

**What you see:** the same page for the last lesson of a course, but instead of the video and the text, a "Members only" notice, a honey "Preview as member" button and a link to the previous lesson.

**Built from:** the same PartLayout in an on-demand page, `courses/[...path].astro` with `export const prerender = false`, which catches every lesson the static page did not build and renders it per request on the Vercel adapter. `findPart` answers an unknown lesson with nothing, and the page returns a 404. The demo's gate is a query parameter, `?access=demo`; a real site checks a session instead. When locked, the page passes a [Callout](/documentation/primitives/Callout) and a Button in PartLayout's `locked` slot and never passes the lesson body, so the text is not in the HTML; the video and the Toc go with it. The panel is a small component, `LockedLesson.astro`, that takes `langCode`, because `useCopy` reads it from props and an on-demand page has none.

## Blocks this site could add

### Pricing

![A pricing block, with one plan pulled forward](images/idea-pricing.svg)

"Join today" could lead to a [Pricing](/documentation/composite/Pricing) block: a free plan with the first lessons and a membership with every lesson, side by side.

### Accordion

![An accordion, with one answer pulled forward](images/idea-accordion.svg)

Course questions (which flour, which oven, how long the access lasts) would fold into an [Accordion](/documentation/primitives/Accordion) at the end of each course page, one answer open at a time.

## Where to read next

- [Collections](/documentation/guides/Collections#series-and-parts) covers series, parts, their URLs and the gated pattern.
- [SeriesLayout](/documentation/composite/SeriesLayout) and [PartLayout](/documentation/composite/PartLayout) list every prop the pages above leave at their default.
- [SaaS landing](/documentation/demos/Saas), [Portfolio](/documentation/demos/Portfolio), [Local business](/documentation/demos/Local) and [Jewellery store](/documentation/demos/Jewellery) show the same blocks with different themes.
