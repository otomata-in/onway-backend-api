import { z } from 'zod';
import {
  MediaPurposeSchema,
  MediaStatusSchema,
  MediaTypeSchema,
} from '../enums.js';

// ============================================================================
// Direct Presigned S3/R2 Media Upload & Ordering DTOs (00 D-07, 00 §14, 04 §2.6)
// ============================================================================

export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024; // 15,728,640 bytes (15 MB)
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 104,857,600 bytes (100 MB)
export const MAX_MEDIA_ITEMS_PER_LISTING = 16; // 15 photos + 1 video

// Explicitly excludes 'image/svg+xml' per AGENTS.md §4 security invariant
export const AllowedUploadMimeSchema = z.enum([
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
]);
export type AllowedUploadMime = z.infer<typeof AllowedUploadMimeSchema>;
export const AllowedUploadMime = AllowedUploadMimeSchema.enum;

export const UploadHttpMethodSchema = z.enum(['PUT']);
export type UploadHttpMethod = z.infer<typeof UploadHttpMethodSchema>;

export const PresignUploadBodySchema = z
  .object({
    purpose: MediaPurposeSchema,
    listingId: z.string().uuid().optional(),
    type: MediaTypeSchema.default('IMAGE'),
    mimeType: AllowedUploadMimeSchema,
    sizeBytes: z.number().int().positive().max(MAX_VIDEO_UPLOAD_BYTES),
    takenInApp: z.boolean().default(false),
    clientExifCapturedAt: z.string().datetime().optional(),
  })
  .superRefine((body, ctx) => {
    if (body.purpose === 'LISTING' && !body.listingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['listingId'],
        message: "listingId is required when purpose is 'LISTING'",
      });
    }

    const isVideoMime = body.mimeType === 'video/mp4';
    if (body.type === 'IMAGE' && isVideoMime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mimeType'],
        message:
          "IMAGE uploads must use 'image/jpeg', 'image/png', or 'image/webp'",
      });
    }
    if (body.type === 'VIDEO' && !isVideoMime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mimeType'],
        message: "VIDEO uploads must use 'video/mp4'",
      });
    }
    if (body.type === 'IMAGE' && body.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sizeBytes'],
        message: `IMAGE uploads must not exceed ${MAX_IMAGE_UPLOAD_BYTES} bytes (15 MB)`,
      });
    }
  });
export type PresignUploadBody = z.infer<typeof PresignUploadBodySchema>;

export const PresignUploadResponseSchema = z.object({
  mediaId: z.string().uuid(),
  uploadUrl: z.string().url(),
  method: UploadHttpMethodSchema,
  requiredHeaders: z.record(z.string(), z.string()),
  objectKey: z.string().min(1),
  expiresAt: z.string().datetime(),
});
export type PresignUploadResponse = z.infer<typeof PresignUploadResponseSchema>;

export const MediaIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type MediaIdParam = z.infer<typeof MediaIdParamSchema>;

export const CompleteUploadBodySchema = z.object({
  etag: z.string().trim().min(1).max(256).optional(),
});
export type CompleteUploadBody = z.infer<typeof CompleteUploadBodySchema>;

export const CompleteUploadResponseSchema = z.object({
  id: z.string().uuid(),
  status: MediaStatusSchema,
});
export type CompleteUploadResponse = z.infer<
  typeof CompleteUploadResponseSchema
>;

export const DeleteMediaResponseSchema = z.object({
  deleted: z.boolean(),
});
export type DeleteMediaResponse = z.infer<typeof DeleteMediaResponseSchema>;

export const ReorderMediaBodySchema = z
  .object({
    mediaIds: z
      .array(z.string().uuid())
      .min(1)
      .max(MAX_MEDIA_ITEMS_PER_LISTING),
  })
  .superRefine((body, ctx) => {
    if (new Set(body.mediaIds).size !== body.mediaIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mediaIds'],
        message: 'mediaIds must not contain duplicate media IDs',
      });
    }
  });
export type ReorderMediaBody = z.infer<typeof ReorderMediaBodySchema>;

