import {
  Prisma,
  type BoostPlan,
  type ItemCondition,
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
  type MapClusterRow,
  type MapPinRow,
  type MapViewportResult,
} from './types.js';

export const MAP_HARD_MAX_BUDGET = 200 as const;
export const MAP_BOUNDARY_ZOOM_THRESHOLD = 14 as const;
export const MAP_CLUSTER_ZOOM_THRESHOLD = 12 as const;
export const MAP_CLUSTER_COUNT_THRESHOLD = 120 as const;
export const MAP_PROMOTED_MAX_RATIO = 0.15 as const;
export const MAP_PROMOTED_MAX_PINS = 30 as const;
export const MAP_BOUNDARY_SIMPLIFY_TOLERANCE_DEG = 0.00003 as const;
export const MAP_BOUNDARY_SIMPLIFY_MID_DEG = 0.000008 as const;
export const MAP_BOUNDARY_SIMPLIFY_FINE_DEG = 0.000002 as const;

/**
 * Returns zoom-adaptive PostGIS topology-preserving simplification tolerance
 * in degrees so small plots stay crisp at street zoom (z16–19) while staying
 * lightweight at neighborhood zoom (z14–15).
 */
export function resolveBoundarySimplifyToleranceDeg(zoom: number): number {
  if (zoom >= 18) {
    return MAP_BOUNDARY_SIMPLIFY_FINE_DEG;
  }
  if (zoom >= 16) {
    return MAP_BOUNDARY_SIMPLIFY_MID_DEG;
  }
  return MAP_BOUNDARY_SIMPLIFY_TOLERANCE_DEG;
}

export interface MapViewportQueryInput {
  readonly minLng: number;
  readonly minLat: number;
  readonly maxLng: number;
  readonly maxLat: number;
  readonly zoom: number;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly polygonGeoJson?: string | undefined;
  readonly since?: Date | string | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly viewerId?: string | null | undefined;
  readonly limit?: number | undefined;
  readonly clusteringStrategy?: 'grid' | 'dbscan' | undefined;
}

interface RawViewportPinRow {
  id: string;
  public_code: string;
  mode_key: string;
  category_key: string;
  listing_type: ListingType;
  title: string;
  price_inr: number;
  price_verdict: PriceVerdict;
  location_precision: LocationPrecision;
  public_lat: number;
  public_lng: number;
  is_raw_boosted: boolean;
  boost_plan: BoostPlan | null;
  is_new_since: boolean;
  has_boundary: boolean;
  boundary_geojson: string | null;
  boundary_area_cent: number | null;
  attributes?: Record<string, unknown> | null;
  thumb_url: string | null;
  total_in_viewport: number;
}

interface RawViewportClusterCellRow {
  bucket_key: string;
  lat: number;
  lng: number;
  count: number;
  min_price_inr: number;
  median_price_inr: number;
  max_price_inr: number;
  min_lat: number;
  min_lng: number;
  max_lat: number;
  max_lng: number;
  total_in_viewport: number;
  singleton_id: string | null;
}

function assertValidViewportBounds(input: MapViewportQueryInput): void {
  if (
    !Number.isFinite(input.minLat) ||
    !Number.isFinite(input.maxLat) ||
    input.minLat < -90 ||
    input.maxLat > 90 ||
    input.minLat > input.maxLat
  ) {
    throw new RangeError(
      `Invalid viewport latitude bounds [${String(input.minLat)}, ${String(input.maxLat)}]`,
    );
  }
  if (
    !Number.isFinite(input.minLng) ||
    !Number.isFinite(input.maxLng) ||
    input.minLng < -180 ||
    input.maxLng > 180 ||
    input.minLng > input.maxLng
  ) {
    throw new RangeError(
      `Invalid viewport longitude bounds [${String(input.minLng)}, ${String(input.maxLng)}]`,
    );
  }
  if (!Number.isFinite(input.zoom) || input.zoom < 1 || input.zoom > 22) {
    throw new RangeError(`Invalid viewport zoom '${String(input.zoom)}' (expected 1..22)`);
  }
}

/**
 * Computes the strict `<= 15%` (and `<= 30`) promoted pin cap for a given pin count.
 */
export function computePromotedPinCap(pinCount: number): number {
  if (pinCount <= 0) {
    return 0;
  }
  return Math.min(MAP_PROMOTED_MAX_PINS, Math.floor(pinCount * MAP_PROMOTED_MAX_RATIO));
}

