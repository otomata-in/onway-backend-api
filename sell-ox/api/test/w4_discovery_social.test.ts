import type {
  BrowseListingRow,
  ListingDetailRow,
  MarketStatsRow,
  PrismaClient,
} from '@sellox/db';
import type { AlertService, ListingService, ModerationService } from '@sellox/domain';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import grievancesRoutes from '../src/modules/grievances/routes.js';
import intelRoutes from '../src/modules/intel/routes.js';
import listingsRoutes from '../src/modules/listings/routes.js';
import notificationsRoutes from '../src/modules/notifications/routes.js';
import reportsRoutes from '../src/modules/reports/routes.js';
import savedSearchesRoutes from '../src/modules/saved-searches/routes.js';
import searchRoutes from '../src/modules/search/routes.js';
import usersRoutes from '../src/modules/users/routes.js';
import watchlistRoutes from '../src/modules/watchlist/routes.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const USER_ID = '11111111-1111-4111-8111-111111111111';
const SELLER_ID = '22222222-2222-4222-8222-222222222222';
const LISTING_ID_1 = '33333333-3333-4333-8333-333333333333';
const LISTING_ID_2 = '44444444-4444-4444-8444-444444444444';
const LISTING_ID_3 = '55555555-5555-4555-8555-555555555555';
const LISTING_ID_4 = '66666666-6666-4666-8666-666666666666';
const LISTING_ID_5 = '77777777-7777-4777-8777-777777777777';
const SAVED_SEARCH_ID = '88888888-8888-4888-8888-888888888888';
const NOTIF_ID = '99999999-9999-4999-8999-999999999999';
const REPORT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const GRIEVANCE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

async function makeToken(userId = USER_ID): Promise<string> {
  return signAccessToken(
    { userId, role: 'USER', sessionId: 'sess-w4' },
    { secret: JWT_SECRET, expiresInSec: 900 },
  );
}

function makeBrowseRow(overrides: Partial<BrowseListingRow> = {}): BrowseListingRow {
  return {
    id: LISTING_ID_1,
    publicCode: 'SX-AB12CD',
    sellerId: SELLER_ID,
    modeKey: 'motors',
    categoryId: 'cat-1',
    categoryKey: 'motors.scooter',
    listingType: 'SALE',
    status: 'ACTIVE',
    title: 'Honda Activa 6G 2022',
    language: 'en',
    priceInr: 68000,
    negotiable: true,
    openToExchange: false,
    condition: 'GOOD',
    attributes: {},
    priceVerdict: 'FAIR',
    localityId: null,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    publicPoint: { lat: 8.567, lng: 76.873 },
    publicLat: 8.567,
    publicLng: 76.873,
    locationPrecision: 'APPROXIMATE',
    hasBoundary: false,
    boundaryAreaCent: null,
    distanceMeters: 1240,
    isPromoted: false,
    boostPlan: null,
    isWatched: false,
    mediaCount: 3,
    thumbnail: {
      id: 'media-1',
      type: 'IMAGE',
      status: 'READY',
      sortOrder: 0,
      urlThumb: 'https://cdn.onwaymarket.in/t/1.webp',
      urlCard: 'https://cdn.onwaymarket.in/c/1.webp',
      urlFull: 'https://cdn.onwaymarket.in/f/1.webp',
      width: 1080,
      height: 720,
      durationS: null,
      blurhash: null,
      takenInApp: false,
    },
    seller: {
      id: SELLER_ID,
      displayName: 'Arjun Nair',
      avatarUrl: null,
      verifications: ['PHONE'],
      ratingAvg: 4.6,
    },
    p25Inr: null,
    medianInr: null,
    p75Inr: null,
    publishedAt: new Date('2026-12-01T10:00:00Z'),
    expiresAt: new Date('2027-01-30T10:00:00Z'),
    createdAt: new Date('2026-12-01T09:00:00Z'),
    ...overrides,
  };
}

