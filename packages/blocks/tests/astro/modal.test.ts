import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Modal from '~/components/blocks/layout/Modal.astro';

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(Modal, {
    props: { id: 'm', ...props },
    slots: { default: '<p>Body</p>' },
  });
};

const root = (html: string) => html.match(/<dialog\b[^>]*>/)?.[0] ?? '';
const panel = (html: string) => html.match(/<div\b[^>]*\bdata-modal-content\b[^>]*>/)?.[0] ?? '';

describe('Modal markup', () => {
  it('renders the root as a dialog carrying data-modal', async () => {
    const tag = root(await render());

    expect(tag).toMatch(/\bdata-modal(?=[\s>])/);
    expect(tag).toMatch(/\sid="m"/);
  });

  it('spreads consumer attributes onto the dialog', async () => {
    const html = await render({ 'aria-label': 'Site menu', 'data-test': 'x' });

    expect(root(html)).toMatch(/\saria-label="Site menu"/);
    expect(root(html)).toMatch(/\sdata-test="x"/);
    expect(panel(html)).not.toMatch(/aria-label/);
  });

  it('leaves the dialog role to the dialog element, not the panel', async () => {
    const html = await render();

    expect(panel(html)).not.toBe('');
    expect(html).not.toMatch(/role="dialog"/);
    expect(html).not.toMatch(/aria-modal/);
  });

  it('keeps the data-modal-content and data-modal-close hooks', async () => {
    const html = await render();

    expect(html).toMatch(/\bdata-modal-content\b/);
    expect(html).toMatch(/\bdata-modal-close\b/);
  });
});

describe('Modal open state', () => {
  it('renders a closed modal without open, hidden or inline display', async () => {
    const tag = root(await render());

    expect(tag).not.toBe('');
    expect(tag).not.toMatch(/\sopen(?=[\s>=])/);
    expect(tag).not.toMatch(/\shidden(?=[\s>=])/);
    expect(tag).not.toMatch(/style=/);
    expect(tag).not.toMatch(/data-open-on-load/);
  });

  it('renders an open modal closed, marked for the script to open as a modal', async () => {
    const tag = root(await render({ open: true }));

    expect(tag).not.toBe('');
    expect(tag).not.toMatch(/\sopen(?=[\s>=])/);
    expect(tag).toMatch(/\sdata-open-on-load(?=[\s>=])/);
  });
});
