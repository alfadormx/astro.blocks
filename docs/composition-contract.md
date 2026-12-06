# Block composition contract

How a block exposes its children, layers their defaults, names its props and keeps its hooks. Every new block and every change to a block's props follows these rules. When a design bends one, change this file in the same commit and record why.

Two files sit beside it:

- [`composition-contract/registries.md`](composition-contract/registries.md): the named lists (class-hook exceptions, public `data-*` hooks, `show*` flags, package exports). Read it when adding to one of them.
- [`composition-contract/decisions.md`](composition-contract/decisions.md): decisions for one block family (intent and focus, form fields, Header layout, entry cards, entry layouts, Configurator categories, per-language copy). Read it when changing a block in that family.

`packages/blocks/tests/unit/compositionContract.test.ts` and `packages/blocks/tests/unit/classHooks.test.ts` enforce the mechanical rules (naming, layer types, `Partial`, `show*`, spacing words, imports, hooks, `!important`, semantic colour tokens, `focusRingClass` colours, inline internal `Props`). History lives in `thoughts/shared/tasks/EPIC-Block-Composition-Standardization/`; this file is the current state.

## Vocabulary

- **Instance field**: the props of one rendered child (`container`) or a list of them (`leftButtons`). No suffix.
- **Layer**: a partial config merged into many children, or into one state of them. Never rendered alone; its name ends in `Config` (`defaultItemConfig`, `activeItemConfig`).
- **Internal default**: the parent's own baseline, declared in the `.astro` file and merged first.
- **Skeleton wrapper**: markup that defines a block's structure or script mechanics. Fixed.
- **Child wrapper**: markup that only spaces or aligns one child, list or slot. Configurable.
- **Hook**: anything a stylesheet or script selects on. Hooks are `data-*` attributes.

## 1. Naming a field that holds one child

Name the field after the child block in camelCase, with no suffix: `languageToggle`, `closeButton`, `modelViewer`, `twoColumnContainer`, `headline`.

- When the parent holds the same block more than once, or the child is a generic Button, use `<role><Block>`, role first: `prevButton`, `leftNavigationTreeHorizontal`.
- A Button whose role is plain "action" is `action` (one) or `actions` (list). On ContactForm, `action` is the form's submission target (as in `<form action>`), so its button is `submitButton`.

**Why.** The name derives from the child's type with no judgement call, and the missing suffix marks it as an instance.

## 2. Lists and layers for repeated children

- **List field:** `<role><Block>s` (`leftButtons`, `socialButtons`), or a plain role list (`items`, `options`, `tiers`).
- **Shared default:** `default<Noun>Config`. `<Noun>` is the singular of the list field when each entry _is_ the child's props (`items` → `defaultItemConfig`); otherwise it is the block the layer reaches (`defaultButtonConfig`, `defaultImageConfig`).
- **State layer:** `<state><Noun>Config`, with state `active | inactive | selected | disabled | highlighted`, and no `default` prefix (`activeItemConfig`, not `defaultActiveItemConfig`). `selected` is a user choice; `highlighted` is author-chosen emphasis (Pricing `highlightedTierConfig`).
- "Default" applies to every state; state layers sit on top of it.
- `error` is content (an instance string), and the invalid look and `aria-invalid` follow from it. `invalid` and `error` are not state words.
- Every `…Config` starts with `default` or a state word; every instance field ends without `Config`.
- A layer reaches a list or a repeated child; a single child is configured through its instance field (Example `codeBlock`, not a `defaultCodeBlockConfig` over its one CodeBlock).

```ts
leftButtons?: ButtonProps[];
rightButtons?: ButtonProps[];
defaultButtonConfig?: LayerConfig<ButtonProps>;
```

## 3. Merge order

Children are built with `mergeConfigs` (`packages/blocks/src/utils/mergeConfigs.ts`), most specific last:

```
{} → internal base → internal state → default…Config → <state>…Config → structural → instance
```

