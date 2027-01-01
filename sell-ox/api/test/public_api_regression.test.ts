import crypto from 'node:crypto';
import {
  CreatedPublicApiKeyResponseSchema,
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
  LocalityDtoSchema,
  ModeSummaryDtoSchema,
  PUBLIC_API_TIER_LIMITS,
  PartnerBookingDtoSchema,
  PartnerQuotesResponseSchema,
  PartnerWebhookAckResponseSchema,
  PublicApiKeysListResponseSchema,
  PublicListingDtoSchema,
  PublicListingsResponseSchema,
  ReservationHoldDtoSchema,
  RevokePublicApiKeyResponseSchema,
  buildPublicOpenApiDocument,
} from '@sellox/contracts';
import { Prisma, computeFuzzedLocation, generatePublicCode } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertNoLeakedPiiOrLocation } from '../../packages/test-helpers/dist/privacyAsserts.js';
import {
  PHASE4_MODULE_NAMES,
  REDIS_KEYS,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  signAccessToken,
} from '../src/app.js';
import { computePartnerWebhookSignature } from '../src/modules/partners/service.js';
import {
  hashPublicApiKey,
  publicApiKeyRedisCacheKey,
} from '../src/modules/public-api/service.js';

const EXACT_KOZHIKODE_PIN = { lat: 11.2588, lng: 75.7804 };
const PARTNER_WEBHOOK_TEST_SECRET =
  'sx_p4_partner_webhook_secret_key_minimum_32_bytes_active!';

function makeSuffix(): string {
  return crypto.randomBytes(4).toString('hex');
}

function makeSyntheticPhone(seed: string): string {
  const digits = BigInt(
    `0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)}`,
  )
    .toString()
    .padStart(10, '0')
    .slice(0, 9);
  return `+919${digits}`;
}

function collectObjectKeysDeep(value: unknown, out = new Set<string>()): Set<string> {
  if (value === null || value === undefined || typeof value !== 'object') {
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectObjectKeysDeep(item, out);
    }
    return out;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out.add(k);
    collectObjectKeysDeep(v, out);
  }
  return out;
}

