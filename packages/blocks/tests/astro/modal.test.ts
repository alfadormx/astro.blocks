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

const root = (html: string) => html.match(/<div\b[^>]*\bdata-modal(?=[\s>])[^>]*>/)?.[0] ?? '';

describe('Modal open state', () => {
  it('renders a closed modal hidden, with no inline display', async () => {
    const tag = root(await render());

    expect(tag).toMatch(/\shidden(?=[\s>])/);
    expect(tag).not.toMatch(/style=/);
  });

  it('renders an open modal without hidden', async () => {
    const tag = root(await render({ open: true }));

    expect(tag).not.toMatch(/\shidden(?=[\s>=])/);
    expect(tag).not.toMatch(/style=/);
  });
});
