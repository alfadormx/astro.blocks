# Block composition contract

How a block exposes its children, layers their defaults, names its props and keeps its hooks. Every new block and every change to a block's props follows these rules. If a design needs to bend one, change this file in the same commit and record why.

The history of how each rule was reached (findings, reviews, amendments A1–A19) lives in `thoughts/shared/tasks/EPIC-Block-Composition-Standardization/`. This file is the current state; where the two disagree, this file wins.

`packages/blocks/tests/unit/compositionContract.test.ts` and `packages/blocks/tests/unit/classHooks.test.ts` check the mechanical rules (naming, layer types, `Partial`, `show*`, spacing words, imports, hooks, `!important`). The rest is for design and review.

## Vocabulary

- **Instance field**: holds the props of one rendered child (`container`) or a list of them (`leftButtons`). It has no suffix.
- **Layer**: a partial config merged into many children, or into one state of them. It is never rendered alone, and its name ends in `Config` (`defaultItemConfig`, `activeItemConfig`).
- **Internal default**: the parent's own baseline, declared in the `.astro` file and merged first.
- **Skeleton wrapper**: markup that defines a block's structure or script mechanics. It is fixed.
- **Child wrapper**: markup that only spaces or aligns one child, list or slot. It is configurable.
- **Hook**: anything a stylesheet or script selects on. Hooks are `data-*` attributes.

---

## 1. Naming a field that holds one child

**Rule.** Name the field after the child block in camelCase, with no suffix.

- When the parent holds the same block more than once, or the child is a generic Button, use `<role><Block>`, role first: `prevButton`, `leftNavigationTreeHorizontal`.
- Exception: a Button whose role is plain "action" is `action` (one) or `actions` (list).
- On ContactForm, `action` is the form's submission target (as in HTML's `<form action>`), so its button follows the generic `<role>Button` rule: `submitButton`.

**Why.** The name derives from the child's type with no judgement call, and the missing suffix marks it as an instance.

| Avoid                       | Use                                             |
| --------------------------- | ----------------------------------------------- |
| `languageToggleConfig`      | `languageToggle`                                |
| `closeButtonConfig`         | `closeButton`                                   |
| `viewer`, `layout`, `title` | `modelViewer`, `twoColumnContainer`, `headline` |

## 2. Lists and layers for repeated children

**Rule.**

- **List field:** `<role><Block>s` (`leftButtons`, `socialButtons`), or a plain role list (`items`, `options`, `tiers`).
- **Shared default:** `default<Noun>Config`.
  - `<Noun>` is the singular of the list field when each entry _is_ the child's props (`items` → `defaultItemConfig`).
  - When the parent splits an entry across elements, or there is no single list field, `<Noun>` is the block the layer reaches (`defaultButtonConfig`, `defaultImageConfig`, `defaultNavigationTreeHorizontalConfig`).
- **State layer:** `<state><Noun>Config`. State words are `active`, `inactive`, `selected`, `disabled` and `highlighted`. Never `defaultActive…`.
  - `selected` is a user choice; `highlighted` is an author-chosen emphasis (Pricing `highlightedTierConfig`).
- `invalid` and `error` are not state words. `error` is content, an instance string; the invalid look and `aria-invalid` follow from it, so there is no `errorXConfig` layer.
- **"Default" applies to every state.** State layers sit on top of it.
- **Suffix check:** every `…Config` starts with `default` or a state word, and no instance field ends in `Config`.

```ts
leftButtons?: ButtonProps[];
rightButtons?: ButtonProps[];
defaultButtonConfig?: LayerConfig<ButtonProps>;
```

## 3. Merge order

**Rule.** Children are built with `mergeConfigs` (`packages/blocks/src/utils/mergeConfigs.ts`) in this order, most specific last:

```
{} → internal base → internal state → default…Config → <state>…Config → structural → instance
```

