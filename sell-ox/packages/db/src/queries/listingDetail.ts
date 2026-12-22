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
  type QuotaTier,
  type RiskLevel,
  type VerificationType,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import { normalizePublicCode } from '../utils/publicCode.js';
import { buildSellerVerifications, mapRawBrowseRow } from './browseListings.js';
import {
  buildBidirectionalBlockExclusionSql,
  parseGeoJsonPolygon,
  type DbQueryExecutor,
  type ListingDetailRow,
  type PublicListingMediaItem,
  type SimilarListingsResult,
} from './types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface GetListingDetailOptions {
  readonly viewerId?: string | null | undefined;
  /**
   * When `false` (the default for all public discovery and MCP callers),
   * `boundary` is unconditionally suppressed (`null`) whenever
   * `locationPrecision === 'APPROXIMATE'` (`00 D-26`, `03 §8.2`).
   * Private `location` is NEVER projected under any flag.
   */
  readonly allowOwnerApproximateBoundary?: boolean | undefined;
}

interface RawMediaJsonItem {
  id: string;
  type: MediaType;
  status: MediaStatus;
  sortOrder: number;
  urlThumb: string | null;
  urlCard: string | null;
  urlFull: string | null;
  width: number | null;
  height: number | null;
  durationS: number | null;
  blurhash: string | null;
  takenInApp: boolean;
}

interface RawListingDetailQueryRow {
  id: string;
  public_code: string;
  seller_id: string;
  mode_key: string;
  category_id: string;
  category_key: string;
  schema_version: number;
  locality_id: string | null;
  locality_name: string;
  district: string;
  listing_type: ListingType;
  status: ListingStatus;
  title: string;
  description: string;
  language: Language;
  price_inr: number;
  negotiable: boolean;
  open_to_exchange: boolean;
  condition: ItemCondition | null;
  attributes: Record<string, unknown> | null;
  price_verdict: PriceVerdict;
  location_precision: LocationPrecision;
  public_lat: number;
  public_lng: number;
  has_boundary: boolean;
  boundary_geojson: string | null;
  boundary_area_cent: number | null;
  is_promoted: boolean;
  boost_plan: BoostPlan | null;
  views_count: number;
  saves_count: number;
  chats_count: number;
  relist_count: number;
  price_change_count: number;
  public_question_count: number;
  active_offer_count: number;
  is_watched: boolean;
  viewer_conversation_id: string | null;
  viewer_has_reported: boolean;
  risk_level: RiskLevel;
  version: number;
  published_at: Date | null;
  expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
  seller_name: string;
  seller_avatar_url: string | null;
  seller_is_dealer: boolean;
  seller_quota_tier: QuotaTier;
  seller_phone_verified: boolean;
  seller_email_verified: boolean;
  seller_govt_id_verified: boolean;
  seller_extra_verifications: VerificationType[] | null;
  seller_rating_avg: number;
  seller_rating_count: number;
  seller_sold_count: number;
  seller_active_listing_count: number;
  seller_response_time_s: number | null;
  seller_last_active_at: Date | null;
  seller_member_since: Date;
  val_verdict: PriceVerdict | null;
  p25_inr: number | null;
  median_inr: number | null;
  p75_inr: number | null;
  val_sample_size: number | null;
  val_radius_used_m: number | null;
  explanation_en: string | null;
  explanation_ml: string | null;
  media: RawMediaJsonItem[] | null;
}

/**
 * `Q7` — Single-Roundtrip Listing Detail Hydration (`GET /v1/listings/:id`, `03 §6 Q7`).
 *
 * Security & Privacy Invariants (`00 D-26`, `AGENTS.md §4`):
 * - Accepts either listing UUID (`id`) or Crockford Base32 `publicCode` (`SX-XXXXXX`).
 * - Projects strictly `public_lat` / `public_lng` (`publicPoint`) — NEVER private `location`!
 * - Suppresses `boundary` polygon GeoJSON when `location_precision = 'APPROXIMATE'`.
 * - Strips seller PII (`phone_e164`, `email`, raw `risk_score`, raw `RiskSignal.details`).
 * - Excludes listings when a bidirectional `Block` exists between `viewerId` and `seller_id`.
 */
