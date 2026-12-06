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

const trackTags = (html: string) => html.match(/<track\b[^>]*>/g) ?? [];

describe('Video text tracks', () => {
  it('renders one track element per html5 track with its attributes', async () => {
    const html = await render({
      source: {
        ...source,
        tracks: [
          {
            kind: 'captions',
            label: 'English',
            srcLang: 'en',
            src: '/videos/a.en.vtt',
            default: true,
          },
          { kind: 'chapters', label: 'Chapters', src: '/videos/a.chapters.vtt' },
        ],
      },
    });

    const [captions, chapters, ...rest] = trackTags(html);
    expect(rest).toEqual([]);
    expect(captions).toContain('kind="captions"');
    expect(captions).toContain('label="English"');
    expect(captions).toContain('srclang="en"');
    expect(captions).toContain('src="/videos/a.en.vtt"');
    expect(captions).toMatch(/\sdefault(\s|>|=)/);
    expect(chapters).toContain('kind="chapters"');
    expect(chapters).toContain('src="/videos/a.chapters.vtt"');
    expect(chapters).not.toContain('srclang');
    expect(chapters).not.toMatch(/\sdefault(\s|>|=)/);
  });

  it('renders no track element when the source has no tracks', async () => {
    expect(trackTags(await render({}))).toEqual([]);
  });
});
