import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Configurator from '~/components/blocks/composite/Configurator.astro';
import type { ConfiguratorProps } from '~/types/configurator.types';

const categories: ConfiguratorProps['categories'] = [
  {
    name: 'metal',
    panel: 'toggle',
    heading: 'Choose *your* metal',
    options: [
      { code: 'yellow', label: 'Yellow gold', selected: true },
      { code: 'white', label: 'White gold' },
    ],
  },
];

const render = async (props: Partial<ConfiguratorProps> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(Configurator, {
    props: { categories, modelViewer: { src: '/ring.glb', label: 'Ring' }, ...props },
  });
};

describe('Configurator panel heading', () => {
  it('renders the heading as an h3 through Headline, labelling the control', async () => {
    const html = await render();
    const id = html.match(/aria-labelledby="([^"]*-heading-0)"/)?.[1];

    expect(id).toBeDefined();
    expect(html).toMatch(
      new RegExp(
        `<div [^>]*id="${id}"[^>]*data-headline[^>]*>\\s*<h3 [^>]*>Choose \\*your\\* metal</h3>`
      )
    );
  });

  it('renders the heading at headingTag', async () => {
    const html = await render({ headingTag: 'h4' });

    expect(html).toMatch(/data-headline[^>]*>\s*<h4 [^>]*>Choose \*your\* metal<\/h4>/);
  });

  it('puts headingClass after the heading defaults', async () => {
    const html = await render({ headingClass: 'mb-0 text-xs' });

    expect(html).toMatch(/<h3 class="[^"]*\bmb-0\b[^"]*">/);
    expect(html).not.toMatch(/<h3 class="[^"]*\b(mb-4|text-lg)\b/);
  });
});

describe('Configurator panel heading alignment', () => {
  it('inherits the panel alignment instead of forcing left', async () => {
    const html = await render();
    const wrappers = [...html.matchAll(/<div [^>]*class="([^"]*)"[^>]*data-headline/g)].map(
      (m) => m[1]
    );

    expect(wrappers.length).toBeGreaterThan(0);
    for (const wrapper of wrappers) expect(wrapper).not.toMatch(/\btext-left\b/);
  });
});
