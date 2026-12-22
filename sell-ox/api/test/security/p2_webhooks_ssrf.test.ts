import type { PrismaClient } from '@sellox/db';
import {
  BoostService,
  computePayloadDigest,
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
} from '../../src/app.js';
import internalMcpRoutes, {
  INTERNAL_MCP_TOKEN_HEADER,
} from '../../src/modules/internal/mcp.routes.js';
import paymentWebhookRoutes, {
  computeWebhookHmacHex,
} from '../../src/modules/payments/webhook.js';
import searchImageRoutes from '../../src/modules/search/image.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const MCP_INTERNAL_TOKEN = 'test-mcp-internal-service-token-min-32-chars!!';
const WEBHOOK_SECRET = 'test-payment-webhook-hmac-secret-32chars!!';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const LISTING_ID = '33333333-3333-4333-8333-333333333333';
const TOKEN_ID = '44444444-4444-4444-8444-444444444444';
const ACTION_ID = '66666666-6666-4666-8666-666666666666';
const BOOST_ID = '77777777-7777-4777-8777-777777777777';
const FIXED_NOW = new Date('2026-12-22T15:00:00.000Z');
const EXPIRES_AT = new Date('2026-12-23T15:00:00.000Z');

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

describe('P2-SEC-01: Payment Webhook HMAC, Internal MCP Token & Visual Search SVG Rejection', () => {
  it('returns 401 on missing or tampered Razorpay HMAC signature on POST /v1/payments/webhook', async () => {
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
    const events = new Map<string, BoostPaymentEventRecord>();

    const repo: BoostRepository = {
      async runInTransaction(fn) {
        return fn({
          findListingContext: async (id) => ({ id, sellerId: OWNER_ID, status: 'ACTIVE' }),
          findBoostForUpdate: async (id) => boosts.get(id) ?? null,
          findProcessedPaymentEvent: async (evId) => events.get(evId) ?? null,
          recordPaymentEvent: async (rec) => {
            events.set(rec.providerEventId, rec);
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
        findUnique: vi.fn(async () => null),
        create: vi.fn(async () => ({})),
        upsert: vi.fn(async () => ({})),
      },
      boost: {
        findUnique: vi.fn(async () => ({ id: BOOST_ID, userId: OWNER_ID })),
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

    const payload = JSON.stringify({
      provider: 'RAZORPAY',
      eventId: 'evt_sec_001',
      eventType: 'payment.captured',
      providerOrderId: 'order_sec_001',
      providerPaymentId: 'pay_sec_001',
      amountInr: 199,
      currency: 'INR',
      status: 'PAID',
      occurredAt: FIXED_NOW.toISOString(),
    });
    const validSig = computeWebhookHmacHex(Buffer.from(payload, 'utf8'), WEBHOOK_SECRET);

    // 1. Missing signature header -> 401
    const missingRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: { 'content-type': 'application/json' },
      payload,
    });
    expect(missingRes.statusCode).toBe(401);

    // 2. Wrong/tampered signature -> 401
    const badHexRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': 'a'.repeat(64),
      },
      payload,
    });
    expect(badHexRes.statusCode).toBe(401);

    // 3. Body tampered after signing -> 401
    const tamperedBody = payload.replace('"amountInr":199', '"amountInr":1');
    const tamperedBodyRes = await app.inject({
      method: 'POST',
      url: '/v1/payments/webhook',
      headers: {
        'content-type': 'application/json',
        'x-razorpay-signature': validSig,
      },
      payload: tamperedBody,
    });
    expect(tamperedBodyRes.statusCode).toBe(401);

    // 4. Boost must remain PENDING_PAYMENT
    expect(boosts.get(BOOST_ID)?.status).toBe('PENDING_PAYMENT');

    await app.close();
  });

  it('returns 401 on missing or invalid X-Internal-Mcp-Token across all /internal/mcp/* routes', async () => {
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
      tokenId: TOKEN_ID,
      clientName: 'RedTeam Client',
      scopes: ['listings:write'],
      kind: 'PUBLISH_LISTING',
      idempotencyKey: 'sec-mcp-idem-0001',
      summary: 'Attempt unauthorized write',
      payload: { listingId: LISTING_ID },
      payloadDigest: computePayloadDigest({ listingId: LISTING_ID }),
      expiresInMinutes: 60,
    };

    const internalPaths = [
      '/internal/mcp/drafts',
      '/internal/mcp/saved-searches',
      '/internal/mcp/watchlist',
      '/internal/mcp/agent-actions',
    ];

    for (const path of internalPaths) {
      const missingRes = await app.inject({ method: 'POST', url: path, payload: body });
      expect(missingRes.statusCode).toBe(401);

      const invalidRes = await app.inject({
        method: 'POST',
        url: path,
        headers: { [INTERNAL_MCP_TOKEN_HEADER]: 'forged-internal-token-value-00000000' },
        payload: body,
      });
      expect(invalidRes.statusCode).toBe(401);
    }

    expect(prismaMock.agentAction.create).not.toHaveBeenCalled();

    await app.close();
  });

  it('rejects SVG and spoofed SVG uploads with 415 on POST /v1/search/image', async () => {
    const findSimilarListings = vi.fn(async () => []);
    const app = await createTestApp({}, async (a) => {
      await a.register(searchImageRoutes, { findSimilarListings });
    });

    // Direct SVG MIME type
    const svgRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/svg+xml',
        imageBase64: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>').toString('base64'),
      },
    });
    expect(svgRes.statusCode).toBe(415);

    // Spoofed image/jpeg containing <svg> payload
    const spoofedJpegRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/jpeg',
        imageBase64: Buffer.from('<?xml version="1.0"?><svg onload="alert(1)"></svg>').toString('base64'),
      },
    });
    expect(spoofedJpegRes.statusCode).toBe(415);

    // Spoofed image/png data URI with image/svg+xml header
    const spoofedDataUriRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      payload: {
        mimeType: 'image/png',
        imageBase64: `data:image/svg+xml;base64,${Buffer.from('<svg></svg>').toString('base64')}`,
      },
    });
    expect(spoofedDataUriRes.statusCode).toBe(415);

    // Raw image/svg+xml Content-Type upload
    const rawSvgRes = await app.inject({
      method: 'POST',
      url: '/v1/search/image',
      headers: { 'content-type': 'image/svg+xml' },
      payload: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    });
    expect(rawSvgRes.statusCode).toBe(415);

    expect(findSimilarListings).not.toHaveBeenCalled();

    await app.close();
  });
});
