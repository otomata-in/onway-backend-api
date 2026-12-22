import { splitPhashSignedBands } from '@sellox/db';
import { RT_SERVER_EVENTS } from '@sellox/contracts/core';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { createMockFcmTransport } from '../../src/lib/fcmTransport.js';
import {
  DUPLICATE_PHASH_MAX_DISTANCE,
  computePhash64,
  hammingDistanceHex,
} from '../../src/lib/phash.js';
import {
  PROCESSED_VARIANT_CACHE_CONTROL,
  createInMemoryWorkerS3Adapter,
} from '../../src/lib/s3.js';
import { createRecordingSocketEmitter } from '../../src/lib/socket-emitter.js';
import {
  type AlertsMatchRepository,
  processAlertsMatchJob,
} from '../../src/processors/alertsMatch.js';
import {
  type ExpiringListingRow,
  type ListingExpireRepository,
  processListingExpireJob,
} from '../../src/processors/listingExpire.js';
import {
  type RiskSignalCreateInput,
  processListingRiskScanJob,
} from '../../src/processors/listingRiskScan.js';
import {
  type MediaProcessReadyUpdate,
  type MediaProcessRejectedUpdate,
  type MediaProcessRepository,
  extractCapturedAtFromExif,
  inspectMediaMagicBytes,
  processMediaJob,
} from '../../src/processors/mediaProcess.js';
import { processNotificationsPushJob } from '../../src/processors/notificationsPush.js';

const SELLER_ID = '11111111-1111-4111-8111-111111111111';
const BUYER_A_ID = '22222222-2222-4222-8222-222222222222';
const BUYER_B_ID = '33333333-3333-4333-8333-333333333333';
const BLOCKED_BUYER_ID = '44444444-4444-4444-8444-444444444444';
const LISTING_ID_1 = '55555555-5555-4555-8555-555555555555';
const LISTING_ID_2 = '66666666-6666-4666-8666-666666666666';
const MEDIA_ID_1 = '77777777-7777-4777-8777-777777777777';
const MEDIA_ID_2 = '88888888-8888-4888-8888-888888888888';
const NOTIF_ID = '99999999-9999-4999-8999-999999999999';
const SS_SELLER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
const SS_BLOCKED = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
const SS_BUYER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
const SS_BUYER_B = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4';

async function buildStructuredImage(
  width: number,
  height: number,
  variant: 'A' | 'B' = 'A',
): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = x / width;
      const ny = y / height;
      const idx = (y * width + x) * 3;
      if (variant === 'A') {
        const quad = nx < 0.48 && ny < 0.52 ? 200 : 30;
        const stripe = Math.floor(nx * 8) % 2 === 0 ? 40 : -25;
        raw[idx] = Math.max(0, Math.min(255, Math.round(quad + ny * 55 + stripe)));
        raw[idx + 1] = Math.max(0, Math.min(255, Math.round(35 + nx * 190 - ny * 30)));
        raw[idx + 2] = Math.max(0, Math.min(255, Math.round(215 - nx * 150)));
      } else {
        const checker = (Math.floor(nx * 5) + Math.floor(ny * 5)) % 2 === 0 ? 230 : 15;
        raw[idx] = checker;
        raw[idx + 1] = Math.max(0, Math.min(255, Math.round((1 - ny) * 220)));
        raw[idx + 2] = Math.max(0, Math.min(255, Math.round(nx * 235)));
      }
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

function makeMediaRepo(listingStatus: string | null = 'ACTIVE') {
  const ready: MediaProcessReadyUpdate[] = [];
  const rejected: MediaProcessRejectedUpdate[] = [];
  const repo: MediaProcessRepository = {
    async markReady(update) {
      ready.push(update);
      return { listingStatus };
    },
    async markRejected(update) {
      rejected.push(update);
    },
  };
  return { repo, ready, rejected };
}

