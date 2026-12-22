import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  generateOpaqueRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from '../../src/app.js';

const TVM_KAZHAKKOOTTAM = { lat: 8.5681, lng: 76.8731 };

function makeSuffix(): string {
  return crypto.randomBytes(4).toString('hex');
}

function makeSyntheticPhone(seed: string): string {
  const digits = BigInt(`0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)}`)
    .toString()
    .padStart(10, '0')
    .slice(0, 9);
  return `+918${digits}`;
}

describe('P1-QA-02: Concurrency races (RC-03, RC-05) & parallel Idempotency-Key guarantees', () => {
  let app: FastifyInstance;
  let jwtSecret: string;
  let refreshPepper: string;

  const createdUserIds: string[] = [];
  const createdListingIds: string[] = [];
  const createdMediaIds: string[] = [];
  const createdFamilyIds: string[] = [];

  let userId = '';
  let userToken = '';

  beforeAll(async () => {
    app = await buildApp({
      queues: createInMemoryQueueRegistry(),
      s3: createInMemoryS3Service(),
      logger: false,
    });
    await app.ready();
    jwtSecret = app.config.JWT_ACCESS_SECRET;
    refreshPepper = app.config.JWT_REFRESH_PEPPER;

    const suffix = makeSuffix();
    userId = crypto.randomUUID();
    await app.prisma.user.create({
      data: {
        id: userId,
        displayName: `QA02 Race User ${suffix}`,
        phoneE164: makeSyntheticPhone(`qa02-user-${suffix}`),
        email: `qa02-user-${suffix}@sellox-test.invalid`,
        role: 'USER',
        status: 'ACTIVE',
        language: 'en',
        preferredModeKey: 'all',
        phoneVerified: true,
      },
    });
    createdUserIds.push(userId);

    userToken = await signAccessToken(
      {
        userId,
        role: 'USER',
        sessionId: crypto.randomUUID(),
        lang: 'en',
      },
      { secret: jwtSecret },
    );
  });

  afterAll(async () => {
    if (!app) return;
    try {
      if (createdFamilyIds.length > 0) {
        await app.prisma.refreshToken.deleteMany({
          where: { familyId: { in: createdFamilyIds } },
        });
      }
      if (createdListingIds.length > 0) {
        await app.prisma.listingPriceHistory.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listingMedia.deleteMany({
          where: {
            OR: [
              { id: { in: createdMediaIds } },
              { listingId: { in: createdListingIds } },
            ],
          },
        });
        await app.prisma.listing.deleteMany({
          where: { id: { in: createdListingIds } },
        });
      }
      if (createdUserIds.length > 0) {
        await app.prisma.refreshToken.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await app.prisma.notification.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await app.prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await app.close();
    }
  });

  it('RC-03: concurrent refresh-token replay of RT0 revokes the entire token familyId', async () => {
    const familyId = crypto.randomUUID();
    createdFamilyIds.push(familyId);

    const rt0Raw = generateOpaqueRefreshToken();
    const rt0Hash = hashRefreshToken(refreshPepper, rt0Raw);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await app.prisma.refreshToken.create({
      data: {
        id: crypto.randomUUID(),
        userId,
        familyId,
        tokenHash: rt0Hash,
        expiresAt,
      },
    });

    const rc03Ip = `10.200.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250) + 1}`;
    // Step 1: legitimate rotation RT0 -> RT1
    const firstRefresh = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      remoteAddress: rc03Ip,
      payload: { refreshToken: rt0Raw },
    });
    expect(firstRefresh.statusCode).toBe(200);
    const rt1Raw = firstRefresh.json().data.refreshToken as string;
    expect(rt1Raw).toBeTruthy();
    expect(rt1Raw).not.toBe(rt0Raw);

    // Step 2: race attacker replay of RT0 against legitimate client using RT1
    const [replaySettled, validSettled] = await Promise.allSettled([
      app.inject({
        method: 'POST',
        url: '/v1/auth/refresh',
        remoteAddress: rc03Ip,
        payload: { refreshToken: rt0Raw },
      }),
      app.inject({
        method: 'POST',
        url: '/v1/auth/refresh',
        remoteAddress: rc03Ip,
        payload: { refreshToken: rt1Raw },
      }),
    ]);

    expect(replaySettled.status).toBe('fulfilled');
    expect(validSettled.status).toBe('fulfilled');
    if (replaySettled.status !== 'fulfilled' || validSettled.status !== 'fulfilled') {
      throw new Error('Unexpected rejection during RC-03 refresh race');
    }

    // Replayed RT0 must ALWAYS be rejected with 401 UNAUTHORIZED
    expect(replaySettled.value.statusCode).toBe(401);
    expect(replaySettled.value.json().error.code).toBe('UNAUTHORIZED');

    // Verify DB invariant: ALL tokens in the family are revoked after reuse detection
    const familyTokens = await app.prisma.refreshToken.findMany({
      where: { familyId },
      select: { id: true, revokedAt: true, revokeReason: true },
    });
    expect(familyTokens.length).toBeGreaterThanOrEqual(2);
    for (const row of familyTokens) {
      expect(row.revokedAt).not.toBeNull();
    }

    // Subsequent use of RT1 MUST fail with 401 UNAUTHORIZED
    const afterReplayRt1 = await app.inject({
      method: 'POST',
      url: '/v1/auth/refresh',
      remoteAddress: rc03Ip,
      payload: { refreshToken: rt1Raw },
    });
    expect(afterReplayRt1.statusCode).toBe(401);
    expect(afterReplayRt1.json().error.code).toBe('UNAUTHORIZED');
  });

  it('RC-05: concurrent last-READY-photo DELETE vs listing publish strictly serializes (never ACTIVE with 0 photos)', async () => {
    const suffix = makeSuffix();

    const draftRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: {
        authorization: `Bearer ${userToken}`,
        'idempotency-key': `qa02-rc05-${suffix}`,
      },
      payload: {
        categoryKey: 'motors.bike',
        listingType: 'SALE',
        title: `QA02 RC05 Bike ${suffix}`,
        description: 'Concurrency race test for last READY photo vs publish.',
        priceInr: 62000,
        condition: 'GOOD',
        attributes: {
          brand: 'Yamaha',
          model: 'FZ',
          year: 2021,
          km_driven: 18000,
          fuel: 'petrol',
          transmission: 'manual',
          owners: 1,
          engine_cc: 149,
        },
        location: TVM_KAZHAKKOOTTAM,
        locationPrecision: 'APPROXIMATE',
      },
    });
    expect(draftRes.statusCode).toBe(201);
    const listingId = draftRes.json().data.id as string;
    createdListingIds.push(listingId);

    // Attach exactly 1 READY photo
    const mediaId = crypto.randomUUID();
    await app.prisma.listingMedia.create({
      data: {
        id: mediaId,
        listingId,
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        objectKeyRaw: `test/qa02/${mediaId}.jpg`,
        urlThumb: `http://localhost:9020/sellox-media/test/qa02/${mediaId}_320.webp`,
        urlCard: `http://localhost:9020/sellox-media/test/qa02/${mediaId}_720.webp`,
        urlFull: `http://localhost:9020/sellox-media/test/qa02/${mediaId}_1440.webp`,
        mimeType: 'image/jpeg',
        sizeBytes: 98765,
        width: 1024,
        height: 768,
        takenInApp: true,
      },
    });
    createdMediaIds.push(mediaId);

    // Fire DELETE /v1/media/:id and POST /v1/listings/:id/publish concurrently
    const [deleteSettled, publishSettled] = await Promise.allSettled([
      app.inject({
        method: 'DELETE',
        url: `/v1/media/${mediaId}`,
        headers: { authorization: `Bearer ${userToken}` },
      }),
      app.inject({
        method: 'POST',
        url: `/v1/listings/${listingId}/publish`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: { acceptWarnings: true },
      }),
    ]);

    expect(deleteSettled.status).toBe('fulfilled');
    expect(publishSettled.status).toBe('fulfilled');
    if (deleteSettled.status !== 'fulfilled' || publishSettled.status !== 'fulfilled') {
      throw new Error('Unexpected rejection during RC-05 race');
    }

    const dbListing = await app.prisma.listing.findUnique({
      where: { id: listingId },
      select: { status: true },
    });
    const readyCount = await app.prisma.listingMedia.count({
      where: { listingId, status: 'READY' },
    });

    // Core invariant: NEVER leave an ACTIVE listing with 0 READY photos
    if (dbListing?.status === 'ACTIVE') {
      expect(readyCount).toBe(1);
      expect(publishSettled.value.statusCode).toBe(200);
      expect(deleteSettled.value.statusCode).toBe(409);
      expect(deleteSettled.value.json().error.code).toBe('INVALID_STATE_TRANSITION');
    } else {
      expect(dbListing?.status).toBe('DRAFT');
      expect(readyCount).toBe(0);
      expect(deleteSettled.value.statusCode).toBe(200);
      expect(publishSettled.value.statusCode).toBe(409);
    }
  });

  it('parallel identical Idempotency-Key creates exactly one row, replays cleanly, and rejects mismatched payload with 409 CONFLICT', async () => {
    const suffix = makeSuffix();
    const idempKey = `qa02-idemp-${suffix}`;
    const payload = {
      categoryKey: 'motors.bike',
      listingType: 'SALE',
      title: `QA02 Idemp Bike ${suffix}`,
      description: 'Testing parallel idempotency key locking and replay.',
      priceInr: 48000,
      condition: 'GOOD',
      attributes: {
        brand: 'Honda',
        model: 'Activa',
        year: 2021,
        km_driven: 15000,
        fuel: 'petrol',
        transmission: 'automatic',
        owners: 1,
        engine_cc: 110,
      },
      location: TVM_KAZHAKKOOTTAM,
      locationPrecision: 'APPROXIMATE',
    };

    const settled = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        app.inject({
          method: 'POST',
          url: '/v1/listings',
          headers: {
            authorization: `Bearer ${userToken}`,
            'idempotency-key': idempKey,
          },
          payload,
        }),
      ),
    );

    const responses = settled.map((s) => {
      expect(s.status).toBe('fulfilled');
      if (s.status !== 'fulfilled') throw new Error('unexpected reject');
      return s.value;
    });

    const createdResponses = responses.filter((r) => r.statusCode === 201);
    const conflictResponses = responses.filter((r) => r.statusCode === 409);

    expect(createdResponses.length).toBeGreaterThanOrEqual(1);
    expect(createdResponses.length + conflictResponses.length).toBe(5);
    for (const c of conflictResponses) {
      expect(c.json().error.code).toBe('CONFLICT');
    }

    const winnerId = createdResponses[0]!.json().data.id as string;
    createdListingIds.push(winnerId);
    for (const r of createdResponses) {
      expect(r.json().data.id).toBe(winnerId);
    }

    // Verify strictly 1 row was persisted in Postgres
    const count = await app.prisma.listing.count({
      where: {
        sellerId: userId,
        title: payload.title,
      },
    });
    expect(count).toBe(1);

    // Sequential replay with identical payload returns cached 201 + X-Idempotency-Replayed: true
    const replayRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: {
        authorization: `Bearer ${userToken}`,
        'idempotency-key': idempKey,
      },
      payload,
    });
    expect(replayRes.statusCode).toBe(201);
    expect(replayRes.headers['x-idempotency-replayed']).toBe('true');
    expect(replayRes.json().data.id).toBe(winnerId);

    // Same Idempotency-Key with DIFFERENT payload MUST return 409 CONFLICT
    const mismatchRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: {
        authorization: `Bearer ${userToken}`,
        'idempotency-key': idempKey,
      },
      payload: {
        ...payload,
        priceInr: 29999,
      },
    });
    expect(mismatchRes.statusCode).toBe(409);
    expect(mismatchRes.json().error.code).toBe('CONFLICT');
  });
});
