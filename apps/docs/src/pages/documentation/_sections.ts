/** The overview's blurb for each docs chapter, keyed by its folder in config.yaml. */
export const chapterDescriptions: Record<string, string> = {
  guides: 'How to install the library, compose blocks, and write content and copy for them.',
  demos: 'Tours of the demo sites, pulling each section apart into the blocks it is built from.',
  base: 'Foundational design tokens the rest of the library is built on.',
  primitives: 'The smallest building blocks, used directly or inside composites.',
  layout: 'Structural containers that arrange content on the page.',
  composite: 'Higher-level blocks that compose primitives into ready-made sections.',
  utilities: 'Browser-side helpers that sit beside the blocks, such as URL state.',
};
