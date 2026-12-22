import {
  Prisma,
  type ItemCondition,
  type ListingStatus,
  type ListingType,
  type LocationPrecision,
  type PriceVerdict,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import {
  buildAttributeFilterSql,
  buildBidirectionalBlockExclusionSql,
  type AttrFilterClause,
  type DbQueryExecutor,
  type PublicGeoPoint,
} from './types.js';

export const HYBRID_RRF_K = 60 as const;
export const HYBRID_RRF_DEFAULT_LIMIT = 20 as const;
export const HYBRID_RRF_MAX_LIMIT = 100 as const;
export const HYBRID_RRF_CANDIDATE_POOL = 100 as const;
export const HYBRID_EMBEDDING_DIMS = 768 as const;

export interface HybridRrfSearchInput {
  readonly queryText?: string | undefined;
  /** Optional 768-dim text embedding vector for `listing_embeddings.text_vec` cosine distance. */
  readonly queryVector?: readonly number[] | undefined;
  /** Optional 768-dim image embedding vector for `listing_embeddings.image_vec` cosine distance. */
  readonly imageVector?: readonly number[] | undefined;
  /** RRF smoothing constant (default `60`). */
  readonly rrfK?: number | undefined;
  readonly textVecWeight?: number | undefined;
  readonly imageVecWeight?: number | undefined;
  readonly ftsWeight?: number | undefined;
  readonly trgmWeight?: number | undefined;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly radiusM?: number | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly viewerId?: string | null | undefined;
  readonly candidatePool?: number | undefined;
  readonly limit?: number | undefined;
  readonly offset?: number | undefined;
}

export interface HybridRrfSearchRow {
  readonly id: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly priceInr: number;
  readonly priceVerdict: PriceVerdict;
  readonly localityName: string;
  readonly district: string;
  readonly locationPrecision: LocationPrecision;
  readonly publicPoint: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly thumbUrl: string | null;
  readonly rrfScore: number;
  readonly ftsScore: number | null;
  readonly trgmScore: number | null;
  readonly textVecDistance: number | null;
  readonly imageVecDistance: number | null;
  readonly ftsRank: number | null;
  readonly trgmRank: number | null;
  readonly textVecRank: number | null;
  readonly imageVecRank: number | null;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;
}

export interface HybridRrfSearchResult {
  readonly items: readonly HybridRrfSearchRow[];
  readonly rrfK: number;
  readonly totalCandidates: number;
  readonly hasMore: boolean;
}

interface RawHybridRrfRow {
  id: string;
  public_code: string;
  seller_id: string;
  mode_key: string;
  category_key: string;
  listing_type: ListingType;
  status: ListingStatus;
  title: string;
  price_inr: number;
  price_verdict: PriceVerdict;
  locality_name: string;
  district: string;
  location_precision: LocationPrecision;
  public_lat: number;
  public_lng: number;
  thumb_url: string | null;
  rrf_score: number;
  fts_score: number | null;
  trgm_score: number | null;
  text_vec_distance: number | null;
  image_vec_distance: number | null;
  fts_rank: number | null;
  trgm_rank: number | null;
  text_vec_rank: number | null;
  image_vec_rank: number | null;
  published_at: Date | null;
  created_at: Date;
  total_candidates: number;
}

function formatPgVector(vec: readonly number[], label: string): string {
  if (vec.length !== HYBRID_EMBEDDING_DIMS) {
    throw new RangeError(
      `Invalid ${label} dimension: expected ${HYBRID_EMBEDDING_DIMS}, got ${vec.length}`,
    );
  }
  const parts = new Array<string>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`Invalid non-finite element in ${label} at index ${i}`);
    }
    parts[i] = String(v);
  }
  return `[${parts.join(',')}]`;
}

