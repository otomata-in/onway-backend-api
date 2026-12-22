import { MEDIA_LIMITS } from '@sellox/config';
import type {
  ListingStatus,
  MediaPurpose,
  MediaStatus,
  MediaType,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4'] as const;

export const MAX_IMAGE_MEGAPIXELS_PIXELS = 64_000_000;
export const ABANDONED_UPLOADING_GC_HOURS = 2;
export const ORPHAN_MEDIA_GC_HOURS = 24;
export const STALE_DRAFT_MEDIA_GC_DAYS = 30;

export interface MediaSnapshot {
  readonly id: string;
  readonly ownerId: string;
  readonly listingId: string | null;
  readonly purpose: MediaPurpose;
  readonly type: MediaType;
  readonly status: MediaStatus;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly sortOrder: number;
  readonly objectKeyRaw: string;
  readonly urlThumb: string | null;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationS: number | null;
  readonly blurhash: string | null;
  readonly phash: bigint | null;
  readonly takenInApp: boolean;
  readonly capturedAt: Date | null;
  readonly rejectionReason: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export type MediaSideEffect =
  | { readonly kind: 'ENQUEUE_MEDIA_PROCESS'; readonly mediaId: string; readonly jobId: string }
  | { readonly kind: 'DELETE_R2_RAW_OBJECT'; readonly objectKeyRaw: string }
  | { readonly kind: 'DELETE_R2_ALL_VARIANTS'; readonly mediaId: string; readonly objectKeyRaw: string }
  | { readonly kind: 'ENQUEUE_ACTIVE_LISTING_RESCAN'; readonly listingId: string; readonly mediaId: string };

export interface PresignMediaUploadInput {
  readonly id: string;
  readonly ownerId: string;
  readonly listingId?: string | null;
  readonly purpose?: MediaPurpose;
  readonly type?: MediaType;
  readonly mimeType: string;
  readonly fileName?: string;
  readonly sizeBytes: number;
  readonly sortOrder?: number;
  readonly objectKeyRaw: string;
  readonly takenInApp?: boolean;
  readonly existingListingImageCount?: number;
  readonly existingListingVideoCount?: number;
  /** Phase 2 video feature toggle; defaults to `false` in Phase 1 (`10 §4.3`). */
  readonly videoUploadsEnabled?: boolean;
}

export type MediaCommand =
  | {
      readonly type: 'COMPLETE_UPLOAD';
      readonly uploadedSizeBytes: number;
      readonly detectedMimeType?: string;
    }
  | {
      readonly type: 'PROCESS_SUCCESS';
      readonly detectedMagicMimeType: string;
      readonly urlThumb: string;
      readonly urlCard: string;
      readonly urlFull: string;
      readonly width: number;
      readonly height: number;
      readonly durationS?: number | null;
      readonly blurhash?: string | null;
      readonly phash?: bigint | null;
      readonly capturedAt?: Date | null;
      readonly parentListingStatus?: ListingStatus | null;
    }
  | {
      readonly type: 'PROCESS_REJECT';
      readonly reason: string;
    }
  | {
      readonly type: 'PROCESS_FAIL';
      readonly errorCode: string;
    }
  | {
      readonly type: 'RETRY_PROCESS';
    };

export interface DeleteMediaGuardInput {
  readonly media: Pick<MediaSnapshot, 'id' | 'ownerId' | 'status' | 'type' | 'listingId'>;
  readonly parentListingStatus?: ListingStatus | null;
  /** Total `READY` `IMAGE` items currently attached to `listingId` BEFORE deleting `media`. */
  readonly currentReadyImageCount?: number;
}

export type OrphanGcReason =
  | 'ABANDONED_UPLOAD_2H'
  | 'FAILED_OR_REJECTED_24H'
  | 'SEARCH_TEMP_24H'
  | 'UNATTACHED_ORPHAN_24H'
  | 'STALE_DRAFT_30D'
  | 'HELD_FOR_RISK_INVESTIGATION'
  | 'ACTIVE_RETAINED';

export interface OrphanGcEvaluation {
  readonly eligible: boolean;
  readonly reason: OrphanGcReason;
  readonly ageMs: number;
}

export interface OrphanGcContext {
  readonly now: Date;
  readonly parentListingStatus?: ListingStatus | null;
  readonly hasUnresolvedRiskSignal?: boolean;
}

function normalizeMime(rawMime: string): string {
  return rawMime.trim().toLowerCase().split(';')[0]?.trim() ?? '';
}

function isSvgMimeOrExtension(mime: string, fileName?: string): boolean {
  if (
    MEDIA_LIMITS.FORBIDDEN_MIME_TYPES.some((forbidden) => forbidden === mime) ||
    mime.includes('svg')
  ) {
    return true;
  }
  if (fileName !== undefined && /\.svgz?$/i.test(fileName.trim())) {
    return true;
  }
  return false;
}

/**
 * Validates MIME type (strictly banning `image/svg+xml` / `.svg`) and byte size caps
 * (`<= 15 MB` image, `<= 100 MB` video per `00 D-07`, `00 §14`, `10 §4.3`).
 */
export function assertValidMediaFormatAndSize(params: {
  readonly type: MediaType;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly fileName?: string;
  readonly videoUploadsEnabled?: boolean;
}): string {
  const mime = normalizeMime(params.mimeType);

  // Unconditional SVG ban (`AGENTS.md §4`, `00 D-07`)
  if (isSvgMimeOrExtension(mime, params.fileName)) {
    throw DomainError.unsupportedMediaType(
      'SVG uploads (image/svg+xml) are strictly forbidden for security',
    );
  }

  if (!Number.isInteger(params.sizeBytes) || params.sizeBytes <= 0) {
    throw DomainError.validation('Media sizeBytes must be a positive integer', [
      { field: 'sizeBytes', issue: 'must_be_positive', message: 'File size must be > 0 bytes' },
    ]);
  }

  if (params.type === 'IMAGE') {
    const allowedImages: readonly string[] = ALLOWED_IMAGE_MIME_TYPES;
    if (!allowedImages.includes(mime)) {
      throw DomainError.unsupportedMediaType(
        `Unsupported image MIME type "${mime}"; allowed: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}`,
      );
    }
    if (params.sizeBytes > MEDIA_LIMITS.MAX_IMAGE_BYTES) {
      throw DomainError.payloadTooLarge(
        `Image exceeds maximum size of ${MEDIA_LIMITS.MAX_IMAGE_BYTES} bytes (15 MB)`,
      );
    }
    return mime;
  }

  // VIDEO (`10 §4.3`)
  if (!params.videoUploadsEnabled) {
    throw DomainError.validation('Video uploads are not enabled in this release phase', [
      { field: 'type', issue: 'video_disabled', message: 'Video uploads are currently disabled' },
    ]);
  }

  const allowedVideos: readonly string[] = ALLOWED_VIDEO_MIME_TYPES;
  if (!allowedVideos.includes(mime)) {
    throw DomainError.unsupportedMediaType(
      `Unsupported video MIME type "${mime}"; allowed: ${ALLOWED_VIDEO_MIME_TYPES.join(', ')}`,
    );
  }
  if (params.sizeBytes > MEDIA_LIMITS.MAX_VIDEO_BYTES) {
    throw DomainError.payloadTooLarge(
      `Video exceeds maximum size of ${MEDIA_LIMITS.MAX_VIDEO_BYTES} bytes (100 MB)`,
    );
  }

  return mime;
}

/**
 * Pure factory validating and creating a `MediaSnapshot` in `UPLOADING` state (`10 §4.3`).
 */
export function presignMediaUpload(
  input: PresignMediaUploadInput,
  ctx: MachineContext,
): TransitionResult<MediaSnapshot, MediaSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.ownerId) {
    throw DomainError.forbidden('Cannot presign media upload for another user');
  }

  const mediaType: MediaType = input.type ?? 'IMAGE';
  const purpose: MediaPurpose = input.purpose ?? 'LISTING';
  const normalizedMime = assertValidMediaFormatAndSize({
    type: mediaType,
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    ...(input.fileName !== undefined ? { fileName: input.fileName } : {}),
    ...(input.videoUploadsEnabled !== undefined
      ? { videoUploadsEnabled: input.videoUploadsEnabled }
      : {}),
  });

  if (purpose === 'LISTING') {
    if (
      mediaType === 'IMAGE' &&
      input.existingListingImageCount !== undefined &&
      input.existingListingImageCount >= MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING
    ) {
      throw DomainError.conflict(
        `A listing can have at most ${MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING} photos`,
      );
    }

    if (
      mediaType === 'VIDEO' &&
      input.existingListingVideoCount !== undefined &&
      input.existingListingVideoCount >= MEDIA_LIMITS.MAX_VIDEOS_PER_LISTING
    ) {
      throw DomainError.conflict(
        `A listing can have at most ${MEDIA_LIMITS.MAX_VIDEOS_PER_LISTING} video`,
      );
    }
  }

  const trimmedKey = input.objectKeyRaw.trim();
  if (trimmedKey.length === 0) {
    throw DomainError.validation('objectKeyRaw must not be empty', [
      { field: 'objectKeyRaw', issue: 'required', message: 'S3/R2 objectKeyRaw is required' },
    ]);
  }

  const snapshot: MediaSnapshot = {
    id: input.id,
    ownerId: input.ownerId,
    listingId: input.listingId ?? null,
    purpose,
    type: mediaType,
    status: 'UPLOADING',
    mimeType: normalizedMime,
    sizeBytes: input.sizeBytes,
    sortOrder: input.sortOrder ?? input.existingListingImageCount ?? 0,
    objectKeyRaw: trimmedKey,
    urlThumb: null,
    urlCard: null,
    urlFull: null,
    width: null,
    height: null,
    durationS: null,
    blurhash: null,
    phash: null,
    takenInApp: input.takenInApp ?? false,
    capturedAt: null,
    rejectionReason: null,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  };

  return createTransitionResult({
    state: snapshot,
    events: [],
    effects: [],
  });
}

