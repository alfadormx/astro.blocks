export const configExample = `collections:
  timezone: 'Europe/Madrid'
  posts:  { preset: post,      route: /blog, pageSize: 9 }
  cases:  { preset: caseStudy, route: /work }
  events: { preset: event,     route: /events }`;

export const stubExample = `import { defineBlocksCollections } from '@alfadormx/blocks/content';

export const collections = defineBlocksCollections();`;

export const extendExample = `import { z } from 'astro/zod';
import { defineBlocksCollections } from '@alfadormx/blocks/content';

export const collections = defineBlocksCollections({
  extend: {
    courses: z.object({
      level: z.enum(['beginner', 'advanced']).optional(),
      isFree: z.boolean().default(false),
    }),
  },
});`;

export const lessonsExtendExample = `import { z } from 'astro/zod';
import { defineBlocksCollections } from '@alfadormx/blocks/content';

export const collections = defineBlocksCollections({
  extend: { lessons: z.object({ free: z.boolean().default(false) }) },
});`;

export const extendEntryPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PostLayout from '@alfadormx/blocks/composite/PostLayout.astro';
import { collectionEntries, renderEntry } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => collectionEntries('courses');
const { entry, Content, langCode, layout, metadata } = await renderEntry(Astro, 'courses');
const badge = entry.data.isFree ? { text: 'Free' } : undefined;
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <PostLayout {...layout} badge={badge}>
      <p>Level: {entry.data.level ?? 'all'}</p>
      <Content />
    </PostLayout>
  </Container>
</Layout>`;

export const extendCardPage = `const { langCode, entries, page } = await renderList(Astro, 'courses', {
  card: (data) => ({ badge: data.isFree ? { text: 'Free' } : undefined }),
});

const featured = await getFeatured('courses', 3, langCode, {
  card: (data) => ({ badge: data.isFree ? { text: 'Free' } : undefined }),
});`;

export const folderExample = `src/content/posts/
  en/hello-world.md
  es/hello-world.md     ← same file name: the Spanish translation
  en/english-only.md    ← no es file: hidden in Spanish`;

export const frontMatterExample = `---
title: Hola, mundo
description: Por qué la librería incluye colecciones Markdown.
date: 2026-10-01
slug: hola-mundo        # optional: the URL segment in this language
tags: [anuncio]
draft: true             # optional: left out of production builds
cover:
  src: ~/assets/images/cover.webp
  alt: Describe the image
---`;

export const listPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Header from '@alfadormx/blocks/composite/Header.astro';
import Footer from '@alfadormx/blocks/composite/Footer.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import CollectionList from '@alfadormx/blocks/composite/CollectionList.astro';
import { collectionPages, renderList } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => collectionPages('posts');
const { langCode, entries, page } = await renderList(Astro);
---

<Layout langCode={langCode} metadata={{ title: { default: 'Blog' } }}>
  <Header themeToggle={{}} />
  <Container>
    <CollectionList entries={entries} page={page} langCode={langCode} />
  </Container>
  <Footer languageToggle={{}} />
</Layout>`;

export const entryPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Header from '@alfadormx/blocks/composite/Header.astro';
import Footer from '@alfadormx/blocks/composite/Footer.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PostLayout from '@alfadormx/blocks/composite/PostLayout.astro';
import { collectionEntries, renderEntry } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => collectionEntries('posts');
const { Content, langCode, layout, metadata } = await renderEntry(Astro, 'posts');
---

<Layout langCode={langCode} metadata={metadata}>
  <Header themeToggle={{}} />
  <Container>
    <PostLayout {...layout}><Content /></PostLayout>
  </Container>
  <Footer languageToggle={{}} />
</Layout>`;

export const onDemandEntryPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PostLayout from '@alfadormx/blocks/composite/PostLayout.astro';
import { findEntry, renderEntry } from '@alfadormx/blocks/collections';
import { canRead } from '../../../lib/access'; // your own per-request check

export const prerender = false;

const found = await findEntry('posts', Astro.params);
if (!found || !(await canRead(Astro, found.key))) {
  return new Response(null, { status: 404 });
}
const { Content, langCode, layout, metadata } = await renderEntry(Astro, 'posts', found);
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <PostLayout {...layout}><Content /></PostLayout>
  </Container>
</Layout>`;

export const copyFolder = `src/copy/home/
  en.yaml           ← the default language defines the keys and their types
  es.yaml           ← missing keys fall back to en, with a build warning
  intro.md          ← referenced from a YAML value as ./intro.md`;

export const copyPage = `---
import { localizedPaths, useCopy } from '@alfadormx/blocks/copy';

export const getStaticPaths = () => localizedPaths();
const { langCode, copy } = useCopy(Astro, 'home');
---

<Layout langCode={langCode} metadata={{ title: { default: copy.pageTitle } }}>
  <Hero headline={{ title: copy.hero.title }} />
  <Footer disclaimer={copy.footerDisclaimer} />
</Layout>`;

