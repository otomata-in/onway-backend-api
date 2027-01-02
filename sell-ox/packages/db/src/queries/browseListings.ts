import {
  Prisma,
  type BoostPlan,
  type ItemCondition,
  type Language,
  type ListingStatus,
  type ListingType,
  type LocationPrecision,
  type MediaStatus,
  type MediaType,
  type PriceVerdict,
  type VerificationType,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import {
  buildAttributeFilterSql,
  buildBidirectionalBlockExclusionSql,
  buildListingTextFilterSql,
  type AttrFilterClause,
  type BrowseListingRow,
  type BrowseListingsResult,
  type BrowseSort,
  type DbQueryExecutor,
  type PublicGeoBounds,
  type PublicListingMediaItem,
} from './types.js';

export const BROWSE_DEFAULT_LIMIT = 20 as const;
export const BROWSE_MAX_LIMIT = 50 as const;
export const BROWSE_PAGE1_MAX_PROMOTED = 2 as const;

export interface BrowseCursorPayload {
  readonly sort: BrowseSort;
  readonly id: string;
  readonly priceInr?: number | undefined;
  readonly distanceM?: number | undefined;
  readonly valueScore?: number | undefined;
  readonly sortTsIso?: string | undefined;
  readonly isPromotedSlot?: boolean | undefined;
}

export interface BrowseListingsInput {
  /** Keeps only listings that match these search words; the order still follows `sort`. */
  readonly queryText?: string | undefined;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly sellerId?: string | undefined;
  readonly statuses?: readonly ListingStatus[] | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly radiusM?: number | undefined;
  readonly bbox?: PublicGeoBounds | undefined;
  readonly polygonGeoJson?: string | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly sort?: BrowseSort | undefined;
  readonly cursor?: string | undefined;
  readonly limit?: number | undefined;
  readonly viewerId?: string | null | undefined;
}

interface RawBrowseListingRow {
  id: string;
  public_code: string;
  seller_id: string;
  mode_key: string;
  category_id: string;
  category_key: string;
  listing_type: ListingType;
  status: ListingStatus;
  title: string;
  language: Language;
  price_inr: number;
  negotiable: boolean;
  open_to_exchange: boolean;
  condition: ItemCondition | null;
  attributes: Record<string, unknown> | null;
  price_verdict: PriceVerdict;
  locality_id: string | null;
  locality_name: string;
  district: string;
  public_lat: number;
  public_lng: number;
  location_precision: LocationPrecision;
  has_boundary: boolean;
  boundary_area_cent: number | null;
  distance_m: number | null;
  is_promoted_slot: boolean;
  boost_plan: BoostPlan | null;
  is_watched: boolean;
  media_count: number;
  thumb_id: string | null;
  thumb_type: MediaType | null;
  thumb_status: MediaStatus | null;
  thumb_sort_order: number | null;
  thumb_url_thumb: string | null;
  thumb_url_card: string | null;
  thumb_url_full: string | null;
  thumb_width: number | null;
  thumb_height: number | null;
  thumb_duration_s: number | null;
  thumb_blurhash: string | null;
  thumb_taken_in_app: boolean | null;
  seller_name: string;
  seller_avatar_url: string | null;
  seller_phone_verified: boolean;
  seller_email_verified: boolean;
  seller_govt_id_verified: boolean;
  seller_rating_avg: number;
  seller_rating_count: number;
  p25_inr: number | null;
  median_inr: number | null;
  p75_inr: number | null;
  value_rank_score: number;
  sort_ts: Date;
  published_at: Date | null;
  expires_at: Date | null;
  created_at: Date;
}

export function encodeBrowseCursor(payload: BrowseCursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeBrowseCursor(cursor: string): BrowseCursorPayload {
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<BrowseCursorPayload>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.sort !== 'string') {
      throw new Error('Malformed cursor payload');
    }
    return parsed as BrowseCursorPayload;
  } catch {
    throw new RangeError('Invalid browse pagination cursor');
  }
}

export function buildSellerVerifications(flags: {
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
  readonly govtIdVerified: boolean;
}): readonly VerificationType[] {
  const verifications: VerificationType[] = [];
  if (flags.phoneVerified) verifications.push('PHONE');
  if (flags.emailVerified) verifications.push('EMAIL');
  if (flags.govtIdVerified) verifications.push('GOVT_ID');
  return verifications;
}

