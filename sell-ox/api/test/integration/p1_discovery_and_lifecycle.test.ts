import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  assertNoLeakedPiiOrLocation,
} from '../../../packages/test-helpers/dist/privacyAsserts.js';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  signAccessToken,
} from '../../src/app.js';

const TVM_TECHNOPARK = { lat: 8.5581, lng: 76.8816 };
const TVM_KAZHAKKOOTTAM = { lat: 8.5681, lng: 76.8731 };
const TVM_BBOX = '76.80,8.45,77.00,8.65';

function makeSuffix(): string {
  return crypto.randomBytes(4).toString('hex');
}

function makeSyntheticPhone(seed: string): string {
  const digits = BigInt(`0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)}`)
    .toString()
    .padStart(10, '0')
    .slice(0, 9);
  return `+919${digits}`;
}

describe('P1-QA-01: Phase 1 discovery, NL parse, compare, market-stats & listing lifecycle (live Postgres + Redis)', () => {
  let app: FastifyInstance;
  let jwtSecret: string;

  const createdUserIds: string[] = [];
  const createdListingIds: string[] = [];
  const createdMediaIds: string[] = [];

  let sellerId = '';
  let sellerToken = '';
  let seededBikeIds: string[] = [];

  beforeAll(async () => {
    app = await buildApp({
      queues: createInMemoryQueueRegistry(),
      s3: createInMemoryS3Service(),
      logger: false,
    });
    await app.ready();
    jwtSecret = app.config.JWT_ACCESS_SECRET;

    const suffix = makeSuffix();
    sellerId = crypto.randomUUID();
    const seller = await app.prisma.user.create({
      data: {
        id: sellerId,
        displayName: `QA01 Seller ${suffix}`,
        phoneE164: makeSyntheticPhone(`qa01-seller-${suffix}`),
        email: `qa01-seller-${suffix}@sellox-test.invalid`,
        role: 'USER',
        status: 'ACTIVE',
        language: 'en',
        preferredModeKey: 'all',
        phoneVerified: true,
      },
      select: { id: true },
    });
    createdUserIds.push(seller.id);

    sellerToken = await signAccessToken(
      {
        userId: seller.id,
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

  it('GET /v1/map/listings returns live viewport results with zero leaked PII or private location', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/v1/map/listings?bbox=${TVM_BBOX}&zoom=14&mode=all`,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveProperty('data');
    expect(body).toHaveProperty('meta.requestId');
    expect(Array.isArray(body.data.pins)).toBe(true);
    expect(Array.isArray(body.data.clusters)).toBe(true);
    expect(body.data.pins.length + body.data.clusters.length).toBeGreaterThan(0);

    assertNoLeakedPiiOrLocation(body, {
      forbidApproximateBoundary: false, // pins may carry hasBoundary boolean only
    });
  });

  it('GET /v1/search returns active seeded listings with zero leaked PII or private location', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/v1/search?mode=motors&lat=${TVM_TECHNOPARK.lat}&lng=${TVM_TECHNOPARK.lng}&radiusKm=25&limit=10`,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThanOrEqual(2);
    expect(body.meta).toHaveProperty('requestId');
    expect(body.meta).toHaveProperty('hasMore');

    seededBikeIds = body.data.slice(0, 3).map((item: { id: string }) => item.id);
    assertNoLeakedPiiOrLocation(body);
  });

  it('POST /v1/search/parse parses "5 cent kazhakootam 40L" cleanly with zero leaked PII', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/v1/search/parse',
      payload: {
        query: '5 cent kazhakootam 40L',
        lang: 'en',
        mode: 'real_estate',
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data).toBeDefined();
    expect(body.data.parsed).toBeDefined();
    expect(body.data.chips).toBeDefined();
    expect(Array.isArray(body.data.chips)).toBe(true);

    const parsed = body.data.parsed;
    expect(parsed.category ?? parsed.mode).toBeDefined();
    if (parsed.priceMax !== undefined && parsed.priceMax !== null) {
      expect(parsed.priceMax).toBe(4_000_000);
    }

    // Check no PII/private location leaked in response envelope.
    // Note: `parsed.location` on `/v1/search/parse` is the canonical parsed locality filter
    // (`NlParsedLocationDtoSchema`), not a private listing coordinate.
    const { location: _parsedLocalityFilter, ...parsedWithoutLocalityFilter } = body.data.parsed;
    assertNoLeakedPiiOrLocation({
      ...body,
      data: {
        ...body.data,
        parsed: parsedWithoutLocalityFilter,
      },
    });
  });

  it('GET /v1/listings/compare compares seeded active listings with zero leaked PII or private location', async () => {
    expect(seededBikeIds.length).toBeGreaterThanOrEqual(2);
    const idsParam = seededBikeIds.slice(0, 2).join(',');

    const res = await app.inject({
      method: 'GET',
      url: `/v1/listings/compare?ids=${encodeURIComponent(idsParam)}`,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body.data.listings)).toBe(true);
    expect(body.data.listings.length).toBe(2);

    assertNoLeakedPiiOrLocation(body);
  });

  it('GET /v1/intel/market-stats?mode=real_estate&category=real_estate.land returns baseline stats cleanly', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/v1/intel/market-stats?mode=real_estate&category=real_estate.land',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data).toBeDefined();
    expect(body.data.categoryKey).toBe('real_estate.land');
    expect(typeof body.data.count).toBe('number');
    expect(typeof body.data.insufficientSample).toBe('boolean');

    assertNoLeakedPiiOrLocation(body);
  });

  it('completes draft -> publish -> pause -> renew -> mark-sold lifecycle and never leaks exact location or PII', async () => {
    const suffix = makeSuffix();

    // 1. Create DRAFT listing
    const createRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: {
        authorization: `Bearer ${sellerToken}`,
        'idempotency-key': `qa01-create-${suffix}`,
      },
      payload: {
        categoryKey: 'motors.bike',
        listingType: 'SALE',
        title: `QA01 Test Honda Activa ${suffix}`,
        description: 'Synthetic lifecycle test bike in Kazhakkoottam.',
        priceInr: 55000,
        negotiable: true,
        condition: 'GOOD',
        attributes: {
          brand: 'Honda',
          model: 'Activa 6G',
          year: 2022,
          km_driven: 12000,
          fuel: 'petrol',
          transmission: 'automatic',
          owners: 1,
          engine_cc: 110,
        },
        location: TVM_KAZHAKKOOTTAM,
        locationPrecision: 'APPROXIMATE',
      },
    });

    expect(createRes.statusCode).toBe(201);
    const created = createRes.json().data;
    expect(created.id).toBeTruthy();
    expect(created.status).toBe('DRAFT');
    createdListingIds.push(created.id);

    // 2. Attach 1 READY photo directly in DB (simulating completed media.process worker)
    const mediaId = crypto.randomUUID();
    await app.prisma.listingMedia.create({
      data: {
        id: mediaId,
        listingId: created.id,
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        objectKeyRaw: `test/qa01/${mediaId}.jpg`,
        urlThumb: `http://localhost:9020/sellox-media/test/qa01/${mediaId}_320.webp`,
        urlCard: `http://localhost:9020/sellox-media/test/qa01/${mediaId}_720.webp`,
        urlFull: `http://localhost:9020/sellox-media/test/qa01/${mediaId}_1440.webp`,
        mimeType: 'image/jpeg',
        sizeBytes: 123456,
        width: 1280,
        height: 960,
        takenInApp: true,
      },
    });
    createdMediaIds.push(mediaId);

    // 3. Publish DRAFT -> ACTIVE
    const publishRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${created.id}/publish`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { acceptWarnings: true },
    });
    expect(publishRes.statusCode).toBe(200);
    expect(publishRes.json().data.status).toBe('ACTIVE');

    // 4. Public GET /v1/listings/:id must not leak PII or exact APPROXIMATE coordinate
    const detailRes = await app.inject({
      method: 'GET',
      url: `/v1/listings/${created.id}`,
    });
    expect(detailRes.statusCode).toBe(200);
    const detailBody = detailRes.json();
    expect(detailBody.data.status).toBe('ACTIVE');
    assertNoLeakedPiiOrLocation(detailBody, {
      precision: 'APPROXIMATE',
      knownExactCoords: TVM_KAZHAKKOOTTAM,
      minFuzzDistanceMeters: 200,
    });

    // 5. Pause ACTIVE -> PAUSED
    const pauseRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${created.id}/pause`,
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(pauseRes.statusCode).toBe(200);
    expect(pauseRes.json().data.status).toBe('PAUSED');

    // 6. Renew PAUSED -> ACTIVE (or verify exact domain transition behavior)
    const renewRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${created.id}/renew`,
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(renewRes.statusCode).toBe(200);
    expect(renewRes.json().data.status).toBe('ACTIVE');

    // 7. Mark Sold ACTIVE -> SOLD
    const soldRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${created.id}/mark-sold`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { channel: 'EXTERNAL' },
    });
    expect(soldRes.statusCode).toBe(200);
    expect(soldRes.json().data.status).toBe('SOLD');
  });
});