function mapRawPinsWithPromotedCap(
  rows: readonly RawViewportPinRow[],
  zoom: number,
  maxTotalBudget: number,
): readonly MapPinRow[] {
  const sliced = rows.slice(0, maxTotalBudget);
  const allowedPromoted = computePromotedPinCap(sliced.length);
  let promotedAssigned = 0;

  return sliced.map((row) => {
    const isPromoted = row.is_raw_boosted && promotedAssigned < allowedPromoted;
    if (isPromoted) {
      promotedAssigned += 1;
    }

    const allowSimplifiedBoundary =
      zoom >= MAP_BOUNDARY_ZOOM_THRESHOLD && row.location_precision === 'EXACT';

    return {
      listingId: row.id,
      publicCode: row.public_code,
      modeKey: row.mode_key,
      categoryKey: row.category_key,
      listingType: row.listing_type,
      title: row.title,
      priceInr: row.price_inr,
      priceVerdict: row.price_verdict,
      locationPrecision: row.location_precision,
      point: {
        lat: row.public_lat,
        lng: row.public_lng,
      },
      publicLat: row.public_lat,
      publicLng: row.public_lng,
      isPromoted,
      boostPlan: isPromoted ? row.boost_plan : null,
      isNewSince: row.is_new_since,
      hasBoundary: row.has_boundary,
      boundary: allowSimplifiedBoundary ? parseGeoJsonPolygon(row.boundary_geojson) : null,
      boundaryAreaCent: row.boundary_area_cent,
      attributes:
        row.attributes && typeof row.attributes === 'object' && !Array.isArray(row.attributes)
          ? row.attributes
          : {},
      thumbUrl: row.thumb_url,
    };
  });
}

function buildViewportFilterSql(input: MapViewportQueryInput): Prisma.Sql {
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
  const polySql = input.polygonGeoJson
    ? Prisma.sql`AND ST_Covers(
        ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${input.polygonGeoJson}), 4326)),
        l.public_location::geometry
      )`
    : Prisma.empty;
  const attrSql = buildAttributeFilterSql(input.attrFilters);
  const blockSql = buildBidirectionalBlockExclusionSql(input.viewerId);

  return Prisma.sql`${modeSql} ${catSql} ${typeSql} ${pMinSql} ${pMaxSql} ${condSql} ${polySql} ${attrSql} ${blockSql}`;
}

async function fetchPinsByIds(
  ids: readonly string[],
  zoom: number,
  sinceTs: Date | null,
  executor: DbQueryExecutor,
): Promise<readonly RawViewportPinRow[]> {
  if (ids.length === 0) {
    return [];
  }

  const simplifyTolerance = resolveBoundarySimplifyToleranceDeg(zoom);
  const boundaryExpr =
    zoom >= MAP_BOUNDARY_ZOOM_THRESHOLD
      ? Prisma.sql`CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
          THEN ST_AsGeoJSON(ST_SimplifyPreserveTopology(l.boundary::geometry, ${simplifyTolerance}::double precision), 6)
          ELSE NULL
        END`
      : Prisma.sql`NULL::text`;

  const newSinceExpr = sinceTs
    ? Prisma.sql`(COALESCE(l.published_at, l.created_at) > ${sinceTs}::timestamptz)`
    : Prisma.sql`false`;

  return executor.$queryRaw<RawViewportPinRow[]>(Prisma.sql`
    SELECT
      l.id,
      l.public_code,
      l.mode_key,
      l.category_key,
      l.listing_type,
      l.title,
      l.price_inr,
      l.price_verdict,
      l.location_precision,
      l.public_lat,
      l.public_lng,
      (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_raw_boosted,
      l.boost_plan,
      ${newSinceExpr} AS is_new_since,
      (l.boundary IS NOT NULL) AS has_boundary,
      ${boundaryExpr} AS boundary_geojson,
      l.boundary_area_cent,
      l.attributes,
      m.url_thumb AS thumb_url,
      ${ids.length}::int AS total_in_viewport
    FROM public.listings l
    LEFT JOIN LATERAL (
      SELECT lm.url_thumb
      FROM public.listing_media lm
      WHERE lm.listing_id = l.id AND lm.status = 'READY'
      ORDER BY lm.sort_order ASC
      LIMIT 1
    ) m ON true
    WHERE l.id = ANY(${[...ids]}::uuid[])
      AND l.status = 'ACTIVE'
      AND l.deleted_at IS NULL
    ORDER BY
      (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) DESC,
      CASE l.boost_plan
        WHEN 'TOP_7D' THEN 3
        WHEN 'BOOST_7D' THEN 2
        WHEN 'BOOST_3D' THEN 1
        ELSE 0
      END DESC,
      l.boosted_until DESC NULLS LAST,
      l.created_at DESC,
      l.id DESC
  `);
}

