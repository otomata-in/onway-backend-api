import {
  Prisma,
  type DealStage,
  type ListingStatus,
  type LocationPrecision,
  type VisitStatus,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type { DbQueryExecutor, PublicGeoPoint, SafeMeetSpotRow } from './types.js';

export const SAFE_MEET_DEFAULT_RADIUS_M = 10_000 as const;
export const SAFE_MEET_MAX_RADIUS_M = 100_000 as const;
export const SAFE_MEET_DEFAULT_LIMIT = 10 as const;
export const SAFE_MEET_MAX_LIMIT = 25 as const;

export interface NearbySafeMeetSpotsInput {
  readonly lat: number;
  readonly lng: number;
  readonly radiusM?: number | undefined;
  readonly district?: string | undefined;
  readonly localityId?: string | undefined;
  readonly spotTypes?: readonly string[] | undefined;
  readonly requireCctv?: boolean | undefined;
  readonly only24Hours?: boolean | undefined;
  readonly limit?: number | undefined;
}

export interface NearbySafeMeetSpotRow extends SafeMeetSpotRow {
  readonly localitySlug: string | null;
  readonly localityNameEn: string | null;
  readonly localityNameMl: string | null;
  readonly district: string | null;
  readonly distanceMeters: number;
}

export interface VisitSafeMeetSpotSummary {
  readonly id: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly spotType: string;
  readonly address: string;
  readonly point: PublicGeoPoint;
  readonly hasCctv: boolean;
  readonly is24Hours: boolean;
}

export interface VisitDetailRow {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly listingPublicCode: string;
  readonly listingTitle: string;
  readonly listingStatus: ListingStatus;
  readonly listingLocationPrecision: LocationPrecision;
  /** Fuzzed public coordinates (`public_lat` / `public_lng`) — always safe to display. */
  readonly listingPublicPoint: PublicGeoPoint;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly dealStage: DealStage;
  readonly proposerId: string;
  readonly viewerRole: 'BUYER' | 'SELLER';
  readonly scheduledAt: Date;
  readonly status: VisitStatus;
  readonly notes: string | null;
  readonly customPlace: string | null;
  readonly safeMeetSpot: VisitSafeMeetSpotSummary | null;
  /**
   * True ONLY when `visit.status === 'CONFIRMED'` and exact reveal has been authorized
   * (`visit.exact_location_revealed` or `conversation.exact_location_revealed_to_buyer`).
   */
  readonly exactLocationRevealed: boolean;
  /**
   * Strictly `null` unless `visit.status === 'CONFIRMED'` AND exact reveal is authorized.
   * Reverts immediately to `null` if the visit is `PROPOSED`, `RESCHEDULED`, `CANCELLED`,
   * `NO_SHOW`, or `COMPLETED`.
   */
  readonly revealedPoint: PublicGeoPoint | null;
  readonly confirmedAt: Date | null;
  readonly completedAt: Date | null;
  readonly cancelledAt: Date | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

interface RawNearbySafeMeetSpotRow {
  id: string;
  locality_id: string | null;
  locality_slug: string | null;
  locality_name_en: string | null;
  locality_name_ml: string | null;
  district: string | null;
  name_en: string;
  name_ml: string;
  spot_type: string;
  address: string;
  lat: number;
  lng: number;
  has_cctv: boolean;
  is_24_hours: boolean;
  distance_m: number;
}

interface RawVisitDetailRow {
  id: string;
  conversation_id: string;
  listing_id: string;
  listing_public_code: string;
  listing_title: string;
  listing_status: ListingStatus;
  listing_location_precision: LocationPrecision;
  listing_public_lat: number;
  listing_public_lng: number;
  buyer_id: string;
  seller_id: string;
  deal_stage: DealStage;
  proposer_id: string;
  scheduled_at: Date;
  status: VisitStatus;
  notes: string | null;
  custom_place: string | null;
  spot_id: string | null;
  spot_name_en: string | null;
  spot_name_ml: string | null;
  spot_type: string | null;
  spot_address: string | null;
  spot_lat: number | null;
  spot_lng: number | null;
  spot_has_cctv: boolean | null;
  spot_is_24_hours: boolean | null;
  is_exact_revealed: boolean;
  revealed_lat: number | null;
  revealed_lng: number | null;
  confirmed_at: Date | null;
  completed_at: Date | null;
  cancelled_at: Date | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

function assertValidLatLng(lat: number, lng: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError(`Invalid latitude '${String(lat)}' (expected -90..90)`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError(`Invalid longitude '${String(lng)}' (expected -180..180)`);
  }
}

function mapRawVisitDetailRow(row: RawVisitDetailRow, viewerId: string): VisitDetailRow {
  const viewerRole: 'BUYER' | 'SELLER' = row.seller_id === viewerId ? 'SELLER' : 'BUYER';
  const safeMeetSpot: VisitSafeMeetSpotSummary | null = row.spot_id
    ? {
        id: row.spot_id,
        nameEn: row.spot_name_en ?? '',
        nameMl: row.spot_name_ml ?? '',
        spotType: row.spot_type ?? 'MALL',
        address: row.spot_address ?? '',
        point: {
          lat: row.spot_lat ?? 0,
          lng: row.spot_lng ?? 0,
        },
        hasCctv: Boolean(row.spot_has_cctv),
        is24Hours: Boolean(row.spot_is_24_hours),
      }
    : null;

  const canReveal =
    row.status === 'CONFIRMED' &&
    row.is_exact_revealed &&
    row.revealed_lat !== null &&
    row.revealed_lng !== null;

  return {
    id: row.id,
    conversationId: row.conversation_id,
    listingId: row.listing_id,
    listingPublicCode: row.listing_public_code,
    listingTitle: row.listing_title,
    listingStatus: row.listing_status,
    listingLocationPrecision: row.listing_location_precision,
    listingPublicPoint: {
      lat: row.listing_public_lat,
      lng: row.listing_public_lng,
    },
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    dealStage: row.deal_stage,
    proposerId: row.proposer_id,
    viewerRole,
    scheduledAt: row.scheduled_at,
    status: row.status,
    notes: row.notes,
    customPlace: row.custom_place,
    safeMeetSpot,
    exactLocationRevealed: canReveal,
    revealedPoint: canReveal
      ? {
          lat: row.revealed_lat!,
          lng: row.revealed_lng!,
        }
      : null,
    confirmedAt: row.confirmed_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Queries nearby verified `SafeMeetSpot` suggestions using PostGIS `ST_DWithin`
 * ordered nearest-first (`GET /v1/safe-meet-spots`, `04 §2.7`, `P3-DB-01`).
 */
export async function queryNearbySafeMeetSpots(
  input: NearbySafeMeetSpotsInput,
  db?: DbQueryExecutor,
): Promise<readonly NearbySafeMeetSpotRow[]> {
  assertValidLatLng(input.lat, input.lng);

  const executor = db ?? getPrismaClient();
  const radiusM = Math.max(
    100,
    Math.min(Math.floor(input.radiusM ?? SAFE_MEET_DEFAULT_RADIUS_M), SAFE_MEET_MAX_RADIUS_M),
  );
  const limit = Math.max(
    1,
    Math.min(Math.floor(input.limit ?? SAFE_MEET_DEFAULT_LIMIT), SAFE_MEET_MAX_LIMIT),
  );

  const refPt = Prisma.sql`ST_SetSRID(ST_MakePoint(${input.lng}::double precision, ${input.lat}::double precision), 4326)::geography`;

  const districtSql = input.district
    ? Prisma.sql`AND LOWER(loc.district) = LOWER(${input.district})`
    : Prisma.empty;
  const localitySql = input.localityId
    ? Prisma.sql`AND s.locality_id = ${input.localityId}::uuid`
    : Prisma.empty;
  const spotTypesSql =
    input.spotTypes && input.spotTypes.length > 0
      ? Prisma.sql`AND s.spot_type = ANY(${[...input.spotTypes]}::text[])`
      : Prisma.empty;
  const cctvSql = input.requireCctv ? Prisma.sql`AND s.has_cctv = true` : Prisma.empty;
  const hoursSql = input.only24Hours ? Prisma.sql`AND s.is_24_hours = true` : Prisma.empty;

  const rows = await executor.$queryRaw<RawNearbySafeMeetSpotRow[]>(Prisma.sql`
    SELECT
      s.id,
      s.locality_id,
      loc.slug AS locality_slug,
      loc.name_en AS locality_name_en,
      loc.name_ml AS locality_name_ml,
      loc.district,
      s.name_en,
      s.name_ml,
      s.spot_type,
      s.address,
      s.lat,
      s.lng,
      s.has_cctv,
      s.is_24_hours,
      ROUND(ST_Distance(s.location, ${refPt}))::int AS distance_m
    FROM public.safe_meet_spots s
    LEFT JOIN public.localities loc ON loc.id = s.locality_id
    WHERE s.enabled = true
      AND ST_DWithin(s.location, ${refPt}, ${radiusM}::double precision)
      ${districtSql}
      ${localitySql}
      ${spotTypesSql}
      ${cctvSql}
      ${hoursSql}
    ORDER BY distance_m ASC, s.is_24_hours DESC, s.name_en ASC
    LIMIT ${limit}
  `);

  return rows.map((r) => ({
    id: r.id,
    localityId: r.locality_id,
    localitySlug: r.locality_slug,
    localityNameEn: r.locality_name_en,
    localityNameMl: r.locality_name_ml,
    district: r.district,
    nameEn: r.name_en,
    nameMl: r.name_ml,
    spotType: r.spot_type,
    address: r.address,
    lat: r.lat,
    lng: r.lng,
    hasCctv: r.has_cctv,
    is24Hours: r.is_24_hours,
    distanceMeters: r.distance_m,
  }));
}

/**
 * Suggests nearby verified `SafeMeetSpot`s for an active conversation anchored on the
 * listing's fuzzed `public_location` (never reading private `listings.location`).
 * Returns `[]` if the conversation does not exist or `viewerId` is not a participant.
 */
export async function suggestSafeMeetSpotsForConversation(
  conversationId: string,
  viewerId: string,
  options: {
    readonly radiusM?: number | undefined;
    readonly limit?: number | undefined;
    readonly spotTypes?: readonly string[] | undefined;
  } = {},
  db?: DbQueryExecutor,
): Promise<readonly NearbySafeMeetSpotRow[]> {
  const executor = db ?? getPrismaClient();
  const convRows = await executor.$queryRaw<
    Array<{ public_lat: number; public_lng: number; district: string }>
  >(Prisma.sql`
    SELECT
      l.public_lat,
      l.public_lng,
      l.district
    FROM public.conversations c
    JOIN public.listings l ON l.id = c.listing_id
    WHERE c.id = ${conversationId}::uuid
      AND (c.buyer_id = ${viewerId}::uuid OR c.seller_id = ${viewerId}::uuid)
    LIMIT 1
  `);

  const anchor = convRows[0];
  if (!anchor) {
    return [];
  }

  return queryNearbySafeMeetSpots(
    {
      lat: anchor.public_lat,
      lng: anchor.public_lng,
      radiusM: options.radiusM ?? SAFE_MEET_DEFAULT_RADIUS_M,
      limit: options.limit ?? SAFE_MEET_DEFAULT_LIMIT,
      spotTypes: options.spotTypes,
    },
    executor,
  );
}

/**
 * Looks up a single `Visit` by ID for an authorized conversation participant (`buyerId` or `sellerId`).
 *
 * Location Privacy Invariant (`10 §8.3–8.4`, `P3-DB-01`):
 * - Suppresses exact listing coordinates in SQL (`revealed_lat = NULL`, `revealed_lng = NULL`)
 *   UNLESS `v.status = 'CONFIRMED'` AND (`v.exact_location_revealed = true` OR `c.exact_location_revealed_to_buyer = true`).
 * - Non-participants receive `null`.
 */
export async function getVisitById(
  visitId: string,
  viewerId: string,
  db?: DbQueryExecutor,
): Promise<VisitDetailRow | null> {
  const executor = db ?? getPrismaClient();

  const rows = await executor.$queryRaw<RawVisitDetailRow[]>(Prisma.sql`
    SELECT
      v.id,
      v.conversation_id,
      c.listing_id,
      l.public_code AS listing_public_code,
      l.title AS listing_title,
      l.status AS listing_status,
      l.location_precision AS listing_location_precision,
      l.public_lat AS listing_public_lat,
      l.public_lng AS listing_public_lng,
      c.buyer_id,
      c.seller_id,
      c.deal_stage,
      v.proposer_id,
      v.scheduled_at,
      v.status,
      v.notes,
      v.custom_place,
      s.id AS spot_id,
      s.name_en AS spot_name_en,
      s.name_ml AS spot_name_ml,
      s.spot_type AS spot_type,
      s.address AS spot_address,
      s.lat AS spot_lat,
      s.lng AS spot_lng,
      s.has_cctv AS spot_has_cctv,
      s.is_24_hours AS spot_is_24_hours,
      (
        v.status = 'CONFIRMED'::"VisitStatus"
        AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
      ) AS is_exact_revealed,
      CASE
        WHEN v.status = 'CONFIRMED'::"VisitStatus"
          AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
        THEN ST_Y(l.location::geometry)::double precision
        ELSE NULL
      END AS revealed_lat,
      CASE
        WHEN v.status = 'CONFIRMED'::"VisitStatus"
          AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
        THEN ST_X(l.location::geometry)::double precision
        ELSE NULL
      END AS revealed_lng,
      v.confirmed_at,
      v.completed_at,
      v.cancelled_at,
      v.version,
      v.created_at,
      v.updated_at
    FROM public.visits v
    JOIN public.conversations c ON c.id = v.conversation_id
    JOIN public.listings l ON l.id = c.listing_id
    LEFT JOIN public.safe_meet_spots s ON s.id = v.safe_meet_spot_id
    WHERE v.id = ${visitId}::uuid
      AND (c.buyer_id = ${viewerId}::uuid OR c.seller_id = ${viewerId}::uuid)
    LIMIT 1
  `);

  const row = rows[0];
  if (!row) {
    return null;
  }

  return mapRawVisitDetailRow(row, viewerId);
}

/**
 * Lists all `Visit` records for a conversation (newest scheduled first) for an authorized participant,
 * applying the same SQL-level exact listing coordinate suppression unless `status = 'CONFIRMED'`.
 */
export async function listConversationVisits(
  conversationId: string,
  viewerId: string,
  db?: DbQueryExecutor,
): Promise<readonly VisitDetailRow[]> {
  const executor = db ?? getPrismaClient();

  const rows = await executor.$queryRaw<RawVisitDetailRow[]>(Prisma.sql`
    SELECT
      v.id,
      v.conversation_id,
      c.listing_id,
      l.public_code AS listing_public_code,
      l.title AS listing_title,
      l.status AS listing_status,
      l.location_precision AS listing_location_precision,
      l.public_lat AS listing_public_lat,
      l.public_lng AS listing_public_lng,
      c.buyer_id,
      c.seller_id,
      c.deal_stage,
      v.proposer_id,
      v.scheduled_at,
      v.status,
      v.notes,
      v.custom_place,
      s.id AS spot_id,
      s.name_en AS spot_name_en,
      s.name_ml AS spot_name_ml,
      s.spot_type AS spot_type,
      s.address AS spot_address,
      s.lat AS spot_lat,
      s.lng AS spot_lng,
      s.has_cctv AS spot_has_cctv,
      s.is_24_hours AS spot_is_24_hours,
      (
        v.status = 'CONFIRMED'::"VisitStatus"
        AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
      ) AS is_exact_revealed,
      CASE
        WHEN v.status = 'CONFIRMED'::"VisitStatus"
          AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
        THEN ST_Y(l.location::geometry)::double precision
        ELSE NULL
      END AS revealed_lat,
      CASE
        WHEN v.status = 'CONFIRMED'::"VisitStatus"
          AND (v.exact_location_revealed = true OR c.exact_location_revealed_to_buyer = true)
        THEN ST_X(l.location::geometry)::double precision
        ELSE NULL
      END AS revealed_lng,
      v.confirmed_at,
      v.completed_at,
      v.cancelled_at,
      v.version,
      v.created_at,
      v.updated_at
    FROM public.visits v
    JOIN public.conversations c ON c.id = v.conversation_id
    JOIN public.listings l ON l.id = c.listing_id
    LEFT JOIN public.safe_meet_spots s ON s.id = v.safe_meet_spot_id
    WHERE v.conversation_id = ${conversationId}::uuid
      AND (c.buyer_id = ${viewerId}::uuid OR c.seller_id = ${viewerId}::uuid)
    ORDER BY v.scheduled_at DESC, v.created_at DESC
  `);

  return rows.map((r) => mapRawVisitDetailRow(r, viewerId));
}
