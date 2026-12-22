import { QUEUE_NAMES, RT_SERVER_EVENTS } from '@sellox/contracts/core';
import { describe, expect, it, vi } from 'vitest';
import {
  createFcmHttpV1Transport,
  createMockFcmTransport,
} from '../src/lib/fcmTransport.js';
import { createInMemoryWorkerRedis } from '../src/lib/redis.js';
import { createInMemoryWorkerS3Adapter } from '../src/lib/s3.js';
import { createRecordingSocketEmitter } from '../src/lib/socket-emitter.js';
import {
  type PendingDigestMatchRow,
  processAlertsDigestJob,
} from '../src/processors/alertsDigest.js';
import {
  type AlertsMatchRepository,
  processAlertsMatchJob,
} from '../src/processors/alertsMatch.js';
import { processDpdpPurgeJob } from '../src/processors/dpdpPurge.js';
import {
  type ExpiringListingRow,
  type ListingExpireRepository,
  processListingExpireJob,
} from '../src/processors/listingExpire.js';
import {
  type RiskSignalCreateInput,
  processListingRiskScanJob,
} from '../src/processors/listingRiskScan.js';
import {
  type McpAuditDailyAggregateRow,
  processMcpAuditRollupJob,
} from '../src/processors/mcpAuditRollup.js';
import { processNotificationsPushJob } from '../src/processors/notificationsPush.js';
import {
  DAILY_DIGEST_CRON_PATTERN,
  DAILY_DIGEST_SCHEDULER_ID,
  registerDailyDigestScheduler,
} from '../src/schedulers/digestScheduler.js';
import {
  LISTING_EXPIRE_CRON_PATTERN,
  LISTING_EXPIRE_SCHEDULER_ID,
  registerExpiryScheduler,
} from '../src/schedulers/expiryScheduler.js';
import {
  MCP_AUDIT_ROLLUP_CRON_PATTERN,
  MCP_AUDIT_ROLLUP_SCHEDULER_ID,
  registerRollupScheduler,
} from '../src/schedulers/rollupScheduler.js';

