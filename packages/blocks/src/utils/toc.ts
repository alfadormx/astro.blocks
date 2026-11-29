import type { TocDepth, TocHeading } from '#types/toc.types';

export type TocNode = TocHeading & { children: TocNode[] };

/** Keeps headings in `minDepth..maxDepth` and nests each under the nearest preceding shallower heading. */
export function nestHeadings(
  headings: readonly TocHeading[],
  minDepth: TocDepth,
  maxDepth: TocDepth
): TocNode[] {
  const roots: TocNode[] = [];
  const stack: TocNode[] = [];
  for (const heading of headings) {
    if (heading.depth < minDepth || heading.depth > maxDepth) continue;
    const node: TocNode = { ...heading, children: [] };
    while (stack.length && stack[stack.length - 1].depth >= node.depth) stack.pop();
    (stack.length ? stack[stack.length - 1].children : roots).push(node);
    stack.push(node);
  }
  return roots;
}
