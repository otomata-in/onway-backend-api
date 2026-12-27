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
  type MapPinRow,
  type MapViewportResult,
} from './types.js';

export const MAP_HARD_MAX_BUDGET = 200 as const;
export const MAP_DISPLAY_PIN_LIMIT = 100 as const;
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

/**
 * `Q1` — Explore Map Viewport Query (`GET /v1/map/listings`, `03 §6 Q1`, `04 §2.4`).
 *
 * Security & Domain Guarantees:
 * - Queries exclusively `public_location` (`public_lat` / `public_lng`), NEVER private `location`.
 * - Zero spatial clustering and zero `ST_SnapToGrid` quantization: always returns exact
 *   unquantized individual pins within the exact viewport envelope, up to `MAP_DISPLAY_PIN_LIMIT`
 *   (default 100) alongside the exact `totalInViewport` count so clients can prompt users to
 *   zoom in when a wide viewport has more listings than can be displayed cleanly.
 * - Suppresses `boundary` polygon GeoJSON unless `zoom >= 14` AND `location_precision = 'EXACT'`;
 *   simplifies exposed boundaries via zoom-adaptive `ST_SimplifyPreserveTopology`.
 * - Enforces promoted clutter cap `<= 15%` and max `30` promoted pins.
 * - Excludes bidirectional `blocks` when `viewerId` is supplied and validates `attr.*` keys against `/^[a-z0-9_]+$/`.
 */
export async function queryMapViewport(
  input: MapViewportQueryInput,
  db?: DbQueryExecutor,
): Promise<MapViewportResult> {
  assertValidViewportBounds(input);

  const executor = db ?? getPrismaClient();
  const budget = Math.max(
    1,
    Math.min(input.limit ?? MAP_DISPLAY_PIN_LIMIT, MAP_HARD_MAX_BUDGET),
  );
  const filterSql = buildViewportFilterSql(input);
  const sinceTs =
    input.since === undefined
      ? null
      : input.since instanceof Date
        ? input.since
        : new Date(input.since);

  const maxPromoSlotsForBudget = computePromotedPinCap(budget);
  const newSinceExpr = sinceTs
    ? Prisma.sql`(COALESCE(l.published_at, l.created_at) > ${sinceTs}::timestamptz)`
    : Prisma.sql`false`;
  const boundaryExpr =
    input.zoom >= MAP_BOUNDARY_ZOOM_THRESHOLD
      ? Prisma.sql`CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
          THEN ST_AsGeoJSON(
            ST_SimplifyPreserveTopology(
              l.boundary::geometry,
              ${resolveBoundarySimplifyToleranceDeg(input.zoom)}::double precision
            ),
            6
          )
          ELSE NULL
        END`
      : Prisma.sql`NULL::text`;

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
        ${boundaryExpr} AS boundary_geojson,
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