- **The instance always wins**, in every state. To style one state, use the `<state>…Config` layer (`tabs.activeItemConfig`), and say so in the instance field's JSDoc.
- **Structural layer:** a value the parent derives from an item's structure (a chevron because the item has children) sits after the state layers, configured by a dedicated parent prop (`iconName`). The instance still beats it.
- **No folding:** a parent's shared default stays in its layer. A default meant for a grandchild goes into the child's own `default…Config`.
- A parent's _internal_ default for a child that takes only instance fields merges into the instance it passes, consumer value last (CollectionList builds Pager's `prevButton` as `mergeConfigs({}, internalPagerButton, …, config)`).

### Values

How a higher layer's value combines with a lower one at the same path:

- **Unset:** a field left out or `undefined` keeps the lower value.
- **Plain objects** merge per key, recursively.
- **Class keys** (`class`, `className`, `*Class`) concatenate under rule 8.
- **Anything else replaces** the lower value whole: an array (`[]` clears a layer's list), `false`, `null`, a string or number, a function, a `Date`, `URL` or class instance. Class tokens from lower layers under that path go with it, so an instance `closeButton: false` stays `false` over a styled layer.
- Non-plain objects are passed by reference and never merged into; plain objects and arrays in the result are copies.

Site config defaults (`configBuilder`) and page metadata (`Metadata.astro`, the layouts) merge with `mergeConfigs` too, so these rules apply there.

### Writes after the spread

Only these follow `{...merged}`:

1. `data-*` hooks;
2. values derived from position (`data-index`, connector flags);
3. values the parent derives itself, each `Omit`ted from the child's type there;
4. a composition containing the spread's own value, consumer part last (`cn(lastItemClass, item.class)`);
5. instance content the layer type `Omit`s, taken off before the merge and put back unchanged (Testimonials `quote` / `author`, Pricing `features`).

Fallback defaults (`ariaLabel`, `alt: ''`) go in the internal layer. A field the parent's script must suppress is cleared on the merged config and documented on the prop that triggers it.

**Why.** Nothing the type advertises is silently overridden.

## 4. Field or inheritance

A block extends its child's props (`extends Omit<ButtonProps, …>`) only when all three hold:

1. it renders exactly one child, as its root;
2. it `Omit`s every inherited field it controls, and redeclares (with its own JSDoc) any field it gives a new meaning;
3. it applies defaults with `mergeConfigs`, not destructuring defaults, so a consumer `icon` keeps the other defaults (ThemeToggle).

Otherwise it uses an instance field (rule 1).

## 5. Render conditions and flat props

- **Render on presence.** An optional child renders when its field is present.
  - A block may collapse an optional region by slot presence (ContactForm `aside` renders one column when `Astro.slots.has('aside')` is false), and may render nothing when all its optional children are absent (Pager).
  - **Site slots.** Where a block must hold markup the library can't type (third-party or site components with their own scripts), it takes a named slot in a skeleton region instead of a field. The slot renders bare beside the typed children, at a fixed position the block documents; an empty slot emits no markup. It adds nothing to `XProps`; the block's docs page lists it under "## Slots" (Header `left` / `right`). A site slot may also replace a documented region: when it is filled, the typed children and the default slot of that region are not rendered at all, so their content never reaches the HTML. The block decides nothing else from it (PartLayout `locked` replaces the Video and the body, and drops the Toc built from that body).
  - **Prose body.** A block whose body is prose takes it in the default slot; a `content: RichText` field is the data equivalent, and the slot replaces it when both are set. With neither, the body wrapper is not emitted (Callout).
  - A default-on child is typed `XProps | false`; `false` hides it (`closeButton?: ButtonProps | false`). A layer `false` applies only when the instance leaves the field unset.
  - **Restyle, never remove:** a media control the block's script owns is default-on without `| false`, because it is the only way to stop motion or leave a mode (Background and ContentCarousel `pauseButton` / `playButton`, Video `pipButton`). The script owns its `hidden` (rule 7).
  - `show*` is reserved for generated parts with no instance field and for position-derived flags; the list is in the registries. A flag that picks a format is a named enum (LanguageToggle `labelFormat: 'label' | 'code'`).
- **Child props live in the child's field:** `twoColumnContainer.reverseOnMobile`.
- **Child-wrapper props are flat on the parent:** `<role>Class`, `<role>Align`, `<role>Gap`, where `<role>` is the field or text prop the wrapper holds (`actionsClass`, `buttonsGap`), the derived content it holds (`eyebrowClass`), or, for a child block with no field, the block in camelCase (`pagerClass` on CollectionList).
- **A sub-element's tag is the flat prop `<role>Tag`** (`titleTag`, `textTag`); `htmlTag` is for a block's or child's own root. A `<role>Tag` set to `h1`–`h6` renders through Headline with that `htmlTag` (Item `titleTag`); a non-heading value renders the plain element.
- **The parent's own structural choices stay flat** (`imagePosition: 'left' | 'right'`).
- **A structural flag inside a child config takes a plain name** beside its siblings (`tabList.sticky`). Header `isSticky` / `isFloating` and Video `isFloating` keep their `is*` names on the block's own root. Header's flags position a skeleton wrapper the consumer `class` can't reach; unsetting the flag is how to cancel them.

## 6. Spacing and layout vocabulary

| Word          | Meaning                                                                 | Where                                                                                                 |
| ------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `air`         | padding inside a box                                                    | Container only, as `content.air`                                                                      |
| `gap`         | space between children, enum `'none' \| 'tight' \| 'normal' \| 'loose'` | any block that lays out children                                                                      |
| `spacing.gap` | raw-class escape hatch                                                  | only where the receiving element is flex or grid; `Omit<SpacingConfig, 'gap'>` elsewhere              |
| `layout`      | how a block arranges its children                                       | Container `{ type, class }`, Tabs `tabList.layout`, Hero `'centered' \| 'split'`; Image/Vector sizing |
| `orientation` | direction children flow, `'horizontal' \| 'vertical'`                   | ToggleGroup, Item, Button, Tabs                                                                       |
| `direction`   | reserved for text direction (ltr/rtl)                                   | —                                                                                                     |

## 7. Instance types and required-ness

- **Instance fields** use the child's own `XProps`. When the parent supplies some fields itself, it `Omit`s exactly those (`items: Omit<ButtonProps, 'id' | 'name'>[]`).
- **Script-written fields** count as parent-supplied: the instance type `Omit`s them and the internal layer sets their default (`hidden` on Video `pipButton`, Background and ContentCarousel `pauseButton` / `playButton`).
- **Layers** use `LayerConfig<…>` (rule 11).
- An instance field is required only when the parent renders nothing meaningful without it.
- Every advertised field has an effect.

**Why.** Child props are already optional where it matters, so `Partial<>` is a no-op or a false affordance, and it breaks API reference links.

## 8. Classes and hooks

- Class merging is add-only (tailwind-merge). Internal defaults use only utilities a consumer can cancel with a same-group counter-utility (`shadow-none`, `p-0`), with no `!important`.
- **A default a consumer replaces with another utility group is dropped, not merged.** Hero's `bg-base/60` overlay applies only while `container.background.overlayClass` is unset, because a gradient can't cancel a background colour. Setting the field, even to `''`, replaces it.
- **Positioning flags add cancellable internal defaults** before the consumer class (`tabList.sticky` → `sticky top-(--scroll-padding-top,0px) z-10 bg-background`). A sticky offset reads Header's `--scroll-padding-top` with a `0px` fallback and never writes it; in a nested scroll box the consumer cancels it with `top-0`. A sticky box taller than the viewport caps its height at the viewport minus the offset and scrolls on its own (Toc).
- **Every class a stylesheet or script selects is a hook, and hooks are `data-*`.** Dead hooks are deleted. The few class exceptions are in the registries.
- **Script and CSS state** lives in `data-*`, ARIA or `hidden`, outside any class string a consumer merges into:
  - when an ARIA state names it, the ARIA attribute alone is the hook (ContentCarousel indicators `aria-selected`; SelectableItemsGrid `aria-checked`, `aria-disabled`; the NavigationTree icon-mode toggle's `aria-expanded` rotates its chevron);
  - otherwise a `data-*` attribute; visual-only state has no ARIA counterpart (`data-revealed`);
  - both when the `data-*` adds a distinction ARIA lacks (Toc `data-active` + `aria-current="location"`);
  - shown or hidden is the `hidden` attribute (Tabs panels), or the native `open` attribute of an element that has one (Accordion's `<details>`; Modal's `<dialog>`, whose `open` its script owns through `showModal()` / `close()`, so its full-screen `flex` applies only under `open:`, and a bare consumer `display` class would show it closed).
- **Inline styles as script state** sit beside one of those records (ContentCarousel `style.visibility` beside `aria-disabled`; NavigationTree `style.display` beside `data-expanded`), so stylesheets, tests and assistive tech can read the state.
- Defaults style state through a `data-*:` or `aria-*:` variant in the internal class string, so a consumer overrides it with the same variant (`linkClass: 'data-active:text-normal'`). State consumer classes must not affect goes on a skeleton wrapper.
- **Public hooks:** a runtime `data-*` that consumer sites select is public API, listed in the registries and on the block's docs page. Renaming one is a breaking change.
- **Scroll reveal:** blocks write `data-reveal` (the element is a target) or `data-reveal="items"` (each direct child is) on a skeleton element while `reveal` is on. `RevealRuntime` writes `data-revealed` per target, `data-reveal-ready` and `data-reveal-observing` on `<html>`, and `--reveal-order` (the target's index in its entry batch) inline.
- Tailwind preflight sets `[hidden]{display:none !important}`, so hover can't reveal an attribute-hidden element. Hover and open states use a `data-open`-style attribute on a skeleton wrapper, styled in `blocks.css`.

## 9. Composite wrappers and headings

- Child wrappers are configurable through `<role>Class` (rule 5). Skeleton wrappers are fixed; a different skeleton is a different block or typed prop.
- A wrapper that pins a control over the block (Modal close button, media play/pause) is skeleton. The control is restyled through its own field.
- A composite renders titles through Headline, or through HeadlineTitle, Headline's internal title element, where the parent's content model forbids Headline's `<div>` wrapper (Accordion inside `<summary>`). Only HeadlineTitle renders `h1`–`h6`; a parent whose title has its own look sets it in an internal Headline layer that cancels the Headline look (Item, PricingTier, ConfiguratorPanel). A title that is a link (entry cards) passes the anchor through Headline's `title` slot; Headline still owns the tag and title classes.
- Headline's `htmlTag` defaults to `'h2'`; pages pass `'h1'`, and composites pass it through their `headline` field. Internal defaults differ by role: Hero and entry layouts `h1` (they open the page; one placed lower passes `headline.htmlTag`), entry cards `h3` (they sit under a section's `h2`).

## 10. Configs rendered more than once

Per-instance fields are `id`, `name`, `anchorId`, and any field the parent derives itself.

- **Decorative copy** (`aria-hidden`): the parent strips those fields from it.
- **Parent-owned field:** when every copy is real and the parent assigns the field or can't keep it unique, the type `Omit`s it (Tabs `items: Omit<ButtonProps, 'id' | 'name'>[]`; ToggleGroup option `image: Omit<ImageProps, 'id'>`, dropped at render too, for untyped data).
- **Layers:** a layer reaches every child, so `LayerConfig` (rule 11) strips `id` and `anchorId` at every depth and `name` at its top level. A nested `name` stays: a form `name` may repeat, and `icon.name` picks the icon.
- Prefer a single render where the skeleton allows it.

**Why.** No duplicate DOM ids, and no consumer `id` silently overwritten.

## 11. Layer types

Every layer is typed `LayerConfig<…>` (`packages/blocks/src/types/config.types.ts`):

```ts
type PerInstanceKey = 'id' | 'name' | 'anchorId';
type NestedPerInstanceKey = 'id' | 'anchorId';
export type LayerConfig<T> = T extends unknown
  ? { [K in keyof T as K extends PerInstanceKey ? never : K]?: StripNested<T[K]> }
  : never;
```

- **Top level:** every field is optional, and `id`, `name` and `anchorId` are gone.
- **Nested children and array elements:** `StripNested` drops `id` and `anchorId` from every object below, at any depth, layer-in-layer included. It leaves primitives, `false`, `null` and functions alone, and nested fields keep their own optionality. A nested `name` stays (rule 10).

  ```ts
  const card: LayerConfig<PostCardProps> = {
    headline: { titleClass: 'text-lg' }, // `headline: { anchorId }` is an error: it repeats on every card
  };
  const item: LayerConfig<ItemProps> = {
    icon: { name: 'heroicons:check' }, // ok: picks the icon
    actions: [{ label: 'Go', name: 'choice' }], // ok: a form name may repeat
    image: { alt: '' }, // `image: { id }` is an error
  };
  ```

  The error is an excess-property error on the nested key ("Object literal may only specify known properties"). A child type reached only through a layer needs no `Omit<…, 'id'>` of its own.

- It distributes over unions, so a discriminated child keeps its discriminant. Parent-derived fields are `Omit`ted per block on top.
- **Instance and layer each get their own type.** A shared alias names the instance shape; the layer wraps it at the field, with layer-only omissions spelled out there:

  ```ts
  type ConfiguratorTextArea = Omit<TextAreaAttributes, 'group' | 'label' | 'hideLabel' | 'value'>;
  textArea?: ConfiguratorTextArea;
  defaultTextAreaConfig?: LayerConfig<Omit<ConfiguratorTextArea, 'error'>>;
  ```

- **Parent sets the child's discriminant:** the parent's alias redefines the union so that member is the default with an optional discriminant (`{ appearance: 'radio' } | { appearance?: 'cell'; variant?: … }`). A layer type can't see sibling layers, so a cell-only field in one layer plus radio in another compiles and is ignored.
- The docs generator's `stripWrapper` unwraps `LayerConfig<…>`, `Partial<…>` and `X | false` so API reference links survive. A new alias that should link to the child's docs goes in `TYPE_LINK_ALIASES`.

## 12. Internal sub-components

A component split out of one parent:

- declares `Props` inline in its `.astro` file, outside `packages/blocks/src/types/`; it may extend a public type (`interface Props extends EntryLayoutProps {}`) but is never a bare alias of one;
- opens its frontmatter with `// Internal to <Parent>: <why it's split out>`, listing every parent when shared (`// Internal to Input, Select, …: <why>`);
- is imported only by those parents, and has no docs page or nav entry;
- has a `null` entry in the package `"exports"` (`"./primitives/Field.astro": null`), so the section wildcard doesn't expose it. `exports.test.ts` matches the `null` entries to the markers.

A public block's docs page is `apps/docs/src/content/documentation/<section>/<Block>.mdx`; the sidebar, pager, Overview and API type links all read it.

## 13. Public types and imports

- Imports follow the **Imports** convention in `AGENTS.md`. A new public module goes in `"exports"` and in the exports table in the registries.
- Public props use our own types (`VideoProps.source` is our `VideoSource`), so swapping a library doesn't change what consumers pass. Astro's own types (`HTMLAttributes`, `ImageMetadata`) are fine. When a type can't reject bad input, a `validate*` helper in `packages/blocks/src/utils/` checks it at render time.
- A media field takes a URL or an ordered list of sources in one field (`video?: string | VideoFileSource[]`). A `packages/blocks/src/utils/` helper normalises both to the list and validates it. A layer may set the whole field; an instance value replaces it (rule 3, Values).
- A styled box reuses `CellProps` and extends it; a flex or grid box re-adds `gap` under rule 6:

  ```ts
  tabList: Omit<CellProps, 'spacing'> & { spacing?: SpacingConfig; layout?; columns?; wrapperClass? }
  ```

## Checklist for a new block or prop

- [ ] Fields named per rules 1–2; children merged in rule 3's order, with only the five allowed writes after the spread.
- [ ] Optional children render on presence; default-on children are `XProps | false` unless rule 5's media-control exception applies.
- [ ] Markup the library can't type goes in a site slot (rule 5) at a documented position, never in a string prop.
- [ ] Instances `XProps` / `Omit<XProps, …>`, layers `LayerConfig<…>`, every field with an effect.
- [ ] Spacing words per rule 6; hooks `data-*` or ARIA; cancellable defaults.
- [ ] Titles through Headline with the right `htmlTag`.
- [ ] Any new class exception, public hook, `show*` flag or export added to the registries.
- [ ] `compositionContract.test.ts`, `classHooks.test.ts`, `exports.test.ts` and `apps/docs/tests/unit/siteImports.test.ts` pass.
