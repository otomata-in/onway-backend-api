import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';
import {
  checkReviewEligibility,
  getVisitById,
  listConversationVisits,
  listUserReviews,
  lngLatToTileXY,
  queryClusterTiles,
  queryNearbySafeMeetSpots,
  recomputeUserRatingStats,
  resolveLaunchServiceBoundaryLocality,
  searchLocalities,
  submitReviewWithAtomicRating,
  suggestSafeMeetSpotsForConversation,
  tileXYToBounds,
} from '../src/index.js';

const DB_URL =
  process.env.DATABASE_URL ??
  process.env.SELLOX_TEST_DATABASE_URL ??
  'postgresql://sellox:sellox_dev_password@127.0.0.1:5436/sellox';

const db = new PrismaClient({ datasourceUrl: DB_URL });

function collectKeys(value: unknown, out: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const v of value) collectKeys(v, out);
  } else if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out.add(k);
      collectKeys(v, out);
    }
  }
  return out;
}

function expectNoPrivateLocationOrPii(result: unknown): void {
  const keys = collectKeys(result);
  expect(keys.has('location')).toBe(false);
  expect(keys.has('exactLocation')).toBe(false);
  expect(keys.has('exact_location')).toBe(false);
  expect(keys.has('phoneE164')).toBe(false);
  expect(keys.has('phone_e164')).toBe(false);
  expect(keys.has('email')).toBe(false);
}

beforeAll(async () => {
  await db.$connect();
});

afterAll(async () => {
  await db.$disconnect();
});

describe('P3-DB-01: Kochi/Ernakulam seed & Thiruvananthapuram coexistence', () => {
  it('preserves Thiruvananthapuram supply alongside >= 500 active Kochi listings across all 10 modes', async () => {
    const counts = await db.$queryRaw<
      Array<{
        kochi_active: number;
        tvm_active: number;
        kochi_modes: number;
        enabled_modes: number;
      }>
    >`
      SELECT
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kochi_active,
        (SELECT COUNT(*)::int FROM public.listings WHERE district = 'Thiruvananthapuram' AND status = 'ACTIVE' AND deleted_at IS NULL) AS tvm_active,
        (SELECT COUNT(DISTINCT mode_key)::int FROM public.listings WHERE district = 'Ernakulam' AND status = 'ACTIVE' AND deleted_at IS NULL) AS kochi_modes,
        (SELECT COUNT(*)::int FROM public.modes WHERE enabled = true) AS enabled_modes
    `;

    const summary = counts[0]!;
    expect(summary.kochi_active).toBeGreaterThanOrEqual(500);
    expect(summary.tvm_active).toBeGreaterThanOrEqual(300);
    expect(summary.kochi_modes).toBe(10);
    expect(summary.enabled_modes).toBe(11); // 'all' + 10 concrete modes
  });

  it('activates all 12 Kochi/Ernakulam service localities and resolves Kochi launch boundaries', async () => {
    const requiredSlugs = [
      'kakkanad-infopark',
      'edappally',
      'kaloor',
      'panampilly-nagar',
      'fort-kochi',
      'aluva',
      'vyttila',
      'marine-drive',
      'palarivattom',
      'thrippunithura',
      'kalamassery',
      'kadavanthra',
    ];

    const rows = await db.$queryRaw<Array<{ slug: string; is_service_active: boolean }>>`
      SELECT slug, is_service_active
      FROM public.localities
      WHERE district = 'Ernakulam'
        AND slug = ANY(${requiredSlugs}::text[])
    `;

    expect(rows).toHaveLength(requiredSlugs.length);
    for (const row of rows) {
      expect(row.is_service_active).toBe(true);
    }

    const kakkanadSearch = await searchLocalities(
      { q: 'Infopark', district: 'Ernakulam', onlyServiceActive: true },
      db,
    );
    expect(kakkanadSearch.length).toBeGreaterThan(0);
    expect(kakkanadSearch[0]!.slug).toBe('kakkanad-infopark');

    const resolution = await resolveLaunchServiceBoundaryLocality(10.0099, 76.3616, db);
    expect(resolution.inside).toBe(true);
    expect(resolution.district).toBe('Ernakulam');
  });

  it('enforces pets >= 8 weeks legal domestic, free GIVEAWAY priceInr=0, and 250-600m APPROXIMATE fuzzing', async () => {
    const checks = await db.$queryRaw<
      Array<{
        underage_pets: number;
        bad_free_price: number;
        bad_fuzz_kochi: number;
        bad_re_condition: number;
      }>
    >`
      SELECT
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
        ) AS bad_free_price,
        (
          SELECT COUNT(*)::int
          FROM public.listings
          WHERE district = 'Ernakulam'
            AND location_precision = 'APPROXIMATE'
            AND NOT (ST_Distance(location, public_location) BETWEEN 249 AND 601)
        ) AS bad_fuzz_kochi,
        (
          SELECT COUNT(*)::int
          FROM public.listings
          WHERE district = 'Ernakulam'
            AND mode_key = 'real_estate'
            AND condition IS NOT NULL
        ) AS bad_re_condition
    `;

    const c = checks[0]!;
    expect(c.underage_pets).toBe(0);
    expect(c.bad_free_price).toBe(0);
    expect(c.bad_fuzz_kochi).toBe(0);
    expect(c.bad_re_condition).toBe(0);
  });
});

