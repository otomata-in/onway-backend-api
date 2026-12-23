import crypto from 'node:crypto';
import { type WorkersEnv, parseEnv } from '@sellox/config';
import { QUEUE_NAMES } from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import { describe, expect, it, vi } from 'vitest';
import {
  AUTO_ANSWER_QA_QUEUE_NAME,
  KYC_RETENTION_QUEUE_NAME,
  type ManagedWorkerLike,
  PHASE1_PROCESSOR_SPECS,
  PHASE2_PROCESSOR_SPECS,
  PHASE3_PROCESSOR_SPECS,
  VISIT_REMINDER_QUEUE_NAME,
  WorkerHost,
  type WorkerProducerQueueLike,
  buildProductionWorkerDeps,
  createGoogleServiceAccountTokenProvider,
  createInMemoryWorkerRedis,
  createInMemoryWorkerS3Adapter,
  createRecordingSocketEmitter,
  processAgentActionsExpireJob,
  processAiListingDraftJob,
  processAlertsDigestJob,
  processAutoAnswerQaJob,
  processChatRiskScanJob,
  processDpdpPurgeJob,
  processKycRetentionJob,
  processListingEmbedJob,
  processListingExpireJob,
  processMcpAuditRollupJob,
  processNotificationsPushJob,
  processOfferExpireJob,
  processVisitReminderJob,
  registerPhase1Processors,
  registerPhase2Processors,
  registerPhase3Processors,
  resolveWorkerFcmTransport,
} from '../src/index.js';

const BASE_TEST_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: 'postgresql://sellox:sellox@127.0.0.1:5432/sellox_test',
  REDIS_URL: 'redis://127.0.0.1:6379/0',
  LOCATION_FUZZ_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
  S3_ENDPOINT: 'http://127.0.0.1:8333',
  S3_REGION: 'auto',
  S3_BUCKET: 'sellox-media',
  S3_ACCESS_KEY_ID: 'test-access-key',
  S3_SECRET_ACCESS_KEY: 'test-secret-key',
  CDN_BASE_URL: 'http://127.0.0.1:8333/sellox-media',
  AI_PROVIDER: 'mock',
  FCM_MODE: 'mock',
};

function makeWorkersEnv(overrides: NodeJS.ProcessEnv = {}): WorkersEnv {
  return parseEnv({ ...BASE_TEST_ENV, ...overrides }, 'workers');
}

interface FakeProducerQueue extends WorkerProducerQueueLike {
  readonly addedJobs: Array<{
    readonly name: string;
    readonly data: unknown;
    readonly opts: unknown;
  }>;
  readonly schedulers: Array<{
    readonly schedulerId: string;
    readonly repeat: { readonly pattern: string; readonly tz?: string };
    readonly template: { readonly name: string; readonly data: unknown; readonly opts?: unknown };
  }>;
  readonly isClosed: () => boolean;
}

function createFakeProducerQueueFactory() {
  const queues = new Map<string, FakeProducerQueue>();

  const factory = (queueName: string): FakeProducerQueue => {
    const existing = queues.get(queueName);
    if (existing) {
      return existing;
    }

    const addedJobs: Array<{ name: string; data: unknown; opts: unknown }> = [];
    const schedulers: FakeProducerQueue['schedulers'][number][] = [];
    let closed = false;

    const queue: FakeProducerQueue = {
      name: queueName,
      addedJobs,
      schedulers,
      isClosed: () => closed,
      async add(name, data, opts) {
        addedJobs.push({ name, data, opts });
        return { id: `${queueName}:${addedJobs.length}` };
      },
      async upsertJobScheduler(schedulerId, repeat, template) {
        schedulers.push({ schedulerId, repeat, template });
        return { id: schedulerId };
      },
      async close() {
        closed = true;
      },
    };

    queues.set(queueName, queue);
    return queue;
  };

  return { queues, factory };
}

