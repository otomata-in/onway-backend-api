import { QUEUE_NAMES, RT_SERVER_EVENTS } from '@sellox/contracts/core';
import { describe, expect, it, vi } from 'vitest';
import { createMockFcmTransport } from '../src/lib/fcmTransport.js';
import { createInMemoryWorkerRedis } from '../src/lib/redis.js';
import { createRecordingSocketEmitter } from '../src/lib/socket-emitter.js';
import {
  buildVideoMetadataStripCommand,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SEC,
  validateVideoUploadPolicy,
} from '../src/lib/videoProcess.js';
import { processAgentActionsExpireJob } from '../src/processors/agentActionsExpire.js';
import {
  buildHeatmapCacheKey,
  processIntelAggregateJob,
} from '../src/processors/intelAggregate.js';
import {
  type PriceEvalListingRecord,
  type PriceValuationUpsertInput,
  processListingPriceEvalJob,
} from '../src/processors/listingPriceEval.js';
import {
  PHASH_DUPE_MAX_HAMMING,
  processListingRiskScanJob,
  type RiskSignalCreateInput,
} from '../src/processors/listingRiskScan.js';
import {
  computeNextIstQuietHoursEnd,
  isWithinIstQuietHours,
  processNotificationsPushJob,
} from '../src/processors/notificationsPush.js';
import { processOfferExpireJob } from '../src/processors/offerExpire.js';
import {
  INTEL_AGGREGATE_CRON_PATTERN,
  INTEL_AGGREGATE_SCHEDULER_ID,
  registerIntelScheduler,
} from '../src/schedulers/intelScheduler.js';
import {
  AGENT_ACTIONS_EXPIRE_CRON_PATTERN,
  AGENT_ACTIONS_EXPIRE_SCHEDULER_ID,
  OFFER_EXPIRE_CRON_PATTERN,
  OFFER_EXPIRE_SCHEDULER_ID,
  registerAllPhase2Schedulers,
  WEEKLY_DIGEST_CRON_PATTERN,
  WEEKLY_DIGEST_SCHEDULER_ID,
} from '../src/schedulers/p2Schedulers.js';

const LISTING_ID = '11111111-1111-4111-8111-111111111111';
const SELLER_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';
const CONV_ID = '44444444-4444-4444-8444-444444444444';
const OFFER_ID = '55555555-5555-4555-8555-555555555555';
const ACTION_ID = '66666666-6666-4666-8666-666666666666';
const NOTIF_ID = '77777777-7777-4777-8777-777777777777';

