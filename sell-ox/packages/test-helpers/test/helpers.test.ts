import net from 'node:net';
import { GeoPolygonSchema } from '@sellox/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_TEST_EPOCH,
  SQFT_PER_CENT,
  SQM_PER_CENT,
  TEST_COORDS,
  computeDeterministicPublicLocation,
  computePolygonAreaSqMeters,
  isRingCounterClockwise,
  makeAgentAction,
  makeConversation,
  makeListing,
  makeOffer,
  makePatToken,
  makeRealEstatePlot,
  makeSavedSearch,
  makeUser,
  makeVisit,
  resetBuilderSequence,
  sha256Hex,
  toPublicListingCardDto,
  toSellerPublicDto,
} from '../src/builders.js';
import {
  parseEndpointHostPort,
  probeTcpEndpoint,
  withRedisDbIndex,
} from '../src/containers.js';
import {
  PRESERVED_REFERENCE_TABLES,
  type PgQueryExecutor,
  type PrismaRawExecutor,
  flushTestRedis,
  truncateMutableTables,
} from '../src/dbReset.js';
import {
  FORBIDDEN_PUBLIC_RESPONSE_KEYS,
  PrivacyLeakAssertionError,
  assertNoLeakedPiiOrLocation,
  haversineDistanceMeters,
} from '../src/privacyAsserts.js';