- **The instance always wins**, and a field set on an instance applies in every state. To style only one state, use the `<state>…Config` layer (for example `tabs.activeItemConfig`), never the instance. Say so in the instance field's JSDoc.
- **Structural layer:** a value the parent derives from an item's structure (for example a chevron because the item has children) sits after the state layers so no layer can replace it. A dedicated parent prop configures it (`iconName`), and the instance still beats it.
- **No folding:** a parent never folds its own shared default into a child's instance layer. A default meant for a grandchild goes into the child's own `default…Config`.
- A parent's _internal_ default for a child that takes only instance fields, with no layer to put it in, merges into the instance the parent passes, consumer value last (CollectionList builds Pager's `prevButton` / `nextButton` as `mergeConfigs({}, internalPagerButton, …, config)`). The order is unchanged; only the merge happens one level up.

```ts
mergeConfigs(
  {},
  internal,
  defaultItemConfig,
  hasChildren ? { icon: { name: iconName } } : {},
  item
);
```

### Writes after the spread

Only these may be written after `{...merged}`:

1. `data-*` hooks;
2. values derived from position (`data-index`, connector flags);
3. values the parent derives itself, each `Omit`ted from the child's type in that context;
4. a composition that contains the spread's own value, consumer part last (`cn(lastItemClass, item.class)`);
5. instance content the layer type `Omit`s, taken off the entry before the merge and put back unchanged (Testimonials `quote` / `author`, Pricing `features` / `highlighted`). It is the instance's own value, so the instance still wins.

Everything else, including fallback defaults such as `ariaLabel` or `alt: ''`, goes in the internal layer. A field the parent's script must suppress is cleared on the merged config and documented on the prop that triggers it.

**Why.** Nothing the type advertises is silently overridden.

## 4. Field or inheritance

**Rule.** A block may extend its child's props (`extends Omit<ButtonProps, …>`) only when all three hold:

1. it renders exactly one child, as its root;
2. it `Omit`s every inherited field it controls, and never gives an inherited field a new meaning (omit first, then redeclare with its own JSDoc);
3. it applies defaults with `mergeConfigs`, not destructuring defaults.

Otherwise it uses an instance field (rule 1).

```ts
// ThemeToggle: defaults merged, so a consumer `icon` doesn't drop the others
mergeConfigs<ThemeToggleProps>(
  {},
  { size: 'md', variant: 'solid', intent: 'primary', icon: { name: 'heroicons:sun' } },
  Astro.props
);
```

## 5. Render conditions and flat props

**Rule.**

- **Render on presence.** An optional child renders when its field is present. There are no `show*` flags.
- A block may collapse an optional region by slot presence: when `Astro.slots.has(name)` is false it renders a single column instead of an empty one (ContactForm `aside`).
- A block whose optional children are all absent may render nothing at all, slot included (Pager with neither `prevButton` nor `nextButton`).
- A child that renders by default is typed `XProps | false`; `false` hides it (`closeButton?: ButtonProps | false`).
- Exception, **restyle, never remove:** a media control the block's script owns is default-on with no `| false`, because it is the only way to stop motion or leave a mode: Background and ContentCarousel `pauseButton` / `playButton`, Video `pipButton` (the way out of floating). The consumer restyles it; the script owns `hidden` (rule 7).
- Exception: `show*` stays only for generated parts that have no instance field (ContentCarousel `showIndicators`, TextArea `showCounter`, Map `showMarker`) and for position-derived flags (Item `showConnector*`). The list lives in `SHOW_FLAGS` in `packages/blocks/tests/unit/compositionContract.test.ts`; a new flag goes there and here.
- A flag that picks a format rather than presence is a named enum, not `show*` (LanguageToggle `labelFormat: 'label' | 'code'`).
- **Child props live in the child's field.** `twoColumnContainer.reverseOnMobile`, not `reverseOnMobile` on the parent.
- **Child-wrapper props are flat on the parent**, named `<role>Class`, `<role>Align` or `<role>Gap`, where `<role>` is the field or text prop the wrapper holds (`actionsClass`, `buttonsGap`).
  - When the wrapper holds content the parent derives (no field), `<role>` names that content (`eyebrowClass` on the entry cards, for the line above the title).
  - When it holds a child block the parent builds with no field of its own, `<role>` is the block in camelCase (`pagerClass` on CollectionList).
