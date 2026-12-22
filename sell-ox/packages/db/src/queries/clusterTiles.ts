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
  type AttrFilterClause,
  type DbQueryExecutor,
  type PublicGeoBounds,
  type PublicGeoPoint,
} from './types.js';

export const CLUSTER_TILE_MIN_ZOOM = 0 as const;
export const CLUSTER_TILE_MAX_ZOOM = 22 as const;
export const CLUSTER_TILE_DEFAULT_SUBDIVISIONS = 8 as const;
export const CLUSTER_TILE_MAX_SUBDIVISIONS = 32 as const;
export const CLUSTER_TILE_DEFAULT_MAX_BUCKETS = 256 as const;
export const CLUSTER_TILE_HARD_MAX_BUCKETS = 512 as const;
export const CLUSTER_TILE_SINGLE_PIN_HYDRATE_LIMIT = 128 as const;

export interface WebMercatorTileCoord {
  readonly zoom: number;
  readonly x: number;
  readonly y: number;
}

export interface ClusterTilesQueryInput {
  /** Zoom level (`0..22`). */
  readonly zoom: number;
  /** Optional WebMercator slippy-tile X index (`0..2^zoom - 1`). */
  readonly tileX?: number | undefined;
  /** Optional WebMercator slippy-tile Y index (`0..2^zoom - 1`). */
  readonly tileY?: number | undefined;
  /** Optional explicit bounding box (used when `tileX`/`tileY` are omitted). */
  readonly minLng?: number | undefined;
  readonly minLat?: number | undefined;
  readonly maxLng?: number | undefined;
  readonly maxLat?: number | undefined;
  /** Sub-grid divisions per tile axis for `ST_SnapToGrid` bucketing (`1..32`, default `8`). */
  readonly subdivisions?: number | undefined;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly district?: string | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly ItemCondition[] | undefined;
  readonly attrFilters?: readonly AttrFilterClause[] | undefined;
  readonly viewerId?: string | null | undefined;
  readonly maxBuckets?: number | undefined;
}

export interface ClusterTileNodeRow {
  readonly clusterId: string;
  readonly centroid: PublicGeoPoint;
  readonly count: number;
  readonly minPriceInr: number;
  readonly maxPriceInr: number;
  readonly bounds: PublicGeoBounds;
  readonly expandZoom: number;
}

export interface ClusterTileSinglePinRow {
  readonly listingId: string;
  readonly publicCode: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly priceInr: number;
  readonly priceVerdict: PriceVerdict;
  readonly locationPrecision: LocationPrecision;
  readonly point: PublicGeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly isPromoted: boolean;
  readonly boostPlan: BoostPlan | null;
  readonly thumbUrl: string | null;
}

export interface ClusterTilesResult {
  readonly zoom: number;
  readonly tile: WebMercatorTileCoord | null;
  readonly bounds: PublicGeoBounds;
  readonly gridStepLngDeg: number;
  readonly gridStepLatDeg: number;
  readonly totalMatched: number;
  readonly clusters: readonly ClusterTileNodeRow[];
  readonly singlePins: readonly ClusterTileSinglePinRow[];
}

interface RawClusterTileBucketRow {
  bucket_key: string;
  centroid_lat: number;
  centroid_lng: number;
  item_count: number;
  min_price_inr: number;
  max_price_inr: number;
  min_lat: number;
  min_lng: number;
  max_lat: number;
  max_lng: number;
  singleton_id: string | null;
}

interface RawSinglePinSummaryRow {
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
  is_promoted: boolean;
  boost_plan: BoostPlan | null;
  thumb_url: string | null;
}

/**
 * Converts a WGS84 `(lat, lng)` point and integer zoom (`0..22`) into WebMercator
 * slippy-map tile coordinates `(x, y)`.
 */
