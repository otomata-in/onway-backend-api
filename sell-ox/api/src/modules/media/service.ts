import { MEDIA_LIMITS } from '@sellox/config';
import {
  type CompleteUploadBody,
  type CompleteUploadResponse,
  type DeleteMediaResponse,
  type ListingMediaDto,
  type MediaPurpose,
  type PresignUploadResponse,
  QUEUE_NAMES,
  type ReorderMediaBody,
} from '@sellox/contracts';
import type { MediaType, PrismaClient } from '@sellox/db';
import {
  ListingService,
  createPrismaListingRepository,
} from '@sellox/domain';
import crypto from 'node:crypto';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { S3Service } from '../../plugins/s3.js';
import { completeChatPhoto } from './chatMedia.js';

export const PRESIGN_PUT_TTL_SEC = 600; // 10 minutes per P1-API-01 acceptance criteria

const MIME_TO_EXT: Readonly<Record<string, string>> = Object.freeze({
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
});

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export interface RawPresignUploadInput {
  readonly purpose: MediaPurpose;
  readonly listingId?: string | undefined;
  readonly type: MediaType;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly takenInApp?: boolean | undefined;
  readonly clientExifCapturedAt?: string | undefined;
}

export interface MediaServiceDeps {
  readonly prisma: PrismaClient;
  readonly s3: S3Service;
  readonly queues: QueueRegistry;
  readonly allowVideoUploads?: boolean;
  readonly listingService?: ListingService;
  readonly generateMediaId?: () => string;
  readonly now?: () => Date;
}

export function buildRawObjectKey(
  userId: string,
  mediaId: string,
  normalizedMime: string,
): string {
  const ext = MIME_TO_EXT[normalizedMime] ?? 'bin';
  return `raw/${userId}/${mediaId}.${ext}`;
}

export function validateUploadMimeAndSize(
  input: Pick<RawPresignUploadInput, 'type' | 'mimeType' | 'sizeBytes'>,
  allowVideoUploads = false,
): string {
  const normalizedMime = input.mimeType.split(';')[0]?.trim().toLowerCase() ?? '';

  if (!normalizedMime) {
    throw new ApiHttpError(
      'UNSUPPORTED_MEDIA_TYPE',
      'mimeType is required for media upload',
    );
  }

  for (const forbidden of MEDIA_LIMITS.FORBIDDEN_MIME_TYPES) {
    if (normalizedMime === forbidden) {
      throw new ApiHttpError(
        'UNSUPPORTED_MEDIA_TYPE',
        `Media type ${normalizedMime} is forbidden`,
      );
    }
  }

  if (input.type === 'VIDEO' || normalizedMime === 'video/mp4') {
    if (!allowVideoUploads) {
      throw new ApiHttpError(
        'UNSUPPORTED_MEDIA_TYPE',
        'Video uploads are not enabled in Phase 1',
      );
    }
    if (normalizedMime !== 'video/mp4') {
      throw new ApiHttpError(
        'UNSUPPORTED_MEDIA_TYPE',
        `Unsupported video MIME type: ${normalizedMime}`,
      );
    }
    if (input.sizeBytes > MEDIA_LIMITS.MAX_VIDEO_BYTES) {
      throw new ApiHttpError(
        'PAYLOAD_TOO_LARGE',
        `Video size ${input.sizeBytes} bytes exceeds maximum allowed ${MEDIA_LIMITS.MAX_VIDEO_BYTES} bytes (100 MB)`,
      );
    }
    return normalizedMime;
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(normalizedMime)) {
    throw new ApiHttpError(
      'UNSUPPORTED_MEDIA_TYPE',
      `Unsupported image MIME type: ${normalizedMime}. Allowed: image/jpeg, image/png, image/webp`,
    );
  }

  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes <= 0) {
    throw new ApiHttpError('VALIDATION_ERROR', 'sizeBytes must be a positive integer', {
      details: [
        {
          field: 'sizeBytes',
          issue: 'invalid_number',
          message: 'sizeBytes must be a positive integer',
        },
      ],
    });
  }

  if (input.sizeBytes > MEDIA_LIMITS.MAX_IMAGE_BYTES) {
    throw new ApiHttpError(
      'PAYLOAD_TOO_LARGE',
      `Image size ${input.sizeBytes} bytes exceeds maximum allowed ${MEDIA_LIMITS.MAX_IMAGE_BYTES} bytes (15 MB)`,
    );
  }

  return normalizedMime;
}

