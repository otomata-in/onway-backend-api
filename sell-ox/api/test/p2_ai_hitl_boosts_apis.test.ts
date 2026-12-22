import type { PrismaClient } from '@sellox/db';
import {
  AgentActionService,
  BoostService,
  computePayloadDigest,
  type AgentActionRepository,
  type AgentActionSnapshot,
  type BoostPaymentEventRecord,
  type BoostRepository,
  type BoostSnapshot,
} from '@sellox/domain';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import agentActionsRoutes from '../src/modules/agent-actions/routes.js';
import aiChatRoutes from '../src/modules/ai/chat.js';
import aiJobsRoutes from '../src/modules/ai/jobs.js';
import aiListingDraftRoutes from '../src/modules/ai/listingDraft.js';
import boostsRoutes from '../src/modules/boosts/routes.js';
import internalMcpRoutes, { INTERNAL_MCP_TOKEN_HEADER } from '../src/modules/internal/mcp.routes.js';
import meBoostsRoutes from '../src/modules/me/boosts.js';
import paymentWebhookRoutes, { computeWebhookHmacHex } from '../src/modules/payments/webhook.js';
import searchImageRoutes from '../src/modules/search/image.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const MCP_INTERNAL_TOKEN = 'test-mcp-internal-service-token-min-32-chars!!';
const WEBHOOK_SECRET = 'test-payment-webhook-hmac-secret-32chars!!';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const LISTING_ID = '33333333-3333-4333-8333-333333333333';
const MEDIA_ID = '44444444-4444-4444-8444-444444444444';
const AI_JOB_ID = '55555555-5555-4555-8555-555555555555';
const ACTION_ID = '66666666-6666-4666-8666-666666666666';
const BOOST_ID = '77777777-7777-4777-8777-777777777777';
const FIXED_NOW = new Date('2026-12-22T15:00:00.000Z');
const EXPIRES_AT = new Date('2026-12-23T15:00:00.000Z');

async function makeToken(userId: string): Promise<string> {
  return signAccessToken(
    { userId, role: 'USER', sessionId: 'sess-p2-ai' },
    { secret: JWT_SECRET, expiresInSec: 900 },
  );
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
    // `registerFn` mounts the modules under test with stubs; the defaults would duplicate them.
    disableDefaultRoutes: true,
  });
  await app.register(registerFn);
  await app.ready();
  return app;
}

