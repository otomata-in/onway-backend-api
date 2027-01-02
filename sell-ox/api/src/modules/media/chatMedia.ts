import { MEDIA_LIMITS } from '@sellox/config';
import { type ListingMediaDto, QUEUE_NAMES } from '@sellox/contracts';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { S3Service } from '../../plugins/s3.js';

/**
 * Chat photos have no database row: both keys follow from the sender and the media id, so only the
 * sender can complete or send an upload. The worker writes the variants (`buildVariantPrefix`).
 */
const RAW_EXTENSIONS = ['jpg', 'png', 'webp'] as const;
const VARIANTS = ['thumb_320', 'card_720', 'full_1440'] as const;
const READY_POLL_MS = 250;
const READY_TIMEOUT_MS = 10_000;
/** The longest that S3 signatures allow. */
const LINK_TTL_SEC = 7 * 24 * 60 * 60;

function variantKey(senderId: string, mediaId: string, variant: string): string {
  return `uploads/${senderId}/${mediaId}/${variant}.webp`;
}

export async function isChatPhotoReady(
  s3: S3Service,
  senderId: string,
  mediaId: string,
): Promise<boolean> {
  const heads = await Promise.all(
    VARIANTS.map((variant) => s3.headObject(variantKey(senderId, mediaId, variant))),
  );
  return heads.every((head) => head.exists);
}

/** Queues the uploaded photo and waits until it can be shown, so nobody receives a broken image. */
export async function completeChatPhoto(
  deps: { readonly s3: S3Service; readonly queues: QueueRegistry },
  senderId: string,
  mediaId: string,
): Promise<{ id: string; status: 'READY' | 'PROCESSING' }> {
  const { s3, queues } = deps;
  if (await isChatPhotoReady(s3, senderId, mediaId)) {
    return { id: mediaId, status: 'READY' };
  }

  const candidates = await Promise.all(
    RAW_EXTENSIONS.map(async (ext) => {
      const key = `raw/${senderId}/${mediaId}.${ext}`;
      return { key, head: await s3.headObject(key) };
    }),
  );
  const raw = candidates.find((c) => c.head.exists);
  if (!raw) {
    throw new ApiHttpError('NOT_FOUND', 'Media item not found');
  }
  if ((raw.head.contentLength ?? 0) > MEDIA_LIMITS.MAX_IMAGE_BYTES) {
    throw new ApiHttpError('PAYLOAD_TOO_LARGE', 'Photo is larger than 15 MB');
  }

  await queues.enqueue(QUEUE_NAMES.MEDIA_PROCESS, {
    mediaId,
    listingId: null,
    userId: senderId,
    purpose: 'CHAT',
    objectKey: raw.key,
    type: 'IMAGE',
  });

  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, READY_POLL_MS));
    // Checked before the photo itself: the worker removes the raw file only after it is done.
    const rawGone = !(await s3.headObject(raw.key)).exists;
    if (await isChatPhotoReady(s3, senderId, mediaId)) {
      return { id: mediaId, status: 'READY' };
    }
    if (rawGone) {
      throw new ApiHttpError('VALIDATION_ERROR', 'This photo could not be read. Try another one.');
    }
  }
  return { id: mediaId, status: 'PROCESSING' };
}

/**
 * Only listing photos are public, so chat photos get signed links. Signing with the start of the day
 * keeps a link the same all day, so refreshing a chat does not download its photos again.
 */
async function signedVariants(
  s3: S3Service,
  senderId: string,
  mediaId: string,
): Promise<ListingMediaDto['variants']> {
  const signingDate = new Date();
  signingDate.setUTCHours(0, 0, 0, 0);
  const [thumb320, card720, full1440] = await Promise.all(
    VARIANTS.map((variant) =>
      s3.createPresignedGetUrl({
        key: variantKey(senderId, mediaId, variant),
        contentType: 'image/webp',
        fileName: `${mediaId}.webp`,
        inline: true,
        expiresInSec: LINK_TTL_SEC,
        signingDate,
      }),
    ),
  );
  return { thumb320: thumb320!, card720: card720!, full1440: full1440! };
}

/** `messages.media_url` holds the media id; older rows may hold a complete URL. */
export async function mapChatPhoto(
  s3: S3Service,
  message: { readonly id: string; readonly senderId: string | null; readonly mediaUrl: string | null },
): Promise<ListingMediaDto | null> {
  const { id, mediaUrl, senderId } = message;
  if (!mediaUrl) return null;
  const isUrl = /^https?:\/\//.test(mediaUrl);
  if (!isUrl && !senderId) return null;
  return {
    id: isUrl ? id : mediaUrl,
    type: 'IMAGE',
    status: 'READY',
    sortOrder: 0,
    width: null,
    height: null,
    blurHash: null,
    takenInApp: false,
    variants: isUrl
      ? { thumb320: mediaUrl, card720: mediaUrl, full1440: mediaUrl }
      : await signedVariants(s3, senderId!, mediaUrl),
  };
}
