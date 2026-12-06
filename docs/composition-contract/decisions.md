# Block-family decisions

Decisions that apply to one family of blocks, on top of the [composition contract](../composition-contract.md). Read the section for the family you're changing.

## Intent and focus

Buttons, panels (ToggleGroup cells, selectable grids) and anything with a focus ring.

- Panel intent covers the selected state and focus ring of every panel kind, `neutral` included.
- Neutral uses the `--color-emphasis` family. `--color-border-emphasis` is decorative and carries no state.
- Every focus ring colour comes from `focusRingClass(intent)` in `packages/blocks/src/utils/intentStyles.ts`, Button included. Button's link variant keeps its `currentColor` base ring.
- Tabs aren't panels: style the active tab through `tabs.activeItemConfig`.

## Form fields

Input, Select, Checkbox, CheckboxGroup, TextArea.

- All five render label, help and error through the internal `Field`. Shared props live in `FieldBaseProps` (`packages/blocks/src/types/field.types.ts`).
- Input, Select and TextArea take their control classes from `fieldControlClass` in `packages/blocks/src/utils/field.ts`. Checkbox and CheckboxGroup build their own box, because a check box has no text-control padding, height or placeholder to share.
- **Required marker.** `required` renders `<span aria-hidden="true" data-field-required>*</span>` after the label text; the native `required` attribute conveys it to assistive tech. Restyle it through `labelClass` with `[&_[data-field-required]]:…`.
- Help and error ids are `<id>-help` and `<id>-error`, listed first in `aria-describedby`, then the consumer's ids, each once. `error` forces `aria-invalid="true"`.

## Header layout

- The Logo renders once, as the middle child of `[data-header-row]` (`flex flex-wrap items-center`). Header `class` merges into that row.
- Both zones are `flex-1 basis-0`; the right zone is `justify-end`.
- The logo is centred while both zones fit, otherwise pushed toward the narrower side. Zones stay clear of the logo.
- Labels stay on one line and controls keep their content width. When the zones don't fit, a zone moves to its own line; a zone wider than the row wraps its own controls.
- A floating header grows taller; offsetting page content is the consumer's job.
- Zone order: left is the `left` slot, `leftButtons`, the left nav; right is the right nav, LanguageToggle, ThemeToggle, `rightButtons`, the `right` slot. Site slots sit at the zone's outer edge. Both zones render when empty, so the logo stays centred; each carries `data-header-zone`.

## Entry cards

PostCard, CaseStudyCard, EventCard and SeriesCard, through the internal EntryCardBase.

- The eyebrow row (the derived eyebrow and the badge) and the footer row (the lead and the tags) are skeleton wrappers. Each holds several derived parts, not one child, list or slot, so neither takes a `<role>Class`. Restyle the parts through `eyebrowClass` and `tagsClass`.
- `badge` is a Badge instance on every card and entry layout. EventCard's past badge is an internal layer (`neutral`, `pastLabel` or the per-language string) that the instance merges over and wins. On a layout the badge sits over the cover's top-start corner, or above the title without a cover; the cover wrapper (`data-entry-cover`) is emitted only with a badge.
- Site data reaches a card only through the `card` mapper on `renderList` and `getFeatured`: `(data) => Partial<card props>`, merged over the projected card, with `undefined` keeping the projected value, and `href`, `langCode` and `preset` always the projection's. Card and layout props stay closed, with no `data`, `key` or index signature, because CollectionList and the cards would ignore those fields. On entry pages, extra fields go through existing props (`badge`, `tags`, `image`) or the default slot.
- SeriesCard's eyebrow is its facts, `partCount` and `duration` (`3 parts · 1 h 05`): raw values the card formats, each hidden by `0` or `false`. Aggregates reach the card through the projection, with one series tree load per list, never through the mapper's argument.
- `renderList` and `getFeatured` take `sort: (a, b) => number` over entry data, a stable sort after the config sort and before pagination or `n`; `getFeatured` also takes `filter`. Paginated lists take no filter, because page counts would drift from `collectionPages`.

## Entry layouts

PostLayout, CaseStudyLayout, EventLayout, SeriesLayout and PartLayout, through the internal EntryLayoutBase.

- **Rows and cells.** The base renders its `header` slot (the meta row, `data-entry-meta`) and its internal `nav` (start) and `toc` (end) slots before deciding on their wrappers, so a conditional child that renders nothing leaves no empty row or cell. The grid is added only when `nav` or `toc` renders.
- **Sidebars.** SeriesLayout and PartLayout put SeriesNavigation in `nav` and Toc in `toc`, both sticky by default and `| false`. The Toc cell is hidden below `lg`, and the Toc renders only when `nestHeadings` finds a heading within its depths.
- **Gated region.** PartLayout's `locked` slot is the gate: filled, it renders bare where the Video and body would be, the base skips the body wrapper (`omitBody`, internal), and the Toc is dropped because its headings come from the gated body. There is no `locked` prop; the page chooses between `<Content />` and the slot, so the library never decides access. The gate closes only when the slot renders something, because a conditional `slot="locked"` still counts for `slots.has`. Pages write the body and the slot as two expressions: a ternary puts both branches in `locked`. Headline, meta row, pagers and navigation still render.
- **Neighbours.** PartLayout derives both pagers and the navigation from one `index`, keyed on the part flagged `current`. Every neighbour is linked; a gated target page gates itself.

## Configurator categories

A category holds identity (`name`, `heading`, `camera`, `triggerButton`), content (`options`, `value`, `fieldLabel`) and selection semantics (`mode`, `min`, `max`). Appearance goes in `toggleGroup` / `itemsGrid` / `textArea`, so the three `default…Config` layers stay symmetric.

## Per-language content

- Copy a visitor may need to read in a language other than the page's (LanguageBanner `messages`) is a `Record<string, RichText>` keyed by `I18N` code. The block renders every entry with its `lang` and `hidden`, and a script reveals one at runtime.
- All other copy is a resolved string from `useCopy`.