describe('P3-DB-01: clusterTiles 250k-scale WebMercator / ST_SnapToGrid query', () => {
  it('clusters Kochi viewport fast (< 250ms) with min/max prices and zero leaked exact coordinates', async () => {
    const t0 = performance.now();
    const res = await queryClusterTiles(
      {
        zoom: 11,
        minLng: 76.22,
        minLat: 9.91,
        maxLng: 76.44,
        maxLat: 10.14,
        subdivisions: 8,
      },
      db,
    );
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(250);
    expect(res.totalMatched).toBeGreaterThanOrEqual(500);
    expect(res.clusters.length + res.singlePins.length).toBeGreaterThan(0);
    expect(res.clusters.length).toBeGreaterThan(0);

    for (const cluster of res.clusters) {
      expect(cluster.count).toBeGreaterThanOrEqual(2);
      expect(cluster.minPriceInr).toBeLessThanOrEqual(cluster.maxPriceInr);
      expect(cluster.centroid.lat).toBeGreaterThanOrEqual(cluster.bounds.minLat - 1e-6);
      expect(cluster.centroid.lat).toBeLessThanOrEqual(cluster.bounds.maxLat + 1e-6);
    }

    expectNoPrivateLocationOrPii(res);
  });

  it('supports slippy-map WebMercator (zoom, tileX, tileY) lookup and returns single-pin public summaries', async () => {
    // High-zoom tile centered over Kakkanad Infopark
    const sample = await db.$queryRaw<
      Array<{ id: string; public_lat: number; public_lng: number; exact_lat: number; exact_lng: number }>
    >`
      SELECT
        id::text AS id,
        public_lat,
        public_lng,
        ST_Y(location::geometry)::double precision AS exact_lat,
        ST_X(location::geometry)::double precision AS exact_lng
      FROM public.listings
      WHERE district = 'Ernakulam'
        AND status = 'ACTIVE'
        AND location_precision = 'APPROXIMATE'
        AND deleted_at IS NULL
      LIMIT 1
    `;
    const target = sample[0]!;
    const tile = lngLatToTileXY(target.public_lat, target.public_lng, 18);
    const bounds = tileXYToBounds(tile.zoom, tile.x, tile.y);
    expect(target.public_lat).toBeGreaterThanOrEqual(bounds.minLat);
    expect(target.public_lat).toBeLessThanOrEqual(bounds.maxLat);

    const res = await queryClusterTiles(
      {
        zoom: tile.zoom,
        tileX: tile.x,
        tileY: tile.y,
        subdivisions: 16,
      },
      db,
    );

    expect(res.tile).toEqual(tile);
    expect(res.totalMatched).toBeGreaterThanOrEqual(1);

    const matchedPin = res.singlePins.find((p) => p.listingId === target.id);
    if (matchedPin) {
      // Strictly fuzzed public coordinates — never exact private coordinates!
      expect(matchedPin.publicLat).toBeCloseTo(target.public_lat, 6);
      expect(matchedPin.publicLng).toBeCloseTo(target.public_lng, 6);
      expect(Math.abs(matchedPin.publicLat - target.exact_lat)).toBeGreaterThan(0.0005);
    }

    expectNoPrivateLocationOrPii(res);
  });
});

