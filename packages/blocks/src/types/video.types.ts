import type { ButtonProps } from './button.types';

export type AspectRatio = 'video' | 'square' | 'portrait' | 'cinema';

/** A self-hosted file in one or more formats; the browser plays the first it supports. */
export interface VideoFileSource {
  /** URL of the media file. */
  src: string;
  /** MIME type, e.g. 'video/mp4'. */
  type?: string;
}

/** A WebVTT text track on a self-hosted video, rendered as a `<track>` element. */
export interface VideoTrack {
  /** What the track carries. */
  kind: 'captions' | 'subtitles' | 'descriptions' | 'chapters' | 'metadata';
  /** Name shown in the player's track menu. */
  label: string;
  /** Language of the track text, e.g. 'en'; required for `subtitles`. */
  srcLang?: string;
  /** URL of the `.vtt` file; a cross-origin URL needs CORS headers matching `crossorigin`. */
  src: string;
  /** Turns the track on by default; at most one per kind, with captions and subtitles counted together. */
  default?: boolean;
}

export type VideoSource =
  | { provider: 'html5'; sources: VideoFileSource[]; poster?: string; tracks?: VideoTrack[] }
  | { provider: 'youtube'; id: string }
  | { provider: 'vimeo'; id: string };

export interface VideoProps {
  /** What to play: self-hosted files (`html5`, with optional `poster` and caption `tracks`) or a YouTube or Vimeo video id. */
  source: VideoSource;
  /** Aspect ratio of the video box (default: 'video'). */
  aspectRatio?: AspectRatio;
  /** Docks the video in the bottom-right corner once it scrolls out of view (default: false). */
  isFloating?: boolean;
  /** Value of the `crossorigin` attribute on a self-hosted `<video>` (default: 'anonymous'). */
  crossorigin?: 'anonymous' | 'use-credentials';
  /** Starts playback on load. */
  autoplay?: boolean;
  /** Mutes the video; if unset, defaults to true whenever autoplay is enabled. */
  muted?: boolean;
  /** Renders the video without player controls. */
  hideControls?: boolean;
  /** Restarts playback when the video ends. */
  loop?: boolean;
  /** Additional CSS classes merged onto the video wrapper element. */
  class?: string;
  /** Horizontal alignment of the video wrapper within its container. */
  align?: 'left' | 'center' | 'right';
  /** Config for the floating player's close button, merged over the default icon button labelled 'Close floating player'; the floating player owns `hidden`. */
  pipButton?: Omit<ButtonProps, 'hidden'>;
}
