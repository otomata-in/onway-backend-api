import { splitPhashSignedBands } from '@sellox/db';
import { QUEUE_NAMES } from '@sellox/contracts/core';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import {
  DUPLICATE_PHASH_MAX_DISTANCE,
  computePhash64,
  hammingDistanceHex,
  phashHexToBigInt,
  splitPhashHexSignedBands,
} from '../src/lib/phash.js';
import {
  PROCESSED_VARIANT_CACHE_CONTROL,
  createInMemoryWorkerS3Adapter,
} from '../src/lib/s3.js';
import {
  MEDIA_GC_UPLOADING_MAX_AGE_HOURS,
  type MediaGcRepository,
  type StaleUploadingMediaRow,
  processMediaGcJob,
} from '../src/processors/mediaGc.js';
import {
  type MediaProcessReadyUpdate,
  type MediaProcessRejectedUpdate,
  type MediaProcessRepository,
  extractCapturedAtFromExif,
  inspectMediaMagicBytes,
  processMediaJob,
} from '../src/processors/mediaProcess.js';
import {
  MEDIA_GC_CRON_PATTERN,
  MEDIA_GC_SCHEDULER_ID,
  registerMediaGcScheduler,
} from '../src/schedulers/mediaGcScheduler.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const LISTING_ID = '22222222-2222-4222-8222-222222222222';
const MEDIA_ID = '33333333-3333-4333-8333-333333333333';

/**
 * Generates a deterministic, structured RGB image buffer with distinct spatial
 * frequency patterns (quadrants + diagonal gradient + bars) suitable for DCT pHash testing.
 */
async function createStructuredImageBuffer(
  width: number,
  height: number,
  format: 'png' | 'jpeg' | 'webp' = 'png',
  variant: 'A' | 'B' = 'A',
): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = x / width;
      const ny = y / height;
      const idx = (y * width + x) * 3;
      if (variant === 'A') {
        const brightBlock = nx < 0.45 && ny < 0.55 ? 190 : 35;
        const stripe = Math.floor(nx * 6) % 2 === 0 ? 45 : -20;
        raw[idx] = Math.max(0, Math.min(255, Math.round(brightBlock + ny * 60 + stripe)));
        raw[idx + 1] = Math.max(0, Math.min(255, Math.round(40 + nx * 180 - ny * 40)));
        raw[idx + 2] = Math.max(0, Math.min(255, Math.round(210 - nx * 160 + (ny > 0.6 ? 40 : 0))));
      } else {
        const checker = (Math.floor(nx * 4) + Math.floor(ny * 4)) % 2 === 0 ? 225 : 20;
        raw[idx] = checker;
        raw[idx + 1] = Math.max(0, Math.min(255, Math.round((1 - ny) * 230)));
        raw[idx + 2] = Math.max(0, Math.min(255, Math.round(nx * 240)));
      }
    }
  }

  const pipeline = sharp(raw, { raw: { width, height, channels: 3 } });
  if (format === 'jpeg') {
    return pipeline.jpeg({ quality: 92 }).toBuffer();
  }
  if (format === 'webp') {
    return pipeline.webp({ quality: 90 }).toBuffer();
  }
  return pipeline.png().toBuffer();
}

/**
 * Builds a minimal valid little-endian TIFF EXIF APP1 buffer containing:
 * - IFD0: Make ("SellOxTestCam"), Model ("SecretDevice99"), ExifIFD pointer, GPSIFD pointer
 * - ExifIFD: DateTimeOriginal ("2026:12:20 14:35:00")
 * - GPSIFD: dummy latitude ref ("N")
 */
