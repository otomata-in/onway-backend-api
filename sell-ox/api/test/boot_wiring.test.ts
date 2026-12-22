import { QUEUE_NAMES } from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PHASE1_MODULE_NAMES,
  PHASE1_QUEUE_NAMES,
  PHASE2_MODULE_NAMES,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  getOpenApiDocument,
  signAccessToken,
} from '../src/app.js';

const TEST_JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';

function createStubPrisma(): PrismaClient {
  return {
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => undefined,
    user: {
      findUnique: async () => ({
        id: '00000000-0000-4000-8000-000000000001',
        role: 'USER',
        status: 'ACTIVE',
        deletedAt: null,
      }),
    },
    apiToken: {
      findMany: async () => [],
      findFirst: async () => null,
    },
    mcpAuditLog: {
      findMany: async () => [],
    },
    listing: {
      findMany: async () => [],
      findUnique: async () => null,
      count: async () => 0,
    },
    notification: {
      findMany: async () => [],
      count: async () => 0,
    },
    savedSearch: {
      findMany: async () => [],
    },
    watch: {
      findMany: async () => [],
    },
    conversation: {
      findMany: async () => [],
    },
    userBlock: {
      findMany: async () => [],
    },
    report: {
      findMany: async () => [],
    },
    grievance: {
      findMany: async () => [],
    },
  } as unknown as PrismaClient;
}

