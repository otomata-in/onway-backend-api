import { Prisma, type ListingType } from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type { DbQueryExecutor, PublicGeoBounds, PublicGeoPoint } from './types.js';

export const HEATMAP_DEFAULT_MIN_SAMPLES = 5 as const;
export const HEATMAP_LOCALITY_MIN_SAMPLES = 3 as const;
export const HEATMAP_DEFAULT_CELL_SIZE_DEG = 0.01 as const;
export const HEATMAP_MAX_CELLS = 500 as const;

export interface HeatmapGridQueryInput {
  readonly minLng: number;
  readonly minLat: number;
  readonly maxLng: number;
  readonly maxLat: number;
  readonly modeKey?: string | undefined;
  readonly categoryKey?: string | undefined;
  readonly listingType?: ListingType | undefined;
  readonly localityId?: string | undefined;
  readonly localitySlug?: string | undefined;
  /** Grid cell edge length in degrees (default `0.01` ≈ 1.1 km). */
  readonly cellSizeDeg?: number | undefined;
  /**
   * K-anonymity minimum sample count per cell.
   * Defaults to `3` when locality-scoped (`localityId`/`localitySlug`), else `5`.
   */
  readonly minSamples?: number | undefined;
  readonly windowDays?: number | undefined;
  readonly maxCells?: number | undefined;
}

export interface HeatmapGridCellRow {
  readonly cellId: string;
  readonly center: PublicGeoPoint;
  readonly bounds: PublicGeoBounds;
  readonly sampleCount: number;
  readonly suppressed: boolean;
  readonly medianPriceInr: number | null;
  readonly p25PriceInr: number | null;
  readonly p75PriceInr: number | null;
  readonly medianPricePerSqft: number | null;
  readonly medianPricePerCent: number | null;
}

export interface HeatmapGridResult {
  readonly cellSizeDeg: number;
  readonly minSamples: number;
  readonly totalCells: number;
  readonly suppressedCells: number;
  readonly cells: readonly HeatmapGridCellRow[];
}

interface RawHeatmapCellRow {
  cell_id: string;
  center_lat: number;
  center_lng: number;
  min_lat: number;
  min_lng: number;
  max_lat: number;
  max_lng: number;
  sample_count: number;
  median_price_inr: number | null;
  p25_price_inr: number | null;
  p75_price_inr: number | null;
  median_price_per_sqft: number | null;
  median_price_per_cent: number | null;
}

function assertValidBounds(input: HeatmapGridQueryInput): void {
  if (
    !Number.isFinite(input.minLat) ||
    !Number.isFinite(input.maxLat) ||
    input.minLat < -90 ||
    input.maxLat > 90 ||
    input.minLat > input.maxLat
  ) {
    throw new RangeError(
      `Invalid heatmap latitude bounds [${String(input.minLat)}, ${String(input.maxLat)}]`,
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
      `Invalid heatmap longitude bounds [${String(input.minLng)}, ${String(input.maxLng)}]`,
    );
  }
}

/**
 * `Q6` — Spatial Price Heatmap Grid Aggregation with k-Anonymity (`03 §6 Q6`).
 *
 * Buckets listings onto a deterministic `ST_SnapToGrid` cell grid over `public_location`
 * (NEVER private `location`). Returns cell-level median INR, IQR bounds, INR-per-sqft,
 * and INR-per-cent. Enforces k-anonymity: cells with `sampleCount < minSamples`
 * (default `5` overall, `3` when locality-scoped) return `suppressed: true` with all
 * price metrics nulled out.
 */