describe('P2-WRK-02: listingPriceEval, intelAggregate & intelScheduler', () => {
  const baseListing: PriceEvalListingRecord = {
    id: LISTING_ID,
    modeKey: 'gadgets',
    categoryKey: 'gadgets.phone',
    listingType: 'SALE',
    priceInr: 42000,
    status: 'ACTIVE',
    deletedAt: null,
    localityId: null,
    district: 'Thiruvananthapuram',
    publicLat: 8.5581,
    publicLng: 76.8816,
    attributes: {},
  };

  it('returns UNKNOWN with null quantiles when < 5 comparable peers exist', async () => {
    const upserted: PriceValuationUpsertInput[] = [];
    const res = await processListingPriceEvalJob(
      { listingId: LISTING_ID, triggeredBy: 'PUBLISH' },
      {
        repo: {
          async getListingForPriceEval() {
            return baseListing;
          },
          async upsertPriceValuation(input) {
            upserted.push(input);
          },
        },
        peerProvider: {
          async queryPricePeers() {
            return {
              modeKey: 'gadgets',
              categoryKey: 'gadgets.phone',
              listingType: 'SALE',
              windowDays: 90,
              peerCount: 4,
              insufficientSample: true,
              p25Inr: null,
              medianInr: null,
              p75Inr: null,
              iqrInr: null,
              minInr: null,
              maxInr: null,
              verdict: 'UNKNOWN',
              peers: [],
            };
          },
        },
      },
    );

    expect(res.skipped).toBe(false);
    expect(res.verdict).toBe('UNKNOWN');
    expect(res.insufficientSample).toBe(true);
    expect(res.peerCount).toBe(4);
    expect(res.p25Inr).toBeNull();
    expect(res.medianInr).toBeNull();
    expect(res.p75Inr).toBeNull();
    expect(upserted).toHaveLength(1);
    expect(upserted[0]?.verdict).toBe('UNKNOWN');
    expect(upserted[0]?.p25Inr).toBeNull();
  });

  it('computes P25-P75 and GOOD verdict when >= 5 peers exist', async () => {
    const upserted: PriceValuationUpsertInput[] = [];
    const res = await processListingPriceEvalJob(
      { listingId: LISTING_ID, triggeredBy: 'PRICE_UPDATE' },
      {
        repo: {
          async getListingForPriceEval() {
            return baseListing;
          },
          async upsertPriceValuation(input) {
            upserted.push(input);
          },
        },
        peerProvider: {
          async queryPricePeers() {
            return {
              modeKey: 'gadgets',
              categoryKey: 'gadgets.phone',
              listingType: 'SALE',
              windowDays: 90,
              peerCount: 12,
              insufficientSample: false,
              p25Inr: 44000,
              medianInr: 50000,
              p75Inr: 56000,
              iqrInr: 12000,
              minInr: 39000,
              maxInr: 62000,
              verdict: 'GOOD',
              peers: [],
            };
          },
        },
      },
    );

    expect(res.verdict).toBe('GOOD');
    expect(res.insufficientSample).toBe(false);
    expect(res.p25Inr).toBe(44000);
    expect(res.p75Inr).toBe(56000);
    expect(res.confidenceScore).toBeGreaterThan(0);
    expect(upserted[0]?.explanationEn).toContain('12 similar listings');
  });

  it('aggregates MarketSegmentStat rows, pre-warms k-anonymous heatmaps, and registers 02:00 IST scheduler', async () => {
    const redis = createInMemoryWorkerRedis();
    const scope = {
      minLng: 76.8,
      minLat: 8.4,
      maxLng: 77.0,
      maxLat: 8.65,
      modeKey: 'real_estate',
      categoryKey: 'real_estate.land',
      cellSizeDeg: 0.01,
    };

    const res = await processIntelAggregateJob(
      { targetDateIso: '2026-12-22', rebuildHeatmaps: true },
      {
        redis,
        repo: {
          async computeSegmentStats() {
            return [
              {
                bucketDate: new Date('2026-12-22T00:00:00.000Z'),
                categoryKey: 'real_estate.land',
                district: 'Thiruvananthapuram',
                localitySlug: 'kazhakkoottam',
                activeCount: 18,
                soldCount30d: 4,
                p25Inr: 3500000,
                medianInr: 4200000,
                p75Inr: 5100000,
                medianPerCent: 650000,
                medianDomDays: 24.5,
              },
            ];
          },
          async upsertMarketSegmentStats(rows) {
            return rows.length;
          },
          async listHeatmapPrewarmScopes() {
            return [scope];
          },
        },
        heatmapProvider: async (input) => ({
          cellSizeDeg: input.cellSizeDeg ?? 0.01,
          minSamples: input.minSamples ?? 5,
          totalCells: 2,
          suppressedCells: 1,
          cells: [],
        }),
      },
    );

    expect(res.segmentsComputed).toBe(1);
    expect(res.segmentsUpserted).toBe(1);
    expect(res.heatmapsRebuilt).toBe(1);
    expect(res.totalHeatmapCells).toBe(2);
    expect(res.suppressedHeatmapCells).toBe(1);
    const expectedKey = buildHeatmapCacheKey('2026-12-22', scope);
    expect(res.cachedKeys).toEqual([expectedKey]);
    expect(await redis.get(expectedKey)).not.toBeNull();

    const upsertJobScheduler = vi.fn().mockResolvedValue(undefined);
    const reg = await registerIntelScheduler(
      { upsertJobScheduler },
      { now: () => new Date('2026-12-22T20:30:00.000Z') },
    );
    expect(reg).toEqual({
      queueName: QUEUE_NAMES.INTEL_AGGREGATE,
      schedulerId: INTEL_AGGREGATE_SCHEDULER_ID,
      pattern: INTEL_AGGREGATE_CRON_PATTERN,
      tz: 'UTC',
    });
    expect(INTEL_AGGREGATE_CRON_PATTERN).toBe('30 20 * * *');
  });
});