function makeDetailRow(overrides: Partial<ListingDetailRow> = {}): ListingDetailRow {
  return {
    id: LISTING_ID_1,
    publicCode: 'SX-AB12CD',
    sellerId: SELLER_ID,
    modeKey: 'motors',
    categoryId: 'cat-1',
    categoryKey: 'motors.scooter',
    schemaVersion: 1,
    localityId: null,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    listingType: 'SALE',
    status: 'ACTIVE',
    title: 'Honda Activa 6G 2022',
    description: 'Single owner, well maintained.',
    language: 'en',
    priceInr: 68000,
    negotiable: true,
    openToExchange: false,
    condition: 'GOOD',
    attributes: { brand: 'Honda', km_driven: 12000, fuel: 'petrol' },
    priceVerdict: 'FAIR',
    locationPrecision: 'APPROXIMATE',
    publicPoint: { lat: 8.567, lng: 76.873 },
    publicLat: 8.567,
    publicLng: 76.873,
    hasBoundary: false,
    boundary: {
      type: 'Polygon',
      coordinates: [
        [
          [76.87, 8.56],
          [76.88, 8.56],
          [76.88, 8.57],
          [76.87, 8.57],
          [76.87, 8.56],
        ],
      ],
    },
    boundaryAreaCent: null,
    isPromoted: false,
    boostPlan: null,
    viewsCount: 14,
    savesCount: 3,
    chatsCount: 1,
    relistCount: 0,
    priceChangeCount: 1,
    publicQuestionCount: 0,
    activeOfferCount: 0,
    isOwner: false,
    isWatched: false,
    viewerConversationId: null,
    viewerHasReported: false,
    riskLevel: 'LOW',
    version: 2,
    publishedAt: new Date('2026-12-01T10:00:00Z'),
    expiresAt: new Date('2027-01-30T10:00:00Z'),
    createdAt: new Date('2026-12-01T09:00:00Z'),
    updatedAt: new Date('2026-12-02T09:00:00Z'),
    media: [],
    seller: {
      id: SELLER_ID,
      displayName: 'Arjun Nair',
      avatarUrl: null,
      verifications: ['PHONE'],
      ratingAvg: 4.6,
      ratingCount: 5,
      isDealer: false,
      isProSeller: false,
      phoneVerified: true,
      emailVerified: false,
      govtIdVerified: false,
      soldCount: 4,
      activeListingCount: 2,
      responseTimeMedianS: 600,
      lastActiveAt: new Date('2026-12-10T10:00:00Z'),
      memberSince: new Date('2025-01-01T00:00:00Z'),
      quotaTier: 'FREE',
    },
    valuation: null,
    ...overrides,
  };
}

async function createTestApp(fakePrisma: unknown, redis = createInMemoryRedis()): Promise<FastifyInstance> {
  return buildApp({
    prisma: fakePrisma as PrismaClient,
    redis,
    queues: createInMemoryQueueRegistry(),
    s3: createInMemoryS3Service(),
    env: { ...process.env, JWT_ACCESS_SECRET: JWT_SECRET },
    disableDefaultRoutes: true,
    logger: false,
  });
}