export function mapRawBrowseRow(
  row: RawBrowseListingRow,
  allowPromotedBadge: boolean,
): BrowseListingRow {
  const thumbnail: PublicListingMediaItem | null = row.thumb_id
    ? {
        id: row.thumb_id,
        type: row.thumb_type ?? 'IMAGE',
        status: row.thumb_status ?? 'READY',
        sortOrder: row.thumb_sort_order ?? 0,
        urlThumb: row.thumb_url_thumb,
        urlCard: row.thumb_url_card,
        urlFull: row.thumb_url_full,
        width: row.thumb_width,
        height: row.thumb_height,
        durationS: row.thumb_duration_s,
        blurhash: row.thumb_blurhash,
        takenInApp: Boolean(row.thumb_taken_in_app),
      }
    : null;

  const isPromoted = allowPromotedBadge && row.is_promoted_slot;

  return {
    id: row.id,
    publicCode: row.public_code,
    sellerId: row.seller_id,
    modeKey: row.mode_key,
    categoryId: row.category_id,
    categoryKey: row.category_key,
    listingType: row.listing_type,
    status: row.status,
    title: row.title,
    language: row.language,
    priceInr: row.price_inr,
    negotiable: row.negotiable,
    openToExchange: row.open_to_exchange,
    condition: row.condition,
    attributes: row.attributes ?? {},
    priceVerdict: row.price_verdict,
    localityId: row.locality_id,
    localityName: row.locality_name,
    district: row.district,
    publicPoint: {
      lat: row.public_lat,
      lng: row.public_lng,
    },
    publicLat: row.public_lat,
    publicLng: row.public_lng,
    locationPrecision: row.location_precision,
    hasBoundary: row.has_boundary,
    boundaryAreaCent: row.boundary_area_cent,
    distanceMeters: row.distance_m,
    isPromoted,
    boostPlan: isPromoted ? row.boost_plan : null,
    isWatched: row.is_watched,
    mediaCount: row.media_count,
    thumbnail,
    seller: {
      id: row.seller_id,
      displayName: row.seller_name,
      avatarUrl: row.seller_avatar_url,
      verifications: buildSellerVerifications({
        phoneVerified: row.seller_phone_verified,
        emailVerified: row.seller_email_verified,
        govtIdVerified: row.seller_govt_id_verified,
      }),
      ratingAvg: row.seller_rating_count > 0 ? row.seller_rating_avg : null,
    },
    p25Inr: row.p25_inr,
    medianInr: row.median_inr,
    p75Inr: row.p75_inr,
    publishedAt: row.published_at,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

/**
 * `Q2` + `Q3` — Cursor-Paginated Feed & Geo Area Browse (`03 §6 Q2–Q3`, `04 §2.4`).
 *
 * Supports:
 * - Radius `ST_DWithin(public_location, ...)` + drawn GeoJSON polygon `ST_Covers` + bbox `ST_MakeEnvelope`
 * - Dynamic JSONB `attributes` range / enum / exact / boolean filters (`/^[a-z0-9_]+$/`)
 * - Keyset cursor pagination across `newest`, `nearest`, `price_asc`, `price_desc`, and `best_value`
 * - Bidirectional `blocks` exclusion and personalized `isWatched` flag
 * - Strict promoted listing cap: max `2` promoted listings on page 1, `0` on page 2+
 * - Strictly projects `public_location` (`public_lat` / `public_lng`), NEVER private `location`!
 */
export async function browseListings(
  input: BrowseListingsInput,
  db?: DbQueryExecutor,
): Promise<BrowseListingsResult> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(1, Math.min(input.limit ?? BROWSE_DEFAULT_LIMIT, BROWSE_MAX_LIMIT));
  const hasRefCoords = input.lat !== undefined && input.lng !== undefined;

  const sort: BrowseSort = input.sort ?? (hasRefCoords ? 'nearest' : 'newest');
  if (sort === 'nearest' && !hasRefCoords) {
    throw new RangeError("Sort 'nearest' requires both 'lat' and 'lng' coordinates");
  }

  const decodedCursor = input.cursor ? decodeBrowseCursor(input.cursor) : null;
  if (decodedCursor && decodedCursor.sort !== sort) {
    throw new RangeError(
      `Cursor sort '${decodedCursor.sort}' does not match requested sort '${sort}'`,
    );
  }

  const isFirstPage = decodedCursor === null;
  const modeKey = input.modeKey ?? 'all';
  const statuses = input.statuses && input.statuses.length > 0 ? [...input.statuses] : ['ACTIVE'];

  const modeSql = modeKey !== 'all' ? Prisma.sql`AND l.mode_key = ${modeKey}` : Prisma.empty;
  const catSql = input.categoryKey
    ? Prisma.sql`AND l.category_key = ${input.categoryKey}`
    : Prisma.empty;
  const typeSql = input.listingType
    ? Prisma.sql`AND l.listing_type = ${input.listingType}::"ListingType"`
    : Prisma.empty;
  const sellerSql = input.sellerId
    ? Prisma.sql`AND l.seller_id = ${input.sellerId}::uuid`
    : Prisma.empty;
  const statusSql = Prisma.sql`AND l.status::text = ANY(${statuses}::text[])`;
  const pMinSql =
    input.priceMin !== undefined ? Prisma.sql`AND l.price_inr >= ${input.priceMin}` : Prisma.empty;
  const pMaxSql =
    input.priceMax !== undefined ? Prisma.sql`AND l.price_inr <= ${input.priceMax}` : Prisma.empty;
  const condSql =
    input.conditions && input.conditions.length > 0
      ? Prisma.sql`AND l.condition::text = ANY(${[...input.conditions]}::text[])`
      : Prisma.empty;

  const refPointExpr = hasRefCoords
    ? Prisma.sql`ST_SetSRID(ST_MakePoint(${input.lng!}::double precision, ${input.lat!}::double precision), 4326)::geography`
    : null;

  const spatialClauses: Prisma.Sql[] = [];
  if (input.polygonGeoJson) {
    spatialClauses.push(Prisma.sql`AND ST_Covers(
      ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${input.polygonGeoJson}), 4326)),
      l.public_location::geometry
    )`);
  } else if (input.bbox) {
    spatialClauses.push(Prisma.sql`AND (l.public_location::geometry) && ST_MakeEnvelope(
      ${input.bbox.minLng}::double precision,
      ${input.bbox.minLat}::double precision,
      ${input.bbox.maxLng}::double precision,
      ${input.bbox.maxLat}::double precision,
      4326
    ) AND ST_Intersects(
      l.public_location::geometry,
      ST_MakeEnvelope(
        ${input.bbox.minLng}::double precision,
        ${input.bbox.minLat}::double precision,
        ${input.bbox.maxLng}::double precision,
        ${input.bbox.maxLat}::double precision,
        4326
      )
    )`);
  } else if (refPointExpr && input.radiusM !== undefined) {
    spatialClauses.push(
      Prisma.sql`AND ST_DWithin(l.public_location, ${refPointExpr}, ${input.radiusM}::double precision)`,
    );
  }
  const spatialSql = spatialClauses.length > 0 ? Prisma.join(spatialClauses, ' ') : Prisma.empty;

  const distExpr = refPointExpr
    ? Prisma.sql`ROUND(ST_Distance(l.public_location, ${refPointExpr}))::int`
    : Prisma.sql`NULL::int`;

  const attrSql = buildAttributeFilterSql(input.attrFilters);
  const textSql = buildListingTextFilterSql(input.queryText);
  const blockSql = buildBidirectionalBlockExclusionSql(input.viewerId);
  const viewerUuid = input.viewerId ?? null;

  let cursorSql: Prisma.Sql = Prisma.empty;
  let orderSql: Prisma.Sql;

  switch (sort) {
    case 'nearest': {
      orderSql = Prisma.sql`ORDER BY b.distance_m ASC, b.id ASC`;
      if (decodedCursor && decodedCursor.distanceM !== undefined) {
        cursorSql = Prisma.sql`WHERE (b.distance_m, b.id) > (${decodedCursor.distanceM}::int, ${decodedCursor.id}::uuid)`;
      }
      break;
    }

    case 'price_asc': {
      orderSql = Prisma.sql`ORDER BY b.price_inr ASC, b.id ASC`;
      if (decodedCursor && decodedCursor.priceInr !== undefined) {
        cursorSql = Prisma.sql`WHERE (b.price_inr, b.id) > (${decodedCursor.priceInr}::int, ${decodedCursor.id}::uuid)`;
      }
      break;
    }

    case 'price_desc': {
      orderSql = Prisma.sql`ORDER BY b.price_inr DESC, b.id DESC`;
      if (decodedCursor && decodedCursor.priceInr !== undefined) {
        cursorSql = Prisma.sql`WHERE (b.price_inr, b.id) < (${decodedCursor.priceInr}::int, ${decodedCursor.id}::uuid)`;
      }
      break;
    }

    case 'best_value': {
      orderSql = Prisma.sql`ORDER BY b.value_rank_score DESC, b.sort_ts DESC, b.id DESC`;
      if (
        decodedCursor &&
        decodedCursor.valueScore !== undefined &&
        decodedCursor.sortTsIso !== undefined
      ) {
        cursorSql = Prisma.sql`WHERE (b.value_rank_score, b.sort_ts, b.id) < (
          ${decodedCursor.valueScore}::double precision,
          ${decodedCursor.sortTsIso}::timestamptz,
          ${decodedCursor.id}::uuid
        )`;
      }
      break;
    }

    case 'newest': {
      orderSql = Prisma.sql`ORDER BY b.is_promoted_slot DESC, b.sort_ts DESC, b.id DESC`;
      if (decodedCursor && decodedCursor.sortTsIso !== undefined) {
        cursorSql = Prisma.sql`WHERE (b.is_promoted_slot, b.sort_ts, b.id) < (
          ${Boolean(decodedCursor.isPromotedSlot)},
          ${decodedCursor.sortTsIso}::timestamptz,
          ${decodedCursor.id}::uuid
        )`;
      }
      break;
    }
  }

  const rawRows = await executor.$queryRaw<RawBrowseListingRow[]>(Prisma.sql`
    WITH filtered AS (
      SELECT
        l.id,
        l.public_code,
        l.seller_id,
        l.mode_key,
        l.category_id,
        l.category_key,
        l.listing_type,
        l.status,
        l.title,
        l.language,
        l.price_inr,
        l.negotiable,
        l.open_to_exchange,
        l.condition,
        l.attributes,
        l.price_verdict,
        l.locality_id,
        l.locality_name,
        l.district,
        l.public_lat,
        l.public_lng,
        l.location_precision,
        (l.boundary IS NOT NULL) AS has_boundary,
        l.boundary_area_cent,
        ${distExpr} AS distance_m,
        (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_raw_boosted,
        l.boost_plan,
        l.boosted_until,
        COALESCE(l.published_at, l.created_at) AS sort_ts,
        l.published_at,
        l.expires_at,
        l.created_at,
        pv.p25_inr,
        pv.median_inr,
        pv.p75_inr,
        COALESCE(
          CASE
            WHEN pv.median_inr IS NOT NULL AND pv.median_inr > 0 AND l.price_inr > 0
            THEN ((pv.median_inr - l.price_inr)::double precision / pv.median_inr::double precision)
                 + CASE l.price_verdict
                     WHEN 'GOOD' THEN 0.25
                     WHEN 'FAIR' THEN 0.05
                     ELSE -0.15
                   END
            ELSE -1.0
          END,
          -1.0
        )::double precision AS value_rank_score
      FROM public.listings l
      LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
      WHERE l.deleted_at IS NULL
        ${statusSql}
        ${modeSql}
        ${catSql}
        ${typeSql}
        ${sellerSql}
        ${pMinSql}
        ${pMaxSql}
        ${condSql}
        ${spatialSql}
        ${attrSql}
        ${textSql}
        ${blockSql}
    ),
    ranked AS (
      SELECT
        f.*,
        CASE
          WHEN f.is_raw_boosted THEN (
            ROW_NUMBER() OVER (
              PARTITION BY f.is_raw_boosted
              ORDER BY
                CASE f.boost_plan
                  WHEN 'TOP_7D' THEN 3
                  WHEN 'BOOST_7D' THEN 2
                  WHEN 'BOOST_3D' THEN 1
                  ELSE 0
                END DESC,
                f.boosted_until DESC NULLS LAST,
                f.sort_ts DESC,
                f.id DESC
            ) <= ${BROWSE_PAGE1_MAX_PROMOTED}
          )
          ELSE false
        END AS is_promoted_slot
      FROM filtered f
    ),
    paged AS (
      SELECT b.*
      FROM ranked b
      ${cursorSql}
      ${orderSql}
      LIMIT ${limit + 1}
    )
    SELECT
      p.*,
      u.display_name AS seller_name,
      u.avatar_url AS seller_avatar_url,
      u.phone_verified AS seller_phone_verified,
      u.email_verified AS seller_email_verified,
      u.govt_id_verified AS seller_govt_id_verified,
      u.rating_avg AS seller_rating_avg,
      u.rating_count AS seller_rating_count,
      CASE
        WHEN ${viewerUuid}::uuid IS NULL THEN false
        ELSE EXISTS (
          SELECT 1
          FROM public.watches w
          WHERE w.user_id = ${viewerUuid}::uuid AND w.listing_id = p.id
        )
      END AS is_watched,
      COALESCE(mc.media_count, 0)::int AS media_count,
      tm.id AS thumb_id,
      tm.type AS thumb_type,
      tm.status AS thumb_status,
      tm.sort_order AS thumb_sort_order,
      tm.url_thumb AS thumb_url_thumb,
      tm.url_card AS thumb_url_card,
      tm.url_full AS thumb_url_full,
      tm.width AS thumb_width,
      tm.height AS thumb_height,
      tm.duration_s AS thumb_duration_s,
      tm.blurhash AS thumb_blurhash,
      tm.taken_in_app AS thumb_taken_in_app
    FROM paged p
    JOIN public.users u ON u.id = p.seller_id
    LEFT JOIN LATERAL (
      SELECT COUNT(*)::int AS media_count
      FROM public.listing_media lm
      WHERE lm.listing_id = p.id AND lm.status = 'READY'
    ) mc ON true
    LEFT JOIN LATERAL (
      SELECT
        lm.id,
        lm.type,
        lm.status,
        lm.sort_order,
        lm.url_thumb,
        lm.url_card,
        lm.url_full,
        lm.width,
        lm.height,
        lm.duration_s,
        lm.blurhash,
        lm.taken_in_app
      FROM public.listing_media lm
      WHERE lm.listing_id = p.id AND lm.status = 'READY'
      ORDER BY lm.sort_order ASC
      LIMIT 1
    ) tm ON true
    ${
      sort === 'nearest'
        ? Prisma.sql`ORDER BY p.distance_m ASC, p.id ASC`
        : sort === 'price_asc'
          ? Prisma.sql`ORDER BY p.price_inr ASC, p.id ASC`
          : sort === 'price_desc'
            ? Prisma.sql`ORDER BY p.price_inr DESC, p.id DESC`
            : sort === 'best_value'
              ? Prisma.sql`ORDER BY p.value_rank_score DESC, p.sort_ts DESC, p.id DESC`
              : Prisma.sql`ORDER BY p.is_promoted_slot DESC, p.sort_ts DESC, p.id DESC`
    }
  `);

  const hasMore = rawRows.length > limit;
  const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;

  // Enforce strict promoted badge cap: max 2 on page 1, 0 on page 2+
  let promotedUsed = 0;
  const items = pageRows.map((row) => {
    const canPromote =
      isFirstPage && row.is_promoted_slot && promotedUsed < BROWSE_PAGE1_MAX_PROMOTED;
    if (canPromote) {
      promotedUsed += 1;
    }
    return mapRawBrowseRow(row, canPromote);
  });

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeBrowseCursor({
          sort,
          id: lastRow.id,
          priceInr: lastRow.price_inr,
          distanceM: lastRow.distance_m ?? undefined,
          valueScore: lastRow.value_rank_score,
          sortTsIso: lastRow.sort_ts.toISOString(),
          isPromotedSlot: lastRow.is_promoted_slot,
        })
      : null;

  return {
    items,
    nextCursor,
    hasMore,
  };
}

export const queryCatalogFeed = browseListings;
export const queryGeoAreaSearch = browseListings;
