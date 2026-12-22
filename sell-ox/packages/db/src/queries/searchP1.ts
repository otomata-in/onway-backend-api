import {
  Prisma,
  type ItemCondition,
  type ListingType,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import { normalizePublicCode } from '../utils/publicCode.js';
import {
  BROWSE_DEFAULT_LIMIT,
  BROWSE_MAX_LIMIT,
  BROWSE_PAGE1_MAX_PROMOTED,
  mapRawBrowseRow,
} from './browseListings.js';
import {
  buildAttributeFilterSql,
  buildBidirectionalBlockExclusionSql,
  type AttrFilterClause,
  type DbQueryExecutor,
  type PublicGeoBounds,
  type SearchP1ListingRow,
  type SearchP1Result,
} from './types.js';

export interface SearchP1CursorPayload {
  readonly score: number;
  readonly id: string;
}

export interface SearchP1Input {
  readonly queryText: string;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly radiusM?: number | undefined;
  readonly bbox?: PublicGeoBounds | undefined;
  readonly polygonGeoJson?: string | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly viewerId?: string | null | undefined;
  readonly cursor?: string | undefined;
  readonly offset?: number | undefined;
  readonly limit?: number | undefined;
}

type RawSearchP1Row = Parameters<typeof mapRawBrowseRow>[0] & {
  relevance_score: number;
  fts_score: number;
  trigram_score: number;
  total_approx: number;
};

export function encodeSearchP1Cursor(payload: SearchP1CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeSearchP1Cursor(cursor: string): SearchP1CursorPayload {
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<SearchP1CursorPayload>;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.score !== 'number' ||
      !Number.isFinite(parsed.score)
    ) {
      throw new Error('Malformed search cursor');
    }
    return { score: parsed.score, id: parsed.id };
  } catch {
    throw new RangeError('Invalid search pagination cursor');
  }
}

/**
 * `Q4` (Phase 1 FTS + `pg_trgm` + Spatial Branch) — Weighted Bilingual Search (`03 §6 Q4`, `04 §2.4`).
 *
 * Combines:
 * - Weighted `search_tsv` (`'english'` + `'simple'` + `sellox_unaccent`) via `websearch_to_tsquery`
 * - `pg_trgm` `word_similarity` over `title` and `locality_name` for Manglish/typo resilience
 * - Direct Crockford `SX-XXXXXX` public-code boost when `queryText` matches a listing code
 * - Spatial distance decay (`ST_Distance(public_location, ref_pt)`) + freshness decay
 * - Dynamic `/^[a-z0-9_]+$/` JSONB attribute filters, bidirectional `blocks` exclusion,
 *   cursor/offset pagination, and max `2` promoted listings on page 1 (`0` on page 2+).
 * - Strictly queries `public_location`, NEVER private `location`!
 */
