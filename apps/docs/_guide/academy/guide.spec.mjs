const HONEY = '#FFC943';
const CREAM = '#FBF5F1';

export const defs = () => `
<linearGradient id="kitchen" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#C9B8A6"/><stop offset="1" stop-color="#6B4A33"/>
</linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#A86A32"/><stop offset="1" stop-color="#4A2A14"/>
</linearGradient>
<linearGradient id="table" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#E7C9A3"/><stop offset="1" stop-color="#8C5E3A"/>
</linearGradient>
<linearGradient id="tart" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#F2DEC4"/><stop offset="1" stop-color="#C2905E"/>
</linearGradient>
<radialGradient id="dough" cx="0.4" cy="0.35" r="0.7">
  <stop offset="0" stop-color="#FFF6E8"/><stop offset="1" stop-color="#D9B98F"/>
</radialGradient>
<linearGradient id="video" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#2D4A63"/><stop offset="1" stop-color="#0F1E2C"/>
</linearGradient>`;

export default function build(kit) {
  const { P, txt, bars, base, glass, exploded, idea, icon } = kit;
  const WHITE = P.background;

  const serif = (x, y, s, o = {}) =>
    txt(x, y, s, { font: 'title', anchor: 'start', weight: 600, ...o });
  const caps = (x, y, s, o = {}) =>
    txt(x, y, s.toUpperCase(), {
      size: 4.6,
      anchor: 'start',
      ls: 1.2,
      weight: 600,
      fill: P.ink,
      ...o,
    });
  const text = (x, y, s, o = {}) => txt(x, y, s, { size: 6, anchor: 'start', ...o });

  const button = (x, y, w, h, l, { honey = false } = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${honey ? HONEY : WHITE}" stroke="${honey ? HONEY : P.ink}"/>` +
    caps(x + w / 2, y + h / 2 + 1.7, l, { anchor: 'middle' });

  const loaf = (cx, cy, r) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" fill="url(#dough)"/>` +
    `<path d="M${cx - r * 0.35} ${cy - r * 0.4} q${r * 0.1} ${r * 0.4} 0 ${r * 0.8} M${cx + r * 0.15} ${cy - r * 0.45} q${r * 0.1} ${r * 0.45} 0 ${r * 0.9}" stroke="#A9672E" stroke-width="${r * 0.08}" fill="none"/>`;

  const photo = (x, y, w, h, grad, r = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${grad})"/>` +
    loaf(x + w / 2, y + h * 0.6, Math.min(w, h) * 0.24);

  const quote = (x, y) =>
    txt(x, y, '“', { size: 22, anchor: 'start', fill: '#E0A21A', font: 'title' });

  const sun = icon(
    (x, y) =>
      `<circle cx="${x}" cy="${y}" r="2.5"/><path d="M${x} ${y - 5.5} v1.5 M${x} ${y + 4} v1.5 M${x - 5.5} ${y} h1.5 M${x + 4} ${y} h1.5"/>`
  );
  const burger = icon(
    (x, y) => `<path d="M${x - 5} ${y - 3} h10 M${x - 5} ${y} h10 M${x - 5} ${y + 3} h10"/>`
  );
  const play = icon(
    (x, y) =>
      `<circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 2} ${y - 3.5} l5.5 3.5 l-5.5 3.5 z"/>`
  );
  const lock = icon(
    (x, y) =>
      `<rect x="${x - 4}" y="${y - 1}" width="8" height="6" rx="1"/><path d="M${x - 2.5} ${y - 1} v-2 a2.5 2.5 0 0 1 5 0 v2"/>`
  );
  const back = icon((x, y) => `<path d="M${x + 4} ${y} h-8 M${x - 1} ${y - 3} l-3 3 l3 3"/>`);
  const next = icon((x, y) => `<path d="M${x - 4} ${y} h8 M${x + 1} ${y - 3} l3 3 l-3 3"/>`);
  const chevron = icon(
    (x, y) => `<path d="M${x} ${y - 3.5} v6 M${x - 2.5} ${y} l2.5 2.5 l2.5 -2.5"/>`
  );

  const card = (x, y, w, h, grad, title, meta, popular = false) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${WHITE}" stroke="${P.line}"/>` +
    photo(x, y, w, h * 0.45, grad) +
    caps(x + 6, y + h * 0.45 + 10, meta, { fill: P.muted, size: 4 }) +
    (popular
      ? `<rect x="${x + w - 30}" y="${y + h * 0.45 + 5}" width="24" height="7" rx="3.5" fill="${HONEY}"/>` +
        txt(x + w - 18, y + h * 0.45 + 10, 'Popular', { size: 4, weight: 600 })
      : '') +
    serif(x + 6, y + h * 0.45 + 22, title, { size: 8 }) +
    bars([[x + 6, y + h * 0.45 + 27, w - 20, 2.5]], P.muted, 0.6) +
    text(x + 6, y + h - 6, 'View course →', { size: 4.6, weight: 600 });

  const COURSES = [
    ['wood', 'Bread at home', '4 parts · 39 min', true],
    ['table', 'Cut-out cookies', '4 parts · 36 min', false],
    ['tart', 'Fruit tarts', '2 parts · 19 min', false],
  ];

  const LESSONS = [
    ['The dough', null],
    ['Flour and water', '7 min'],
    ['Kneading', '9 min'],
    ['The oven', null],
    ['Shaping', '10 min'],
    ['Scoring', '13 min'],
  ];
  const navigation = (current) =>
    `<rect x="12" y="12" width="72" height="88" fill="${CREAM}"/>` +
    LESSONS.map(([t, d], i) => {
      const y = 22 + i * 14;
      if (!d) return text(22, y, t, { size: 5.2 }) + chevron(16, y - 2, P.ink);
      const on = t === current;
      return (
        (on ? `<rect x="16" y="${y - 7}" width="68" height="11" fill="${HONEY}"/>` : '') +
        text(20, y, t, { size: 5, weight: on ? 600 : 400 }) +
        text(80, y - 1, d, { size: 3.6, anchor: 'end', fill: P.muted })
      );
    }).join('');
  const toc = (items) =>
    serif(256, 26, 'On this page', { size: 6.5 }) +
    items.map((t, i) => text(256, 42 + i * 9, t, { size: 4.6, fill: P.muted })).join('');
  const sheet = base(
    CREAM,
    P.line,
    `<rect x="6" y="6" width="308" height="178" fill="${WHITE}" stroke="${P.line}"/>`
  );
  const lessonHead = (title, line, minutes) =>
    serif(96, 26, title, { size: 15 }) +
    text(96, 38, line, { size: 6, fill: P.muted }) +
    back(100, 50, P.ink) +
    text(108, 52, 'Bread at home', { size: 5.2 }) +
    text(150, 52, minutes, { size: 4.4, fill: P.muted });

  const NAV = ['All courses', 'About'];

  const SECTIONS = {
    '01-header.svg': {
      title: 'The header, pulled apart into its layers',
      H: 50,
      layers: [
        {
          title: 'Cream sticky bar',
          note: 'isSticky, bg-surface/95',
          draw: base(CREAM, P.line),
        },
        {
          title: 'Brand and links',
          note: 'logo order-first + left nav',
          draw: glass(
            serif(16, 30, 'Crumb School', { size: 12 }) +
              NAV.map((n, i) => text(100 + i * 46, 29, n, { size: 6 })).join('')
          ),
        },
        {
          title: 'Toggle and join',
          note: 'themeToggle + rightButtons',
          draw: glass(sun(238, 26, P.ink) + button(252, 16, 56, 18, 'Join today')),
        },
        {
          title: 'Phone menu',
          note: 'burger opens a right Modal',
          draw: glass(
            `<rect x="210" y="0" width="110" height="50" fill="${WHITE}" stroke="${P.line}"/>` +
              NAV.map((n, i) => text(222, 18 + i * 12, n, { size: 7 })).join('') +
              burger(196, 25, P.ink)
          ),
        },
      ],
    },
    '02-hero.svg': {
      title: 'The hero, pulled apart into its layers',
      H: 170,
      layers: [
        {
          title: 'Cream band',
          note: 'container class bg-surface',
          draw: base(CREAM, P.line),
        },
        {
          title: 'Kneading photo',
          note: 'layout="split", image right',
          draw: glass(photo(196, 16, 108, 138, 'kitchen', 4)),
        },
        {
          title: 'Rule and headline',
          note: 'before: rule, serif title',
          draw: glass(
            `<rect x="16" y="40" width="16" height="2" fill="${HONEY}"/>` +
              serif(16, 62, 'Bake bread, cookies', { size: 17 }) +
              serif(16, 82, 'and tarts at home.', { size: 17 }) +
              bars(
                [
                  [16, 96, 150, 3],
                  [16, 103, 120, 3],
                ],
                P.muted,
                0.6
              )
          ),
        },
        {
          title: 'Honey button + link',
          note: 'HONEY and TEXT_LINK',
          draw: glass(
            button(16, 120, 56, 14, 'Start for free', { honey: true }) +
              caps(84, 129, 'View courses →', { fill: P.muted })
          ),
        },
      ],
    },
    '03-about.svg': {
      title: 'The about section, pulled apart into its layers',
      H: 140,
      layers: [
        { title: 'White band', note: 'Content block', draw: base(WHITE, P.line) },
        {
          title: 'Baker photo',
          note: 'imagePosition="left"',
          draw: glass(photo(16, 12, 112, 116, 'table', 4)),
        },
        {
          title: 'Headline and text',
          note: 'anchorId="about", slot',
          draw: glass(
            serif(160, 44, 'Baking is a skill,', { size: 12 }) +
              serif(160, 58, 'not a gift', { size: 12 }) +
              bars([[160, 68, 140, 3]], P.ink, 0.8) +
              bars(
                [
                  [160, 78, 140, 3],
                  [160, 85, 128, 3],
                ],
                P.muted,
                0.5
              )
          ),
        },
        {
          title: 'See the courses',
          note: 'OUTLINE Button',
          draw: glass(button(160, 98, 60, 14, 'See the courses')),
        },
      ],
    },
    '04-courses.svg': {
      title: 'The popular courses, pulled apart into their layers',
      H: 150,
      layers: [
        {
          title: 'Cream Container',
          note: 'bg-surface',
          draw: base(CREAM, P.line),
        },
        {
          title: 'Heading + View all',
          note: 'SECTION_HEADLINE, OUTLINE',
          draw: glass(
            serif(16, 26, 'Popular courses', { size: 14 }) +
              bars([[16, 34, 150, 3]], P.muted, 0.6) +
              button(244, 22, 60, 13, 'View all courses')
          ),
        },
        {
          title: 'SeriesCards',
          note: 'CollectionList, COURSE_CARD',
          draw: glass(
            COURSES.map(([g, t, m, p], i) => card(16 + i * 99, 48, 90, 94, g, t, m, p)).join('')
          ),
        },
        {
          title: 'Popular badge',
          note: 'card mapper, data.popular',
          draw: glass(
            `<rect x="76" y="95" width="24" height="7" rx="3.5" fill="${HONEY}"/>` +
              txt(88, 100, 'Popular', { size: 4, weight: 600 })
          ),
        },
      ],
    },
    '05-features.svg': {
      title: 'The three features, pulled apart into their layers',
      H: 80,
      layers: [
        { title: 'Cream Container', note: 'same band as the cards', draw: base(CREAM, P.line) },
        {
          title: 'Two brown rules',
          note: 'ItemsGrid border-y',
          draw: glass(
            `<line x1="16" x2="304" y1="12" y2="12" stroke="${P.faint}"/><line x1="16" x2="304" y1="68" y2="68" stroke="${P.faint}"/>`
          ),
        },
        {
          title: 'Three items',
          note: 'columns={3}, no icons',
          draw: glass(
            ['Small, clear steps', 'Made for home ovens', 'Watch, then bake']
              .map(
                (t, i) =>
                  serif(16 + i * 98, 32, t, { size: 7.5 }) +
                  bars(
                    [
                      [16 + i * 98, 40, 84, 2.5],
                      [16 + i * 98, 46, 64, 2.5],
                    ],
                    P.muted,
                    0.5
                  )
              )
              .join('')
          ),
        },
      ],
    },
    '06-reviews.svg': {
      title: 'The reviews, pulled apart into their layers',
      H: 130,
      layers: [
        {
          title: 'Centred heading',
          note: 'Testimonials headline',
          draw: base(
            CREAM,
            P.line,
            serif(160, 26, 'What students say', { size: 13, anchor: 'middle' })
          ),
        },
        {
          title: 'Quote marks',
          note: 'the block’s own, honey',
          draw: glass(
            [0, 1, 2, 3].map((i) => quote(36 + (i % 2) * 140, 52 + Math.floor(i / 2) * 40)).join('')
          ),
        },
        {
          title: 'Quotes, no cards',
          note: 'defaultTestimonialConfig',
          draw: glass(
            ['Ana Ruiz', 'Tom Becker', 'Léa Martin', 'Sam Okafor']
              .map((n, i) => {
                const x = 36 + (i % 2) * 140;
                const y = 60 + Math.floor(i / 2) * 40;
                return (
                  bars(
                    [
                      [x, y, 110, 2.5],
                      [x, y + 6, 80, 2.5],
                    ],
                    P.ink,
                    0.7
                  ) + text(x, y + 18, n, { size: 5.2, fill: P.muted, weight: 500 })
                );
              })
              .join('')
          ),
        },
      ],
    },
    '07-cta.svg': {
      title: 'The call to action, pulled apart into its layers',
      H: 90,
      layers: [
        { title: 'White, no card', note: 'surface="plain"', draw: base(WHITE, P.line) },
        {
          title: 'Centred headline',
          note: 'serif tagline and title',
          draw: glass(
            serif(160, 28, 'Courses', { size: 5.5, anchor: 'middle' }) +
              serif(160, 48, 'Ready to bake your first loaf?', { size: 14, anchor: 'middle' })
          ),
        },
        {
          title: 'Start for free',
          note: 'one OUTLINE action',
          draw: glass(button(130, 60, 60, 14, 'Start for free')),
        },
      ],
    },
    '08-newsletter.svg': {
      title: 'The newsletter form, pulled apart into its layers',
      H: 100,
      layers: [
        {
          title: 'Top hairline',
          note: 'container border-t',
          draw: base(WHITE, P.line, `<line x1="0" x2="320" y1="1" y2="1" stroke="${P.line}"/>`),
        },
        {
          title: 'Tagline and title',
          note: 'ContactForm headline',
          draw: glass(
            serif(16, 24, 'Stay in the know', { size: 5.5 }) +
              serif(16, 40, 'One new recipe every month', { size: 12 })
          ),
        },
        {
          title: 'One email field',
          note: 'fields: [email], mailto',
          draw: glass(
            text(16, 56, 'Email address', { size: 5 }) +
              `<rect x="16" y="60" width="150" height="12" fill="${WHITE}" stroke="${P.line}"/>`
          ),
        },
        {
          title: 'Subscribe',
          note: 'HONEY submitButton',
          draw: glass(button(16, 80, 44, 12, 'Subscribe', { honey: true })),
        },
      ],
    },
    '09-footer.svg': {
      title: 'The footer, pulled apart into its layers',
      H: 80,
      layers: [
        {
          title: 'Footer',
          note: 'top hairline',
          draw: base(WHITE, P.line, `<line x1="0" x2="320" y1="1" y2="1" stroke="${P.line}"/>`),
        },
        {
          title: 'Brand and links',
          note: 'logo + secondaryButtons',
          draw: glass(
            serif(16, 20, 'Crumb School', { size: 10 }) +
              text(16, 31, 'All courses · About', { size: 5 })
          ),
        },
        {
          title: 'Line and credit',
          note: 'disclaimer + footnote',
          draw: glass(
            bars([[16, 44, 130, 2.5]], P.muted, 0.6) +
              text(16, 60, 'A fictional school. Photos from Pexels.', { size: 4.6, fill: P.muted })
          ),
        },
        {
          title: 'Socials and language',
          note: 'socialButtons, languageToggle',
          draw: glass(
            [0, 1]
              .map(
                (i) =>
                  `<rect x="${280 + i * 14}" y="54" width="8" height="8" rx="2" fill="none" stroke="${P.ink}"/>`
              )
              .join('') + text(160, 74, 'English   Español', { size: 5.5, anchor: 'middle' })
          ),
        },
      ],
    },
    '10-course-list.svg': {
      title: 'The course list, pulled apart into its layers',
      H: 150,
      layers: [
        {
          title: 'Cream Container',
          note: 'bg-surface, min-h-[70vh]',
          draw: base(CREAM, P.line),
        },
        {
          title: 'Page title',
          note: 'Headline as h1',
          draw: glass(
            serif(16, 28, 'All courses', { size: 15 }) + bars([[16, 36, 170, 3]], P.muted, 0.6)
          ),
        },
        {
          title: 'One card per course',
          note: 'renderList, COURSE_CARD',
          draw: glass(
            COURSES.map(([g, t, m, p], i) => card(16 + i * 99, 48, 90, 94, g, t, m, p)).join('')
          ),
        },
      ],
    },
    '11-course.svg': {
      title: 'A course page, pulled apart into its layers',
      H: 190,
      layers: [
        { title: 'White sheet', note: 'SHEET on a cream page', draw: sheet },
        {
          title: 'Chapters and lessons',
          note: 'SeriesNavigation',
          draw: glass(navigation('')),
        },
        {
          title: 'Cover, title, facts',
          note: 'layout + badge + facts',
          draw: glass(
            photo(96, 12, 148, 56, 'wood', 3) +
              `<rect x="100" y="16" width="22" height="7" rx="3.5" fill="${HONEY}"/>` +
              txt(111, 21, 'Popular', { size: 4, weight: 600 }) +
              serif(96, 84, 'Bread at home', { size: 13 }) +
              bars([[96, 92, 140, 3]], P.muted, 0.6) +
              [
                ['Parts', '4'],
                ['Duration', '39 min'],
                ['Access', 'First lessons free'],
              ]
                .map(
                  ([l, v], i) =>
                    text(96, 106 + i * 10, l, { size: 5 }) +
                    text(244, 106 + i * 10, v, { size: 5, anchor: 'end', weight: 600 }) +
                    `<line x1="96" x2="244" y1="${109 + i * 10}" y2="${109 + i * 10}" stroke="${P.line}"/>`
                )
                .join('')
          ),
        },
        {
          title: 'Start, body and Toc',
          note: 'startButton width full',
          draw: glass(
            button(96, 138, 148, 11, 'Start', { honey: true }) +
              serif(96, 162, 'What you’ll learn', { size: 7.5 }) +
              bars([[96, 168, 140, 2.5]], P.ink, 0.5) +
              toc(['What you’ll learn', 'Who it’s for'])
          ),
        },
      ],
    },
    '12-lesson.svg': {
      title: 'A free lesson, pulled apart into its layers',
      H: 190,
      layers: [
        { title: 'White sheet', note: 'SHEET on a cream page', draw: sheet },
        {
          title: 'Current lesson marked',
          note: 'SeriesNavigation in layout',
          draw: glass(navigation('Flour and water')),
        },
        {
          title: 'Title and back link',
          note: 'series link and duration',
          draw: glass(lessonHead('Flour and water', 'Choose a bread flour.', '7 min')),
        },
        {
          title: 'Video and body',
          note: 'video from front matter',
          draw: glass(
            `<rect x="96" y="60" width="148" height="72" fill="url(#video)"/>` +
              play(170, 96, '#FFFFFF') +
              serif(96, 146, 'Choosing flour', { size: 7.5 }) +
              bars([[96, 152, 140, 2.5]], P.ink, 0.5)
          ),
        },
        {
          title: 'Pager and Toc',
          note: 'topPager={false}',
          draw: glass(
            `<rect x="204" y="160" width="40" height="18" fill="${WHITE}" stroke="${P.line}"/>` +
              text(222, 167, 'Next', { size: 3.8, anchor: 'end', fill: P.muted }) +
              text(228, 174, 'Kneading', { size: 4.4, anchor: 'end', weight: 600 }) +
              next(236, 170, P.ink) +
              toc(['Choosing flour', 'Hydration'])
          ),
        },
      ],
    },
    '13-locked.svg': {
      title: 'The members-only lesson, pulled apart into its layers',
      H: 190,
      layers: [
        { title: 'On-demand page', note: 'prerender = false', draw: sheet },
        {
          title: 'Same head and list',
          note: 'PartLayout from renderPart',
          draw: glass(
            navigation('Scoring') + lessonHead('Scoring', 'Control where it opens.', '13 min')
          ),
        },
        {
          title: 'Members only',
          note: 'Callout in the locked slot',
          draw: glass(
            `<rect x="96" y="66" width="200" height="30" rx="3" fill="#FFF7E3" stroke="${HONEY}"/>` +
              `<rect x="96" y="66" width="2" height="30" fill="${HONEY}"/>` +
              lock(108, 78, P.ink) +
              text(118, 79, 'Members only', { size: 6, weight: 600 }) +
              text(118, 89, 'This lesson is part of the full course.', { size: 5 })
          ),
        },
        {
          title: 'Preview and pager',
          note: '?access=demo unlocks',
          draw: glass(
            button(96, 106, 70, 13, 'Preview as member', { honey: true }) +
              `<rect x="96" y="128" width="40" height="18" fill="${WHITE}" stroke="${P.line}"/>` +
              back(104, 137, P.ink) +
              text(112, 135, 'Previous', { size: 3.8, fill: P.muted }) +
              text(112, 142, 'Shaping', { size: 4.4, weight: 600 })
          ),
        },
      ],
    },
  };

  return {
    ...Object.fromEntries(Object.entries(SECTIONS).map(([name, cfg]) => [name, exploded(cfg)])),
    'idea-pricing.svg': idea({
      title: 'A pricing block, with one plan pulled forward',
      H: 180,
      fill: CREAM,
      content:
        serif(160, 30, 'Choose how you learn', { size: 13, anchor: 'middle' }) +
        [
          ['Free', '0 €', 'First lessons'],
          ['Member', '9 € / month', 'Every lesson'],
        ]
          .map(
            ([n, p, l], i) =>
              `<rect x="${40 + i * 124}" y="48" width="116" height="116" fill="${WHITE}" stroke="${P.line}"/>` +
              serif(52 + i * 124, 68, n, { size: 9 }) +
              serif(52 + i * 124, 88, p, { size: 13 }) +
              text(52 + i * 124, 102, l, { size: 5.5, fill: P.muted }) +
              bars(
                [
                  [52 + i * 124, 112, 80, 2.5],
                  [52 + i * 124, 120, 64, 2.5],
                ],
                P.muted,
                0.5
              ) +
              button(52 + i * 124, 140, 92, 14, i ? 'Join today' : 'Start for free', {
                honey: i === 1,
              })
          )
          .join(''),
      pop: {
        x: 164,
        y: 48,
        w: 116,
        h: 116,
        fill: WHITE,
        stroke: HONEY,
        content:
          serif(12, 20, 'Member', { size: 9 }) +
          serif(12, 40, '9 € / month', { size: 13 }) +
          text(12, 54, 'Every lesson', { size: 5.5, fill: P.muted }) +
          button(12, 92, 92, 14, 'Join today', { honey: true }),
      },
      labels: [
        ['Pricing', 'one tier per plan'],
        ['Membership', 'unlocks every lesson'],
      ],
    }),
    'idea-accordion.svg': idea({
      title: 'An accordion, with one answer pulled forward',
      H: 180,
      content:
        serif(20, 30, 'Questions about the course', { size: 13 }) +
        [0, 1, 2, 3]
          .map(
            (i) =>
              `<line x1="20" x2="300" y1="${60 + i * 28}" y2="${60 + i * 28}" stroke="${P.line}"/>` +
              bars([[20, 50 + i * 28, 140, 4]], P.ink, 0.7) +
              chevron(292, 50 + i * 28, P.ink)
          )
          .join(''),
      pop: {
        x: 20,
        y: 64,
        w: 220,
        h: 44,
        fill: WHITE,
        content:
          serif(10, 16, 'Which flour should I buy?', { size: 9 }) +
          bars(
            [
              [10, 24, 190, 3],
              [10, 31, 150, 3],
            ],
            P.muted,
            0.7
          ),
      },
      labels: [
        ['Accordion', 'one question per row'],
        ['One answer', 'opens on demand'],
      ],
    }),
  };
}