describe('P3-DB-01: SafeMeetSpot suggestions & Visit coordinate suppression', () => {
  it('returns nearby Kochi & TVM SafeMeetSpots ordered ascending by ST_Distance', async () => {
    const kochiSpots = await queryNearbySafeMeetSpots(
      {
        lat: 10.0265,
        lng: 76.3085, // Edappally Lulu / Metro
        radiusM: 15_000,
        limit: 10,
      },
      db,
    );

    expect(kochiSpots.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < kochiSpots.length; i += 1) {
      expect(kochiSpots[i]!.distanceMeters).toBeGreaterThanOrEqual(
        kochiSpots[i - 1]!.distanceMeters,
      );
    }
    expect(kochiSpots.some((s) => s.spotType === 'METRO')).toBe(true);
    expect(kochiSpots.some((s) => s.spotType === 'POLICE_AID')).toBe(true);
    expect(kochiSpots.some((s) => s.spotType === 'MALL')).toBe(true);
    expectNoPrivateLocationOrPii(kochiSpots);

    const tvmSpots = await queryNearbySafeMeetSpots(
      {
        lat: 8.5581,
        lng: 76.8816, // Technopark
        radiusM: 15_000,
        limit: 10,
      },
      db,
    );
    expect(tvmSpots.length).toBeGreaterThanOrEqual(5);
    expectNoPrivateLocationOrPii(tvmSpots);
  });

  it('suppresses exact listing coordinates unless Visit status is CONFIRMED (and hides visits from non-participants)', async () => {
    const users = await db.$queryRaw<Array<{ id: string }>>`
      SELECT id::text AS id FROM public.users WHERE role = 'USER' ORDER BY created_at ASC LIMIT 3
    `;
    const buyerId = users[0]!.id;
    const outsiderId = users[2]!.id;

    const listingRows = await db.$queryRaw<
      Array<{
        id: string;
        seller_id: string;
        public_lat: number;
        public_lng: number;
        exact_lat: number;
        exact_lng: number;
      }>
    >`
      SELECT
        id::text AS id,
        seller_id::text AS seller_id,
        public_lat,
        public_lng,
        ST_Y(location::geometry)::double precision AS exact_lat,
        ST_X(location::geometry)::double precision AS exact_lng
      FROM public.listings
      WHERE district = 'Ernakulam'
        AND status = 'ACTIVE'
        AND location_precision = 'APPROXIMATE'
        AND seller_id <> ${buyerId}::uuid
        AND seller_id <> ${outsiderId}::uuid
      LIMIT 1
    `;
    const listing = listingRows[0]!;
    const spotRows = await queryNearbySafeMeetSpots(
      { lat: listing.public_lat, lng: listing.public_lng, radiusM: 15_000, limit: 1 },
      db,
    );
    const spotId = spotRows[0]!.id;

    const convId = crypto.randomUUID();
    const visitId = crypto.randomUUID();

    try {
      await db.$executeRaw`
        INSERT INTO public.conversations (
          id, listing_id, buyer_id, seller_id, status, deal_stage, exact_location_revealed_to_buyer
        ) VALUES (
          ${convId}::uuid,
          ${listing.id}::uuid,
          ${buyerId}::uuid,
          ${listing.seller_id}::uuid,
          'OPEN'::"ConversationStatus",
          'NEGOTIATING'::"DealStage",
          false
        )
      `;

      const suggested = await suggestSafeMeetSpotsForConversation(convId, buyerId, { limit: 5 }, db);
      expect(suggested.length).toBeGreaterThan(0);
      const outsiderSuggested = await suggestSafeMeetSpotsForConversation(convId, outsiderId, {}, db);
      expect(outsiderSuggested).toEqual([]);

      // 1. PROPOSED visit (even if exact_location_revealed flag were true, status !== CONFIRMED suppresses it!)
      await db.$executeRaw`
        INSERT INTO public.visits (
          id, conversation_id, proposer_id, safe_meet_spot_id, scheduled_at, status, exact_location_revealed
        ) VALUES (
          ${visitId}::uuid,
          ${convId}::uuid,
          ${buyerId}::uuid,
          ${spotId}::uuid,
          NOW() + INTERVAL '1 day',
          'PROPOSED'::"VisitStatus",
          true
        )
      `;

      const proposedView = await getVisitById(visitId, buyerId, db);
      expect(proposedView).not.toBeNull();
      expect(proposedView!.status).toBe('PROPOSED');
      expect(proposedView!.exactLocationRevealed).toBe(false);
      expect(proposedView!.revealedPoint).toBeNull();
      expect(proposedView!.listingPublicPoint.lat).toBeCloseTo(listing.public_lat, 6);
      expectNoPrivateLocationOrPii(proposedView);

      // Outsider cannot view visit
      expect(await getVisitById(visitId, outsiderId, db)).toBeNull();

      // 2. CONFIRMED visit with exact_location_revealed = false (SafeMeetSpot meetup keeps seller pin private!)
      await db.$executeRaw`
        UPDATE public.visits
        SET status = 'CONFIRMED'::"VisitStatus", exact_location_revealed = false, confirmed_at = NOW()
        WHERE id = ${visitId}::uuid
      `;
      const confirmedSpotOnly = await getVisitById(visitId, buyerId, db);
      expect(confirmedSpotOnly!.status).toBe('CONFIRMED');
      expect(confirmedSpotOnly!.exactLocationRevealed).toBe(false);
      expect(confirmedSpotOnly!.revealedPoint).toBeNull();

      // 3. CONFIRMED visit with exact_location_revealed = true -> reveals exact listing coordinates
      await db.$executeRaw`
        UPDATE public.visits
        SET exact_location_revealed = true
        WHERE id = ${visitId}::uuid
      `;
      const confirmedRevealed = await getVisitById(visitId, buyerId, db);
      expect(confirmedRevealed!.exactLocationRevealed).toBe(true);
      expect(confirmedRevealed!.revealedPoint).not.toBeNull();
      expect(confirmedRevealed!.revealedPoint!.lat).toBeCloseTo(listing.exact_lat, 6);
      expect(confirmedRevealed!.revealedPoint!.lng).toBeCloseTo(listing.exact_lng, 6);
      expectNoPrivateLocationOrPii(confirmedRevealed);

      // 4. RESCHEDULED visit immediately suppresses exact coordinates again
      await db.$executeRaw`
        UPDATE public.visits
        SET status = 'RESCHEDULED'::"VisitStatus"
        WHERE id = ${visitId}::uuid
      `;
      const listAfterReschedule = await listConversationVisits(convId, buyerId, db);
      expect(listAfterReschedule).toHaveLength(1);
      expect(listAfterReschedule[0]!.exactLocationRevealed).toBe(false);
      expect(listAfterReschedule[0]!.revealedPoint).toBeNull();
    } finally {
      await db.$executeRaw`DELETE FROM public.conversations WHERE id = ${convId}::uuid`;
    }
  });
});

