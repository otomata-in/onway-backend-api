import type { PrismaClient } from '@sellox/db';
import {
  AgentActionService,
  BoostService,
  OfferService,
  computePayloadDigest,
  type AgentActionRepository,
  type AgentActionSnapshot,
  type BoostPaymentEventRecord,
  type BoostRepository,
  type BoostSnapshot,
  type OfferRepository,
  type OfferSnapshot,
} from '@sellox/domain';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../../src/app.js';
import agentActionsRoutes from '../../src/modules/agent-actions/routes.js';
import offersRoutes from '../../src/modules/offers/routes.js';
import paymentWebhookRoutes, {
  computeWebhookHmacHex,
} from '../../src/modules/payments/webhook.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const MCP_INTERNAL_TOKEN = 'test-mcp-internal-service-token-min-32-chars!!';
const WEBHOOK_SECRET = 'test-payment-webhook-hmac-secret-32chars!!';

const SELLER_ID = '11111111-1111-4111-8111-111111111111';
const BUYER_A_ID = '22222222-2222-4222-8222-222222222222';
const BUYER_B_ID = '22222222-2222-4222-8222-333333333333';
const LISTING_ID = '33333333-3333-4333-8333-333333333333';
const CONV_A_ID = '44444444-4444-4444-8444-444444444444';
const CONV_B_ID = '44444444-4444-4444-8444-555555555555';
const OFFER_A_ID = '55555555-5555-4555-8555-555555555555';
const OFFER_B_ID = '55555555-5555-4555-8555-666666666666';
const ACTION_ID = '66666666-6666-4666-8666-666666666666';
const BOOST_ID = '77777777-7777-4777-8777-777777777777';

const FIXED_NOW = new Date('2026-12-22T15:00:00.000Z');
const EXPIRES_AT = new Date('2026-12-23T15:00:00.000Z');

async function makeToken(userId: string): Promise<string> {
  return signAccessToken(
    { userId, role: 'USER', sessionId: `sess-${userId.slice(0, 6)}` },
    { secret: JWT_SECRET, expiresInSec: 900 },
  );
}

/** Simple async mutex serializing simulated `SELECT ... FOR UPDATE` critical sections. */
function createMutex() {
  let chain: Promise<void> = Promise.resolve();
  return {
    async run<T>(fn: () => Promise<T>): Promise<T> {
      const prev = chain;
      let release!: () => void;
      chain = new Promise<void>((resolve) => {
        release = resolve;
      });
      await prev;
      try {
        return await fn();
      } finally {
        release();
      }
    },
  };
}

async function createTestApp(
  prismaMock: Partial<PrismaClient>,
  registerFn: (app: FastifyInstance) => Promise<void>,
): Promise<FastifyInstance> {
  const app = await buildApp({
    env: {
      JWT_ACCESS_SECRET: JWT_SECRET,
      JWT_REFRESH_PEPPER: 'test-jwt-refresh-pepper-minimum-32-chars-value!',
      LOCATION_FUZZ_SECRET: 'test-location-fuzz-secret-minimum-32-chars-val!',
      MCP_INTERNAL_SERVICE_TOKEN: MCP_INTERNAL_TOKEN,
      PAYMENT_WEBHOOK_SECRET: WEBHOOK_SECRET,
      AI_PROVIDER: 'mock',
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/sellox',
      REDIS_URL: 'redis://localhost:6379',
      S3_ENDPOINT: 'http://localhost:9020',
      S3_REGION: 'auto',
      S3_BUCKET: 'sellox-test',
      S3_ACCESS_KEY_ID: 'test-key',
      S3_SECRET_ACCESS_KEY: 'test-secret',
      CDN_BASE_URL: 'http://localhost:9020/sellox-test',
      MCP_PUBLIC_BASE_URL: 'http://localhost:4100',
      API_INTERNAL_BASE_URL: 'http://localhost:4000',
    },
    prisma: prismaMock as PrismaClient,
    redis: createInMemoryRedis(),
    s3: createInMemoryS3Service(),
    queues: createInMemoryQueueRegistry(),
    disableDefaultRoutes: true,
  });
  await app.register(registerFn);
  await app.ready();
  return app;
}

