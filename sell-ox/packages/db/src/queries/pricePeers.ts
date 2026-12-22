import {
  Prisma,
  type ListingStatus,
  type ListingType,
  type PriceVerdict,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type { DbQueryExecutor, PublicGeoPoint } from './types.js';

export const PRICE_PEERS_MIN_SAMPLE_SIZE = 5 as const;
export const PRICE_PEERS_DEFAULT_WINDOW_DAYS = 90 as const;
export const PRICE_PEERS_DEFAULT_LIMIT = 10 as const;
export const PRICE_PEERS_MAX_LIMIT = 50 as const;

export interface PricePeersQueryInput {
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType?: ListingType | undefined;
  readonly excludeListingId?: string | undefined;
  readonly localityId?: string | undefined;
  readonly localitySlug?: string | undefined;
  readonly district?: string | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly radiusM?: number | undefined;
  readonly windowDays?: number | undefined;
  readonly peerLimit?: number | undefined;
  /** Optional target asking price to compute an IQR-based verdict (`GOOD` / `FAIR` / `HIGH`). */
  readonly targetPriceInr?: number | undefined;
}

export interface PricePeerSummaryRow {
  readonly id: string;
  readonly publicCode: string;
  readonly title: string;
  readonly status: ListingStatus;
  readonly priceInr: number;
  readonly localityName: string;
  readonly district: string;
  readonly publicPoint: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly distanceMeters: number | null;
  readonly publishedAt: Date | null;
  readonly soldAt: Date | null;
}

export interface PricePeersResult {
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly windowDays: number;
  readonly peerCount: number;
  readonly insufficientSample: boolean;
  readonly p25Inr: number | null;
  readonly medianInr: number | null;
  readonly p75Inr: number | null;
  readonly iqrInr: number | null;
  readonly minInr: number | null;
  readonly maxInr: number | null;
  readonly verdict: PriceVerdict;
  readonly peers: readonly PricePeerSummaryRow[];
}

interface RawPricePeersStatsRow {
  peer_count: number;
  p25_inr: number | null;
  median_inr: number | null;
  p75_inr: number | null;
  min_inr: number | null;
  max_inr: number | null;
}

interface RawPricePeerItemRow {
  id: string;
  public_code: string;
  title: string;
  status: ListingStatus;
  price_inr: number;
  locality_name: string;
  district: string;
  public_lat: number;
  public_lng: number;
  distance_m: number | null;
  published_at: Date | null;
  sold_at: Date | null;
}

/**
 * `Q5` — Comparable Peer Lookup & IQR Valuation (`03 §6 Q5`).
 *
 * Scopes comparable peers by `mode_key`, `category_key`, `listing_type`, optional
 * locality/radius (strictly against `public_location`), and time window (`windowDays`).
 * Computes `percentile_cont(0.25/0.50/0.75)` in PostgreSQL.
 * Returns `insufficientSample: true` (and `null` quantiles) when `peerCount < 5`.
 */
export async function queryPricePeers(
  input: PricePeersQueryInput,
  db?: DbQueryExecutor,
): Promise<PricePeersResult> {
  const executor = db ?? getPrismaClient();
  const listingType: ListingType = input.listingType ?? 'SALE';
  const windowDays = Math.max(
    1,
    Math.min(Math.floor(input.windowDays ?? PRICE_PEERS_DEFAULT_WINDOW_DAYS), 365),
  );
  const peerLimit = Math.max(
    1,
    Math.min(Math.floor(input.peerLimit ?? PRICE_PEERS_DEFAULT_LIMIT), PRICE_PEERS_MAX_LIMIT),
  );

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

  const excludeSql = input.excludeListingId
    ? Prisma.sql`AND l.id <> ${input.excludeListingId}::uuid`
    : Prisma.empty;

  const distExpr = hasCoords
    ? Prisma.sql`ROUND(ST_Distance(
        l.public_location,
        ST_SetSRID(ST_MakePoint(${input.lng!}::double precision, ${input.lat!}::double precision), 4326)::geography
      ))::int`
    : Prisma.sql`NULL::int`;

  const statsRows = await executor.$queryRaw<RawPricePeersStatsRow[]>(Prisma.sql`
    WITH target_loc AS (
      SELECT loc.id, loc.centroid, loc.default_radius_m
      FROM public.localities loc
      WHERE ${localityJoinPred}
      LIMIT 1
    ),
    peers AS (
      SELECT l.price_inr
      FROM public.listings l
      WHERE l.mode_key = ${input.modeKey}
        AND l.category_key = ${input.categoryKey}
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
        ${excludeSql}
        ${spatialPred}
    )
    SELECT
      COUNT(*)::int AS peer_count,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY p.price_inr))::int AS p25_inr,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY p.price_inr))::int AS median_inr,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY p.price_inr))::int AS p75_inr,
      MIN(p.price_inr)::int AS min_inr,
      MAX(p.price_inr)::int AS max_inr
    FROM peers p
  `);

  const stats = statsRows[0];
  const peerCount = stats?.peer_count ?? 0;
  const insufficientSample = peerCount < PRICE_PEERS_MIN_SAMPLE_SIZE;

  const p25Inr = insufficientSample ? null : (stats?.p25_inr ?? null);
  const medianInr = insufficientSample ? null : (stats?.median_inr ?? null);
  const p75Inr = insufficientSample ? null : (stats?.p75_inr ?? null);
  const iqrInr =
    p25Inr !== null && p75Inr !== null ? p75Inr - p25Inr : null;
  const minInr = insufficientSample ? null : (stats?.min_inr ?? null);
  const maxInr = insufficientSample ? null : (stats?.max_inr ?? null);

  let verdict: PriceVerdict = 'UNKNOWN';
  if (
    !insufficientSample &&
    input.targetPriceInr !== undefined &&
    input.targetPriceInr > 0 &&
    p25Inr !== null &&
    p75Inr !== null
  ) {
    if (input.targetPriceInr <= p25Inr) {
      verdict = 'GOOD';
    } else if (input.targetPriceInr <= p75Inr) {
      verdict = 'FAIR';
    } else {
      verdict = 'HIGH';
    }
  }

  const orderByPeersSql = hasCoords
    ? Prisma.sql`ORDER BY distance_m ASC NULLS LAST, COALESCE(l.published_at, l.created_at) DESC, l.id ASC`
    : Prisma.sql`ORDER BY COALESCE(l.published_at, l.created_at) DESC, l.id ASC`;

  const peerRows = await executor.$queryRaw<RawPricePeerItemRow[]>(Prisma.sql`
    WITH target_loc AS (
      SELECT loc.id, loc.centroid, loc.default_radius_m
      FROM public.localities loc
      WHERE ${localityJoinPred}
      LIMIT 1
    )
    SELECT
      l.id,
      l.public_code,
      l.title,
      l.status,
      l.price_inr,
      l.locality_name,
      l.district,
      l.public_lat,
      l.public_lng,
      ${distExpr} AS distance_m,
      l.published_at,
      l.sold_at
    FROM public.listings l
    WHERE l.mode_key = ${input.modeKey}
      AND l.category_key = ${input.categoryKey}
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
      ${excludeSql}
      ${spatialPred}
    ${orderByPeersSql}
    LIMIT ${peerLimit}
  `);

  return {
    modeKey: input.modeKey,
    categoryKey: input.categoryKey,
    listingType,
    windowDays,
    peerCount,
    insufficientSample,
    p25Inr,
    medianInr,
    p75Inr,
    iqrInr,
    minInr,
    maxInr,
    verdict,
    peers: peerRows.map((row) => ({
      id: row.id,
      publicCode: row.public_code,
      title: row.title,
      status: row.status,
      priceInr: row.price_inr,
      localityName: row.locality_name,
      district: row.district,
      publicPoint: { lat: row.public_lat, lng: row.public_lng },
      publicLat: row.public_lat,
      publicLng: row.public_lng,
      distanceMeters: row.distance_m,
      publishedAt: row.published_at,
      soldAt: row.sold_at,
    })),
  };
}