function buildSyntheticExifBuffer(dateTimeOriginal = '2026:12:20 14:35:00'): Buffer {
  const buf = Buffer.alloc(160);
  // TIFF Header: "II", 42, IFD0 offset = 8
  buf.write('II', 0, 'ascii');
  buf.writeUInt16LE(42, 2);
  buf.writeUInt32LE(8, 4);

  // IFD0 at offset 8: 4 entries (2 + 4*12 + 4 = 54 bytes -> ends at 62)
  buf.writeUInt16LE(4, 8);
  const makeOffset = 104;
  const modelOffset = 120;
  const exifIfdOffset = 62;
  const gpsIfdOffset = 84;
  const dateOffset = 138;

  // Entry 0: Make (0x010F), ASCII (2), len 14
  buf.writeUInt16LE(0x010f, 10);
  buf.writeUInt16LE(2, 12);
  buf.writeUInt32LE(14, 14);
  buf.writeUInt32LE(makeOffset, 18);

  // Entry 1: Model (0x0110), ASCII (2), len 15
  buf.writeUInt16LE(0x0110, 22);
  buf.writeUInt16LE(2, 24);
  buf.writeUInt32LE(15, 26);
  buf.writeUInt32LE(modelOffset, 30);

  // Entry 2: ExifIFD pointer (0x8769), LONG (4), count 1
  buf.writeUInt16LE(0x8769, 34);
  buf.writeUInt16LE(4, 36);
  buf.writeUInt32LE(1, 38);
  buf.writeUInt32LE(exifIfdOffset, 42);

  // Entry 3: GPSIFD pointer (0x8825), LONG (4), count 1
  buf.writeUInt16LE(0x8825, 46);
  buf.writeUInt16LE(4, 48);
  buf.writeUInt32LE(1, 50);
  buf.writeUInt32LE(gpsIfdOffset, 54);

  // Next IFD offset = 0
  buf.writeUInt32LE(0, 58);

  // ExifIFD at 62: 1 entry -> DateTimeOriginal (0x9003), ASCII (2), len 20
  buf.writeUInt16LE(1, exifIfdOffset);
  buf.writeUInt16LE(0x9003, exifIfdOffset + 2);
  buf.writeUInt16LE(2, exifIfdOffset + 4);
  buf.writeUInt32LE(20, exifIfdOffset + 6);
  buf.writeUInt32LE(dateOffset, exifIfdOffset + 10);
  buf.writeUInt32LE(0, exifIfdOffset + 14);

  // GPSIFD at 84: 1 entry -> GPSLatitudeRef (0x0001), ASCII (2), len 2, inline "N\0"
  buf.writeUInt16LE(1, gpsIfdOffset);
  buf.writeUInt16LE(0x0001, gpsIfdOffset + 2);
  buf.writeUInt16LE(2, gpsIfdOffset + 4);
  buf.writeUInt32LE(2, gpsIfdOffset + 6);
  buf.write('N\0\0\0', gpsIfdOffset + 10, 'ascii');
  buf.writeUInt32LE(0, gpsIfdOffset + 14);

  // ASCII payloads
  buf.write('SellOxTestCam\0', makeOffset, 'ascii');
  buf.write('SecretDevice99\0', modelOffset, 'ascii');
  buf.write(`${dateTimeOriginal}\0`, dateOffset, 'ascii');

  return buf;
}

function createFakeMediaProcessRepo(listingStatus: string | null = 'DRAFT') {
  const readyUpdates: MediaProcessReadyUpdate[] = [];
  const rejectedUpdates: MediaProcessRejectedUpdate[] = [];
  const repo: MediaProcessRepository = {
    async markRejected(update) {
      rejectedUpdates.push(update);
    },
    async markReady(update) {
      readyUpdates.push(update);
      return { listingStatus };
    },
  };
  return { repo, readyUpdates, rejectedUpdates };
}