describe('P4-QA-01: Public Third-Party REST API, Partner Webhooks & Compliance-Gated Reservations (live Postgres + Redis)', () => {
  let app: FastifyInstance;
  let jwtSecret = '';
  let previousComplianceEnv: string | undefined;

  const createdUserIds: string[] = [];
  const createdKeyIds: string[] = [];
  const createdListingIds: string[] = [];
  const createdBookingIds: string[] = [];
  const createdReservationIds: string[] = [];
  const createdConversationIds: string[] = [];

  let devUserToken = '';
  let sellerId = '';
  let sellerToken = '';
  let buyerId = '';
  let buyerToken = '';
  let secondBuyerToken = '';
  let outsiderToken = '';

  let motorsListingId = '';
  let motorsListingPublicCode = '';
  let highValueListingId = '';
  let refundableListingId = '';
  let buyerConversationId = '';

  beforeAll(async () => {
    previousComplianceEnv = process.env.RESERVATIONS_COMPLIANCE_APPROVED;
    delete process.env.RESERVATIONS_COMPLIANCE_APPROVED;

    app = await buildApp({
      queues: createInMemoryQueueRegistry(),
      s3: createInMemoryS3Service(),
      phase4Modules: {
        partners: {
          webhookSecret: PARTNER_WEBHOOK_TEST_SECRET,
        },
      },
      logger: false,
    });
    await app.ready();
    jwtSecret = app.config.JWT_ACCESS_SECRET;

    await app.redis.del(REDIS_KEYS.MODES_V1, REDIS_KEYS.CATEGORIES_V1);

    const suffix = makeSuffix();
    const createTestUser = async (
      label: string,
      role: 'USER' | 'ADMIN' = 'USER',
    ): Promise<{ id: string; token: string }> => {
      const id = crypto.randomUUID();
      await app.prisma.user.create({
        data: {
          id,
          displayName: `P4QA ${label} ${suffix}`,
          phoneE164: makeSyntheticPhone(`p4qa-${label}-${suffix}`),
          email: `p4qa-${label.toLowerCase()}-${suffix}@sellox-test.invalid`,
          role,
          status: 'ACTIVE',
          language: 'en',
          preferredModeKey: 'all',
          phoneVerified: true,
        },
      });
      createdUserIds.push(id);
      const token = await signAccessToken(
        {
          userId: id,
          role,
          sessionId: crypto.randomUUID(),
          lang: 'en',
        },
        { secret: jwtSecret },
      );
      return { id, token };
    };

    const devUser = await createTestUser('Developer');
    devUserToken = devUser.token;

    const seller = await createTestUser('Seller');
    sellerId = seller.id;
    sellerToken = seller.token;

    const buyer = await createTestUser('BuyerOne');
    buyerId = buyer.id;
    buyerToken = buyer.token;

    const buyer2 = await createTestUser('BuyerTwo');
    secondBuyerToken = buyer2.token;

    const outsider = await createTestUser('Outsider');
    outsiderToken = outsider.token;

    // Resolve motors.car (or any motors.*) category + Kozhikode locality for live geospatial & redaction tests
    const motorsCat = await app.prisma.category.findFirstOrThrow({
      where: { modeKey: 'motors', enabled: true },
      select: { id: true, key: true },
    });
    const kozhikodeLocality = await app.prisma.locality.findFirst({
      where: { district: { equals: 'Kozhikode', mode: 'insensitive' } },
      select: { id: true, nameEn: true, district: true },
    });

    const insertTestListing = async (params: {
      title: string;
      priceInr: number;
      withApproxBoundaryAndRisk?: boolean;
    }): Promise<{ id: string; publicCode: string }> => {
      const id = crypto.randomUUID();
      const publicCode = generatePublicCode();
      const fuzzed = computeFuzzedLocation(
        EXACT_KOZHIKODE_PIN.lat,
        EXACT_KOZHIKODE_PIN.lng,
        id,
        app.config.LOCATION_FUZZ_SECRET,
        0,
      );

      const boundarySql = params.withApproxBoundaryAndRisk
        ? Prisma.sql`ST_GeogFromText('SRID=4326;POLYGON((75.7790 11.2575, 75.7820 11.2575, 75.7820 11.2600, 75.7790 11.2600, 75.7790 11.2575))')`
        : Prisma.sql`NULL`;

      await app.prisma.$executeRaw(Prisma.sql`
        INSERT INTO public.listings (
          id,
          public_code,
          seller_id,
          mode_key,
          category_id,
          category_key,
          locality_id,
          locality_name,
          district,
          listing_type,
          status,
          title,
          description,
          language,
          price_inr,
          negotiable,
          open_to_exchange,
          condition,
          attributes,
          location,
          public_location,
          location_precision,
          public_lat,
          public_lng,
          fuzz_epoch,
          boundary,
          risk_score,
          risk_level,
          published_at,
          expires_at
        ) VALUES (
          ${id}::uuid,
          ${publicCode},
          ${sellerId}::uuid,
          'motors',
          ${motorsCat.id}::uuid,
          ${motorsCat.key},
          ${kozhikodeLocality?.id ?? null}::uuid,
          ${kozhikodeLocality?.nameEn ?? 'Cyberpark Kozhikode'},
          ${kozhikodeLocality?.district ?? 'Kozhikode'},
          'SALE'::"ListingType",
          'ACTIVE'::"ListingStatus",
          ${params.title},
          'Single-owner Kerala registered vehicle maintained with full service history.',
          'en'::"Language",
          ${params.priceInr},
          true,
          false,
          'GOOD'::"ItemCondition",
          '{"brand":"Maruti","fuel_type":"Petrol","year":2022}'::jsonb,
          ST_SetSRID(ST_MakePoint(${EXACT_KOZHIKODE_PIN.lng}::double precision, ${EXACT_KOZHIKODE_PIN.lat}::double precision), 4326)::geography,
          ST_SetSRID(ST_MakePoint(${fuzzed.publicLng}::double precision, ${fuzzed.publicLat}::double precision), 4326)::geography,
          'APPROXIMATE'::"LocationPrecision",
          ${fuzzed.publicLat}::double precision,
          ${fuzzed.publicLng}::double precision,
          0,
          ${boundarySql},
          ${params.withApproxBoundaryAndRisk ? 42 : 0},
          ${params.withApproxBoundaryAndRisk ? Prisma.sql`'MEDIUM'::"RiskLevel"` : Prisma.sql`'LOW'::"RiskLevel"`},
          NOW(),
          NOW() + INTERVAL '30 days'
        )
      `);
      createdListingIds.push(id);

      if (params.withApproxBoundaryAndRisk) {
        await app.prisma.riskSignal.create({
          data: {
            targetType: 'LISTING',
            targetId: id,
            listingId: id,
            signalType: 'PRICE_ANOMALY',
            riskLevel: 'MEDIUM',
            score: 42,
            details: {
              internalNote: 'confidential-risk-engine-trace',
              matchedListingIds: ['00000000-0000-4000-8000-000000000999'],
            },
          },
        });
      }

      return { id, publicCode };
    };

    const primaryMotors = await insertTestListing({
      title: `P4QA Maruti Swift ZXi Kozhikode ${suffix}`,
      priceInr: 100_000,
      withApproxBoundaryAndRisk: true,
    });
    motorsListingId = primaryMotors.id;
    motorsListingPublicCode = primaryMotors.publicCode;

    const highValue = await insertTestListing({
      title: `P4QA Toyota Hycross ZX Bengaluru ${suffix}`,
      priceInr: 1_000_000,
    });
    highValueListingId = highValue.id;

    const refundable = await insertTestListing({
      title: `P4QA Honda City VX Thrissur ${suffix}`,
      priceInr: 200_000,
    });
    refundableListingId = refundable.id;

    const conv = await app.prisma.conversation.create({
      data: {
        listingId: motorsListingId,
        buyerId,
        sellerId,
        status: 'OPEN',
        dealStage: 'ENQUIRY',
      },
    });
    buyerConversationId = conv.id;
    createdConversationIds.push(conv.id);
  });

  afterAll(async () => {
    if (previousComplianceEnv === undefined) {
      delete process.env.RESERVATIONS_COMPLIANCE_APPROVED;
    } else {
      process.env.RESERVATIONS_COMPLIANCE_APPROVED = previousComplianceEnv;
    }

    if (app) {
      if (createdReservationIds.length > 0) {
        await app.prisma.reservationHold.deleteMany({
          where: { id: { in: createdReservationIds } },
        });
      }
      if (createdBookingIds.length > 0) {
        await app.prisma.partnerBooking.deleteMany({
          where: { id: { in: createdBookingIds } },
        });
      }
      if (createdConversationIds.length > 0) {
        await app.prisma.conversation.deleteMany({
          where: { id: { in: createdConversationIds } },
        });
      }
      if (createdListingIds.length > 0) {
        await app.prisma.riskSignal.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listing.deleteMany({
          where: { id: { in: createdListingIds } },
        });
      }
      if (createdKeyIds.length > 0) {
        await app.prisma.publicApiKey.deleteMany({
          where: { id: { in: createdKeyIds } },
        });
      }
      if (createdUserIds.length > 0) {
        await app.prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
      await app.close();
    }
  });

  it('registers all Phase 4 module names cleanly', () => {
    expect(PHASE4_MODULE_NAMES).toEqual([
      'public-api/keys',
      'public-api',
      'partners',
      'reservations',
      'imports',
    ]);
  });

  it('issues SANDBOX (sx_pub_test_*) and PARTNER (sx_pub_live_*) keys once in RAM, stores SHA-256 hash, revokes with Redis eviction, and enforces per-tier 429 rate limits', async () => {
    // 1. Issue SANDBOX key (30 RPM)
    const createSandboxRes = await app.inject({
      method: 'POST',
      url: '/v1/me/public-api-keys',
      headers: { authorization: `Bearer ${devUserToken}` },
      payload: {
        name: 'Sandbox Reader Key',
        tier: 'SANDBOX',
        scopes: ['public:listings:read', 'public:catalog:read'],
      },
    });
    expect(createSandboxRes.statusCode).toBe(201);
    const createdSandbox = CreatedPublicApiKeyResponseSchema.parse(
      createSandboxRes.json().data,
    );
    createdKeyIds.push(createdSandbox.id);
    expect(createdSandbox.plaintextKey.startsWith('sx_pub_test_')).toBe(true);
    expect(createdSandbox.rateLimitRpm).toBe(
      PUBLIC_API_TIER_LIMITS.SANDBOX.requestsPerMinute,
    );

    // Verify DB stores SHA-256 keyHash and NEVER plaintextKey
    const dbSandboxRow = await app.prisma.publicApiKey.findUniqueOrThrow({
      where: { id: createdSandbox.id },
    });
    const expectedHash = hashPublicApiKey(createdSandbox.plaintextKey);
    expect(dbSandboxRow.keyHash).toBe(expectedHash);
    expect(dbSandboxRow.keyHash).not.toBe(createdSandbox.plaintextKey);
    expect(dbSandboxRow.keyPrefix).toBe(createdSandbox.keyPrefix);

    // 2. Issue PARTNER live key (600 RPM)
    const createPartnerRes = await app.inject({
      method: 'POST',
      url: '/v1/me/public-api-keys',
      headers: { authorization: `Bearer ${devUserToken}` },
      payload: {
        name: 'Partner Live Feed Key',
        tier: 'PARTNER',
        scopes: [
          'public:listings:read',
          'public:catalog:read',
          'public:partners:quotes',
        ],
      },
    });
    expect(createPartnerRes.statusCode).toBe(201);
    const createdPartner = CreatedPublicApiKeyResponseSchema.parse(
      createPartnerRes.json().data,
    );
    createdKeyIds.push(createdPartner.id);
    expect(createdPartner.plaintextKey.startsWith('sx_pub_live_')).toBe(true);
    expect(createdPartner.rateLimitRpm).toBe(
      PUBLIC_API_TIER_LIMITS.PARTNER.requestsPerMinute,
    );

    // 3. List keys -> strictly prefix-only (zero plaintextKey or keyHash)
    const listKeysRes = await app.inject({
      method: 'GET',
      url: '/v1/me/public-api-keys',
      headers: { authorization: `Bearer ${devUserToken}` },
    });
    expect(listKeysRes.statusCode).toBe(200);
    const listedKeys = PublicApiKeysListResponseSchema.parse(
      listKeysRes.json().data,
    );
    expect(listedKeys.items.length).toBeGreaterThanOrEqual(2);
    for (const item of listedKeys.items) {
      expect('plaintextKey' in item).toBe(false);
      expect('keyHash' in item).toBe(false);
    }

    // 4. Exhaust SANDBOX 30 req/min rate limit and assert 429 + X-RateLimit-* headers
    for (let i = 1; i <= 30; i += 1) {
      const okRes = await app.inject({
        method: 'GET',
        url: '/public/v1/modes',
        headers: { 'x-api-key': createdSandbox.plaintextKey },
      });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.headers['x-ratelimit-limit']).toBe('30');
      expect(okRes.headers['x-ratelimit-tier']).toBe('SANDBOX');
      expect(Number(okRes.headers['x-ratelimit-remaining'])).toBe(30 - i);
      expect(Number(okRes.headers['x-ratelimit-reset'])).toBeGreaterThan(0);
    }

    // 31st request in the same 60s window MUST return 429 RATE_LIMITED
    const throttledRes = await app.inject({
      method: 'GET',
      url: '/public/v1/modes',
      headers: { 'x-api-key': createdSandbox.plaintextKey },
    });
    expect(throttledRes.statusCode).toBe(429);
    expect(throttledRes.json().error.code).toBe('RATE_LIMITED');
    expect(throttledRes.headers['x-ratelimit-limit']).toBe('30');
    expect(throttledRes.headers['x-ratelimit-remaining']).toBe('0');
    expect(throttledRes.headers['retry-after']).toBeDefined();

    // PARTNER key operates in its own 600 RPM bucket and remains unaffected
    const partnerModesRes = await app.inject({
      method: 'GET',
      url: '/public/v1/modes',
      headers: { 'x-api-key': createdPartner.plaintextKey },
    });
    expect(partnerModesRes.statusCode).toBe(200);
    expect(partnerModesRes.headers['x-ratelimit-limit']).toBe('600');
    expect(partnerModesRes.headers['x-ratelimit-tier']).toBe('PARTNER');

    // 5. Revoke SANDBOX key -> evicts Redis auth cache & immediately rejects with 401
    expect(
      await app.redis.get(publicApiKeyRedisCacheKey(expectedHash)),
    ).not.toBeNull();

    const revokeRes = await app.inject({
      method: 'DELETE',
      url: `/v1/me/public-api-keys/${createdSandbox.id}`,
      headers: { authorization: `Bearer ${devUserToken}` },
    });
    expect(revokeRes.statusCode).toBe(200);
    RevokePublicApiKeyResponseSchema.parse(revokeRes.json().data);

    expect(
      await app.redis.get(publicApiKeyRedisCacheKey(expectedHash)),
    ).toBeNull();

    const afterRevokeRes = await app.inject({
      method: 'GET',
      url: '/public/v1/modes',
      headers: { 'x-api-key': createdSandbox.plaintextKey },
    });
    expect(afterRevokeRes.statusCode).toBe(401);
  });

  it('enforces 100% contract schema parity, multi-city localities (Kozhikode/Thrissur/Bengaluru), and zero PII/exact-location/boundary/risk-detail leaks across /public/v1/*', async () => {
    const keyRes = await app.inject({
      method: 'POST',
      url: '/v1/me/public-api-keys',
      headers: { authorization: `Bearer ${devUserToken}` },
      payload: {
        name: 'Contract & Privacy Sweep Key',
        tier: 'STARTER',
        scopes: ['public:listings:read', 'public:catalog:read'],
      },
    });
    expect(keyRes.statusCode).toBe(201);
    const apiKey = CreatedPublicApiKeyResponseSchema.parse(keyRes.json().data);
    createdKeyIds.push(apiKey.id);

    // Unauthenticated call without X-Api-Key -> 401
    const unauthListings = await app.inject({
      method: 'GET',
      url: '/public/v1/listings',
    });
    expect(unauthListings.statusCode).toBe(401);

    // 1. OpenAPI 3.1 public spec parity
    const openApiRes = await app.inject({
      method: 'GET',
      url: '/public/v1/openapi.json',
      headers: { 'x-api-key': apiKey.plaintextKey },
    });
    expect(openApiRes.statusCode).toBe(200);
    const openApiJson = openApiRes.json();
    expect(openApiJson.openapi).toBe('3.1.0');
    expect(openApiJson).toEqual(buildPublicOpenApiDocument());

    // 2. Modes parity
    const modesRes = await app.inject({
      method: 'GET',
      url: '/public/v1/modes',
      headers: { 'x-api-key': apiKey.plaintextKey },
    });
    expect(modesRes.statusCode).toBe(200);
    const modes = modesRes.json().data as unknown[];
    expect(modes.length).toBeGreaterThanOrEqual(10);
    for (const m of modes) {
      ModeSummaryDtoSchema.parse(m);
    }

    // 3. Multi-city localities parity (Kozhikode, Thrissur, Bengaluru)
    for (const cityCheck of [
      { district: 'Kozhikode', expectedState: 'Kerala' },
      { district: 'Thrissur', expectedState: 'Kerala' },
      { q: 'Indiranagar', expectedState: 'Karnataka' },
    ]) {
      const qs =
        'district' in cityCheck
          ? `district=${encodeURIComponent(cityCheck.district!)}`
          : `q=${encodeURIComponent(cityCheck.q!)}`;
      const locRes = await app.inject({
        method: 'GET',
        url: `/public/v1/localities?${qs}&limit=20`,
        headers: { 'x-api-key': apiKey.plaintextKey },
      });
      expect(locRes.statusCode).toBe(200);
      const localities = locRes.json().data as Array<Record<string, unknown>>;
      expect(localities.length).toBeGreaterThan(0);
      for (const loc of localities) {
        LocalityDtoSchema.parse(loc);
      }
      expect(
        localities.some((loc) => loc.state === cityCheck.expectedState),
      ).toBe(true);
    }

    // 4. Redacted listings search (`/public/v1/listings`)
    const listRes = await app.inject({
      method: 'GET',
      url: '/public/v1/listings?district=Kozhikode&limit=20',
      headers: { 'x-api-key': apiKey.plaintextKey },
    });
    expect(listRes.statusCode).toBe(200);
    const listBody = listRes.json();
    const parsedList = PublicListingsResponseSchema.parse(listBody.data);
    expect(parsedList.items.length).toBeGreaterThan(0);
    expect(parsedList.pagination.limit).toBeLessThanOrEqual(
      PUBLIC_API_TIER_LIMITS.STARTER.maxPageSize,
    );

    for (const item of parsedList.items) {
      assertNoLeakedPiiOrLocation(item, {
        precision: item.locationPrecision,
        ...(item.id === motorsListingId
          ? { knownExactCoords: EXACT_KOZHIKODE_PIN }
          : {}),
      });
      if (item.locationPrecision !== 'EXACT') {
        expect(item.boundary).toBeNull();
      }
    }
    const listKeys = collectObjectKeysDeep(listBody);
    for (const forbidden of FORBIDDEN_PUBLIC_API_LISTING_FIELDS) {
      expect(listKeys.has(forbidden), `Forbidden key '${forbidden}' leaked`).toBe(
        false,
      );
    }
    expect(listKeys.has('details')).toBe(false);

    // 5. Redacted listing detail by UUID and SX-* publicCode (`/public/v1/listings/:id`)
    for (const identifier of [motorsListingId, motorsListingPublicCode]) {
      const detailRes = await app.inject({
        method: 'GET',
        url: `/public/v1/listings/${identifier}`,
        headers: { 'x-api-key': apiKey.plaintextKey },
      });
      expect(detailRes.statusCode).toBe(200);
      const detailBody = detailRes.json();
      const detailDto = PublicListingDtoSchema.parse(detailBody.data);

      expect(detailDto.id).toBe(motorsListingId);
      expect(detailDto.locationPrecision).toBe('APPROXIMATE');
      // Underlying DB row HAS a PostGIS boundary polygon, but APPROXIMATE precision MUST redact boundary to null!
      expect(detailDto.hasBoundary).toBe(true);
      expect(detailDto.boundary).toBeNull();

      // Underlying DB row HAS an unresolved RiskSignal with confidential details + riskScore=42;
      // public DTO MUST expose only signalType + riskLevel, with zero details or riskScore!
      expect(detailDto.riskSignals).toEqual([
        { signalType: 'PRICE_ANOMALY', riskLevel: 'MEDIUM' },
      ]);

      assertNoLeakedPiiOrLocation(detailBody, {
        precision: 'APPROXIMATE',
        knownExactCoords: EXACT_KOZHIKODE_PIN,
      });
      const detailKeys = collectObjectKeysDeep(detailBody);
      for (const forbidden of FORBIDDEN_PUBLIC_API_LISTING_FIELDS) {
        expect(
          detailKeys.has(forbidden),
          `Forbidden key '${forbidden}' leaked in detail`,
        ).toBe(false);
      }
      expect(detailKeys.has('details')).toBe(false);
    }
  });

  it('quotes & books partner inspections, rejects tampered HMAC webhooks with 401, and issues "Inspected" badge idempotently on passed VEHICLE_INSPECTION', async () => {
    const partnerKeyRes = await app.inject({
      method: 'POST',
      url: '/v1/me/public-api-keys',
      headers: { authorization: `Bearer ${devUserToken}` },
      payload: {
        name: 'Partner Quotes Key',
        tier: 'PARTNER',
        scopes: ['public:partners:quotes', 'public:listings:read'],
      },
    });
    expect(partnerKeyRes.statusCode).toBe(201);
    const partnerApiKey = CreatedPublicApiKeyResponseSchema.parse(
      partnerKeyRes.json().data,
    );
    createdKeyIds.push(partnerApiKey.id);

    const futureDateIso = new Date(Date.now() + 24 * 3_600_000).toISOString();

    // 1. Public API MOVERS quote (`POST /public/v1/partners/quotes`)
    const moversQuoteRes = await app.inject({
      method: 'POST',
      url: '/public/v1/partners/quotes',
      headers: { 'x-api-key': partnerApiKey.plaintextKey },
      payload: {
        partnerType: 'MOVERS',
        listingId: motorsListingId,
        pickupLocation: {
          localityName: 'Cyberpark Kozhikode',
          district: 'Kozhikode',
          state: 'Kerala',
          pincode: '673016',
          point: { lat: 11.2588, lng: 75.7804 },
          floorNumber: 2,
          hasServiceLift: false,
        },
        dropoffLocation: {
          localityName: 'Nadakkavu',
          district: 'Kozhikode',
          state: 'Kerala',
          pincode: '673011',
          point: { lat: 11.2721, lng: 75.7745 },
          floorNumber: 0,
          hasServiceLift: true,
        },
        preferredDate: futureDateIso,
      },
    });
    expect(moversQuoteRes.statusCode).toBe(200);
    const moversQuotes = PartnerQuotesResponseSchema.parse(
      moversQuoteRes.json().data,
    );
    expect(moversQuotes.quotes).toHaveLength(1);
    createdBookingIds.push(moversQuotes.quotes[0]!.quoteId);
    expect(moversQuotes.quotes[0]!.totalAmountInr).toBe(
      moversQuotes.quotes[0]!.baseAmountInr +
        moversQuotes.quotes[0]!.taxAmountInr,
    );

    // 2. Authenticated VEHICLE_INSPECTION quote (`POST /v1/partners/quotes`)
    const inspectQuoteRes = await app.inject({
      method: 'POST',
      url: '/v1/partners/quotes',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        partnerType: 'VEHICLE_INSPECTION',
        listingId: motorsListingId,
        preferredDate: futureDateIso,
      },
    });
    expect(inspectQuoteRes.statusCode).toBe(200);
    const inspectQuotes = PartnerQuotesResponseSchema.parse(
      inspectQuoteRes.json().data,
    );
    const inspectionQuote = inspectQuotes.quotes[0]!;
    createdBookingIds.push(inspectionQuote.quoteId);

    // 3. Confirm booking (`POST /v1/partners/bookings`)
    const bookingRes = await app.inject({
      method: 'POST',
      url: '/v1/partners/bookings',
      headers: {
        authorization: `Bearer ${buyerToken}`,
        'idempotency-key': `p4-insp-book-${makeSuffix()}`,
      },
      payload: {
        quoteId: inspectionQuote.quoteId,
        listingId: motorsListingId,
        conversationId: buyerConversationId,
        scheduledAt: futureDateIso,
        contactName: 'Rahul Nair',
        contactPhoneE164: '+919847012345',
      },
    });
    expect(bookingRes.statusCode).toBe(201);
    const booking = PartnerBookingDtoSchema.parse(bookingRes.json().data);
    expect(booking.status).toBe('CONFIRMED');

    // Before webhook completion, listing is NOT inspected
    const preInspectRes = await app.inject({
      method: 'GET',
      url: `/v1/listings/${motorsListingId}/inspection`,
    });
    expect(preInspectRes.statusCode).toBe(200);
    expect(preInspectRes.json().data.isInspected).toBe(false);
    expect(preInspectRes.json().data.badgeLabel).toBeNull();

    // 4. Inbound partner webhook (`POST /public/v1/partners/webhooks`)
    const nowIso = new Date().toISOString();
    const webhookPayload = {
      eventId: `evt_insp_pass_${makeSuffix()}`,
      eventType: 'partner.inspection.report_ready' as const,
      partnerId: booking.partnerId,
      partnerType: 'VEHICLE_INSPECTION' as const,
      bookingId: booking.id,
      externalReference: 'ext_insp_kl_9001',
      bookingStatus: 'COMPLETED' as const,
      sla: {
        promisedResponseMinutes: 60,
        promisedCompletionHours: 48,
        slaDueAt: booking.sla.slaDueAt,
        respondedAt: nowIso,
        completedAt: nowIso,
        status: 'MET' as const,
      },
      inspectionReport: {
        reportId: 'rep_auto_kl_9001',
        verdict: 'PASS' as const,
        overallScorePct: 94,
        checkpointsTotal: 140,
        checkpointsPassed: 134,
        majorIssuesCount: 0,
        highlights: [
          'Original factory paint verified',
          'Engine compression & OBD diagnostics clean',
        ],
        reportUrl: 'https://reports.onwaymarket.in/inspections/rep_auto_kl_9001',
        inspectedAt: nowIso,
        badgeEligible: true,
      },
      occurredAt: nowIso,
      signature: 'signed_via_x_sellox_partner_signature_header',
    };
    const rawWebhookJson = JSON.stringify(webhookPayload);

    // 4a. Missing signature -> 401
    const missingSigRes = await app.inject({
      method: 'POST',
      url: '/public/v1/partners/webhooks',
      headers: { 'content-type': 'application/json' },
      payload: rawWebhookJson,
    });
    expect(missingSigRes.statusCode).toBe(401);

    // 4b. Tampered signature -> 401
    const tamperedSigRes = await app.inject({
      method: 'POST',
      url: '/public/v1/partners/webhooks',
      headers: {
        'content-type': 'application/json',
        'x-sellox-partner-signature': 'a'.repeat(64),
      },
      payload: rawWebhookJson,
    });
    expect(tamperedSigRes.statusCode).toBe(401);

    // 4c. Valid HMAC-SHA256 signature -> 200 & issues "Inspected" badge
    const validSignature = computePartnerWebhookSignature(
      rawWebhookJson,
      PARTNER_WEBHOOK_TEST_SECRET,
    );
    const validWebhookRes = await app.inject({
      method: 'POST',
      url: '/public/v1/partners/webhooks',
      headers: {
        'content-type': 'application/json',
        'x-sellox-partner-signature': validSignature,
      },
      payload: rawWebhookJson,
    });
    expect(validWebhookRes.statusCode).toBe(200);
    const ack = PartnerWebhookAckResponseSchema.parse(
      validWebhookRes.json().data,
    );
    expect(ack.eventId).toBe(webhookPayload.eventId);

    // 4d. Duplicate webhook replay -> idempotent 200
    const replayWebhookRes = await app.inject({
      method: 'POST',
      url: '/public/v1/partners/webhooks',
      headers: {
        'content-type': 'application/json',
        'x-sellox-partner-signature': validSignature,
      },
      payload: rawWebhookJson,
    });
    expect(replayWebhookRes.statusCode).toBe(200);

    // 5. Verify "Inspected" badge on GET /v1/listings/:id/inspection AND GET /public/v1/listings/:id
    const postInspectRes = await app.inject({
      method: 'GET',
      url: `/v1/listings/${motorsListingId}/inspection`,
    });
    expect(postInspectRes.statusCode).toBe(200);
    const inspectionStatus = postInspectRes.json().data;
    expect(inspectionStatus.isInspected).toBe(true);
    expect(inspectionStatus.badgeLabel).toBe('Inspected');
    expect(inspectionStatus.status).toBe('COMPLETED');
    expect(inspectionStatus.inspectionReport.verdict).toBe('PASS');

    const publicListingAfterInspect = await app.inject({
      method: 'GET',
      url: `/public/v1/listings/${motorsListingId}`,
      headers: { 'x-api-key': partnerApiKey.plaintextKey },
    });
    expect(publicListingAfterInspect.statusCode).toBe(200);
    expect(publicListingAfterInspect.json().data.isInspected).toBe(true);
  });

  it('fails closed with 403 RESERVATIONS_COMPLIANCE_NOT_APPROVED when flag is unset/false, and executes PENDING_CAPTURE -> HELD -> RELEASED_TO_SELLER + <=5%/₹25k cap when enabled', async () => {
    // 1. Fail-closed when RESERVATIONS_COMPLIANCE_APPROVED is unset or 'false'
    for (const flagState of [undefined, 'false', '0', 'TRUE']) {
      if (flagState === undefined) {
        delete process.env.RESERVATIONS_COMPLIANCE_APPROVED;
      } else {
        process.env.RESERVATIONS_COMPLIANCE_APPROVED = flagState;
      }

      const blockedCreate = await app.inject({
        method: 'POST',
        url: '/v1/reservations',
        headers: { authorization: `Bearer ${buyerToken}` },
        payload: {
          listingId: motorsListingId,
          conversationId: buyerConversationId,
          listingPriceInr: 100_000,
          holdAmountInr: 5_000,
        },
      });
      expect(blockedCreate.statusCode).toBe(403);
      const errBody = blockedCreate.json().error;
      expect(errBody.code).toBe('FORBIDDEN');
      expect(errBody.message).toContain('RESERVATIONS_COMPLIANCE_NOT_APPROVED');
      expect(
        errBody.details.some(
          (d: { issue?: string }) =>
            d.issue === 'RESERVATIONS_COMPLIANCE_NOT_APPROVED',
        ),
      ).toBe(true);

      const blockedGet = await app.inject({
        method: 'GET',
        url: `/v1/reservations/${crypto.randomUUID()}`,
        headers: { authorization: `Bearer ${buyerToken}` },
      });
      expect(blockedGet.statusCode).toBe(403);
      expect(blockedGet.json().error.message).toContain(
        'RESERVATIONS_COMPLIANCE_NOT_APPROVED',
      );
    }

    // 2. Enable compliance gate explicitly
    process.env.RESERVATIONS_COMPLIANCE_APPROVED = 'true';

    // 2a. Enforce <= 5% listing price cap (listing ₹100,000 -> max ₹5,000; ₹6,000 rejected with 400)
    const overFivePctRes = await app.inject({
      method: 'POST',
      url: '/v1/reservations',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        listingId: motorsListingId,
        conversationId: buyerConversationId,
        listingPriceInr: 100_000,
        holdAmountInr: 6_000,
      },
    });
    expect(overFivePctRes.statusCode).toBe(400);
    expect(overFivePctRes.json().error.code).toBe('VALIDATION_ERROR');

    // 2b. Enforce <= ₹25,000 absolute cap (listing ₹1,000,000 -> 5% is ₹50,000, but ₹30,000 > ₹25,000 rejected with 400)
    const over25kRes = await app.inject({
      method: 'POST',
      url: '/v1/reservations',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        listingId: highValueListingId,
        conversationId: crypto.randomUUID(),
        listingPriceInr: 1_000_000,
        holdAmountInr: 30_000,
      },
    });
    expect(over25kRes.statusCode).toBe(400);
    expect(over25kRes.json().error.code).toBe('VALIDATION_ERROR');

    // 3. Create valid token hold (₹5,000 = 5% of ₹100,000 <= ₹25,000) -> PENDING_CAPTURE
    const createHoldRes = await app.inject({
      method: 'POST',
      url: '/v1/reservations',
      headers: {
        authorization: `Bearer ${buyerToken}`,
        'idempotency-key': `p4-rsv-create-${makeSuffix()}`,
      },
      payload: {
        listingId: motorsListingId,
        conversationId: buyerConversationId,
        listingPriceInr: 100_000,
        holdAmountInr: 5_000,
        holdDurationHours: 48,
        provider: 'RAZORPAY',
        complianceDisclosureAccepted: true,
      },
    });
    expect(createHoldRes.statusCode).toBe(201);
    const createdHold = ReservationHoldDtoSchema.parse(
      createHoldRes.json().data,
    );
    createdReservationIds.push(createdHold.id);
    expect(createdHold.status).toBe('PENDING_CAPTURE');
    expect(createdHold.holdAmountInr).toBe(5_000);

    // 4. Single active hold per listing enforced -> competing buyer rejected with 409 CONFLICT
    const competingHoldRes = await app.inject({
      method: 'POST',
      url: '/v1/reservations',
      headers: { authorization: `Bearer ${secondBuyerToken}` },
      payload: {
        listingId: motorsListingId,
        conversationId: crypto.randomUUID(),
        listingPriceInr: 100_000,
        holdAmountInr: 4_000,
      },
    });
    expect(competingHoldRes.statusCode).toBe(409);

    // 5. Capture payment -> PENDING_CAPTURE -> HELD & locks listing as RESERVED
    const captureEventId = `evt_rsv_cap_${makeSuffix()}`;
    const captureRes = await app.inject({
      method: 'POST',
      url: `/v1/reservations/${createdHold.id}/capture`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        providerEventId: captureEventId,
        providerPaymentId: 'pay_rsv_live_001',
      },
    });
    expect(captureRes.statusCode).toBe(200);
    const capturedHold = ReservationHoldDtoSchema.parse(captureRes.json().data);
    expect(capturedHold.status).toBe('HELD');
    expect(capturedHold.capturedAt).not.toBeNull();

    const reservedListing = await app.prisma.listing.findUniqueOrThrow({
      where: { id: motorsListingId },
      select: { status: true },
    });
    expect(reservedListing.status).toBe('RESERVED');

    // Outsider cannot read private reservation hold -> 403
    const outsiderGetRes = await app.inject({
      method: 'GET',
      url: `/v1/reservations/${createdHold.id}`,
      headers: { authorization: `Bearer ${outsiderToken}` },
    });
    expect(outsiderGetRes.statusCode).toBe(403);

    // Participant GET -> 200 HELD
    const sellerGetRes = await app.inject({
      method: 'GET',
      url: `/v1/reservations/${createdHold.id}`,
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(sellerGetRes.statusCode).toBe(200);
    expect(sellerGetRes.json().data.status).toBe('HELD');

    // 6. Release to seller -> HELD -> RELEASED_TO_SELLER & marks listing SOLD
    const releaseRes = await app.inject({
      method: 'POST',
      url: `/v1/reservations/${createdHold.id}/release`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        handoverConfirmationCode: '482910',
        notes: 'Vehicle inspected and documents handed over in person.',
      },
    });
    expect(releaseRes.statusCode).toBe(200);
    const releasedHold = ReservationHoldDtoSchema.parse(releaseRes.json().data);
    expect(releasedHold.status).toBe('RELEASED_TO_SELLER');
    expect(releasedHold.releasedAt).not.toBeNull();
    expect(releasedHold.refundedAt).toBeNull();

    const soldListing = await app.prisma.listing.findUniqueOrThrow({
      where: { id: motorsListingId },
      select: { status: true },
    });
    expect(soldListing.status).toBe('SOLD');

    // 7. Refund flow on second listing -> PENDING_CAPTURE -> HELD -> REFUNDED_TO_BUYER & unlocks listing to ACTIVE
    const createRefundableRes = await app.inject({
      method: 'POST',
      url: '/v1/reservations',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        listingId: refundableListingId,
        conversationId: crypto.randomUUID(),
        listingPriceInr: 200_000,
        holdAmountInr: 10_000,
      },
    });
    expect(createRefundableRes.statusCode).toBe(201);
    const refundableHold = ReservationHoldDtoSchema.parse(
      createRefundableRes.json().data,
    );
    createdReservationIds.push(refundableHold.id);

    const captureRefundableRes = await app.inject({
      method: 'POST',
      url: `/v1/reservations/${refundableHold.id}/capture`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        providerEventId: `evt_rsv_cap_ref_${makeSuffix()}`,
      },
    });
    expect(captureRefundableRes.statusCode).toBe(200);
    expect(captureRefundableRes.json().data.status).toBe('HELD');

    const refundRes = await app.inject({
      method: 'POST',
      url: `/v1/reservations/${refundableHold.id}/refund`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        reason: 'MUTUAL_CANCELLATION',
        notes: 'Seller and buyer agreed to cancel before handover.',
      },
    });
    expect(refundRes.statusCode).toBe(200);
    const refundedHold = ReservationHoldDtoSchema.parse(refundRes.json().data);
    expect(refundedHold.status).toBe('REFUNDED_TO_BUYER');
    expect(refundedHold.refundedAt).not.toBeNull();
    expect(refundedHold.releasedAt).toBeNull();
    expect(refundedHold.refundReason).toBe('MUTUAL_CANCELLATION');

    const unlockedListing = await app.prisma.listing.findUniqueOrThrow({
      where: { id: refundableListingId },
      select: { status: true },
    });
    expect(unlockedListing.status).toBe('ACTIVE');
  });
});