export function lngLatToTileXY(lat: number, lng: number, zoom: number): WebMercatorTileCoord {
  const z = assertValidZoom(zoom);
  if (!Number.isFinite(lat) || lat < -85.05112878 || lat > 85.05112878) {
    throw new RangeError(`Invalid WebMercator latitude '${String(lat)}'`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError(`Invalid longitude '${String(lng)}'`);
  }
  const n = Math.pow(2, z);
  const x = Math.min(n - 1, Math.max(0, Math.floor(((lng + 180) / 360) * n)));
  const latRad = (lat * Math.PI) / 180;
  const mercY = (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2;
  const y = Math.min(n - 1, Math.max(0, Math.floor(mercY * n)));
  return { zoom: z, x, y };
}

/**
 * Converts WebMercator slippy-map tile `(zoom, x, y)` into WGS84 bounding box coordinates.
 */
export function tileXYToBounds(zoom: number, x: number, y: number): PublicGeoBounds {
  const z = assertValidZoom(zoom);
  const n = Math.pow(2, z);
  if (!Number.isInteger(x) || x < 0 || x >= n) {
    throw new RangeError(`Invalid tileX '${String(x)}' for zoom ${String(z)} (expected 0..${String(n - 1)})`);
  }
  if (!Number.isInteger(y) || y < 0 || y >= n) {
    throw new RangeError(`Invalid tileY '${String(y)}' for zoom ${String(z)} (expected 0..${String(n - 1)})`);
  }

  const minLng = (x / n) * 360 - 180;
  const maxLng = ((x + 1) / n) * 360 - 180;

  const toLat = (tileY: number): number => {
    const rad = Math.atan(Math.sinh(Math.PI * (1 - (2 * tileY) / n)));
    return (rad * 180) / Math.PI;
  };

  // Slippy-map Y grows southward (y -> maxLat, y + 1 -> minLat)
  const maxLat = toLat(y);
  const minLat = toLat(y + 1);

  return { minLat, minLng, maxLat, maxLng };
}

function assertValidZoom(zoom: number): number {
  if (
    !Number.isFinite(zoom) ||
    !Number.isInteger(zoom) ||
    zoom < CLUSTER_TILE_MIN_ZOOM ||
    zoom > CLUSTER_TILE_MAX_ZOOM
  ) {
    throw new RangeError(
      `Invalid zoom '${String(zoom)}' (expected integer ${String(CLUSTER_TILE_MIN_ZOOM)}..${String(CLUSTER_TILE_MAX_ZOOM)})`,
    );
  }
  return zoom;
}

function resolveTileOrViewportBounds(input: ClusterTilesQueryInput): {
  readonly zoom: number;
  readonly tile: WebMercatorTileCoord | null;
  readonly bounds: PublicGeoBounds;
} {
  const zoom = assertValidZoom(input.zoom);
  const hasTileX = input.tileX !== undefined;
  const hasTileY = input.tileY !== undefined;

  if (hasTileX || hasTileY) {
    if (!hasTileX || !hasTileY) {
      throw new RangeError('Both tileX and tileY must be provided together');
    }
    const bounds = tileXYToBounds(zoom, input.tileX!, input.tileY!);
    return {
      zoom,
      tile: { zoom, x: input.tileX!, y: input.tileY! },
      bounds,
    };
  }

  const { minLat, minLng, maxLat, maxLng } = input;
  if (
    minLat === undefined ||
    minLng === undefined ||
    maxLat === undefined ||
    maxLng === undefined ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(minLng) ||
    !Number.isFinite(maxLat) ||
    !Number.isFinite(maxLng) ||
    minLat < -90 ||
    maxLat > 90 ||
    minLat > maxLat ||
    minLng < -180 ||
    maxLng > 180 ||
    minLng > maxLng
  ) {
    throw new RangeError(
      'Provide either valid WebMercator (tileX, tileY) or valid WGS84 (minLng, minLat, maxLng, maxLat) bounds',
    );
  }

  return {
    zoom,
    tile: null,
    bounds: { minLat, minLng, maxLat, maxLng },
  };
}

function buildClusterFilterSql(input: ClusterTilesQueryInput): Prisma.Sql {
  const modeKey = input.modeKey ?? 'all';
  const modeSql = modeKey !== 'all' ? Prisma.sql`AND l.mode_key = ${modeKey}` : Prisma.empty;
  const catSql = input.categoryKey
    ? Prisma.sql`AND l.category_key = ${input.categoryKey}`
    : Prisma.empty;
  const typeSql = input.listingType
    ? Prisma.sql`AND l.listing_type = ${input.listingType}::"ListingType"`
    : Prisma.empty;
  const districtSql = input.district
    ? Prisma.sql`AND LOWER(l.district) = LOWER(${input.district})`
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

  return Prisma.sql`${modeSql} ${catSql} ${typeSql} ${districtSql} ${pMinSql} ${pMaxSql} ${condSql} ${attrSql} ${blockSql}`;
}

/**
 * Phase 3 250k-Scale Spatial Cluster Tile Query (`P3-DB-01`, `01 §3`, `01 §9.6`).
 *
 * Performance & Privacy Design (`< 250 ms` target at `250,000` active listings):
 * - Drives partial GiST index `idx_listings_public_location_geom_gist` via
 *   `(l.public_location::geometry) && ST_MakeEnvelope(...)` (`status = 'ACTIVE' AND deleted_at IS NULL`).
 * - Snaps public points onto a WebMercator-aligned `ST_SnapToGrid` cell grid in a single-pass
 *   hash aggregate (`AVG(public_lat)` / `AVG(public_lng)` centroid, `COUNT`, `MIN`/`MAX(price_inr)`),
 *   avoiding O(N log N) sorting (`PERCENTILE_CONT`) or `ST_Collect` geometry array allocations.
 * - Hydrates `COUNT(*) = 1` singleton cells into lightweight pin summaries strictly from
 *   `public_lat` / `public_lng` (`public_location`) — **NEVER** selecting private `listings.location`.
 */
export async function queryClusterTiles(
  input: ClusterTilesQueryInput,
  db?: DbQueryExecutor,
): Promise<ClusterTilesResult> {
  const { zoom, tile, bounds } = resolveTileOrViewportBounds(input);
  const executor = db ?? getPrismaClient();

  const subdivisions = Math.max(
    1,
    Math.min(
      Math.floor(input.subdivisions ?? CLUSTER_TILE_DEFAULT_SUBDIVISIONS),
      CLUSTER_TILE_MAX_SUBDIVISIONS,
    ),
  );
  const maxBuckets = Math.max(
    1,
    Math.min(
      Math.floor(input.maxBuckets ?? CLUSTER_TILE_DEFAULT_MAX_BUCKETS),
      CLUSTER_TILE_HARD_MAX_BUCKETS,
    ),
  );

  // Compute grid step aligned to WebMercator tile width at `zoom` divided by `subdivisions`
  const tileWidthDeg = 360 / Math.pow(2, Math.min(zoom, 20));
  const midLatRad = (((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.15, Math.cos(midLatRad));
  const gridStepLngDeg = Math.max(0.00005, tileWidthDeg / subdivisions);
  const gridStepLatDeg = Math.max(0.00005, (tileWidthDeg * cosLat) / subdivisions);

  const filterSql = buildClusterFilterSql(input);

  const bucketRows = await executor.$queryRaw<RawClusterTileBucketRow[]>(Prisma.sql`
    WITH snapped_points AS (
      SELECT
        l.id,
        l.price_inr,
        l.public_lat,
        l.public_lng,
        ST_SnapToGrid(
          l.public_location::geometry,
          ${bounds.minLng}::double precision,
          ${bounds.minLat}::double precision,
          ${gridStepLngDeg}::double precision,
          ${gridStepLatDeg}::double precision
        ) AS cell_geom
      FROM public.listings l
      WHERE l.status = 'ACTIVE'
        AND l.deleted_at IS NULL
        AND (l.public_location::geometry) && ST_MakeEnvelope(
          ${bounds.minLng}::double precision,
          ${bounds.minLat}::double precision,
          ${bounds.maxLng}::double precision,
          ${bounds.maxLat}::double precision,
          4326
        )
        AND l.public_lng >= ${bounds.minLng}::double precision
        AND l.public_lng <= ${bounds.maxLng}::double precision
        AND l.public_lat >= ${bounds.minLat}::double precision
        AND l.public_lat <= ${bounds.maxLat}::double precision
        ${filterSql}
    )
    SELECT
      ROUND((ST_X(sp.cell_geom) - ${bounds.minLng}::double precision) / ${gridStepLngDeg}::double precision)::bigint::text
        || '_'
        || ROUND((ST_Y(sp.cell_geom) - ${bounds.minLat}::double precision) / ${gridStepLatDeg}::double precision)::bigint::text AS bucket_key,
      AVG(sp.public_lat)::double precision AS centroid_lat,
      AVG(sp.public_lng)::double precision AS centroid_lng,
      COUNT(*)::int AS item_count,
      MIN(sp.price_inr)::int AS min_price_inr,
      MAX(sp.price_inr)::int AS max_price_inr,
      MIN(sp.public_lat)::double precision AS min_lat,
      MIN(sp.public_lng)::double precision AS min_lng,
      MAX(sp.public_lat)::double precision AS max_lat,
      MAX(sp.public_lng)::double precision AS max_lng,
      CASE WHEN COUNT(*) = 1 THEN MIN(sp.id::text) ELSE NULL END AS singleton_id
    FROM snapped_points sp
    GROUP BY sp.cell_geom
    ORDER BY item_count DESC, bucket_key ASC
    LIMIT ${maxBuckets}
  `);

  const expandZoom = Math.min(CLUSTER_TILE_MAX_ZOOM, zoom + 2);
  const tilePrefix = tile
    ? `ct_${String(zoom)}_${String(tile.x)}_${String(tile.y)}`
    : `cv_${String(zoom)}`;

  const clusters: ClusterTileNodeRow[] = [];
  const singletonIds: string[] = [];
  let totalMatched = 0;

  for (const row of bucketRows) {
    totalMatched += row.item_count;
    if (row.item_count >= 2 || !row.singleton_id) {
      clusters.push({
        clusterId: `${tilePrefix}_${row.bucket_key}`,
        centroid: {
          lat: row.centroid_lat,
          lng: row.centroid_lng,
        },
        count: row.item_count,
        minPriceInr: row.min_price_inr,
        maxPriceInr: row.max_price_inr,
        bounds: {
          minLat: row.min_lat,
          minLng: row.min_lng,
          maxLat: row.max_lat,
          maxLng: row.max_lng,
        },
        expandZoom,
      });
    } else {
      singletonIds.push(row.singleton_id);
    }
  }

  const hydrateIds = singletonIds.slice(0, CLUSTER_TILE_SINGLE_PIN_HYDRATE_LIMIT);
  const singlePins: ClusterTileSinglePinRow[] =
    hydrateIds.length > 0
      ? (
          await executor.$queryRaw<RawSinglePinSummaryRow[]>(Prisma.sql`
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
              (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) AS is_promoted,
              CASE
                WHEN l.boosted_until IS NOT NULL AND l.boosted_until > NOW() THEN l.boost_plan
                ELSE NULL
              END AS boost_plan,
              m.url_thumb AS thumb_url
            FROM public.listings l
            LEFT JOIN LATERAL (
              SELECT lm.url_thumb
              FROM public.listing_media lm
              WHERE lm.listing_id = l.id AND lm.status = 'READY'
              ORDER BY lm.sort_order ASC
              LIMIT 1
            ) m ON true
            WHERE l.id = ANY(${hydrateIds}::uuid[])
              AND l.status = 'ACTIVE'
              AND l.deleted_at IS NULL
            ORDER BY
              (l.boosted_until IS NOT NULL AND l.boosted_until > NOW()) DESC,
              l.created_at DESC,
              l.id DESC
          `)
        ).map((pin) => ({
          listingId: pin.id,
          publicCode: pin.public_code,
          modeKey: pin.mode_key,
          categoryKey: pin.category_key,
          listingType: pin.listing_type,
          title: pin.title,
          priceInr: pin.price_inr,
          priceVerdict: pin.price_verdict,
          locationPrecision: pin.location_precision,
          point: {
            lat: pin.public_lat,
            lng: pin.public_lng,
          },
          publicLat: pin.public_lat,
          publicLng: pin.public_lng,
          isPromoted: pin.is_promoted,
          boostPlan: pin.boost_plan,
          thumbUrl: pin.thumb_url,
        }))
      : [];

  return {
    zoom,
    tile,
    bounds,
    gridStepLngDeg,
    gridStepLatDeg,
    totalMatched,
    clusters,
    singlePins,
  };
}