async function runViewportClusteringQuery(
  input: MapViewportQueryInput,
  filterSql: Prisma.Sql,
  budget: number,
  sinceTs: Date | null,
  executor: DbQueryExecutor,
): Promise<MapViewportResult> {
  const clampedZoom = Math.max(1, Math.min(20, Math.floor(input.zoom)));
  const gridDeg = 360 / (Math.pow(2, clampedZoom) * 12);
  const strategy = input.clusteringStrategy ?? 'grid';

  // At state/India zoom (<= 9), use single-pass AVG instead of O(n log n) PERCENTILE_CONT sort.
  const medianExpr =
    clampedZoom <= 9
      ? Prisma.sql`ROUND(AVG(f.price_inr))::int`
      : Prisma.sql`PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY f.price_inr)::int`;

  const clusterCells =
    strategy === 'dbscan'
      ? await executor.$queryRaw<RawViewportClusterCellRow[]>(Prisma.sql`
          WITH filtered AS (
            SELECT
              l.id,
              l.seller_id,
              l.price_inr,
              l.public_lat,
              l.public_lng,
              l.public_location::geometry AS geom
            FROM public.listings l
            WHERE l.status = 'ACTIVE'
              AND l.deleted_at IS NULL
              AND (l.public_location::geometry) && ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
              AND ST_Intersects(
                l.public_location::geometry,
                ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
              )
              ${filterSql}
          ),
          totals AS (
            SELECT COUNT(*)::int AS total_in_viewport FROM filtered
          ),
          labeled AS (
            SELECT
              f.*,
              ST_ClusterDBSCAN(f.geom, eps := ${gridDeg}::double precision, minpoints := 2) OVER (PARTITION BY f.seller_id) AS cid
            FROM filtered f
          ),
          bucketed AS (
            SELECT
              l.*,
              CASE
                WHEN l.cid IS NOT NULL THEN 'dbscan_' || l.seller_id::text || '_' || l.cid::text
                ELSE 'single_' || l.id::text
              END AS bucket_key
            FROM labeled l
          )
          SELECT
            b.bucket_key,
            ST_Y(ST_Centroid(ST_Collect(b.geom)))::double precision AS lat,
            ST_X(ST_Centroid(ST_Collect(b.geom)))::double precision AS lng,
            COUNT(*)::int AS count,
            MIN(b.price_inr)::int AS min_price_inr,
            ${medianExpr.strings[0]?.includes('AVG') ? Prisma.sql`ROUND(AVG(b.price_inr))::int` : Prisma.sql`PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY b.price_inr)::int`} AS median_price_inr,
            MAX(b.price_inr)::int AS max_price_inr,
            MIN(b.public_lat)::double precision AS min_lat,
            MIN(b.public_lng)::double precision AS min_lng,
            MAX(b.public_lat)::double precision AS max_lat,
            MAX(b.public_lng)::double precision AS max_lng,
            t.total_in_viewport,
            CASE WHEN COUNT(*) = 1 THEN (ARRAY_AGG(b.id))[1]::text ELSE NULL END AS singleton_id
          FROM bucketed b
          CROSS JOIN totals t
          GROUP BY b.bucket_key, t.total_in_viewport
          ORDER BY count DESC, bucket_key ASC
          LIMIT ${budget}
        `)
      : await executor.$queryRaw<RawViewportClusterCellRow[]>(Prisma.sql`
          WITH filtered AS (
            SELECT
              l.id,
              l.seller_id,
              l.price_inr,
              l.public_lat,
              l.public_lng,
              l.public_location::geometry AS geom,
              ST_SnapToGrid(
                l.public_location::geometry,
                ${gridDeg}::double precision,
                ${gridDeg}::double precision
              ) AS snapped
            FROM public.listings l
            WHERE l.status = 'ACTIVE'
              AND l.deleted_at IS NULL
              AND (l.public_location::geometry) && ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
              AND ST_Intersects(
                l.public_location::geometry,
                ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
              )
              ${filterSql}
          ),
          totals AS (
            SELECT COUNT(*)::int AS total_in_viewport FROM filtered
          )
          SELECT
            ROUND((ST_X(f.snapped) / ${gridDeg}::double precision))::bigint::text
              || '_'
              || ROUND((ST_Y(f.snapped) / ${gridDeg}::double precision))::bigint::text
              || '_'
              || LEFT(f.seller_id::text, 8) AS bucket_key,
            ST_Y(ST_Centroid(ST_Collect(f.geom)))::double precision AS lat,
            ST_X(ST_Centroid(ST_Collect(f.geom)))::double precision AS lng,
            COUNT(*)::int AS count,
            MIN(f.price_inr)::int AS min_price_inr,
            ${medianExpr} AS median_price_inr,
            MAX(f.price_inr)::int AS max_price_inr,
            MIN(f.public_lat)::double precision AS min_lat,
            MIN(f.public_lng)::double precision AS min_lng,
            MAX(f.public_lat)::double precision AS max_lat,
            MAX(f.public_lng)::double precision AS max_lng,
            t.total_in_viewport,
            CASE WHEN COUNT(*) = 1 THEN (ARRAY_AGG(f.id))[1]::text ELSE NULL END AS singleton_id
          FROM filtered f
          CROSS JOIN totals t
          GROUP BY f.snapped, f.seller_id, t.total_in_viewport
          ORDER BY count DESC, bucket_key ASC
          LIMIT ${budget}
        `);

  const totalInViewport = clusterCells[0]?.total_in_viewport ?? 0;
  const expandZoom = Math.min(20, clampedZoom + 2);

  const clusters: MapClusterRow[] = [];
  const singletonIds: string[] = [];

  for (const cell of clusterCells) {
    if (cell.count >= 2 || !cell.singleton_id) {
      clusters.push({
        clusterId: `c_${String(clampedZoom)}_${cell.bucket_key}`,
        point: { lat: cell.lat, lng: cell.lng },
        count: cell.count,
        minPriceInr: cell.min_price_inr,
        medianPriceInr: cell.median_price_inr,
        maxPriceInr: cell.max_price_inr,
        bounds: {
          minLat: cell.min_lat,
          minLng: cell.min_lng,
          maxLat: cell.max_lat,
          maxLng: cell.max_lng,
        },
        expandZoom,
      });
    } else {
      singletonIds.push(cell.singleton_id);
    }
  }

  const remainingPinBudget = Math.max(0, budget - clusters.length);
  const rawSingletons =
    remainingPinBudget > 0 && singletonIds.length > 0
      ? await fetchPinsByIds(
          singletonIds.slice(0, remainingPinBudget),
          input.zoom,
          sinceTs,
          executor,
        )
      : [];

  const pins = mapRawPinsWithPromotedCap(rawSingletons, input.zoom, remainingPinBudget);

  return {
    kind: 'CLUSTERS',
    zoom: input.zoom,
    totalInViewport,
    clusters,
    pins,
  };
}