/**
 * Creates a test `WorkerHost` that records `registerQueueProcessor` & `registerRawQueueProcessor`
 * registrations onto in-memory `ManagedWorkerLike` instances via `host.registerWorker(...)`
 * without opening real Redis TCP connections.
 */
function createTestableWorkerHost() {
  const host = new WorkerHost({ drainTimeoutMs: 2_000 });
  const registeredConcurrencies = new Map<string, number | undefined>();
  const closeSpies = new Map<string, ReturnType<typeof vi.fn>>();

  const registerInMemory = (queueName: string, concurrency?: number) => {
    const closeSpy = vi.fn(async () => undefined);
    closeSpies.set(queueName, closeSpy);
    registeredConcurrencies.set(queueName, concurrency);
    const fakeWorker: ManagedWorkerLike = {
      name: queueName,
      close: closeSpy,
      on: vi.fn(),
    };
    host.registerWorker(queueName, fakeWorker);
    return fakeWorker;
  };

  vi.spyOn(host, 'registerQueueProcessor').mockImplementation(
    (queueName, _handler, workerOptions) =>
      registerInMemory(queueName, workerOptions?.concurrency) as never,
  );

  vi.spyOn(host, 'registerRawQueueProcessor').mockImplementation(
    (queueName, _handler, workerOptions) =>
      registerInMemory(queueName, workerOptions?.concurrency) as never,
  );

  return { host, registeredConcurrencies, closeSpies };
}