describe('P1-API-04 listings routes', () => {
  it('GET /v1/listings/:id suppresses APPROXIMATE boundary for public viewers, returns it to the listing owner, and leaks zero private location/PII', async () => {
    const app = await createTestApp({});
    await app.register(listingsRoutes, {
      getDetail: vi.fn(async (_id, opts) => {
        const viewerId = typeof opts === 'object' && opts !== null ? opts.viewerId : opts;
        const allowOwner =
          typeof opts === 'object' && opts !== null
            ? Boolean(opts.allowOwnerApproximateBoundary)
            : false;
        const base = makeDetailRow({
          locationPrecision: 'APPROXIMATE',
          hasBoundary: true,
        });
        const isOwner = viewerId === base.seller.id;
        return {
          ...base,
          isOwner,
          boundary:
            allowOwner && isOwner
              ? {
                  type: 'Polygon',
                  coordinates: [
                    [
                      [76.876, 8.57],
                      [76.877, 8.57],
                      [76.877, 8.571],
                      [76.876, 8.57],
                    ],
                  ],
                }
              : null,
        };
      }),
      getSimilar: vi.fn(async () => ({ similar: [], cheaperNearby: [] })),
    });

    const res = await app.inject({
      method: 'GET',
      url: `/v1/listings/${LISTING_ID_1}`,
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.publicPoint).toEqual({ lat: 8.567, lng: 76.873 });
    expect(body.data.boundary).toBeNull();
    expect(body.data.location).toBeUndefined();
    expect(body.data.seller.phone).toBeUndefined();
    expect(body.data.seller.phoneE164).toBeUndefined();
    expect(body.data.seller.email).toBeUndefined();

    // Owner viewing their own APPROXIMATE listing receives their saved boundary for editing
    const sellerId = makeDetailRow().seller.id;
    const ownerToken = await makeToken(sellerId);
    const ownerRes = await app.inject({
      method: 'GET',
      url: `/v1/listings/${LISTING_ID_1}`,
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    expect(ownerRes.statusCode).toBe(200);
    const ownerBody = ownerRes.json();
    expect(ownerBody.data.viewerContext?.isOwner).toBe(true);
    expect(ownerBody.data.boundary?.type).toBe('Polygon');
    expect(ownerBody.data.boundary?.coordinates[0]).toHaveLength(4);
    expect(ownerBody.data.location).toBeUndefined();
    await app.close();
  });

  it('POST /v1/listings/:id/view deduplicates repeated views per user session in Redis', async () => {
    const redis = createInMemoryRedis();
    const tx = {
      listingStatsDaily: { upsert: vi.fn(async () => ({})) },
      listing: { update: vi.fn(async () => ({ id: LISTING_ID_1 })) },
    };
    const fakePrisma = {
      $transaction: vi.fn(async (fn: (arg: typeof tx) => Promise<unknown>) => fn(tx)),
    };
    const app = await createTestApp(fakePrisma, redis);
    await app.register(listingsRoutes);
    const token = await makeToken();

    const first = await app.inject({
      method: 'POST',
      url: `/v1/listings/${LISTING_ID_1}/view`,
      headers: { authorization: `Bearer ${token}` },
    });
    const second = await app.inject({
      method: 'POST',
      url: `/v1/listings/${LISTING_ID_1}/view`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(first.statusCode).toBe(200);
    expect(first.json().data.counted).toBe(true);
    expect(second.statusCode).toBe(200);
    expect(second.json().data.counted).toBe(false);
    expect(tx.listingStatsDaily.upsert).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('GET /v1/listings/compare enforces 2..4 IDs and builds attribute rows', async () => {
    const detailMap = new Map([
      [LISTING_ID_1, makeDetailRow({ id: LISTING_ID_1, priceInr: 68000, attributes: { km_driven: 12000 } })],
      [LISTING_ID_2, makeDetailRow({ id: LISTING_ID_2, priceInr: 62000, attributes: { km_driven: 8000 } })],
    ]);
    const app = await createTestApp({});
    await app.register(listingsRoutes, {
      getDetail: vi.fn(async (id) => detailMap.get(id) ?? null),
    });

    const tooFew = await app.inject({
      method: 'GET',
      url: `/v1/listings/compare?ids=${LISTING_ID_1}`,
    });
    expect(tooFew.statusCode).toBe(400);

    const tooMany = await app.inject({
      method: 'GET',
      url: `/v1/listings/compare?ids=${LISTING_ID_1},${LISTING_ID_2},${LISTING_ID_3},${LISTING_ID_4},${LISTING_ID_5}`,
    });
    expect(tooMany.statusCode).toBe(400);

    const ok = await app.inject({
      method: 'GET',
      url: `/v1/listings/compare?ids=${LISTING_ID_1},${LISTING_ID_2}`,
    });
    expect(ok.statusCode).toBe(200);
    const data = ok.json().data;
    expect(data.listings).toHaveLength(2);
    expect(data.priceComparison.lowestPriceId).toBe(LISTING_ID_2);
    expect(data.attributeRows[0].bestListingId).toBe(LISTING_ID_2);
    await app.close();
  });

  it('POST /v1/listings/:id/pause calls domain listingService.pauseListing', async () => {
    const fakeListingService = {
      pauseListing: vi.fn(async () => ({
        listing: { id: LISTING_ID_1, status: 'PAUSED' },
        events: [],
        effects: [],
      })),
    } as unknown as ListingService;

    const app = await createTestApp({});
    await app.register(listingsRoutes, { listingService: fakeListingService });
    const token = await makeToken(SELLER_ID);

    const res = await app.inject({
      method: 'POST',
      url: `/v1/listings/${LISTING_ID_1}/pause`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data).toEqual({ id: LISTING_ID_1, status: 'PAUSED' });
    await app.close();
  });

  it('GET /v1/listings/:id/price-history returns ordered price points', async () => {
    const fakePrisma = {
      listing: {
        findUnique: vi.fn(async () => ({ id: LISTING_ID_1, status: 'ACTIVE' })),
      },
      listingPriceHistory: {
        findMany: vi.fn(async () => [
          {
            id: 'ph-1',
            oldPriceInr: 72000,
            newPriceInr: 68000,
            source: 'SELLER',
            changedAt: new Date('2026-12-05T10:00:00Z'),
          },
        ]),
      },
    };
    const app = await createTestApp(fakePrisma);
    await app.register(listingsRoutes);

    const res = await app.inject({
      method: 'GET',
      url: `/v1/listings/${LISTING_ID_1}/price-history`,
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data[0].newPriceInr).toBe(68000);
    await app.close();
  });
});

describe('P1-API-05 search & intel routes', () => {
  it('GET /v1/search routes keyword relevance to searchListingsP1 and passes viewerId', async () => {
    const searchP1 = vi.fn(async () => ({
      items: [makeBrowseRow()],
      nextCursor: 'cur-2',
      hasMore: true,
      totalApprox: 12,
    }));
    const app = await createTestApp({});
    await app.register(searchRoutes, { searchP1 });
    const token = await makeToken();

    const res = await app.inject({
      method: 'GET',
      url: '/v1/search?q=activa&mode=motors&attr.km_driven.max=20000&sort=relevance',
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(200);
    const json = res.json();
    expect(json.data).toHaveLength(1);
    expect(json.data[0].location).toBeUndefined();
    expect(json.meta.nextCursor).toBe('cur-2');
    expect(searchP1).toHaveBeenCalledWith(
      expect.objectContaining({
        queryText: 'activa',
        viewerId: USER_ID,
      }),
      expect.anything(),
    );
    await app.close();
  });

  it('POST /v1/search/parse extracts chips and caches response in Redis', async () => {
    const redis = createInMemoryRedis();
    const setSpy = vi.spyOn(redis, 'set');
    const app = await createTestApp({}, redis);
    await app.register(searchRoutes);

    const first = await app.inject({
      method: 'POST',
      url: '/v1/search/parse',
      payload: { query: '2bhk flat near Kazhakkoottam under 25k' },
    });
    const second = await app.inject({
      method: 'POST',
      url: '/v1/search/parse',
      payload: { query: '2bhk flat near Kazhakkoottam under 25k' },
    });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(second.json().data).toEqual(first.json().data);
    expect(setSpy).toHaveBeenCalledTimes(1);
    await app.close();
  });

  it('GET /v1/intel/market-stats sets insufficientSample=true and hides quantiles when < 3 comps', async () => {
    const row: MarketStatsRow = {
      categoryKey: 'motors.scooter',
      listingType: 'SALE',
      localityName: 'Kazhakkoottam',
      district: 'Thiruvananthapuram',
      windowDays: 90,
      count: 2,
      activeCount: 2,
      soldCount: 0,
      medianInr: 65000,
      p25Inr: 60000,
      p75Inr: 70000,
      avgDaysOnMarket: 12,
      insufficientSample: true,
      pricePerUnit: null,
    };
    const app = await createTestApp({});
    await app.register(intelRoutes, { queryStats: vi.fn(async () => row) });

    const res = await app.inject({
      method: 'GET',
      url: '/v1/intel/market-stats?category=motors.scooter',
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().data.insufficientSample).toBe(true);
    expect(res.json().data.medianInr).toBeNull();
    expect(res.json().data.p25Inr).toBeNull();
    expect(res.json().data.p75Inr).toBeNull();
    await app.close();
  });
});

describe('P1-API-06 watchlist & saved-searches routes', () => {
  it('PUT/DELETE /v1/watchlist/:listingId delegates to AlertService', async () => {
    const alertService = {
      addWatch: vi.fn(async () => ({
        watch: {
          id: `${USER_ID}:${LISTING_ID_1}`,
          userId: USER_ID,
          listingId: LISTING_ID_1,
          priceAtWatchInr: 68000,
          notifyOnPriceDrop: true,
          createdAt: new Date('2026-12-10T00:00:00Z'),
        },
        created: true,
        events: [],
      })),
      removeWatch: vi.fn(async () => ({ removed: true })),
    } as unknown as AlertService;

    const app = await createTestApp({});
    await app.register(watchlistRoutes, { alertService });
    const token = await makeToken();

    const putRes = await app.inject({
      method: 'PUT',
      url: `/v1/watchlist/${LISTING_ID_1}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(putRes.statusCode).toBe(200);
    expect(putRes.json().data.priceAtWatchInr).toBe(68000);

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/v1/watchlist/${LISTING_ID_1}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(delRes.statusCode).toBe(200);
    expect(delRes.json().data.removed).toBe(true);
    await app.close();
  });

  it('POST /v1/saved-searches enforces 25 Free / 100 Pro quota (DEC-001 REC-02)', async () => {
    let tier: 'FREE' | 'PRO' = 'FREE';
    let count = 25;
    const fakePrisma = {
      user: { findUnique: vi.fn(async () => ({ quotaTier: tier })) },
      savedSearch: {
        count: vi.fn(async () => count),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: SAVED_SEARCH_ID,
          userId: USER_ID,
          name: data.name,
          modeKey: data.modeKey,
          queryText: null,
          filtersJson: data.filtersJson,
          radiusM: data.radiusM,
          alertFrequency: data.alertFrequency,
          isPaused: false,
          lastMatchedAt: null,
          createdAt: new Date('2026-12-10T00:00:00Z'),
          updatedAt: new Date('2026-12-10T00:00:00Z'),
          version: 1,
          category: null,
        })),
      },
    };
    const app = await createTestApp(fakePrisma);
    await app.register(savedSearchesRoutes);
    const token = await makeToken();

    const blocked = await app.inject({
      method: 'POST',
      url: '/v1/saved-searches',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        name: 'Scooters nearby',
        modeKey: 'motors',
        center: { lat: 8.567, lng: 76.873 },
        radiusKm: 5,
        alertFrequency: 'INSTANT',
      },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().error.code).toBe('QUOTA_EXCEEDED');

    tier = 'PRO';
    count = 25;
    const allowed = await app.inject({
      method: 'POST',
      url: '/v1/saved-searches',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        name: 'Scooters nearby',
        modeKey: 'motors',
        center: { lat: 8.567, lng: 76.873 },
        radiusKm: 5,
        alertFrequency: 'DAILY',
      },
    });
    expect(allowed.statusCode).toBe(201);
    expect(allowed.json().data.id).toBe(SAVED_SEARCH_ID);
    await app.close();
  });
});

describe('P1-API-07 notifications, users, reports & grievances routes', () => {
  it('GET /v1/notifications & unread-count return localized notifications and counts', async () => {
    const fakePrisma = {
      notification: {
        findMany: vi.fn(async () => [
          {
            id: NOTIF_ID,
            type: 'NEW_MESSAGE',
            titleEn: 'New message',
            titleMl: 'പുതിയ സന്ദേശം',
            bodyEn: 'You have a reply',
            bodyMl: 'നിങ്ങൾക്ക് മറുപടി ലഭിച്ചു',
            deepLink: `sellox://chat/${LISTING_ID_1}`,
            dataJson: {},
            readAt: null,
            createdAt: new Date('2026-12-10T10:00:00Z'),
          },
        ]),
        count: vi.fn(async () => 3),
        updateMany: vi.fn(async () => ({ count: 1 })),
      },
      agentAction: { count: vi.fn(async () => 1) },
      conversation: { aggregate: vi.fn(async () => ({ _sum: { buyerUnreadCount: 2, sellerUnreadCount: 1 } })) },
    };
    const app = await createTestApp(fakePrisma);
    await app.register(notificationsRoutes);
    const token = await makeToken();

    const listRes = await app.inject({
      method: 'GET',
      url: '/v1/notifications',
      headers: { authorization: `Bearer ${token}`, 'accept-language': 'ml' },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().data[0].title).toBe('പുതിയ സന്ദേശം');

    const countRes = await app.inject({
      method: 'GET',
      url: '/v1/notifications/unread-count',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(countRes.statusCode).toBe(200);
    expect(countRes.json().data).toEqual({
      unreadNotifications: 3,
      pendingAgentActions: 1,
      unreadMessages: 3,
    });
    await app.close();
  });

  it('GET /v1/users/:id omits PII and POST /v1/users/:id/block marks shared chats BLOCKED', async () => {
    const tx = {
      block: { upsert: vi.fn(async () => ({})) },
      conversation: { updateMany: vi.fn(async () => ({ count: 2 })) },
    };
    const fakePrisma = {
      user: {
        findUnique: vi.fn(async () => ({
          id: SELLER_ID,
          displayName: 'Arjun Nair',
          bio: 'Tech enthusiast',
          avatarUrl: null,
          phoneVerified: true,
          emailVerified: false,
          govtIdVerified: false,
          ratingAvg: 4.8,
          ratingCount: 6,
          soldCount: 5,
          responseTimeMedianS: 300,
          responseRatePct: 95,
          createdAt: new Date('2025-01-01T00:00:00Z'),
          lastActiveAt: null,
          quotaTier: 'PRO',
          isDealer: false,
          deletedAt: null,
          homeLocality: { nameEn: 'Kazhakkoottam', district: 'Thiruvananthapuram' },
          _count: { listings: 3 },
        })),
      },
      $transaction: vi.fn(async (fn: (arg: typeof tx) => Promise<unknown>) => fn(tx)),
    };
    const app = await createTestApp(fakePrisma);
    await app.register(usersRoutes);
    const token = await makeToken();

    const profileRes = await app.inject({
      method: 'GET',
      url: `/v1/users/${SELLER_ID}`,
    });
    expect(profileRes.statusCode).toBe(200);
    const profile = profileRes.json().data;
    expect(profile.phone).toBeUndefined();
    expect(profile.phoneE164).toBeUndefined();
    expect(profile.email).toBeUndefined();

    const blockRes = await app.inject({
      method: 'POST',
      url: `/v1/users/${SELLER_ID}/block`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(blockRes.statusCode).toBe(200);
    expect(blockRes.json().data.blocked).toBe(true);
    expect(tx.conversation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'BLOCKED' }),
      }),
    );
    await app.close();
  });

  it('POST /v1/reports creates report and POST/GET /v1/grievances compute statutory SLA', async () => {
    const fakeModeration = {
      submitUserReport: vi.fn(async () => ({
        report: {
          id: REPORT_ID,
          targetType: 'LISTING',
          targetId: LISTING_ID_1,
          reason: 'DUPLICATE',
          status: 'OPEN',
          createdAt: new Date('2026-12-10T00:00:00Z'),
        },
        quarantined: false,
        events: [],
        effects: [],
      })),
    } as unknown as ModerationService;

    const fakePrisma = {
      listing: {
        findUnique: vi.fn(async () => ({ id: LISTING_ID_1, sellerId: SELLER_ID, status: 'ACTIVE' })),
      },
      grievanceTicket: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({
          id: GRIEVANCE_ID,
          ticketCode: data.ticketCode,
          category: data.category,
          subject: data.subject,
          description: data.description,
          targetListingId: data.targetListingId,
          status: 'OPEN',
          isStatutory: data.isStatutory,
          acknowledgedAt: null,
          slaDueAt: data.slaDueAt,
          resolutionNotes: null,
          resolvedAt: null,
          createdAt: new Date('2026-12-10T00:00:00Z'),
        })),
        findMany: vi.fn(async () => []),
      },
    };

    const app = await createTestApp(fakePrisma);
    await app.register(reportsRoutes, { moderationService: fakeModeration });
    await app.register(grievancesRoutes, { now: () => new Date('2026-12-10T00:00:00Z') });
    const token = await makeToken();

    const repRes = await app.inject({
      method: 'POST',
      url: '/v1/reports',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        targetType: 'LISTING',
        targetId: LISTING_ID_1,
        reason: 'DUPLICATE',
        details: 'Duplicate posting',
      },
    });
    expect(repRes.statusCode).toBe(201);
    expect(repRes.json().data.reportId).toBe(REPORT_ID);

    const grvRes = await app.inject({
      method: 'POST',
      url: '/v1/grievances',
      headers: { authorization: `Bearer ${token}` },
      payload: {
        contactName: 'Meera Menon',
        contactEmail: 'meera@example.com',
        category: 'NCII_CRITICAL',
        subject: 'Urgent takedown request',
        description: 'Requesting immediate removal under IT Rules 2021.',
      },
    });
    expect(grvRes.statusCode).toBe(201);
    expect(grvRes.json().data.isStatutory).toBe(true);
    expect(grvRes.json().data.slaDueAt).toBe('2026-12-11T00:00:00.000Z');
    await app.close();
  });
});