describe('P3-DB-01: Post-deal Review eligibility & atomic ratingAvg/ratingCount recomputation', () => {
  it('gates review eligibility on COMPLETED deals, enforces 1-per-participant, and atomically recomputes ratingAvg/ratingCount', async () => {
    const users = await db.$queryRaw<
      Array<{ id: string; rating_avg: number; rating_count: number }>
    >`
      SELECT id::text AS id, rating_avg, rating_count
      FROM public.users
      WHERE role = 'USER'
      ORDER BY created_at ASC
      LIMIT 3
    `;
    const buyer = users[0]!;
    const outsider = users[2]!;

    const listingRows = await db.$queryRaw<Array<{ id: string; seller_id: string }>>`
      SELECT id::text AS id, seller_id::text AS seller_id
      FROM public.listings
      WHERE district = 'Ernakulam'
        AND status = 'ACTIVE'
        AND seller_id <> ${buyer.id}::uuid
        AND seller_id <> ${outsider.id}::uuid
      LIMIT 1
    `;
    const listing = listingRows[0]!;
    const sellerId = listing.seller_id;

    const baselineSellerRows = await db.$queryRaw<
      Array<{ rating_avg: number; rating_count: number }>
    >`
      SELECT rating_avg, rating_count FROM public.users WHERE id = ${sellerId}::uuid
    `;
    const baselineSeller = baselineSellerRows[0]!;

    const convId = crypto.randomUUID();

    try {
      await db.$executeRaw`
        INSERT INTO public.conversations (
          id, listing_id, buyer_id, seller_id, status, deal_stage
        ) VALUES (
          ${convId}::uuid,
          ${listing.id}::uuid,
          ${buyer.id}::uuid,
          ${sellerId}::uuid,
          'OPEN'::"ConversationStatus",
          'ENQUIRY'::"DealStage"
        )
      `;

      // 1. Not eligible while deal is still ENQUIRY
      const earlyCheck = await checkReviewEligibility(
        { conversationId: convId, reviewerId: buyer.id },
        db,
      );
      expect(earlyCheck.eligible).toBe(false);
      expect(earlyCheck.reason).toBe('DEAL_NOT_COMPLETED');

      // 2. Non-participant is rejected
      const outsiderCheck = await checkReviewEligibility(
        { conversationId: convId, reviewerId: outsider.id },
        db,
      );
      expect(outsiderCheck.eligible).toBe(false);
      expect(outsiderCheck.reason).toBe('NOT_PARTICIPANT');

      // 3. Transition conversation to COMPLETED -> eligible
      await db.$executeRaw`
        UPDATE public.conversations
        SET deal_stage = 'COMPLETED'::"DealStage", updated_at = NOW()
        WHERE id = ${convId}::uuid
      `;

      const readyCheck = await checkReviewEligibility(
        { conversationId: convId, reviewerId: buyer.id },
        db,
      );
      expect(readyCheck.eligible).toBe(true);
      expect(readyCheck.reason).toBe('ELIGIBLE');
      expect(readyCheck.revieweeId).toBe(sellerId);

      // Expired 14-day window check
      const futureDate = new Date(Date.now() + 16 * 24 * 60 * 60 * 1000);
      const expiredCheck = await checkReviewEligibility(
        { conversationId: convId, reviewerId: buyer.id, now: futureDate },
        db,
      );
      expect(expiredCheck.eligible).toBe(false);
      expect(expiredCheck.reason).toBe('WINDOW_EXPIRED');

      // 4. Submit review & verify atomic ratingAvg / ratingCount recomputation
      const submitted = await submitReviewWithAtomicRating(
        {
          conversationId: convId,
          reviewerId: buyer.id,
          rating: 5,
          tags: ['PUNCTUAL', 'FAIR_PRICE'],
          comment: 'Smooth Kochi Metro Edappally handover!',
        },
        db,
      );

      expect(submitted.rating).toBe(5);
      expect(submitted.revieweeId).toBe(sellerId);
      expect(submitted.revieweeStats.ratingCount).toBeGreaterThanOrEqual(1);
      expect(submitted.revieweeStats.ratingAvg).toBeGreaterThan(0);
      expect(submitted.revieweeStats.ratingAvg).toBeLessThanOrEqual(5);

      // 5. Duplicate review by same participant is blocked with ALREADY_REVIEWED
      const dupCheck = await checkReviewEligibility(
        { conversationId: convId, reviewerId: buyer.id },
        db,
      );
      expect(dupCheck.eligible).toBe(false);
      expect(dupCheck.reason).toBe('ALREADY_REVIEWED');
      expect(dupCheck.canEditExistingReview).toBe(true);

      // 6. Public review feed lists the new review with zero PII
      const publicList = await listUserReviews({ userId: sellerId, limit: 10 }, db);
      expect(publicList.items.some((r) => r.id === submitted.reviewId)).toBe(true);
      expectNoPrivateLocationOrPii(publicList);
    } finally {
      // Clean up temporary conversation/review and restore seller's exact rating stats
      await db.$executeRaw`DELETE FROM public.conversations WHERE id = ${convId}::uuid`;
      const recomputed = await recomputeUserRatingStats(sellerId, db);
      if (recomputed.ratingCount === 0 && baselineSeller.ratingCount > 0) {
        await db.$executeRaw`
          UPDATE public.users
          SET rating_avg = ${baselineSeller.rating_avg}::double precision,
              rating_count = ${baselineSeller.rating_count}::int
          WHERE id = ${sellerId}::uuid
        `;
      }
    }
  });
});
