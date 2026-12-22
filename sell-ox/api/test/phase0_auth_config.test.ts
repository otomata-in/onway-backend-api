import crypto from 'node:crypto';
import { PrismaClient } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import Redis from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  buildApp,
  createMockGoogleTokenVerifier,
  type DispatchedOtpRecord,
} from '../src/app.js';

/**
 * P0-QA-02 — Phase 0 Exit Gate (G0) API Auth & Config Integration Suite
 * Spec refs: docs/12_TESTING_QA_STRATEGY.md §5.2 (RC-03), docs/01_PRODUCT_REQUIREMENTS.md §13.1
 *
 * Uses `buildApp` against the live local Postgres (5436) and live Redis (6382).
 * Uses unique synthetic phone numbers and Google subjects and cleans up created DB rows
 * and Redis rate-limit keys in `afterAll` without disturbing seeded data.
 */
const DB_URL =
  process.env.DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';
const REDIS_URL = process.env.REDIS_URL ?? 'redis://127.0.0.1:6382/0';

const createdUserIds = new Set<string>();
const createdPhones = new Set<string>();
const createdChallengeIds = new Set<string>();

function randomIndianPhone(): string {
  const suffix = String(crypto.randomInt(100000000, 999999999));
  const phone = `+919${suffix}`;
  createdPhones.add(phone);
  return phone;
}

