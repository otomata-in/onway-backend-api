import type { PrismaClient } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';

/**
 * Listing Video Upload Policy (`P2-API-04`):
 * - Max `1` video per listing
 * - Duration `<= 60` seconds
 * - Size `<= 100 MB` (`104,857,600` bytes)
 * - Allowed MIME types: MP4 (`video/mp4`), MOV (`video/quicktime`), WebM (`video/webm`)
 */
export const MAX_VIDEOS_PER_LISTING = 1 as const;
export const MAX_VIDEO_DURATION_SEC = 60 as const;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export const ALLOWED_VIDEO_MIME_TYPES = new Set<string>([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

export interface VideoUploadPolicyInput {
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly durationSec?: number | undefined;
  readonly existingVideoCount?: number | undefined;
}

export interface ValidatedVideoUpload {
  readonly normalizedMimeType: string;
  readonly sizeBytes: number;
  readonly durationSec: number | null;
}

export function validateVideoUploadPolicy(input: VideoUploadPolicyInput): ValidatedVideoUpload {
  const normalizedMimeType = input.mimeType.split(';')[0]?.trim().toLowerCase() ?? '';

  if (!ALLOWED_VIDEO_MIME_TYPES.has(normalizedMimeType)) {
    throw new ApiHttpError(
      'UNSUPPORTED_MEDIA_TYPE',
      `Unsupported video MIME type: "${normalizedMimeType}". Allowed: video/mp4, video/quicktime, video/webm`,
    );
  }

  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes <= 0) {
    throw new ApiHttpError('VALIDATION_ERROR', 'Video sizeBytes must be a positive integer');
  }

  if (input.sizeBytes > MAX_VIDEO_BYTES) {
    throw new ApiHttpError(
      'PAYLOAD_TOO_LARGE',
      `Video size ${input.sizeBytes} bytes exceeds maximum allowed ${MAX_VIDEO_BYTES} bytes (100 MB)`,
    );
  }

  if (input.durationSec !== undefined) {
    if (!Number.isFinite(input.durationSec) || input.durationSec <= 0) {
      throw new ApiHttpError('VALIDATION_ERROR', 'Video durationSec must be a positive number');
    }
    if (input.durationSec > MAX_VIDEO_DURATION_SEC) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Video duration ${input.durationSec}s exceeds maximum allowed ${MAX_VIDEO_DURATION_SEC}s`,
      );
    }
  }

  if (
    input.existingVideoCount !== undefined &&
    input.existingVideoCount >= MAX_VIDEOS_PER_LISTING
  ) {
    throw new ApiHttpError(
      'QUOTA_EXCEEDED',
      `Maximum of ${MAX_VIDEOS_PER_LISTING} video per listing is allowed`,
    );
  }

  return {
    normalizedMimeType,
    sizeBytes: input.sizeBytes,
    durationSec: input.durationSec ?? null,
  };
}

export async function assertListingVideoQuota(
  prisma: PrismaClient,
  listingId: string,
): Promise<void> {
  const existingVideoCount = await prisma.listingMedia.count({
    where: {
      listingId,
      type: 'VIDEO',
      status: { in: ['UPLOADING', 'PROCESSING', 'READY'] },
    },
  });

  if (existingVideoCount >= MAX_VIDEOS_PER_LISTING) {
    throw new ApiHttpError(
      'QUOTA_EXCEEDED',
      `Maximum of ${MAX_VIDEOS_PER_LISTING} video per listing is allowed`,
    );
  }
}
