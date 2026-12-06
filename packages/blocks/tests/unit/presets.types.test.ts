import type { z } from 'astro/zod';
import { describe, expectTypeOf, it } from 'vitest';
import type { partSchema } from '~/integration/collections/presets';
import type { VideoSource } from '~/types/video.types';

describe('preset types', () => {
  it('types the part video as a VideoSource', () => {
    expectTypeOf<NonNullable<z.output<typeof partSchema>['video']>>().toEqualTypeOf<VideoSource>();
  });
});
