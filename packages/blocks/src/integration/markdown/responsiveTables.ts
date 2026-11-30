import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri';

type HastPlugin = Extract<
  NonNullable<SatteriProcessorOptions['hastPlugins']>[number],
  { name: string }
>;

/** Wraps each Markdown `<table>` in a `[data-table-scroll]` box so a wide table scrolls instead of widening the page. */
export const responsiveTables: HastPlugin = {
  name: 'astro-blocks-responsive-tables',
  element: {
    filter: ['table'],
    visit(node, ctx) {
      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: { dataTableScroll: '' },
        children: [],
      });
    },
  },
};