function mapMediaRowToDto(row: {
  readonly id: string;
  readonly type: MediaType;
  readonly status: ListingMediaDto['status'];
  readonly sortOrder: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationS: number | null;
  readonly blurhash: string | null;
  readonly takenInApp: boolean;
  readonly urlThumb: string | null;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
}): ListingMediaDto {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    sortOrder: row.sortOrder,
    width: row.width,
    height: row.height,
    durationSec: row.durationS,
    blurHash: row.blurhash,
    takenInApp: row.takenInApp,
    variants: {
      thumb320: row.urlThumb,
      card720: row.urlCard,
      full1440: row.urlFull,
    },
  };
}

export class MediaService {
  private readonly prisma: PrismaClient;
  private readonly s3: S3Service;
  private readonly queues: QueueRegistry;
  private readonly allowVideoUploads: boolean;
  private readonly listingService: ListingService;
  private readonly generateMediaId: () => string;
  private readonly now: () => Date;

  constructor(deps: MediaServiceDeps) {
    this.prisma = deps.prisma;
    this.s3 = deps.s3;
    this.queues = deps.queues;
    this.allowVideoUploads = deps.allowVideoUploads ?? false;
    this.listingService =
      deps.listingService ??
      new ListingService({
        repo: createPrismaListingRepository(deps.prisma),
      });
    this.generateMediaId = deps.generateMediaId ?? (() => crypto.randomUUID());
    this.now = deps.now ?? (() => new Date());
  }