/**
 * `Q4` — Hybrid Reciprocal Rank Fusion (`k=60`) Search (`03 §6 Q4`).
 *
 * Combines up to four independent rankers using RRF:
 * - Weighted bilingual FTS (`ts_rank_cd(search_tsv, ts_q, 32)`)
 * - Trigram similarity (`pg_trgm` `word_similarity` / `similarity`)
 * - pgvector cosine distance over `listing_embeddings.text_vec`
 * - pgvector cosine distance over `listing_embeddings.image_vec`
 *
 * Returns fused RRF score + public listing summaries with ONLY fuzzed public coordinates
 * (NEVER private `location`). All parameters are bound strictly with `Prisma.sql`.
 */
export async function queryHybridRrfSearch(
  input: HybridRrfSearchInput,
  db?: DbQueryExecutor,
): Promise<HybridRrfSearchResult> {
  const queryText = input.queryText?.trim() ?? '';
  const hasText = queryText.length > 0;
  const hasTextVec = input.queryVector !== undefined && input.queryVector.length > 0;
  const hasImageVec = input.imageVector !== undefined && input.imageVector.length > 0;

  const rrfK = Math.max(1, Math.floor(input.rrfK ?? HYBRID_RRF_K));

  if (!hasText && !hasTextVec && !hasImageVec) {
    return {
      items: [],
      rrfK,
      totalCandidates: 0,
      hasMore: false,
    };
  }

  const textVecLiteral = hasTextVec ? formatPgVector(input.queryVector!, 'queryVector') : null;
  const imageVecLiteral = hasImageVec ? formatPgVector(input.imageVector!, 'imageVector') : null;

  const ftsWeight = input.ftsWeight ?? 1.0;
  const trgmWeight = input.trgmWeight ?? 0.7;
  const textVecWeight = input.textVecWeight ?? 1.0;
  const imageVecWeight = input.imageVecWeight ?? 1.0;

  const limit = Math.max(
    1,
    Math.min(Math.floor(input.limit ?? HYBRID_RRF_DEFAULT_LIMIT), HYBRID_RRF_MAX_LIMIT),
  );
  const offset = Math.max(0, Math.floor(input.offset ?? 0));
  const candidatePool = Math.max(
    limit + offset,
    Math.min(Math.floor(input.candidatePool ?? HYBRID_RRF_CANDIDATE_POOL), 500),
  );

  const executor = db ?? getPrismaClient();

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

  const spatialSql =
    input.lat !== undefined && input.lng !== undefined && input.radiusM !== undefined
      ? Prisma.sql`AND ST_DWithin(
          l.public_location,
          ST_SetSRID(ST_MakePoint(${input.lng}::double precision, ${input.lat}::double precision), 4326)::geography,
          ${input.radiusM}::double precision
        )`
      : Prisma.empty;

  const attrSql = buildAttributeFilterSql(input.attrFilters);
  const blockSql = buildBidirectionalBlockExclusionSql(input.viewerId);

  const baseFilterSql = Prisma.sql`${modeSql} ${catSql} ${typeSql} ${pMinSql} ${pMaxSql} ${condSql} ${spatialSql} ${attrSql} ${blockSql}`;

  const ftsCte = hasText
    ? Prisma.sql`fts_hits AS (
        SELECT
          l.id,
          ts_rank_cd(l.search_tsv, qp.ts_q, 32)::double precision AS fts_score,
          ROW_NUMBER() OVER (ORDER BY ts_rank_cd(l.search_tsv, qp.ts_q, 32) DESC, l.id ASC)::int AS fts_rank
        FROM public.listings l
        CROSS JOIN (
          SELECT (
            websearch_to_tsquery('english', public.sellox_unaccent(${queryText}))
            || websearch_to_tsquery('simple', public.sellox_unaccent(${queryText}))
          ) AS ts_q
        ) qp
        WHERE l.status = 'ACTIVE'
          AND l.deleted_at IS NULL
          AND qp.ts_q <> ''::tsquery
          AND l.search_tsv @@ qp.ts_q
          ${baseFilterSql}
        ORDER BY fts_score DESC, l.id ASC
        LIMIT ${candidatePool}
      )`
    : Prisma.sql`fts_hits AS (
        SELECT NULL::uuid AS id, NULL::double precision AS fts_score, NULL::int AS fts_rank WHERE false
      )`;

  const trgmCte = hasText
    ? Prisma.sql`trgm_hits AS (
        SELECT
          l.id,
          GREATEST(
            word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.title))),
            similarity(LOWER(public.sellox_unaccent(l.title)), LOWER(public.sellox_unaccent(${queryText}))),
            0.85 * word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.locality_name)))
          )::double precision AS trgm_score,
          ROW_NUMBER() OVER (
            ORDER BY GREATEST(
              word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.title))),
              similarity(LOWER(public.sellox_unaccent(l.title)), LOWER(public.sellox_unaccent(${queryText}))),
              0.85 * word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.locality_name)))
            ) DESC, l.id ASC
          )::int AS trgm_rank
        FROM public.listings l
        WHERE l.status = 'ACTIVE'
          AND l.deleted_at IS NULL
          AND (
            word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.title))) >= 0.25
            OR similarity(LOWER(public.sellox_unaccent(l.title)), LOWER(public.sellox_unaccent(${queryText}))) >= 0.25
            OR word_similarity(LOWER(public.sellox_unaccent(${queryText})), LOWER(public.sellox_unaccent(l.locality_name))) >= 0.35
          )
          ${baseFilterSql}
        ORDER BY trgm_score DESC, l.id ASC
        LIMIT ${candidatePool}
      )`
    : Prisma.sql`trgm_hits AS (
        SELECT NULL::uuid AS id, NULL::double precision AS trgm_score, NULL::int AS trgm_rank WHERE false
      )`;

  const textVecCte = textVecLiteral
    ? Prisma.sql`text_vec_hits AS (
        SELECT
          l.id,
          (e.text_vec <=> ${textVecLiteral}::vector(768))::double precision AS text_vec_distance,
          ROW_NUMBER() OVER (ORDER BY (e.text_vec <=> ${textVecLiteral}::vector(768)) ASC, l.id ASC)::int AS text_vec_rank
        FROM public.listings l
        JOIN public.listing_embeddings e ON e.listing_id = l.id
        WHERE l.status = 'ACTIVE'
          AND l.deleted_at IS NULL
          AND e.text_vec IS NOT NULL
          ${baseFilterSql}
        ORDER BY text_vec_distance ASC, l.id ASC
        LIMIT ${candidatePool}
      )`
    : Prisma.sql`text_vec_hits AS (
        SELECT NULL::uuid AS id, NULL::double precision AS text_vec_distance, NULL::int AS text_vec_rank WHERE false
      )`;

  const imageVecCte = imageVecLiteral
    ? Prisma.sql`image_vec_hits AS (
        SELECT
          l.id,
          (e.image_vec <=> ${imageVecLiteral}::vector(768))::double precision AS image_vec_distance,
          ROW_NUMBER() OVER (ORDER BY (e.image_vec <=> ${imageVecLiteral}::vector(768)) ASC, l.id ASC)::int AS image_vec_rank
        FROM public.listings l
        JOIN public.listing_embeddings e ON e.listing_id = l.id
        WHERE l.status = 'ACTIVE'
          AND l.deleted_at IS NULL
          AND e.image_vec IS NOT NULL
          ${baseFilterSql}
        ORDER BY image_vec_distance ASC, l.id ASC
        LIMIT ${candidatePool}
      )`
    : Prisma.sql`image_vec_hits AS (
        SELECT NULL::uuid AS id, NULL::double precision AS image_vec_distance, NULL::int AS image_vec_rank WHERE false
      )`;

  const rawRows = await executor.$queryRaw<RawHybridRrfRow[]>(Prisma.sql`
    WITH
      ${ftsCte},
      ${trgmCte},
      ${textVecCte},
      ${imageVecCte},
      all_ids AS (
        SELECT id FROM fts_hits
        UNION
        SELECT id FROM trgm_hits
        UNION
        SELECT id FROM text_vec_hits
        UNION
        SELECT id FROM image_vec_hits
      ),
      fused AS (
        SELECT
          a.id,
          f.fts_score,
          f.fts_rank,
          t.trgm_score,
          t.trgm_rank,
          tv.text_vec_distance,
          tv.text_vec_rank,
          iv.image_vec_distance,
          iv.image_vec_rank,
          ROUND(
            (
              COALESCE(${ftsWeight}::double precision / (${rrfK}::double precision + f.fts_rank), 0.0)
              + COALESCE(${trgmWeight}::double precision / (${rrfK}::double precision + t.trgm_rank), 0.0)
              + COALESCE(${textVecWeight}::double precision / (${rrfK}::double precision + tv.text_vec_rank), 0.0)
              + COALESCE(${imageVecWeight}::double precision / (${rrfK}::double precision + iv.image_vec_rank), 0.0)
            )::numeric,
            8
          )::double precision AS rrf_score,
          COUNT(*) OVER ()::int AS total_candidates
        FROM all_ids a
        LEFT JOIN fts_hits f ON f.id = a.id
        LEFT JOIN trgm_hits t ON t.id = a.id
        LEFT JOIN text_vec_hits tv ON tv.id = a.id
        LEFT JOIN image_vec_hits iv ON iv.id = a.id
      )
    SELECT
      l.id,
      l.public_code,
      l.seller_id,
      l.mode_key,
      l.category_key,
      l.listing_type,
      l.status,
      l.title,
      l.price_inr,
      l.price_verdict,
      l.locality_name,
      l.district,
      l.location_precision,
      l.public_lat,
      l.public_lng,
      lm.url_thumb AS thumb_url,
      fu.rrf_score,
      fu.fts_score,
      fu.trgm_score,
      fu.text_vec_distance,
      fu.image_vec_distance,
      fu.fts_rank,
      fu.trgm_rank,
      fu.text_vec_rank,
      fu.image_vec_rank,
      l.published_at,
      l.created_at,
      fu.total_candidates
    FROM fused fu
    JOIN public.listings l ON l.id = fu.id
    LEFT JOIN LATERAL (
      SELECT lm_inner.url_thumb
      FROM public.listing_media lm_inner
      WHERE lm_inner.listing_id = l.id AND lm_inner.status = 'READY'
      ORDER BY lm_inner.sort_order ASC
      LIMIT 1
    ) lm ON true
    ORDER BY fu.rrf_score DESC, l.id ASC
    LIMIT ${limit + 1}
    OFFSET ${offset}
  `);

  const hasMore = rawRows.length > limit;
  const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;
  const totalCandidates = pageRows[0]?.total_candidates ?? 0;

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      publicCode: row.public_code,
      sellerId: row.seller_id,
      modeKey: row.mode_key,
      categoryKey: row.category_key,
      listingType: row.listing_type,
      status: row.status,
      title: row.title,
      priceInr: row.price_inr,
      priceVerdict: row.price_verdict,
      localityName: row.locality_name,
      district: row.district,
      locationPrecision: row.location_precision,
      publicPoint: { lat: row.public_lat, lng: row.public_lng },
      publicLat: row.public_lat,
      publicLng: row.public_lng,
      thumbUrl: row.thumb_url,
      rrfScore: row.rrf_score,
      ftsScore: row.fts_score,
      trgmScore: row.trgm_score,
      textVecDistance: row.text_vec_distance,
      imageVecDistance: row.image_vec_distance,
      ftsRank: row.fts_rank,
      trgmRank: row.trgm_rank,
      textVecRank: row.text_vec_rank,
      imageVecRank: row.image_vec_rank,
      publishedAt: row.published_at,
      createdAt: row.created_at,
    })),
    rrfK,
    totalCandidates,
    hasMore,
  };
}