const SELLER_ID = '11111111-1111-4111-8111-111111111111';
const BUYER_A_ID = '22222222-2222-4222-8222-222222222222';
const BUYER_B_ID = '33333333-3333-4333-8333-333333333333';
const BLOCKED_BUYER_ID = '44444444-4444-4444-8444-444444444444';
const LISTING_ID = '55555555-5555-4555-8555-555555555555';
const LISTING_ID_2 = '66666666-6666-4666-8666-666666666666';
const SS_A_ID = '77777777-7777-4777-8777-777777777777';
const SS_B_ID = '88888888-8888-4888-8888-888888888888';
const SS_SELLER_ID = '99999999-9999-4999-8999-999999999999';
const SS_BLOCKED_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const NOTIF_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('Wave W4 — Workers (P1-WRK-03, P1-WRK-04, P1-WRK-05)', () => {
  describe('P1-WRK-03: alertsMatch, alertsDigest & digestScheduler', () => {
    it('deduplicates SavedSearchMatch pairs, excludes seller & blocked users, and enqueues INSTANT push only', async () => {
      const seenPairs = new Set<string>();
      const notifications: Array<{ id: string; userId: string; type: string }> = [];
      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      let notifSeq = 0;

      const repo: AlertsMatchRepository = {
        async getListingSnapshot(id) {
          return {
            id,
            sellerId: SELLER_ID,
            title: '2022 Honda Activa 6G',
            priceInr: 52000,
            localityName: 'Kazhakkoottam',
            status: 'ACTIVE',
          };
        },
        async findMatchingSavedSearches() {
          return [
            {
              savedSearchId: SS_SELLER_ID,
              userId: SELLER_ID,
              savedSearchName: 'Self Search',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_BLOCKED_ID,
              userId: BLOCKED_BUYER_ID,
              savedSearchName: 'Blocked User Search',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_A_ID,
              userId: BUYER_A_ID,
              savedSearchName: 'Activa TVM',
              alertFrequency: 'INSTANT',
              language: 'en',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
            {
              savedSearchId: SS_B_ID,
              userId: BUYER_B_ID,
              savedSearchName: 'Scooters Daily',
              alertFrequency: 'DAILY',
              language: 'ml',
              inQuietHours: false,
              pushEnabled: true,
              priceDropEnabled: true,
            },
          ];
        },
        async isBlockedPair(uA, uB) {
          return (
            (uA === BLOCKED_BUYER_ID && uB === SELLER_ID) ||
            (uA === SELLER_ID && uB === BLOCKED_BUYER_ID)
          );
        },
        async recordSavedSearchMatchIfNew({ savedSearchId, listingId }) {
          const key = `${savedSearchId}:${listingId}`;
          if (seenPairs.has(key)) {
            return false;
          }
          seenPairs.add(key);
          return true;
        },
        async createNotification(input) {
          notifSeq += 1;
          const id = `00000000-0000-4000-8000-00000000000${notifSeq}`;
          notifications.push({ id, userId: input.userId, type: input.type });
          return { id };
        },
      };

      // First run: seller & blocked excluded; Buyer A (INSTANT) notified + pushed; Buyer B (DAILY) recorded only
      const first = await processAlertsMatchJob(
        { listingId: LISTING_ID, event: 'NEW_ACTIVE' },
        { repo, enqueuePush, now: () => new Date('2026-12-22T10:00:00.000Z') },
      );

      expect(first.candidateCount).toBe(4);
      expect(first.excludedCount).toBe(2);
      expect(first.matchedNewCount).toBe(2);
      expect(first.dedupedCount).toBe(0);
      expect(first.notificationsCreated).toBe(1);
      expect(first.pushJobsEnqueued).toBe(1);
      expect(enqueuePush).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: BUYER_A_ID,
          type: 'NEW_MATCH',
          deepLink: `sellox://listing/${LISTING_ID}`,
        }),
      );

      // Second run (replay): both Buyer A and Buyer B are deduplicated -> 0 new notifications/pushes
      const second = await processAlertsMatchJob(
        { listingId: LISTING_ID, event: 'NEW_ACTIVE' },
        { repo, enqueuePush },
      );
      expect(second.matchedNewCount).toBe(0);
      expect(second.dedupedCount).toBe(2);
      expect(second.notificationsCreated).toBe(0);
      expect(second.pushJobsEnqueued).toBe(0);
      expect(enqueuePush).toHaveBeenCalledTimes(1);
    });

    it('groups DAILY digest matches into one push per user and registers 30 2 * * * scheduler', async () => {
      const pendingRows: PendingDigestMatchRow[] = [
        {
          matchId: 'm1',
          savedSearchId: SS_B_ID,
          savedSearchName: 'Scooters TVM',
          userId: BUYER_B_ID,
          language: 'ml',
          listingId: LISTING_ID,
          listingTitle: 'Activa 6G',
          priceInr: 52000,
          localityName: 'Kazhakkoottam',
          pushEnabled: true,
        },
        {
          matchId: 'm2',
          savedSearchId: SS_B_ID,
          savedSearchName: 'Scooters TVM',
          userId: BUYER_B_ID,
          language: 'ml',
          listingId: LISTING_ID_2,
          listingTitle: 'Access 125',
          priceInr: 58000,
          localityName: 'Pattom',
          pushEnabled: true,
        },
      ];
      const markedIds: string[] = [];
      const enqueuePush = vi.fn().mockResolvedValue(undefined);

      const digestRes = await processAlertsDigestJob(
        {
          frequency: 'DAILY',
          windowStartIso: '2026-12-21T02:30:00.000Z',
          windowEndIso: '2026-12-22T02:30:00.000Z',
        },
        {
          repo: {
            async findPendingDigestMatches() {
              return pendingRows;
            },
            async createDigestNotification() {
              return { id: NOTIF_ID };
            },
            async markMatchesNotified({ matchIds }) {
              markedIds.push(...matchIds);
              return matchIds.length;
            },
          },
          enqueuePush,
        },
      );

      expect(digestRes).toEqual({
        frequency: 'DAILY',
        usersNotified: 1,
        totalMatchesDigested: 2,
        pushJobsEnqueued: 1,
      });
      expect(markedIds).toEqual(['m1', 'm2']);
      expect(enqueuePush).toHaveBeenCalledTimes(1);

      const upsertJobScheduler = vi.fn().mockResolvedValue(undefined);
      const reg = await registerDailyDigestScheduler(
        { upsertJobScheduler },
        { now: () => new Date('2026-12-22T02:30:00.000Z') },
      );
      expect(reg).toEqual({
        queueName: QUEUE_NAMES.ALERTS_DIGEST,
        schedulerId: DAILY_DIGEST_SCHEDULER_ID,
        pattern: DAILY_DIGEST_CRON_PATTERN,
        tz: 'UTC',
      });
      expect(DAILY_DIGEST_CRON_PATTERN).toBe('30 2 * * *');
    });
  });

  describe('P1-WRK-04: listingExpire, notificationsPush, fcmTransport & expiryScheduler', () => {
    it('sends -3d LISTING_EXPIRING once, expires past-due listings, emits listing:status_changed, and registers 0 * * * * scheduler', async () => {
      const now = new Date('2026-12-22T12:00:00.000Z');
      const reminderSent = new Set<string>();
      const statuses = new Map<string, string>([
        [LISTING_ID, 'ACTIVE'],
        [LISTING_ID_2, 'ACTIVE'],
      ]);
      const expiringSoon: ExpiringListingRow[] = [
        {
          id: LISTING_ID,
          sellerId: SELLER_ID,
          title: 'Sony WH-1000XM5',
          expiresAt: new Date(now.getTime() + 2 * 86_400_000),
        },
      ];
      const pastDue: ExpiringListingRow[] = [
        {
          id: LISTING_ID_2,
          sellerId: SELLER_ID,
          title: 'IKEA Study Desk',
          expiresAt: new Date(now.getTime() - 3_600_000),
        },
      ];

      const enqueuePush = vi.fn().mockResolvedValue(undefined);
      const recording = createRecordingSocketEmitter();
      let notifSeq = 0;

      const repo: ListingExpireRepository = {
        async findListingsApproachingExpiry() {
          return expiringSoon.filter((l) => !reminderSent.has(l.id));
        },
        async markExpiryReminderSent({ listingId }) {
          if (reminderSent.has(listingId)) {
            return false;
          }
          reminderSent.add(listingId);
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
          notifSeq += 1;
          return { id: `00000000-0000-4000-8000-00000000010${notifSeq}` };
        },
      };

      const first = await processListingExpireJob(
        { scheduledAtIso: now.toISOString(), reminderLeadDays: 3, batchLimit: 100 },
        { repo, enqueuePush, socketEmitter: recording.emitter, now: () => now },
      );

      expect(first.remindersSent).toBe(1);
      expect(first.expiredCount).toBe(1);
      expect(first.socketEventsEmitted).toBe(1);
      expect(first.pushJobsEnqueued).toBe(2);
      expect(statuses.get(LISTING_ID_2)).toBe('EXPIRED');
      expect(recording.emitted[0]).toMatchObject({
        rooms: [`user:${SELLER_ID}`],
        event: RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
        payload: { listingId: LISTING_ID_2, status: 'EXPIRED' },
      });

      // Second sweep must be completely idempotent (0 reminders, 0 expirations)
      const second = await processListingExpireJob(
        { scheduledAtIso: now.toISOString(), reminderLeadDays: 3, batchLimit: 100 },
        { repo, enqueuePush, socketEmitter: recording.emitter, now: () => now },
      );
      expect(second.remindersSent).toBe(0);
      expect(second.expiredCount).toBe(0);
      expect(second.pushJobsEnqueued).toBe(0);

      const upsertJobScheduler = vi.fn().mockResolvedValue(undefined);
      const reg = await registerExpiryScheduler(
        { upsertJobScheduler },
        { now: () => now },
      );
      expect(reg).toEqual({
        queueName: QUEUE_NAMES.LISTING_EXPIRE,
        schedulerId: LISTING_EXPIRE_SCHEDULER_ID,
        pattern: LISTING_EXPIRE_CRON_PATTERN,
        tz: 'UTC',
      });
      expect(LISTING_EXPIRE_CRON_PATTERN).toBe('0 * * * *');
    });

    it('renders en and ml notificationsPush via mock FCM sink and deletes dead unregistered tokens', async () => {
      const mockFcm = createMockFcmTransport();
      mockFcm.simulateUnregisteredToken('tok-dead');
      const deletedTokenIds: string[] = [];

      // Malayalam recipient with 1 alive + 1 unregistered token
      const mlRes = await processNotificationsPushJob(
        {
          notificationId: NOTIF_ID,
          userId: BUYER_B_ID,
          type: 'LISTING_EXPIRING',
          templateVars: { listingTitle: 'Honda Activa 6G', listingId: LISTING_ID },
          deepLink: 'sellox://me/listings',
          bypassQuietHours: false,
        },
        {
          fcm: mockFcm,
          repo: {
            async getUserLanguage() {
              return 'ml';
            },
            async listActiveDeviceTokens() {
              return [
                { id: 'dev-alive', token: 'tok-alive' },
                { id: 'dev-dead', token: 'tok-dead' },
              ];
            },
            async deleteDeviceTokens(ids) {
              deletedTokenIds.push(...ids);
              return ids.length;
            },
          },
        },
      );

      expect(mlRes.language).toBe('ml');
      expect(mlRes.renderedTitle).toBe('പരസ്യം 3 ദിവസത്തിനുള്ളിൽ അവസാനിക്കും');
      expect(mlRes.renderedBody).toContain('Honda Activa 6G');
      expect(mlRes.sentCount).toBe(1);
      expect(mlRes.failedCount).toBe(1);
      expect(mlRes.deletedDeadTokenIds).toEqual(['dev-dead']);
      expect(deletedTokenIds).toEqual(['dev-dead']);
      expect(mockFcm.sent).toHaveLength(1);
      expect(mockFcm.sent[0]?.token).toBe('tok-alive');

      // English recipient
      const enRes = await processNotificationsPushJob(
        {
          notificationId: NOTIF_ID,
          userId: BUYER_A_ID,
          type: 'LISTING_EXPIRED',
          templateVars: { listingTitle: 'Honda Activa 6G', listingId: LISTING_ID },
          deepLink: 'sellox://me/listings',
          bypassQuietHours: false,
        },
        {
          fcm: mockFcm,
          repo: {
            async getUserLanguage() {
              return 'en';
            },
            async listActiveDeviceTokens() {
              return [{ id: 'dev-en', token: 'tok-en' }];
            },
            async deleteDeviceTokens() {
              return 0;
            },
          },
        },
      );

      expect(enRes.language).toBe('en');
      expect(enRes.renderedTitle).toBe('Listing expired');
      expect(enRes.sentCount).toBe(1);

      // Verify FCM HTTP v1 adapter maps UNREGISTERED error response
      const v1 = createFcmHttpV1Transport({
        projectId: 'sellox-prod',
        getAccessToken: async () => 'fake-access-token',
        fetchImpl: async () =>
          new Response(
            JSON.stringify({
              error: {
                status: 'NOT_FOUND',
                message: 'Requested entity was not found.',
                details: [{ errorCode: 'UNREGISTERED' }],
              },
            }),
            { status: 404 },
          ),
      });
      const v1Result = await v1.send({
        token: 'stale-fcm-token',
        title: 'Test',
        body: 'Body',
        deepLink: 'sellox://notifications',
        channel: 'account',
      });
      expect(v1Result.ok).toBe(false);
      expect(v1Result.unregistered).toBe(true);
      expect(v1Result.errorCode).toBe('UNREGISTERED');
    });
  });

  describe('P1-WRK-05: listingRiskScan, mcpAuditRollup, dpdpPurge & rollupScheduler', () => {
    it('quarantines prohibited keyword listings to PENDING_REVIEW and flags NEW_ACCOUNT velocity', async () => {
      const createdSignals: RiskSignalCreateInput[] = [];
      const quarantineMock = vi.fn().mockResolvedValue(true);
      const recording = createRecordingSocketEmitter();
      const now = new Date('2026-12-22T12:00:00.000Z');

      const res = await processListingRiskScanJob(
        { listingId: LISTING_ID, trigger: 'PUBLISH' },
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
                title: 'iPhone 15 Pro icloud locked urgent sale',
                description: 'Need quick cash today',
                attributes: {},
                sellerCreatedAt: new Date(now.getTime() - 2 * 3_600_000),
                sellerListingsLast24h: 4,
              };
            },
            async createRiskSignal(input) {
              createdSignals.push(input);
              return { id: `sig-${createdSignals.length}` };
            },
            quarantineListingToPendingReview: quarantineMock,
            async updateListingRiskSummary() {
              // no-op
            },
          },
        },
      );

      expect(res.signalsCreated).toEqual(['PROHIBITED_CONTENT', 'NEW_ACCOUNT']);
      expect(res.quarantined).toBe(true);
      expect(res.riskLevel).toBe('HIGH');
      expect(quarantineMock).toHaveBeenCalledTimes(1);
      expect(recording.emitted[0]).toMatchObject({
        event: RT_SERVER_EVENTS.LISTING_STATUS_CHANGED,
        payload: { listingId: LISTING_ID, status: 'PENDING_REVIEW' },
      });
    });

    it('aggregates daily MCP audit rollups, prunes expired logs, and registers 5 0 * * * scheduler', async () => {
      const upserted: McpAuditDailyAggregateRow[] = [];
      let prunedCutoff: Date | undefined;

      const res = await processMcpAuditRollupJob(
        { utcDate: '2026-12-21', retentionDays: 180 },
        {
          repo: {
            async aggregateLogsForUtcDate({ utcDate }) {
              return [
                {
                  utcDate,
                  toolName: 'search_listings',
                  userId: BUYER_A_ID,
                  apiTokenId: 'tok_1',
                  totalCalls: 42,
                  errorCalls: 1,
                  quotaExceededCalls: 0,
                  avgDurationMs: 38,
                  totalResultCount: 310,
                },
              ];
            },
            async upsertDailyRollupRows(rows) {
              upserted.push(...rows);
              return rows.length;
            },
            async deleteExpiredRawLogs(olderThan) {
              prunedCutoff = olderThan;
              return 125;
            },
          },
        },
      );

      expect(res.upsertedRowsCount).toBe(1);
      expect(res.prunedRawLogsCount).toBe(125);
      expect(upserted).toHaveLength(1);
      expect(prunedCutoff?.toISOString()).toBe('2026-06-24T00:00:00.000Z');

      const upsertJobScheduler = vi.fn().mockResolvedValue(undefined);
      const reg = await registerRollupScheduler(
        { upsertJobScheduler },
        { now: () => new Date('2026-12-22T00:05:00.000Z') },
      );
      expect(reg).toEqual({
        queueName: QUEUE_NAMES.MCP_AUDIT_ROLLUP,
        schedulerId: MCP_AUDIT_ROLLUP_SCHEDULER_ID,
        pattern: MCP_AUDIT_ROLLUP_CRON_PATTERN,
        tz: 'UTC',
      });
      expect(MCP_AUDIT_ROLLUP_CRON_PATTERN).toBe('5 0 * * *');
    });

    it('dpdpPurge deletes non-sold R2/S3 objects, preserves sold/protected objects, and clears Redis user keys', async () => {
      const s3 = createInMemoryWorkerS3Adapter();
      const redis = createInMemoryWorkerRedis();

      s3.putRawObject('listings/active-1/card_720.webp', Buffer.from('active-img'));
      s3.putRawObject('listings/sold-1/card_720.webp', Buffer.from('sold-img'));
      await redis.set(`user:session:${BUYER_A_ID}`, 'sess-data');
      await redis.set(`auth:pat:abc123`, 'pat-cache');

      const res = await processDpdpPurgeJob(
        {
          userId: BUYER_A_ID,
          objectKeys: [
            'listings/active-1/card_720.webp',
            'listings/sold-1/card_720.webp',
          ],
          reason: 'ACCOUNT_DELETED',
          preserveAuditHashes: true,
        },
        {
          s3,
          redis,
          async getProtectedSoldObjectKeys() {
            return new Set(['listings/sold-1/card_720.webp']);
          },
          async listUserRedisKeys() {
            return ['auth:pat:abc123'];
          },
        },
      );

      expect(res.protectedSoldKeysCount).toBe(1);
      expect(res.deletedS3Count).toBe(1);
      expect(res.deletedRedisKeysCount).toBe(2);
      expect(s3.inspectObject('listings/active-1/card_720.webp')).toBeUndefined();
      expect(s3.inspectObject('listings/sold-1/card_720.webp')).toBeDefined();
      expect(await redis.get(`user:session:${BUYER_A_ID}`)).toBeNull();
      expect(await redis.get('auth:pat:abc123')).toBeNull();
    });
  });
});