  public async createUploadUrl(
    userId: string,
    input: RawPresignUploadInput,
  ): Promise<PresignUploadResponse> {
    // 1. Validate MIME (415 for non-image / SVG) and byte limit (413 for >15 MB image)
    const normalizedMime = validateUploadMimeAndSize(
      input,
      this.allowVideoUploads,
    );

    if (input.purpose === 'LISTING' && !input.listingId) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        "listingId is required when purpose is 'LISTING'",
        {
          details: [
            {
              field: 'listingId',
              issue: 'required',
              message: "listingId is required when purpose is 'LISTING'",
            },
          ],
        },
      );
    }

    const mediaId = this.generateMediaId();
    const objectKey = buildRawObjectKey(userId, mediaId, normalizedMime);

    // 2. For LISTING uploads, verify ownership and enforce <= 15 images limit (400)
    let nextSortOrder = 0;
    if (input.purpose === 'LISTING' && input.listingId) {
      const listing = await this.prisma.listing.findUnique({
        where: { id: input.listingId },
        select: { id: true, sellerId: true, deletedAt: true },
      });
      if (!listing || listing.deletedAt !== null) {
        throw new ApiHttpError('NOT_FOUND', 'Listing not found');
      }
      if (listing.sellerId !== userId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'Only the listing owner can upload media for this listing',
        );
      }

      const existingCount = await this.prisma.listingMedia.count({
        where: {
          listingId: input.listingId,
          type: input.type,
          status: { in: ['UPLOADING', 'PROCESSING', 'READY'] },
        },
      });

      if (
        input.type === 'IMAGE' &&
        existingCount >= MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING
      ) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `A listing can have at most ${MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING} images`,
          {
            details: [
              {
                field: 'listingId',
                issue: 'max_media_exceeded',
                message: `Maximum ${MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING} images allowed per listing`,
              },
            ],
          },
        );
      }

      if (
        input.type === 'VIDEO' &&
        existingCount >= MEDIA_LIMITS.MAX_VIDEOS_PER_LISTING
      ) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `A listing can have at most ${MEDIA_LIMITS.MAX_VIDEOS_PER_LISTING} video`,
        );
      }

      const totalCount = await this.prisma.listingMedia.count({
        where: { listingId: input.listingId },
      });
      nextSortOrder = totalCount;
    }

    // 3. Issue direct presigned PUT URL (10 min TTL)
    const presigned = await this.s3.createPresignedPutUrl({
      key: objectKey,
      contentType: normalizedMime,
      contentLength: input.sizeBytes,
      expiresInSec: PRESIGN_PUT_TTL_SEC,
    });

    // 4. Persist pending ListingMedia row for listing uploads
    if (input.purpose === 'LISTING' && input.listingId) {
      await this.prisma.listingMedia.create({
        data: {
          id: mediaId,
          listingId: input.listingId,
          type: input.type,
          status: 'UPLOADING',
          sortOrder: nextSortOrder,
          objectKeyRaw: presigned.key,
          mimeType: normalizedMime,
          sizeBytes: input.sizeBytes,
          takenInApp: input.takenInApp ?? false,
          capturedAt: input.clientExifCapturedAt
            ? new Date(input.clientExifCapturedAt)
            : null,
        },
      });
    }

    const expiresAt = new Date(
      this.now().getTime() + presigned.expiresInSec * 1000,
    ).toISOString();

    return {
      mediaId,
      uploadUrl: presigned.uploadUrl,
      method: 'PUT',
      requiredHeaders: { ...presigned.headers },
      objectKey: presigned.key,
      expiresAt,
    };
  }

  public async completeUpload(
    userId: string,
    mediaId: string,
    _body?: CompleteUploadBody,
  ): Promise<CompleteUploadResponse> {
    const media = await this.prisma.listingMedia.findUnique({
      where: { id: mediaId },
      include: {
        listing: {
          select: { id: true, sellerId: true },
        },
      },
    });

    if (!media) {
      return completeChatPhoto({ s3: this.s3, queues: this.queues }, userId, mediaId);
    }
    if (media.listing.sellerId !== userId) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only the media owner can complete this upload',
      );
    }
    if (media.status !== 'UPLOADING') {
      throw new ApiHttpError(
        'INVALID_STATE_TRANSITION',
        `Media item cannot be completed from status '${media.status}'`,
      );
    }

    const head = await this.s3.headObject(media.objectKeyRaw);
    if (!head.exists) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'Uploaded media object was not found in storage',
        {
          details: [
            {
              field: 'objectKey',
              issue: 'object_missing',
              message: 'Object must be uploaded via the presigned URL before calling complete',
            },
          ],
        },
      );
    }

    const maxBytes =
      media.type === 'VIDEO'
        ? MEDIA_LIMITS.MAX_VIDEO_BYTES
        : MEDIA_LIMITS.MAX_IMAGE_BYTES;
    if (head.contentLength !== undefined && head.contentLength > maxBytes) {
      throw new ApiHttpError(
        'PAYLOAD_TOO_LARGE',
        `Uploaded object size ${head.contentLength} bytes exceeds maximum ${maxBytes} bytes`,
      );
    }

    if (
      head.contentLength !== undefined &&
      media.sizeBytes > 0 &&
      head.contentLength !== media.sizeBytes
    ) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'Uploaded object byte size does not match declared sizeBytes',
        {
          details: [
            {
              field: 'sizeBytes',
              issue: 'size_mismatch',
              message: `Expected ${media.sizeBytes} bytes, found ${head.contentLength} bytes`,
            },
          ],
        },
      );
    }

    await this.prisma.listingMedia.update({
      where: { id: media.id },
      data: { status: 'PROCESSING' },
    });

    await this.queues.enqueue(QUEUE_NAMES.MEDIA_PROCESS, {
      mediaId: media.id,
      listingId: media.listingId,
      userId,
      purpose: 'LISTING',
      objectKey: media.objectKeyRaw,
      type: media.type,
    });

    return {
      id: media.id,
      status: 'PROCESSING',
    };
  }

  public async deleteMedia(
    userId: string,
    mediaId: string,
  ): Promise<DeleteMediaResponse> {
    const media = await this.prisma.listingMedia.findUnique({
      where: { id: mediaId },
      select: { id: true, listingId: true },
    });
    if (!media) {
      throw new ApiHttpError('NOT_FOUND', 'Media item not found');
    }

    // Delegates to ListingService which locks parent Listing `FOR UPDATE` and prevents
    // deleting the last READY photo on a live listing (`ACTIVE` / `PAUSED` / `RESERVED`).
    const result = await this.listingService.deleteListingMedia(
      { listingId: media.listingId, mediaId: media.id },
      { now: this.now(), actorId: userId },
    );

    return { deleted: result.deleted };
  }

  public async reorderListingMedia(
    userId: string,
    listingId: string,
    body: ReorderMediaBody,
  ): Promise<ListingMediaDto[]> {
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: { id: true, sellerId: true, deletedAt: true },
    });
    if (!listing || listing.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', 'Listing not found');
    }
    if (listing.sellerId !== userId) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Only the listing owner can reorder listing media',
      );
    }

    const existing = await this.prisma.listingMedia.findMany({
      where: { listingId },
      orderBy: { sortOrder: 'asc' },
    });

    const existingIds = new Set(existing.map((m) => m.id));
    if (
      body.mediaIds.length !== existing.length ||
      body.mediaIds.some((id) => !existingIds.has(id))
    ) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'mediaIds must match the exact set of media items belonging to this listing',
        {
          details: [
            {
              field: 'mediaIds',
              issue: 'invalid_media_set',
              message: 'Provide every media ID belonging to the listing exactly once',
            },
          ],
        },
      );
    }

    await this.prisma.$transaction(
      body.mediaIds.map((mediaId, index) =>
        this.prisma.listingMedia.update({
          where: { id: mediaId },
          data: { sortOrder: index },
        }),
      ),
    );

    const updated = await this.prisma.listingMedia.findMany({
      where: { listingId },
      orderBy: { sortOrder: 'asc' },
    });

    return updated.map(mapMediaRowToDto);
  }
}
