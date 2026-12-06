import fs from 'node:fs';

export const expand = (pattern: string): string[] => {
  const match = pattern.match(/\{([^{}]*)\}/);
  if (!match) return [pattern];
  const [whole, options] = match;
  return options.split(',').flatMap((option) => expand(pattern.replace(whole, option)));
};

const css = fs.readFileSync(new URL('../../../src/styles/blocks.css', import.meta.url), 'utf8');

export const safelist = new Set(
  [...css.matchAll(/@source inline\('([^']+)'\)/g)].flatMap(([, pattern]) => expand(pattern))
);
