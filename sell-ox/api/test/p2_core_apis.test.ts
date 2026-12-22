import type { PrismaClient } from '@sellox/db';
import type { OfferService } from '@sellox/domain';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import maskedCallRoutes, { MockMaskedCallProvider } from '../src/modules/conversations/maskedCall.js';
import priceEstimateRoutes from '../src/modules/intel/priceEstimate.js';
import priceTrendRoutes from '../src/modules/intel/priceTrend.js';
import listingPriceInsightRoutes from '../src/modules/listings/priceInsight.js';
import heatmapRoutes from '../src/modules/map/heatmap.js';
import {
  MAX_VIDEOS_PER_LISTING,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SEC,
  validateVideoUploadPolicy,
} from '../src/modules/media/videoPolicy.js';
import offersRoutes from '../src/modules/offers/routes.js';
import questionsRoutes from '../src/modules/questions/routes.js';
import savedSearchPolygonRoutes, {
  validateSavedSearchPolygon,
} from '../src/modules/saved-searches/polygon.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const BUYER_ID = '11111111-1111-4111-8111-111111111111';
const SELLER_ID = '22222222-2222-4222-8222-222222222222';
const OUTSIDER_ID = '33333333-3333-4333-8333-333333333333';
const LISTING_ID = '44444444-4444-4444-8444-444444444444';
const CONV_ID = '55555555-5555-4555-8555-555555555555';
const OFFER_ID = '66666666-6666-4666-8666-666666666666';
const COUNTER_ID = '77777777-7777-4777-8777-777777777777';
const QUESTION_ID = '88888888-8888-4888-8888-888888888888';
const FIXED_NOW = new Date('2026-12-22T15:00:00.000Z');
const EXPIRES_AT = new Date('2026-12-24T15:00:00.000Z');

async function makeToken(userId: string): Promise<string> {
  return signAccessToken(
    { userId, role: 'USER', sessionId: 'sess-p2' },
    { secret: JWT_SECRET, expiresInSec: 900 },
  );
}

async function createTestApp(
  prismaMock: Partial<PrismaClient>,
  registerFn: (app: FastifyInstance) => Promise<void>,
): Promise<FastifyInstance> {
  const app = await buildApp({
    prisma: prismaMock as PrismaClient,
    redis: createInMemoryRedis(),
    s3: createInMemoryS3Service(),
    queues: createInMemoryQueueRegistry(),
    env: { ...process.env, JWT_ACCESS_SECRET: JWT_SECRET },
    disableDefaultRoutes: true,
    logger: false,
  });
  await app.register(registerFn);
  await app.ready();
  return app;
}