describe('P1-API-11: Full Phase 0 + Phase 1 boot wiring, OpenAPI parity & auth guards', () => {
  const openApps: Array<{ close(): Promise<void> }> = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const app = openApps.pop();
      if (app) {
        await app.close();
      }
    }
  });

  it('boots full app with zero duplicate routes, exposes all 9 Phase 1 queues, and populates OpenAPI paths', async () => {
    const queues = createInMemoryQueueRegistry();
    const app = await buildApp({
      prisma: createStubPrisma(),
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues,
      logger: false,
    });
    openApps.push(app);
    await app.ready();

    // All 9 Phase 1 BullMQ queues are declared and accessible on app.queues
    expect(PHASE1_QUEUE_NAMES).toEqual([
      QUEUE_NAMES.MEDIA_PROCESS,
      QUEUE_NAMES.LISTING_RISK_SCAN,
      QUEUE_NAMES.ALERTS_MATCH,
      QUEUE_NAMES.NOTIFICATIONS_PUSH,
      QUEUE_NAMES.MEDIA_GC,
      QUEUE_NAMES.LISTING_EXPIRE,
      QUEUE_NAMES.ALERTS_DIGEST,
      QUEUE_NAMES.MCP_AUDIT_ROLLUP,
      QUEUE_NAMES.MEDIA_PURGE,
    ]);
    for (const queueName of PHASE1_QUEUE_NAMES) {
      expect(app.queues[queueName]).toBeDefined();
      expect(app.queues[queueName].name).toBe(queueName);
    }

    expect(PHASE1_MODULE_NAMES.length).toBeGreaterThanOrEqual(20);
    expect(PHASE2_MODULE_NAMES).toEqual([
      'offers',
      'conversations/maskedCall',
      'intel/priceEstimate',
      'intel/priceTrend',
      'map/heatmap',
      'listings/priceInsight',
      'questions',
      'ai/listingDraft',
      'ai/jobs',
      'ai/chat',
      'search/image',
      'agent-actions',
      'internal/mcp',
      'boosts',
      'payments/webhook',
      'me/boosts',
      'ai-connect/mcpClients',
    ]);

    const spec = getOpenApiDocument(app);
    const paths = Object.keys((spec as { paths?: Record<string, unknown> }).paths ?? {});

    const expectedPaths = [
      '/health',
      '/healthz',
      '/readyz',
      // Phase 0
      '/v1/meta/version',
      '/v1/meta/legal',
      '/v1/modes',
      '/v1/categories',
      '/v1/localities/search',
      '/v1/auth/otp/request',
      '/v1/auth/otp/verify',
      '/v1/auth/refresh',
      '/v1/me',
      '/v1/me/devices',
      // Phase 1
      '/v1/media/upload-url',
      '/v1/media/{id}/complete',
      '/v1/map/listings',
      '/v1/listings',
      '/v1/listings/{id}',
      '/v1/listings/{id}/publish',
      '/v1/search',
      '/v1/search/parse',
      '/v1/intel/market-stats',
      '/v1/watchlist',
      '/v1/watchlist/{listingId}',
      '/v1/saved-searches',
      '/v1/saved-searches/{id}',
      '/v1/notifications',
      '/v1/notifications/read',
      '/v1/users/{id}',
      '/v1/reports',
      '/v1/grievances',
      '/v1/me/listings',
      '/v1/me/stats',
      '/v1/me/blocks',
      '/v1/me/export',
      '/v1/me/verifications',
      '/v1/conversations',
      '/v1/conversations/{id}',
      '/v1/me/api-tokens',
      '/v1/me/mcp-status',
      '/v1/admin/moderation/queue',
      '/v1/admin/metrics',
      // Phase 2
      '/v1/conversations/{id}/offers',
      '/v1/offers/{id}/accept',
      '/v1/offers/{id}/decline',
      '/v1/offers/{id}/counter',
      '/v1/offers/{id}/withdraw',
      '/v1/conversations/{id}/call',
      '/v1/intel/price-estimate',
      '/v1/intel/price-trend',
      '/v1/map/heatmap',
      '/v1/listings/{id}/price-insight',
      '/v1/listings/{id}/questions',
      '/v1/questions/{id}/answer',
      '/v1/ai/listing-draft',
      '/v1/ai/jobs/{id}',
      '/v1/ai/chat',
      '/v1/search/image',
      '/v1/agent-actions',
      '/v1/agent-actions/{id}',
      '/v1/agent-actions/{id}/approve',
      '/v1/agent-actions/{id}/reject',
      '/internal/mcp/drafts',
      '/internal/mcp/saved-searches',
      '/internal/mcp/watchlist',
      '/internal/mcp/agent-actions',
      '/v1/boosts/plans',
      '/v1/boosts/checkout',
      '/v1/payments/webhook',
      '/v1/me/boosts',
      '/v1/me/mcp-clients',
      '/v1/me/mcp-clients/{clientId}',
    ];

    for (const expectedPath of expectedPaths) {
      expect(paths, `Expected OpenAPI path ${expectedPath}`).toContain(expectedPath);
    }

    const healthResp = await app.inject({ method: 'GET', url: '/health' });
    expect(healthResp.statusCode).toBe(200);
  });

  it('rejects unauthenticated requests with 401 and non-admin USER on admin routes with 403', async () => {
    const app = await buildApp({
      prisma: createStubPrisma(),
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      env: { ...process.env, JWT_ACCESS_SECRET: TEST_JWT_SECRET },
      logger: false,
    });
    openApps.push(app);
    await app.ready();

    const protectedRoutes: Array<{
      method: 'GET' | 'POST';
      url: string;
      payload?: Record<string, unknown>;
    }> = [
      {
        method: 'POST',
        url: '/v1/media/upload-url',
        payload: {
          purpose: 'LISTING',
          type: 'IMAGE',
          mimeType: 'image/jpeg',
          sizeBytes: 1024,
        },
      },
      { method: 'GET', url: '/v1/me/listings' },
      { method: 'GET', url: '/v1/me/stats' },
      { method: 'GET', url: '/v1/me/blocks' },
      { method: 'GET', url: '/v1/conversations' },
      { method: 'GET', url: '/v1/me/api-tokens' },
      { method: 'GET', url: '/v1/admin/moderation/queue' },
      { method: 'GET', url: '/v1/admin/metrics' },
    ];

    for (const route of protectedRoutes) {
      const resp = await app.inject({
        method: route.method,
        url: route.url,
        ...(route.payload !== undefined ? { payload: route.payload } : {}),
      });
      expect(resp.statusCode, `Expected 401 on unauthenticated ${route.method} ${route.url}`).toBe(401);
    }

    const userToken = await signAccessToken(
      {
        userId: '00000000-0000-4000-8000-000000000001',
        role: 'USER',
        sessionId: 'sess-user-1',
        lang: 'en',
      },
      { secret: TEST_JWT_SECRET },
    );

    const adminQueueResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/moderation/queue',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(adminQueueResp.statusCode).toBe(403);

    const adminMetricsResp = await app.inject({
      method: 'GET',
      url: '/v1/admin/metrics',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(adminMetricsResp.statusCode).toBe(403);
  });

  it('keeps buildApp({ disableDefaultRoutes: true }) backward-compatible', async () => {
    const app = await buildApp({
      prisma: createStubPrisma(),
      redis: createInMemoryRedis(),
      s3: createInMemoryS3Service(),
      queues: createInMemoryQueueRegistry(),
      disableDefaultRoutes: true,
      logger: false,
    });
    openApps.push(app);
    await app.ready();

    const healthResp = await app.inject({ method: 'GET', url: '/health' });
    expect(healthResp.statusCode).toBe(200);

    const listingsResp = await app.inject({ method: 'GET', url: '/v1/admin/metrics' });
    expect(listingsResp.statusCode).toBe(404);
  });
});