- **A sub-element's HTML tag is the flat prop `<role>Tag`** (`titleTag`, `textTag`). `htmlTag` stays for a block's own root (Container) or a child's own root (Headline).
- **A `<role>Tag` that picks a heading level renders through Headline** when set to `h1`–`h6`, passing the tag as `htmlTag` (Item `titleTag`). A non-heading value (`div`, `span`, `p`) renders the plain element. Headings then share one tag owner and one set of heading classes (rule 9).
- **The parent's own structural choices stay flat** (`imagePosition: 'left' | 'right'`).
- **A structural flag inside a child config uses a plain name** next to its siblings (`tabList.sticky` beside `layout`, `columns`), not `is*`.
- Exception: Header `isSticky` / `isFloating` and Video `isFloating` predate the plain-name rule and keep their names on the block's own root; a new flag uses a plain name. Header's flags position a skeleton wrapper the consumer `class` doesn't reach, so they aren't rule 8's cancellable positioning defaults: leaving the flag unset is the way to cancel them.

## 6. Spacing and layout vocabulary

| Word          | Meaning                                                                 | Where                                                                                                                                |
| ------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `air`         | padding inside a box                                                    | Container only, as `content.air`                                                                                                     |
| `gap`         | space between children, enum `'none' \| 'tight' \| 'normal' \| 'loose'` | any block that lays out children                                                                                                     |
| `spacing.gap` | raw-class escape hatch                                                  | typed only where the receiving element is flex or grid; `Omit<SpacingConfig, 'gap'>` elsewhere                                       |
| `layout`      | how a block arranges its children                                       | Container `{ type, class }`, Tabs `tabList.layout`, Hero `'centered' \| 'split'`. Image and Vector keep Astro's image-sizing meaning |
| `orientation` | direction children flow, `'horizontal' \| 'vertical'`                   | ToggleGroup, Item, Button, Tabs                                                                                                      |
| `direction`   | reserved for text direction (ltr/rtl)                                   | —                                                                                                                                    |

## 7. Instance types and required-ness

**Rule.**

- **Instance fields** use the child's own `XProps`, never `Partial<>`. When the parent supplies some fields itself, it `Omit`s exactly those (`items: Omit<ButtonProps, 'id' | 'name'>[]`).
- **Script-written fields** count as parent-supplied. When the block's script writes a field on the child, the instance type `Omit`s it and the internal layer sets its default (`hidden`, toggled on Video `pipButton`, Background `pauseButton` / `playButton` and ContentCarousel `pauseButton` / `playButton`).
- **Layers** use `LayerConfig<…>` (rule 11).
- An instance field is **required only** when the parent can render nothing meaningful without it.
- Don't widen a type with fields the block ignores. Every advertised field must have an effect.

**Why.** Child props are already all-optional where it matters, so `Partial` was a no-op or a false affordance, and it breaks the API reference links.

## 8. Classes and hooks

**Rule.**