describe('P2-WRK-03: Phase 2 listingRiskScan & videoProcess', () => {
  it('detects Hamming <= 6 pHash dupe, < 35% price anomaly, >= 3 relist spam and auto-holds >= 80 to PENDING_REVIEW', async () => {
    const signals: RiskSignalCreateInput[] = [];
    const quarantineMock = vi.fn().mockResolvedValue(true);
    const recording = createRecordingSocketEmitter();
    const now = new Date('2026-12-22T12:00:00.000Z');

    const res = await processListingRiskScanJob(
      { listingId: LISTING_ID, trigger: 'MEDIA_READY' },
      {
        socketEmitter: recording.emitter,
        now: () => now,
        phashDupeChecker: async ({ maxHammingDistance }) => {
          expect(maxHammingDistance).toBe(PHASH_DUPE_MAX_HAMMING);
          return [
            {
              mediaId: 'med-dup-1',
              listingId: '99999999-9999-4999-8999-999999999999',
              hammingDistance: 4,
              crossSellerMatch: true,
            },
          ];
        },
        repo: {
          async getListingForRiskScan(id) {
            return {
              id,
              sellerId: SELLER_ID,
              status: 'ACTIVE',
              categoryKey: 'gadgets.phone',
              title: 'Used phone good condition',
              description: 'Box and charger available',
              attributes: {},
              sellerCreatedAt: new Date(now.getTime() - 10 * 86_400_000),
              sellerListingsLast24h: 1,
              priceInr: 12000,
              peerMedianPriceInr: 50000, // 24% (< 35%)
              relistCount: 3, // >= 3
              mediaPhashes: [0x1234567890abcdefn],
            };
          },
          async createRiskSignal(input) {
            signals.push(input);
            return { id: `sig-${signals.length}` };
          },
          quarantineListingToPendingReview: quarantineMock,
          async updateListingRiskSummary() {},
        },
      },
    );

    expect(res.signalsCreated).toEqual(['DUPLICATE_PHOTO', 'PRICE_ANOMALY', 'RELIST_SPAM']);
    expect(res.aggregateRiskScore).toBeGreaterThanOrEqual(80);
    expect(res.riskLevel).toBe('HIGH');
    expect(res.quarantined).toBe(true);
    expect(quarantineMock).toHaveBeenCalledTimes(1);
    expect(recording.emitted[0]).toMatchObject({
      event: RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
      payload: { listingId: LISTING_ID, status: 'PENDING_REVIEW' },
    });
  });

  it('validates video MIME/size/duration policy and builds ffmpeg metadata-strip command', () => {
    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/mp4',
        sizeBytes: 10 * 1024 * 1024,
        durationSec: 45,
      }).ok,
    ).toBe(true);

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/x-msvideo',
        sizeBytes: 1024,
        durationSec: 10,
      }).rejectionReason,
    ).toBe('UNSUPPORTED_VIDEO_MIME');

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/webm',
        sizeBytes: MAX_VIDEO_BYTES + 1,
        durationSec: 10,
      }).rejectionReason,
    ).toBe('VIDEO_TOO_LARGE');

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/quicktime',
        sizeBytes: 1024,
        durationSec: MAX_VIDEO_DURATION_SEC + 1,
      }).rejectionReason,
    ).toBe('VIDEO_TOO_LONG');

    const cmd = buildVideoMetadataStripCommand({
      inputPath: '/tmp/raw.mov',
      outputPath: '/tmp/clean.mp4',
    });
    expect(cmd.binary).toBe('ffmpeg');
    expect(cmd.stripsMetadata).toBe(true);
    expect(cmd.stripsGps).toBe(true);
    expect(cmd.args).toContain('-map_metadata');
    expect(cmd.args).toContain('-1');
  });
});