export async function getListingDetail(
  idOrPublicCode: string,
  viewerOrOptions?: string | null | GetListingDetailOptions,
  db?: DbQueryExecutor,
): Promise<ListingDetailRow | null> {
  const trimmed = idOrPublicCode.trim();
  if (!trimmed) {
    return null;
  }

  const options: GetListingDetailOptions =
    typeof viewerOrOptions === 'string' || viewerOrOptions === null || viewerOrOptions === undefined
      ? { viewerId: viewerOrOptions }
      : viewerOrOptions;

  const viewerUuid = options.viewerId ?? null;
  const allowOwnerApproxBoundary = Boolean(options.allowOwnerApproximateBoundary);

  const isUuid = UUID_REGEX.test(trimmed);
  const normalizedCode = isUuid ? null : normalizePublicCode(trimmed);
  if (!isUuid && !normalizedCode) {
    return null;
  }

  const idPredicate = isUuid
    ? Prisma.sql`l.id = ${trimmed}::uuid`
    : Prisma.sql`l.public_code = ${normalizedCode!}`;

  const blockSql = buildBidirectionalBlockExclusionSql(viewerUuid);
  const executor = db ?? getPrismaClient();

  const rows = await executor.$queryRaw<RawListingDetailQueryRow[]>(Prisma.sql`
    SELECT
      l.id,
      l.public_code,
      l.seller_id,
      l.mode_key,
      l.category_id,
      l.category_key,
      cat.schema_version,
      l.locality_id,
      l.locality_name,
      l.district,
      l.listing_type,
      l.status,
      l.title,
      l.description,
      l.language,
      l.price_inr,
      l.negotiable,
      l.open_to_exchange,
      l.condition,
      l.attributes,
      l.price_verdict,
      l.location_precision,
      l.public_lat,
      l.public_lng,
      (l.boundary IS NOT NULL) AS has_boundary,
      CASE
        WHEN l.boundary IS NOT NULL AND (
          l.location_precision = 'EXACT'
          OR (${allowOwnerApproxBoundary}::boolean IS TRUE AND ${viewerUuid}::uuid IS NOT NULL AND l.seller_id = ${viewerUuid}::uuid)
        )
        THEN ST_AsGeoJSON(l.boundary::geometry, 6)
        ELSE NULL
      END AS boundary_geojson,
      l.boundary_area_cent,
      (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_promoted,
      CASE
        WHEN l.boosted_until IS NOT NULL AND l.boosted_until > NOW() THEN l.boost_plan
        ELSE NULL
      END AS boost_plan,
      l.views_count,
      l.saves_count,
      l.chats_count,
      l.relist_count,
      l.risk_level,
      l.version,
      l.published_at,
      l.expires_at,
      l.created_at,
      l.updated_at,
      -- Seller public trust snapshot (never phone_e164 / email)
      u.display_name AS seller_name,
      u.avatar_url AS seller_avatar_url,
      u.is_dealer AS seller_is_dealer,
      u.quota_tier AS seller_quota_tier,
      u.phone_verified AS seller_phone_verified,
      u.email_verified AS seller_email_verified,
      u.govt_id_verified AS seller_govt_id_verified,
      (
        SELECT ARRAY_AGG(DISTINCT v.type)
        FROM public.verifications v
        WHERE v.user_id = u.id AND v.status = 'VERIFIED'
      ) AS seller_extra_verifications,
      u.rating_avg AS seller_rating_avg,
      u.rating_count AS seller_rating_count,
      u.sold_count AS seller_sold_count,
      (
        SELECT COUNT(*)::int
        FROM public.listings sl
        WHERE sl.seller_id = u.id AND sl.status = 'ACTIVE' AND sl.deleted_at IS NULL
      ) AS seller_active_listing_count,
      u.response_time_median_s AS seller_response_time_s,
      u.last_active_at AS seller_last_active_at,
      u.created_at AS seller_member_since,
      -- Valuation band
      pv.verdict AS val_verdict,
      pv.p25_inr,
      pv.median_inr,
      pv.p75_inr,
      pv.sample_size AS val_sample_size,
      pv.radius_used_m AS val_radius_used_m,
      pv.explanation_en,
      pv.explanation_ml,
      -- Counts & viewer-specific state
      (
        SELECT COUNT(*)::int
        FROM public.listing_price_history ph
        WHERE ph.listing_id = l.id
      ) AS price_change_count,
      (
        SELECT COUNT(*)::int
        FROM public.listing_questions q
        WHERE q.listing_id = l.id AND q.is_public = true AND q.is_hidden = false
      ) AS public_question_count,
      CASE
        WHEN ${viewerUuid}::uuid IS NULL THEN 0
        ELSE (
          SELECT COUNT(*)::int
          FROM public.offers o
          JOIN public.conversations c ON c.id = o.conversation_id
          WHERE c.listing_id = l.id
            AND (c.buyer_id = ${viewerUuid}::uuid OR c.seller_id = ${viewerUuid}::uuid)
            AND o.status IN ('PENDING', 'COUNTERED')
        )
      END AS active_offer_count,
      CASE
        WHEN ${viewerUuid}::uuid IS NULL THEN false
        ELSE EXISTS (
          SELECT 1
          FROM public.watches w
          WHERE w.user_id = ${viewerUuid}::uuid AND w.listing_id = l.id
        )
      END AS is_watched,
      CASE
        WHEN ${viewerUuid}::uuid IS NULL THEN NULL::uuid
        ELSE (
          SELECT c.id
          FROM public.conversations c
          WHERE c.listing_id = l.id
            AND (c.buyer_id = ${viewerUuid}::uuid OR c.seller_id = ${viewerUuid}::uuid)
          ORDER BY c.updated_at DESC
          LIMIT 1
        )
      END AS viewer_conversation_id,
      CASE
        WHEN ${viewerUuid}::uuid IS NULL THEN false
        ELSE EXISTS (
          SELECT 1
          FROM public.reports r
          WHERE r.reporter_id = ${viewerUuid}::uuid
            AND r.target_type = 'LISTING'
            AND r.target_id = l.id
        )
      END AS viewer_has_reported,
      COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', m.id,
              'type', m.type,
              'status', m.status,
              'sortOrder', m.sort_order,
              'urlThumb', m.url_thumb,
              'urlCard', m.url_card,
              'urlFull', m.url_full,
              'width', m.width,
              'height', m.height,
              'durationS', m.duration_s,
              'blurhash', m.blurhash,
              'takenInApp', m.taken_in_app
            )
            ORDER BY m.sort_order ASC
          )
          FROM public.listing_media m
          WHERE m.listing_id = l.id
            AND (
              m.status = 'READY'
              OR (${viewerUuid}::uuid IS NOT NULL AND l.seller_id = ${viewerUuid}::uuid)
            )
        ),
        '[]'::jsonb
      ) AS media
    FROM public.listings l
    JOIN public.users u ON u.id = l.seller_id
    JOIN public.categories cat ON cat.id = l.category_id
    LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
    WHERE ${idPredicate}
      AND l.deleted_at IS NULL
      AND (
        l.status IN ('ACTIVE', 'RESERVED', 'SOLD')
        OR (${viewerUuid}::uuid IS NOT NULL AND l.seller_id = ${viewerUuid}::uuid)
      )
      ${blockSql}
    LIMIT 1
  `);

  const row = rows[0];
  if (!row) {
    return null;
  }

  const baseVerifications = buildSellerVerifications({
    phoneVerified: row.seller_phone_verified,
    emailVerified: row.seller_email_verified,
    govtIdVerified: row.seller_govt_id_verified,
  });
  const verificationsSet = new Set<VerificationType>(baseVerifications);
  if (Array.isArray(row.seller_extra_verifications)) {
    for (const v of row.seller_extra_verifications) {
      verificationsSet.add(v);
    }
  }

  const mediaItems: PublicListingMediaItem[] = (row.media ?? []).map((m) => ({
    id: m.id,
    type: m.type,
    status: m.status,
    sortOrder: m.sortOrder,
    urlThumb: m.urlThumb,
    urlCard: m.urlCard,
    urlFull: m.urlFull,
    width: m.width,
    height: m.height,
    durationS: m.durationS,
    blurhash: m.blurhash,
    takenInApp: Boolean(m.takenInApp),
  }));

  const isOwner = viewerUuid !== null && row.seller_id === viewerUuid;
  const shouldExposeBoundary =
    row.location_precision === 'EXACT' || (allowOwnerApproxBoundary && isOwner);

  return {
    id: row.id,
    publicCode: row.public_code,
    sellerId: row.seller_id,
    modeKey: row.mode_key,
    categoryId: row.category_id,
    categoryKey: row.category_key,
    schemaVersion: row.schema_version,
    localityId: row.locality_id,
    localityName: row.locality_name,
    district: row.district,
    listingType: row.listing_type,
    status: row.status,
    title: row.title,
    description: row.description,
    language: row.language,
    priceInr: row.price_inr,
    negotiable: row.negotiable,
    openToExchange: row.open_to_exchange,
    condition: row.condition,
    attributes: row.attributes ?? {},
    priceVerdict: row.price_verdict,
    locationPrecision: row.location_precision,
    publicPoint: {
      lat: row.public_lat,
      lng: row.public_lng,
    },
    publicLat: row.public_lat,
    publicLng: row.public_lng,
    hasBoundary: row.has_boundary,
    boundary: shouldExposeBoundary ? parseGeoJsonPolygon(row.boundary_geojson) : null,
    boundaryAreaCent: shouldExposeBoundary ? row.boundary_area_cent : null,
    isPromoted: row.is_promoted,
    boostPlan: row.boost_plan,
    viewsCount: row.views_count,
    savesCount: row.saves_count,
    chatsCount: row.chats_count,
    relistCount: row.relist_count,
    priceChangeCount: row.price_change_count,
    publicQuestionCount: row.public_question_count,
    activeOfferCount: row.active_offer_count,
    isOwner,
    isWatched: row.is_watched,
    viewerConversationId: row.viewer_conversation_id,
    viewerHasReported: row.viewer_has_reported,
    riskLevel: row.risk_level,
    media: mediaItems,
    seller: {
      id: row.seller_id,
      displayName: row.seller_name,
      avatarUrl: row.seller_avatar_url,
      verifications: [...verificationsSet],
      ratingAvg: row.seller_rating_count > 0 ? row.seller_rating_avg : null,
      isDealer: row.seller_is_dealer,
      isProSeller: row.seller_is_dealer || row.seller_quota_tier === 'PRO',
      quotaTier: row.seller_quota_tier,
      phoneVerified: row.seller_phone_verified,
      emailVerified: row.seller_email_verified,
      govtIdVerified: row.seller_govt_id_verified,
      ratingCount: row.seller_rating_count,
      soldCount: row.seller_sold_count,
      activeListingCount: row.seller_active_listing_count,
      responseTimeMedianS: row.seller_response_time_s,
      memberSince: row.seller_member_since,
      lastActiveAt: row.seller_last_active_at,
    },
    valuation:
      row.val_verdict !== null
        ? {
            verdict: row.val_verdict,
            p25Inr: row.p25_inr,
            medianInr: row.median_inr,
            p75Inr: row.p75_inr,
            sampleSize: row.val_sample_size ?? 0,
            radiusUsedM: row.val_radius_used_m,
            explanationEn: row.explanation_en,
            explanationMl: row.explanation_ml,
          }
        : null,
    version: row.version,
    publishedAt: row.published_at,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface SimilarListingsQueryInput {
  readonly listingId: string;
  readonly viewerId?: string | null | undefined;
  readonly limit?: number | undefined;
  readonly radiusM?: number | undefined;
}

/**
 * Finds similar active listings (hybrid `pgvector` cosine similarity `<=>` + category/price/spatial proximity)
 * and cheaper nearby peers in the same category (`GET /v1/listings/:id/similar`, `find_similar`).
 * Projects strictly `public_location`, NEVER private `location`.
 */
export async function getSimilarListings(
  params: SimilarListingsQueryInput,
  db?: DbQueryExecutor,
): Promise<SimilarListingsResult> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(1, Math.min(params.limit ?? 10, 20));
  const radiusM = params.radiusM ?? 25_000;
  const viewerUuid = params.viewerId ?? null;
  const blockSql = buildBidirectionalBlockExclusionSql(viewerUuid);

  type RawSimilarRow = Parameters<typeof mapRawBrowseRow>[0];

  const [similarRaw, cheaperRaw] = await Promise.all([
    executor.$queryRaw<RawSimilarRow[]>(Prisma.sql`
      WITH target AS (
        SELECT
          l.id,
          l.category_key,
          l.listing_type,
          l.price_inr,
          l.public_location,
          le.text_vec
        FROM public.listings l
        LEFT JOIN public.listing_embeddings le ON le.listing_id = l.id
        WHERE l.id = ${params.listingId}::uuid AND l.deleted_at IS NULL
        LIMIT 1
      )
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
        ROUND(ST_Distance(l.public_location, t.public_location))::int AS distance_m,
        false AS is_promoted_slot,
        l.boost_plan,
        CASE
          WHEN ${viewerUuid}::uuid IS NULL THEN false
          ELSE EXISTS (
            SELECT 1 FROM public.watches w
            WHERE w.user_id = ${viewerUuid}::uuid AND w.listing_id = l.id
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
        tm.taken_in_app AS thumb_taken_in_app,
        u.display_name AS seller_name,
        u.avatar_url AS seller_avatar_url,
        u.phone_verified AS seller_phone_verified,
        u.email_verified AS seller_email_verified,
        u.govt_id_verified AS seller_govt_id_verified,
        u.rating_avg AS seller_rating_avg,
        u.rating_count AS seller_rating_count,
        pv.p25_inr,
        pv.median_inr,
        pv.p75_inr,
        0::double precision AS value_rank_score,
        COALESCE(l.published_at, l.created_at) AS sort_ts,
        l.published_at,
        l.expires_at,
        l.created_at
      FROM public.listings l
      CROSS JOIN target t
      JOIN public.users u ON u.id = l.seller_id
      LEFT JOIN public.listing_embeddings le ON le.listing_id = l.id
      LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS media_count
        FROM public.listing_media lm
        WHERE lm.listing_id = l.id AND lm.status = 'READY'
      ) mc ON true
      LEFT JOIN LATERAL (
        SELECT
          lm.id, lm.type, lm.status, lm.sort_order,
          lm.url_thumb, lm.url_card, lm.url_full,
          lm.width, lm.height, lm.duration_s, lm.blurhash, lm.taken_in_app
        FROM public.listing_media lm
        WHERE lm.listing_id = l.id AND lm.status = 'READY'
        ORDER BY lm.sort_order ASC
        LIMIT 1
      ) tm ON true
      WHERE l.id <> t.id
        AND l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND l.category_key = t.category_key
        AND l.listing_type = t.listing_type
        AND ST_DWithin(l.public_location, t.public_location, ${radiusM}::double precision)
        ${blockSql}
      ORDER BY
        CASE
          WHEN t.text_vec IS NOT NULL AND le.text_vec IS NOT NULL
          THEN (le.text_vec <=> t.text_vec)
          ELSE 1.0
        END ASC,
        ABS(l.price_inr - t.price_inr) ASC,
        ST_Distance(l.public_location, t.public_location) ASC
      LIMIT ${limit}
    `),
    executor.$queryRaw<RawSimilarRow[]>(Prisma.sql`
      WITH target AS (
        SELECT id, category_key, listing_type, price_inr, public_location
        FROM public.listings
        WHERE id = ${params.listingId}::uuid AND deleted_at IS NULL
        LIMIT 1
      )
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
        ROUND(ST_Distance(l.public_location, t.public_location))::int AS distance_m,
        false AS is_promoted_slot,
        l.boost_plan,
        CASE
          WHEN ${viewerUuid}::uuid IS NULL THEN false
          ELSE EXISTS (
            SELECT 1 FROM public.watches w
            WHERE w.user_id = ${viewerUuid}::uuid AND w.listing_id = l.id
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
        tm.taken_in_app AS thumb_taken_in_app,
        u.display_name AS seller_name,
        u.avatar_url AS seller_avatar_url,
        u.phone_verified AS seller_phone_verified,
        u.email_verified AS seller_email_verified,
        u.govt_id_verified AS seller_govt_id_verified,
        u.rating_avg AS seller_rating_avg,
        u.rating_count AS seller_rating_count,
        pv.p25_inr,
        pv.median_inr,
        pv.p75_inr,
        0::double precision AS value_rank_score,
        COALESCE(l.published_at, l.created_at) AS sort_ts,
        l.published_at,
        l.expires_at,
        l.created_at
      FROM public.listings l
      CROSS JOIN target t
      JOIN public.users u ON u.id = l.seller_id
      LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS media_count
        FROM public.listing_media lm
        WHERE lm.listing_id = l.id AND lm.status = 'READY'
      ) mc ON true
      LEFT JOIN LATERAL (
        SELECT
          lm.id, lm.type, lm.status, lm.sort_order,
          lm.url_thumb, lm.url_card, lm.url_full,
          lm.width, lm.height, lm.duration_s, lm.blurhash, lm.taken_in_app
        FROM public.listing_media lm
        WHERE lm.listing_id = l.id AND lm.status = 'READY'
        ORDER BY lm.sort_order ASC
        LIMIT 1
      ) tm ON true
      WHERE l.id <> t.id
        AND l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND l.category_key = t.category_key
        AND l.listing_type = t.listing_type
        AND t.price_inr > 0
        AND l.price_inr > 0
        AND l.price_inr < t.price_inr
        AND ST_DWithin(l.public_location, t.public_location, ${radiusM}::double precision)
        ${blockSql}
      ORDER BY l.price_inr ASC, ST_Distance(l.public_location, t.public_location) ASC
      LIMIT ${Math.min(limit, 6)}
    `),
  ]);

  return {
    similar: similarRaw.map((r) => mapRawBrowseRow(r, false)),
    cheaperNearby: cheaperRaw.map((r) => mapRawBrowseRow(r, false)),
  };
}

export const queryListingDetail = getListingDetail;
export const querySimilarListings = getSimilarListings;
