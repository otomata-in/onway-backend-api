import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  queryClusterTiles,
  queryNearbySafeMeetSpots,
  resolveLaunchServiceBoundaryLocality,
  searchLocalities,
} from '../src/index.js';

const DB_URL =
  process.env.DATABASE_URL ??
  process.env.SELLOX_TEST_DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';

const db = new PrismaClient({ datasourceUrl: DB_URL });

const REQUIRED_P4_SLUGS = [
  // Kozhikode
  'cyberpark-kozhikode',
  'mavoor-road',
  'nadakkavu',
  'feroke',
  // Thrissur
  'swaraj-round',
  'punkunnam',
  'ollur',
  'guruvayur',
  // Coimbatore & Bengaluru corridor
  'rs-puram-coimbatore',
  'peelamedu',
  'indiranagar-bengaluru',
  'hsr-layout',
] as const;

beforeAll(async () => {
  await db.$connect();
});

afterAll(async () => {
  await db.$disconnect();
});

describe('P4-DB-01: Phase 4 Platform Tables (PublicApiKey, PartnerBooking, ReservationHold)', () => {
  it('supports PublicApiKey CRUD, unique keyHash constraint, and SANDBOX/STARTER/PARTNER tiers via Prisma Client', async () => {
    const owner = await db.user.findFirstOrThrow({
      where: { role: 'USER', status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });

    const hashA = crypto.createHash('sha256').update(`sx_pub_sbx_${crypto.randomUUID()}`).digest('hex');
    const hashB = crypto.createHash('sha256').update(`sx_pub_ptr_${crypto.randomUUID()}`).digest('hex');
    const createdIds: string[] = [];

    try {
      const sandboxKey = await db.publicApiKey.create({
        data: {
          ownerUserId: owner.id,
          name: 'Kozhikode Sandbox Portal Key',
          keyPrefix: 'sx_pub_sbx_9a1b',
          keyHash: hashA,
          tier: 'SANDBOX',
          rateLimitPerMin: 60,
          scopes: ['listings:read', 'market:read'],
        },
      });
      createdIds.push(sandboxKey.id);

      expect(sandboxKey.tier).toBe('SANDBOX');
      expect(sandboxKey.rateLimitPerMin).toBe(60);
      expect(sandboxKey.scopes).toEqual(['listings:read', 'market:read']);
      expect(sandboxKey.revokedAt).toBeNull();
      expect(sandboxKey.lastUsedAt).toBeNull();

      const partnerKey = await db.publicApiKey.create({
        data: {
          ownerUserId: owner.id,
          name: 'South India Logistics Partner Live Key',
          keyPrefix: 'sx_pub_ptr_4c2d',
          keyHash: hashB,
          tier: 'PARTNER',
          rateLimitPerMin: 1200,
          scopes: ['listings:read', 'market:read', 'partners:webhook'],
        },
      });
      createdIds.push(partnerKey.id);
      expect(partnerKey.tier).toBe('PARTNER');

      // Duplicate keyHash must fail unique constraint
      await expect(
        db.publicApiKey.create({
          data: {
            ownerUserId: owner.id,
            name: 'Duplicate Hash Key',
            keyPrefix: 'sx_pub_sbx_dup0',
            keyHash: hashA,
            tier: 'STARTER',
            rateLimitPerMin: 300,
          },
        }),
      ).rejects.toThrow();

      // Lifecycle touch + revocation
      const now = new Date();
      const updated = await db.publicApiKey.update({
        where: { id: sandboxKey.id },
        data: { lastUsedAt: now, revokedAt: now },
      });
      expect(updated.lastUsedAt).not.toBeNull();
      expect(updated.revokedAt).not.toBeNull();
    } finally {
      if (createdIds.length > 0) {
        await db.publicApiKey.deleteMany({ where: { id: { in: createdIds } } });
      }
    }
  });

  it('supports PartnerBooking lifecycle across MOVERS, VEHICLE_INSPECTION, and PROPERTY_LEGAL_CHECK via Prisma Client', async () => {
    const users = await db.user.findMany({
      where: { role: 'USER', status: 'ACTIVE', deletedAt: null },
      select: { id: true },
      take: 2,
    });
    const requesterId = users[0]!.id;

    const listing = await db.listing.findFirstOrThrow({
      where: { district: 'Kozhikode', status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });

    const createdIds: string[] = [];

    try {
      const moverBooking = await db.partnerBooking.create({
        data: {
          listingId: listing.id,
          requesterUserId: requesterId,
          partnerType: 'MOVERS',
          providerCode: 'porter_kerala',
          providerBookingRef: `PRT-${crypto.randomUUID().slice(0, 8)}`,
          status: 'QUOTED',
          quotedAmountInr: 1850,
          slaDueAt: new Date(Date.now() + 24 * 3_600_000),
        },
      });
      createdIds.push(moverBooking.id);
      expect(moverBooking.partnerType).toBe('MOVERS');
      expect(moverBooking.quotedAmountInr).toBe(1850);
      expect(moverBooking.inspectionBadgeIssued).toBe(false);

      const inspectionBooking = await db.partnerBooking.create({
        data: {
          listingId: listing.id,
          requesterUserId: requesterId,
          partnerType: 'VEHICLE_INSPECTION',
          providerCode: 'autocheck_kl',
          status: 'COMPLETED',
          quotedAmountInr: 999,
          inspectionBadgeIssued: true,
          reportSummaryJson: {
            overallGrade: 'A',
            checkpointsPassed: 142,
            checkpointsTotal: 150,
            odometerVerified: true,
          },
        },
      });
      createdIds.push(inspectionBooking.id);
      expect(inspectionBooking.partnerType).toBe('VEHICLE_INSPECTION');
      expect(inspectionBooking.inspectionBadgeIssued).toBe(true);

      const legalCheck = await db.partnerBooking.create({
        data: {
          listingId: listing.id,
          requesterUserId: requesterId,
          partnerType: 'PROPERTY_LEGAL_CHECK',
          providerCode: 'kerala_title_verify',
          status: 'REQUESTED',
          quotedAmountInr: 2499,
        },
      });
      createdIds.push(legalCheck.id);
      expect(legalCheck.partnerType).toBe('PROPERTY_LEGAL_CHECK');
    } finally {
      if (createdIds.length > 0) {
        await db.partnerBooking.deleteMany({ where: { id: { in: createdIds } } });
      }
    }
  });

  it('supports ReservationHold lifecycle and nullable unique providerEventId replay protection via Prisma Client', async () => {
    const listing = await db.listing.findFirstOrThrow({
      where: { district: 'Thrissur', status: 'ACTIVE', deletedAt: null },
      select: { id: true, sellerId: true },
    });

    const buyer = await db.user.findFirstOrThrow({
      where: {
        role: 'USER',
        status: 'ACTIVE',
        deletedAt: null,
        id: { not: listing.sellerId },
      },
      select: { id: true },
    });

    const conv = await db.conversation.create({
      data: {
        listingId: listing.id,
        buyerId: buyer.id,
        sellerId: listing.sellerId,
        status: 'OPEN',
        dealStage: 'AGREED',
      },
    });

    const eventId = `evt_rzp_${crypto.randomUUID()}`;
    const holdIds: string[] = [];

    try {
      // Multiple rows with null providerEventId are allowed (Postgres unique nullable semantics)
      const pendingHoldA = await db.reservationHold.create({
        data: {
          listingId: listing.id,
          conversationId: conv.id,
          buyerId: buyer.id,
          sellerId: listing.sellerId,
          amountInr: 2500,
          status: 'PENDING',
          providerOrderId: `order_${crypto.randomUUID().slice(0, 10)}`,
          providerEventId: null,
          expiresAt: new Date(Date.now() + 48 * 3_600_000),
        },
      });
      holdIds.push(pendingHoldA.id);

      const pendingHoldB = await db.reservationHold.create({
        data: {
          listingId: listing.id,
          conversationId: null,
          buyerId: buyer.id,
          sellerId: listing.sellerId,
          amountInr: 1500,
          status: 'PENDING',
          providerEventId: null,
          expiresAt: new Date(Date.now() + 24 * 3_600_000),
        },
      });
      holdIds.push(pendingHoldB.id);

      // Capture webhook sets unique providerEventId -> HELD -> RELEASED
      const held = await db.reservationHold.update({
        where: { id: pendingHoldA.id },
        data: { status: 'HELD', providerEventId: eventId },
      });
      expect(held.providerEventId).toBe(eventId);

      // Replaying the exact same providerEventId on another hold must be rejected by unique index
      await expect(
        db.reservationHold.update({
          where: { id: pendingHoldB.id },
          data: { providerEventId: eventId },
        }),
      ).rejects.toThrow();

      const released = await db.reservationHold.update({
        where: { id: pendingHoldA.id },
        data: { status: 'RELEASED', releasedAt: new Date() },
      });
      expect(released.status).toBe('RELEASED');
      expect(released.releasedAt).not.toBeNull();

      const refunded = await db.reservationHold.update({
        where: { id: pendingHoldB.id },
        data: { status: 'REFUNDED', refundedAt: new Date() },
      });
      expect(refunded.status).toBe('REFUNDED');
      expect(refunded.refundedAt).not.toBeNull();
    } finally {
      if (holdIds.length > 0) {
        await db.reservationHold.deleteMany({ where: { id: { in: holdIds } } });
      }
      await db.conversation.delete({ where: { id: conv.id } });
    }
  });
});

describe('P4-DB-01: Multi-City Kerala & South India Gazetteer, SafeMeetSpots & Supply Coexistence', () => {
  it('activates all 12 Kozhikode, Thrissur, Coimbatore & Bengaluru localities and resolves ST_Contains boundaries', async () => {
    const rows = await db.$queryRaw<
      Array<{
        slug: string;
        district: string;
        state: string;
        is_service_active: boolean;
        launch_phase: number;
      }>
    >`
      SELECT slug, district, state, is_service_active, launch_phase
      FROM public.localities
      WHERE slug = ANY(${[...REQUIRED_P4_SLUGS]}::text[])
    `;

    expect(rows).toHaveLength(REQUIRED_P4_SLUGS.length);
    for (const row of rows) {
      expect(row.is_service_active).toBe(true);
      expect(row.launch_phase).toBe(4);
    }

    // Gazetteer search across Kozhikode, Thrissur, Coimbatore & Bengaluru
    const cyberpark = await searchLocalities({ q: 'Cyberpark Kozhikode', onlyServiceActive: true }, db);
    expect(cyberpark[0]?.slug).toBe('cyberpark-kozhikode');

    const guruvayur = await searchLocalities({ q: 'Guruvayur', district: 'Thrissur', onlyServiceActive: true }, db);
    expect(guruvayur[0]?.slug).toBe('guruvayur');

    const coimbatore = await searchLocalities({ q: 'RS Puram', district: 'Coimbatore', onlyServiceActive: true }, db);
    expect(coimbatore[0]?.slug).toBe('rs-puram-coimbatore');

    const indiranagar = await searchLocalities({ q: 'Indiranagar', onlyServiceActive: true }, db);
    expect(indiranagar[0]?.slug).toBe('indiranagar-bengaluru');

    // Launch service boundary resolution across all 4 new multi-city metros
    const kkdRes = await resolveLaunchServiceBoundaryLocality(11.2476, 75.8341, db);
    expect(kkdRes.inside).toBe(true);
    expect(kkdRes.district).toBe('Kozhikode');

    const tcrRes = await resolveLaunchServiceBoundaryLocality(10.5276, 76.2144, db);
    expect(tcrRes.inside).toBe(true);
    expect(tcrRes.district).toBe('Thrissur');

    const cbeRes = await resolveLaunchServiceBoundaryLocality(11.0283, 77.0028, db);
    expect(cbeRes.inside).toBe(true);
    expect(cbeRes.district).toBe('Coimbatore');

    const blrRes = await resolveLaunchServiceBoundaryLocality(12.9784, 77.6408, db);
    expect(blrRes.inside).toBe(true);
    expect(blrRes.district).toBe('Bengaluru');
  });

  it('provides verified SafeMeetSpots in Kozhikode & Thrissur ordered nearest-first', async () => {
    const kozhikodeSpots = await queryNearbySafeMeetSpots(
      { lat: 11.248, lng: 75.834, radiusM: 15_000, limit: 10 },
      db,
    );
    expect(kozhikodeSpots.length).toBeGreaterThanOrEqual(3);
    expect(kozhikodeSpots.some((s) => s.spotType === 'TECHPARK_GATE')).toBe(true);
    expect(kozhikodeSpots.some((s) => s.spotType === 'MALL')).toBe(true);
    expect(kozhikodeSpots.some((s) => s.spotType === 'POLICE_AID')).toBe(true);

    const thrissurSpots = await queryNearbySafeMeetSpots(
      { lat: 10.5276, lng: 76.2144, radiusM: 15_000, limit: 10 },
      db,
    );
    expect(thrissurSpots.length).toBeGreaterThanOrEqual(3);
    expect(thrissurSpots.some((s) => s.spotType === 'POLICE_AID')).toBe(true);
    expect(thrissurSpots.some((s) => s.spotType === 'MALL')).toBe(true);
  });

  it('preserves all >= 1,075 TVM + Kochi rows alongside >= 120 active multi-city listings across all 10 modes', async () => {
    const counts = await db.$queryRaw<
      Array<{
        tvm_active: number;
        kochi_active: number;
        p4_multicity_active: number;
        p4_modes: number;
        kozhikode_active: number;
        thrissur_p4_active: number;
        coimbatore_active: number;
        bengaluru_active: number;
        bad_fuzz_p4: number;
        underage_pets: number;
        bad_free_price: number;
      }>
    >`
      SELECT
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Thiruvananthapuram' AND status = 'ACTIVE' AND deleted_at IS NULL) AS tvm_active,
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kochi_active,
        (
          SELECT COUNT(*)::int
          FROM public.listings l
          JOIN public.localities loc ON loc.id = l.locality_id
          WHERE loc.slug = ANY(${[...REQUIRED_P4_SLUGS]}::text[])
            AND l.status = 'ACTIVE'
            AND l.deleted_at IS NULL
        ) AS p4_multicity_active,
        (
          SELECT COUNT(DISTINCT l.mode_key)::int
          FROM public.listings l
          JOIN public.localities loc ON loc.id = l.locality_id
          WHERE loc.slug = ANY(${[...REQUIRED_P4_SLUGS]}::text[])
            AND l.status = 'ACTIVE'
            AND l.deleted_at IS NULL
        ) AS p4_modes,
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Kozhikode' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kozhikode_active,
        (
          SELECT COUNT(*)::int
          FROM public.listings l
          JOIN public.localities loc ON loc.id = l.locality_id
          WHERE loc.district = 'Thrissur'
            AND loc.launch_phase = 4
            AND l.status = 'ACTIVE'
            AND l.deleted_at IS NULL
        ) AS thrissur_p4_active,
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Coimbatore' AND status = 'ACTIVE' AND deleted_at IS NULL) AS coimbatore_active,
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Bengaluru' AND status = 'ACTIVE' AND deleted_at IS NULL) AS bengaluru_active,
        (
          SELECT COUNT(*)::int
          FROM public.listings l
          JOIN public.localities loc ON loc.id = l.locality_id
          WHERE loc.slug = ANY(${[...REQUIRED_P4_SLUGS]}::text[])
            AND l.location_precision = 'APPROXIMATE'
            AND NOT (ST_Distance(l.location, l.public_location) BETWEEN 249 AND 601)
        ) AS bad_fuzz_p4,
        (
          SELECT COUNT(*)::int
          FROM public.listings
          WHERE mode_key = 'pets'
            AND (
              NOT ((attributes ->> 'age_weeks') ~ '^[0-9]+$')
              OR (attributes ->> 'age_weeks')::int < 8
            )
        ) AS underage_pets,
        (
          SELECT COUNT(*)::int
          FROM public.listings
          WHERE mode_key = 'free'
            AND (listing_type <> 'GIVEAWAY' OR price_inr <> 0)
        ) AS bad_free_price
    `;

    const c = counts[0]!;
    // Existing TVM (517) + Kochi (559) >= 1,075 preserved intact
    expect(c.tvm_active).toBeGreaterThanOrEqual(517);
    expect(c.kochi_active).toBeGreaterThanOrEqual(558);
    expect(c.tvm_active + c.kochi_active).toBeGreaterThanOrEqual(1075);

    // >= 120 active multi-city Phase 4 listings across all 10 modes
    expect(c.p4_multicity_active).toBeGreaterThanOrEqual(120);
    expect(c.p4_modes).toBe(10);
    expect(c.kozhikode_active).toBeGreaterThanOrEqual(40);
    expect(c.thrissur_p4_active).toBeGreaterThanOrEqual(40);
    expect(c.coimbatore_active).toBeGreaterThanOrEqual(20);
    expect(c.bengaluru_active).toBeGreaterThanOrEqual(20);

    // Safety & location privacy invariants
    expect(c.bad_fuzz_p4).toBe(0);
    expect(c.underage_pets).toBe(0);
    expect(c.bad_free_price).toBe(0);

    // South India multi-city map clustering works seamlessly across states
    const southIndiaClusters = await queryClusterTiles(
      {
        zoom: 7,
        minLng: 75.5,
        minLat: 8.2,
        maxLng: 78.0,
        maxLat: 13.2,
        subdivisions: 8,
      },
      db,
    );
    expect(southIndiaClusters.totalMatched).toBeGreaterThanOrEqual(1200);
  });
});
