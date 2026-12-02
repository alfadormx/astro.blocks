import { getContainerRenderer } from '@astrojs/mdx/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { describe, expect, it } from 'vitest';
import Callout from '~/components/blocks/primitives/Callout.astro';
import CalloutEntry from './fixtures/calloutEntry.mdx';

const render = async (props: Record<string, unknown> = {}, slots?: Record<string, string>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Callout, { props, slots });
};

const DEFAULT_ICONS = {
  primary: 'information-circle',
  secondary: 'information-circle',
  tertiary: 'information-circle',
  accent: 'light-bulb',
  success: 'check-circle',
  warning: 'exclamation-triangle',
  error: 'x-circle',
  neutral: 'information-circle',
} as const;

const SURFACE = {
  primary: ['bg-primary/10', 'border-l-primary'],
  secondary: ['bg-secondary/10', 'border-l-secondary'],
  tertiary: ['bg-tertiary/10', 'border-l-tertiary'],
  accent: ['bg-accent/10', 'border-l-accent'],
  success: ['bg-success/10', 'border-l-success'],
  warning: ['bg-warning/10', 'border-l-warning'],
  error: ['bg-error/10', 'border-l-error'],
  neutral: ['bg-surface', 'border-l-border-emphasis'],
} as const;

const iconOf = (html: string) => html.match(/<svg[^>]*data-icon="([^"]+)"/)?.[1];

describe('Callout', () => {
  for (const intent of Object.keys(SURFACE) as Array<keyof typeof SURFACE>) {
    it(`the ${intent} intent renders its surface classes and default icon`, async () => {
      const html = await render({ intent }, { default: '<p>Body</p>' });
      const root = html.match(/<div[^>]*data-callout[^>]*>/)?.[0] ?? '';
      for (const cls of SURFACE[intent]) expect(root).toContain(cls);
      expect(iconOf(html)).toBe(`heroicons:${DEFAULT_ICONS[intent]}`);
    });
  }

  it('defaults to the neutral intent', async () => {
    expect(await render({}, { default: 'Body' })).toContain('data-intent="neutral"');
  });

  it('icon false renders no icon', async () => {
    const html = await render({ icon: false }, { default: 'Body' });
    expect(html).not.toContain('data-callout-icon');
    expect(html).not.toContain('<svg');
  });

  it('an icon class keeps the default icon name', async () => {
    const html = await render(
      { intent: 'success', icon: { class: 'size-8' } },
      { default: 'Body' }
    );
    expect(iconOf(html)).toBe('heroicons:check-circle');
    expect(html).toMatch(/<svg[^>]*class="[^"]*size-8/);
  });

  it('the icon is hidden from assistive tech unless it has an aria label', async () => {
    expect(await render({}, { default: 'Body' })).toMatch(/<svg[^>]*aria-hidden="true"/);
    const labelled = await render({ icon: { ariaLabel: 'Warning' } }, { default: 'Body' });
    expect(labelled).toMatch(/<svg[^>]*aria-label="Warning"/);
    expect(labelled).not.toMatch(/<svg[^>]*aria-hidden/);
  });

  it('the root is a note', async () => {
    expect(await render({}, { default: 'Body' })).toMatch(/<div[^>]*role="note"/);
  });

  it('slot children render inside the body', async () => {
    const html = await render({}, { default: '<p>Body</p>' });
    expect(html.slice(html.indexOf('data-callout-body'))).toMatch(/^[^<]*<p>Body<\/p><\/div>/);
  });
});

describe('Callout title, content and image', () => {
  const image = {
    src: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
    alt: 'Author',
    width: 48,
    height: 48,
  };

  it('a title renders only when set and labels the note', async () => {
    const html = await render({ title: 'Heads up' }, { default: 'Body' });
    const id = html.match(/<p[^>]*data-callout-title[^>]*id="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(html).toMatch(new RegExp(`<div[^>]*role="note"[^>]*aria-labelledby="${id}"`));
    expect(html).toMatch(/<p[^>]*data-callout-title[^>]*>Heads up<\/p>/);
  });

  it('without a title there is no title element and no label reference', async () => {
    const html = await render({}, { default: 'Body' });
    expect(html).not.toContain('data-callout-title');
    expect(html).not.toContain('aria-labelledby');
  });

  it('a root id seeds the title id', async () => {
    const html = await render({ id: 'tip', title: 'Tip' }, { default: 'Body' });
    expect(html).toContain('aria-labelledby="tip-title"');
    expect(html).toMatch(/<p[^>]*id="tip-title"/);
  });

  it('a title class merges onto the title', async () => {
    const html = await render({ title: 'Tip', titleClass: 'uppercase' }, { default: 'Body' });
    expect(html).toMatch(/<p[^>]*data-callout-title[^>]*class="[^"]*uppercase/);
  });

  it('content renders block markdown as paragraphs', async () => {
    const html = await render({ content: 'One\n\nTwo' });
    const body = html.slice(html.indexOf('data-callout-body'));
    expect(body).toContain('<p>One</p>');
    expect(body).toContain('<p>Two</p>');
  });

  it('slot children replace content', async () => {
    const html = await render({ content: 'From prop' }, { default: '<p>From slot</p>' });
    expect(html).toContain('From slot');
    expect(html).not.toContain('From prop');
  });

  it('no slot and no content emits no body', async () => {
    expect(await render({ title: 'Only a title' })).not.toContain('data-callout-body');
  });

  it('an image replaces the icon', async () => {
    const html = await render({ intent: 'success', image }, { default: 'Body' });
    expect(html).toMatch(/<div[^>]*data-callout-icon[^>]*>[\s\S]*<img [^>]*alt="Author"/);
    expect(html).not.toContain('<svg');
  });
});

describe('Callout in MDX', () => {
  const renderMdx = async () => {
    const renderers = await loadRenderers([getContainerRenderer()]);
    const container = await AstroContainer.create({ renderers });
    return container.renderToString(CalloutEntry);
  };
  const callout = (html: string, id: string) => {
    const start = html.indexOf(`id="${id}"`);
    const end = html.indexOf('role="note"', start);
    return html.slice(start, end === -1 ? undefined : end);
  };

  it('indented multiline children become one paragraph', async () => {
    const body = callout(await renderMdx(), 'multiline');
    expect(body.match(/<p>/g)).toHaveLength(1);
    expect(body).toContain('help\nprospects believe');
  });

  it('a one-line child with bold renders inline bold', async () => {
    expect(callout(await renderMdx(), 'one-line')).toContain('<strong>Key reminder</strong>');
  });

  it('an indented list inside a callout renders a ul', async () => {
    const body = callout(await renderMdx(), 'list');
    expect(body).toMatch(/<ul>\s*<li>Keep your thoughts in order<\/li>/);
  });

  it('two paragraphs render two p elements', async () => {
    expect(callout(await renderMdx(), 'two-paragraphs').match(/<p>/g)).toHaveLength(2);
  });

  it('raw span and br children pass through', async () => {
    const body = callout(await renderMdx(), 'raw-html');
    expect(body).toContain('<strong>[your story]</strong><br');
    expect(body).toContain('<span class="text-center">');
  });

  it('no callout body renders as a code block', async () => {
    const html = await renderMdx();
    expect(html).not.toContain('<pre');
    expect(html).not.toContain('<code');
  });
});
