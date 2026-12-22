import { Prisma } from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type {
  DbQueryExecutor,
  LaunchBoundaryResolution,
  LocalitySearchRow,
  SafeMeetSpotRow,
} from './types.js';

export const LOCALITY_SEARCH_DEFAULT_LIMIT = 10 as const;
export const LOCALITY_SEARCH_MAX_LIMIT = 25 as const;

export interface LocalitySearchInput {
  readonly q?: string | undefined;
  readonly district?: string | undefined;
  readonly onlyServiceActive?: boolean | undefined;
  readonly lat?: number | undefined;
  readonly lng?: number | undefined;
  readonly limit?: number | undefined;
}

interface RawLocalityRow {
  id: string;
  slug: string;
  name_en: string;
  name_ml: string;
  aliases: string[] | null;
  district: string;
  state: string;
  pincode: string | null;
  lat: number;
  lng: number;
  default_radius_m: number;
  is_service_active: boolean;
  launch_phase: number;
  popularity_rank: number;
  active_listings_count: number;
  distance_m: number | null;
  match_score: number;
}

/**
 * Bilingual (`en` / `ml`) + Manglish `aliases` + `pg_trgm` `sellox_unaccent`
 * gazetteer search (`GET /v1/localities/search?q=`, `04 §2.3`, `03 §9.2`).
 */
