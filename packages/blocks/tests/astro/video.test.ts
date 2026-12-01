import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vitest';
import Video from '~/components/blocks/primitives/Video.astro';

const source = { provider: 'html5', sources: [{ src: '/videos/a.mp4', type: 'video/mp4' }] };

const render = async (props: Record<string, unknown>) => {
  const container = await AstroContainer.create();
  return container.renderToString(Video, { props: { source, ...props } });
};

const pipButton = (html: string) => html.match(/<button\b[^>]*data-video-pip-close[^>]*>/)?.[0];

describe('Video floating close button', () => {
  it('names the close button by default', async () => {
    expect(pipButton(await render({ isFloating: true }))).toContain(
      'aria-label="Close floating player"'
    );
  });

  it('lets pipButton override the label', async () => {
    const button = pipButton(
      await render({ isFloating: true, pipButton: { 'aria-label': 'Stop floating' } })
    );

    expect(button).toContain('aria-label="Stop floating"');
    expect(button).not.toContain('Close floating player');
  });
});