export const nativeExample = `import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { defineBlocksCollections } from '@alfadormx/blocks/content';

export const collections = {
  ...defineBlocksCollections(),
  notes: defineCollection({
    loader: glob({ base: 'src/content/notes', pattern: '**/*.{md,mdx}' }),
    schema: z.object({ title: z.string() }),
  }),
};`;

export const seriesConfigExample = `collections:
  courses: { preset: series, route: /courses }
  lessons: { preset: part, series: courses }   # chapterSegment: false drops the chapter from part URLs`;

export const seriesListPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Header from '@alfadormx/blocks/composite/Header.astro';
import Footer from '@alfadormx/blocks/composite/Footer.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import CollectionList from '@alfadormx/blocks/composite/CollectionList.astro';
import { collectionPages, renderList } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => collectionPages('courses');
const { langCode, entries, page } = await renderList(Astro, 'courses', {
  card: (data) => ({ badge: data.free ? { text: 'Free' } : undefined }),
  sort: (a, b) => Number(a.free) - Number(b.free),
});
---

<Layout langCode={langCode} metadata={{ title: { default: 'Courses' } }}>
  <Header themeToggle={{}} />
  <Container>
    <CollectionList
      entries={entries}
      page={page}
      langCode={langCode}
      defaultSeriesCardConfig={{ readMoreLabel: 'View course' }}
    />
  </Container>
  <Footer languageToggle={{}} />
</Layout>`;

export const featuredSeries = `const featured = await getFeatured('courses', 3, langCode, {
  filter: (data) => !data.free,
});`;

export const seriesFolderExample = `src/content/courses/en/seo.md   ← chapters: [{ folder: 01-basics, title: Basics }, { folder: 02-keywords, title: Keywords }]
src/content/lessons/en/seo/
  01-basics/
    01-intro.mdx    ← key seo/basics/intro, first
    02-setup.mdx    ← key seo/basics/setup
    extras.mdx      ← no number: after the numbered parts
  02-keywords/
    01-research.mdx`;

export const seriesPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import SeriesLayout from '@alfadormx/blocks/composite/SeriesLayout.astro';
import { renderSeries, seriesPaths } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => seriesPaths('courses');
const { Content, langCode, metadata, layout } = await renderSeries(Astro, 'courses');
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <SeriesLayout {...layout}>
      <Content />
    </SeriesLayout>
  </Container>
</Layout>`;

export const partPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PartLayout from '@alfadormx/blocks/composite/PartLayout.astro';
import { partPaths, renderPart } from '@alfadormx/blocks/collections';

export const getStaticPaths = () => partPaths('lessons', { filter: (p) => p.data.free });
const { Content, langCode, metadata, layout } = await renderPart(Astro, 'lessons');
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <PartLayout {...layout}>
      <Content />
    </PartLayout>
  </Container>
</Layout>`;

export const singleLevelConfigExample = `collections:
  documentation:
    preset: part
    route: /documentation
    chapters:
      - { folder: guides, title: Guides }
      - { folder: primitives, title: Primitives }`;

export const singleLevelFolderExample = `src/content/documentation/
  guides/
    Starting.mdx    ← order: 1, URL /documentation/guides/Starting
    Installing.mdx  ← order: 2
  primitives/
    Button.mdx      ← URL /documentation/primitives/Button`;

export const singleLevelPartPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PartLayout from '@alfadormx/blocks/composite/PartLayout.astro';
import { partPaths, renderPart } from '@alfadormx/blocks/collections';

export async function getStaticPaths() {
  const paths = await partPaths('documentation');
  return paths.map(({ params, props }) => ({
    params: { chapter: params.chapter, part: params.part },
    props,
  }));
}
const { Content, langCode, metadata, layout } = await renderPart(Astro, 'documentation');
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <PartLayout {...layout}>
      <Content />
    </PartLayout>
  </Container>
</Layout>`;

export const onDemandPartPage = `---
import Layout from '@alfadormx/blocks/Layout.astro';
import Container from '@alfadormx/blocks/layout/Container.astro';
import PartLayout from '@alfadormx/blocks/composite/PartLayout.astro';
import { findPart, renderPart } from '@alfadormx/blocks/collections';
import { canRead } from '../../../lib/access'; // your own per-request check
import Paywall from '../../../components/Paywall.astro'; // your own

export const prerender = false;

const found = await findPart('lessons', Astro.params);
if (!found) return new Response(null, { status: 404 });
const allowed = await canRead(Astro, found.key);
const { Content, langCode, metadata, layout } = await renderPart(Astro, 'lessons', found);
---

<Layout langCode={langCode} metadata={metadata}>
  <Container>
    <PartLayout {...layout}>
      {allowed && <Content />}
      {!allowed && <Paywall slot="locked" />}
    </PartLayout>
  </Container>
</Layout>`;
