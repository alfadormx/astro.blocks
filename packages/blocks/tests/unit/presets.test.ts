import { describe, expect, it } from 'vitest';
import {
  docSchema,
  eventSchema,
  locationSchema,
  partSchema,
  postSchema,
  seriesSchema,
} from '../../src/integration/collections/presets';

describe('locationSchema', () => {
  it('turns a string into a named location', () => {
    expect(locationSchema.parse('Online')).toEqual({ name: 'Online' });
  });

  it('keeps the object form', () => {
    expect(locationSchema.parse({ name: 'Hall', lat: 1, lon: 2 })).toEqual({
      name: 'Hall',
      lat: 1,
      lon: 2,
    });
  });
});

describe('postSchema', () => {
  const post = postSchema.parse({ title: 'T', description: 'D', date: '2026-01-02' });

  it('defaults tags, featured and draft', () => {
    expect(post).toMatchObject({ tags: [], featured: false, draft: false });
  });

  it('coerces the date', () => {
    expect(post.date).toBeInstanceOf(Date);
  });

  it('requires a description', () => {
    expect(postSchema.safeParse({ title: 'T', date: '2026-01-02' }).success).toBe(false);
  });

  it('rejects the reserved slug', () => {
    expect(
      postSchema.safeParse({ title: 'T', description: 'D', date: '2026-01-02', slug: 'page' })
        .success
    ).toBe(false);
  });
});

describe('eventSchema', () => {
  it('rejects a registration URL that is not a URL', () => {
    expect(
      eventSchema.safeParse({
        title: 'T',
        description: 'D',
        start: '2030-01-01T10:00:00Z',
        registrationUrl: 'nope',
      }).success
    ).toBe(false);
  });
});

describe('docSchema', () => {
  const base = { title: 'T', description: 'D' };

  it('requires section and order', () => {
    expect(docSchema.safeParse({ ...base, order: 1 }).success).toBe(false);
    expect(docSchema.safeParse({ ...base, section: 'guides' }).success).toBe(false);
    expect(docSchema.safeParse({ ...base, section: 'guides', order: 1 }).success).toBe(true);
  });
});

describe('seriesSchema', () => {
  it('defaults chapters to an empty list', () => {
    expect(seriesSchema.parse({ title: 't', description: 'd' }).chapters).toEqual([]);
  });

  it('keeps chapters in list order', () => {
    const chapters = [
      { folder: '02-b', title: 'B' },
      { folder: '01-a', title: 'A' },
    ];
    expect(seriesSchema.parse({ title: 't', description: 'd', chapters }).chapters).toEqual(
      chapters
    );
  });

  it('requires a folder and a title on each chapter', () => {
    expect(
      seriesSchema.safeParse({ title: 't', description: 'd', chapters: [{ folder: 'a' }] }).success
    ).toBe(false);
  });
});

describe('partSchema', () => {
  it('leaves duration and order optional', () => {
    const data = partSchema.parse({ title: 't', description: 'd' });
    expect(data.duration).toBeUndefined();
    expect(data.order).toBeUndefined();
  });

  it.each([-1, 1.5])('rejects duration %s', (duration) => {
    expect(partSchema.safeParse({ title: 't', description: 'd', duration }).success).toBe(false);
  });

  const base = { title: 't', description: 'd' };
  const track = { kind: 'captions', label: 'English', srcLang: 'en', src: '/v.en.vtt' };
  const html5 = {
    provider: 'html5',
    sources: [{ src: '/v.mp4', type: 'video/mp4' }],
    poster: '/p.jpg',
    tracks: [{ ...track, default: true }],
  };

  it('accepts an html5 video with tracks', () => {
    expect(partSchema.parse({ ...base, video: html5 }).video).toEqual(html5);
  });

  it.each(['youtube', 'vimeo'])('accepts a %s video', (provider) => {
    const video = { provider, id: 'abc' };
    expect(partSchema.parse({ ...base, video }).video).toEqual(video);
  });

  it('leaves video optional', () => {
    expect(partSchema.parse(base).video).toBeUndefined();
  });

  it('rejects tracks on an embedded video', () => {
    const video = { provider: 'youtube', id: 'abc', tracks: [track] };
    expect(partSchema.safeParse({ ...base, video }).success).toBe(false);
  });

  it('rejects an unknown provider', () => {
    const video = { provider: 'dailymotion', id: 'x' };
    expect(partSchema.safeParse({ ...base, video }).success).toBe(false);
  });

  it('rejects a track of an unknown kind', () => {
    const video = { ...html5, tracks: [{ ...track, kind: 'karaoke' }] };
    expect(partSchema.safeParse({ ...base, video }).success).toBe(false);
  });
});
