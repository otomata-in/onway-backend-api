import {
  Prisma,
  type ListingType,
  type PriceVerdict,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type {
  DbQueryExecutor,
  MarketPricePerUnitSummary,
  MarketStatsRow,
} from './types.js';

export const MARKET_STATS_MIN_SAMPLE_SIZE = 3 as const;
export const VALUATION_MIN_SAMPLE_SIZE = 5 as const;

export interface MarketStatsQueryInput {
  readonly categoryKey: string;
  readonly listingType?: ListingType | undefined;
  readonly localityId?: string | undefined;
  readonly localitySlug?: string | undefined;
  readonly district?: string | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly radiusM?: number | undefined;
  readonly windowDays?: 30 | 90 | 180 | number | undefined;
}

interface RawMarketStatsRow {
  total_count: number;
  active_count: number;
  sold_count: number;
  p25_inr: number | null;
  median_inr: number | null;
  p75_inr: number | null;
  avg_dom_days: number | null;
  unit_p25_inr: number | null;
  unit_median_inr: number | null;
  unit_p75_inr: number | null;
  resolved_locality_name: string | null;
  resolved_district: string | null;
}

/**
 * `Q5` (Baseline Aggregator) — Market Segment Statistics (`GET /v1/intel/market-stats`, `market_stats`, `03 §6 Q5`).
 *
 * Computes `count`, `activeCount`, `soldCount`, `p25Inr`, `medianInr`, `p75Inr`,
 * `avgDaysOnMarket`, and `insufficientSample: count < 3` over active + recent sold peers
 * within `windowDays` (default 90d), using strictly `public_location` for radius filters.
 * Suppresses quantile/DoM values (`null`) when `count < 3` to prevent sparse-pocket price leaks.
 */
export async function queryMarketStats(
  input: MarketStatsQueryInput,
  db?: DbQueryExecutor,
): Promise<MarketStatsRow> {
  const executor = db ?? getPrismaClient();
  const listingType: ListingType = input.listingType ?? 'SALE';
  const windowDays = Math.max(1, Math.min(Math.floor(input.windowDays ?? 90), 365));
  const isLandCategory = input.categoryKey === 'real_estate.land';
  const isRealEstate = input.categoryKey.startsWith('real_estate.');

  const hasCoords = input.lat !== undefined && input.lng !== undefined;
  const radiusM = input.radiusM ?? 15_000;

  const localityJoinPred = input.localityId
    ? Prisma.sql`loc.id = ${input.localityId}::uuid`
    : input.localitySlug
      ? Prisma.sql`loc.slug = ${input.localitySlug}`
      : Prisma.sql`false`;

  const spatialPred =
    input.localityId || input.localitySlug
      ? Prisma.sql`AND (
          l.locality_id = (SELECT id FROM target_loc)
          OR (
            (SELECT centroid FROM target_loc) IS NOT NULL
            AND ST_DWithin(
              l.public_location,
              (SELECT centroid FROM target_loc),
              COALESCE((SELECT default_radius_m FROM target_loc), ${radiusM})::double precision
            )
          )
        )`
      : hasCoords
        ? Prisma.sql`AND ST_DWithin(
            l.public_location,
            ST_SetSRID(ST_MakePoint(${input.lng!}::double precision, ${input.lat!}::double precision), 4326)::geography,
            ${radiusM}::double precision
          )`
        : input.district
          ? Prisma.sql`AND LOWER(l.district) = LOWER(${input.district})`
          : Prisma.empty;

  const unitPriceExpr = isLandCategory
    ? Prisma.sql`CASE
        WHEN l.boundary_area_cent IS NOT NULL AND l.boundary_area_cent > 0
        THEN (l.price_inr::double precision / l.boundary_area_cent)
        WHEN (l.attributes ->> 'area_sqft_normalized') ~ '^[0-9]+(\\.[0-9]+)?$'
          AND (l.attributes ->> 'area_sqft_normalized')::double precision > 0
        THEN (l.price_inr::double precision / ((l.attributes ->> 'area_sqft_normalized')::double precision / 435.56))
        WHEN (l.attributes ->> 'area_unit') = 'cents'
          AND (l.attributes ->> 'area_value') ~ '^[0-9]+(\\.[0-9]+)?$'
          AND (l.attributes ->> 'area_value')::double precision > 0
        THEN (l.price_inr::double precision / (l.attributes ->> 'area_value')::double precision)
        ELSE NULL
      END`
    : isRealEstate
      ? Prisma.sql`CASE
          WHEN (l.attributes ->> 'built_up_sqft') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'built_up_sqft')::double precision > 0
          THEN (l.price_inr::double precision / (l.attributes ->> 'built_up_sqft')::double precision)
          WHEN (l.attributes ->> 'area_sqft_normalized') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'area_sqft_normalized')::double precision > 0
          THEN (l.price_inr::double precision / (l.attributes ->> 'area_sqft_normalized')::double precision)
          ELSE NULL
        END`
      : Prisma.sql`NULL::double precision`;

  const rows = await executor.$queryRaw<RawMarketStatsRow[]>(Prisma.sql`
    WITH target_loc AS (
      SELECT loc.id, loc.name_en, loc.district, loc.centroid, loc.default_radius_m
      FROM public.localities loc
      WHERE ${localityJoinPred}
      LIMIT 1
    ),
    peers AS (
      SELECT
        l.id,
        l.status,
        l.price_inr,
        l.district,
        GREATEST(
          EXTRACT(
            EPOCH FROM (
              COALESCE(l.sold_at, NOW()) - COALESCE(l.published_at, l.created_at)
            )
          ) / 86400.0,
          0.0
        ) AS dom_days,
        ${unitPriceExpr} AS unit_price_inr
      FROM public.listings l
      WHERE l.category_key = ${input.categoryKey}
        AND l.listing_type = ${listingType}::"ListingType"
        AND l.listing_type <> 'GIVEAWAY'::"ListingType"
        AND l.price_inr > 0
        AND l.deleted_at IS NULL
        AND (
          l.status = 'ACTIVE'
          OR (
            l.status = 'SOLD'
            AND COALESCE(l.sold_at, l.updated_at) >= NOW() - (${windowDays}::int * INTERVAL '1 day')
          )
        )
        ${spatialPred}
    )
    SELECT
      COUNT(*)::int AS total_count,
      COUNT(*) FILTER (WHERE p.status = 'ACTIVE')::int AS active_count,
      COUNT(*) FILTER (WHERE p.status = 'SOLD')::int AS sold_count,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY p.price_inr))::int AS p25_inr,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY p.price_inr))::int AS median_inr,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY p.price_inr))::int AS p75_inr,
      ROUND(AVG(p.dom_days)::numeric, 1)::double precision AS avg_dom_days,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY p.unit_price_inr))::int AS unit_p25_inr,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY p.unit_price_inr))::int AS unit_median_inr,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY p.unit_price_inr))::int AS unit_p75_inr,
      (SELECT name_en FROM target_loc) AS resolved_locality_name,
      COALESCE(
        (SELECT district FROM target_loc),
        ${input.district ?? null}::text,
        (SELECT MAX(district) FROM peers)
      ) AS resolved_district
    FROM peers p
  `);

  const row = rows[0];
  const count = row?.total_count ?? 0;
  const insufficientSample = count < MARKET_STATS_MIN_SAMPLE_SIZE;

  let pricePerUnit: MarketPricePerUnitSummary | null = null;
  if (!insufficientSample && isRealEstate && row?.unit_median_inr !== null && row?.unit_median_inr !== undefined) {
    pricePerUnit = {
      unit: isLandCategory ? 'cent' : 'sqft',
      p25Inr: row.unit_p25_inr,
      medianInr: row.unit_median_inr,
      p75Inr: row.unit_p75_inr,
    };
  }

  return {
    categoryKey: input.categoryKey,
    listingType,
    localityName: row?.resolved_locality_name ?? null,
    district: row?.resolved_district ?? null,
    windowDays,
    count,
    activeCount: row?.active_count ?? 0,
    soldCount: row?.sold_count ?? 0,
    insufficientSample,
    p25Inr: insufficientSample ? null : (row?.p25_inr ?? null),
    medianInr: insufficientSample ? null : (row?.median_inr ?? null),
    p75Inr: insufficientSample ? null : (row?.p75_inr ?? null),
    avgDaysOnMarket: insufficientSample ? null : (row?.avg_dom_days ?? null),
    pricePerUnit,
  };
}

/**
 * `Q5` (Listing IQR Valuation Upsert) — Recomputes comparable peers (`>= 5` threshold),
 * upserts `price_valuations`, and updates `listings.price_verdict` (`03 §6 Q5`).
 */
export async function recomputeListingValuation(
  listingId: string,
  radiusM = 20_000,
  db?: DbQueryExecutor,
): Promise<{ listingId: string; verdict: PriceVerdict; sampleSize: number } | null> {
  const executor = db ?? getPrismaClient();

  const rows = await executor.$queryRaw<
    Array<{ listing_id: string; verdict: PriceVerdict; sample_size: number }>
  >(Prisma.sql`
    WITH target AS (
      SELECT
        id,
        category_key,
        mode_key,
        price_inr,
        listing_type,
        public_location,
        attributes
      FROM public.listings
      WHERE id = ${listingId}::uuid AND deleted_at IS NULL
    ),
    peers AS (
      SELECT p.id, p.price_inr
      FROM public.listings p
      JOIN target t ON p.id <> t.id
      WHERE p.category_key = t.category_key
        AND p.listing_type = t.listing_type
        AND p.listing_type <> 'GIVEAWAY'::"ListingType"
        AND p.price_inr > 0
        AND p.deleted_at IS NULL
        AND (
          p.status = 'ACTIVE'
          OR (p.status = 'SOLD' AND COALESCE(p.sold_at, p.updated_at) >= NOW() - INTERVAL '90 days')
        )
        AND ST_DWithin(p.public_location, t.public_location, ${radiusM}::double precision)
      LIMIT 250
    ),
    stats AS (
      SELECT
        COUNT(*)::int AS sample_size,
        ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY price_inr))::int AS p25_inr,
        ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY price_inr))::int AS median_inr,
        ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY price_inr))::int AS p75_inr,
        ARRAY_AGG(id ORDER BY price_inr ASC) AS peer_ids
      FROM peers
    ),
    decision AS (
      SELECT
        t.id AS listing_id,
        s.sample_size,
        CASE WHEN s.sample_size >= ${VALUATION_MIN_SAMPLE_SIZE} THEN s.p25_inr ELSE NULL END AS p25_inr,
        CASE WHEN s.sample_size >= ${VALUATION_MIN_SAMPLE_SIZE} THEN s.median_inr ELSE NULL END AS median_inr,
        CASE WHEN s.sample_size >= ${VALUATION_MIN_SAMPLE_SIZE} THEN s.p75_inr ELSE NULL END AS p75_inr,
        COALESCE((s.peer_ids)[1:10], ARRAY[]::uuid[]) AS peer_listing_ids,
        CASE
          WHEN s.sample_size < ${VALUATION_MIN_SAMPLE_SIZE} OR t.price_inr = 0 THEN 'UNKNOWN'::"PriceVerdict"
          WHEN t.price_inr <= s.p25_inr THEN 'GOOD'::"PriceVerdict"
          WHEN t.price_inr <= s.p75_inr THEN 'FAIR'::"PriceVerdict"
          ELSE 'HIGH'::"PriceVerdict"
        END AS verdict
      FROM target t
      CROSS JOIN stats s
    ),
    upsert_val AS (
      INSERT INTO public.price_valuations (
        listing_id,
        verdict,
        p25_inr,
        median_inr,
        p75_inr,
        sample_size,
        radius_used_m,
        peer_listing_ids,
        explanation_en,
        explanation_ml,
        computed_at
      )
      SELECT
        d.listing_id,
        d.verdict,
        d.p25_inr,
        d.median_inr,
        d.p75_inr,
        d.sample_size,
        ${radiusM}::int,
        d.peer_listing_ids,
        CASE
          WHEN d.sample_size < ${VALUATION_MIN_SAMPLE_SIZE}
          THEN 'Not enough similar listings nearby yet'
          ELSE FORMAT('Based on %s similar listings within %s km', d.sample_size, ROUND(${radiusM}::numeric / 1000.0))
        END,
        CASE
          WHEN d.sample_size < ${VALUATION_MIN_SAMPLE_SIZE}
          THEN 'സമീപത്ത് സമാനമായ പരസ്യങ്ങൾ കുറവാണ്'
          ELSE FORMAT('%s കി.മീ ചുറ്റളവിലുള്ള %s സമാന പരസ്യങ്ങളുടെ അടിസ്ഥാനത്തിൽ', ROUND(${radiusM}::numeric / 1000.0), d.sample_size)
        END,
        NOW()
      FROM decision d
      ON CONFLICT (listing_id) DO UPDATE SET
        verdict = EXCLUDED.verdict,
        p25_inr = EXCLUDED.p25_inr,
        median_inr = EXCLUDED.median_inr,
        p75_inr = EXCLUDED.p75_inr,
        sample_size = EXCLUDED.sample_size,
        radius_used_m = EXCLUDED.radius_used_m,
        peer_listing_ids = EXCLUDED.peer_listing_ids,
        explanation_en = EXCLUDED.explanation_en,
        explanation_ml = EXCLUDED.explanation_ml,
        computed_at = NOW()
      RETURNING listing_id, verdict, sample_size
    )
    UPDATE public.listings l
    SET price_verdict = u.verdict
    FROM upsert_val u
    WHERE l.id = u.listing_id
    RETURNING u.listing_id, u.verdict, u.sample_size
  `);

  const first = rows[0];
  if (!first) {
    return null;
  }
  return {
    listingId: first.listing_id,
    verdict: first.verdict,
    sampleSize: first.sample_size,
  };
}