describe('P1-QA-03 — Workers Phase 1 Integration Suite', () => {
  describe('media.process (real sharp WebP 320/720/1440, GPS strip, SVG reject, pHash)', () => {
    it('emits 320/720/1440 WebP variants, preserves capturedAt, strips all GPS/EXIF, and computes consistent pHash', async () => {
      const basePng = await buildStructuredImage(2000, 1500, 'A');
      const jpegWithGpsExif = await sharp(basePng)
        .jpeg({ quality: 92 })
        .withMetadata({
          exif: {
            IFD0: { Make: 'PrivateCameraCorp', Model: 'Unit42Serial999' },
            IFD2: { DateTimeOriginal: '2026:12:20 14:35:00' },
            IFD3: {
              GPSLatitudeRef: 'N',
              GPSLatitude: '8/1 33/1 29/1',
              GPSLongitudeRef: 'E',
              GPSLongitude: '76/1 52/1 23/1',
            },
          },
        })
        .toBuffer();

      const sourceMeta = await sharp(jpegWithGpsExif).metadata();
      expect(sourceMeta.exif).toBeDefined();
      expect(extractCapturedAtFromExif(sourceMeta.exif)?.toISOString()).toBe(
        '2026-12-20T14:35:00.000Z',
      );

      const s3 = createInMemoryWorkerS3Adapter();
      const rawKey = `listings/${LISTING_ID_1}/${MEDIA_ID_1}/raw.jpg`;
      s3.putRawObject(rawKey, jpegWithGpsExif, 'image/jpeg');

      const { repo, ready, rejected } = makeMediaRepo('ACTIVE');
      const enqueueRiskScan = vi.fn().mockResolvedValue(undefined);

      const result = await processMediaJob(
        {
          mediaId: MEDIA_ID_1,
          listingId: LISTING_ID_1,
          userId: SELLER_ID,
          purpose: 'LISTING',
          objectKey: rawKey,
          type: 'IMAGE',
        },
        { s3, repo, enqueueRiskScan },
      );

      expect(rejected).toHaveLength(0);
      expect(ready).toHaveLength(1);
      expect(result.status).toBe('READY');
      if (result.status !== 'READY') {
        throw new Error('Expected READY');
      }

      expect(result.capturedAt?.toISOString()).toBe('2026-12-20T14:35:00.000Z');
      expect(result.variantKeys).toEqual([
        `listings/${LISTING_ID_1}/${MEDIA_ID_1}/thumb_320.webp`,
        `listings/${LISTING_ID_1}/${MEDIA_ID_1}/card_720.webp`,
        `listings/${LISTING_ID_1}/${MEDIA_ID_1}/full_1440.webp`,
      ]);
      expect(result.phashHex).toMatch(/^[0-9a-f]{16}$/);
      expect(result.phashBands).toEqual(splitPhashSignedBands(result.phash));

      const expectedWidths = [320, 720, 1440] as const;
      for (let i = 0; i < expectedWidths.length; i += 1) {
        const obj = s3.inspectObject(result.variantKeys[i]!);
        expect(obj).toBeDefined();
        expect(obj!.cacheControl).toBe(PROCESSED_VARIANT_CACHE_CONTROL);

        const meta = await sharp(obj!.body).metadata();
        expect(meta.format).toBe('webp');
        expect(meta.width).toBe(expectedWidths[i]);
        expect(meta.exif).toBeUndefined();
        expect(meta.xmp).toBeUndefined();
        expect(meta.iptc).toBeUndefined();

        const latin1 = obj!.body.toString('latin1');
        expect(latin1).not.toContain('PrivateCameraCorp');
        expect(latin1).not.toContain('Unit42Serial999');
      }

      // pHash invariance on resized/recompressed duplicate vs separation from distinct image
      const recompressedCopy = await sharp(basePng)
        .resize(640, 480)
        .jpeg({ quality: 72 })
        .toBuffer();
      const distinctPng = await buildStructuredImage(1200, 900, 'B');
      const [hashCopy, hashDistinct] = await Promise.all([
        computePhash64(recompressedCopy),
        computePhash64(distinctPng),
      ]);

      expect(hammingDistanceHex(result.phashHex, hashCopy)).toBeLessThanOrEqual(
        DUPLICATE_PHASH_MAX_DISTANCE,
      );
      expect(hammingDistanceHex(result.phashHex, hashDistinct)).toBeGreaterThan(
        DUPLICATE_PHASH_MAX_DISTANCE,
      );

      expect(result.riskScanTriggered).toBe(true);
      expect(enqueueRiskScan).toHaveBeenCalledTimes(1);
    });

    it('rejects disguised SVG and disguised executable bytes, deletes raw upload, and skips risk_scan', async () => {
      const s3 = createInMemoryWorkerS3Adapter();
      const svgKey = `listings/${LISTING_ID_1}/${MEDIA_ID_2}/disguised.jpg`;
      s3.putRawObject(
        svgKey,
        Buffer.from('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        'image/jpeg',
      );

      const { repo, ready, rejected } = makeMediaRepo('ACTIVE');
      const enqueueRiskScan = vi.fn().mockResolvedValue(undefined);

      const svgResult = await processMediaJob(
        {
          mediaId: MEDIA_ID_2,
          listingId: LISTING_ID_1,
          userId: SELLER_ID,
          purpose: 'LISTING',
          objectKey: svgKey,
          type: 'IMAGE',
        },
        { s3, repo, enqueueRiskScan },
      );

      expect(svgResult).toEqual({
        status: 'REJECTED',
        mediaId: MEDIA_ID_2,
        reason: 'SVG_NOT_ALLOWED',
        deletedRaw: true,
      });
      expect(ready).toHaveLength(0);
      expect(rejected).toHaveLength(1);
      expect(s3.inspectObject(svgKey)).toBeUndefined();
      expect(enqueueRiskScan).not.toHaveBeenCalled();

      // Disguised PE executable magic bytes
      const exeCheck = inspectMediaMagicBytes(Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]));
      expect(exeCheck).toEqual({
        ok: false,
        mimeType: null,
        rejectionReason: 'INVALID_MAGIC_BYTES',
      });
    });
  });

  describe('alerts.match (deduplication, self-exclusion, bidirectional block exclusion)', () => {
    it('deduplicates SavedSearchMatch pairs and excludes seller & blocked counterparties', async () => {
      const seen = new Set<string>();
      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      let seq = 0;

      const repo: AlertsMatchRepository = {
        async getListingSnapshot(id) {
          return {
            id,
            sellerId: SELLER_ID,
            title: '5 Cent Residential Plot Kazhakkoottam',
            priceInr: 4_000_000,
            localityName: 'Kazhakkoottam',
            status: 'ACTIVE',
          };
        },
        async findMatchingSavedSearches() {
          return [
            {
              savedSearchId: SS_SELLER,
              userId: SELLER_ID,
              savedSearchName: 'Own Plots',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_BLOCKED,
              userId: BLOCKED_BUYER_ID,
              savedSearchName: 'Blocked Buyer Plots',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_BUYER_A,
              userId: BUYER_A_ID,
              savedSearchName: 'KZK Land <= 45L',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_BUYER_B,
              userId: BUYER_B_ID,
              savedSearchName: 'TVM Daily Land',
              alertFrequency: 'DAILY',
              language: 'ml',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: false,
            },
          ];
        },
        async isBlockedPair(a, b) {
          return (
            (a === SELLER_ID && b === BLOCKED_BUYER_ID) ||
            (a === BLOCKED_BUYER_ID && b === SELLER_ID)
          );
        },
        async recordSavedSearchMatchIfNew({ savedSearchId, listingId }) {
          const key = `${savedSearchId}:${listingId}`;
          if (seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        },
        async createNotification() {
          seq += 1;
          return { id: `00000000-0000-4000-8000-00000000001${seq}` };
        },
      };

      const first = await processAlertsMatchJob(
        { listingId: LISTING_ID_1, event: 'NEW_ACTIVE' },
        { repo, enqueuePush, now: () => new Date('2026-12-22T08:00:00.000Z') },
      );

      expect(first.excludedCount).toBe(2);
      expect(first.matchedNewCount).toBe(2);
      expect(first.dedupedCount).toBe(0);
      expect(first.notificationsCreated).toBe(1);
      expect(first.pushJobsEnqueued).toBe(1);

      // Re-run (e.g. description edit / BullMQ retry): zero duplicates
      const replay = await processAlertsMatchJob(
        { listingId: LISTING_ID_1, event: 'NEW_ACTIVE' },
        { repo, enqueuePush },
      );
      expect(replay.matchedNewCount).toBe(0);
      expect(replay.dedupedCount).toBe(2);
      expect(replay.notificationsCreated).toBe(0);
      expect(replay.pushJobsEnqueued).toBe(0);
      expect(enqueuePush).toHaveBeenCalledTimes(1);
    });
  });

  describe('listing.expire (-3d reminders & expiry sweep)', () => {
    it('sends -3d LISTING_EXPIRING once, expires past-due ACTIVE listings, and emits socket event', async () => {
      const now = new Date('2026-12-22T12:00:00.000Z');
      const reminded = new Set<string>();
      const statuses = new Map<string, string>([
        [LISTING_ID_1, 'ACTIVE'],
        [LISTING_ID_2, 'ACTIVE'],
      ]);
      const expiring: ExpiringListingRow[] = [
        {
          id: LISTING_ID_1,
          sellerId: SELLER_ID,
          title: '2021 Honda Activa 6G',
          expiresAt: new Date(now.getTime() + 2 * 86_400_000),
        },
      ];
      const pastDue: ExpiringListingRow[] = [
        {
          id: LISTING_ID_2,
          sellerId: SELLER_ID,
          title: 'Teak Study Table',
          expiresAt: new Date(now.getTime() - 60_000),
        },
      ];
      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      const recording = createRecordingSocketEmitter();
      let seq = 0;

      const repo: ListingExpireRepository = {
        async findListingsApproachingExpiry() {
          return expiring.filter((l) => !reminded.has(l.id));
        },
        async markExpiryReminderSent({ listingId }) {
          if (reminded.has(listingId)) {
            return false;
          }
          reminded.add(listingId);
          return true;
        },
        async findPastDueActiveListings() {
          return pastDue.filter((l) => statuses.get(l.id) === 'ACTIVE');
        },
        async expireActiveListingCas({ listingId }) {
          if (statuses.get(listingId) !== 'ACTIVE') {
            return false;
          }
          statuses.set(listingId, 'EXPIRED');
          return true;
        },
        async createNotification() {
          seq += 1;
          return { id: `00000000-0000-4000-8000-00000000002${seq}` };
        },
      };

      const run1 = await processListingExpireJob(
        { scheduledAtIso: now.toISOString(), reminderLeadDays: 3, batchLimit: 100 },
        { repo, enqueuePush, socketEmitter: recording.emitter, now: () => now },
      );

      expect(run1.remindersSent).toBe(1);
      expect(run1.expiredCount).toBe(1);
      expect(run1.socketEventsEmitted).toBe(1);
      expect(run1.pushJobsEnqueued).toBe(2);
      expect(statuses.get(LISTING_ID_2)).toBe('EXPIRED');
      expect(recording.emitted[0]).toMatchObject({
        rooms: [`user:${SELLER_ID}`],
        event: RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
        payload: { listingId: LISTING_ID_2, status: 'EXPIRED' },
      });

      const run2 = await processListingExpireJob(
        { scheduledAtIso: now.toISOString(), reminderLeadDays: 3, batchLimit: 100 },
        { repo, enqueuePush, socketEmitter: recording.emitter, now: () => now },
      );
      expect(run2.remindersSent).toBe(0);
      expect(run2.expiredCount).toBe(0);
      expect(run2.pushJobsEnqueued).toBe(0);
    });
  });

  describe('notifications.push (FCM_MODE=mock + dead-token cleanup)', () => {
    it('delivers localized ml/en pushes and removes unregistered :expired device tokens', async () => {
      const fcm = createMockFcmTransport();
      fcm.simulateUnregisteredToken('device-token-1:expired');
      const deletedIds: string[] = [];

      const res = await processNotificationsPushJob(
        {
          notificationId: NOTIF_ID,
          userId: BUYER_B_ID,
          type: 'LISTING_EXPIRING',
          templateVars: { listingTitle: 'Honda Activa 6G', listingId: LISTING_ID_1 },
          deepLink: 'sellox://me/listings',
          bypassQuietHours: false,
        },
        {
          fcm,
          repo: {
            async getUserLanguage() {
              return 'ml';
            },
            async listActiveDeviceTokens() {
              return [
                { id: 'dev-live', token: 'device-token-live' },
                { id: 'dev-expired', token: 'device-token-1:expired' },
              ];
            },
            async deleteDeviceTokens(ids) {
              deletedIds.push(...ids);
              return ids.length;
            },
          },
        },
      );

      expect(res.language).toBe('ml');
      expect(res.sentCount).toBe(1);
      expect(res.failedCount).toBe(1);
      expect(res.deletedDeadTokenIds).toEqual(['dev-expired']);
      expect(deletedIds).toEqual(['dev-expired']);
      expect(fcm.sent).toHaveLength(1);
      expect(fcm.sent[0]?.token).toBe('device-token-live');
    });
  });

  describe('listing.risk_scan (prohibited keyword quarantine)', () => {
    it('creates PROHIBITED_CONTENT & NEW_ACCOUNT signals and quarantines ACTIVE listing to PENDING_REVIEW', async () => {
      const signals: RiskSignalCreateInput[] = [];
      const quarantine = vi.fn().mockResolvedValue(true);
      const recording = createRecordingSocketEmitter();
      const now = new Date('2026-12-22T12:00:00.000Z');

      const res = await processListingRiskScanJob(
        { listingId: LISTING_ID_1, trigger: 'PUBLISH' },
        {
          socketEmitter: recording.emitter,
          now: () => now,
          repo: {
            async getListingForRiskScan(id) {
              return {
                id,
                sellerId: SELLER_ID,
                status: 'ACTIVE',
                categoryKey: 'gadgets.mobile',
                title: 'iPhone 14 Pro icloud locked cheap urgent',
                description: 'Bypass available, cash only',
                attributes: {},
                sellerCreatedAt: new Date(now.getTime() - 3 * 3_600_000),
                sellerListingsLast24h: 4,
              };
            },
            async createRiskSignal(input) {
              signals.push(input);
              return { id: `sig-${signals.length}` };
            },
            quarantineListingToPendingReview: quarantine,
            async updateListingRiskSummary() {
              // no-op
            },
          },
        },
      );

      expect(res.signalsCreated).toEqual(['PROHIBITED_CONTENT', 'NEW_ACCOUNT']);
      expect(res.quarantined).toBe(true);
      expect(res.riskLevel).toBe('HIGH');
      expect(quarantine).toHaveBeenCalledTimes(1);
      expect(recording.emitted[0]).toMatchObject({
        event: RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
        payload: { listingId: LISTING_ID_1, status: 'PENDING_REVIEW' },
      });
    });

    it('leaves benign listings ACTIVE with zero risk signals', async () => {
      const createRiskSignal = vi.fn();
      const quarantine = vi.fn();
      const updateSummary = vi.fn().mockResolvedValue(undefined);
      const now = new Date('2026-12-22T12:00:00.000Z');

      const res = await processListingRiskScanJob(
        { listingId: LISTING_ID_2, trigger: 'PUBLISH' },
        {
          now: () => now,
          repo: {
            async getListingForRiskScan(id) {
              return {
                id,
                sellerId: SELLER_ID,
                status: 'ACTIVE',
                categoryKey: 'furniture.table',
                title: 'Solid Teak Dining Table 6 Seater',
                description: 'Well maintained, single family home in Pattom',
                attributes: {},
                sellerCreatedAt: new Date(now.getTime() - 90 * 86_400_000),
                sellerListingsLast24h: 1,
              };
            },
            createRiskSignal,
            quarantineListingToPendingReview: quarantine,
            updateListingRiskSummary: updateSummary,
          },
        },
      );

      expect(res.signalsCreated).toEqual([]);
      expect(res.quarantined).toBe(false);
      expect(res.riskLevel).toBe('LOW');
      expect(createRiskSignal).not.toHaveBeenCalled();
      expect(quarantine).not.toHaveBeenCalled();
      expect(updateSummary).toHaveBeenCalledTimes(1);
    });
  });
});