export async function queryHeatmapGrid(
  input: HeatmapGridQueryInput,
  db?: DbQueryExecutor,
): Promise<HeatmapGridResult> {
  assertValidBounds(input);

  const executor = db ?? getPrismaClient();
  const isLocalityScoped = Boolean(input.localityId || input.localitySlug);
  const minSamples = Math.max(
    1,
    Math.floor(
      input.minSamples ??
        (isLocalityScoped ? HEATMAP_LOCALITY_MIN_SAMPLES : HEATMAP_DEFAULT_MIN_SAMPLES),
    ),
  );
  const cellSizeDeg = Math.max(
    0.001,
    Math.min(input.cellSizeDeg ?? HEATMAP_DEFAULT_CELL_SIZE_DEG, 1.0),
  );
  const windowDays = Math.max(1, Math.min(Math.floor(input.windowDays ?? 90), 365));
  const maxCells = Math.max(1, Math.min(Math.floor(input.maxCells ?? HEATMAP_MAX_CELLS), 1000));

  const modeSql =
    input.modeKey && input.modeKey !== 'all'
      ? Prisma.sql`AND l.mode_key = ${input.modeKey}`
      : Prisma.empty;
  const catSql = input.categoryKey
    ? Prisma.sql`AND l.category_key = ${input.categoryKey}`
    : Prisma.empty;
  const typeSql = input.listingType
    ? Prisma.sql`AND l.listing_type = ${input.listingType}::"ListingType"`
    : Prisma.empty;

  const localitySql = input.localityId
    ? Prisma.sql`AND l.locality_id = ${input.localityId}::uuid`
    : input.localitySlug
      ? Prisma.sql`AND l.locality_id = (SELECT id FROM public.localities WHERE slug = ${input.localitySlug} LIMIT 1)`
      : Prisma.empty;

  const halfCell = cellSizeDeg / 2;

  const rows = await executor.$queryRaw<RawHeatmapCellRow[]>(Prisma.sql`
    WITH filtered AS (
      SELECT
        l.price_inr,
        ST_SnapToGrid(
          l.public_location::geometry,
          ${cellSizeDeg}::double precision,
          ${cellSizeDeg}::double precision
        ) AS snapped,
        CASE
          WHEN (l.attributes ->> 'built_up_sqft') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'built_up_sqft')::double precision > 0
          THEN l.price_inr::double precision / (l.attributes ->> 'built_up_sqft')::double precision
          WHEN (l.attributes ->> 'area_sqft_normalized') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'area_sqft_normalized')::double precision > 0
          THEN l.price_inr::double precision / (l.attributes ->> 'area_sqft_normalized')::double precision
          ELSE NULL
        END AS price_per_sqft,
        CASE
          WHEN l.boundary_area_cent IS NOT NULL AND l.boundary_area_cent > 0
          THEN l.price_inr::double precision / l.boundary_area_cent
          WHEN (l.attributes ->> 'area_unit') = 'cents'
            AND (l.attributes ->> 'area_value') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'area_value')::double precision > 0
          THEN l.price_inr::double precision / (l.attributes ->> 'area_value')::double precision
          WHEN (l.attributes ->> 'area_sqft_normalized') ~ '^[0-9]+(\\.[0-9]+)?$'
            AND (l.attributes ->> 'area_sqft_normalized')::double precision > 0
          THEN l.price_inr::double precision / ((l.attributes ->> 'area_sqft_normalized')::double precision / 435.56)
          ELSE NULL
        END AS price_per_cent
      FROM public.listings l
      WHERE l.deleted_at IS NULL
        AND l.price_inr > 0
        AND l.listing_type <> 'GIVEAWAY'::"ListingType"
        AND (
          l.status = 'ACTIVE'
          OR (
            l.status = 'SOLD'
            AND COALESCE(l.sold_at, l.updated_at) >= NOW() - (${windowDays}::int * INTERVAL '1 day')
          )
        )
        AND (l.public_location::geometry) && ST_MakeEnvelope(
          ${input.minLng}::double precision,
          ${input.minLat}::double precision,
          ${input.maxLng}::double precision,
          ${input.maxLat}::double precision,
          4326
        )
        AND ST_Intersects(
          l.public_location::geometry,
          ST_MakeEnvelope(
            ${input.minLng}::double precision,
            ${input.minLat}::double precision,
            ${input.maxLng}::double precision,
            ${input.maxLat}::double precision,
            4326
          )
        )
        ${modeSql}
        ${catSql}
        ${typeSql}
        ${localitySql}
    )
    SELECT
      ROUND(ST_X(f.snapped) / ${cellSizeDeg}::double precision)::bigint::text
        || '_'
        || ROUND(ST_Y(f.snapped) / ${cellSizeDeg}::double precision)::bigint::text AS cell_id,
      ST_Y(f.snapped)::double precision AS center_lat,
      ST_X(f.snapped)::double precision AS center_lng,
      (ST_Y(f.snapped) - ${halfCell}::double precision)::double precision AS min_lat,
      (ST_X(f.snapped) - ${halfCell}::double precision)::double precision AS min_lng,
      (ST_Y(f.snapped) + ${halfCell}::double precision)::double precision AS max_lat,
      (ST_X(f.snapped) + ${halfCell}::double precision)::double precision AS max_lng,
      COUNT(*)::int AS sample_count,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY f.price_inr))::int AS median_price_inr,
      ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY f.price_inr))::int AS p25_price_inr,
      ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY f.price_inr))::int AS p75_price_inr,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY f.price_per_sqft))::int AS median_price_per_sqft,
      ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY f.price_per_cent))::int AS median_price_per_cent
    FROM filtered f
    GROUP BY f.snapped
    ORDER BY sample_count DESC, cell_id ASC
    LIMIT ${maxCells}
  `);

  let suppressedCells = 0;
  const cells: HeatmapGridCellRow[] = rows.map((row) => {
    const suppressed = row.sample_count < minSamples;
    if (suppressed) {
      suppressedCells += 1;
    }
    return {
      cellId: `h_${row.cell_id}`,
      center: { lat: row.center_lat, lng: row.center_lng },
      bounds: {
        minLat: row.min_lat,
        minLng: row.min_lng,
        maxLat: row.max_lat,
        maxLng: row.max_lng,
      },
      sampleCount: row.sample_count,
      suppressed,
      medianPriceInr: suppressed ? null : row.median_price_inr,
      p25PriceInr: suppressed ? null : row.p25_price_inr,
      p75PriceInr: suppressed ? null : row.p75_price_inr,
      medianPricePerSqft: suppressed ? null : row.median_price_per_sqft,
      medianPricePerCent: suppressed ? null : row.median_price_per_cent,
    };
  });

  return {
    cellSizeDeg,
    minSamples,
    totalCells: cells.length,
    suppressedCells,
    cells,
  };
}