- Class merging is add-only (tailwind-merge).
- Internal defaults may only use utilities a consumer can cancel with a same-group counter-utility (`shadow-none`, `p-0`, `rounded-none`).
- Defaults never use `!important`.
- **A default a consumer replaces with another utility group is dropped, not merged.** Hero's `bg-base/60` overlay applies only while `container.background.overlayClass` is unset, because a gradient (`bg-linear-*`) cannot cancel a background colour. Setting the field, even to `''`, replaces the default.
- **Positioning flags add cancellable internal defaults** placed before the consumer class (Tabs `tabList.sticky` → `sticky top-(--scroll-padding-top,0px) z-10 bg-background`). A sticky offset reads Header's `--scroll-padding-top` with a `0px` fallback and never writes it. Inside a nested scroll box under a page-level sticky Header, the consumer cancels the offset with `top-0`. A sticky box taller than the viewport caps its height at the viewport minus the offset (`max-h-[calc(100dvh-var(--scroll-padding-top,0px))] overflow-y-auto`) and scrolls on its own (Toc `sticky`).
- **Every class a stylesheet or a script selects is a hook, and must be `data-*`.** Dead hooks are deleted.
- Script and CSS state lives in `data-*` attributes or the `hidden` attribute, never in a Tailwind utility inside a class string a consumer can merge into.
- **Runtime state a script writes** carries its meaning for assistive tech:
  - When an ARIA state names it, the ARIA attribute alone is the hook (ContentCarousel indicators `aria-selected`; SelectableItemsGrid options `aria-checked`, `aria-disabled`).
  - When it doesn't, the state is a `data-*` attribute. Visual-only state has no ARIA counterpart (scroll reveal's `data-revealed`).
  - Both may be written when the `data-*` adds a distinction ARIA lacks (Toc: `data-active` + `aria-current="location"`).
  - Shown or hidden is the `hidden` attribute (SelectableItemsGrid's per-state variants).
- **Inline styles as script state** are allowed only beside one of the records above, never alone (ContentCarousel's end-of-track `style.visibility` beside `aria-disabled`; NavigationTree's `style.display` beside `data-expanded`). An inline style beats every class, so it carries no merge hazard, but a stylesheet, a test or assistive tech can't read state from it. Modal's open state is inline `display` only and is to be reversed (ID-0119).
- Defaults style that state through a `data-*:` or `aria-*:` variant in the cancellable internal class string, so a consumer overrides it with the same variant (`linkClass: 'data-active:text-normal'`).
- State that consumer classes must not affect goes on a skeleton wrapper the consumer class can't reach.
- **Scroll reveal hooks.** Blocks write `data-reveal` (the element is a target) or `data-reveal="items"` (each direct child is a target) on a skeleton element, only while `reveal` is on. The internal `RevealRuntime` writes `data-revealed` on each target it plays, `data-reveal-ready` and `data-reveal-observing` on `<html>`, and `--reveal-order` as an inline custom property: a position-derived value, the target's index in its entry batch.

Named exceptions that stay classes:

| Class                                     | Why                                                                                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `carousel-item`                           | slot contract                                                                                                                         |
| `nav-tree-icon`, `nav-tree-icon-expanded` | NavigationTree reaches the icon only through Button's `icon` (`IconConfig`: `name`, `class`, `ariaLabel`), which can't carry `data-*` |
| `floating-player`                         | state that must beat consumer classes                                                                                                 |
| `color-btn`                               | page markup, not a block                                                                                                              |

`packages/blocks/tests/unit/classHooks.test.ts` enforces this list. Adding an exception means adding it here and there.

**Public hooks.** A runtime `data-*` hook that consumer sites select is public API: it is listed here and on the block's docs page, and renaming or removing it is a breaking change.

| Hook            | Block  | Written when                                                                       |
| --------------- | ------ | ---------------------------------------------------------------------------------- |
| `data-scrolled` | Header | the page has scrolled past the header's height (the page's first Header root only) |

**Note.** Tailwind preflight sets `[hidden]{display:none !important}`, so hover can't reveal an attribute-hidden element. For hover/open states, use a `data-open`-style attribute on a skeleton wrapper styled in `blocks.css`.

## 9. Composite wrappers and headings

**Rule.**

