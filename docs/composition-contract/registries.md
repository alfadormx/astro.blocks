# Composition contract registries

The named lists the [composition contract](../composition-contract.md) refers to. Each list has a test that enforces it; adding an entry means adding it here and there.

## Class hooks that stay classes

Rule 8 makes every hook a `data-*` attribute. These are the exceptions, enforced by `packages/blocks/tests/unit/classHooks.test.ts`.

| Class             | Why                                   |
| ----------------- | ------------------------------------- |
| `carousel-item`   | slot contract                         |
| `floating-player` | state that must beat consumer classes |
| `color-btn`       | page markup, not a block              |

## Public hooks

Runtime `data-*` hooks that consumer sites select (rule 8). Each is also documented on its block's docs page; renaming or removing one is a breaking change.

| Hook               | Block  | Written when                                                                       |
| ------------------ | ------ | ---------------------------------------------------------------------------------- |
| `data-scrolled`    | Header | the page has scrolled past the header's height (the page's first Header root only) |
| `data-header-zone` | Header | always, on the two zone divs: `left` / `right`                                     |

## `show*` flags

Rule 5 renders children on presence. `show*` remains only for generated parts with no instance field and for position-derived flags, listed in `SHOW_FLAGS` in `packages/blocks/tests/unit/compositionContract.test.ts`:

- generated parts: ContentCarousel `showIndicators`, TextArea `showCounter`, Map `showMarker`;
- position-derived: Item `showConnector*`.

## Package exports

The `"exports"` map in `packages/blocks/package.json` is the whole public surface; any other subpath fails to resolve. Internal components (rule 12) are `null` entries under their section wildcard; HeadlineTitle, the title element Headline and Accordion share (rule 9), is one. Guarded by `packages/blocks/tests/unit/exports.test.ts` and `apps/docs/tests/unit/siteImports.test.ts`.

| Specifier                                                 | Module                                                                                                    | Used by                                                                                                       |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `@alfadormx/blocks/{primitives,layout,composite}/X.astro` | `packages/blocks/src/components/blocks/<section>/X.astro`                                                 | pages, examples, MDX                                                                                          |
| `@alfadormx/blocks/meta/X.astro`                          | `packages/blocks/src/components/meta/X.astro`                                                             | site layouts                                                                                                  |
| `@alfadormx/blocks/types/<name>`                          | `packages/blocks/src/types/<name>.types.ts`                                                               | examples, pages                                                                                               |
| `@alfadormx/blocks/Layout.astro`                          | `packages/blocks/src/layouts/Layout.astro`                                                                | pages                                                                                                         |
| `@alfadormx/blocks/utils/<name>`                          | `packages/blocks/src/utils/<name>.ts` (`richText`, `styles`, `mergeConfigs`, `images`, `combinationCode`) | pages, examples                                                                                               |
| `@alfadormx/blocks/integration`                           | `packages/blocks/src/integration/index.ts`                                                                | `astro.config.mjs`                                                                                            |
| `@alfadormx/blocks/collections`                           | `packages/blocks/src/integration/collections/pages.ts`                                                    | list, entry, series (with `layout` for SeriesLayout), part (with `layout` for PartLayout) and on-demand pages |
| `@alfadormx/blocks/content`                               | `packages/blocks/src/integration/collections/define.ts`                                                   | the site's `src/content.config.ts`                                                                            |
| `@alfadormx/blocks/copy`                                  | `packages/blocks/src/integration/copy/pages.ts`                                                           | static pages with copy                                                                                        |
| `@alfadormx/blocks/selection`                             | `packages/blocks/src/utils/selection.ts`                                                                  | doc examples' client `<script>`                                                                               |
| `@alfadormx/blocks/url-state`                             | `packages/blocks/src/utils/urlState.ts`                                                                   | doc examples' client `<script>`                                                                               |
| `@alfadormx/blocks/blocks.css`                            | `packages/blocks/src/styles/blocks.css`                                                                   | the site's Tailwind root CSS                                                                                  |