describe('P2-API-01: Offers & Masked Calls', () => {
  const baseSnapshot = {
    id: OFFER_ID,
    listingId: LISTING_ID,
    conversationId: CONV_ID,
    buyerId: BUYER_ID,
    sellerId: SELLER_ID,
    proposerId: BUYER_ID,
    parentOfferId: null,
    amountInr: 45000,
    exchangeNote: null,
    status: 'PENDING' as const,
    round: 1,
    expiresAt: EXPIRES_AT,
    respondedAt: null,
    version: 1,
  };

  function makeOfferServiceMock(): OfferService {
    return {
      submitOffer: vi.fn(async () => ({
        offer: baseSnapshot,
        events: [],
        effects: [],
      })),
      acceptOffer: vi.fn(async () => ({
        offer: { ...baseSnapshot, status: 'ACCEPTED' as const, respondedAt: FIXED_NOW },
        listingReserved: true,
        cancelledCompetingOffers: 0,
        events: [],
        effects: [],
      })),
      declineOffer: vi.fn(async () => ({
        offer: { ...baseSnapshot, status: 'DECLINED' as const, respondedAt: FIXED_NOW },
        events: [],
        effects: [],
      })),
      counterOffer: vi.fn(async () => ({
        offer: { ...baseSnapshot, status: 'COUNTERED' as const, respondedAt: FIXED_NOW },
        counterOffer: {
          ...baseSnapshot,
          id: COUNTER_ID,
          proposerId: SELLER_ID,
          parentOfferId: OFFER_ID,
          amountInr: 48000,
          round: 2,
        },
        events: [],
        effects: [],
      })),
      withdrawOffer: vi.fn(async () => ({
        offer: { ...baseSnapshot, status: 'WITHDRAWN' as const, respondedAt: FIXED_NOW },
        events: [],
        effects: [],
      })),
      expireOffer: vi.fn(async () => ({
        offer: { ...baseSnapshot, status: 'EXPIRED' as const },
        events: [],
        effects: [],
      })),
    } as unknown as OfferService;
  }

  it('requires auth and enforces participant guard for offers', async () => {
    const prisma = {
      conversation: {
        findUnique: vi.fn(async () => ({
          id: CONV_ID,
          listingId: LISTING_ID,
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          dealStage: 'ENQUIRY',
        })),
      },
      offer: {
        findMany: vi.fn(async () => [
          {
            id: OFFER_ID,
            conversationId: CONV_ID,
            senderId: BUYER_ID,
            amountInr: 45000,
            note: 'Cash pickup',
            exchangeText: null,
            status: 'PENDING',
            counterOfId: null,
            expiresAt: EXPIRES_AT,
            createdAt: FIXED_NOW,
            respondedAt: null,
          },
        ]),
        update: vi.fn(async () => ({})),
      },
    };
    const offerService = makeOfferServiceMock();
    const app = await createTestApp(prisma, async (instance) => {
      await instance.register(offersRoutes, { offerService, now: () => FIXED_NOW });
    });

    try {
      const unauth = await app.inject({
        method: 'GET',
        url: `/v1/conversations/${CONV_ID}/offers`,
      });
      expect(unauth.statusCode).toBe(401);

      const outsiderToken = await makeToken(OUTSIDER_ID);
      const forbidden = await app.inject({
        method: 'GET',
        url: `/v1/conversations/${CONV_ID}/offers`,
        headers: { authorization: `Bearer ${outsiderToken}` },
      });
      expect(forbidden.statusCode).toBe(403);

      const buyerToken = await makeToken(BUYER_ID);
      const createRes = await app.inject({
        method: 'POST',
        url: `/v1/conversations/${CONV_ID}/offers`,
        headers: {
          authorization: `Bearer ${buyerToken}`,
          'idempotency-key': 'offer-create-1',
        },
        payload: { amountInr: 45000, note: 'Cash pickup' },
      });
      expect(createRes.statusCode).toBe(201);
      expect(createRes.json().data.offer.amountInr).toBe(45000);
      expect(createRes.json().data.offer.status).toBe('PENDING');

      const sellerToken = await makeToken(SELLER_ID);
      const counterRes = await app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_ID}/counter`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'offer-counter-1',
        },
        payload: { amountInr: 48000 },
      });
      expect(counterRes.statusCode).toBe(201);
      expect(counterRes.json().data.offer.id).toBe(COUNTER_ID);

      const acceptRes = await app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_ID}/accept`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'offer-accept-1',
        },
        payload: {},
      });
      expect(acceptRes.statusCode).toBe(200);
      expect(acceptRes.json().data.offer.status).toBe('ACCEPTED');

      const declineRes = await app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_ID}/decline`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'offer-decline-1',
        },
        payload: {},
      });
      expect(declineRes.statusCode).toBe(200);
      expect(declineRes.json().data.offer.status).toBe('DECLINED');

      const withdrawRes = await app.inject({
        method: 'POST',
        url: `/v1/offers/${OFFER_ID}/withdraw`,
        headers: {
          authorization: `Bearer ${buyerToken}`,
          'idempotency-key': 'offer-withdraw-1',
        },
        payload: {},
      });
      expect(withdrawRes.statusCode).toBe(200);
      expect(withdrawRes.json().data.offer.status).toBe('WITHDRAWN');
    } finally {
      await app.close();
    }
  });

  it('returns synthetic masked number and never leaks raw phoneE164', async () => {
    const prisma = {
      conversation: {
        findUnique: vi.fn(async () => ({
          id: CONV_ID,
          buyerId: BUYER_ID,
          sellerId: SELLER_ID,
          status: 'OPEN',
        })),
      },
    };
    const app = await createTestApp(prisma, async (instance) => {
      await instance.register(maskedCallRoutes, {
        provider: new MockMaskedCallProvider(),
        now: () => FIXED_NOW,
      });
    });

    try {
      const buyerToken = await makeToken(BUYER_ID);
      const res = await app.inject({
        method: 'POST',
        url: `/v1/conversations/${CONV_ID}/call`,
        headers: {
          authorization: `Bearer ${buyerToken}`,
          'idempotency-key': 'call-1',
        },
      });
      expect(res.statusCode).toBe(201);
      const rawBody = res.body;
      expect(rawBody).not.toContain('phoneE164');
      expect(res.json().data.maskedNumber).toMatch(/^\+918040\d{6}$/);
      expect(res.json().data.status).toBe('INITIATED');

      const outsiderToken = await makeToken(OUTSIDER_ID);
      const forbidden = await app.inject({
        method: 'POST',
        url: `/v1/conversations/${CONV_ID}/call`,
        headers: {
          authorization: `Bearer ${outsiderToken}`,
          'idempotency-key': 'call-2',
        },
      });
      expect(forbidden.statusCode).toBe(403);
    } finally {
      await app.close();
    }
  });
});

describe('P2-API-02: Fair-Price Intel & Heatmap k-Anonymity', () => {
  it('computes price estimate and suppresses when sample < 5', async () => {
    const app = await createTestApp({}, async (instance) => {
      await instance.register(priceEstimateRoutes, {
        now: () => FIXED_NOW,
        queryPeers: vi.fn(async (input) => ({
          modeKey: input.modeKey,
          categoryKey: input.categoryKey,
          listingType: 'SALE' as const,
          windowDays: 90,
          peerCount: input.district === 'small' ? 3 : 12,
          insufficientSample: input.district === 'small',
          p25Inr: input.district === 'small' ? null : 40000,
          medianInr: input.district === 'small' ? null : 50000,
          p75Inr: input.district === 'small' ? null : 60000,
          iqrInr: input.district === 'small' ? null : 20000,
          minInr: input.district === 'small' ? null : 35000,
          maxInr: input.district === 'small' ? null : 70000,
          verdict: input.district === 'small' ? 'UNKNOWN' : 'FAIR',
          peers: [],
        })),
      });
    });

    try {
      const okRes = await app.inject({
        method: 'GET',
        url: '/v1/intel/price-estimate?modeKey=motors&categoryKey=motors.scooter&askingPriceInr=48000',
      });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.json().data.insight.verdict).toBe('FAIR');
      expect(okRes.json().data.insight.medianInr).toBe(50000);
      expect(okRes.json().data.insight.suppressed).toBe(false);

      const smallRes = await app.inject({
        method: 'GET',
        url: '/v1/intel/price-estimate?modeKey=motors&categoryKey=motors.scooter&district=small',
      });
      expect(smallRes.statusCode).toBe(200);
      expect(smallRes.json().data.insight.verdict).toBe('UNKNOWN');
      expect(smallRes.json().data.insight.medianInr).toBeNull();
      expect(smallRes.json().data.insight.suppressed).toBe(true);
    } finally {
      await app.close();
    }
  });

  it('suppresses price-trend buckets and heatmap cells with count < k', async () => {
    const app = await createTestApp({}, async (instance) => {
      await instance.register(priceTrendRoutes, {
        now: () => FIXED_NOW,
        queryTrend: vi.fn(async () => [
          {
            periodStart: '2026-10-01T00:00:00.000Z',
            sampleCount: 3,
            medianInr: 50000,
            p25Inr: 45000,
            p75Inr: 55000,
          },
          {
            periodStart: '2026-11-01T00:00:00.000Z',
            sampleCount: 9,
            medianInr: 52000,
            p25Inr: 48000,
            p75Inr: 57000,
          },
        ]),
      });
      await instance.register(heatmapRoutes, {
        now: () => FIXED_NOW,
        queryHeatmap: vi.fn(async () => ({
          cellSizeDeg: 0.04,
          minSamples: 5,
          totalCells: 2,
          suppressedCells: 1,
          cells: [
            {
              cellId: 'h_1_2',
              center: { lat: 8.5, lng: 76.9 },
              bounds: { minLat: 8.48, minLng: 76.88, maxLat: 8.52, maxLng: 76.92 },
              sampleCount: 4,
              suppressed: true,
              medianPriceInr: 999999,
              p25PriceInr: null,
              p75PriceInr: null,
              medianPricePerSqft: null,
              medianPricePerCent: null,
            },
            {
              cellId: 'h_3_4',
              center: { lat: 8.54, lng: 76.94 },
              bounds: { minLat: 8.52, minLng: 76.92, maxLat: 8.56, maxLng: 76.96 },
              sampleCount: 10,
              suppressed: false,
              medianPriceInr: 6500000,
              p25PriceInr: 6000000,
              p75PriceInr: 7000000,
              medianPricePerSqft: 4500,
              medianPricePerCent: null,
            },
          ],
        })),
      });
    });

    try {
      const trendRes = await app.inject({
        method: 'GET',
        url: '/v1/intel/price-trend?categoryKey=motors.scooter',
      });
      expect(trendRes.statusCode).toBe(200);
      const pts = trendRes.json().data.points;
      expect(pts[0].suppressed).toBe(true);
      expect(pts[0].medianInr).toBeNull();
      expect(pts[1].suppressed).toBe(false);
      expect(pts[1].medianInr).toBe(52000);

      const heatRes = await app.inject({
        method: 'GET',
        url: '/v1/map/heatmap?bbox=76.8,8.4,77.1,8.7&metric=MEDIAN_PRICE',
      });
      expect(heatRes.statusCode).toBe(200);
      expect(heatRes.json().data.suppressedCellCount).toBe(1);
      const [suppressedCell, visibleCell] = heatRes.json().data.cells;
      expect(suppressedCell.suppressed).toBe(true);
      expect(suppressedCell.value).toBeNull();
      expect(suppressedCell.medianInr).toBeNull();
      expect(visibleCell.suppressed).toBe(false);
      expect(visibleCell.value).toBe(6500000);
    } finally {
      await app.close();
    }
  });

  it('serves listing price insight and returns 404 when missing', async () => {
    const prisma = {
      listing: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
          where.id === LISTING_ID
            ? {
                id: LISTING_ID,
                modeKey: 'motors',
                categoryKey: 'motors.scooter',
                listingType: 'SALE',
                priceInr: 39000,
                localityId: null,
                district: 'Kochi',
                publicLat: 9.93,
                publicLng: 76.26,
                attributes: {},
                boundaryAreaCent: null,
                deletedAt: null,
              }
            : null,
        ),
      },
    };
    const app = await createTestApp(prisma, async (instance) => {
      await instance.register(listingPriceInsightRoutes, {
        queryPeers: vi.fn(async (input) => ({
          modeKey: input.modeKey,
          categoryKey: input.categoryKey,
          listingType: 'SALE' as const,
          windowDays: 90,
          peerCount: 8,
          insufficientSample: false,
          p25Inr: 40000,
          medianInr: 50000,
          p75Inr: 60000,
          iqrInr: 20000,
          minInr: 35000,
          maxInr: 65000,
          verdict: 'GOOD',
          peers: [],
        })),
      });
    });

    try {
      const ok = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_ID}/price-insight`,
      });
      expect(ok.statusCode).toBe(200);
      expect(ok.json().data.verdict).toBe('GOOD');

      const missing = await app.inject({
        method: 'GET',
        url: `/v1/listings/${OUTSIDER_ID}/price-insight`,
      });
      expect(missing.statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });
});