/**
 * Pure state machine transitioning `MediaSnapshot` through
 * `UPLOADING -> PROCESSING -> READY | FAILED | REJECTED` (`10 §4.2–4.3`).
 */
export function transitionMedia(
  media: MediaSnapshot,
  command: MediaCommand,
  ctx: MachineContext,
): TransitionResult<MediaSnapshot, MediaSideEffect> {
  assertValidClock(ctx.now);

  switch (command.type) {
    case 'COMPLETE_UPLOAD': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== media.ownerId) {
        throw DomainError.forbidden('Only the media owner can complete upload');
      }
      if (media.status !== 'UPLOADING') {
        throw DomainError.invalidTransition(
          `Cannot complete upload when media status is ${media.status}`,
        );
      }

      if (command.detectedMimeType !== undefined) {
        assertValidMediaFormatAndSize({
          type: media.type,
          mimeType: command.detectedMimeType,
          sizeBytes: command.uploadedSizeBytes,
          videoUploadsEnabled: media.type === 'VIDEO',
        });
      } else {
        const maxBytes =
          media.type === 'IMAGE' ? MEDIA_LIMITS.MAX_IMAGE_BYTES : MEDIA_LIMITS.MAX_VIDEO_BYTES;
        if (!Number.isInteger(command.uploadedSizeBytes) || command.uploadedSizeBytes <= 0) {
          throw DomainError.validation('Uploaded object is empty (0 bytes)', [
            {
              field: 'uploadedSizeBytes',
              issue: 'empty_upload',
              message: 'Uploaded object size must be > 0 bytes',
            },
          ]);
        }
        if (command.uploadedSizeBytes > maxBytes) {
          throw DomainError.payloadTooLarge(
            `Uploaded object (${command.uploadedSizeBytes} bytes) exceeds limit (${maxBytes} bytes)`,
          );
        }
      }

      const nextState: MediaSnapshot = {
        ...media,
        status: 'PROCESSING',
        sizeBytes: command.uploadedSizeBytes,
        updatedAt: ctx.now,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [
          {
            kind: 'ENQUEUE_MEDIA_PROCESS',
            mediaId: media.id,
            jobId: `media:${media.id}`,
          },
        ],
      });
    }

    case 'PROCESS_SUCCESS': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can complete media processing');
      }
      if (media.status !== 'PROCESSING') {
        throw DomainError.invalidTransition(
          `Cannot mark media READY from status ${media.status}`,
        );
      }

      // Magic-byte MIME verification (strictly blocks disguised SVG payloads)
      const verifiedMime = assertValidMediaFormatAndSize({
        type: media.type,
        mimeType: command.detectedMagicMimeType,
        sizeBytes: media.sizeBytes,
        videoUploadsEnabled: media.type === 'VIDEO',
      });

      if (
        !Number.isInteger(command.width) ||
        !Number.isInteger(command.height) ||
        command.width <= 0 ||
        command.height <= 0
      ) {
        throw DomainError.validation('Processed media dimensions must be positive integers');
      }

      if (command.width * command.height > MAX_IMAGE_MEGAPIXELS_PIXELS) {
        throw DomainError.validation('Image pixel count exceeds 64 MP decompression limit');
      }

      if (
        media.type === 'VIDEO' &&
        command.durationS !== undefined &&
        command.durationS !== null &&
        command.durationS > MEDIA_LIMITS.MAX_VIDEO_DURATION_SEC
      ) {
        throw DomainError.validation(
          `Video duration exceeds ${MEDIA_LIMITS.MAX_VIDEO_DURATION_SEC}s cap`,
        );
      }

      const nextState: MediaSnapshot = {
        ...media,
        status: 'READY',
        mimeType: verifiedMime,
        urlThumb: command.urlThumb,
        urlCard: command.urlCard,
        urlFull: command.urlFull,
        width: command.width,
        height: command.height,
        durationS: command.durationS ?? null,
        blurhash: command.blurhash ?? null,
        phash: command.phash ?? null,
        capturedAt: command.capturedAt ?? null,
        rejectionReason: null,
        updatedAt: ctx.now,
      };

      const event: DomainEvent = createDomainEvent(
        'MediaProcessed',
        {
          mediaId: media.id,
          ...(media.listingId !== null ? { listingId: media.listingId } : {}),
        },
        {
          now: ctx.now,
          aggregateType: 'Media',
          aggregateId: media.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: MediaSideEffect[] = [];
      if (media.listingId !== null && command.parentListingStatus === 'ACTIVE') {
        effects.push({
          kind: 'ENQUEUE_ACTIVE_LISTING_RESCAN',
          listingId: media.listingId,
          mediaId: media.id,
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'PROCESS_REJECT': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can reject processed media');
      }
      if (media.status !== 'PROCESSING') {
        throw DomainError.invalidTransition(
          `Cannot reject media from status ${media.status}`,
        );
      }

      const reason = command.reason.trim() || 'INVALID_MEDIA_PAYLOAD';
      const nextState: MediaSnapshot = {
        ...media,
        status: 'REJECTED',
        rejectionReason: reason,
        updatedAt: ctx.now,
      };

      const event = createDomainEvent(
        'MediaRejected',
        {
          mediaId: media.id,
          reason,
        },
        {
          now: ctx.now,
          aggregateType: 'Media',
          aggregateId: media.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects: [{ kind: 'DELETE_R2_RAW_OBJECT', objectKeyRaw: media.objectKeyRaw }],
      });
    }

    case 'PROCESS_FAIL': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can mark media processing FAILED');
      }
      if (media.status !== 'PROCESSING') {
        throw DomainError.invalidTransition(
          `Cannot fail media processing from status ${media.status}`,
        );
      }

      const nextState: MediaSnapshot = {
        ...media,
        status: 'FAILED',
        rejectionReason: command.errorCode.trim() || 'PROCESSING_FAILED',
        updatedAt: ctx.now,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'RETRY_PROCESS': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        const userActor = assertActiveUser(ctx);
        if (userActor.userId !== media.ownerId) {
          throw DomainError.forbidden('Only owner or SYSTEM_WORKER can retry failed media');
        }
      }

      if (media.status !== 'FAILED') {
        throw DomainError.invalidTransition(
          `Only FAILED media can be retried (current status: ${media.status})`,
        );
      }

      const nextState: MediaSnapshot = {
        ...media,
        status: 'PROCESSING',
        rejectionReason: null,
        updatedAt: ctx.now,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [
          {
            kind: 'ENQUEUE_MEDIA_PROCESS',
            mediaId: media.id,
            jobId: `media:${media.id}:retry:${ctx.now.getTime()}`,
          },
        ],
      });
    }
  }
}