- Child wrappers are configurable through `<role>Class` (rule 5).
- Skeleton wrappers are fixed. To change the skeleton, use a different block or its typed props.
- A wrapper that pins a control over the block (Modal's close button, Background's and ContentCarousel's play/pause) is skeleton, not a child wrapper: it gets no `<role>Class`. The control itself is restyled through its own field.
- A composite renders titles through Headline, never a raw `<h2>`.
- A composite whose title is a link (the entry cards) passes the anchor through Headline's `title` slot, which replaces the title text inside the heading tag. Headline still owns the tag and title classes.
- Headline's `htmlTag` defaults to `'h2'`. Pages pass `'h1'` explicitly. Composites pass `htmlTag` through their `headline` field.
- Exceptions, set in the composite's internal headline default:
  - Hero and the entry layouts (EntryLayoutBase) default to `h1`, because they open the page. One rendered below the page's first heading passes `headline.htmlTag` explicitly.
  - The entry cards (EntryCardBase) default to `h3`, because a card list sits under a section's `h2`.

## 10. Configs rendered more than once

**Rule.** Per-instance fields are `id`, `name`, `anchorId`, and any field the parent derives itself.

- **Decorative copy:** when one copy is decorative (`aria-hidden`), the parent strips those fields from it.
- **Parent-owned field:** when every copy is real and the parent assigns the field or cannot keep it unique, the field type `Omit`s it. Tabs `items: Omit<ButtonProps, 'id' | 'name'>[]`: Tabs assigns the trigger ids. ToggleGroup option `image: Omit<ImageProps, 'id'>`: every option renders once per state, so no image id stays unique; ToggleGroup also drops it at render, for untyped data.
- Prefer a single render where the skeleton allows it.

**Why.** No duplicate DOM ids, and no consumer `id` silently overwritten.

## 11. Layer types

**Rule.** Every layer is typed `LayerConfig<…>`, from `packages/blocks/src/types/config.types.ts`:

```ts
type PerInstanceKey = 'id' | 'name' | 'anchorId';
export type LayerConfig<T> = T extends unknown ? Partial<Omit<T, PerInstanceKey>> : never;
```

- It distributes over unions, so a discriminated child keeps its discriminant in the layer too.
- Parent-derived fields are additionally `Omit`ted per block.
- **Instance and layer never share an alias.** A shared alias names the instance shape; the layer wraps it in `LayerConfig<…>` at the field, and layer-only omissions are spelled out there:

  ```ts
  type ConfiguratorTextArea = Omit<TextAreaAttributes, 'group' | 'label' | 'hideLabel' | 'value'>;
  textArea?: ConfiguratorTextArea;
  defaultTextAreaConfig?: LayerConfig<Omit<ConfiguratorTextArea, 'error'>>;
  ```

- **Parent sets the child's discriminant:** when a parent's internal layer sets a child's discriminant, the parent's alias redefines the union so that member is the default, with the discriminant optional. The other members keep a required discriminant.

  ```ts
  type ConfiguratorToggleAppearance =
    { appearance: 'radio' } | { appearance?: 'cell'; variant?: 'solid' | 'outline' | 'ghost' };
  ```

  Known limit: a layer type can't see sibling layers, so a radio set in one layer plus a cell-only field in another compiles and the field is ignored.

- The docs generator's `stripWrapper` unwraps `LayerConfig<…>`, `Partial<…>` and `X | false`, so API reference links survive. A new alias that should link to the child's docs goes in `TYPE_LINK_ALIASES`.

## 12. Internal sub-components

**Rule.** A component split out of one parent:

- declares `Props` inline in its `.astro` file, never in `packages/blocks/src/types/`;
- opens its frontmatter with `// Internal to <Parent>: <why it's split out>`;
- has no docs page or nav entry;
- is imported only by its parent. A component shared by several blocks lists every parent in its marker (`// Internal to Input, Select, …: <why>`) and is imported only by those.
- is excluded from the package's `"exports"` with a `null` entry (`"./primitives/Field.astro": null`), so consumer sites can't import it through the section wildcard either. `packages/blocks/tests/unit/exports.test.ts` finds internal components by their marker and fails while one still resolves, or while a `null` entry names a component without the marker.

A public block's docs page is `apps/docs/src/content/documentation/<section>/<Block>.mdx`; the sidebar, pager, Overview and API type links all read it.

## 13. Types files and imports

- Every file under `packages/blocks/src/types/`, `.d.ts` included, imports only through relative `./x.types`. Never `~/utils`, never the `~` alias.
- Library code (`packages/blocks/src/{components,utils,layouts,integration}`) imports across directories through the package's `package.json` subpath imports `#components/`, `#utils/`, `#types/` and `#styles/`, and imports siblings with `./`. Never `~/`, which is the consuming site's `src`, and never `../` outside `src/integration`. The package's own tests may use `~/`, aliased to the package `src/`.
- Site code (`apps/docs`, and any consuming site) reaches the library only through the package name, `@alfadormx/blocks/…`. The `"exports"` map in `packages/blocks/package.json` is the whole public surface; any other subpath fails to resolve. `~/` in a site is the site's own `src/` (`~/examples`, `~/assets`, `~/pages/…`), never library code, and nothing reaches into `packages/` by path.

  | Specifier                                                 | Module                                                                                                    | Used by                            |
  | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------- |
  | `@alfadormx/blocks/{primitives,layout,composite}/X.astro` | `packages/blocks/src/components/blocks/<section>/X.astro`                                                 | pages, examples, MDX               |
  | `@alfadormx/blocks/meta/X.astro`                          | `packages/blocks/src/components/meta/X.astro`                                                             | site layouts                       |
  | `@alfadormx/blocks/types/<name>`                          | `packages/blocks/src/types/<name>.types.ts`                                                               | examples, pages                    |
  | `@alfadormx/blocks/Layout.astro`                          | `packages/blocks/src/layouts/Layout.astro`                                                                | pages                              |
  | `@alfadormx/blocks/utils/<name>`                          | `packages/blocks/src/utils/<name>.ts` (`richText`, `styles`, `mergeConfigs`, `images`, `combinationCode`) | pages, examples                    |
  | `@alfadormx/blocks/integration`                           | `packages/blocks/src/integration/index.ts`                                                                | `astro.config.mjs`                 |
  | `@alfadormx/blocks/collections`                           | `packages/blocks/src/integration/collections/pages.ts`                                                    | collection list and entry pages    |
  | `@alfadormx/blocks/content`                               | `packages/blocks/src/integration/collections/define.ts`                                                   | the site's `src/content.config.ts` |
  | `@alfadormx/blocks/copy`                                  | `packages/blocks/src/integration/copy/pages.ts`                                                           | static pages with copy             |
  | `@alfadormx/blocks/selection`                             | `packages/blocks/src/utils/selection.ts`                                                                  | doc examples' client `<script>`    |
  | `@alfadormx/blocks/url-state`                             | `packages/blocks/src/utils/urlState.ts`                                                                   | doc examples' client `<script>`    |
  | `@alfadormx/blocks/blocks.css`                            | `packages/blocks/src/styles/blocks.css`                                                                   | the site's Tailwind root CSS       |

  Adding a public module means adding it to `"exports"` and to this table.

- Public props are expressed in our own types, never a third-party library's: `VideoProps.source` is our `VideoSource`, not a player's source type. Swapping the library then doesn't change what consumers pass in. Astro's own types (`HTMLAttributes`, `ImageMetadata`) are allowed. When the type alone can't reject bad input, validate it at render time with a `validate*` helper in `packages/blocks/src/utils/`.
- A media field may take a URL or an ordered list of sources (`video?: string | VideoFileSource[]`). The block normalises both to the list in a `packages/blocks/src/utils/` helper and validates the list there; never add a second field for the list form. Don't set such a field in an internal or default layer: `mergeConfigs` merges arrays index by index.
- Any styled box reuses `CellProps` and extends it for extra fields. If the box is flex or grid, it re-adds `gap` under rule 6:

  ```ts
  tabList: Omit<CellProps, 'spacing'> & { spacing?: SpacingConfig; layout?; columns?; wrapperClass? }
  ```

---

## Cross-block decisions

Decisions that apply to a family of blocks, not a single prop.

### Intent and focus

- Panel intent covers the selected state and focus ring of every panel kind, `neutral` included.
- Neutral uses the `--color-emphasis` family. `--color-border-emphasis` is decorative and never shows state.
- Every focus ring colour comes from `focusRingClass(intent)` in `packages/blocks/src/utils/intentStyles.ts`, Button included. Button's link variant keeps its `currentColor` base ring.
- Tabs aren't panels: style the active tab through `tabs.activeItemConfig`.

### Form fields

- Input, Select, Checkbox, CheckboxGroup and TextArea render label, help and error through the internal `Field`. Shared props live in `FieldBaseProps` (`packages/blocks/src/types/field.types.ts`).
- Input, Select and TextArea take their control classes from `fieldControlClass` in `packages/blocks/src/utils/field.ts`. Checkbox and CheckboxGroup build their own box, because a check box has no text-control padding, height or placeholder to share.
- **Required marker.** `required` renders `<span aria-hidden="true" data-field-required>*</span>` after the label text. The native `required` attribute conveys it to assistive tech. There is no marker class prop; restyle it through `labelClass` with `[&_[data-field-required]]:…`.
- Help and error ids are `<id>-help` and `<id>-error`, listed first in `aria-describedby`, then the consumer's ids, each once. `error` forces `aria-invalid="true"`.

### Header layout

- The Logo renders once, as the middle child of `[data-header-row]` (`flex flex-wrap items-center`). Header `class` merges into that row.
- Both zones are `flex-1 basis-0`; the right zone is `justify-end`.
- The logo is centred while both zones fit, otherwise pushed toward the narrower side. A zone never runs under the logo.
- Labels never wrap and controls never shrink below their content. When the zones don't fit, a zone moves to its own line; a zone wider than the row wraps its own controls.
- A floating header grows taller; offsetting page content is the consumer's job.

### Configurator categories

A category holds identity (`name`, `heading`, `camera`, `triggerButton`), content (`options`, `value`, `fieldLabel`) and selection semantics (`mode`, `min`, `max`). Appearance goes in `toggleGroup` / `itemsGrid` / `textArea`, so the three `default…Config` layers stay symmetric.

### Per-language content

- Copy a visitor may need to read in a language other than the page's (LanguageBanner `messages`) is a `Record<string, RichText>` keyed by `I18N` code. The block renders every entry with its `lang` and `hidden`, and a script reveals one at runtime.
- All other copy stays a resolved string from `useCopy`.

---

## Checklist for a new block or prop

- [ ] Child fields named per rule 1; lists and layers per rule 2.
- [ ] Children built with `mergeConfigs` in rule 3's order; nothing after the spread except the five allowed kinds.
- [ ] Optional children render on presence; default-on children typed `XProps | false`.
- [ ] Instance fields use `XProps` / `Omit<XProps, …>`, never `Partial<>`; layers use `LayerConfig<…>`.
- [ ] No field the block ignores.
- [ ] Spacing words per rule 6.
- [ ] Hooks are `data-*`; no `!important` in defaults.
- [ ] `compositionContract.test.ts` and `classHooks.test.ts` pass, as do the boundary guards `packages/blocks/tests/unit/exports.test.ts` and `apps/docs/tests/unit/siteImports.test.ts`.
- [ ] Titles through Headline with the right `htmlTag`.
- [ ] Types file imports only relative `./x.types`; library code imports through `#…` or `./`, never `~/`; site code imports the library only as `@alfadormx/blocks/…`; no third-party library types in public props.
- [ ] A URL-or-list media field is normalised and validated in `packages/blocks/src/utils/`, and no layer sets it.