describe('P2-API-03: AI Listing Draft, Jobs Poll, SSE Chat & Visual Search', () => {
  it('returns 202 and enqueues ai.listing_draft job, and enforces owner-scoped poll', async () => {
    const jobs = new Map<string, Record<string, unknown>>();
    const enqueued: unknown[] = [];

    const prismaMock = {
      aiJob: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const row = {
            ...data,
            id: AI_JOB_ID,
            outputJson: null,
            errorText: null,
            completedAt: null,
            createdAt: FIXED_NOW,
            updatedAt: FIXED_NOW,
          };
          jobs.set(AI_JOB_ID, row);
          return row;
        }),
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => jobs.get(where.id) ?? null),
      },
    };

    const app = await createTestApp(prismaMock as unknown as Partial<PrismaClient>, async (a) => {
      await a.register(aiListingDraftRoutes, {
        enqueueDraftJob: async (payload) => {
          enqueued.push(payload);
        },
        now: () => FIXED_NOW,
      });
      await a.register(aiJobsRoutes);
    });

    const ownerToken = await makeToken(OWNER_ID);
    const otherToken = await makeToken(OTHER_USER_ID);

    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/ai/listing-draft',
      headers: {
        authorization: `Bearer ${ownerToken}`,
        'idempotency-key': 'draft-idem-key-0001',
      },
      payload: {
        mediaIds: [MEDIA_ID],
        modeKeyHint: 'gadgets',
        locale: 'en',
      },
    });

    expect(createRes.statusCode).toBe(202);
    const createBody = createRes.json();
    expect(createBody.data.id).toBe(AI_JOB_ID);
    expect(createBody.data.status).toBe('QUEUED');
    expect(enqueued).toHaveLength(1);

    // Owner can poll
    const ownerPoll = await app.inject({
      method: 'GET',
      url: `/v1/ai/jobs/${AI_JOB_ID}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(ownerPoll.statusCode).toBe(200);
    expect(ownerPoll.json().data.id).toBe(AI_JOB_ID);

    // Non-owner is blocked with 403
    const otherPoll = await app.inject({
      method: 'GET',
      url: `/v1/ai/jobs/${AI_JOB_ID}`,
      headers: { authorization: `Bearer ${otherToken}` },
    });
    expect(otherPoll.statusCode).toBe(403);

    await app.close();
  });

  it('rejects SVG and non-image MIME types with 415 on POST /v1/search/image', async () => {
    const findSimilarListings = vi.fn(async () => []);
    const app = await createTestApp({}, async (a) => {
      await a.register(searchImageRoutes, { findSimilarListings });
    });

    // JSON with SVG MIME
    const svgMimeRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/svg+xml',
        imageBase64: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64'),
      },
    });
    expect(svgMimeRes.statusCode).toBe(415);

    // Spoofed JPEG MIME with SVG body
    const svgSpoofRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/jpeg',
        imageBase64: Buffer.from('<svg><script>alert(1)</script></svg>').toString('base64'),
      },
    });
    expect(svgSpoofRes.statusCode).toBe(415);

    // Non-image MIME
    const pdfRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'application/pdf',
        imageBase64: Buffer.from('%PDF-1.4').toString('base64'),
      },
    });
    expect(pdfRes.statusCode).toBe(415);

    // Valid PNG succeeds
    const validRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/png',
        imageBase64: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString('base64'),
      },
    });
    expect(validRes.statusCode).toBe(200);
    expect(findSimilarListings).toHaveBeenCalledTimes(1);

    await app.close();
  });

  it('streams properly framed SSE events on POST /v1/ai/chat', async () => {
    const app = await createTestApp({}, async (a) => {
      await a.register(aiChatRoutes, {
        searchListingsForChat: async () => [],
      });
    });

    const token = await makeToken(OWNER_ID);
    const res = await app.inject({
      method: 'POST',
      url: '/v1/ai/chat',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        message: 'Find affordable bikes in Kazhakkoottam',
        locale: 'en',
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.body).toContain('event: text_delta\ndata: ');
    expect(res.body).toContain('event: done\ndata: ');

    await app.close();
  });
});

describe('P2-API-05: Agent Action Inbox & Internal MCP Write Bridge', () => {
  it('returns 409 conflict on approve payloadDigest mismatch and commits FAILED', async () => {
    const payload = { listingId: LISTING_ID, priceInr: 45000 };
    const digest = computePayloadDigest(payload);
    const store = new Map<string, AgentActionSnapshot>([
      [
        ACTION_ID,
        {
          id: ACTION_ID,
          userId: OWNER_ID,
          kind: 'UPDATE_LISTING',
          status: 'PENDING',
          payload,
          payloadDigest: digest,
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
      async runInTransaction(fn) {
        return fn({
          findActionForUpdate: async (id) => store.get(id) ?? null,
          createAction: async (snap) => {
            store.set(snap.id, snap);
            return snap;
          },
          updateActionWithCas: async (id, expectedVersion, next) => {
            const cur = store.get(id);
            if (!cur || cur.version !== expectedVersion) return null;
            const updated = { ...next, version: expectedVersion + 1 };
            store.set(id, updated);
            return updated;
          },
        });
      },
    };

    const agentActionService = new AgentActionService({ repo });
    const app = await createTestApp({}, async (a) => {
      await a.register(agentActionsRoutes, { agentActionService, now: () => FIXED_NOW });
    });

    const token = await makeToken(OWNER_ID);
    const badDigest = '0'.repeat(64);
    const res = await app.inject({
      method: 'POST',
      url: `/v1/agent-actions/${ACTION_ID}/approve`,
      headers: {
        authorization: `Bearer ${token}`,
        'idempotency-key': 'agent-approve-bad-digest',
      },
      payload: {
        payloadDigest: badDigest,
      },
    });

    expect(res.statusCode).toBe(409);
    expect(store.get(ACTION_ID)?.status).toBe('FAILED');

    await app.close();
  });

  it('returns 401 on /internal/mcp/* without valid X-Internal-Mcp-Token and 201 with valid token', async () => {
    const prismaMock = {
      agentAction: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          ...data,
          id: ACTION_ID,
          status: 'PENDING',
          payloadDigest: data['payloadDigest'] as string,
          expiresAt: EXPIRES_AT,
        })),
      },
    };

    const app = await createTestApp(prismaMock as unknown as Partial<PrismaClient>, async (a) => {
      await a.register(internalMcpRoutes, {
        internalToken: MCP_INTERNAL_TOKEN,
        now: () => FIXED_NOW,
      });
    });

    const body = {
      userId: OWNER_ID,
      tokenId: MEDIA_ID,
      clientName: 'Claude Desktop',
      scopes: ['listings:write'],
      kind: 'PUBLISH_LISTING',
      idempotencyKey: 'mcp-idem-key-1234',
      summary: 'Create bike draft',
      payload: { title: 'Royal Enfield' },
      payloadDigest: computePayloadDigest({ title: 'Royal Enfield' }),
      expiresInMinutes: 1440,
    };

    for (const path of [
      '/internal/mcp/drafts',
      '/internal/mcp/saved-searches',
      '/internal/mcp/watchlist',
      '/internal/mcp/agent-actions',
    ]) {
      const missingRes = await app.inject({
        method: 'POST',
        url: path,
        payload: body,
      });
      expect(missingRes.statusCode).toBe(401);

      const wrongRes = await app.inject({
        method: 'POST',
        url: path,
        headers: { [INTERNAL_MCP_TOKEN_HEADER]: 'wrong-token-value-1234567890' },
        payload: body,
      });
      expect(wrongRes.statusCode).toBe(401);

      const okRes = await app.inject({
        method: 'POST',
        url: path,
        headers: { [INTERNAL_MCP_TOKEN_HEADER]: MCP_INTERNAL_TOKEN },
        payload: body,
      });
      expect(okRes.statusCode).toBe(201);
      expect(okRes.json().data.actionId).toBe(ACTION_ID);
    }

    await app.close();
  });
});

describe('P2-API-06: Boosts, Checkout, Me Boosts & Signed Payment Webhook', () => {
  it('verifies HMAC-SHA256 signature on webhook (401 on tampered) and deduplicates replay (200)', async () => {
    const boosts = new Map<string, BoostSnapshot>([
      [
        BOOST_ID,
        {
          id: BOOST_ID,
          listingId: LISTING_ID,
          userId: OWNER_ID,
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

    const repo: BoostRepository = {
      async runInTransaction(fn) {
        return fn({
          findListingContext: async (id) => ({ id, sellerId: OWNER_ID, status: 'ACTIVE' }),
          findBoostForUpdate: async (id) => boosts.get(id) ?? null,
          findProcessedPaymentEvent: async (evId) => processedEvents.get(evId) ?? null,
          recordPaymentEvent: async (rec) => {
            processedEvents.set(rec.providerEventId, rec);
          },
          createBoost: async (snap) => {
            boosts.set(snap.id, snap);
            return snap;
          },
          updateBoostWithCas: async (id, expectedVersion, next) => {
            const cur = boosts.get(id);
            if (!cur || cur.version !== expectedVersion) return null;
            const updated = { ...next, version: expectedVersion + 1 };
            boosts.set(id, updated);
            return updated;
          },
          applyListingBoost: async () => undefined,
          clearListingBoost: async () => undefined,
        });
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
        findUnique: vi.fn(async () => ({ id: BOOST_ID, userId: OWNER_ID })),
        findMany: vi.fn(async () => []),
      },
    };

    const boostService = new BoostService({ repo });
    const app = await createTestApp(prismaMock as unknown as Partial<PrismaClient>, async (a) => {
      await a.register(boostsRoutes, { boostService, now: () => FIXED_NOW });
      await a.register(meBoostsRoutes);
      await a.register(paymentWebhookRoutes, {
        webhookSecret: WEBHOOK_SECRET,
        boostService,
        now: () => FIXED_NOW,
      });
    });

    const plansRes = await app.inject({ method: 'GET', url: '/v1/boosts/plans' });
    expect(plansRes.statusCode).toBe(200);
    expect(plansRes.json().data.plans).toHaveLength(3);

    const payloadObj = {
      provider: 'RAZORPAY',
      eventId: 'evt_pay_001',
      eventType: 'payment.captured',
      providerOrderId: 'order_test_001',
      providerPaymentId: 'pay_test_001',
      amountInr: 199,
      currency: 'INR',
      status: 'PAID',
      occurredAt: FIXED_NOW.toISOString(),
    };
    const rawBody = JSON.stringify(payloadObj);
    const validSig = computeWebhookHmacHex(Buffer.from(rawBody, 'utf8'), WEBHOOK_SECRET);

    // Tampered signature -> 401
    const tamperedRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': 'f'.repeat(64),
      },
      payload: rawBody,
    });
    expect(tamperedRes.statusCode).toBe(401);

    // Valid webhook -> 200, deduplicated=false
    const firstRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      payload: rawBody,
    });
    expect(firstRes.statusCode).toBe(200);
    expect(firstRes.json().data.deduplicated).toBe(false);
    expect(boosts.get(BOOST_ID)?.status).toBe('ACTIVE');

    // Duplicate valid webhook -> idempotent 200, deduplicated=true
    const dupRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      payload: rawBody,
    });
    expect(dupRes.statusCode).toBe(200);
    expect(dupRes.json().data.deduplicated).toBe(true);

    await app.close();
  });
});