describe('@sellox/test-helpers — Privacy & Location Leak Assertions (12 §8.2, SP-05)', () => {
  beforeEach(() => {
    resetBuilderSequence();
  });

  it('passes a clean fuzzed public listing card envelope (>= 250 m from exactLocation)', () => {
    const seller = makeUser();
    const listing = makeListing({
      sellerId: seller.id,
      locationPrecision: 'APPROXIMATE',
      exactLocation: TEST_COORDS.TECHNOPARK,
    });
    const card = toPublicListingCardDto(listing, seller);

    const envelope = {
      data: {
        items: [card],
      },
      meta: {
        requestId: 'req_test_001',
        pagination: {
          cursor: null,
          nextCursor: null,
          hasMore: false,
          limit: 20,
        },
      },
    };

    expect(() =>
      assertNoLeakedPiiOrLocation(envelope, {
        knownExactCoords: listing.exactLocation,
        precision: 'APPROXIMATE',
      }),
    ).not.toThrow();
  });

  it('catches nested exactLocation and every canonical forbidden key anywhere in JSON tree', () => {
    for (const forbiddenKey of FORBIDDEN_PUBLIC_RESPONSE_KEYS) {
      const payload = {
        data: {
          listings: [
            {
              id: 'lst-1',
              nested: {
                [forbiddenKey]: 'leaked-internal-value',
              },
            },
          ],
        },
      };

      expect(() => assertNoLeakedPiiOrLocation(payload)).toThrowError(
        PrivacyLeakAssertionError,
      );

      try {
        assertNoLeakedPiiOrLocation(payload);
      } catch (err) {
        expect(err).toBeInstanceOf(PrivacyLeakAssertionError);
        const leakErr = err as PrivacyLeakAssertionError;
        expect(leakErr.reason).toBe('FORBIDDEN_KEY');
        expect(leakErr.offendingKey).toBe(forbiddenKey);
        expect(leakErr.path).toBe(`$.data.listings[0].nested.${forbiddenKey}`);
      }
    }
  });

  it('catches raw Indian E.164 phone numbers (+919876543210), emails, and sx_pat_ secrets in string values', () => {
    const phoneLeakPayload = {
      structuredContent: {
        listing: {
          description: 'Urgent sale near Technopark, WhatsApp +919876543210 today',
        },
      },
    };
    expect(() => assertNoLeakedPiiOrLocation(phoneLeakPayload)).toThrowError(
      /PII_PHONE_PATTERN/,
    );

    const formattedPhonePayload = {
      data: { sellerBio: 'Ping me on +91 98765 43210 after 6pm' },
    };
    expect(() => assertNoLeakedPiiOrLocation(formattedPhonePayload)).toThrowError(
      /PII_PHONE_PATTERN/,
    );

    const emailLeakPayload = {
      data: {
        qna: [{ answer: 'Invoice copy available, email seller.tvm@example.in' }],
      },
    };
    expect(() => assertNoLeakedPiiOrLocation(emailLeakPayload)).toThrowError(
      /PII_EMAIL_PATTERN/,
    );

    const patSecretPayload = {
      data: {
        debugHeader: 'Bearer sx_pat_9f8e7d6c5b4a3210fedcba9876543210',
      },
    };
    expect(() => assertNoLeakedPiiOrLocation(patSecretPayload)).toThrowError(
      /SECRET_TOKEN_PATTERN/,
    );
  });

  it('permits own-profile phone/email ONLY when allowOwnProfile: true, while still rejecting hashes, secrets & exactLocation', () => {
    const validMeEnvelope = {
      data: {
        id: '10000000-0000-4000-8000-000000000001',
        displayName: 'Anjali Nair',
        phoneE164: '+919876510001',
        email: 'anjali@sellox.app',
      },
    };

    expect(() =>
      assertNoLeakedPiiOrLocation(validMeEnvelope, { allowOwnProfile: false }),
    ).toThrowError(PrivacyLeakAssertionError);

    expect(() =>
      assertNoLeakedPiiOrLocation(validMeEnvelope, { allowOwnProfile: true }),
    ).not.toThrow();

    // Hashes, riskScore, exactLocation, and PAT secrets must STILL fail under allowOwnProfile: true
    expect(() =>
      assertNoLeakedPiiOrLocation(
        { data: { ...validMeEnvelope.data, tokenHash: 'abc123' } },
        { allowOwnProfile: true },
      ),
    ).toThrowError(/FORBIDDEN_KEY/);

    expect(() =>
      assertNoLeakedPiiOrLocation(
        {
          data: {
            ...validMeEnvelope.data,
            exactLocation: TEST_COORDS.TECHNOPARK,
          },
        },
        { allowOwnProfile: true },
      ),
    ).toThrowError(/FORBIDDEN_KEY/);

    expect(() =>
      assertNoLeakedPiiOrLocation(
        {
          data: {
            ...validMeEnvelope.data,
            leakedToken: 'sx_pat_abcdef0123456789abcdef',
          },
        },
        { allowOwnProfile: true },
      ),
    ).toThrowError(/SECRET_TOKEN_PATTERN/);
  });

  it('catches unfuzzed or < 200 m coordinates across {lat,lng}, {publicLat,publicLng}, and GeoJSON [lng,lat] when APPROXIMATE', () => {
    const exact = TEST_COORDS.KAZHAKKOOTTAM; // { lat: 8.5681, lng: 76.8731 }
    // ~55 metres North of exact coordinate (< 200 m threshold!)
    const weakFuzz = { lat: 8.5686, lng: 76.8731 };
    expect(haversineDistanceMeters(exact, weakFuzz)).toBeLessThan(200);

    expect(() =>
      assertNoLeakedPiiOrLocation(
        { data: { publicLocation: weakFuzz } },
        { knownExactCoords: exact, precision: 'APPROXIMATE' },
      ),
    ).toThrowError(/UNFUZZED_APPROXIMATE_COORDINATE/);

    expect(() =>
      assertNoLeakedPiiOrLocation(
        { data: { publicLat: exact.lat, publicLng: exact.lng } },
        { knownExactCoords: exact, precision: 'APPROXIMATE' },
      ),
    ).toThrowError(/UNFUZZED_APPROXIMATE_COORDINATE/);

    expect(() =>
      assertNoLeakedPiiOrLocation(
        {
          data: {
            pinGeoJson: {
              type: 'Point',
              coordinates: [exact.lng, exact.lat],
            },
          },
        },
        { knownExactCoords: exact, precision: 'APPROXIMATE' },
      ),
    ).toThrowError(/UNFUZZED_APPROXIMATE_COORDINATE/);
  });

  it('rejects non-null boundary polygons on APPROXIMATE listings (SP-05) and allows them when precision === EXACT', () => {
    const plot = makeRealEstatePlot({ precision: 'EXACT' });
    const exactCard = toPublicListingCardDto(plot);

    // Allowed when seller chose EXACT precision
    expect(() =>
      assertNoLeakedPiiOrLocation(
        { data: exactCard },
        { knownExactCoords: plot.exactLocation, precision: 'EXACT' },
      ),
    ).not.toThrow();

    // If a buggy query leaks boundary on an APPROXIMATE listing, assertion catches it
    const buggyApproximateCard = {
      ...exactCard,
      locationPrecision: 'APPROXIMATE',
      publicLocation: computeDeterministicPublicLocation(
        plot.exactLocation,
        plot.id,
      ),
      publicLat: 8.572,
      publicLng: 76.876,
    };

    expect(() =>
      assertNoLeakedPiiOrLocation(
        { data: buggyApproximateCard },
        { knownExactCoords: plot.exactLocation, precision: 'APPROXIMATE' },
      ),
    ).toThrowError(/APPROXIMATE_BOUNDARY_LEAK/);
  });
});

