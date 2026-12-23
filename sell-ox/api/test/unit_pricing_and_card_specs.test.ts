import type {
  BrowseListingRow,
  ListingDetailRow,
  MapPinRow,
  MapViewportResult,
  PrismaClient,
} from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it, vi } from 'vitest';
import {
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryRedis,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import listingPriceInsightRoutes from '../src/modules/listings/priceInsight.js';
import {
  mapBrowseRowToCardDto,
  mapDetailRowToDto,
} from '../src/modules/listings/service.js';
import mapRoutes from '../src/modules/map/routes.js';
import { mapPinRowToDto } from '../src/modules/map/service.js';
import meListingsRoutes from '../src/modules/me/listings.js';
import { PublicApiService } from '../src/modules/public-api/service.js';
import usersRoutes from '../src/modules/users/routes.js';
import watchlistRoutes from '../src/modules/watchlist/routes.js';

const JWT_SECRET = 'test-jwt-access-secret-minimum-32-chars-active!';
const USER_ID = '11111111-1111-4111-8111-111111111111';
const SELLER_ID = '22222222-2222-4222-8222-222222222222';
const LISTING_LAND_ID = '33333333-3333-4333-8333-333333333331';
const LISTING_HOUSE_ID = '33333333-3333-4333-8333-333333333332';
const LISTING_LOT_ID = '33333333-3333-4333-8333-333333333333';
const LISTING_MOBILE_ID = '33333333-3333-4333-8333-333333333334';
const LISTING_FRIDGE_ID = '33333333-3333-4333-8333-333333333335';
const LISTING_CAR_ID = '33333333-3333-4333-8333-333333333336';
const CATEGORY_ID = '99999999-9999-4999-8999-999999999999';
const FIXED_NOW = new Date('2026-12-23T12:00:00.000Z');

async function makeToken(userId: string): Promise<string> {
  return signAccessToken(
    { userId, role: 'USER', sessionId: 'sess-unit-pricing' },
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

function makeBrowseRow(overrides: Partial<BrowseListingRow>): BrowseListingRow {
  return {
    id: LISTING_LAND_ID,
    publicCode: 'SX-LAND01',
    sellerId: SELLER_ID,
    modeKey: 'real_estate',
    categoryId: CATEGORY_ID,
    categoryKey: 'real_estate.land',
    listingType: 'SALE',
    status: 'ACTIVE',
    title: '6 Cent Residential Plot in Kazhakkoottam',
    language: 'en',
    priceInr: 4_500_000,
    negotiable: true,
    openToExchange: false,
    condition: null,
    attributes: { area_value: 6, area_unit: 'cents', plot_type: 'residential' },
    priceVerdict: 'FAIR',
    localityId: null,
    localityName: 'Kazhakkoottam',
    district: 'Thiruvananthapuram',
    publicPoint: { lat: 8.5581, lng: 76.8816 },
    publicLat: 8.5581,
    publicLng: 76.8816,
    locationPrecision: 'EXACT',
    hasBoundary: true,
    boundaryAreaCent: 6,
    distanceMeters: 1200,
    isPromoted: false,
    boostPlan: null,
    isWatched: false,
    mediaCount: 0,
    thumbnail: null,
    seller: {
      id: SELLER_ID,
      displayName: 'Anil Kumar',
      avatarUrl: null,
      verifications: ['PHONE'],
      ratingAvg: 4.8,
    },
    p25Inr: null,
    medianInr: null,
    p75Inr: null,
    publishedAt: FIXED_NOW,
    expiresAt: FIXED_NOW,
    createdAt: FIXED_NOW,
    ...overrides,
  };
}

function makeDetailRow(overrides: Partial<ListingDetailRow>): ListingDetailRow {
  const browse = makeBrowseRow({});
  return {
    id: browse.id,
    publicCode: browse.publicCode,
    sellerId: browse.sellerId,
    modeKey: browse.modeKey,
    categoryId: browse.categoryId,
    categoryKey: browse.categoryKey,
    schemaVersion: 1,
    localityId: browse.localityId,
    localityName: browse.localityName,
    district: browse.district,
    listingType: browse.listingType,
    status: browse.status,
    title: browse.title,
    description: 'Tar road frontage, clear title.',
    language: browse.language,
    priceInr: browse.priceInr,
    negotiable: browse.negotiable,
    openToExchange: browse.openToExchange,
    condition: browse.condition,
    attributes: browse.attributes,
    priceVerdict: browse.priceVerdict,
    locationPrecision: browse.locationPrecision,
    publicPoint: browse.publicPoint,
    publicLat: browse.publicLat,
    publicLng: browse.publicLng,
    hasBoundary: browse.hasBoundary,
    boundary: null,
    boundaryAreaCent: browse.boundaryAreaCent,
    isPromoted: false,
    boostPlan: null,
    viewsCount: 15,
    savesCount: 4,
    chatsCount: 2,
    relistCount: 0,
    priceChangeCount: 0,
    publicQuestionCount: 0,
    activeOfferCount: 0,
    isOwner: false,
    isWatched: false,
    viewerConversationId: null,
    viewerHasReported: false,
    riskLevel: 'LOW',
    media: [],
    seller: {
      id: SELLER_ID,
      displayName: 'Anil Kumar',
      avatarUrl: null,
      verifications: ['PHONE'],
      ratingAvg: 4.8,
      isDealer: false,
      isProSeller: false,
      quotaTier: 'FREE',
      phoneVerified: true,
      emailVerified: false,
      govtIdVerified: false,
      ratingCount: 5,
      soldCount: 2,
      activeListingCount: 3,
      responseTimeMedianS: 300,
      memberSince: FIXED_NOW,
      lastActiveAt: FIXED_NOW,
    },
    valuation: null,
    version: 1,
    publishedAt: FIXED_NOW,
    expiresAt: FIXED_NOW,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    ...overrides,
  };
}

function makePinRow(overrides: Partial<MapPinRow>): MapPinRow {
  return {
    listingId: LISTING_LAND_ID,
    publicCode: 'SX-LAND01',
    modeKey: 'real_estate',
    categoryKey: 'real_estate.land',
    listingType: 'SALE',
    title: '6 Cent Plot',
    priceInr: 4_500_000,
    priceVerdict: 'FAIR',
    locationPrecision: 'EXACT',
    point: { lat: 8.5581, lng: 76.8816 },
    publicLat: 8.5581,
    publicLng: 76.8816,
    isPromoted: false,
    boostPlan: null,
    isNewSince: false,
    hasBoundary: true,
    boundary: null,
    boundaryAreaCent: 6,
    attributes: { area_value: 6, area_unit: 'cents' },
    thumbUrl: null,
    ...overrides,
  };
}

describe('Unit Pricing & Card Specs across API Mappers and Map Pins', () => {
  it('populates price.pricePerUnit and cardSpecs accurately on Browse & Detail DTO mappers', () => {
    // 1. real_estate.land (6 cents, ₹45L)
    const landCard = mapBrowseRowToCardDto(
      makeBrowseRow({
        id: LISTING_LAND_ID,
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        priceInr: 4_500_000,
        attributes: { area_value: 6, area_unit: 'cents', plot_type: 'residential' },
        boundaryAreaCent: 6,
      }),
    );
    expect(landCard.price.pricePerUnit).toEqual({
      value: 750000,
      unit: 'cent',
      formatted: '₹7.5 L/cent',
    });
    expect(landCard.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'area', valueText: '6 Cents' })]),
    );

    const landDetail = mapDetailRowToDto(
      makeDetailRow({
        id: LISTING_LAND_ID,
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        priceInr: 4_500_000,
        attributes: { area_value: 6, area_unit: 'cents', facing: 'east' },
        boundaryAreaCent: 6,
      }),
    );
    expect(landDetail.price.pricePerUnit).toEqual({
      value: 750000,
      unit: 'cent',
      formatted: '₹7.5 L/cent',
    });
    expect(landDetail.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]),
    );

    // 2. real_estate.house (1500 sqft, ₹67.5L)
    const houseCard = mapBrowseRowToCardDto(
      makeBrowseRow({
        id: LISTING_HOUSE_ID,
        categoryKey: 'real_estate.house',
        modeKey: 'real_estate',
        priceInr: 6_750_000,
        attributes: { bhk: '3', built_up_sqft: 1500 },
        boundaryAreaCent: null,
      }),
    );
    expect(houseCard.price.pricePerUnit).toEqual({
      value: 4500,
      unit: 'sqft',
      formatted: '₹4,500/sqft',
    });
    expect(houseCard.cardSpecs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'bhk', valueText: '3 BHK' }),
        expect.objectContaining({ key: 'built_up_sqft', valueText: '1,500 sq.ft' }),
      ]),
    );

    // 3. commercial.wholesale_lot (50 pieces, ₹10,000)
    const lotCard = mapBrowseRowToCardDto(
      makeBrowseRow({
        id: LISTING_LOT_ID,
        categoryKey: 'commercial.wholesale_lot',
        modeKey: 'commercial',
        priceInr: 10_000,
        attributes: { lot_quantity: 50, lot_unit: 'piece' },
        boundaryAreaCent: null,
      }),
    );
    expect(lotCard.price.pricePerUnit).toEqual({
      value: 200,
      unit: 'piece',
      formatted: '₹200/piece',
    });
    expect(lotCard.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'lot_quantity', valueText: '50 pieces' })]),
    );

    // 4. Discrete single-item categories MUST emit pricePerUnit === null
    const mobileCard = mapBrowseRowToCardDto(
      makeBrowseRow({
        id: LISTING_MOBILE_ID,
        categoryKey: 'gadgets.mobile',
        modeKey: 'gadgets',
        priceInr: 48_000,
        condition: 'LIKE_NEW',
        attributes: { brand: 'Apple', storage_gb: 128 },
        boundaryAreaCent: null,
      }),
    );
    expect(mobileCard.price.pricePerUnit).toBeNull();
    expect(mobileCard.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'storage_gb', valueText: '128 GB' })]),
    );

    const fridgeCard = mapBrowseRowToCardDto(
      makeBrowseRow({
        id: LISTING_FRIDGE_ID,
        categoryKey: 'appliances.refrigerator',
        modeKey: 'appliances',
        priceInr: 14_000,
        condition: 'GOOD',
        attributes: { brand: 'LG', capacity_value: 260, capacity_unit: 'litres' },
        boundaryAreaCent: null,
      }),
    );
    expect(fridgeCard.price.pricePerUnit).toBeNull();
    expect(fridgeCard.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'capacity', valueText: '260 Litres' })]),
    );

    const carDetail = mapDetailRowToDto(
      makeDetailRow({
        id: LISTING_CAR_ID,
        categoryKey: 'motors.car',
        modeKey: 'motors',
        priceInr: 550_000,
        condition: 'GOOD',
        attributes: { year: 2021, km_driven: 24000, fuel_type: 'petrol' },
        boundaryAreaCent: null,
      }),
    );
    expect(carDetail.price.pricePerUnit).toBeNull();
    expect(carDetail.cardSpecs).toEqual(
      expect.arrayContaining([expect.objectContaining({ key: 'km_driven', valueText: '24,000 km' })]),
    );
  });

  it('uses primary per-unit pinFormatted on MapPinDto for land & wholesale lots while keeping total shortPrice for houses & single items', async () => {
    const landPin = mapPinRowToDto(
      makePinRow({
        listingId: LISTING_LAND_ID,
        categoryKey: 'real_estate.land',
        modeKey: 'real_estate',
        priceInr: 4_500_000,
        attributes: { area_value: 6, area_unit: 'cents' },
        boundaryAreaCent: 6,
      }),
    );
    expect(landPin.shortPrice).toBe('₹7.5L/cent');

    const housePin = mapPinRowToDto(
      makePinRow({
        listingId: LISTING_HOUSE_ID,
        categoryKey: 'real_estate.house',
        modeKey: 'real_estate',
        priceInr: 6_750_000,
        attributes: { built_up_sqft: 1500 },
        boundaryAreaCent: null,
      }),
    );
    expect(housePin.shortPrice).toBe('₹67.5 L');

    const lotPin = mapPinRowToDto(
      makePinRow({
        listingId: LISTING_LOT_ID,
        categoryKey: 'commercial.wholesale_lot',
        modeKey: 'commercial',
        priceInr: 10_000,
        attributes: { lot_quantity: 50, lot_unit: 'piece' },
        boundaryAreaCent: null,
      }),
    );
    expect(lotPin.shortPrice).toBe('₹200/piece');

    const mobilePin = mapPinRowToDto(
      makePinRow({
        listingId: LISTING_MOBILE_ID,
        categoryKey: 'gadgets.mobile',
        modeKey: 'gadgets',
        priceInr: 48_000,
        attributes: { storage_gb: 128 },
        boundaryAreaCent: null,
      }),
    );
    expect(mobilePin.shortPrice).toBe('₹48k');

    const carPin = mapPinRowToDto(
      makePinRow({
        listingId: LISTING_CAR_ID,
        categoryKey: 'motors.car',
        modeKey: 'motors',
        priceInr: 550_000,
        attributes: { km_driven: 24000 },
        boundaryAreaCent: null,
      }),
    );
    expect(carPin.shortPrice).toBe('₹5.5 L');

    // End-to-end via GET /v1/map/listings
    const queryViewport = vi.fn(
      async (): Promise<MapViewportResult> => ({
        kind: 'PINS',
        zoom: 15,
        totalInViewport: 2,
        clusters: [],
        pins: [
          makePinRow({
            listingId: LISTING_LAND_ID,
            categoryKey: 'real_estate.land',
            modeKey: 'real_estate',
            priceInr: 4_500_000,
            attributes: { area_value: 6, area_unit: 'cents' },
            boundaryAreaCent: 6,
          }),
          makePinRow({
            listingId: LISTING_HOUSE_ID,
            categoryKey: 'real_estate.house',
            modeKey: 'real_estate',
            priceInr: 6_750_000,
            attributes: { built_up_sqft: 1500 },
            boundaryAreaCent: null,
          }),
        ],
      }),
    );

    const app = await createTestApp({}, async (instance) => {
      await instance.register(mapRoutes, { queryViewport });
    });
    try {
      const res = await app.inject({
        method: 'GET',
        url: '/v1/map/listings?bbox=76.85,8.53,76.92,8.59&zoom=15&mode=all',
      });
      expect(res.statusCode).toBe(200);
      const pins = res.json().data.pins;
      expect(pins[0].shortPrice).toBe('₹7.5L/cent');
      expect(pins[1].shortPrice).toBe('₹67.5 L');
    } finally {
      await app.close();
    }
  });

  it('populates pricePerUnit and cardSpecs on /v1/me/listings, /v1/watchlist, /v1/users/:id/listings, and PublicApiService', async () => {
    const sellerObj = {
      id: SELLER_ID,
      displayName: 'Anil Kumar',
      avatarUrl: null,
      phoneVerified: true,
      emailVerified: false,
      govtIdVerified: false,
      ratingAvg: 4.9,
    };

    const landPrismaRow = {
      id: LISTING_LAND_ID,
      publicCode: 'SX-LAND01',
      sellerId: SELLER_ID,
      modeKey: 'real_estate',
      categoryKey: 'real_estate.land',
      listingType: 'SALE' as const,
      status: 'ACTIVE' as const,
      title: '6 Cent Plot in Kazhakkoottam',
      priceInr: 4_500_000,
      negotiable: true,
      openToExchange: false,
      condition: null,
      attributes: { area_value: 6, area_unit: 'cents', plot_type: 'residential' },
      boundaryAreaCent: 6,
      priceVerdict: 'FAIR' as const,
      localityName: 'Kazhakkoottam',
      district: 'Thiruvananthapuram',
      publicLat: 8.5581,
      publicLng: 76.8816,
      locationPrecision: 'EXACT' as const,
      boostedUntil: null,
      boostPlan: null,
      viewsCount: 12,
      savesCount: 3,
      chatsCount: 1,
      publishedAt: FIXED_NOW,
      expiresAt: FIXED_NOW,
      createdAt: FIXED_NOW,
      media: [],
      seller: sellerObj,
      _count: { media: 0, offers: 0 },
    };

    const mobilePrismaRow = {
      ...landPrismaRow,
      id: LISTING_MOBILE_ID,
      publicCode: 'SX-MOB001',
      modeKey: 'gadgets',
      categoryKey: 'gadgets.mobile',
      title: 'iPhone 15 128GB',
      priceInr: 48_000,
      condition: 'LIKE_NEW' as const,
      attributes: { brand: 'Apple', storage_gb: 128 },
      boundaryAreaCent: null,
    };

    const prismaMock = {
      listing: {
        findMany: vi.fn(async () => [landPrismaRow, mobilePrismaRow]),
        count: vi.fn(async () => 2),
      },
      watch: {
        findMany: vi.fn(async () => [
          {
            listingId: LISTING_LAND_ID,
            priceAtWatchInr: 4_800_000,
            notifyOnPriceDrop: true,
            createdAt: FIXED_NOW,
            listing: landPrismaRow,
          },
          {
            listingId: LISTING_MOBILE_ID,
            priceAtWatchInr: 50_000,
            notifyOnPriceDrop: true,
            createdAt: FIXED_NOW,
            listing: mobilePrismaRow,
          },
        ]),
      },
      block: {
        findFirst: vi.fn(async () => null),
      },
      $queryRaw: vi.fn(async () => [
        {
          id: LISTING_LAND_ID,
          public_code: 'SX-LAND01',
          seller_id: SELLER_ID,
          mode_key: 'real_estate',
          category_key: 'real_estate.land',
          listing_type: 'SALE',
          status: 'ACTIVE',
          title: '6 Cent Plot in Kazhakkoottam',
          description: 'Clear title plot.',
          price_inr: 4_500_000,
          negotiable: true,
          open_to_exchange: false,
          condition: null,
          attributes: { area_value: 6, area_unit: 'cents', plot_type: 'residential' },
          price_verdict: 'FAIR',
          locality_name: 'Kazhakkoottam',
          district: 'Thiruvananthapuram',
          state: 'Kerala',
          location_precision: 'EXACT',
          public_lat: 8.5581,
          public_lng: 76.8816,
          has_boundary: true,
          boundary_geojson: null,
          boundary_area_cent: 6,
          risk_level: 'LOW',
          published_at: FIXED_NOW,
          expires_at: FIXED_NOW,
          created_at: FIXED_NOW,
          distance_m: null,
          seller_name: 'Anil Kumar',
          seller_avatar_url: null,
          seller_phone_verified: true,
          seller_email_verified: false,
          seller_govt_id_verified: false,
          seller_rating_avg: 4.9,
          seller_rating_count: 5,
          seller_member_since: FIXED_NOW,
          seller_quota_tier: 'FREE',
          seller_is_dealer: false,
          val_verdict: null,
          p25_inr: null,
          median_inr: null,
          p75_inr: null,
          val_sample_size: null,
          val_radius_used_m: null,
          explanation_en: null,
          media: [],
          risk_signals: [],
          is_inspected: false,
        },
      ]),
    };

    const app = await createTestApp(prismaMock as unknown as Partial<PrismaClient>, async (instance) => {
      await instance.register(meListingsRoutes);
      await instance.register(watchlistRoutes);
      await instance.register(usersRoutes);
    });
    const token = await makeToken(SELLER_ID);

    try {
      const meRes = await app.inject({
        method: 'GET',
        url: '/v1/me/listings',
        headers: { authorization: `Bearer ${token}` },
      });
      expect(meRes.statusCode).toBe(200);
      const meItems = meRes.json().data;
      expect(meItems[0].price.pricePerUnit).toEqual({
        value: 750000,
        unit: 'cent',
        formatted: '₹7.5 L/cent',
      });
      expect(meItems[0].cardSpecs).toEqual(
        expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]),
      );
      expect(meItems[1].price.pricePerUnit).toBeNull();
      expect(meItems[1].cardSpecs).toEqual(
        expect.arrayContaining([expect.objectContaining({ valueText: '128 GB' })]),
      );

      const watchRes = await app.inject({
        method: 'GET',
        url: '/v1/watchlist',
        headers: { authorization: `Bearer ${token}` },
      });
      expect(watchRes.statusCode).toBe(200);
      const watchItems = watchRes.json().data;
      expect(watchItems[0].listing.price.pricePerUnit).toEqual({
        value: 750000,
        unit: 'cent',
        formatted: '₹7.5 L/cent',
      });
      expect(watchItems[0].listing.cardSpecs).toEqual(
        expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]),
      );
      expect(watchItems[1].listing.price.pricePerUnit).toBeNull();

      const sellerListingsRes = await app.inject({
        method: 'GET',
        url: `/v1/users/${SELLER_ID}/listings?status=ACTIVE&limit=10`,
      });
      expect(sellerListingsRes.statusCode).toBe(200);
      const sellerItems = sellerListingsRes.json().data;
      expect(sellerItems[0].price.pricePerUnit).toEqual({
        value: 750000,
        unit: 'cent',
        formatted: '₹7.5 L/cent',
      });
      expect(sellerItems[0].cardSpecs).toEqual(
        expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]),
      );
      expect(sellerItems[1].price.pricePerUnit).toBeNull();

      const pubService = new PublicApiService({
        prisma: prismaMock as unknown as PrismaClient,
        redis: createInMemoryRedis(),
      });
      const pubItem = await pubService.getPublicListingByIdOrCode(LISTING_LAND_ID);
      expect(pubItem.price.pricePerUnit).toEqual({
        value: 750000,
        unit: 'cent',
        formatted: '₹7.5 L/cent',
      });
      expect(pubItem.cardSpecs).toEqual(
        expect.arrayContaining([expect.objectContaining({ valueText: '6 Cents' })]),
      );
    } finally {
      await app.close();
    }
  });

  it('reports cent on /v1/listings/:id/price-insight for land plots and null for discrete single-item categories', async () => {
    const listingsById = new Map<string, Record<string, unknown>>([
      [
        LISTING_LAND_ID,
        {
          id: LISTING_LAND_ID,
          modeKey: 'real_estate',
          categoryKey: 'real_estate.land',
          listingType: 'SALE',
          priceInr: 4_500_000,
          localityId: null,
          district: 'Thiruvananthapuram',
          publicLat: 8.5581,
          publicLng: 76.8816,
          attributes: {
            area_value: 6,
            area_unit: 'cents',
            area_sqft_normalized: 2613.6,
          },
          boundaryAreaCent: 6,
          deletedAt: null,
        },
      ],
      [
        LISTING_HOUSE_ID,
        {
          id: LISTING_HOUSE_ID,
          modeKey: 'real_estate',
          categoryKey: 'real_estate.house',
          listingType: 'SALE',
          priceInr: 6_750_000,
          localityId: null,
          district: 'Thiruvananthapuram',
          publicLat: 8.5581,
          publicLng: 76.8816,
          attributes: {
            built_up_sqft: 1500,
            area_sqft_normalized: 1500,
          },
          boundaryAreaCent: 4,
          deletedAt: null,
        },
      ],
      [
        LISTING_CAR_ID,
        {
          id: LISTING_CAR_ID,
          modeKey: 'motors',
          categoryKey: 'motors.car',
          listingType: 'SALE',
          priceInr: 550_000,
          localityId: null,
          district: 'Thiruvananthapuram',
          publicLat: 8.5581,
          publicLng: 76.8816,
          attributes: { km_driven: 24000 },
          boundaryAreaCent: null,
          deletedAt: null,
        },
      ],
      [
        LISTING_MOBILE_ID,
        {
          id: LISTING_MOBILE_ID,
          modeKey: 'gadgets',
          categoryKey: 'gadgets.mobile',
          listingType: 'SALE',
          priceInr: 48_000,
          localityId: null,
          district: 'Thiruvananthapuram',
          publicLat: 8.5581,
          publicLng: 76.8816,
          attributes: { storage_gb: 128 },
          boundaryAreaCent: null,
          deletedAt: null,
        },
      ],
    ]);

    const app = await createTestApp(
      {
        listing: {
          findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
            return listingsById.get(where.id) ?? null;
          }),
        },
      } as unknown as Partial<PrismaClient>,
      async (instance) => {
        await instance.register(listingPriceInsightRoutes, {
          queryPeers: vi.fn(async (input) => ({
            modeKey: input.modeKey,
            categoryKey: input.categoryKey,
            listingType: 'SALE' as const,
            windowDays: 90,
            peerCount: 8,
            insufficientSample: false,
            p25Inr: 4_000_000,
            medianInr: 4_500_000,
            p75Inr: 5_200_000,
            iqrInr: 1_200_000,
            minInr: 3_600_000,
            maxInr: 5_800_000,
            verdict: 'FAIR',
            peers: [],
          })),
        });
      },
    );

    try {
      const landRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_LAND_ID}/price-insight`,
      });
      expect(landRes.statusCode).toBe(200);
      expect(landRes.json().data.pricePerUnitValue).toBe(750000);
      expect(landRes.json().data.pricePerUnitLabel).toBe('cent');

      const houseRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_HOUSE_ID}/price-insight`,
      });
      expect(houseRes.statusCode).toBe(200);
      expect(houseRes.json().data.pricePerUnitValue).toBe(4500);
      expect(houseRes.json().data.pricePerUnitLabel).toBe('sqft');

      const carRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_CAR_ID}/price-insight`,
      });
      expect(carRes.statusCode).toBe(200);
      expect(carRes.json().data.pricePerUnitValue).toBeNull();
      expect(carRes.json().data.pricePerUnitLabel).toBeNull();

      const mobileRes = await app.inject({
        method: 'GET',
        url: `/v1/listings/${LISTING_MOBILE_ID}/price-insight`,
      });
      expect(mobileRes.statusCode).toBe(200);
      expect(mobileRes.json().data.pricePerUnitValue).toBeNull();
      expect(mobileRes.json().data.pricePerUnitLabel).toBeNull();
    } finally {
      await app.close();
    }
  });
});
