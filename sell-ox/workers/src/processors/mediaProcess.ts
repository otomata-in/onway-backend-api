import type { Logger } from '@sellox/config';
import { IMAGE_VARIANTS, MEDIA_LIMITS } from '@sellox/config';
import {
  type ListingRiskScanJobPayload,
  type MediaProcessJobPayload,
  MediaProcessJobPayloadSchema,
} from '@sellox/contracts/core';
import sharp from 'sharp';
import { type WorkerJobTraceContext, withJobOtelPayload } from '../lib/otel.js';
import {
  computePhash64,
  phashHexToBigInt,
  splitPhashSignedBands,
} from '../lib/phash.js';
import { PROCESSED_VARIANT_CACHE_CONTROL, type WorkerS3Adapter } from '../lib/s3.js';

export type AllowedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export type MediaRejectionReason =
  | 'EMPTY_FILE'
  | 'SVG_NOT_ALLOWED'
  | 'INVALID_MAGIC_BYTES'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_VIDEO_IN_P1'
  | 'CORRUPT_IMAGE';

const SHARP_MAX_INPUT_PIXELS = 64_000_000;
const BLURHASH_SIZE = 32;
const BLURHASH_COMPONENTS_X = 4;
const BLURHASH_COMPONENTS_Y = 3;
const BASE83_CHARS =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#$%*+,-.:;=?@[]^_{|}~';

const EXIF_DATE_TIME_ORIGINAL_TAG = 0x9003;
const EXIF_DATE_TIME_DIGITIZED_TAG = 0x9004;
const EXIF_DATE_TIME_TAG = 0x0132;
const EXIF_IFD_POINTER_TAG = 0x8769;

const EXIF_DATE_RE = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;

export interface MagicByteCheckResult {
  readonly ok: boolean;
  readonly mimeType: AllowedImageMimeType | 'video/mp4' | null;
  readonly rejectionReason: MediaRejectionReason | null;
}

/**
 * Verifies genuine file magic bytes before passing untrusted input to `sharp`.
 * Rejects empty buffers, SVG/XML/HTML disguises, and unsupported formats (`04 §3.2`).
 */
export function inspectMediaMagicBytes(
  buffer: Buffer,
  expectedType: 'IMAGE' | 'VIDEO' = 'IMAGE',
): MagicByteCheckResult {
  if (buffer.byteLength === 0) {
    return { ok: false, mimeType: null, rejectionReason: 'EMPTY_FILE' };
  }

  // Reject SVG / XML / HTML payloads disguised with image extensions or Content-Type headers.
  const probeText = buffer
    .subarray(0, Math.min(buffer.byteLength, 512))
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .trimStart()
    .toLowerCase();

  if (
    probeText.startsWith('<svg') ||
    probeText.startsWith('<?xml') ||
    probeText.startsWith('<!doctype svg') ||
    probeText.startsWith('<!doctype html') ||
    probeText.startsWith('<html') ||
    (probeText.includes('<svg') && probeText.includes('xmlns'))
  ) {
    return { ok: false, mimeType: null, rejectionReason: 'SVG_NOT_ALLOWED' };
  }

  if (expectedType === 'VIDEO') {
    if (
      buffer.byteLength >= 12 &&
      buffer[4] === 0x66 && // f
      buffer[5] === 0x74 && // t
      buffer[6] === 0x79 && // y
      buffer[7] === 0x70 // p
    ) {
      return { ok: true, mimeType: 'video/mp4', rejectionReason: null };
    }
    return { ok: false, mimeType: null, rejectionReason: 'INVALID_MAGIC_BYTES' };
  }

  // JPEG: FF D8 FF
  if (
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { ok: true, mimeType: 'image/jpeg', rejectionReason: null };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ok: true, mimeType: 'image/png', rejectionReason: null };
  }

  // WebP: RIFF ???? WEBP
  if (
    buffer.byteLength >= 12 &&
    buffer[0] === 0x52 && // R
    buffer[1] === 0x49 && // I
    buffer[2] === 0x46 && // F
    buffer[3] === 0x46 && // F
    buffer[8] === 0x57 && // W
    buffer[9] === 0x45 && // E
    buffer[10] === 0x42 && // B
    buffer[11] === 0x50 // P
  ) {
    return { ok: true, mimeType: 'image/webp', rejectionReason: null };
  }

  return { ok: false, mimeType: null, rejectionReason: 'INVALID_MAGIC_BYTES' };
}

