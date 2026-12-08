// The fixture's generated registry lives in the excluded `.astro/`; this mirrors its config.yaml.
declare namespace AstroBlocks {
  interface CollectionRegistry {
    posts: 'post';
    notes: 'post';
    courses: 'series';
    lessons: 'part';
    guides: 'part';
  }
  interface SeriesRegistry {
    lessons: 'courses';
  }
}