describe('Phase 0 Auth & Config Integration (live Postgres + Redis)', () => {
  let prisma: PrismaClient;
  let redis: Redis;
  let app: FastifyInstance;
  const dispatchedOtps = new Map<string, DispatchedOtpRecord>();
  const mockGoogle = createMockGoogleTokenVerifier();

  beforeAll(async () => {
    prisma = new PrismaClient({ datasourceUrl: DB_URL });
    await prisma.$connect();

    redis = new Redis(REDIS_URL, { maxRetriesPerRequest: 2 });
    await redis.ping();

    mockGoogle.registerToken('valid-google-qa-token-001', {
      sub: 'google-sub-qa-p0-001',
      email: 'qa.p0.google@sellox.test',
      emailVerified: true,
      name: 'QA Google User',
      picture: 'https://example.com/avatar.png',
    });

    app = await buildApp({
      prisma,
      closeDbOnShutdown: false,
      redis: redis as unknown as Parameters<typeof buildApp>[0]['redis'],
      closeRedisOnShutdown: false,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: DB_URL,
        REDIS_URL,
        OTP_PROVIDER: 'console',
        OTP_BYPASS_TEST_CODE: '',
      },
      auth: {
        onConsoleOtpDispatch: (record) => {
          dispatchedOtps.set(record.challengeId, record);
        },
        googleVerifier: mockGoogle,
      },
      rateLimit: {
        // Keep rate limits disabled so tests focus on auth/config semantics against live Redis
        enabled: false,
      },
    });
    await app.ready();
  });

  afterAll(async () => {
    try {
      if (createdUserIds.size > 0) {
        const ids = [...createdUserIds];
        await prisma.notification.deleteMany({ where: { userId: { in: ids } } });
        await prisma.refreshToken.deleteMany({ where: { userId: { in: ids } } });
        await prisma.authIdentity.deleteMany({ where: { userId: { in: ids } } });
        await prisma.verification.deleteMany({ where: { userId: { in: ids } } });
        await prisma.user.deleteMany({ where: { id: { in: ids } } });
      }
      if (createdChallengeIds.size > 0) {
        await prisma.otpChallenge.deleteMany({
          where: { id: { in: [...createdChallengeIds] } },
        });
      }
      if (createdPhones.size > 0) {
        await prisma.otpChallenge.deleteMany({
          where: { phoneE164: { in: [...createdPhones] } },
        });
      }
    } finally {
      if (app) await app.close();
      if (redis) await redis.quit();
      if (prisma) await prisma.$disconnect();
    }
  });

  it('locks OTP challenge after 5 failed verification attempts', async () => {
    const phone = randomIndianPhone();
    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone, purpose: 'LOGIN', language: 'en' },
    });
    expect(reqRes.statusCode).toBe(200);
    const reqBody = reqRes.json() as { data: { challengeId: string } };
    const challengeId = reqBody.data.challengeId;
    createdChallengeIds.add(challengeId);

    const dispatched = dispatchedOtps.get(challengeId);
    expect(dispatched).toBeDefined();
    const wrongCode = dispatched!.code === '000000' ? '111111' : '000000';

    // Attempts 1..4 should fail with OTP_INVALID (400/401)
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await app.inject({
        method: 'POST',
        url: '/v1/auth/otp/verify',
        payload: { challengeId, otp: wrongCode },
      });
      expect(res.statusCode).toBeGreaterThanOrEqual(400);
      expect(res.statusCode).toBeLessThan(500);
      const errBody = res.json() as { error: { code: string } };
      expect(errBody.error.code).toBe('OTP_INVALID');
    }

    // Attempt 5 exhausts maxAttempts (5) and locks the challenge
    const fifthRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId, otp: wrongCode },
    });
    expect(fifthRes.statusCode).toBeGreaterThanOrEqual(400);
    expect(fifthRes.statusCode).toBeLessThan(500);
    const fifthErr = fifthRes.json() as { error: { code: string } };
    expect(['OTP_INVALID', 'OTP_TOO_MANY_ATTEMPTS']).toContain(fifthErr.error.code);

    // A 6th attempt using the REAL OTP code must now be rejected because the challenge is locked
    const afterLockRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId, otp: dispatched!.code },
    });
    expect(afterLockRes.statusCode).toBeGreaterThanOrEqual(400);
    expect(afterLockRes.statusCode).toBeLessThan(500);
    const afterLockErr = afterLockRes.json() as { error: { code: string } };
    expect(['OTP_TOO_MANY_ATTEMPTS', 'OTP_INVALID']).toContain(afterLockErr.error.code);

    const dbChallenge = await prisma.otpChallenge.findUnique({ where: { id: challengeId } });
    expect(dbChallenge?.attempts).toBe(5);
    expect(dbChallenge?.consumedAt).toBeNull();
  });

  it('validates Google ID token gate via mock verifier (valid succeeds, invalid returns 401)', async () => {
    const badRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/google',
      payload: { idToken: 'invalid-google-token' },
    });
    expect(badRes.statusCode).toBe(401);
    expect((badRes.json() as { error: { code: string } }).error.code).toBe('UNAUTHORIZED');

    const okRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/google',
      payload: { idToken: 'valid-google-qa-token-001', language: 'en' },
    });
    expect(okRes.statusCode).toBe(200);
    const body = okRes.json() as {
      data: {
        accessToken: string;
        refreshToken: string;
        user: { id: string; phoneMasked: string | null; verifications: string[] };
      };
    };
    createdUserIds.add(body.data.user.id);
    expect(body.data.accessToken).toBeTruthy();
    expect(body.data.refreshToken).toBeTruthy();
    expect(body.data.user.phoneMasked).toBeNull();
    expect(body.data.user.verifications).not.toContain('PHONE');
  });

  it('RC-03: refresh-token reuse revokes the entire token family', async () => {
    const phone = randomIndianPhone();
    const reqRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/request',
      payload: { phone, purpose: 'LOGIN', language: 'en' },
    });
    expect(reqRes.statusCode).toBe(200);
    const { challengeId } = (reqRes.json() as { data: { challengeId: string } }).data;
    createdChallengeIds.add(challengeId);

    const code = dispatchedOtps.get(challengeId)!.code;
    const verifyRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/otp/verify',
      payload: { challengeId, otp: code },
    });
    expect(verifyRes.statusCode).toBe(200);
    const session = (
      verifyRes.json() as {
        data: { refreshToken: string; user: { id: string } };
      }
    ).data;
    createdUserIds.add(session.user.id);

    const rt0 = session.refreshToken;

    // Legitimate rotation: RT0 -> RT1
    const rotRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: rt0 },
    });
    expect(rotRes.statusCode).toBe(200);
    const rt1 = (rotRes.json() as { data: { refreshToken: string } }).data.refreshToken;
    expect(rt1).not.toBe(rt0);

    // Theft replay: re-use RT0 -> must return 401 and revoke entire family including RT1
    const replayRes = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: rt0 },
    });
    expect(replayRes.statusCode).toBe(401);
    expect((replayRes.json() as { error: { code: string } }).error.code).toBe('UNAUTHORIZED');

    // Subsequent attempt using RT1 must now also fail with 401
    const rt1Res = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      payload: { refreshToken: rt1 },
    });
    expect(rt1Res.statusCode).toBe(401);

    // Verify DB state: all tokens for this user are revoked
    const tokens = await prisma.refreshToken.findMany({
      where: { userId: session.user.id },
    });
    expect(tokens.length).toBeGreaterThanOrEqual(2);
    for (const t of tokens) {
      expect(t.revokedAt).not.toBeNull();
    }
    expect(tokens.some((t) => t.revokeReason === 'REUSE_DETECTED')).toBe(true);
  });

  it('serves /v1/modes with weak ETag and responds 304 on If-None-Match', async () => {
    const res1 = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: { 'accept-language': 'en' },
    });
    expect(res1.statusCode).toBe(200);
    const etag = res1.headers.etag;
    expect(typeof etag).toBe('string');
    expect(etag!.startsWith('W/')).toBe(true);

    const body = res1.json() as { data: Array<{ key: string; enabled: boolean }> };
    const enabledKeys = body.data.filter((m) => m.enabled).map((m) => m.key);
    expect(enabledKeys).toEqual(
      expect.arrayContaining([
        'all',
        'real_estate',
        'motors',
        'gadgets',
        'appliances',
        'furniture',
      ]),
    );

    const res304 = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: { 'accept-language': 'en', 'if-none-match': etag! },
    });
    expect(res304.statusCode).toBe(304);
  });

  it('serves /v1/categories/:key/schema with ETag/304 and 404 for unknown key', async () => {
    const res1 = await app.inject({
      method: 'GET',
      url: '/v1/categories/real_estate.land/schema',
    });
    expect(res1.statusCode).toBe(200);
    const etag = res1.headers.etag;
    expect(typeof etag).toBe('string');
    const body = res1.json() as {
      data: { categoryKey: string; fields: unknown[] };
    };
    expect(body.data.categoryKey).toBe('real_estate.land');
    expect(body.data.fields.length).toBeGreaterThan(0);

    const res304 = await app.inject({
      method: 'GET',
      url: '/v1/categories/real_estate.land/schema',
      headers: { 'if-none-match': etag! },
    });
    expect(res304.statusCode).toBe(304);

    const res404 = await app.inject({
      method: 'GET',
      url: '/v1/categories/nonexistent.category/schema',
    });
    expect(res404.statusCode).toBe(404);
    expect((res404.json() as { error: { code: string } }).error.code).toBe('NOT_FOUND');
  });
});
