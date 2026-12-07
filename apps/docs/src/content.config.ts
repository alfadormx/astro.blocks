import { z } from 'astro/zod';
import { defineBlocksCollections } from '@alfadormx/blocks/content';

export const collections = defineBlocksCollections({
  extend: {
    courses: z.object({ popular: z.boolean().default(false) }),
    lessons: z.object({ free: z.boolean().default(false) }),
  },
});
