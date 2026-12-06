import { fileURLToPath } from 'node:url';
import { z } from 'astro/zod';
import { defineBlocksCollections } from '../../../src/integration/collections/define';

export const collections = defineBlocksCollections({
  root: fileURLToPath(new URL('..', import.meta.url)),
  extend: {
    notes: z.object({ series: z.string().optional(), isFree: z.boolean().default(false) }),
    courses: z.object({ free: z.boolean().default(false) }),
    lessons: z.object({ free: z.boolean().default(false) }),
  },
});