export async function searchListingsP1(
  input: SearchP1Input,
  db?: DbQueryExecutor,
): Promise<SearchP1Result> {
  const queryText = input.queryText.trim();
  if (queryText.length === 0) {
    return {
      items: [],
      nextCursor: null,
      hasMore: false,
      totalApprox: 0,
    };
  }

  const executor = db ?? getPrismaClient();
  const limit = Math.max(1, Math.min(input.limit ?? BROWSE_DEFAULT_LIMIT, BROWSE_MAX_LIMIT));
  const decodedCursor = input.cursor ? decodeSearchP1Cursor(input.cursor) : null;
  const offset =
    decodedCursor === null && input.offset !== undefined && input.offset > 0
      ? Math.floor(input.offset)
      : 0;
  const isFirstPage = decodedCursor === null && offset === 0;

  const modeKey = input.modeKey ?? 'all';
  const modeSql = modeKey !== 'all' ? Prisma.sql`AND l.mode_key = ${modeKey}` : Prisma.empty;
  const catSql = input.categoryKey
    ? Prisma.sql`AND l.category_key = ${input.categoryKey}`
    : Prisma.empty;
  const typeSql = input.listingType
    ? Prisma.sql`AND l.listing_type = ${input.listingType}::"ListingType"`
    : Prisma.empty;
  const pMinSql =
    input.priceMin !== undefined ? Prisma.sql`AND l.price_inr >= ${input.priceMin}` : Prisma.empty;
  const pMaxSql =
    input.priceMax !== undefined ? Prisma.sql`AND l.price_inr <= ${input.priceMax}` : Prisma.empty;
  const condSql =
    input.conditions && input.conditions.length > 0
      ? Prisma.sql`AND l.condition::text = ANY(${[...input.conditions]}::text[])`
      : Prisma.empty;

  const hasRefCoords = input.lat !== undefined && input.lng !== undefined;
  const effectiveRadiusM = input.radiusM ?? 15_000;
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

  const geoDecayExpr = refPointExpr
    ? Prisma.sql`0.10 * EXP(-ST_Distance(l.public_location, ${refPointExpr}) / GREATEST(${effectiveRadiusM}::double precision * 0.5, 1000.0))`
    : Prisma.sql`0.0::double precision`;

  const normalizedPublicCode = normalizePublicCode(queryText);
  const codeMatchPred = normalizedPublicCode
    ? Prisma.sql`OR l.public_code = ${normalizedPublicCode}`
    : Prisma.empty;
  const codeBoostExpr = normalizedPublicCode
    ? Prisma.sql`CASE WHEN l.public_code = ${normalizedPublicCode} THEN 5.0 ELSE 0.0 END`
    : Prisma.sql`0.0::double precision`;

  const attrSql = buildAttributeFilterSql(input.attrFilters);
  const blockSql = buildBidirectionalBlockExclusionSql(input.viewerId);
  const viewerUuid = input.viewerId ?? null;

  const cursorSql = decodedCursor
    ? Prisma.sql`WHERE (s.relevance_score < ${decodedCursor.score}::double precision)
        OR (s.relevance_score = ${decodedCursor.score}::double precision AND s.id > ${decodedCursor.id}::uuid)`
    : Prisma.empty;

  const offsetSql = offset > 0 ? Prisma.sql`OFFSET ${offset}` : Prisma.empty;

  const rawRows = await executor.$queryRaw<RawSearchP1Row[]>(Prisma.sql`
    WITH q_params AS (
      SELECT
        ${queryText}::text AS raw_q,
        LOWER(public.sellox_unaccent(${queryText})) AS q_norm,
        (
          websearch_to_tsquery('english', public.sellox_unaccent(${queryText}))
          || websearch_to_tsquery('simple', public.sellox_unaccent(${queryText}))
        ) AS ts_q
    ),
    candidates AS (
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
        COALESCE(ts_rank_cd(l.search_tsv, qp.ts_q, 32), 0.0)::double precision AS fts_score,
        GREATEST(
          word_similarity(qp.q_norm, LOWER(public.sellox_unaccent(l.title))),
          similarity(LOWER(public.sellox_unaccent(l.title)), qp.q_norm),
          0.85 * word_similarity(qp.q_norm, LOWER(public.sellox_unaccent(l.locality_name)))
        )::double precision AS trigram_score,
        ${geoDecayExpr} AS geo_decay,
        (
          0.06 * EXP(
            -GREATEST(
              EXTRACT(EPOCH FROM (NOW() - COALESCE(l.published_at, l.created_at))),
              0.0
            ) / (86400.0 * 14.0)
          )
        )::double precision AS freshness_decay,
        ${codeBoostExpr} AS code_boost
      FROM public.listings l
      CROSS JOIN q_params qp
      WHERE l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND (
          (qp.ts_q <> ''::tsquery AND l.search_tsv @@ qp.ts_q)
          OR word_similarity(qp.q_norm, LOWER(public.sellox_unaccent(l.title))) >= 0.25
          OR LOWER(public.sellox_unaccent(l.title)) ILIKE ('%' || qp.q_norm || '%')
          OR word_similarity(qp.q_norm, LOWER(public.sellox_unaccent(l.locality_name))) >= 0.35
          OR l.title ILIKE ('%' || qp.raw_q || '%')
          ${codeMatchPred}
        )
        ${modeSql}
        ${catSql}
        ${typeSql}
        ${pMinSql}
        ${pMaxSql}
        ${condSql}
        ${spatialSql}
        ${attrSql}
        ${blockSql}
    ),
    scored AS (
      SELECT
        c.*,
        COUNT(*) OVER ()::int AS total_approx,
        CASE
          WHEN c.is_raw_boosted THEN (
            ROW_NUMBER() OVER (
              PARTITION BY c.is_raw_boosted
              ORDER BY
                (0.54 * LEAST(c.fts_score, 2.0) + 0.30 * c.trigram_score + c.geo_decay + c.freshness_decay + c.code_boost) DESC,
                c.boosted_until DESC NULLS LAST,
                c.id ASC
            ) <= ${BROWSE_PAGE1_MAX_PROMOTED}
          )
          ELSE false
        END AS is_promoted_slot,
        ROUND(
          (
            0.54 * LEAST(c.fts_score, 2.0)
            + 0.30 * c.trigram_score
            + c.geo_decay
            + c.freshness_decay
            + c.code_boost
          )::numeric,
          8
        )::double precision AS relevance_score
      FROM candidates c
    ),
    paged AS (
      SELECT s.*
      FROM scored s
      ${cursorSql}
      ORDER BY s.relevance_score DESC, s.id ASC
      LIMIT ${limit + 1}
      ${offsetSql}
    )
    SELECT
      p.*,
      pv.p25_inr,
      pv.median_inr,
      pv.p75_inr,
      0::double precision AS value_rank_score,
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
    LEFT JOIN public.price_valuations pv ON pv.listing_id = p.id
    LEFT JOIN LATERAL (
      SELECT COUNT(*)::int AS media_count
      FROM public.listing_media lm
      WHERE lm.listing_id = p.id AND lm.status = 'READY'
    ) mc ON true
    LEFT JOIN LATERAL (
      SELECT
        lm.id, lm.type, lm.status, lm.sort_order,
        lm.url_thumb, lm.url_card, lm.url_full,
        lm.width, lm.height, lm.duration_s, lm.blurhash, lm.taken_in_app
      FROM public.listing_media lm
      WHERE lm.listing_id = p.id AND lm.status = 'READY'
      ORDER BY lm.sort_order ASC
      LIMIT 1
    ) tm ON true
    ORDER BY p.relevance_score DESC, p.id ASC
  `);

  const totalApprox = rawRows[0]?.total_approx ?? 0;
  const hasMore = rawRows.length > limit;
  const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;

  let promotedUsed = 0;
  const items: SearchP1ListingRow[] = pageRows.map((row) => {
    const canPromote =
      isFirstPage && row.is_promoted_slot && promotedUsed < BROWSE_PAGE1_MAX_PROMOTED;
    if (canPromote) {
      promotedUsed += 1;
    }
    const base = mapRawBrowseRow(row, canPromote);
    return {
      ...base,
      relevanceScore: row.relevance_score,
      ftsScore: row.fts_score,
      trigramScore: row.trigram_score,
    };
  });

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeSearchP1Cursor({
          score: lastRow.relevance_score,
          id: lastRow.id,
        })
      : null;

  return {
    items,
    nextCursor,
    hasMore,
    totalApprox,
  };
}

export const querySearchP1 = searchListingsP1;