describe('P2-QA-01: Phase 2 Concurrency Races (Offers, AgentAction, Payment Webhook)', () => {
  it('concurrent dual-offer accept allows at most one ACCEPTED and maps uq_offers_one_accepted_per_listing cleanly', async () => {
    const mutex = createMutex();
    const offers = new Map<string, OfferSnapshot>([
      [
        OFFER_A_ID,
        {
          id: OFFER_A_ID,
          listingId: LISTING_ID,
          conversationId: CONV_A_ID,
          buyerId: BUYER_A_ID,
          sellerId: SELLER_ID,
          proposerId: BUYER_A_ID,
          parentOfferId: null,
          amountInr: 42000,
          exchangeNote: null,
          status: 'PENDING',
          round: 1,
          expiresAt: EXPIRES_AT,
          respondedAt: null,
          version: 1,
        },
      ],
      [
        OFFER_B_ID,
        {
          id: OFFER_B_ID,
          listingId: LISTING_ID,
          conversationId: CONV_B_ID,
          buyerId: BUYER_B_ID,
          sellerId: SELLER_ID,
          proposerId: BUYER_B_ID,
          parentOfferId: null,
          amountInr: 43000,
          exchangeNote: null,
          status: 'PENDING',
          round: 1,
          expiresAt: EXPIRES_AT,
          respondedAt: null,
          version: 1,
        },
      ],
    ]);
    let listingStatus: 'ACTIVE' | 'RESERVED' = 'ACTIVE';

    const repo: OfferRepository = {
      runInTransaction<T>(fn: Parameters<OfferRepository['runInTransaction']>[0]): Promise<T> {
        return mutex.run(() =>
          fn({
            findListingForUpdate: async (id) =>
              id === LISTING_ID
                ? { id: LISTING_ID, sellerId: SELLER_ID, status: listingStatus, priceInr: 45000 }
                : null,
            findConversationById: async (id) => {
              if (id === CONV_A_ID) return { id, listingId: LISTING_ID, buyerId: BUYER_A_ID, sellerId: SELLER_ID };
              if (id === CONV_B_ID) return { id, listingId: LISTING_ID, buyerId: BUYER_B_ID, sellerId: SELLER_ID };
              return null;
            },
            findOfferForUpdate: async (id) => {
              const row = offers.get(id);
              return row ? { ...row } : null;
            },
            findAcceptedOfferForListing: async (listingId) => {
              for (const row of offers.values()) {
                if (row.listingId === listingId && row.status === 'ACCEPTED') {
                  return { ...row };
                }
              }
              return null;
            },
            createOffer: async (snap) => {
              offers.set(snap.id, { ...snap });
              return snap;
            },
            updateOfferWithCas: async (offerId, expectedVersion, next) => {
              const current = offers.get(offerId);
              if (!current || current.version !== expectedVersion) return null;
              if (next.status === 'ACCEPTED') {
                // Simulate Postgres unique index uq_offers_one_accepted_per_listing
                for (const other of offers.values()) {
                  if (other.id !== offerId && other.listingId === next.listingId && other.status === 'ACCEPTED') {
                    throw Object.assign(
                      new Error('duplicate key value violates unique constraint "uq_offers_one_accepted_per_listing"'),
                      { code: 'P2002', meta: { constraint: 'uq_offers_one_accepted_per_listing' } },
                    );
                  }
                }
              }
              const updated = { ...next, version: expectedVersion + 1 };
              offers.set(offerId, updated);
              return updated;
            },
            cancelCompetingPendingOffers: async (listingId, acceptedOfferId, now) => {
              let count = 0;
              for (const [id, row] of offers.entries()) {
                if (row.listingId === listingId && id !== acceptedOfferId && (row.status === 'PENDING' || row.status === 'COUNTERED')) {
                  offers.set(id, { ...row, status: 'DECLINED', respondedAt: now, version: row.version + 1 });
                  count += 1;
                }
              }
              return count;
            },
            reserveListing: async () => {
              listingStatus = 'RESERVED';
            },
          }),
        ) as Promise<T>;
      },
    };

    const offerService = new OfferService({ repo });
    const app = await createTestApp({}, async (a) => {
      await a.register(offersRoutes, { offerService, now: () => FIXED_NOW });
    });

    const sellerToken = await makeToken(SELLER_ID);
    const [resA, resB] = await Promise.all([
      app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_A_ID}/accept`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'race-accept-offer-a',
        },
        payload: {},
      }),
      app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_B_ID}/accept`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'race-accept-offer-b',
        },
        payload: {},
      }),
    ]);

    const statuses = [resA.statusCode, resB.statusCode].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const loser = resA.statusCode === 409 ? resA : resB;
    expect(loser.json().error.code).toBe('CONFLICT');

    const acceptedOffers = [...offers.values()].filter((o) => o.status === 'ACCEPTED');
    expect(acceptedOffers).toHaveLength(1);
    expect(listingStatus).toBe('RESERVED');

    await app.close();
  });

  it('concurrent AgentAction double-approve allows only one execution; digest mismatch sets FAILED + 409 CONFLICT', async () => {
    const mutex = createMutex();
    const payload = { listingId: LISTING_ID, priceInr: 49000 };
    const validDigest = computePayloadDigest(payload);
    const store = new Map<string, AgentActionSnapshot>([
      [
        ACTION_ID,
        {
          id: ACTION_ID,
          userId: SELLER_ID,
          kind: 'UPDATE_LISTING',
          status: 'PENDING',
          payload,
          payloadDigest: validDigest,
          editableFields: ['amountInr', 'priceInr', 'note'],
          expiresAt: EXPIRES_AT,
          approvedAt: null,
          executedAt: null,
          failureReason: null,
          version: 1,
        },
      ],
    ]);

    const repo: AgentActionRepository = {
      runInTransaction<T>(fn: Parameters<AgentActionRepository['runInTransaction']>[0]): Promise<T> {
        return mutex.run(() =>
          fn({
            findActionForUpdate: async (id) => {
              const row = store.get(id);
              return row ? { ...row, payload: { ...row.payload } } : null;
            },
            createAction: async (snap) => {
              store.set(snap.id, { ...snap });
              return snap;
            },
            updateActionWithCas: async (id, expectedVersion, next) => {
              const cur = store.get(id);
              if (!cur || cur.version !== expectedVersion) return null;
              const updated = { ...next, version: expectedVersion + 1 };
              store.set(id, updated);
              return updated;
            },
          }),
        ) as Promise<T>;
      },
    };

    const agentActionService = new AgentActionService({ repo });
    const app = await createTestApp({}, async (a) => {
      await a.register(agentActionsRoutes, { agentActionService, now: () => FIXED_NOW });
    });
    const sellerToken = await makeToken(SELLER_ID);

    // 1. Concurrent double-approve with distinct Idempotency-Keys
    const [ok1, ok2] = await Promise.all([
      app.inject({
        method: 'POST',
        url: `/v1/agent-actions/${ACTION_ID}/approve`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'race-aa-approve-1',
        },
        payload: { payloadDigest: validDigest },
      }),
      app.inject({
        method: 'POST',
        url: `/v1/agent-actions/${ACTION_ID}/approve`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'race-aa-approve-2',
        },
        payload: { payloadDigest: validDigest },
      }),
    ]);

    expect([ok1.statusCode, ok2.statusCode].sort((a, b) => a - b)).toEqual([200, 409]);
    // Without an executor hook, approveAndExecute transitions PENDING -> APPROVED -> EXECUTING once.
    expect(store.get(ACTION_ID)?.status).toBe('EXECUTING');

    // 2. Fresh PENDING action with mismatched digest -> FAILED + 409 CONFLICT
    const action2Id = '66666666-6666-4666-8666-777777777777';
    store.set(action2Id, {
      id: action2Id,
      userId: SELLER_ID,
      kind: 'UPDATE_LISTING',
      status: 'PENDING',
      payload,
      payloadDigest: validDigest,
      editableFields: ['amountInr', 'priceInr', 'note'],
      expiresAt: EXPIRES_AT,
      approvedAt: null,
      executedAt: null,
      failureReason: null,
      version: 1,
    });

    const mismatchRes = await app.inject({
      method: 'POST',
      url: `/v1/agent-actions/${action2Id}/approve`,
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': 'race-aa-mismatch-1',
      },
      payload: { payloadDigest: '0'.repeat(64) },
    });
    expect(mismatchRes.statusCode).toBe(409);
    expect(mismatchRes.json().error.code).toBe('CONFLICT');
    expect(store.get(action2Id)?.status).toBe('FAILED');

    await app.close();
  });

  it('5x parallel duplicate payment webhook replay activates boost exactly once and deduplicates the rest', async () => {
    const mutex = createMutex();
    const boosts = new Map<string, BoostSnapshot>([
      [
        BOOST_ID,
        {
          id: BOOST_ID,
          listingId: LISTING_ID,
          userId: SELLER_ID,
          plan: 'BOOST_7D',
          status: 'PENDING_PAYMENT',
          priceInr: 199,
          paymentEventId: null,
          activatedAt: null,
          expiresAt: null,
          terminatedAt: null,
          terminationReason: null,
          version: 1,
        },
      ],
    ]);
    const processedEvents = new Map<string, BoostPaymentEventRecord>();
    let activateCalls = 0;

    const repo: BoostRepository = {
      runInTransaction<T>(fn: Parameters<BoostRepository['runInTransaction']>[0]): Promise<T> {
        return mutex.run(() =>
          fn({
            findListingContext: async (id) => ({ id, sellerId: SELLER_ID, status: 'ACTIVE' }),
            findBoostForUpdate: async (id) => {
              const row = boosts.get(id);
              return row ? { ...row } : null;
            },
            findProcessedPaymentEvent: async (evId) => processedEvents.get(evId) ?? null,
            recordPaymentEvent: async (rec) => {
              processedEvents.set(rec.providerEventId, rec);
            },
            createBoost: async (snap) => {
              boosts.set(snap.id, { ...snap });
              return snap;
            },
            updateBoostWithCas: async (id, expectedVersion, next) => {
              const cur = boosts.get(id);
              if (!cur || cur.version !== expectedVersion) return null;
              const updated = { ...next, version: expectedVersion + 1 };
              boosts.set(id, updated);
              return updated;
            },
            applyListingBoost: async () => {
              activateCalls += 1;
            },
            clearListingBoost: async () => undefined,
          }),
        ) as Promise<T>;
      },
    };

    const prismaMock = {
      paymentWebhookEvent: {
        findUnique: vi.fn(async ({ where }: { where: { eventId: string } }) => {
          const ev = processedEvents.get(where.eventId);
          return ev ? { eventId: ev.providerEventId, boostId: ev.boostId } : null;
        }),
        create: vi.fn(async () => ({})),
        upsert: vi.fn(async () => ({})),
      },
      boost: {
        findUnique: vi.fn(async () => ({ id: BOOST_ID, userId: SELLER_ID })),
      },
    };

    const boostService = new BoostService({ repo });
    const app = await createTestApp(prismaMock as unknown as Partial<PrismaClient>, async (a) => {
      await a.register(paymentWebhookRoutes, {
        webhookSecret: WEBHOOK_SECRET,
        boostService,
        now: () => FIXED_NOW,
      });
    });

    const rawBody = JSON.stringify({
      provider: 'RAZORPAY',
      eventId: 'evt_race_5x_001',
      eventType: 'payment.captured',
      providerOrderId: 'order_race_5x_001',
      providerPaymentId: 'pay_race_5x_001',
      amountInr: 199,
      currency: 'INR',
      status: 'PAID',
      occurredAt: FIXED_NOW.toISOString(),
    });
    const validSig = computeWebhookHmacHex(Buffer.from(rawBody, 'utf8'), WEBHOOK_SECRET);

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        app.inject({
          method: 'POST',
          url: '/v1/payments/webhook',
          headers: {
            'content-type': 'application/json',
            'x-razorpay-signature': validSig,
          },
          payload: rawBody,
        }),
      ),
    );

    for (const res of results) {
      expect(res.statusCode).toBe(200);
      expect(res.json().data.received).toBe(true);
      expect(res.json().data.boostId).toBe(BOOST_ID);
    }

    const freshCount = results.filter((r) => r.json().data.deduplicated === false).length;
    const dedupCount = results.filter((r) => r.json().data.deduplicated === true).length;
    expect(freshCount).toBe(1);
    expect(dedupCount).toBe(4);
    expect(activateCalls).toBe(1);
    expect(boosts.get(BOOST_ID)?.status).toBe('ACTIVE');

    await app.close();
  });
});