function parseExifDateString(raw: string): Date | null {
  const cleaned = raw.replace(/\0+$/, '').trim();
  const match = EXIF_DATE_RE.exec(cleaned);
  if (!match) {
    return null;
  }

  const year = Number.parseInt(match[1] ?? '', 10);
  const month = Number.parseInt(match[2] ?? '', 10);
  const day = Number.parseInt(match[3] ?? '', 10);
  const hour = Number.parseInt(match[4] ?? '', 10);
  const minute = Number.parseInt(match[5] ?? '', 10);
  const second = Number.parseInt(match[6] ?? '', 10);

  if (
    year < 1990 ||
    year > 2100 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59 ||
    second < 0 ||
    second > 59
  ) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function readAsciiTagFromIfd(
  tiff: Buffer,
  ifdOffset: number,
  littleEndian: boolean,
  targetTags: ReadonlySet<number>,
): { readonly tag: number; readonly value: string } | null {
  if (ifdOffset < 0 || ifdOffset + 2 > tiff.byteLength) {
    return null;
  }

  const readU16 = (offset: number): number =>
    littleEndian ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
  const readU32 = (offset: number): number =>
    littleEndian ? tiff.readUInt32LE(offset) : tiff.readUInt32BE(offset);

  const entryCount = readU16(ifdOffset);
  for (let i = 0; i < entryCount; i += 1) {
    const entryOffset = ifdOffset + 2 + i * 12;
    if (entryOffset + 12 > tiff.byteLength) {
      break;
    }
    const tag = readU16(entryOffset);
    if (!targetTags.has(tag)) {
      continue;
    }
    const type = readU16(entryOffset + 2);
    const count = readU32(entryOffset + 4);
    if (type !== 2 || count < 19 || count > 64) {
      continue;
    }
    const valueOffset = count <= 4 ? entryOffset + 8 : readU32(entryOffset + 8);
    if (valueOffset < 0 || valueOffset + count > tiff.byteLength) {
      continue;
    }
    const value = tiff.subarray(valueOffset, valueOffset + count).toString('ascii');
    return { tag, value };
  }

  return null;
}

function readPointerTagFromIfd(
  tiff: Buffer,
  ifdOffset: number,
  littleEndian: boolean,
  targetTag: number,
): number | null {
  if (ifdOffset < 0 || ifdOffset + 2 > tiff.byteLength) {
    return null;
  }

  const readU16 = (offset: number): number =>
    littleEndian ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
  const readU32 = (offset: number): number =>
    littleEndian ? tiff.readUInt32LE(offset) : tiff.readUInt32BE(offset);

  const entryCount = readU16(ifdOffset);
  for (let i = 0; i < entryCount; i += 1) {
    const entryOffset = ifdOffset + 2 + i * 12;
    if (entryOffset + 12 > tiff.byteLength) {
      break;
    }
    if (readU16(entryOffset) === targetTag) {
      return readU32(entryOffset + 8);
    }
  }
  return null;
}

/**
 * Safely extracts ONLY `capturedAt` (`DateTimeOriginal` / `CreateDate` / `DateTime`)
 * from an EXIF buffer returned by `sharp().metadata().exif`, strictly ignoring all GPS,
 * Make/Model, serial number, software, and author/XMP tags (`00 §10`, `04 §3.4`).
 */
export function extractCapturedAtFromExif(exifBuffer: Buffer | undefined): Date | null {
  if (!exifBuffer || exifBuffer.byteLength < 8) {
    return null;
  }

  // Sharp returns either raw TIFF bytes or APP1 payload prefixed with "Exif\0\0".
  const hasExifPrefix =
    exifBuffer.byteLength >= 14 &&
    exifBuffer[0] === 0x45 && // E
    exifBuffer[1] === 0x78 && // x
    exifBuffer[2] === 0x69 && // i
    exifBuffer[3] === 0x66 && // f
    exifBuffer[4] === 0x00 &&
    exifBuffer[5] === 0x00;

  const tiff = hasExifPrefix ? exifBuffer.subarray(6) : exifBuffer;
  if (tiff.byteLength < 8) {
    return null;
  }

  const byteOrder = tiff.subarray(0, 2).toString('ascii');
  let littleEndian: boolean;
  if (byteOrder === 'II') {
    littleEndian = true;
  } else if (byteOrder === 'MM') {
    littleEndian = false;
  } else {
    return null;
  }

  const magic = littleEndian ? tiff.readUInt16LE(2) : tiff.readUInt16BE(2);
  if (magic !== 42) {
    return null;
  }

  const ifd0Offset = littleEndian ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  const exifSubIfdOffset = readPointerTagFromIfd(tiff, ifd0Offset, littleEndian, EXIF_IFD_POINTER_TAG);

  if (exifSubIfdOffset !== null) {
    const subTag = readAsciiTagFromIfd(
      tiff,
      exifSubIfdOffset,
      littleEndian,
      new Set([EXIF_DATE_TIME_ORIGINAL_TAG, EXIF_DATE_TIME_DIGITIZED_TAG]),
    );
    if (subTag) {
      const parsed = parseExifDateString(subTag.value);
      if (parsed) {
        return parsed;
      }
    }
  }

  const ifd0Date = readAsciiTagFromIfd(
    tiff,
    ifd0Offset,
    littleEndian,
    new Set([EXIF_DATE_TIME_TAG]),
  );
  if (ifd0Date) {
    return parseExifDateString(ifd0Date.value);
  }

  return null;
}

function encodeBase83(value: number, length: number): string {
  let result = '';
  for (let i = 1; i <= length; i += 1) {
    const digit = Math.floor(value / 83 ** (length - i)) % 83;
    result += BASE83_CHARS.charAt(digit);
  }
  return result;
}

function srgbToLinear(value: number): number {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value: number): number {
  const v = Math.max(0, Math.min(1, value));
  if (v <= 0.0031308) {
    return Math.round(v * 12.92 * 255 + 0.5);
  }
  return Math.round((1.055 * v ** (1 / 2.4) - 0.055) * 255 + 0.5);
}

function signPow(val: number, exp: number): number {
  return Math.sign(val) * Math.abs(val) ** exp;
}

function encodeDc(r: number, g: number, b: number): number {
  return (linearToSrgb(r) << 16) + (linearToSrgb(g) << 8) + linearToSrgb(b);
}

function encodeAc(r: number, g: number, b: number, maximumValue: number): number {
  const quant = (v: number): number =>
    Math.max(0, Math.min(18, Math.floor(signPow(v / maximumValue, 0.5) * 9 + 9.5)));
  return quant(r) * 19 * 19 + quant(g) * 19 + quant(b);
}

/**
 * Lightweight pure-TypeScript BlurHash encoder (`4x3` components) for instant
 * Flutter placeholder rendering without adding a native or extra npm dependency.
 */
export function encodeBlurHashFromRgba(
  pixels: Uint8Array | Buffer,
  width: number,
  height: number,
  componentX = BLURHASH_COMPONENTS_X,
  componentY = BLURHASH_COMPONENTS_Y,
): string {
  const factors: Array<[number, number, number]> = [];
  for (let j = 0; j < componentY; j += 1) {
    for (let i = 0; i < componentX; i += 1) {
      const normalization = i === 0 && j === 0 ? 1 : 2;
      let r = 0;
      let g = 0;
      let b = 0;
      for (let y = 0; y < height; y += 1) {
        const cosY = Math.cos((Math.PI * j * y) / height);
        for (let x = 0; x < width; x += 1) {
          const basis = normalization * Math.cos((Math.PI * i * x) / width) * cosY;
          const idx = (y * width + x) * 4;
          r += basis * srgbToLinear(pixels[idx] ?? 0);
          g += basis * srgbToLinear(pixels[idx + 1] ?? 0);
          b += basis * srgbToLinear(pixels[idx + 2] ?? 0);
        }
      }
      const scale = 1 / (width * height);
      factors.push([r * scale, g * scale, b * scale]);
    }
  }

  const dc = factors[0] ?? [0, 0, 0];
  const ac = factors.slice(1);
  const sizeFlag = componentX - 1 + (componentY - 1) * 9;

  let hash = encodeBase83(sizeFlag, 1);

  let maximumValue = 1;
  if (ac.length > 0) {
    const actualMax = Math.max(
      ...ac.map(([r, g, b]) => Math.max(Math.abs(r), Math.abs(g), Math.abs(b))),
    );
    const quantisedMax = Math.max(0, Math.min(82, Math.floor(actualMax * 166 - 0.5)));
    maximumValue = (quantisedMax + 1) / 166;
    hash += encodeBase83(quantisedMax, 1);
  } else {
    hash += encodeBase83(0, 1);
  }

  hash += encodeBase83(encodeDc(dc[0], dc[1], dc[2]), 4);
  for (const [r, g, b] of ac) {
    hash += encodeBase83(encodeAc(r, g, b, maximumValue), 2);
  }

  return hash;
}

export interface MediaProcessReadyUpdate {
  readonly mediaId: string;
  readonly urlThumb: string;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
  readonly width: number;
  readonly height: number;
  readonly phash: bigint;
  readonly phashHex: string;
  readonly phashBands: readonly [number, number, number, number];
  readonly blurhash: string;
  readonly capturedAt: Date | null;
  readonly processedAt: Date;
}

export interface MediaProcessRejectedUpdate {
  readonly mediaId: string;
  readonly reason: MediaRejectionReason;
  readonly processedAt: Date;
}

export interface MediaProcessRepository {
  markRejected(update: MediaProcessRejectedUpdate): Promise<void>;
  markReady(
    update: MediaProcessReadyUpdate,
  ): Promise<{ readonly listingStatus?: string | null } | void>;
  /** Called once retries are exhausted so the seller sees a failed photo instead of an endless wait. */
  markFailed?(mediaId: string): Promise<void>;
}

export interface MediaProcessDeps {
  readonly s3: WorkerS3Adapter;
  readonly repo: MediaProcessRepository;
  readonly logger?: Logger;
  readonly now?: () => Date;
  readonly enqueueRiskScan?: (
    payload: ListingRiskScanJobPayload & {
      readonly _otel?: { readonly traceparent: string; readonly requestId: string };
    },
  ) => Promise<void>;
}

export interface MediaProcessRejectedResult {
  readonly status: 'REJECTED';
  readonly mediaId: string;
  readonly reason: MediaRejectionReason;
  readonly deletedRaw: boolean;
}

export interface MediaProcessReadyResult {
  readonly status: 'READY';
  readonly mediaId: string;
  readonly mimeType: AllowedImageMimeType;
  readonly width: number;
  readonly height: number;
  readonly urlThumb: string;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
  readonly variantKeys: readonly string[];
  readonly phashHex: string;
  readonly phash: bigint;
  readonly phashBands: readonly [number, number, number, number];
  readonly blurhash: string;
  readonly capturedAt: Date | null;
  readonly riskScanTriggered: boolean;
  readonly riskScanPayload: ListingRiskScanJobPayload | null;
}

export type MediaProcessResult = MediaProcessRejectedResult | MediaProcessReadyResult;

function buildVariantPrefix(payload: MediaProcessJobPayload): string {
  if (payload.listingId) {
    return `listings/${payload.listingId}/${payload.mediaId}`;
  }
  return `uploads/${payload.userId}/${payload.mediaId}`;
}

async function rejectMedia(
  payload: MediaProcessJobPayload,
  reason: MediaRejectionReason,
  deps: MediaProcessDeps,
  now: Date,
): Promise<MediaProcessRejectedResult> {
  if (payload.listingId) {
    await deps.repo.markRejected({
      mediaId: payload.mediaId,
      reason,
      processedAt: now,
    });
  }

  let deletedRaw = false;
  try {
    const deletion = await deps.s3.deleteObjects([payload.objectKey]);
    deletedRaw = deletion.deletedCount > 0;
  } catch (err) {
    deps.logger?.warn(
      { mediaId: payload.mediaId, objectKey: payload.objectKey, err },
      'Failed to delete rejected raw S3 object',
    );
  }

  deps.logger?.warn(
    { mediaId: payload.mediaId, reason, deletedRaw },
    'Rejected uploaded media during magic-byte / format validation',
  );

  return {
    status: 'REJECTED',
    mediaId: payload.mediaId,
    reason,
    deletedRaw,
  };
}

/**
 * Processes a `media.process` BullMQ job (`00 D-07`, `00 §10`, `04 §3`):
 * 1. Downloads the private raw upload from R2/MinIO.
 * 2. Validates genuine magic bytes (`JPEG`/`PNG`/`WebP`), rejecting SVG/disguised files.
 * 3. Safely extracts `capturedAt` before unconditionally stripping ALL EXIF/GPS/XMP tags.
 * 4. Renders `thumb_320.webp`, `card_720.webp`, and `full_1440.webp` (`DEC-001`) via `sharp`.
 *    (For `AVATAR`, renders `320x320` cover `thumb_320.webp` only.)
 * 5. Computes BlurHash (`4x3`) and 64-bit DCT `pHash` + 4 signed 16-bit band projections.
 * 6. Uploads public immutable WebP variants to S3/R2, marks DB row `READY`.
 * 7. Triggers `listing.risk_scan` if the parent listing is `ACTIVE`.
 */
export async function processMediaJob(
  rawPayload: MediaProcessJobPayload,
  deps: MediaProcessDeps,
  trace?: Pick<WorkerJobTraceContext, 'traceparent' | 'requestId'>,
): Promise<MediaProcessResult> {
  const payload = MediaProcessJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();

  const rawObject = await deps.s3.getObjectBuffer(payload.objectKey, {
    maxBytes:
      payload.type === 'VIDEO' ? MEDIA_LIMITS.MAX_VIDEO_BYTES : MEDIA_LIMITS.MAX_IMAGE_BYTES,
  });

  if (payload.type === 'IMAGE' && rawObject.contentLength > MEDIA_LIMITS.MAX_IMAGE_BYTES) {
    return rejectMedia(payload, 'FILE_TOO_LARGE', deps, now);
  }

  const magic = inspectMediaMagicBytes(rawObject.buffer, payload.type);
  if (!magic.ok || !magic.mimeType) {
    return rejectMedia(payload, magic.rejectionReason ?? 'INVALID_MAGIC_BYTES', deps, now);
  }

  if (payload.type === 'VIDEO' || magic.mimeType === 'video/mp4') {
    return rejectMedia(payload, 'UNSUPPORTED_VIDEO_IN_P1', deps, now);
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(rawObject.buffer, {
      limitInputPixels: SHARP_MAX_INPUT_PIXELS,
      failOn: 'truncated',
    }).metadata();
  } catch {
    return rejectMedia(payload, 'CORRUPT_IMAGE', deps, now);
  }

  // Extract ONLY capturedAt before stripping all EXIF/GPS/XMP/device metadata unconditionally.
  const capturedAt = extractCapturedAtFromExif(metadata.exif);

  const prefix = buildVariantPrefix(payload);
  const variantKeys: string[] = [];

  // Normalize orientation + sRGB colorspace; NEVER call .withMetadata()!
  const createPipeline = () =>
    sharp(rawObject.buffer, {
      limitInputPixels: SHARP_MAX_INPUT_PIXELS,
      failOn: 'truncated',
    })
      .rotate()
      .toColorspace('srgb');

  let urlThumb: string;
  let urlCard: string | null = null;
  let urlFull: string | null = null;
  let outWidth: number;
  let outHeight: number;

  try {
    if (payload.purpose === 'AVATAR') {
      const thumbResult = await createPipeline()
        .resize(IMAGE_VARIANTS.thumb_320, IMAGE_VARIANTS.thumb_320, {
          fit: 'cover',
        })
        .webp({ quality: 78, effort: 4 })
        .toBuffer({ resolveWithObject: true });

      const thumbKey = `${prefix}/thumb_320.webp`;
      const uploadedThumb = await deps.s3.putProcessedVariant({
        key: thumbKey,
        body: thumbResult.data,
        contentType: 'image/webp',
        cacheControl: PROCESSED_VARIANT_CACHE_CONTROL,
      });

      urlThumb = uploadedThumb.publicUrl;
      variantKeys.push(thumbKey);
      outWidth = thumbResult.info.width;
      outHeight = thumbResult.info.height;
    } else {
      const [thumbResult, cardResult, fullResult] = await Promise.all([
        createPipeline()
          .resize(IMAGE_VARIANTS.thumb_320, undefined, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: 78, effort: 4 })
          .toBuffer({ resolveWithObject: true }),
        createPipeline()
          .resize(IMAGE_VARIANTS.card_720, undefined, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: 82, effort: 4 })
          .toBuffer({ resolveWithObject: true }),
        createPipeline()
          .resize(IMAGE_VARIANTS.full_1440, IMAGE_VARIANTS.full_1440, {
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: 85, effort: 4 })
          .toBuffer({ resolveWithObject: true }),
      ]);

      const thumbKey = `${prefix}/thumb_320.webp`;
      const cardKey = `${prefix}/card_720.webp`;
      const fullKey = `${prefix}/full_1440.webp`;

      const [uploadedThumb, uploadedCard, uploadedFull] = await Promise.all([
        deps.s3.putProcessedVariant({
          key: thumbKey,
          body: thumbResult.data,
          contentType: 'image/webp',
          cacheControl: PROCESSED_VARIANT_CACHE_CONTROL,
        }),
        deps.s3.putProcessedVariant({
          key: cardKey,
          body: cardResult.data,
          contentType: 'image/webp',
          cacheControl: PROCESSED_VARIANT_CACHE_CONTROL,
        }),
        deps.s3.putProcessedVariant({
          key: fullKey,
          body: fullResult.data,
          contentType: 'image/webp',
          cacheControl: PROCESSED_VARIANT_CACHE_CONTROL,
        }),
      ]);

      urlThumb = uploadedThumb.publicUrl;
      urlCard = uploadedCard.publicUrl;
      urlFull = uploadedFull.publicUrl;
      variantKeys.push(thumbKey, cardKey, fullKey);
      outWidth = fullResult.info.width;
      outHeight = fullResult.info.height;
    }
  } catch {
    return rejectMedia(payload, 'CORRUPT_IMAGE', deps, now);
  }

  // BlurHash from 32x32 RGBA
  const blurRgba = await createPipeline()
    .resize(BLURHASH_SIZE, BLURHASH_SIZE, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const blurhash = encodeBlurHashFromRgba(
    blurRgba.data,
    blurRgba.info.width,
    blurRgba.info.height,
    BLURHASH_COMPONENTS_X,
    BLURHASH_COMPONENTS_Y,
  );

  // 64-bit DCT perceptual hash & signed 16-bit band projections
  const phashHex = await computePhash64(rawObject.buffer);
  const phash = phashHexToBigInt(phashHex);
  const phashBands = splitPhashSignedBands(phash);

  // Chat photos have no database row: the API waits for the variants written above. The raw file
  // may hold GPS data and nothing needs it any more.
  if (!payload.listingId) {
    await deps.s3.deleteObjects([payload.objectKey]);
  }

  const readyOutcome = payload.listingId
    ? await deps.repo.markReady({
        mediaId: payload.mediaId,
        urlThumb,
        urlCard,
        urlFull,
        width: outWidth,
        height: outHeight,
        phash,
        phashHex,
        phashBands,
        blurhash,
        capturedAt,
        processedAt: now,
      })
    : null;

  const isActiveListing = payload.listingId !== null && readyOutcome?.listingStatus === 'ACTIVE';
  let riskScanPayload: ListingRiskScanJobPayload | null = null;
  let riskScanTriggered = false;

  if (isActiveListing && payload.listingId) {
    riskScanPayload = {
      listingId: payload.listingId,
      trigger: 'MEDIA_READY',
      mediaId: payload.mediaId,
    };

    if (deps.enqueueRiskScan) {
      const outbound = trace ? withJobOtelPayload(riskScanPayload, trace) : riskScanPayload;
      await deps.enqueueRiskScan(outbound);
      riskScanTriggered = true;
    }
  }

  return {
    status: 'READY',
    mediaId: payload.mediaId,
    mimeType: magic.mimeType,
    width: outWidth,
    height: outHeight,
    urlThumb,
    urlCard,
    urlFull,
    variantKeys,
    phashHex,
    phash,
    phashBands,
    blurhash,
    capturedAt,
    riskScanTriggered,
    riskScanPayload,
  };
}

