import { z } from 'astro/zod';

const imageSchema = z.object({ src: z.string(), alt: z.string() });

export const locationSchema = z
  .union([
    z.string(),
    z.object({
      name: z.string(),
      address: z.string().optional(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      zoom: z.number().optional(),
    }),
  ])
  .transform((v) => (typeof v === 'string' ? { name: v } : v));

export const baseEntrySchema = z.object({
  title: z.string(),
  description: z.string(),
  cover: imageSchema.optional(),
  ogImage: imageSchema.optional(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  slug: z
    .string()
    .refine((s) => s !== 'page', 'slug `page` is reserved')
    .optional(),
});

export const postSchema = baseEntrySchema.extend({
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  author: z.string().optional(),
});

export const caseStudySchema = baseEntrySchema.extend({
  date: z.coerce.date(),
  client: z.string(),
  results: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  location: locationSchema.optional(),
  gallery: z.array(imageSchema).optional(),
});

export const eventSchema = baseEntrySchema.extend({
  start: z.coerce.date(),
  end: z.coerce.date().optional(),
  timezone: z.string().optional(),
  location: locationSchema.optional(),
  registrationUrl: z.url().optional(),
});

export const docSchema = baseEntrySchema.extend({
  section: z.string(),
  order: z.number(),
});

export const seriesSchema = baseEntrySchema.extend({
  chapters: z.array(z.object({ folder: z.string(), title: z.string() })).default([]),
});

const videoTrackSchema = z.strictObject({
  kind: z.enum(['captions', 'subtitles', 'descriptions', 'chapters', 'metadata']),
  label: z.string(),
  srcLang: z.string().optional(),
  src: z.string(),
  default: z.boolean().optional(),
});

// Strict objects: `tracks` on an embed would otherwise be stripped silently.
export const videoSourceSchema = z.discriminatedUnion('provider', [
  z.strictObject({
    provider: z.literal('html5'),
    sources: z.array(z.strictObject({ src: z.string(), type: z.string().optional() })).min(1),
    poster: z.string().optional(),
    tracks: z.array(videoTrackSchema).optional(),
  }),
  z.strictObject({ provider: z.literal('youtube'), id: z.string() }),
  z.strictObject({ provider: z.literal('vimeo'), id: z.string() }),
]);

export const partSchema = baseEntrySchema.extend({
  duration: z.number().int().nonnegative().optional(),
  order: z.number().optional(),
  video: videoSourceSchema.optional(),
});

export const presetSchemas = {
  post: postSchema,
  caseStudy: caseStudySchema,
  event: eventSchema,
  doc: docSchema,
  series: seriesSchema,
  part: partSchema,
};
export type PresetSchemas = typeof presetSchemas;