describe('P2-API-04: Public Q&A, Video Policy & Polygon Saved Searches', () => {
  it('supports public Q&A listing, authenticated ask, and owner-only answer', async () => {
    const sampleQuestion = {
      id: QUESTION_ID,
      listingId: LISTING_ID,
      question: 'Is the battery original?',
      answer: null,
      answeredAt: null,
      isPublic: true,
      isHidden: false,
      createdAt: FIXED_NOW,
      updatedAt: FIXED_NOW,
      asker: {
        id: BUYER_ID,
        displayName: 'Anu',
        avatarUrl: null,
        phoneVerified: true,
        emailVerified: false,
        govtIdVerified: false,
      },
      answeredBy: null,
    };

    const prisma = {
      listing: {
        findUnique: vi.fn(async () => ({
          id: LISTING_ID,
          sellerId: SELLER_ID,
          status: 'ACTIVE',
          deletedAt: null,
        })),
      },
      listingQuestion: {
        findMany: vi.fn(async () => [sampleQuestion]),
        count: vi.fn(async () => 1),
        create: vi.fn(async () => sampleQuestion),
        findUnique: vi.fn(async () => ({
          id: QUESTION_ID,
          listingId: LISTING_ID,
          isHidden: false,
          listing: { sellerId: SELLER_ID, deletedAt: null },
        })),
        update: vi.fn(async () => ({
          ...sampleQuestion,
          answer: 'Yes, replaced last month.',
          answeredAt: FIXED_NOW,
          answeredBy: {
            id: SELLER_ID,
            displayName: 'Ravi',
            avatarUrl: null,
            phoneVerified: true,
            emailVerified: false,
            govtIdVerified: true,
          },
        })),
      },
    };

    const app = await createTestApp(prisma, async (instance) => {
      await instance.register(questionsRoutes, { now: () => FIXED_NOW });
    });

    try {
      const listRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_ID}/questions`,
      });
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body).not.toContain('phoneE164');
      expect(listRes.json().data.items[0].body).toBe('Is the battery original?');

      const buyerToken = await makeToken(BUYER_ID);
      const nonOwnerAnswer = await app.inject({
        method: 'POST',
        url: `/v1/questions/${QUESTION_ID}/answer`,
        headers: {
          authorization: `Bearer ${buyerToken}`,
          'idempotency-key': 'qa-ans-deny',
        },
        payload: { answer: 'Unauthorized answer attempt' },
      });
      expect(nonOwnerAnswer.statusCode).toBe(403);

      const sellerToken = await makeToken(SELLER_ID);
      const ownerAnswer = await app.inject({
        method: 'POST',
        url: `/v1/questions/${QUESTION_ID}/answer`,
        headers: {
          authorization: `Bearer ${sellerToken}`,
          'idempotency-key': 'qa-ans-ok',
        },
        payload: { answer: 'Yes, replaced last month.' },
      });
      expect(ownerAnswer.statusCode).toBe(200);
      expect(ownerAnswer.json().data.answer).toBe('Yes, replaced last month.');
    } finally {
      await app.close();
    }
  });

  it('enforces video upload policy bounds (1/listing, <=60s, <=100MB, MP4/MOV/WebM)', () => {
    expect(MAX_VIDEOS_PER_LISTING).toBe(1);
    expect(MAX_VIDEO_DURATION_SEC).toBe(60);
    expect(MAX_VIDEO_BYTES).toBe(100 * 1024 * 1024);

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/mp4',
        sizeBytes: 10_000_000,
        durationSec: 45,
        existingVideoCount: 0,
      }).normalizedMimeType,
    ).toBe('video/mp4');

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/quicktime',
        sizeBytes: 10_000_000,
        durationSec: 60,
      }).normalizedMimeType,
    ).toBe('video/quicktime');

    expect(
      validateVideoUploadPolicy({
        mimeType: 'video/webm',
        sizeBytes: MAX_VIDEO_BYTES,
      }).normalizedMimeType,
    ).toBe('video/webm');

    expect(() =>
      validateVideoUploadPolicy({ mimeType: 'video/avi', sizeBytes: 1_000 }),
    ).toThrow(/Unsupported video MIME type/);
    expect(() =>
      validateVideoUploadPolicy({ mimeType: 'video/mp4', sizeBytes: MAX_VIDEO_BYTES + 1 }),
    ).toThrow(/exceeds maximum allowed/);
    expect(() =>
      validateVideoUploadPolicy({ mimeType: 'video/mp4', sizeBytes: 1_000, durationSec: 61 }),
    ).toThrow(/exceeds maximum allowed 60s/);
    expect(() =>
      validateVideoUploadPolicy({
        mimeType: 'video/mp4',
        sizeBytes: 1_000,
        existingVideoCount: 1,
      }),
    ).toThrow(/Maximum of 1 video per listing/);
  });

  it('validates GeoJSON polygon saved searches and persists via route', async () => {
    const validPolygon = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [76.85, 8.5],
          [76.95, 8.5],
          [76.95, 8.6],
          [76.85, 8.6],
          [76.85, 8.5],
        ],
      ],
    };

    expect(validateSavedSearchPolygon(validPolygon).type).toBe('Polygon');
    expect(() =>
      validateSavedSearchPolygon({
        type: 'Polygon',
        coordinates: [
          [
            [76.85, 8.5],
            [76.95, 8.5],
            [76.95, 8.6],
            [76.85, 8.6],
          ],
        ],
      }),
    ).toThrow(/closed/);

    const prisma = {
      user: { findUnique: vi.fn(async () => ({ quotaTier: 'FREE' })) },
      savedSearch: { count: vi.fn(async () => 0) },
      category: { findUnique: vi.fn(async () => null) },
      $queryRaw: vi.fn(async () => [
        {
          id: '99999999-9999-4999-8999-999999999999',
          name: 'Kazhakkoottam Homes',
          mode_key: 'real_estate',
          query_text: null,
          filters_json: {},
          alert_frequency: 'INSTANT',
          is_paused: false,
          last_matched_at: null,
          created_at: FIXED_NOW,
          updated_at: FIXED_NOW,
        },
      ]),
    };

    const app = await createTestApp(prisma, async (instance) => {
      await instance.register(savedSearchPolygonRoutes);
    });

    try {
      const token = await makeToken(BUYER_ID);
      const res = await app.inject({
        method: 'POST',
        url: '/v1/saved-searches/polygon',
        headers: { authorization: `Bearer ${token}` },
        payload: {
          name: 'Kazhakkoottam Homes',
          modeKey: 'real_estate',
          polygon: validPolygon,
        },
      });
      expect(res.statusCode).toBe(201);
      expect(res.json().data.polygon).toEqual(validPolygon);
    } finally {
      await app.close();
    }
  });
});
