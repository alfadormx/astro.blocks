import { describe, expect, it } from 'vitest';
import { collectionRegistryDts } from '~/integration/collections/registry';
import type { CollectionsConfig } from '~/integration/utils/configBuilder';

const config: CollectionsConfig = {
  entries: {
    courses: {
      preset: 'series',
      route: '/courses',
      path: 'src/content/courses',
      sort: 'title-asc',
    },
    lessons: { preset: 'part', series: 'courses', path: 'src/content/lessons', sort: 'date-desc' },
    posts: { preset: 'post', path: 'src/content/posts', sort: 'date-desc' },
  },
};

describe('collectionRegistryDts', () => {
  it('maps each collection to its preset', () => {
    expect(collectionRegistryDts(config)).toContain('"lessons": "part";');
  });

  it('maps each part collection to its series collection', () => {
    expect(collectionRegistryDts(config)).toMatch(
      /interface SeriesRegistry \{\n\s+"lessons": "courses";\n\s+\}/
    );
  });

  it('leaves non-part collections out of the series registry', () => {
    const series = collectionRegistryDts(config).split('interface SeriesRegistry')[1];
    expect(series).not.toContain('"posts":');
    expect(series).not.toContain('"courses":');
  });
});
