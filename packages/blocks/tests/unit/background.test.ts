import { describe, expectTypeOf, it } from 'vitest';
import type { BackgroundProps } from '~/types/background.types';

describe('background props', () => {
  it('pauseButton rejects hidden, which the video toggle owns', () => {
    const props: BackgroundProps = {
      video: '/video.mp4',
      pauseButton: {
        // @ts-expect-error the video toggle owns hidden
        hidden: true,
      },
    };
    expectTypeOf(props).toBeObject();
  });

  it('playButton rejects hidden, which the video toggle owns', () => {
    const props: BackgroundProps = {
      video: '/video.mp4',
      playButton: {
        // @ts-expect-error the video toggle owns hidden
        hidden: true,
      },
    };
    expectTypeOf(props).toBeObject();
  });
});