/**
 * Pure guard enforcing that deleting a photo never leaves an `ACTIVE`, `PAUSED`, or `RESERVED`
 * listing with `< 1` `READY` photo (`10 §4.3–4.4`, `10 §20.3 #6`).
 */
export function assertCanDeleteMedia(
  input: DeleteMediaGuardInput,
  ctx: MachineContext,
): MediaSideEffect[] {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.media.ownerId) {
    throw DomainError.forbidden('Only the media owner can delete this item');
  }

  const listingRequiresMediaFloor =
    input.parentListingStatus === 'ACTIVE' ||
    input.parentListingStatus === 'PAUSED' ||
    input.parentListingStatus === 'RESERVED';

  if (
    listingRequiresMediaFloor &&
    input.media.type === 'IMAGE' &&
    input.media.status === 'READY'
  ) {
    const currentReady = input.currentReadyImageCount ?? 1;
    if (currentReady - 1 < MEDIA_LIMITS.MIN_PHOTOS_PER_LISTING) {
      throw DomainError.invalidTransition(
        `Cannot delete the last READY photo on a ${input.parentListingStatus} listing`,
      );
    }
  }

  return [
    {
      kind: 'DELETE_R2_ALL_VARIANTS',
      mediaId: input.media.id,
      objectKeyRaw: `media/${input.media.id}`,
    },
  ];
}