describe('P1-WRK-02 — Workers Media Pipeline (mediaProcess, mediaGc, pHash, sharp)', () => {
  describe('magic-byte validation', () => {
    it('accepts genuine JPEG, PNG, and WebP buffers', async () => {
      const [jpeg, png, webp] = await Promise.all([
        createStructuredImageBuffer(64, 64, 'jpeg'),
        createStructuredImageBuffer(64, 64, 'png'),
        createStructuredImageBuffer(64, 64, 'webp'),
      ]);

      expect(inspectMediaMagicBytes(jpeg)).toEqual({
        ok: true,
        mimeType: 'image/jpeg',
        rejectionReason: null,
      });
      expect(inspectMediaMagicBytes(png)).toEqual({
        ok: true,
        mimeType: 'image/png',
        rejectionReason: null,
      });
      expect(inspectMediaMagicBytes(webp)).toEqual({
        ok: true,
        mimeType: 'image/webp',
        rejectionReason: null,
      });
    });

    it('rejects SVG disguised as .jpg, marks DB REJECTED, and deletes raw S3 object', async () => {
      const s3 = createInMemoryWorkerS3Adapter();
      const rawKey = `listings/${LISTING_ID}/${MEDIA_ID}/photo.jpg`;
      const svgDisguised = Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
        'utf8',
      );
      s3.putRawObject(rawKey, svgDisguised, 'image/jpeg');

      const { repo, readyUpdates, rejectedUpdates } = createFakeMediaProcessRepo('ACTIVE');
      const enqueueRiskScan = vi.fn().mockResolvedValue(undefined);

      const result = await processMediaJob(
        {
          mediaId: MEDIA_ID,
          listingId: LISTING_ID,
          userId: USER_ID,
          purpose: 'LISTING',
          objectKey: rawKey,
          type: 'IMAGE',
        },
        { s3, repo, enqueueRiskScan },
      );

      expect(result).toEqual({
        status: 'REJECTED',
        mediaId: MEDIA_ID,
        reason: 'SVG_NOT_ALLOWED',
        deletedRaw: true,
      });
      expect(readyUpdates).toHaveLength(0);
      expect(rejectedUpdates).toHaveLength(1);
      expect(rejectedUpdates[0]?.reason).toBe('SVG_NOT_ALLOWED');
      expect(s3.inspectObject(rawKey)).toBeUndefined();
      expect(enqueueRiskScan).not.toHaveBeenCalled();
    });

    it('rejects empty buffers and arbitrary non-image bytes', () => {
      expect(inspectMediaMagicBytes(Buffer.alloc(0))).toEqual({
        ok: false,
        mimeType: null,
        rejectionReason: 'EMPTY_FILE',
      });
      expect(inspectMediaMagicBytes(Buffer.from('not really an image file'))).toEqual({
        ok: false,
        mimeType: null,
        rejectionReason: 'INVALID_MAGIC_BYTES',
      });
    });
  });

  describe('EXIF capturedAt extraction, GPS/device stripping & WebP variant rendering', () => {
    it('extracts capturedAt safely and strips all EXIF/GPS/device tags from 320/720/1440 WebP outputs', async () => {
      const exifPayload = buildSyntheticExifBuffer('2026:12:20 14:35:00');
      expect(extractCapturedAtFromExif(exifPayload)?.toISOString()).toBe('2026-12-20T14:35:00.000Z');

      const basePng = await createStructuredImageBuffer(2000, 1500, 'png', 'A');
      const jpegWithExif = await sharp(basePng)
        .jpeg({ quality: 92 })
        .withMetadata({ exif: { IFD0: { Make: 'SellOxTestCam', Model: 'SecretDevice99' }, IFD2: { DateTimeOriginal: '2026:12:20 14:35:00' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '8/1 33/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '76/1 52/1 0/1' } } })
        .toBuffer();

      // Confirm source JPEG truly carries EXIF metadata before processing
      const sourceMeta = await sharp(jpegWithExif).metadata();
      expect(sourceMeta.exif).toBeDefined();
      expect(extractCapturedAtFromExif(sourceMeta.exif)?.toISOString()).toBe('2026-12-20T14:35:00.000Z');

      const s3 = createInMemoryWorkerS3Adapter();
      const rawKey = `listings/${LISTING_ID}/${MEDIA_ID}/orig`;
      s3.putRawObject(rawKey, jpegWithExif, 'image/jpeg');

      const { repo, readyUpdates, rejectedUpdates } = createFakeMediaProcessRepo('ACTIVE');
      const enqueueRiskScan = vi.fn().mockResolvedValue(undefined);
      const trace = {
        traceparent: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
        requestId: 'req_media_test_1',
      };

      const result = await processMediaJob(
        {
          mediaId: MEDIA_ID,
          listingId: LISTING_ID,
          userId: USER_ID,
          purpose: 'LISTING',
          objectKey: rawKey,
          type: 'IMAGE',
        },
        { s3, repo, enqueueRiskScan },
        trace,
      );

      expect(rejectedUpdates).toHaveLength(0);
      expect(readyUpdates).toHaveLength(1);
      expect(result.status).toBe('READY');
      if (result.status !== 'READY') {
        throw new Error('Expected READY result');
      }

      expect(result.capturedAt?.toISOString()).toBe('2026-12-20T14:35:00.000Z');
      expect(result.variantKeys).toEqual([
        `listings/${LISTING_ID}/${MEDIA_ID}/thumb_320.webp`,
        `listings/${LISTING_ID}/${MEDIA_ID}/card_720.webp`,
        `listings/${LISTING_ID}/${MEDIA_ID}/full_1440.webp`,
      ]);
      expect(result.blurhash.length).toBeGreaterThanOrEqual(20);
      expect(result.phashHex).toMatch(/^[0-9a-f]{16}$/);
      expect(result.phashBands).toEqual(splitPhashSignedBands(result.phash));

      // Verify exact dimensions and stripped metadata for all 3 variants
      const thumbObj = s3.inspectObject(result.variantKeys[0]!);
      const cardObj = s3.inspectObject(result.variantKeys[1]!);
      const fullObj = s3.inspectObject(result.variantKeys[2]!);
      expect(thumbObj?.cacheControl).toBe(PROCESSED_VARIANT_CACHE_CONTROL);
      expect(cardObj?.cacheControl).toBe(PROCESSED_VARIANT_CACHE_CONTROL);
      expect(fullObj?.cacheControl).toBe(PROCESSED_VARIANT_CACHE_CONTROL);

      const [thumbMeta, cardMeta, fullMeta] = await Promise.all([
        sharp(thumbObj!.body).metadata(),
        sharp(cardObj!.body).metadata(),
        sharp(fullObj!.body).metadata(),
      ]);

      expect(thumbMeta.format).toBe('webp');
      expect(thumbMeta.width).toBe(320);
      expect(thumbMeta.exif).toBeUndefined();
      expect(thumbMeta.xmp).toBeUndefined();
      expect(thumbMeta.iptc).toBeUndefined();

      expect(cardMeta.format).toBe('webp');
      expect(cardMeta.width).toBe(720);
      expect(cardMeta.exif).toBeUndefined();
      expect(cardMeta.xmp).toBeUndefined();
      expect(cardMeta.iptc).toBeUndefined();

      expect(fullMeta.format).toBe('webp');
      expect(fullMeta.width).toBe(1440);
      expect(fullMeta.height).toBe(1080);
      expect(fullMeta.exif).toBeUndefined();
      expect(fullMeta.xmp).toBeUndefined();
      expect(fullMeta.iptc).toBeUndefined();

      // Ensure raw device/GPS ASCII strings never survive in any output buffer
      for (const obj of [thumbObj!, cardObj!, fullObj!]) {
        const text = obj.body.toString('latin1');
        expect(text).not.toContain('SellOxTestCam');
        expect(text).not.toContain('SecretDevice99');
      }

      // Active listing triggers listing.risk_scan with propagated _otel context
      expect(result.riskScanTriggered).toBe(true);
      expect(enqueueRiskScan).toHaveBeenCalledTimes(1);
      expect(enqueueRiskScan).toHaveBeenCalledWith({
        listingId: LISTING_ID,
        trigger: 'MEDIA_READY',
        mediaId: MEDIA_ID,
        _otel: trace,
      });
    });

    it('renders only 320x320 cover thumb_320.webp for AVATAR purpose and skips risk_scan for non-ACTIVE listings', async () => {
      const png = await createStructuredImageBuffer(800, 600, 'png', 'A');
      const s3 = createInMemoryWorkerS3Adapter();
      const rawKey = `uploads/${USER_ID}/${MEDIA_ID}/orig`;
      s3.putRawObject(rawKey, png, 'image/png');

      const { repo } = createFakeMediaProcessRepo('DRAFT');
      const enqueueRiskScan = vi.fn().mockResolvedValue(undefined);

      const result = await processMediaJob(
        {
          mediaId: MEDIA_ID,
          listingId: null,
          userId: USER_ID,
          purpose: 'AVATAR',
          objectKey: rawKey,
          type: 'IMAGE',
        },
        { s3, repo, enqueueRiskScan },
      );

      expect(result.status).toBe('READY');
      if (result.status !== 'READY') {
        throw new Error('Expected READY result');
      }
      expect(result.variantKeys).toEqual([`uploads/${USER_ID}/${MEDIA_ID}/thumb_320.webp`]);
      expect(result.urlCard).toBeNull();
      expect(result.urlFull).toBeNull();
      expect(result.width).toBe(320);
      expect(result.height).toBe(320);
      expect(result.riskScanTriggered).toBe(false);
      expect(enqueueRiskScan).not.toHaveBeenCalled();
    });

    it('processes a CHAT photo without a database row and removes the original', async () => {
      const s3 = createInMemoryWorkerS3Adapter();
      const rawKey = `raw/${USER_ID}/${MEDIA_ID}.png`;
      s3.putRawObject(rawKey, await createStructuredImageBuffer(800, 600, 'png', 'A'), 'image/png');
      const { repo, readyUpdates, rejectedUpdates } = createFakeMediaProcessRepo('ACTIVE');
      const job = {
        mediaId: MEDIA_ID,
        listingId: null,
        userId: USER_ID,
        purpose: 'CHAT' as const,
        objectKey: rawKey,
        type: 'IMAGE' as const,
      };

      const result = await processMediaJob(job, { s3, repo });
      expect(result.status === 'READY' && result.variantKeys).toEqual(
        ['thumb_320', 'card_720', 'full_1440'].map((v) => `uploads/${USER_ID}/${MEDIA_ID}/${v}.webp`),
      );
      expect(s3.inspectObject(rawKey)).toBeUndefined();

      s3.putRawObject(rawKey, Buffer.from('not a photo'), 'image/png');
      expect((await processMediaJob(job, { s3, repo })).status).toBe('REJECTED');
      expect([...readyUpdates, ...rejectedUpdates]).toEqual([]);
    });
  });

  describe('64-bit DCT perceptual hash (pHash)', () => {
    it('stays within Hamming distance <= 6 across resize and lossy re-encode, and separates distinct images', async () => {
      const original = await createStructuredImageBuffer(1600, 1200, 'png', 'A');
      const resizedJpeg = await sharp(original)
        .resize(720, 540)
        .jpeg({ quality: 75 })
        .toBuffer();
      const resizedWebp = await sharp(original)
        .resize(320, 240)
        .webp({ quality: 78 })
        .toBuffer();
      const distinct = await createStructuredImageBuffer(1600, 1200, 'png', 'B');

      const [hashOrig, hashJpeg, hashWebp, hashDistinct] = await Promise.all([
        computePhash64(original),
        computePhash64(resizedJpeg),
        computePhash64(resizedWebp),
        computePhash64(distinct),
      ]);

      expect(hashOrig).toMatch(/^[0-9a-f]{16}$/);
      expect(hammingDistanceHex(hashOrig, hashOrig)).toBe(0);
      expect(hammingDistanceHex(hashOrig, hashJpeg)).toBeLessThanOrEqual(
        DUPLICATE_PHASH_MAX_DISTANCE,
      );
      expect(hammingDistanceHex(hashOrig, hashWebp)).toBeLessThanOrEqual(
        DUPLICATE_PHASH_MAX_DISTANCE,
      );
      expect(hammingDistanceHex(hashOrig, hashDistinct)).toBeGreaterThan(
        DUPLICATE_PHASH_MAX_DISTANCE,
      );

      const bands = splitPhashHexSignedBands(hashOrig);
      expect(bands).toEqual(splitPhashSignedBands(phashHexToBigInt(hashOrig)));
      for (const b of bands) {
        expect(b).toBeGreaterThanOrEqual(-32768);
        expect(b).toBeLessThanOrEqual(32767);
      }
    });
  });

  describe('mediaGc orphan sweep & singleton scheduler', () => {
    it('sweeps UPLOADING orphans older than 24h from S3 and DB while leaving fresh rows intact', async () => {
      const now = new Date('2026-12-22T12:00:00.000Z');
      const rows: StaleUploadingMediaRow[] = [
        {
          id: 'aaaa1111-1111-4111-8111-111111111111',
          objectKeyRaw: 'raw/orphan-1.jpg',
          createdAt: new Date(now.getTime() - (MEDIA_GC_UPLOADING_MAX_AGE_HOURS + 2) * 3_600_000),
        },
        {
          id: 'bbbb2222-2222-4222-8222-222222222222',
          objectKeyRaw: 'raw/orphan-2.png',
          createdAt: new Date(now.getTime() - 48 * 3_600_000),
        },
        {
          id: 'cccc3333-3333-4333-8333-333333333333',
          objectKeyRaw: 'raw/fresh-upload.jpg',
          createdAt: new Date(now.getTime() - 2 * 3_600_000),
        },
      ];

      const s3 = createInMemoryWorkerS3Adapter();
      for (const r of rows) {
        s3.putRawObject(r.objectKeyRaw, Buffer.from('raw-bytes'));
      }

      const dbState = new Map(rows.map((r) => [r.id, r]));
      const repo: MediaGcRepository = {
        async findStaleUploadingMedia({ olderThan, limit }) {
          return Array.from(dbState.values())
            .filter((r) => r.createdAt < olderThan)
            .slice(0, limit);
        },
        async deleteMediaRows({ ids }) {
          let deleted = 0;
          for (const id of ids) {
            if (dbState.delete(id)) {
              deleted += 1;
            }
          }
          return deleted;
        },
      };

      // Dry-run first: detects 2 orphans without deleting
      const dryRunResult = await processMediaGcJob(
        { scheduledAtIso: now.toISOString(), batchLimit: 100, dryRun: true },
        { s3, repo, now: () => now },
      );
      expect(dryRunResult.scannedCount).toBe(2);
      expect(dryRunResult.deletedS3Count).toBe(0);
      expect(dryRunResult.deletedDbCount).toBe(0);
      expect(dbState.size).toBe(3);

      // Actual sweep: deletes the 2 stale orphans and preserves the fresh upload
      const sweepResult = await processMediaGcJob(
        { scheduledAtIso: now.toISOString(), batchLimit: 100, dryRun: false },
        { s3, repo, now: () => now },
      );
      expect(sweepResult.scannedCount).toBe(2);
      expect(sweepResult.deletedS3Count).toBe(2);
      expect(sweepResult.deletedDbCount).toBe(2);
      expect(sweepResult.s3Errors).toEqual([]);
      expect(s3.inspectObject('raw/orphan-1.jpg')).toBeUndefined();
      expect(s3.inspectObject('raw/orphan-2.png')).toBeUndefined();
      expect(s3.inspectObject('raw/fresh-upload.jpg')).toBeDefined();
      expect(Array.from(dbState.keys())).toEqual(['cccc3333-3333-4333-8333-333333333333']);
    });

    it('registers singleton BullMQ media.gc Job Scheduler with 0 */6 * * * cron', async () => {
      const upsertJobScheduler = vi.fn().mockResolvedValue(undefined);
      const fixedNow = new Date('2026-12-22T12:00:00.000Z');

      const reg = await registerMediaGcScheduler(
        { upsertJobScheduler },
        { now: () => fixedNow },
      );

      expect(reg).toEqual({
        queueName: QUEUE_NAMES.MEDIA_GC,
        schedulerId: MEDIA_GC_SCHEDULER_ID,
        pattern: MEDIA_GC_CRON_PATTERN,
        tz: 'UTC',
      });
      expect(upsertJobScheduler).toHaveBeenCalledTimes(1);
      expect(upsertJobScheduler).toHaveBeenCalledWith(
        MEDIA_GC_SCHEDULER_ID,
        { pattern: '0 */6 * * *', tz: 'UTC' },
        expect.objectContaining({
          name: QUEUE_NAMES.MEDIA_GC,
          data: {
            scheduledAtIso: fixedNow.toISOString(),
            batchLimit: 500,
            dryRun: false,
          },
        }),
      );
    });
  });
});
