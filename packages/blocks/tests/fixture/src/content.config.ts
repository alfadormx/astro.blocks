import { fileURLToPath } from 'node:url';
import { defineBlocksCollections } from '../../../src/integration/collections/define';

export const collections = defineBlocksCollections({
  root: fileURLToPath(new URL('..', import.meta.url)),
});