/**
 * Pure garbage-collection eligibility evaluator (`media.gc` cron, `10 §4.3`):
 * - Never purges items held for unresolved `RiskSignal` fraud evidence
 * - `UPLOADING` abandoned `> 2h`
 * - `FAILED` or `REJECTED` older than `> 24h`
 * - `SEARCH` visual query ephemera older than `> 24h`
 * - Unattached orphan listing media (`listingId === null`) older than `> 24h`
 * - Stale `DRAFT` media older than `> 30d`
 */
export function evaluateMediaOrphanGc(
  media: Pick<
    MediaSnapshot,
    'status' | 'purpose' | 'listingId' | 'createdAt' | 'updatedAt'
  >,
  gcCtx: OrphanGcContext,
): OrphanGcEvaluation {
  assertValidClock(gcCtx.now);

  const anchorTime = media.updatedAt.getTime();
  const ageMs = Math.max(0, gcCtx.now.getTime() - anchorTime);

  if (gcCtx.hasUnresolvedRiskSignal) {
    return Object.freeze({
      eligible: false,
      reason: 'HELD_FOR_RISK_INVESTIGATION',
      ageMs,
    });
  }

  if (media.status === 'UPLOADING' && ageMs > ABANDONED_UPLOADING_GC_HOURS * MS_PER_HOUR) {
    return Object.freeze({
      eligible: true,
      reason: 'ABANDONED_UPLOAD_2H',
      ageMs,
    });
  }

  if (
    (media.status === 'FAILED' || media.status === 'REJECTED') &&
    ageMs > ORPHAN_MEDIA_GC_HOURS * MS_PER_HOUR
  ) {
    return Object.freeze({
      eligible: true,
      reason: 'FAILED_OR_REJECTED_24H',
      ageMs,
    });
  }

  if (media.purpose === 'SEARCH' && ageMs > ORPHAN_MEDIA_GC_HOURS * MS_PER_HOUR) {
    return Object.freeze({
      eligible: true,
      reason: 'SEARCH_TEMP_24H',
      ageMs,
    });
  }

  if (
    media.purpose === 'LISTING' &&
    media.listingId === null &&
    ageMs > ORPHAN_MEDIA_GC_HOURS * MS_PER_HOUR
  ) {
    return Object.freeze({
      eligible: true,
      reason: 'UNATTACHED_ORPHAN_24H',
      ageMs,
    });
  }

  if (
    gcCtx.parentListingStatus === 'DRAFT' &&
    ageMs > STALE_DRAFT_MEDIA_GC_DAYS * MS_PER_DAY
  ) {
    return Object.freeze({
      eligible: true,
      reason: 'STALE_DRAFT_30D',
      ageMs,
    });
  }

  return Object.freeze({
    eligible: false,
    reason: 'ACTIVE_RETAINED',
    ageMs,
  });
}

