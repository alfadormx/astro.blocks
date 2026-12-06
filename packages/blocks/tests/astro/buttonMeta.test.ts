import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Button from '~/components/blocks/primitives/Button.astro';

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Button, { props: { label: 'Setup', href: '/setup', ...props } });
};

const buttonClass = (html: string) => html.match(/<a\b[^>]*class="([^"]*)"/)?.[1] ?? '';
const metaSpan = (html: string) => html.match(/<span[^>]*data-button-meta[^>]*>([^<]*)<\/span>/);

describe('Button meta', () => {
  it('renders meta after the label', async () => {
    const html = await render({ meta: '5 min' });
    expect(metaSpan(html)?.[1]).toBe('5 min');
    expect(html.indexOf('Setup')).toBeLessThan(html.indexOf('data-button-meta'));
  });

  it('keeps the button size it has without meta', async () => {
    expect(buttonClass(await render({ meta: '5 min' }))).toBe(buttonClass(await render({})));
  });

  it('merges metaClass onto the meta span', async () => {
    const html = await render({ meta: '5 min', metaClass: 'text-sm' });
    const tag = metaSpan(html)?.[0] ?? '';
    expect(tag).toContain('text-sm');
    expect(tag).not.toContain('text-xs');
  });

  it('renders no meta span without meta', async () => {
    expect(await render({ metaClass: 'text-sm' })).not.toContain('data-button-meta');
  });

  it('renders meta before a right-hand icon', async () => {
    const html = await render({
      meta: '5 min',
      icon: { name: 'mdi:chevron-right' },
      iconPosition: 'right',
    });
    expect(html.indexOf('data-button-meta')).toBeGreaterThan(-1);
    expect(html.indexOf('data-button-meta')).toBeLessThan(html.indexOf('<svg'));
  });
});