export async function searchLocalities(
  params: LocalitySearchInput = {},
  db?: DbQueryExecutor,
): Promise<readonly LocalitySearchRow[]> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(
    1,
    Math.min(params.limit ?? LOCALITY_SEARCH_DEFAULT_LIMIT, LOCALITY_SEARCH_MAX_LIMIT),
  );
  const query = (params.q ?? '').trim();
  const hasCoords = params.lat !== undefined && params.lng !== undefined;

  const districtSql = params.district
    ? Prisma.sql`AND LOWER(loc.district) = LOWER(${params.district})`
    : Prisma.empty;
  const activeSql = params.onlyServiceActive
    ? Prisma.sql`AND loc.is_service_active = true`
    : Prisma.empty;

  const distExpr = hasCoords
    ? Prisma.sql`ROUND(
        ST_Distance(
          loc.centroid,
          ST_SetSRID(ST_MakePoint(${params.lng!}::double precision, ${params.lat!}::double precision), 4326)::geography
        )
      )::int`
    : Prisma.sql`NULL::int`;

  if (query.length === 0) {
    const orderSql = hasCoords
      ? Prisma.sql`ORDER BY distance_m ASC NULLS LAST, loc.is_service_active DESC, loc.popularity_rank ASC`
      : Prisma.sql`ORDER BY loc.is_service_active DESC, loc.popularity_rank ASC, loc.name_en ASC`;

    const rows = await executor.$queryRaw<RawLocalityRow[]>(Prisma.sql`
      SELECT
        loc.id,
        loc.slug,
        loc.name_en,
        loc.name_ml,
        loc.aliases,
        loc.district,
        loc.state,
        loc.pincode,
        loc.lat,
        loc.lng,
        loc.default_radius_m,
        loc.is_service_active,
        loc.launch_phase,
        loc.popularity_rank,
        (
          SELECT COUNT(*)::int
          FROM public.listings l
          WHERE l.locality_id = loc.id AND l.status = 'ACTIVE' AND l.deleted_at IS NULL
        ) AS active_listings_count,
        ${distExpr} AS distance_m,
        1.0::double precision AS match_score
      FROM public.localities loc
      WHERE true
        ${districtSql}
        ${activeSql}
      ${orderSql}
      LIMIT ${limit}
    `);

    return rows.map(mapRawLocalityRow);
  }

  const rows = await executor.$queryRaw<RawLocalityRow[]>(Prisma.sql`
    WITH q_param AS (
      SELECT
        ${query}::text AS raw_q,
        LOWER(public.sellox_unaccent(${query})) AS norm_q
    ),
    scored AS (
      SELECT
        loc.id,
        loc.slug,
        loc.name_en,
        loc.name_ml,
        loc.aliases,
        loc.district,
        loc.state,
        loc.pincode,
        loc.lat,
        loc.lng,
        loc.default_radius_m,
        loc.is_service_active,
        loc.launch_phase,
        loc.popularity_rank,
        (
          SELECT COUNT(*)::int
          FROM public.listings l
          WHERE l.locality_id = loc.id AND l.status = 'ACTIVE' AND l.deleted_at IS NULL
        ) AS active_listings_count,
        ${distExpr} AS distance_m,
        (
          CASE
            WHEN LOWER(loc.slug) = qp.norm_q
              OR LOWER(public.sellox_unaccent(loc.name_en)) = qp.norm_q
              OR loc.name_ml = qp.raw_q
              OR EXISTS (
                SELECT 1 FROM unnest(loc.aliases) AS al
                WHERE LOWER(public.sellox_unaccent(al)) = qp.norm_q
              )
            THEN 2.0
            WHEN LOWER(public.sellox_unaccent(loc.name_en)) LIKE (qp.norm_q || '%')
              OR LOWER(loc.slug) LIKE (qp.norm_q || '%')
              OR loc.name_ml LIKE (qp.raw_q || '%')
              OR EXISTS (
                SELECT 1 FROM unnest(loc.aliases) AS al
                WHERE LOWER(public.sellox_unaccent(al)) LIKE (qp.norm_q || '%')
              )
            THEN 1.4
            ELSE 0.0
          END
          + GREATEST(
              similarity(LOWER(public.sellox_unaccent(loc.name_en)), qp.norm_q),
              word_similarity(qp.norm_q, LOWER(public.sellox_unaccent(loc.name_en))),
              COALESCE(
                (
                  SELECT MAX(
                    GREATEST(
                      similarity(LOWER(public.sellox_unaccent(al)), qp.norm_q),
                      word_similarity(qp.norm_q, LOWER(public.sellox_unaccent(al)))
                    )
                  )
                  FROM unnest(loc.aliases) AS al
                ),
                0.0
              ),
              CASE WHEN loc.name_ml ILIKE ('%' || qp.raw_q || '%') THEN 0.9 ELSE 0.0 END
            )
        )::double precision AS match_score
      FROM public.localities loc
      CROSS JOIN q_param qp
      WHERE true
        ${districtSql}
        ${activeSql}
        AND (
          LOWER(public.sellox_unaccent(loc.name_en)) ILIKE ('%' || qp.norm_q || '%')
          OR LOWER(loc.slug) ILIKE ('%' || qp.norm_q || '%')
          OR loc.name_ml ILIKE ('%' || qp.raw_q || '%')
          OR similarity(LOWER(public.sellox_unaccent(loc.name_en)), qp.norm_q) >= 0.22
          OR word_similarity(qp.norm_q, LOWER(public.sellox_unaccent(loc.name_en))) >= 0.30
          OR EXISTS (
            SELECT 1
            FROM unnest(loc.aliases) AS al
            WHERE LOWER(public.sellox_unaccent(al)) ILIKE ('%' || qp.norm_q || '%')
               OR similarity(LOWER(public.sellox_unaccent(al)), qp.norm_q) >= 0.25
               OR word_similarity(qp.norm_q, LOWER(public.sellox_unaccent(al))) >= 0.35
          )
        )
    )
    SELECT *
    FROM scored
    ORDER BY
      match_score DESC,
      is_service_active DESC,
      popularity_rank ASC,
      name_en ASC
    LIMIT ${limit}
  `);

  return rows.map(mapRawLocalityRow);
}

function mapRawLocalityRow(row: RawLocalityRow): LocalitySearchRow {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.name_en,
    nameMl: row.name_ml,
    aliases: row.aliases ?? [],
    district: row.district,
    state: row.state,
    pincode: row.pincode,
    lat: row.lat,
    lng: row.lng,
    defaultRadiusM: row.default_radius_m,
    defaultRadiusKm: Number((row.default_radius_m / 1000).toFixed(2)),
    isServiceActive: row.is_service_active,
    launchPhase: row.launch_phase,
    popularityRank: row.popularity_rank,
    activeListingsCount: row.active_listings_count,
    distanceMeters: row.distance_m,
    matchScore: row.match_score,
  };
}

/**
 * Resolves whether a WGS84 `(lat, lng)` point falls inside an active launch service
 * boundary (`Thiruvananthapuram` in Phase 1, `is_service_active = true`) via PostGIS
 * `ST_Contains` (`00 D-12`, `AGENTS.md §4`, `01 §3`).
 */
