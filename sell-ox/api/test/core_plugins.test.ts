import { MEDIA_LIMITS } from '@sellox/config';
import { ApiErrorEnvelopeSchema, QUEUE_NAMES, apiSuccessSchema } from '@sellox/contracts/core';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ApiHttpError,
  type InMemoryQueueRegistry,
  type InMemoryRedis,
  type InMemoryS3Service,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  getOpenApiDocument,
  signAccessToken,
} from '../src/app.js';

const ACTIVE_JWT_SECRET = 'active-jwt-secret-key-for-sellox-api-tests-32c!';
const PREVIOUS_JWT_SECRET = 'previous-jwt-secret-key-for-rotation-tests-32c!';
const WRONG_JWT_SECRET = 'wrong-jwt-secret-key-that-must-be-rejected-32c!';
const INTERNAL_TOKEN_PRIMARY = 'internal-mcp-token-primary-32-characters-min!!';
const INTERNAL_TOKEN_SECONDARY = 'internal-mcp-token-secondary-32-chars-minimum!';

interface TestHarness {
  readonly app: FastifyInstance;
  readonly redis: InMemoryRedis;
  readonly queues: InMemoryQueueRegistry;
  readonly s3: InMemoryS3Service;
}

async function createTestApp(overrides?: {
  readonly nodeEnv?: 'test' | 'production';
  readonly extraEnv?: Record<string, string>;
}): Promise<TestHarness> {
  let baseClockMs = 1_765_600_000_000;
  const redis = createInMemoryRedis({ now: () => baseClockMs });
  const queues = createInMemoryQueueRegistry();
  const s3 = createInMemoryS3Service();

  const nodeEnv = overrides?.nodeEnv ?? 'test';
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: nodeEnv,
    LOG_LEVEL: 'silent',
    DATABASE_URL: 'postgresql://sellox:sellox@localhost:5436/sellox_test',
    REDIS_URL: 'redis://localhost:6382/0',
    JWT_ACCESS_SECRET: ACTIVE_JWT_SECRET,
    JWT_ACCESS_SECRET_PREVIOUS: PREVIOUS_JWT_SECRET,
    JWT_REFRESH_PEPPER: 'refresh-pepper-secret-for-sellox-api-tests-32c!',
    LOCATION_FUZZ_SECRET: 'location-fuzz-secret-for-sellox-api-tests-32ch!',
    OTP_PROVIDER: nodeEnv === 'production' ? 'msg91' : 'console',
    OTP_PROVIDER_API_KEY: 'test-msg91-api-key',
    AI_PROVIDER: 'gemini',
    GEMINI_API_KEY: 'test-gemini-api-key',
    S3_ENDPOINT: 'http://localhost:9020',
    S3_REGION: 'auto',
    S3_BUCKET: 'sellox-media',
    S3_ACCESS_KEY_ID: 'selloxminio',
    S3_SECRET_ACCESS_KEY: 'selloxminiopassword',
    CDN_BASE_URL: 'http://localhost:9020/sellox-media',
    MCP_PUBLIC_BASE_URL: 'http://localhost:4200',
    API_INTERNAL_BASE_URL: 'http://localhost:4100',
    MCP_INTERNAL_SERVICE_TOKEN: `${INTERNAL_TOKEN_PRIMARY},${INTERNAL_TOKEN_SECONDARY}`,
    ...overrides?.extraEnv,
  };

  const app = await buildApp({
    env,
    logger: false,
    redis,
    queues,
    s3,
  });

  // Ensure baseClockMs reference stays alive for InMemoryRedis clock
  baseClockMs += 0;

  return { app, redis, queues, s3 };
}