describe('P2-WRK-05: offerExpire, agentActionsExpire, p2Schedulers & quiet hours', () => {
  it('expires past-due PENDING offers (48h) and emits offer:updated', async () => {
    const now = new Date('2026-12-22T12:00:00.000Z');
    const recording = createRecordingSocketEmitter();
    const expiredIds: string[] = [];

    const res = await processOfferExpireJob(
      { sweepScheduledAtIso: now.toISOString() },
      {
        now: () => now,
        socketEmitter: recording.emitter,
        repo: {
          async findPastDuePendingOffers() {
            return [
              {
                id: OFFER_ID,
                conversationId: CONV_ID,
                listingId: LISTING_ID,
                senderId: USER_ID,
                amountInr: 40000,
                note: 'Cash pickup',
                counterOfId: null,
                expiresAt: new Date(now.getTime() - 60_000),
                createdAt: new Date(now.getTime() - 49 * 3_600_000),
              },
            ];
          },
          async expirePendingOfferCas({ offerId }) {
            expiredIds.push(offerId);
            return true;
          },
        },
      },
    );

    expect(res).toEqual({
      mode: 'SWEEP',
      checkedCount: 1,
      expiredCount: 1,
      skippedCount: 0,
      socketEventsEmitted: 1,
    });
    expect(expiredIds).toEqual([OFFER_ID]);
    expect(recording.emitted[0]).toMatchObject({
      rooms: [`conversation:${CONV_ID}`],
      event: RT_SERVER_EVENTS.OFFER_UPDATED,
      payload: { offer: { id: OFFER_ID, status: 'EXPIRED' } },
    });
  });

  it('expires past-due PENDING AgentAction rows (> 24h) and registers Phase 2 schedulers', async () => {
    const now = new Date('2026-12-22T12:00:00.000Z');
    const expiredActionIds: string[] = [];

    const res = await processAgentActionsExpireJob(
      { scheduledAtIso: now.toISOString(), batchLimit: 200 },
      {
        now: () => now,
        repo: {
          async findPastDuePendingActions({ cutoff }) {
            expect(cutoff.toISOString()).toBe('2026-12-21T12:00:00.000Z');
            return [
              {
                id: ACTION_ID,
                userId: USER_ID,
                kind: 'LISTING_CREATE',
                expiresAt: new Date(now.getTime() - 60_000),
                createdAt: new Date(now.getTime() - 25 * 3_600_000),
              },
            ];
          },
          async expirePendingActionCas({ actionId }) {
            expiredActionIds.push(actionId);
            return true;
          },
        },
      },
    );

    expect(res.expiredCount).toBe(1);
    expect(expiredActionIds).toEqual([ACTION_ID]);

    const offerUpsert = vi.fn().mockResolvedValue(undefined);
    const actionUpsert = vi.fn().mockResolvedValue(undefined);
    const weeklyUpsert = vi.fn().mockResolvedValue(undefined);

    const regs = await registerAllPhase2Schedulers(
      {
        [QUEUE_NAMES.OFFER_EXPIRE]: { upsertJobScheduler: offerUpsert },
        [QUEUE_NAMES.AGENT_ACTIONS_EXPIRE]: { upsertJobScheduler: actionUpsert },
        [QUEUE_NAMES.ALERTS_DIGEST]: { upsertJobScheduler: weeklyUpsert },
      },
      { now: () => now },
    );

    expect(regs).toEqual([
      {
        queueName: QUEUE_NAMES.OFFER_EXPIRE,
        schedulerId: OFFER_EXPIRE_SCHEDULER_ID,
        pattern: OFFER_EXPIRE_CRON_PATTERN,
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.AGENT_ACTIONS_EXPIRE,
        schedulerId: AGENT_ACTIONS_EXPIRE_SCHEDULER_ID,
        pattern: AGENT_ACTIONS_EXPIRE_CRON_PATTERN,
        tz: 'UTC',
      },
      {
        queueName: QUEUE_NAMES.ALERTS_DIGEST,
        schedulerId: WEEKLY_DIGEST_SCHEDULER_ID,
        pattern: WEEKLY_DIGEST_CRON_PATTERN,
        tz: 'UTC',
      },
    ]);
    expect(AGENT_ACTIONS_EXPIRE_CRON_PATTERN).toBe('*/15 * * * *');
    expect(WEEKLY_DIGEST_CRON_PATTERN).toBe('30 2 * * 1');
  });

  it('defers non-safety pushes during 22:30-07:00 IST until 07:00 IST and always bypasses for SAFETY_ALERT', async () => {
    // 2026-12-22T18:00:00Z = 2026-12-22 23:30 IST (inside quiet hours)
    const quietNight = new Date('2026-12-22T18:00:00.000Z');
    expect(isWithinIstQuietHours(quietNight)).toBe(true);
    // Next 07:00 IST = 2026-12-23T01:30:00.000Z
    expect(computeNextIstQuietHoursEnd(quietNight).toISOString()).toBe('2026-12-23T01:30:00.000Z');

    const mockFcm = createMockFcmTransport();
    const deferPush = vi.fn().mockResolvedValue(undefined);
    const repo = {
      async getUserLanguage() {
        return 'en' as const;
      },
      async listActiveDeviceTokens() {
        return [{ id: 'dev-1', token: 'tok-1' }];
      },
      async deleteDeviceTokens() {
        return 0;
      },
    };

    const deferredRes = await processNotificationsPushJob(
      {
        notificationId: NOTIF_ID,
        userId: USER_ID,
        type: 'LISTING_EXPIRING',
        templateVars: { listingTitle: 'Honda Activa', listingId: LISTING_ID },
        deepLink: 'sellox://me/listings',
        bypassQuietHours: false,
      },
      { fcm: mockFcm, repo, now: () => quietNight, deferPush },
    );

    expect(deferredRes.deferred).toBe(true);
    expect(deferredRes.deferUntilIso).toBe('2026-12-23T01:30:00.000Z');
    expect(deferredRes.sentCount).toBe(0);
    expect(deferPush).toHaveBeenCalledTimes(1);
    expect(mockFcm.sent).toHaveLength(0);

    // SAFETY_ALERT always bypasses quiet hours even when bypassQuietHours=false
    const safetyRes = await processNotificationsPushJob(
      {
        notificationId: NOTIF_ID,
        userId: USER_ID,
        type: 'SAFETY_ALERT',
        templateVars: { conversationId: CONV_ID },
        deepLink: `sellox://chat/${CONV_ID}`,
        bypassQuietHours: false,
      },
      { fcm: mockFcm, repo, now: () => quietNight, deferPush },
    );

    expect(safetyRes.deferred).toBeUndefined();
    expect(safetyRes.sentCount).toBe(1);
    expect(mockFcm.sent).toHaveLength(1);
    expect(deferPush).toHaveBeenCalledTimes(1);
  });
});
