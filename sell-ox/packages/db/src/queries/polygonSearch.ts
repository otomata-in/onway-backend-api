import {
  Prisma,
  type BoostPlan,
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
  parseGeoJsonPolygon,
  type AttrFilterClause,
  type DbQueryExecutor,
  type GeoJsonPolygon,
  type PublicGeoPoint,
} from './types.js';

export const POLYGON_SEARCH_DEFAULT_LIMIT = 40 as const;
export const POLYGON_SEARCH_MAX_LIMIT = 100 as const;
export const POLYGON_BOUNDARY_SIMPLIFY_TOLERANCE_DEG = 0.00003 as const;

export type PolygonSearchSort = 'newest' | 'price_asc' | 'price_desc';
export type PolygonSpatialPredicate = 'contains' | 'intersects';

export interface PolygonSearchInput {
  /** GeoJSON `Polygon` object or serialized JSON string (SRID 4326 `[lng, lat]` rings). */
  readonly polygonGeoJson: string | GeoJsonPolygon;
  /** Spatial predicate: `'intersects'` (default) or `'contains'`. */
  readonly spatialPredicate?: PolygonSpatialPredicate | undefined;
  /**
   * When `true` (default for `real_estate` mode), listings with a property `boundary`
   * matching the polygon via `ST_Intersects` / `ST_Contains` are included alongside
   * `public_location` matches.
   */
  readonly matchBoundary?: boolean | undefined;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly viewerId?: string | null | undefined;
  readonly sort?: PolygonSearchSort | undefined;
  readonly limit?: number | undefined;
  readonly offset?: number | undefined;
}

export interface PolygonSearchRow {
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
  readonly hasBoundary: boolean;
  readonly boundary: GeoJsonPolygon | null;
  readonly boundaryAreaCent: number | null;
  readonly isPromoted: boolean;
  readonly boostPlan: BoostPlan | null;
  readonly thumbUrl: string | null;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;
}

export interface PolygonSearchResult {
  readonly items: readonly PolygonSearchRow[];
  readonly totalCount: number;
  readonly hasMore: boolean;
}

interface RawPolygonSearchRow {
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
  has_boundary: boolean;
  boundary_geojson: string | null;
  boundary_area_cent: number | null;
  is_promoted: boolean;
  boost_plan: BoostPlan | null;
  thumb_url: string | null;
  published_at: Date | null;
  created_at: Date;
  total_count: number;
}

function serializeAndValidatePolygon(input: string | GeoJsonPolygon): string {
  const parsed =
    typeof input === 'string'
      ? parseGeoJsonPolygon(input)
      : input && input.type === 'Polygon' && Array.isArray(input.coordinates)
        ? input
        : null;

  if (!parsed || parsed.coordinates.length === 0) {
    throw new RangeError('Invalid GeoJSON Polygon: expected { type: "Polygon", coordinates: [...] }');
  }

  const outerRing = parsed.coordinates[0];
  if (!outerRing || outerRing.length < 4) {
    throw new RangeError('Invalid GeoJSON Polygon: outer ring must have at least 4 positions');
  }

  for (const pos of outerRing) {
    if (
      !Array.isArray(pos) ||
      pos.length < 2 ||
      !Number.isFinite(pos[0]) ||
      !Number.isFinite(pos[1])
    ) {
      throw new RangeError('Invalid GeoJSON Polygon: ring positions must be finite [lng, lat] pairs');
    }
  }

  return JSON.stringify({ type: 'Polygon', coordinates: parsed.coordinates });
}

/**
 * `Q2` — GeoJSON Polygon Search (`POST /v1/search/polygon`, `03 §6 Q2`).
 *
 * Security & Domain Guarantees:
 * - Strictly parameterized via `Prisma.sql` (zero string concatenation / `Prisma.raw`).
 * - Matches against `public_location` (NEVER private `location`).
 * - For `real_estate` (or when `matchBoundary: true`), also matches `boundary` polygons
 *   using `ST_Contains` / `ST_Intersects`.
 * - Suppresses `boundary` GeoJSON in responses unless `location_precision = 'EXACT'`.
 * - Enforces bidirectional `blocks` exclusion when `viewerId` is provided.
 */