describe('P0-API-01: Fastify 5 Core Plugins, Security, Rate Limit, Idempotency & Envelopes', () => {
  const openApps: FastifyInstance[] = [];

  afterEach(async () => {
    while (openApps.length > 0) {
      const instance = openApps.pop();
      if (instance) {
        await instance.close();
      }
    }
  });

  it('generates/echoes X-Request-Id, extracts W3C traceparent, negotiates Accept-Language (ml), and sets security headers', async () => {
    const { app } = await createTestApp();
    openApps.push(app);

    app.get('/v1/test-context', async (req) => ({
      data: {
        requestId: req.requestId,
        traceId: req.traceId,
        spanId: req.spanId,
        traceparent: req.traceparent,
        locale: req.locale,
      },
      meta: { requestId: req.requestId },
    }));

    // 1. Default GET /health generates a valid UUID v4 X-Request-Id and Helmet headers
    const healthRes = await app.inject({
      method: 'GET',
      url: '/health',
    });
    expect(healthRes.statusCode).toBe(200);
    const generatedReqId = healthRes.headers['x-request-id'];
    expect(typeof generatedReqId).toBe('string');
    expect(generatedReqId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');
    expect(healthRes.json()).toEqual({
      data: { status: 'ok' },
      meta: { requestId: generatedReqId },
    });

    // 2. Echoes client X-Request-Id, propagates incoming W3C traceId, and resolves Malayalam locale
    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const ctxRes = await app.inject({
      method: 'GET',
      url: '/v1/test-context',
      headers: {
        'x-request-id': 'req_client_01JTESTXYZ',
        traceparent: `00-${incomingTraceId}-00f067aa0ba902b7-01`,
        'accept-language': 'en-US;q=0.7, ml-IN;q=0.9, ml;q=0.8',
      },
    });
    expect(ctxRes.statusCode).toBe(200);
    expect(ctxRes.headers['x-request-id']).toBe('req_client_01JTESTXYZ');
    const ctxBody = ctxRes.json() as {
      data: {
        requestId: string;
        traceId: string;
        spanId: string;
        traceparent: string;
        locale: string;
      };
    };
    expect(ctxBody.data.requestId).toBe('req_client_01JTESTXYZ');
    expect(ctxBody.data.traceId).toBe(incomingTraceId);
    expect(ctxBody.data.spanId).toMatch(/^[0-9a-f]{16}$/);
    expect(ctxBody.data.traceparent).toBe(`00-${incomingTraceId}-${ctxBody.data.spanId}-01`);
    expect(ctxBody.data.locale).toBe('ml');

    // 3. Rejects unsafe X-Request-Id containing whitespace/control characters by generating fresh UUID v4
    const unsafeRes = await app.inject({
      method: 'GET',
      url: '/health',
      headers: {
        'x-request-id': 'bad header with spaces!',
      },
    });
    expect(unsafeRes.statusCode).toBe(200);
    expect(unsafeRes.headers['x-request-id']).not.toBe('bad header with spaces!');
    expect(unsafeRes.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it('verifies JWT authenticate, JWT_ACCESS_SECRET_PREVIOUS key rotation, optionalAuth, requireRole (401/403), and internalServiceAuth', async () => {
    const { app } = await createTestApp();
    openApps.push(app);

    app.get('/v1/protected', { preHandler: [app.authenticate] }, async (req) => ({
      data: { authUser: req.authUser },
      meta: { requestId: req.requestId },
    }));

    app.get('/v1/optional', { preHandler: [app.optionalAuth] }, async (req) => ({
      data: { authUser: req.authUser },
      meta: { requestId: req.requestId },
    }));

    app.get(
      '/v1/admin-only',
      { preHandler: [app.requireRole('MODERATOR', 'ADMIN')] },
      async (req) => ({
        data: { role: req.authUser?.role },
        meta: { requestId: req.requestId },
      }),
    );

    app.post('/internal/mcp/ping', { preHandler: [app.internalServiceAuth] }, async (req) => ({
      data: { ok: true, actorUserId: req.internalActorUserId },
      meta: { requestId: req.requestId },
    }));

    // 1. Unauthenticated call to protected route -> 401 UNAUTHORIZED
    const unauthRes = await app.inject({ method: 'GET', url: '/v1/protected' });
    expect(unauthRes.statusCode).toBe(401);
    const unauthEnv = ApiErrorEnvelopeSchema.parse(unauthRes.json());
    expect(unauthEnv.error.code).toBe('UNAUTHORIZED');

    // 2. Active secret token -> 200 with { userId, role, sessionId }
    const userToken = await app.signAccessToken({
      userId: '11111111-1111-4111-8111-111111111111',
      role: 'USER',
      sessionId: 'sess-active-1',
    });
    const activeRes = await app.inject({
      method: 'GET',
      url: '/v1/protected',
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(activeRes.statusCode).toBe(200);
    expect(activeRes.json().data.authUser).toEqual({
      userId: '11111111-1111-4111-8111-111111111111',
      role: 'USER',
      sessionId: 'sess-active-1',
    });

    // 3. Key rotation: token signed with JWT_ACCESS_SECRET_PREVIOUS succeeds
    const rotatedToken = await signAccessToken(
      {
        userId: '22222222-2222-4222-8222-222222222222',
        role: 'MODERATOR',
        sessionId: 'sess-prev-2',
      },
      { secret: PREVIOUS_JWT_SECRET },
    );
    const rotatedRes = await app.inject({
      method: 'GET',
      url: '/v1/protected',
      headers: { authorization: `Bearer ${rotatedToken}` },
    });
    expect(rotatedRes.statusCode).toBe(200);
    expect(rotatedRes.json().data.authUser).toEqual({
      userId: '22222222-2222-4222-8222-222222222222',
      role: 'MODERATOR',
      sessionId: 'sess-prev-2',
    });

    // 4. Token signed with unknown secret -> 401 UNAUTHORIZED
    const wrongKeyToken = await signAccessToken(
      {
        userId: '22222222-2222-4222-8222-222222222222',
        role: 'USER',
        sessionId: 'sess-wrong',
      },
      { secret: WRONG_JWT_SECRET },
    );
    const wrongKeyRes = await app.inject({
      method: 'GET',
      url: '/v1/protected',
      headers: { authorization: `Bearer ${wrongKeyToken}` },
    });
    expect(wrongKeyRes.statusCode).toBe(401);
    expect(ApiErrorEnvelopeSchema.parse(wrongKeyRes.json()).error.code).toBe('UNAUTHORIZED');

    // 5. Expired token -> 401 TOKEN_EXPIRED
    const pastEpochSec = Math.floor(Date.now() / 1000) - 3600;
    const expiredToken = await signAccessToken(
      {
        userId: '11111111-1111-4111-8111-111111111111',
        role: 'USER',
        sessionId: 'sess-expired',
      },
      {
        secret: ACTIVE_JWT_SECRET,
        nowEpochSec: pastEpochSec,
        expiresInSec: 60,
      },
    );
    const expiredRes = await app.inject({
      method: 'GET',
      url: '/v1/protected',
      headers: { authorization: `Bearer ${expiredToken}` },
    });
    expect(expiredRes.statusCode).toBe(401);
    expect(ApiErrorEnvelopeSchema.parse(expiredRes.json()).error.code).toBe('TOKEN_EXPIRED');

    // 6. optionalAuth: anonymous allowed (null), valid token populates user, expired token -> 401 TOKEN_EXPIRED
    const optAnonRes = await app.inject({ method: 'GET', url: '/v1/optional' });
    expect(optAnonRes.statusCode).toBe(200);
    expect(optAnonRes.json().data.authUser).toBeNull();

    const optAuthRes = await app.inject({
      method: 'GET',
      url: '/v1/optional',
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(optAuthRes.statusCode).toBe(200);
    expect(optAuthRes.json().data.authUser.userId).toBe('11111111-1111-4111-8111-111111111111');

    const optExpiredRes = await app.inject({
      method: 'GET',
      url: '/v1/optional',
      headers: { authorization: `Bearer ${expiredToken}` },
    });
    expect(optExpiredRes.statusCode).toBe(401);
    expect(ApiErrorEnvelopeSchema.parse(optExpiredRes.json()).error.code).toBe('TOKEN_EXPIRED');

    // 7. requireRole: missing token -> 401, USER role -> 403 FORBIDDEN, MODERATOR role -> 200
    const roleUnauth = await app.inject({ method: 'GET', url: '/v1/admin-only' });
    expect(roleUnauth.statusCode).toBe(401);

    const roleForbidden = await app.inject({
      method: 'GET',
      url: '/v1/admin-only',
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(roleForbidden.statusCode).toBe(403);
    expect(ApiErrorEnvelopeSchema.parse(roleForbidden.json()).error.code).toBe('FORBIDDEN');

    const roleAllowed = await app.inject({
      method: 'GET',
      url: '/v1/admin-only',
      headers: { authorization: `Bearer ${rotatedToken}` },
    });
    expect(roleAllowed.statusCode).toBe(200);
    expect(roleAllowed.json().data.role).toBe('MODERATOR');

    // 8. internalServiceAuth: missing/wrong token -> 401, primary & rotated secondary token -> 200
    const internalMissing = await app.inject({ method: 'POST', url: '/internal/mcp/ping' });
    expect(internalMissing.statusCode).toBe(401);

    const internalWrong = await app.inject({
      method: 'POST',
      url: '/internal/mcp/ping',
      headers: { 'x-internal-service-token': 'short-wrong-token' },
    });
    expect(internalWrong.statusCode).toBe(401);

    const internalOk = await app.inject({
      method: 'POST',
      url: '/internal/mcp/ping',
      headers: {
        'x-internal-service-token': INTERNAL_TOKEN_SECONDARY,
        'x-act-as-user-id': '33333333-3333-4333-8333-333333333333',
      },
    });
    expect(internalOk.statusCode).toBe(200);
    expect(internalOk.json().data).toEqual({
      ok: true,
      actorUserId: '33333333-3333-4333-8333-333333333333',
    });
  });

  it('enforces sliding-window Redis rate limits (60 anon / 120 auth default + named buckets) with RateLimit-* and Retry-After headers', async () => {
    const { app, redis } = await createTestApp();
    openApps.push(app);

    app.get('/v1/default-bucket', async (req) => ({
      data: { ok: true },
      meta: { requestId: req.requestId },
    }));

    app.post(
      '/v1/otp-bucket',
      {
        config: {
          rateLimit: {
            bucket: 'RATE_AUTH_OTP',
            limit: 3,
          },
        },
      },
      async (req) => ({
        data: { sent: true },
        meta: { requestId: req.requestId },
      }),
    );

    // 1. Anonymous request on RATE_DEFAULT receives RateLimit-Limit: 60
    const anonRes = await app.inject({
      method: 'GET',
      url: '/v1/default-bucket',
      remoteAddress: '203.0.113.10',
    });
    expect(anonRes.statusCode).toBe(200);
    expect(anonRes.headers['ratelimit-limit']).toBe('60');
    expect(anonRes.headers['ratelimit-remaining']).toBe('59');
    expect(Number(anonRes.headers['ratelimit-reset'])).toBe(60);

    // 2. Authenticated request on RATE_DEFAULT receives RateLimit-Limit: 120
    const authToken = await app.signAccessToken({
      userId: '44444444-4444-4444-8444-444444444444',
      role: 'USER',
      sessionId: 'sess-rl-auth',
    });
    const authRes = await app.inject({
      method: 'GET',
      url: '/v1/default-bucket',
      headers: { authorization: `Bearer ${authToken}` },
      remoteAddress: '203.0.113.10',
    });
    expect(authRes.statusCode).toBe(200);
    expect(authRes.headers['ratelimit-limit']).toBe('120');
    expect(authRes.headers['ratelimit-remaining']).toBe('119');

    // 3. Exhaust RATE_AUTH_OTP (limit = 3 per 15m window) and verify 4th request returns 429 + Retry-After
    for (let i = 1; i <= 3; i += 1) {
      const okOtp = await app.inject({
        method: 'POST',
        url: '/v1/otp-bucket',
        remoteAddress: '203.0.113.55',
      });
      expect(okOtp.statusCode).toBe(200);
      expect(okOtp.headers['ratelimit-limit']).toBe('3');
      expect(okOtp.headers['ratelimit-remaining']).toBe(String(3 - i));
    }

    const throttledRes = await app.inject({
      method: 'POST',
      url: '/v1/otp-bucket',
      headers: { 'accept-language': 'ml' },
      remoteAddress: '203.0.113.55',
    });
    expect(throttledRes.statusCode).toBe(429);
    expect(throttledRes.headers['ratelimit-limit']).toBe('3');
    expect(throttledRes.headers['ratelimit-remaining']).toBe('0');
    expect(Number(throttledRes.headers['retry-after'])).toBeGreaterThan(0);
    expect(throttledRes.headers['retry-after']).toBe(throttledRes.headers['ratelimit-reset']);

    const throttledBody = ApiErrorEnvelopeSchema.parse(throttledRes.json());
    expect(throttledBody.error.code).toBe('RATE_LIMITED');
    expect(throttledBody.error.localizedMessage).toContain('അഭ്യർത്ഥനകൾ');

    // 4. Advancing sliding-window clock past 15 minutes restores quota
    redis.advanceTimeMs(901_000);
    const recoveredRes = await app.inject({
      method: 'POST',
      url: '/v1/otp-bucket',
      remoteAddress: '203.0.113.55',
    });
    expect(recoveredRes.statusCode).toBe(200);
    expect(recoveredRes.headers['ratelimit-remaining']).toBe('2');
  });

  it('enforces Idempotency-Key exact replay, rejects mismatched payload reuse with 409 CONFLICT, and blocks concurrent IN_PROGRESS duplicates', async () => {
    const { app } = await createTestApp();
    openApps.push(app);

    const CreateDraftSchema = z.object({
      title: z.string().min(3),
      priceInr: z.number().int().min(0),
    });

    let executionCount = 0;
    app.withTypeProvider<ZodTypeProvider>().route({
      method: 'POST',
      url: '/v1/test-listings',
      config: {
        idempotency: 'required',
        rateLimit: 'RATE_WRITE',
      },
      preHandler: [app.authenticate],
      schema: {
        body: CreateDraftSchema,
        response: {
          201: apiSuccessSchema(
            z.object({
              id: z.string(),
              title: z.string(),
              priceInr: z.number().int(),
              executionCount: z.number().int(),
            }),
          ),
        },
      },
      handler: async (req, reply) => {
        executionCount += 1;
        return reply.code(201).send({
          data: {
            id: `draft-${executionCount}`,
            title: req.body.title,
            priceInr: req.body.priceInr,
            executionCount,
          },
          meta: { requestId: req.requestId },
        });
      },
    });

    // Deferred route to test concurrent IN_PROGRESS contention
    let releaseBarrier: (() => void) | undefined;
    const barrierPromise = new Promise<void>((resolve) => {
      releaseBarrier = resolve;
    });
    let markEntered: (() => void) | undefined;
    const enteredPromise = new Promise<void>((resolve) => {
      markEntered = resolve;
    });

    app.post(
      '/v1/test-slow-create',
      {
        config: { idempotency: true },
        preHandler: [app.authenticate],
      },
      async (req, reply) => {
        markEntered?.();
        await barrierPromise;
        return reply.code(201).send({
          data: { completed: true },
          meta: { requestId: req.requestId },
        });
      },
    );

    const sellerToken = await app.signAccessToken({
      userId: '55555555-5555-4555-8555-555555555555',
      role: 'USER',
      sessionId: 'sess-idem',
    });

    // 1. Missing required Idempotency-Key -> 400 VALIDATION_ERROR
    const missingKeyRes = await app.inject({
      method: 'POST',
      url: '/v1/test-listings',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { title: 'Honda Activa 6G', priceInr: 58000 },
    });
    expect(missingKeyRes.statusCode).toBe(400);
    expect(ApiErrorEnvelopeSchema.parse(missingKeyRes.json()).error.code).toBe('VALIDATION_ERROR');
    expect(executionCount).toBe(0);

    // 2. First call executes handler and returns 201
    const idemKey = 'idem_01JCREATE0001';
    const firstRes = await app.inject({
      method: 'POST',
      url: '/v1/test-listings',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': idemKey,
      },
      payload: { title: 'Honda Activa 6G', priceInr: 58000 },
    });
    expect(firstRes.statusCode).toBe(201);
    expect(firstRes.headers['x-idempotency-replayed']).toBeUndefined();
    expect(executionCount).toBe(1);
    const firstJson = firstRes.json();

    // 3. Exact retry replays cached 201 response without re-running handler
    const replayRes = await app.inject({
      method: 'POST',
      url: '/v1/test-listings',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': idemKey,
      },
      payload: { title: 'Honda Activa 6G', priceInr: 58000 },
    });
    expect(replayRes.statusCode).toBe(201);
    expect(replayRes.headers['x-idempotency-replayed']).toBe('true');
    expect(replayRes.json()).toEqual(firstJson);
    expect(executionCount).toBe(1);

    // 4. Same Idempotency-Key with modified body -> 409 CONFLICT
    const mismatchRes = await app.inject({
      method: 'POST',
      url: '/v1/test-listings',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': idemKey,
      },
      payload: { title: 'Honda Activa 6G', priceInr: 52000 },
    });
    expect(mismatchRes.statusCode).toBe(409);
    expect(ApiErrorEnvelopeSchema.parse(mismatchRes.json()).error.code).toBe('CONFLICT');
    expect(executionCount).toBe(1);

    // 5. Concurrent duplicate while first request is IN_PROGRESS -> 409 CONFLICT
    const inFlightKey = 'idem_01JINFLIGHT999';
    const firstSlowPromise = app.inject({
      method: 'POST',
      url: '/v1/test-slow-create',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': inFlightKey,
      },
      payload: { step: 1 },
    });

    await enteredPromise;

    const concurrentDupRes = await app.inject({
      method: 'POST',
      url: '/v1/test-slow-create',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': inFlightKey,
      },
      payload: { step: 1 },
    });
    expect(concurrentDupRes.statusCode).toBe(409);
    expect(ApiErrorEnvelopeSchema.parse(concurrentDupRes.json()).error.code).toBe('CONFLICT');

    releaseBarrier?.();
    const firstSlowRes = await firstSlowPromise;
    expect(firstSlowRes.statusCode).toBe(201);
  });

  it('formats Zod 400 VALIDATION_ERROR, duck-typed DomainError, 404 NOT_FOUND, and masks 500 stack traces in production', async () => {
    const { app } = await createTestApp({ nodeEnv: 'production' });
    openApps.push(app);

    app.withTypeProvider<ZodTypeProvider>().route({
      method: 'POST',
      url: '/v1/validate-offer',
      schema: {
        body: z.object({
          amountInr: z.number().int().min(100),
          note: z.string().max(200).optional(),
        }),
      },
      handler: async (req) => ({
        data: { amountInr: req.body.amountInr },
        meta: { requestId: req.requestId },
      }),
    });

    app.post('/v1/domain-error', async () => {
      // Duck-typed DomainError matching @sellox/domain error contract
      const domainErr = Object.assign(new Error('Cannot publish listing without READY photos'), {
        name: 'DomainError',
        code: 'INVALID_STATE_TRANSITION' as const,
        details: [{ field: 'media', issue: 'min_photos', message: 'At least 1 photo is required' }],
      });
      throw domainErr;
    });

    app.get('/v1/crash', async () => {
      throw new Error('FATAL: postgres://secret-password@internal-host:5432 connection failed');
    });

    // 1. Zod validation failure -> 400 VALIDATION_ERROR with field details & Malayalam message
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/v1/validate-offer',
      headers: {
        'x-request-id': 'req_zod_err_01',
        'accept-language': 'ml',
      },
      payload: { amountInr: 10 },
    });
    expect(invalidRes.statusCode).toBe(400);
    expect(invalidRes.headers['x-request-id']).toBe('req_zod_err_01');
    const invalidEnv = ApiErrorEnvelopeSchema.parse(invalidRes.json());
    expect(invalidEnv.error.code).toBe('VALIDATION_ERROR');
    expect(invalidEnv.error.requestId).toBe('req_zod_err_01');
    expect(invalidEnv.error.localizedMessage).toBe('അഭ്യർത്ഥനയിലെ വിവരങ്ങൾ ശരിയല്ല');
    expect(invalidEnv.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'amountInr',
          issue: 'too_small',
        }),
      ]),
    );

    // 2. Duck-typed DomainError -> 409 INVALID_STATE_TRANSITION
    const domainRes = await app.inject({
      method: 'POST',
      url: '/v1/domain-error',
    });
    expect(domainRes.statusCode).toBe(409);
    const domainEnv = ApiErrorEnvelopeSchema.parse(domainRes.json());
    expect(domainEnv.error.code).toBe('INVALID_STATE_TRANSITION');
    expect(domainEnv.error.details).toEqual([
      { field: 'media', issue: 'min_photos', message: 'At least 1 photo is required' },
    ]);

    // 3. Unknown 500 error in production masks internal database error message & stack trace
    const crashRes = await app.inject({
      method: 'GET',
      url: '/v1/crash',
    });
    expect(crashRes.statusCode).toBe(500);
    const rawCrashJson = crashRes.json() as Record<string, unknown>;
    const crashEnv = ApiErrorEnvelopeSchema.parse(rawCrashJson);
    expect(crashEnv.error.code).toBe('INTERNAL_ERROR');
    expect(crashEnv.error.message).toBe('An unexpected internal error occurred');
    expect(JSON.stringify(rawCrashJson)).not.toContain('secret-password');
    expect('stack' in (rawCrashJson.error as Record<string, unknown>)).toBe(false);

    // 4. Unmatched route -> 404 NOT_FOUND canonical envelope
    const notFoundRes = await app.inject({
      method: 'GET',
      url: '/v1/does-not-exist',
      headers: { 'x-request-id': 'req_404_check' },
    });
    expect(notFoundRes.statusCode).toBe(404);
    expect(notFoundRes.headers['x-request-id']).toBe('req_404_check');
    const notFoundEnv = ApiErrorEnvelopeSchema.parse(notFoundRes.json());
    expect(notFoundEnv.error.code).toBe('NOT_FOUND');
    expect(notFoundEnv.error.requestId).toBe('req_404_check');
  });

  it('wires S3 presigner guardrails, lazy BullMQ queue registry, and OpenAPI 3.1 swagger generation', async () => {
    const { app, queues, s3 } = await createTestApp();
    openApps.push(app);

    // 1. S3 presigned upload URL succeeds for valid WebP/JPEG and rejects SVG (415) & oversized images (413)
    const presigned = await app.s3.createPresignedPutUrl({
      key: 'raw/11111111-1111-4111-8111-111111111111/photo1.jpg',
      contentType: 'image/jpeg',
      contentLength: 512_000,
    });
    expect(presigned.bucket).toBe('sellox-media');
    expect(presigned.uploadUrl).toContain('sellox-media/raw/');
    expect(presigned.headers['Content-Type']).toBe('image/jpeg');

    await expect(
      app.s3.createPresignedPutUrl({
        key: 'raw/evil.svg',
        contentType: 'image/svg+xml',
        contentLength: 1024,
      }),
    ).rejects.toMatchObject({
      code: 'UNSUPPORTED_MEDIA_TYPE',
      statusCode: 415,
    } satisfies Partial<ApiHttpError>);

    await expect(
      app.s3.createPresignedPutUrl({
        key: 'raw/huge.jpg',
        contentType: 'image/jpeg',
        contentLength: MEDIA_LIMITS.MAX_IMAGE_BYTES + 1,
      }),
    ).rejects.toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      statusCode: 413,
    } satisfies Partial<ApiHttpError>);

    s3.putFakeObject('raw/photo1.jpg', { contentLength: 512_000, contentType: 'image/jpeg' });
    expect((await app.s3.headObject('raw/photo1.jpg')).exists).toBe(true);
    expect((await app.s3.headObject('raw/missing.jpg')).exists).toBe(false);

    // 2. Lazy queue registry validates job payloads against @sellox/contracts/core schemas
    expect(app.queues.listInitialized()).toEqual([]);
    const job = await app.queues.enqueue(
      QUEUE_NAMES.MEDIA_PROCESS,
      {
        mediaId: '66666666-6666-4666-8666-666666666666',
        listingId: '77777777-7777-4777-8777-777777777777',
        userId: '11111111-1111-4111-8111-111111111111',
        purpose: 'LISTING',
        objectKey: 'raw/11111111-1111-4111-8111-111111111111/photo1.jpg',
        type: 'IMAGE',
      },
      { jobId: 'media:66666666' },
    );
    expect(job.id).toBe('media:66666666');
    expect(queues.getJobs(QUEUE_NAMES.MEDIA_PROCESS)).toHaveLength(1);
    expect(app.queues.listInitialized()).toContain(QUEUE_NAMES.MEDIA_PROCESS);

    // 3. OpenAPI 3.1 document includes registered /health route
    await app.ready();
    const openapiDoc = getOpenApiDocument(app);
    expect(openapiDoc.openapi).toBe('3.1.0');
    const paths = openapiDoc.paths as Record<string, unknown>;
    expect(paths['/health']).toBeDefined();
  });
});
