import { describe, expect, it } from 'vitest';
import type { VideoSource, VideoTrack } from '~/types/video.types';
import {
  inferVideoType,
  resolveVideoSources,
  validateBackgroundVideo,
  validateVideoSource,
} from '~/utils/video';

const html5: VideoSource = { provider: 'html5', sources: [{ src: '/videos/flower.mp4' }] };

describe('validateVideoSource', () => {
  const throwCases: Array<{ name: string; input: VideoSource; expected: RegExp }> = [
    { name: 'message prefix', input: { provider: 'youtube', id: '' }, expected: /^video: / },
    {
      name: 'empty sources',
      input: { provider: 'html5', sources: [] },
      expected: /at least one entry/,
    },
    {
      name: 'blank src',
      input: { provider: 'html5', sources: [{ src: ' ' }] },
      expected: /sources\[0\] needs a non-empty src/,
    },
    {
      name: 'empty youtube id',
      input: { provider: 'youtube', id: '' },
      expected: /youtube source needs a non-empty id/,
    },
    {
      name: 'blank vimeo id',
      input: { provider: 'vimeo', id: '  ' },
      expected: /vimeo source needs a non-empty id/,
    },
    {
      name: 'unknown provider',
      input: { provider: 'dailymotion', id: 'x' } as unknown as VideoSource,
      expected: /unknown provider "dailymotion"/,
    },
  ];

  it.each(throwCases)('throws on $name', ({ input, expected }) => {
    expect(() => validateVideoSource(input)).toThrow(expected);
  });

  it.each<VideoSource>([
    html5,
    {
      provider: 'html5',
      sources: [{ src: '/a.webm', type: 'video/webm' }, { src: '/a.mp4' }],
      poster: '/p.jpg',
    },
    { provider: 'youtube', id: 'bTqVqk7FSmY' },
    { provider: 'vimeo', id: '76979871' },
  ])('accepts %j', (input) => {
    expect(() => validateVideoSource(input)).not.toThrow();
  });
});

describe('validateVideoSource tracks', () => {
  const withTracks = (tracks: VideoTrack[]): VideoSource => ({ ...html5, tracks });
  const en = { label: 'English', srcLang: 'en', src: '/v/en.vtt' };
  const fr = { label: 'Français', srcLang: 'fr', src: '/v/fr.vtt' };

  it.each<{ name: string; tracks: VideoTrack[]; expected: RegExp }>([
    {
      name: 'two default captions',
      tracks: [
        { kind: 'captions', ...en, default: true },
        { kind: 'captions', ...fr, default: true },
      ],
      expected: /tracks\[1\] is a second default captions or subtitles track/,
    },
    {
      name: 'a default caption and a default subtitle',
      tracks: [
        { kind: 'captions', ...en, default: true },
        { kind: 'subtitles', ...fr, default: true },
      ],
      expected: /tracks\[1\] is a second default captions or subtitles track/,
    },
    {
      name: 'two default chapters',
      tracks: [
        { kind: 'chapters', ...en, default: true },
        { kind: 'chapters', ...fr, default: true },
      ],
      expected: /tracks\[1\] is a second default chapters track/,
    },
    {
      name: 'a blank track src',
      tracks: [{ kind: 'captions', ...en, src: ' ' }],
      expected: /tracks\[0\] needs a non-empty src/,
    },
    {
      name: 'a blank track label',
      tracks: [{ kind: 'captions', ...en, label: '' }],
      expected: /tracks\[0\] needs a non-empty label/,
    },
    {
      name: 'subtitles without srcLang',
      tracks: [{ kind: 'subtitles', label: 'English', src: '/v/en.vtt' }],
      expected: /tracks\[0\] is subtitles and needs a srcLang/,
    },
    {
      name: 'an unknown kind',
      tracks: [{ kind: 'karaoke', ...en } as unknown as VideoTrack],
      expected: /tracks\[0\] has unknown kind "karaoke"/,
    },
  ])('throws on $name', ({ tracks, expected }) => {
    expect(() => validateVideoSource(withTracks(tracks))).toThrow(expected);
  });

  it.each<{ name: string; tracks: VideoTrack[] }>([
    { name: 'no tracks', tracks: [] },
    {
      name: 'one default per kind group',
      tracks: [
        { kind: 'captions', ...en, default: true },
        { kind: 'subtitles', ...fr },
        { kind: 'descriptions', ...en, default: true },
        { kind: 'chapters', ...en, default: true },
      ],
    },
    {
      name: 'several default metadata tracks',
      tracks: [
        { kind: 'metadata', ...en, default: true },
        { kind: 'metadata', ...fr, default: true },
      ],
    },
  ])('accepts $name', ({ tracks }) => {
    expect(() => validateVideoSource(withTracks(tracks))).not.toThrow();
  });
});

describe('inferVideoType', () => {
  it.each([
    ['/v/clip.mp4', 'video/mp4'],
    ['/v/clip.m4v', 'video/mp4'],
    ['/v/clip.webm', 'video/webm'],
    ['/v/clip.ogv', 'video/ogg'],
    ['/v/clip.ogg', 'video/ogg'],
    ['/v/clip.mov', 'video/quicktime'],
    ['/v/CLIP.WEBM', 'video/webm'],
    ['https://cdn.test/clip.webm?v=2', 'video/webm'],
    ['https://cdn.test/clip.mp4#t=5', 'video/mp4'],
  ])('maps %s to %s', (src, type) => {
    expect(inferVideoType(src)).toBe(type);
  });

  it.each([
    'https://www.pexels.com/download/video/2646392/',
    '/v/clip.avi',
    'https://cdn.test/v1.2/clip',
    '/v/clip',
  ])('returns undefined for %s', (src) => {
    expect(inferVideoType(src)).toBeUndefined();
  });
});

describe('validateBackgroundVideo', () => {
  it.each([undefined, '', '/v/clip.mp4', [{ src: '/v/clip.mp4' }]])('accepts %j', (video) => {
    expect(() => validateBackgroundVideo(video)).not.toThrow();
  });

  it('throws on an empty list', () => {
    expect(() => validateBackgroundVideo([])).toThrow(
      /^video: background\.video needs at least one source/
    );
  });

  it('throws on a blank src naming its index', () => {
    expect(() => validateBackgroundVideo([{ src: '/a.webm' }, { src: ' ' }])).toThrow(
      /background\.video\[1\] needs a non-empty src/
    );
  });
});

describe('resolveVideoSources', () => {
  it('keeps an explicit type verbatim', () => {
    const type = 'video/webm; codecs="vp9"';
    expect(resolveVideoSources([{ src: '/a.webm', type }])).toEqual([{ src: '/a.webm', type }]);
  });

  it('infers a missing type per entry', () => {
    expect(resolveVideoSources([{ src: '/a.webm' }, { src: '/a.mp4' }])).toEqual([
      { src: '/a.webm', type: 'video/webm' },
      { src: '/a.mp4', type: 'video/mp4' },
    ]);
  });

  it('infers the type of a single URL', () => {
    expect(resolveVideoSources('/a.webm')).toEqual([{ src: '/a.webm', type: 'video/webm' }]);
  });
});