describe('Production Prisma/Redis/S3/FCM/Intelligence worker repository wiring (all 19 queues)', () => {
  it('constructs dependencies for all 19 Phase 1-3 queues, registers them on WorkerHost, and drains cleanly', async () => {
    const env = makeWorkersEnv();
    const s3 = createInMemoryWorkerS3Adapter();
    const emitterRedis = createInMemoryWorkerRedis();
    const { emitter: socketEmitter } = createRecordingSocketEmitter();
    const { queues, factory: queueFactory } = createFakeProducerQueueFactory();
    const fakePrisma = {} as unknown as PrismaClient;

    const deps = buildProductionWorkerDeps({
      env,
      s3,
      prisma: fakePrisma,
      socketEmitter,
      emitterRedis,
      queueFactory,
    });

    // Verify all 9 Phase 1, 7 Phase 2, and 3 Phase 3 processor dep bundles exist
    expect(Object.keys(deps.phase1)).toEqual([
      'mediaProcess',
      'mediaGc',
      'alertsMatch',
      'alertsDigest',
      'listingExpire',
      'notificationsPush',
      'listingRiskScan',
      'mcpAuditRollup',
      'dpdpPurge',
    ]);
    expect(Object.keys(deps.phase2)).toEqual([
      'listingEmbed',
      'aiListingDraft',
      'chatRiskScan',
      'listingPriceEval',
      'intelAggregate',
      'offerExpire',
      'agentActionsExpire',
    ]);
    expect(Object.keys(deps.phase3)).toEqual([
      'visitReminder',
      'autoAnswerQa',
      'kycRetention',
    ]);
    expect(deps.fcm.mode).toBe('mock');
    expect(deps.intelligence.name).toBe('mock');

    const { host, registeredConcurrencies, closeSpies } = createTestableWorkerHost();

    const p1Queues = registerPhase1Processors(host, deps.phase1);
    const p2Queues = registerPhase2Processors(host, deps.phase2);
    const p3Queues = registerPhase3Processors(host, deps.phase3);

    expect(p1Queues).toHaveLength(9);
    expect(p2Queues).toHaveLength(7);
    expect(p3Queues).toEqual([
      VISIT_REMINDER_QUEUE_NAME,
      AUTO_ANSWER_QA_QUEUE_NAME,
      KYC_RETENTION_QUEUE_NAME,
    ]);

    const expectedAll19Queues = [
      ...PHASE1_PROCESSOR_SPECS.map((s) => s.queueName),
      ...PHASE2_PROCESSOR_SPECS.map((s) => s.queueName),
      ...PHASE3_PROCESSOR_SPECS.map((s) => s.queueName),
    ];
    expect(expectedAll19Queues).toHaveLength(19);
    expect(host.listRegisteredQueues()).toEqual(expectedAll19Queues);

    // Verify concurrencies match canonical specs for all 19 queues
    for (const spec of [
      ...PHASE1_PROCESSOR_SPECS,
      ...PHASE2_PROCESSOR_SPECS,
      ...PHASE3_PROCESSOR_SPECS,
    ]) {
      expect(registeredConcurrencies.get(spec.queueName)).toBe(spec.concurrency);
    }

    // Verify singleton cron schedulers across Phase 1 (4), Phase 2 (4), and Phase 3 (2) = 10 schedulers
    const fixedNow = () => new Date('2026-12-23T06:00:00.000Z');
    const schedulers = await deps.registerCronSchedulers(fixedNow);
    expect(schedulers).toHaveLength(10);
    expect(schedulers.map((s) => s.schedulerId)).toEqual([
      'media-gc-singleton',
      'listing-expire-singleton',
      'alerts-digest-daily-singleton',
      'mcp-audit-rollup-singleton',
      'intel-aggregate-nightly-singleton',
      'offer-expire-singleton',
      'agent-actions-expire-singleton',
      'alerts-digest-weekly-singleton',
      'visit-reminder-singleton',
      'kyc-retention-singleton',
    ]);

    // Verify downstream BullMQ producer hooks (enqueuePush, deferPush, enqueueRiskScan) and S3 fetchImageBytes
    await deps.phase1.mediaProcess.enqueueRiskScan?.({
      listingId: '11111111-1111-4111-8111-111111111111',
      trigger: 'MEDIA_READY',
      mediaId: '22222222-2222-4222-8222-222222222222',
    });
    expect(queues.get(QUEUE_NAMES.LISTING_RISK_SCAN)?.addedJobs).toHaveLength(1);

    await deps.phase1.alertsMatch.enqueuePush({
      notificationId: '33333333-3333-4333-8333-333333333333',
      userId: '44444444-4444-4444-8444-444444444444',
      type: 'NEW_MATCH',
      templateVars: { title: 'Plot' },
      deepLink: 'sellox://listing/11111111-1111-4111-8111-111111111111',
      bypassQuietHours: false,
    });
    await deps.phase1.notificationsPush.deferPush?.(
      {
        notificationId: '55555555-5555-4555-8555-555555555555',
        userId: '44444444-4444-4444-8444-444444444444',
        type: 'LISTING_EXPIRING',
        templateVars: { listingTitle: 'Plot' },
        deepLink: 'sellox://me/listings',
        bypassQuietHours: false,
      },
      new Date(Date.now() + 3_600_000),
    );
    expect(queues.get(QUEUE_NAMES.NOTIFICATIONS_PUSH)?.addedJobs).toHaveLength(2);

    s3.putRawObject('listings/11111111-1111-4111-8111-111111111111/m1/card_720.webp', 'webp-bytes');
    const foundBytes = await deps.phase2.listingEmbed.fetchImageBytes?.(
      'listings/11111111-1111-4111-8111-111111111111/m1/card_720.webp',
    );
    expect(foundBytes).toBeInstanceOf(Uint8Array);
    expect(Buffer.from(foundBytes!).toString('utf8')).toBe('webp-bytes');

    const missingBytes = await deps.phase2.listingEmbed.fetchImageBytes?.('missing/key.webp');
    expect(missingBytes).toBeNull();

    // Shutdown WorkerHost + deps.close() and verify all 19 workers & all opened producer queues close cleanly
    const drainResult = await host.shutdown('SIGTERM');
    expect(drainResult.drained).toBe(true);
    expect(drainResult.closedWorkers).toBe(19);
    for (const qName of expectedAll19Queues) {
      expect(closeSpies.get(qName)).toHaveBeenCalledWith(false);
    }

    expect(queues.size).toBeGreaterThan(0);
    await deps.close();
    for (const q of queues.values()) {
      expect(q.isClosed()).toBe(true);
    }
    expect(() => deps.getProducerQueue(QUEUE_NAMES.NOTIFICATIONS_PUSH)).toThrow(/after close/);
  });

  it('honors FCM_MODE (mock vs Google OAuth2 RS256 HTTP v1) and AI_PROVIDER (mock vs gemini)', async () => {
    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('oauth2.googleapis.com/token')) {
        return new Response(
          JSON.stringify({ access_token: 'ya29.test-fcm-token', expires_in: 3600 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ name: 'projects/sellox-prod/messages/msg-101' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const tokenProvider = createGoogleServiceAccountTokenProvider({
      clientEmail: 'firebase-adminsdk@sellox-prod.iam.gserviceaccount.com',
      privateKey,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    const tok1 = await tokenProvider();
    const tok2 = await tokenProvider();
    expect(tok1).toBe('ya29.test-fcm-token');
    expect(tok2).toBe('ya29.test-fcm-token');
    // Cached on second call
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const fcmLive = resolveWorkerFcmTransport(
      {
        NODE_ENV: 'production',
        FCM_MODE: 'fcm',
        FCM_PROJECT_ID: 'sellox-prod',
        FCM_CLIENT_EMAIL: 'firebase-adminsdk@sellox-prod.iam.gserviceaccount.com',
        FCM_PRIVATE_KEY: privateKey,
      },
      { fetchImpl: fetchMock as unknown as typeof fetch },
    );
    expect(fcmLive.mode).toBe('fcm');
    const sendRes = await fcmLive.send({
      token: 'dev-token-abc',
      title: 'Hello',
      body: 'World',
      deepLink: 'sellox://notifications',
      channel: 'general',
    });
    expect(sendRes).toEqual({
      ok: true,
      messageId: 'projects/sellox-prod/messages/msg-101',
      unregistered: false,
    });

    // Fail-closed in production when FCM_MODE=fcm lacks credentials
    expect(() =>
      resolveWorkerFcmTransport({
        NODE_ENV: 'production',
        FCM_MODE: 'fcm',
        FCM_PROJECT_ID: undefined,
        FCM_CLIENT_EMAIL: undefined,
        FCM_PRIVATE_KEY: undefined,
      }),
    ).toThrow(/FCM_PROJECT_ID/);

    // Non-production fallback when FCM_MODE=fcm lacks credentials
    const fallbackFcm = resolveWorkerFcmTransport({
      NODE_ENV: 'development',
      FCM_MODE: 'fcm',
      FCM_PROJECT_ID: undefined,
      FCM_CLIENT_EMAIL: undefined,
      FCM_PRIVATE_KEY: undefined,
    });
    expect(fallbackFcm.mode).toBe('mock');

    // Gemini AI_PROVIDER wiring when GEMINI_API_KEY is supplied
    const geminiEnv = makeWorkersEnv({
      AI_PROVIDER: 'gemini',
      GEMINI_API_KEY: 'test-gemini-api-key-value',
    });
    const geminiDeps = buildProductionWorkerDeps({
      env: geminiEnv,
      s3: createInMemoryWorkerS3Adapter(),
      prisma: {} as unknown as PrismaClient,
      queueFactory: createFakeProducerQueueFactory().factory,
    });
    expect(geminiDeps.intelligence.name).toBe('gemini');
    await geminiDeps.close();
  });

  it('executes wired Phase 1, Phase 2, and Phase 3 processors against Prisma-shaped delegates', async () => {
    const now = new Date('2026-12-23T08:00:00.000Z');
    const in90Min = new Date(now.getTime() + 90 * 60_000);
    const s3 = createInMemoryWorkerS3Adapter();
    const redis = createInMemoryWorkerRedis();
    const { emitter: socketEmitter } = createRecordingSocketEmitter();
    const { queues, factory: queueFactory } = createFakeProducerQueueFactory();

    const LISTING_ID = '11111111-1111-4111-8111-111111111111';
    const SELLER_ID = '22222222-2222-4222-8222-222222222222';
    const BUYER_ID = '33333333-3333-4333-8333-333333333333';
    const CONV_ID = '44444444-4444-4444-8444-444444444444';
    const MSG_ID = '55555555-5555-4555-8555-555555555555';
    const OFFER_ID = '66666666-6666-4666-8666-666666666666';
    const ACTION_ID = '77777777-7777-4777-8777-777777777777';
    const VISIT_ID = '88888888-8888-4888-8888-888888888888';
    const QUESTION_ID = '99999999-9999-4999-8999-999999999999';
    const AI_JOB_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const MEDIA_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const SS_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const KYC_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

    let notifSeq = 0;
    const nextNotifId = () => {
      notifSeq += 1;
      return `eeeeeeee-eeee-4eee-8eee-${String(notifSeq).padStart(12, '0')}`;
    };

    s3.putRawObject(`listings/${LISTING_ID}/${MEDIA_ID}/card_720.webp`, Buffer.from([1, 2, 3, 4]));
    s3.putRawObject(`listings/${LISTING_ID}/purge.webp`, Buffer.from('sold-protected'));
    s3.putRawObject('listings/ffffffff-ffff-4fff-8fff-ffffffffffff/purge.webp', Buffer.from('deletable'));

    const mockPrisma = {
      $transaction: vi.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
      $queryRaw: vi.fn(async () => []),
      $executeRaw: vi.fn(async () => 1),
      user: {
        findUnique: vi.fn(async () => ({ language: 'ml' })),
      },
      device: {
        findMany: vi.fn(async () => [
          { id: 'dev-1', pushToken: 'tok-live', platform: 'ANDROID' },
        ]),
        deleteMany: vi.fn(async () => ({ count: 0 })),
      },
      listing: {
        findUnique: vi.fn(async () => ({
          id: LISTING_ID,
          sellerId: SELLER_ID,
          status: 'ACTIVE',
          deletedAt: null,
          modeKey: 'gadgets',
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          title: 'iPhone 15 Pro 256GB',
          description: 'Clean unit with bill',
          priceInr: 72000,
          localityId: null,
          localityName: 'Kakkanad',
          district: 'Ernakulam',
          publicLat: 10.015,
          publicLng: 76.341,
          condition: 'LIKE_NEW',
          attributes: { battery_health_pct: 95, storage_gb: 256 },
          expiresAt: new Date(now.getTime() + 2 * 86_400_000),
          media: [
            {
              id: MEDIA_ID,
              objectKeyRaw: `raw/${MEDIA_ID}.jpg`,
              urlCard: `http://127.0.0.1:8333/sellox-media/listings/${LISTING_ID}/${MEDIA_ID}/card_720.webp`,
              mimeType: 'image/jpeg',
              sortOrder: 0,
              phash: null,
            },
          ],
          seller: { createdAt: new Date(now.getTime() - 30 * 86_400_000) },
          priceValuation: null,
        })),
        findMany: vi.fn(async (args?: { where?: { id?: { in?: string[] }; status?: string } }) => {
          if (args?.where?.status === 'SOLD') {
            return [{ id: LISTING_ID }];
          }
          return [];
        }),
        updateMany: vi.fn(async () => ({ count: 1 })),
        count: vi.fn(async () => 1),
      },
      listingMedia: {
        findMany: vi.fn(async (args?: { where?: { id?: { in?: string[] } } }) => {
          if (args?.where?.id?.in) {
            return [
              {
                id: MEDIA_ID,
                listingId: LISTING_ID,
                objectKeyRaw: `raw/${MEDIA_ID}.jpg`,
                urlCard: `http://127.0.0.1:8333/sellox-media/listings/${LISTING_ID}/${MEDIA_ID}/card_720.webp`,
                mimeType: 'image/jpeg',
              },
            ];
          }
          return [];
        }),
        deleteMany: vi.fn(async () => ({ count: 0 })),
        update: vi.fn(async () => ({ listing: { status: 'ACTIVE' } })),
      },
      savedSearch: {
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      savedSearchMatch: {
        findMany: vi.fn(async () => [
          {
            savedSearchId: SS_ID,
            listingId: LISTING_ID,
            savedSearch: {
              id: SS_ID,
              name: 'iPhones Kochi',
              userId: BUYER_ID,
              user: { language: 'en', alertPrefs: { pushEnabled: true } },
            },
            listing: {
              id: LISTING_ID,
              title: 'iPhone 15 Pro 256GB',
              priceInr: 72000,
              localityName: 'Kakkanad',
            },
          },
        ]),
        updateMany: vi.fn(async () => ({ count: 1 })),
        create: vi.fn(async () => ({})),
      },
      notification: {
        create: vi.fn(async () => ({ id: nextNotifId(), createdAt: now })),
        findMany: vi.fn(async () => []),
        findUnique: vi.fn(async () => null),
      },
      analyticsEvent: {
        deleteMany: vi.fn(async () => ({ count: 0 })),
        createMany: vi.fn(async () => ({ count: 1 })),
      },
      mcpAuditLog: {
        deleteMany: vi.fn(async () => ({ count: 3 })),
      },
      apiToken: {
        findMany: vi.fn(async () => [{ id: 'tok-id-1', tokenHash: 'hash123' }]),
      },
      aiJob: {
        findUnique: vi.fn(async () => ({ id: AI_JOB_ID, userId: SELLER_ID, status: 'QUEUED' })),
        update: vi.fn(async () => ({})),
      },
      category: {
        findMany: vi.fn(async () => [
          {
            key: 'gadgets.mobile',
            modeKey: 'gadgets',
            nameEn: 'Mobile Phones',
            nameMl: 'മൊബൈൽ ഫോണുകൾ',
            allowsSale: true,
            allowsRent: false,
            allowsGiveaway: true,
            schemaJson: {
              fields: [{ key: 'storage_gb', type: 'integer', requiredForPublish: true }],
            },
          },
        ]),
      },
      message: {
        findUnique: vi.fn(async () => ({
          id: MSG_ID,
          conversationId: CONV_ID,
          senderId: BUYER_ID,
          type: 'TEXT',
          body: 'Share your OTP 482910 and scan QR code to receive advance payment',
          deletedAt: null,
          createdAt: now,
          conversation: {
            buyerId: BUYER_ID,
            sellerId: SELLER_ID,
            buyer: { id: BUYER_ID, language: 'en' },
            seller: { id: SELLER_ID, language: 'ml' },
            listing: { id: LISTING_ID, categoryKey: 'gadgets.mobile', priceInr: 72000 },
          },
        })),
        findMany: vi.fn(async () => []),
        update: vi.fn(async () => ({})),
        create: vi.fn(async ({ data }: { data: { body: string } }) => ({
          id: '12121212-1212-4212-8212-121212121212',
          conversationId: CONV_ID,
          body: data.body,
          createdAt: now,
        })),
      },
      riskSignal: {
        create: vi.fn(async () => ({ id: 'sig-1' })),
      },
      offer: {
        findFirst: vi.fn(async () => ({
          id: OFFER_ID,
          conversationId: CONV_ID,
          listingId: LISTING_ID,
          senderId: BUYER_ID,
          amountInr: 68000,
          note: null,
          counterOfId: null,
          expiresAt: new Date(now.getTime() - 60_000),
          createdAt: new Date(now.getTime() - 50 * 3_600_000),
        })),
        findMany: vi.fn(async () => []),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      agentAction: {
        findMany: vi.fn(async () => [
          {
            id: ACTION_ID,
            userId: BUYER_ID,
            kind: 'SEND_OFFER',
            expiresAt: new Date(now.getTime() - 60_000),
            createdAt: new Date(now.getTime() - 25 * 3_600_000),
          },
        ]),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      visit: {
        findMany: vi.fn(async () => [
          {
            id: VISIT_ID,
            conversationId: CONV_ID,
            status: 'CONFIRMED',
            scheduledAt: in90Min,
            customPlace: null,
            exactLocationRevealed: false,
            safeMeetSpot: {
              id: 'spot-1',
              nameEn: 'Infopark Main Gate',
              nameMl: 'ഇൻഫോപാർക്ക് മെയിൻ ഗേറ്റ്',
            },
            conversation: {
              buyerId: BUYER_ID,
              sellerId: SELLER_ID,
              buyer: { language: 'en' },
              seller: { language: 'ml' },
              listing: {
                id: LISTING_ID,
                title: 'iPhone 15 Pro 256GB',
                localityName: 'Kakkanad',
                locality: { nameMl: 'കാക്കനാട്' },
              },
            },
          },
        ]),
      },
      listingQuestion: {
        findUnique: vi.fn(async () => ({
          id: QUESTION_ID,
          listingId: LISTING_ID,
          askerId: BUYER_ID,
          question: 'What is the battery health percentage?',
          answer: null,
          isHidden: false,
          asker: { displayName: 'Arun', language: 'en' },
          listing: {
            id: LISTING_ID,
            title: 'iPhone 15 Pro 256GB',
            sellerId: SELLER_ID,
            attributes: { battery_health_pct: 95 },
            condition: 'LIKE_NEW',
            localityName: 'Kakkanad',
            listingType: 'SALE',
            categoryKey: 'gadgets.mobile',
            modeKey: 'gadgets',
            deletedAt: null,
            locality: { nameMl: 'കാക്കനാട്' },
            seller: { language: 'ml', privacyPrefs: {}, alertPrefs: {} },
          },
        })),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      verification: {
        findMany: vi.fn(async () => [
          {
            id: KYC_ID,
            userId: BUYER_ID,
            type: 'GOVT_ID',
            status: 'VERIFIED',
            providerRef: 'digilocker_ref_1',
            maskedTarget: 'XXXX-XXXX-1234',
            metadata: { documentType: 'DIGILOCKER' },
            verifiedAt: now,
            expiresAt: null,
            createdAt: new Date(now.getTime() - 40 * 86_400_000),
            updatedAt: new Date(now.getTime() - 5 * 86_400_000),
            user: { status: 'ACTIVE', deletedAt: null },
          },
        ]),
        deleteMany: vi.fn(async () => ({ count: 0 })),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
    } as unknown as PrismaClient;

    const deps = buildProductionWorkerDeps({
      env: makeWorkersEnv(),
      s3,
      prisma: mockPrisma,
      socketEmitter,
      emitterRedis: redis,
      queueFactory,
    });

    // Phase 1 executions
    const digestRes = await processAlertsDigestJob(
      {
        frequency: 'DAILY',
        windowStartIso: '2026-12-22T02:30:00.000Z',
        windowEndIso: '2026-12-23T02:30:00.000Z',
      },
      deps.phase1.alertsDigest,
    );
    expect(digestRes.usersNotified).toBe(1);

    const expireRes = await processListingExpireJob(
      { scheduledAtIso: now.toISOString(), reminderLeadDays: 3, batchLimit: 50 },
      { ...deps.phase1.listingExpire, now: () => now },
    );
    expect(expireRes.remindersScanned).toBe(0);

    const pushRes = await processNotificationsPushJob(
      {
        notificationId: 'abababab-abab-4bab-8bab-abababababab',
        userId: SELLER_ID,
        type: 'LISTING_EXPIRED',
        templateVars: { listingTitle: 'iPhone 15 Pro 256GB', listingId: LISTING_ID },
        deepLink: 'sellox://me/listings',
        bypassQuietHours: false,
      },
      { ...deps.phase1.notificationsPush, now: () => now },
    );
    expect(pushRes.sentCount).toBe(1);
    expect(pushRes.language).toBe('ml');

    const rollupRes = await processMcpAuditRollupJob(
      { utcDate: '2026-12-22', retentionDays: 180 },
      deps.phase1.mcpAuditRollup,
    );
    expect(rollupRes.prunedRawLogsCount).toBe(3);

    const purgeRes = await processDpdpPurgeJob(
      {
        userId: BUYER_ID,
        objectKeys: [
          `listings/${LISTING_ID}/purge.webp`,
          'listings/ffffffff-ffff-4fff-8fff-ffffffffffff/purge.webp',
        ],
        reason: 'ACCOUNT_DELETED',
        preserveAuditHashes: true,
      },
      deps.phase1.dpdpPurge,
    );
    expect(purgeRes.protectedSoldKeysCount).toBe(1);
    expect(purgeRes.deletedS3Count).toBe(1);

    // Phase 2 executions
    const embedRes = await processListingEmbedJob(
      { listingId: LISTING_ID, triggeredBy: 'PUBLISH' },
      deps.phase2.listingEmbed,
    );
    expect(embedRes.skipped).toBe(false);
    expect(embedRes.textEmbedded).toBe(true);
    expect(embedRes.imageEmbedded).toBe(true);

    const draftRes = await processAiListingDraftJob(
      {
        aiJobId: AI_JOB_ID,
        userId: SELLER_ID,
        mediaIds: [MEDIA_ID],
        language: 'en',
      },
      deps.phase2.aiListingDraft,
    );
    expect(draftRes.status).toBe('SUCCEEDED');

    const chatRiskRes = await processChatRiskScanJob(
      {
        messageId: MSG_ID,
        conversationId: CONV_ID,
        senderId: BUYER_ID,
      },
      deps.phase2.chatRiskScan,
    );
    expect(chatRiskRes.warningMessageCreated).toBe(true);
    expect(chatRiskRes.safetyAlertCreated).toBe(true);

    const offerRes = await processOfferExpireJob(
      { offerId: OFFER_ID },
      { ...deps.phase2.offerExpire, now: () => now },
    );
    expect(offerRes.expiredCount).toBe(1);

    const actionRes = await processAgentActionsExpireJob(
      { scheduledAtIso: now.toISOString(), batchLimit: 50 },
      { ...deps.phase2.agentActionsExpire, now: () => now },
    );
    expect(actionRes.expiredCount).toBe(1);

    // Phase 3 executions
    const visitRes = await processVisitReminderJob(
      { scheduledAtIso: now.toISOString() },
      { ...deps.phase3.visitReminder, now: () => now },
    );
    expect(visitRes.remindedVisitsCount).toBe(1);
    expect(visitRes.pushJobsEnqueued).toBe(2);

    const qaRes = await processAutoAnswerQaJob(
      { questionId: QUESTION_ID, listingId: LISTING_ID },
      { ...deps.phase3.autoAnswerQa, now: () => now },
    );
    expect(qaRes.isAutoAnswered).toBe(true);
    expect(qaRes.answerText).toContain('95%');

    const kycRes = await processKycRetentionJob(
      { scheduledAtIso: now.toISOString(), retentionDays: 30 },
      { ...deps.phase3.kycRetention, now: () => now },
    );
    expect(kycRes.zeroRawGovtIdVerified).toBe(true);

    expect(queues.get(QUEUE_NAMES.NOTIFICATIONS_PUSH)?.addedJobs.length).toBeGreaterThanOrEqual(4);

    await deps.close();
  });
});