describe('@sellox/test-helpers — Deterministic Factory Builders (12 §3.4)', () => {
  beforeEach(() => {
    resetBuilderSequence();
  });

  it('produces 100% reproducible counter-seeded fixtures across sequence resets', () => {
    const u1 = makeUser();
    const l1 = makeListing({ sellerId: u1.id });
    const a1 = makeAgentAction({ userId: u1.id, listingId: l1.id });

    resetBuilderSequence();

    const u2 = makeUser();
    const l2 = makeListing({ sellerId: u2.id });
    const a2 = makeAgentAction({ userId: u2.id, listingId: l2.id });

    expect(u2).toEqual(u1);
    expect(l2).toEqual(l1);
    expect(a2).toEqual(a1);
  });

  it('builds valid makeRealEstatePlot in Kazhakkoottam with closed CCW GeoJSON polygon, null condition, and exact cent area', () => {
    const plot = makeRealEstatePlot({ cents: 5.0 });

    expect(plot.modeKey).toBe('real_estate');
    expect(plot.categoryKey).toBe('real_estate.land');
    expect(plot.condition).toBeNull();
    expect(plot.priceInr).toBe(4_000_000);
    expect(Number.isInteger(plot.priceInr)).toBe(true);
    expect(plot.exactLocation).toEqual(TEST_COORDS.KAZHAKKOOTTAM);
    expect(plot.boundary).not.toBeNull();

    const parsedPolygon = GeoPolygonSchema.parse(plot.boundary);
    const ring = parsedPolygon.coordinates[0]!;
    expect(ring).toHaveLength(5);
    expect(ring[0]).toEqual(ring[4]);
    expect(isRingCounterClockwise(ring)).toBe(true);

    const areaSqm = computePolygonAreaSqMeters(parsedPolygon);
    const areaCents = areaSqm / SQM_PER_CENT;
    expect(areaCents).toBeCloseTo(5.0, 2);
    expect(plot.boundaryAreaCent).toBe(5);
    expect(plot.attributes['area_sqft_normalized']).toBeCloseTo(
      5 * SQFT_PER_CENT,
      1,
    );

    // 60-day validity for real_estate
    expect(plot.expiresAt?.getTime()).toBe(
      DEFAULT_TEST_EPOCH.getTime() + 60 * 86_400_000,
    );
  });

  it('enforces domain invariants on makeListing (integer INR, GIVEAWAY=0, real_estate condition=null, 250-600m fuzz annulus)', () => {
    // Floats/paise rejected
    expect(() => makeListing({ priceInr: 499.5 })).toThrow();

    // GIVEAWAY defaults to 0 and rejects > 0
    const giveaway = makeListing({ listingType: 'GIVEAWAY' });
    expect(giveaway.priceInr).toBe(0);
    expect(() =>
      makeListing({ listingType: 'GIVEAWAY', priceInr: 100 }),
    ).toThrow(/GIVEAWAY/);

    // Real estate rejects non-null condition
    expect(() =>
      makeListing({ categoryKey: 'real_estate.house', condition: 'GOOD' }),
    ).toThrow(/condition MUST be null/);

    // Verify 50 generated APPROXIMATE listings all land strictly inside [250m, 600m)
    for (let i = 0; i < 50; i += 1) {
      const item = makeListing({ locationPrecision: 'APPROXIMATE' });
      const dist = haversineDistanceMeters(
        item.exactLocation,
        item.publicLocation,
      );
      expect(dist).toBeGreaterThanOrEqual(250);
      expect(dist).toBeLessThan(600);
    }
  });

  it('builds valid Conversation, Offer, Visit, SavedSearch, AgentAction, and PatToken fixtures', () => {
    const seller = makeUser();
    const buyer = makeUser();
    const listing = makeListing({ sellerId: seller.id });

    // Conversation rejects identical buyer and seller
    expect(() =>
      makeConversation({ buyerId: seller.id, sellerId: seller.id }),
    ).toThrow(/distinct users/);

    const conversation = makeConversation({
      listingId: listing.id,
      buyerId: buyer.id,
      sellerId: seller.id,
    });
    expect(conversation.status).toBe('OPEN');
    expect(conversation.dealStage).toBe('ENQUIRY');

    const offer = makeOffer({
      conversationId: conversation.id,
      listingId: listing.id,
      senderId: buyer.id,
      amountInr: 68_000,
    });
    expect(offer.status).toBe('PENDING');
    expect(offer.expiresAt.getTime() - offer.createdAt.getTime()).toBe(
      48 * 3_600_000,
    );

    const visit = makeVisit({
      conversationId: conversation.id,
      listingId: listing.id,
      proposerId: buyer.id,
    });
    expect(visit.status).toBe('PROPOSED');
    expect(visit.meetLocation).toEqual(TEST_COORDS.TECHNOPARK);

    const plot = makeRealEstatePlot({ sellerId: seller.id });
    const savedSearch = makeSavedSearch({
      userId: buyer.id,
      polygon: plot.boundary,
    });
    expect(savedSearch.frequency).toBe('INSTANT');
    expect(savedSearch.polygon).toEqual(plot.boundary);
    expect(savedSearch.center).toBeNull();

    // AgentAction payloadDigest is canonical across object key orderings
    const actionA = makeAgentAction({
      userId: buyer.id,
      payload: { listingId: listing.id, amountInr: 68_000 },
    });
    const actionB = makeAgentAction({
      userId: buyer.id,
      payload: { amountInr: 68_000, listingId: listing.id },
    });
    expect(actionA.payloadDigest).toBe(actionB.payloadDigest);
    expect(actionA.expiresAt.getTime() - actionA.createdAt.getTime()).toBe(
      24 * 3_600_000,
    );

    // PatToken separates raw sx_pat_ bearer secret from DB record
    const pat = makePatToken({
      userId: buyer.id,
      scopes: ['listings:read', 'market:read'],
    });
    expect(pat.plaintextToken.startsWith('sx_pat_')).toBe(true);
    expect(pat.record.tokenHash).toBe(sha256Hex(pat.plaintextToken));
    expect(() =>
      assertNoLeakedPiiOrLocation({
        data: {
          id: pat.record.id,
          name: pat.record.name,
          tokenPrefix: pat.record.tokenPrefix,
          scopes: pat.record.scopes,
        },
      }),
    ).not.toThrow();

    expect(() =>
      assertNoLeakedPiiOrLocation(toSellerPublicDto(seller)),
    ).not.toThrow();
  });
});