/**
 * `Q1` — Explore Map Viewport Query (`GET /v1/map/listings`, `03 §6 Q1`, `04 §2.4`).
 *
 * Security & Domain Guarantees:
 * - Queries exclusively `public_location` (`public_lat` / `public_lng`), NEVER private `location`.
 * - Suppresses `boundary` polygon GeoJSON unless `zoom >= 14` AND `location_precision = 'EXACT'`;
 *   simplifies exposed boundaries via `ST_SimplifyPreserveTopology(boundary::geometry, 0.00003)`.
 * - Clusters via `ST_SnapToGrid` (or `ST_ClusterDBSCAN`) whenever `zoom < 14` OR `totalInViewport > 120`.
 * - Enforces hard `<= 200` total items budget (`clusters.length + pins.length <= 200`).
 * - Enforces promoted clutter cap `<= 15%` and max `30` promoted pins.
 * - Excludes bidirectional `blocks` when `viewerId` is supplied and validates `attr.*` keys against `/^[a-z0-9_]+$/`.
 */
export async function queryMapViewport(
  input: MapViewportQueryInput,
  db?: DbQueryExecutor,
): Promise<MapViewportResult> {
  assertValidViewportBounds(input);

  const executor = db ?? getPrismaClient();
  const budget = Math.max(1, Math.min(input.limit ?? MAP_HARD_MAX_BUDGET, MAP_HARD_MAX_BUDGET));
  const filterSql = buildViewportFilterSql(input);
  const sinceTs =
    input.since === undefined
      ? null
      : input.since instanceof Date
        ? input.since
        : new Date(input.since);

  if (input.zoom < MAP_CLUSTER_ZOOM_THRESHOLD) {
    return runViewportClusteringQuery(input, filterSql, budget, sinceTs, executor);
  }

  const maxPromoSlotsForBudget = computePromotedPinCap(budget);
  const newSinceExpr = sinceTs
    ? Prisma.sql`(COALESCE(l.published_at, l.created_at) > ${sinceTs}::timestamptz)`
    : Prisma.sql`false`;

  const pinRows = await executor.$queryRaw<RawViewportPinRow[]>(Prisma.sql`
    WITH filtered AS (
      SELECT
        l.id,
        l.public_code,
        l.mode_key,
        l.category_key,
        l.listing_type,
        l.title,
        l.price_inr,
        l.price_verdict,
        l.location_precision,
        l.public_lat,
        l.public_lng,
        (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_raw_boosted,
        l.boost_plan,
        l.boosted_until,
        l.created_at,
        ${newSinceExpr} AS is_new_since,
        (l.boundary IS NOT NULL) AS has_boundary,
        CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
          THEN ST_AsGeoJSON(
            ST_SimplifyPreserveTopology(
              l.boundary::geometry,
              ${resolveBoundarySimplifyToleranceDeg(input.zoom)}::double precision
            ),
            6
          )
          ELSE NULL
        END AS boundary_geojson,
        l.boundary_area_cent,
        l.attributes
      FROM public.listings l
      WHERE l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND (l.public_location::geometry) && ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
        AND ST_Intersects(
          l.public_location::geometry,
          ST_MakeEnvelope(${input.minLng}::double precision, ${input.minLat}::double precision, ${input.maxLng}::double precision, ${input.maxLat}::double precision, 4326)
        )
        ${filterSql}
    ),
    ranked AS (
      SELECT
        f.*,
        COUNT(*) OVER ()::int AS total_in_viewport,
        CASE
          WHEN f.is_raw_boosted THEN ROW_NUMBER() OVER (
            PARTITION BY f.is_raw_boosted
            ORDER BY
              CASE f.boost_plan
                WHEN 'TOP_7D' THEN 3
                WHEN 'BOOST_7D' THEN 2
                WHEN 'BOOST_3D' THEN 1
                ELSE 0
              END DESC,
              f.boosted_until DESC NULLS LAST,
              f.created_at DESC,
              f.id DESC
          )
          ELSE NULL
        END AS promo_rn
      FROM filtered f
    )
    SELECT
      r.id,
      r.public_code,
      r.mode_key,
      r.category_key,
      r.listing_type,
      r.title,
      r.price_inr,
      r.price_verdict,
      r.location_precision,
      r.public_lat,
      r.public_lng,
      r.is_raw_boosted,
      r.boost_plan,
      r.is_new_since,
      r.has_boundary,
      r.boundary_geojson,
      r.boundary_area_cent,
      r.attributes,
      m.url_thumb AS thumb_url,
      r.total_in_viewport
    FROM ranked r
    LEFT JOIN LATERAL (
      SELECT lm.url_thumb
      FROM public.listing_media lm
      WHERE lm.listing_id = r.id AND lm.status = 'READY'
      ORDER BY lm.sort_order ASC
      LIMIT 1
    ) m ON true
    ORDER BY
      (r.is_raw_boosted AND r.promo_rn <= ${maxPromoSlotsForBudget}::int) DESC,
      CASE
        WHEN r.is_raw_boosted AND r.promo_rn <= ${maxPromoSlotsForBudget}::int THEN
          CASE r.boost_plan
            WHEN 'TOP_7D' THEN 3
            WHEN 'BOOST_7D' THEN 2
            WHEN 'BOOST_3D' THEN 1
            ELSE 0
          END
        ELSE 0
      END DESC,
      r.created_at DESC,
      r.id DESC
    LIMIT ${budget}
  `);

  const totalInViewport = pinRows[0]?.total_in_viewport ?? 0;

  // Automatic fallback to spatial clustering at zoom >= 14 when dense viewport exceeds > 120 pins
  if (totalInViewport > MAP_CLUSTER_COUNT_THRESHOLD) {
    return runViewportClusteringQuery(input, filterSql, budget, sinceTs, executor);
  }

  const pins = mapRawPinsWithPromotedCap(pinRows, input.zoom, budget);

  return {
    kind: 'PINS',
    zoom: input.zoom,
    totalInViewport,
    clusters: [],
    pins,
  };
}

export const queryExploreViewport = queryMapViewport;