/**
 * Minimal structural Prisma client contract for `createPrismaMediaProcessRepository`.
 */
export interface PrismaMediaProcessClientLike {
  readonly listingMedia: {
    update(args: {
      where: { id: string };
      data: Record<string, unknown>;
      select?: {
        listing?: {
          select: {
            status: boolean;
          };
        };
      };
    }): Promise<{
      listing?: {
        status: string;
      } | null;
    }>;
  };
}

/**
 * Creates a `MediaProcessRepository` backed by Prisma 6 `listingMedia.update`.
 */
export function createPrismaMediaProcessRepository(
  prisma: PrismaMediaProcessClientLike,
): MediaProcessRepository {
  return {
    async markRejected(update: MediaProcessRejectedUpdate): Promise<void> {
      await prisma.listingMedia.update({
        where: { id: update.mediaId },
        data: {
          status: 'REJECTED',
          rejectionReason: update.reason,
          updatedAt: update.processedAt,
        },
      });
    },

    async markFailed(mediaId: string): Promise<void> {
      await prisma.listingMedia.update({
        where: { id: mediaId },
        data: { status: 'FAILED', updatedAt: new Date() },
      });
    },

    async markReady(update: MediaProcessReadyUpdate) {
      const updated = await prisma.listingMedia.update({
        where: { id: update.mediaId },
        data: {
          status: 'READY',
          urlThumb: update.urlThumb,
          urlCard: update.urlCard,
          urlFull: update.urlFull,
          width: update.width,
          height: update.height,
          phash: update.phash,
          phashBand0: update.phashBands[0],
          phashBand1: update.phashBands[1],
          phashBand2: update.phashBands[2],
          phashBand3: update.phashBands[3],
          blurhash: update.blurhash,
          capturedAt: update.capturedAt,
          rejectionReason: null,
          updatedAt: update.processedAt,
        },
        select: {
          listing: {
            select: {
              status: true,
            },
          },
        },
      });

      return {
        listingStatus: updated.listing?.status ?? null,
      };
    },
  };
}