export async function resolveLaunchServiceBoundaryLocality(
  lat: number,
  lng: number,
  db?: DbQueryExecutor,
): Promise<LaunchBoundaryResolution> {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError(`Invalid latitude '${String(lat)}'`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError(`Invalid longitude '${String(lng)}'`);
  }

  const executor = db ?? getPrismaClient();
  const rows = await executor.$queryRaw<
    Array<{
      inside: boolean;
      locality_id: string | null;
      slug: string | null;
      name_en: string | null;
      district: string | null;
    }>
  >(Prisma.sql`
    WITH target_pt AS (
      SELECT ST_SetSRID(ST_MakePoint(${lng}::double precision, ${lat}::double precision), 4326) AS geom
    ),
    containing AS (
      SELECT
        loc.id,
        loc.slug,
        loc.name_en,
        loc.district,
        ST_Area(loc.polygon) AS poly_area_sqm,
        ST_Distance(loc.centroid, tp.geom::geography) AS centroid_dist_m
      FROM public.localities loc
      CROSS JOIN target_pt tp
      WHERE loc.is_service_active = true
        AND loc.polygon IS NOT NULL
        AND ST_Contains(loc.polygon::geometry, tp.geom)
      ORDER BY poly_area_sqm ASC, centroid_dist_m ASC
      LIMIT 1
    )
    SELECT
      EXISTS (SELECT 1 FROM containing) AS inside,
      (SELECT id FROM containing) AS locality_id,
      (SELECT slug FROM containing) AS slug,
      (SELECT name_en FROM containing) AS name_en,
      (SELECT district FROM containing) AS district
  `);

  const first = rows[0];
  if (!first || !first.inside) {
    return {
      inside: false,
      localityId: null,
      slug: null,
      nameEn: null,
      district: null,
    };
  }

  return {
    inside: true,
    localityId: first.locality_id,
    slug: first.slug,
    nameEn: first.name_en,
    district: first.district,
  };
}

/**
 * Boolean PostGIS `ST_Contains` helper checking whether `(lat, lng)` lies inside
 * the active launch service boundary (`Thiruvananthapuram` in Phase 1).
 */
export async function isPointInsideLaunchServiceBoundary(
  lat: number,
  lng: number,
  db?: DbQueryExecutor,
): Promise<boolean> {
  const resolution = await resolveLaunchServiceBoundaryLocality(lat, lng, db);
  return resolution.inside;
}

/**
 * Queries curated `SafeMeetSpot` locations ordered nearest-first (`GET /v1/safe-meet-spots`).
 */
export async function findSafeMeetSpots(
  params: {
    readonly lat?: number | undefined;
    readonly lng?: number | undefined;
    readonly radiusM?: number | undefined;
    readonly limit?: number | undefined;
  } = {},
  db?: DbQueryExecutor,
): Promise<readonly SafeMeetSpotRow[]> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(1, Math.min(params.limit ?? 10, 25));
  const hasCoords = params.lat !== undefined && params.lng !== undefined;
  const radiusM = params.radiusM ?? 30_000;

  const refPt = hasCoords
    ? Prisma.sql`ST_SetSRID(ST_MakePoint(${params.lng!}::double precision, ${params.lat!}::double precision), 4326)::geography`
    : null;

  const withinSql = refPt
    ? Prisma.sql`AND ST_DWithin(s.location, ${refPt}, ${radiusM}::double precision)`
    : Prisma.empty;
  const distExpr = refPt
    ? Prisma.sql`ROUND(ST_Distance(s.location, ${refPt}))::int`
    : Prisma.sql`NULL::int`;
  const orderSql = refPt
    ? Prisma.sql`ORDER BY distance_m ASC, s.name_en ASC`
    : Prisma.sql`ORDER BY s.name_en ASC`;

  const rows = await executor.$queryRaw<
    Array<{
      id: string;
      locality_id: string | null;
      name_en: string;
      name_ml: string;
      spot_type: string;
      address: string;
      lat: number;
      lng: number;
      has_cctv: boolean;
      is_24_hours: boolean;
      distance_m: number | null;
    }>
  >(Prisma.sql`
    SELECT
      s.id,
      s.locality_id,
      s.name_en,
      s.name_ml,
      s.spot_type,
      s.address,
      s.lat,
      s.lng,
      s.has_cctv,
      s.is_24_hours,
      ${distExpr} AS distance_m
    FROM public.safe_meet_spots s
    WHERE s.enabled = true
      ${withinSql}
    ${orderSql}
    LIMIT ${limit}
  `);

  return rows.map((r) => ({
    id: r.id,
    localityId: r.locality_id,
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