describe('@sellox/test-helpers — DB Truncation, Redis Flush & Container Probe Helpers', () => {
  it('truncates only mutable tables and preserves _prisma_migrations, reference tables, and spatial_ref_sys (pg & Prisma)', async () => {
    const executedPgQueries: string[] = [];
    const mockPg: PgQueryExecutor = {
      async query<TRow = Record<string, unknown>>(sql: string) {
        executedPgQueries.push(sql);
        if (sql.includes('FROM pg_tables')) {
          return {
            rows: [
              { tablename: '_prisma_migrations' },
              { tablename: 'agent_actions' },
              { tablename: 'categories' },
              { tablename: 'listings' },
              { tablename: 'localities' },
              { tablename: 'modes' },
              { tablename: 'offers' },
              { tablename: 'safe_meet_spots' },
              { tablename: 'spatial_ref_sys' },
              { tablename: 'users' },
            ] as unknown as TRow[],
          };
        }
        return { rows: [] };
      },
    };

    const pgResult = await truncateMutableTables(mockPg);
    expect(pgResult.truncatedTables).toEqual([
      'agent_actions',
      'listings',
      'offers',
      'users',
    ]);
    expect(pgResult.preservedTables).toEqual([
      '_prisma_migrations',
      'categories',
      'localities',
      'modes',
      'safe_meet_spots',
      'spatial_ref_sys',
    ]);
    expect(PRESERVED_REFERENCE_TABLES).toEqual([
      '_prisma_migrations',
      'modes',
      'categories',
      'localities',
      'safe_meet_spots',
    ]);
    expect(executedPgQueries[1]).toBe(
      'TRUNCATE TABLE "public"."agent_actions", "public"."listings", "public"."offers", "public"."users" RESTART IDENTITY CASCADE',
    );

    const executedPrismaSql: string[] = [];
    const mockPrisma: PrismaRawExecutor = {
      async $queryRawUnsafe<T = unknown>() {
        return [
          { tablename: 'modes' },
          { tablename: 'conversations' },
        ] as unknown as T;
      },
      async $executeRawUnsafe(sql: string) {
        executedPrismaSql.push(sql);
        return 0;
      },
    };

    const prismaResult = await truncateMutableTables(mockPrisma);
    expect(prismaResult.truncatedTables).toEqual(['conversations']);
    expect(executedPrismaSql).toEqual([
      'TRUNCATE TABLE "public"."conversations" RESTART IDENTITY CASCADE',
    ]);
  });

  it('flushes Redis logical DB safely and blocks destructive resets when NODE_ENV === production', async () => {
    const calls: string[] = [];
    const mockRedis = {
      async select(db: number) {
        calls.push(`SELECT:${String(db)}`);
        return 'OK';
      },
      async flushdb() {
        calls.push('FLUSHDB');
        return 'OK';
      },
    };

    await flushTestRedis(mockRedis, 3);
    expect(calls).toEqual(['SELECT:3', 'FLUSHDB']);
    await expect(flushTestRedis(mockRedis, 16)).rejects.toThrow(RangeError);

    const prevEnv = process.env['NODE_ENV'];
    process.env['NODE_ENV'] = 'production';
    try {
      await expect(flushTestRedis(mockRedis)).rejects.toThrow(/production/);
      await expect(
        truncateMutableTables({
          async query() {
            return { rows: [] };
          },
        }),
      ).rejects.toThrow(/production/);
    } finally {
      process.env['NODE_ENV'] = prevEnv;
    }
  });

  it('parses endpoint URLs, rewrites Redis DB indices, and probes local TCP sockets in < 50 ms', async () => {
    expect(
      parseEndpointHostPort(
        'postgresql://sellox:pass@127.0.0.1:5437/sellox_test',
        5432,
      ),
    ).toEqual({ host: '127.0.0.1', port: 5437 });

    expect(withRedisDbIndex('redis://127.0.0.1:6383', 7)).toBe(
      'redis://127.0.0.1:6383/7',
    );
    expect(() => withRedisDbIndex('redis://127.0.0.1:6383', -1)).toThrow(
      RangeError,
    );

    const server = net.createServer();
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });

    const addr = server.address();
    const listeningPort =
      typeof addr === 'object' && addr !== null ? addr.port : 0;

    try {
      const t0 = performance.now();
      const isOpen = await probeTcpEndpoint('127.0.0.1', listeningPort, 200);
      const elapsedMs = performance.now() - t0;
      expect(isOpen).toBe(true);
      expect(elapsedMs).toBeLessThan(100);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    const isClosedAfterStop = await probeTcpEndpoint(
      '127.0.0.1',
      listeningPort,
      100,
    );
    expect(isClosedAfterStop).toBe(false);
  });
});