export async function queryPolygonSearch(
  input: PolygonSearchInput,
  db?: DbQueryExecutor,
): Promise<PolygonSearchResult> {
  const polygonJson = serializeAndValidatePolygon(input.polygonGeoJson);
  const executor = db ?? getPrismaClient();

  const limit = Math.max(
    1,
    Math.min(Math.floor(input.limit ?? POLYGON_SEARCH_DEFAULT_LIMIT), POLYGON_SEARCH_MAX_LIMIT),
  );
  const offset = Math.max(0, Math.floor(input.offset ?? 0));
  const modeKey = input.modeKey ?? 'all';
  const matchBoundary = input.matchBoundary ?? modeKey === 'real_estate';
  const predicate: PolygonSpatialPredicate = input.spatialPredicate ?? 'intersects';
  const sort: PolygonSearchSort = input.sort ?? 'newest';

  const polyExpr = Prisma.sql`ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${polygonJson}), 4326))`;

  const spatialSql =
    predicate === 'contains'
      ? matchBoundary
        ? Prisma.sql`AND (
            ST_Contains(poly.geom, l.public_location::geometry)
            OR (l.boundary IS NOT NULL AND ST_Contains(poly.geom, l.boundary::geometry))
          )`
        : Prisma.sql`AND ST_Contains(poly.geom, l.public_location::geometry)`
      : matchBoundary
        ? Prisma.sql`AND (
            ST_Intersects(poly.geom, l.public_location::geometry)
            OR (l.boundary IS NOT NULL AND ST_Intersects(poly.geom, l.boundary::geometry))
          )`
        : Prisma.sql`AND ST_Intersects(poly.geom, l.public_location::geometry)`;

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

  const attrSql = buildAttributeFilterSql(input.attrFilters);
  const blockSql = buildBidirectionalBlockExclusionSql(input.viewerId);

  const orderBySql =
    sort === 'price_asc'
      ? Prisma.sql`ORDER BY l.price_inr ASC, l.id ASC`
      : sort === 'price_desc'
        ? Prisma.sql`ORDER BY l.price_inr DESC, l.id ASC`
        : Prisma.sql`ORDER BY COALESCE(l.published_at, l.created_at) DESC, l.id DESC`;

  const outerOrderBySql =
    sort === 'price_asc'
      ? Prisma.sql`ORDER BY m.price_inr ASC, m.id ASC`
      : sort === 'price_desc'
        ? Prisma.sql`ORDER BY m.price_inr DESC, m.id ASC`
        : Prisma.sql`ORDER BY COALESCE(m.published_at, m.created_at) DESC, m.id DESC`;

  const rows = await executor.$queryRaw<RawPolygonSearchRow[]>(Prisma.sql`
    WITH poly AS (
      SELECT ${polyExpr} AS geom
    ),
    matched AS (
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
        (l.boundary IS NOT NULL) AS has_boundary,
        CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
          THEN ST_AsGeoJSON(
            ST_SimplifyPreserveTopology(
              l.boundary::geometry,
              ${POLYGON_BOUNDARY_SIMPLIFY_TOLERANCE_DEG}::double precision
            ),
            6
          )
          ELSE NULL
        END AS boundary_geojson,
        l.boundary_area_cent,
        (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_promoted,
        l.boost_plan,
        l.published_at,
        l.created_at,
        COUNT(*) OVER ()::int AS total_count
      FROM public.listings l
      CROSS JOIN poly
      WHERE l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        ${spatialSql}
        ${modeSql}
        ${catSql}
        ${typeSql}
        ${pMinSql}
        ${pMaxSql}
        ${condSql}
        ${attrSql}
        ${blockSql}
      ${orderBySql}
      LIMIT ${limit + 1}
      OFFSET ${offset}
    )
    SELECT
      m.*,
      lm.url_thumb AS thumb_url
    FROM matched m
    LEFT JOIN LATERAL (
      SELECT lm_inner.url_thumb
      FROM public.listing_media lm_inner
      WHERE lm_inner.listing_id = m.id AND lm_inner.status = 'READY'
      ORDER BY lm_inner.sort_order ASC
      LIMIT 1
    ) lm ON true
    ${outerOrderBySql}
  `);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const totalCount = pageRows[0]?.total_count ?? 0;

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
      hasBoundary: row.has_boundary,
      boundary:
        row.location_precision === 'EXACT' ? parseGeoJsonPolygon(row.boundary_geojson) : null,
      boundaryAreaCent: row.boundary_area_cent,
      isPromoted: row.is_promoted,
      boostPlan: row.is_promoted ? row.boost_plan : null,
      thumbUrl: row.thumb_url,
      publishedAt: row.published_at,
      createdAt: row.created_at,
    })),
    totalCount,
    hasMore,
  };
}
