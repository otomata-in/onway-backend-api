import crypto from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import { LOCATION_FUZZING } from '@sellox/config';
import { getPrismaClient } from '../client.js';

/** IUGG mean spherical Earth radius in metres for deterministic geodesic projection. */
export const EARTH_MEAN_RADIUS_M = 6_371_008.8 as const;

/** Minimum offset radius in metres for APPROXIMATE listings (00 D-26). */
export const FUZZ_MIN_RADIUS_M = LOCATION_FUZZING.MIN_METERS; // 250 m

/** Exclusive upper bound offset radius in metres for APPROXIMATE listings (00 D-26). */
export const FUZZ_MAX_RADIUS_M = LOCATION_FUZZING.MAX_METERS; // 600 m

/** Minimum secret length in characters for LOCATION_FUZZ_SECRET (03 §8.1). */
export const FUZZ_MIN_SECRET_LENGTH = LOCATION_FUZZING.MIN_SECRET_LENGTH; // 32

/** Pin movement threshold in metres triggering a fuzzEpoch increment (10 §19). */
export const PIN_MOVE_EPOCH_ROTATION_THRESHOLD_M = 100 as const;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const UINT32_DIVISOR = 4_294_967_296; // 2^32 (yields u in [0, 1))

export interface FuzzPolarVector {
  readonly radiusM: number;
  readonly azimuthRad: number;
  readonly fuzzEpoch: number;
}

export interface FuzzedLocationResult {
  readonly publicLat: number;
  readonly publicLng: number;
  readonly radiusM: number;
  readonly azimuthRad: number;
  readonly fuzzEpoch: number;
}

export interface FuzzDistanceVerification {
  readonly valid: boolean;
  readonly distanceM: number;
}

export interface SafePublicLocationSqlParams {
  readonly listingId: string;
  readonly exactLat: number;
  readonly exactLng: number;
  readonly precision: 'EXACT' | 'APPROXIMATE';
  readonly district: string;
  readonly fuzzSecret: string;
  readonly fuzzEpoch?: number | undefined;
}

export type QueryRawExecutor = Pick<PrismaClient, '$queryRaw'>;

function assertValidWgs84(lat: number, lng: number, label: string): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new RangeError(`${label} latitude must be within [-90, 90], received ${String(lat)}`);
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new RangeError(`${label} longitude must be within [-180, 180], received ${String(lng)}`);
  }
}

function assertValidFuzzInputs(listingId: string, secret: string, fuzzEpoch: number): void {
  if (!listingId || listingId.trim().length === 0) {
    throw new Error('listingId must be a non-empty string');
  }
  if (!secret || secret.length < FUZZ_MIN_SECRET_LENGTH) {
    throw new Error(`LOCATION_FUZZ_SECRET must be at least ${String(FUZZ_MIN_SECRET_LENGTH)} characters`);
  }
  if (!Number.isInteger(fuzzEpoch) || fuzzEpoch < 0) {
    throw new RangeError(`fuzzEpoch must be a non-negative integer, received ${String(fuzzEpoch)}`);
  }
}

function normalizeLongitudeDeg(lngDeg: number): number {
  const wrapped = ((((lngDeg + 180) % 360) + 360) % 360) - 180;
  return Object.is(wrapped, -0) ? 0 : wrapped;
}

/**
 * Derives an inversion-resistant, area-uniform polar offset vector `(radiusM, azimuthRad)`
 * inside the `[250, 600)` metre annulus from `HMAC-SHA256(secret, "${listingId}:${fuzzEpoch}")`
 * per `00 D-26`, `03 §8.1`, and `10 §19`.
 */
export function computeFuzzPolarVector(
  listingId: string,
  secret: string,
  fuzzEpoch = 0,
): FuzzPolarVector {
  assertValidFuzzInputs(listingId, secret, fuzzEpoch);

  const hmacInput = `${listingId}:${String(fuzzEpoch)}`;
  const digest = crypto.createHmac('sha256', secret).update(hmacInput).digest();

  // Both u1 and u2 lie strictly in [0, 1) since max UInt32 is 2^32 - 1
  const u1 = digest.readUInt32BE(0) / UINT32_DIVISOR;
  const u2 = digest.readUInt32BE(4) / UINT32_DIVISOR;

  const minSq = FUZZ_MIN_RADIUS_M * FUZZ_MIN_RADIUS_M;
  const maxSq = FUZZ_MAX_RADIUS_M * FUZZ_MAX_RADIUS_M;
  const radiusM = Math.sqrt(u1 * (maxSq - minSq) + minSq);
  const azimuthRad = u2 * 2 * Math.PI;

  return {
    radiusM,
    azimuthRad,
    fuzzEpoch,
  };
}

/**
 * Projects a WGS84 `(lat, lng)` point along a forward spherical bearing `azimuthRad`
 * (clockwise from true North) by `distanceM` metres on the mean spherical Earth.
 */
export function projectSphericalPoint(
  exactLat: number,
  exactLng: number,
  distanceM: number,
  azimuthRad: number,
): { lat: number; lng: number } {
  assertValidWgs84(exactLat, exactLng, 'exact');
  if (!Number.isFinite(distanceM) || distanceM < 0) {
    throw new RangeError(`distanceM must be a non-negative finite number, received ${String(distanceM)}`);
  }
  if (!Number.isFinite(azimuthRad)) {
    throw new RangeError(`azimuthRad must be a finite number, received ${String(azimuthRad)}`);
  }

  const phi1 = exactLat * DEG_TO_RAD;
  const lambda1 = exactLng * DEG_TO_RAD;
  const angularDist = distanceM / EARTH_MEAN_RADIUS_M;

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinDelta = Math.sin(angularDist);
  const cosDelta = Math.cos(angularDist);

  const sinPhi2 = Math.min(
    1,
    Math.max(-1, sinPhi1 * cosDelta + cosPhi1 * sinDelta * Math.cos(azimuthRad)),
  );
  const phi2 = Math.asin(sinPhi2);
  const y = Math.sin(azimuthRad) * sinDelta * cosPhi1;
  const x = cosDelta - sinPhi1 * sinPhi2;
  const lambda2 = lambda1 + Math.atan2(y, x);

  return {
    lat: phi2 * RAD_TO_DEG,
    lng: normalizeLongitudeDeg(lambda2 * RAD_TO_DEG),
  };
}

/**
 * Deterministically projects an `APPROXIMATE` listing's exact coordinates into a
 * safe public point inside the `[250, 600)` metre annulus via `HMAC-SHA256` spherical
 * bearing/distance (`00 D-26`, `03 §8.1`, `10 §19`).
 */
export function computeFuzzedLocation(
  exactLat: number,
  exactLng: number,
  listingId: string,
  secret: string,
  fuzzEpoch = 0,
): FuzzedLocationResult {
  assertValidWgs84(exactLat, exactLng, 'exact');
  const { radiusM, azimuthRad } = computeFuzzPolarVector(listingId, secret, fuzzEpoch);
  const projected = projectSphericalPoint(exactLat, exactLng, radiusM, azimuthRad);

  return {
    publicLat: projected.lat,
    publicLng: projected.lng,
    radiusM,
    azimuthRad,
    fuzzEpoch,
  };
}

/**
 * Computes the great-circle Haversine distance in metres between two WGS84 points.
 */
export function computeSphericalDistanceM(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  assertValidWgs84(lat1, lng1, 'point1');
  assertValidWgs84(lat2, lng2, 'point2');

  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const deltaPhi = (lat2 - lat1) * DEG_TO_RAD;
  const deltaLambda = (lng2 - lng1) * DEG_TO_RAD;

  const sinHalfPhi = Math.sin(deltaPhi / 2);
  const sinHalfLambda = Math.sin(deltaLambda / 2);

  const a =
    sinHalfPhi * sinHalfPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinHalfLambda * sinHalfLambda;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return EARTH_MEAN_RADIUS_M * c;
}

export const haversineDistanceMeters = computeSphericalDistanceM;

/**
 * Verifies whether a projected public location lies strictly within the canonical
 * `[250, 600)` metre annulus around the private exact coordinate (`00 D-26`).
 */
export function verifyFuzzedLocationDistance(
  exactLat: number,
  exactLng: number,
  publicLat: number,
  publicLng: number,
  toleranceM = 1e-6,
): FuzzDistanceVerification {
  const distanceM = computeSphericalDistanceM(exactLat, exactLng, publicLat, publicLng);
  const valid =
    distanceM >= FUZZ_MIN_RADIUS_M - toleranceM &&
    distanceM < FUZZ_MAX_RADIUS_M + toleranceM;
  return { valid, distanceM };
}

/**
 * Determines whether a pin edit moved far enough (`> 100 m` by default) to require
 * incrementing `Listing.fuzzEpoch` to prevent delta-vector triangulation (`10 §19`).
 */
export function shouldRotateFuzzEpoch(
  previousLat: number,
  previousLng: number,
  nextLat: number,
  nextLng: number,
  thresholdM: number = PIN_MOVE_EPOCH_ROTATION_THRESHOLD_M,
): boolean {
  return computeSphericalDistanceM(previousLat, previousLng, nextLat, nextLng) > thresholdM;
}

/**
 * PostGIS-backed public coordinate projection (`03 §8.1`, `12 §5.1 SP-04`):
 * Projects `ST_Project(exact_pt, radiusM, azimuthRad)` on WGS84 geography and rotates
 * across 8 bearings (then minimum 250 m ring) if needed to stay inside the seeded
 * district land polygon (preventing coastal Kovalam/Menamkulam pins from landing offshore).
 */
export async function computeSafePublicLocationSql(
  params: SafePublicLocationSqlParams,
  db?: QueryRawExecutor,
): Promise<{ publicLat: number; publicLng: number }> {
  assertValidWgs84(params.exactLat, params.exactLng, 'exact');

  if (params.precision === 'EXACT') {
    return { publicLat: params.exactLat, publicLng: params.exactLng };
  }

  const fuzzEpoch = params.fuzzEpoch ?? 0;
  const { radiusM, azimuthRad } = computeFuzzPolarVector(
    params.listingId,
    params.fuzzSecret,
    fuzzEpoch,
  );

  const executor = db ?? getPrismaClient();
  const rows = await executor.$queryRaw<Array<{ lat: number; lng: number }>>(Prisma.sql`
    WITH exact_pt AS (
      SELECT ST_SetSRID(ST_MakePoint(${params.exactLng}::double precision, ${params.exactLat}::double precision), 4326)::geography AS geog
    ),
    district_poly AS (
      SELECT ST_Union(polygon::geometry) AS geom
      FROM public.localities
      WHERE district = ${params.district} AND polygon IS NOT NULL
    ),
    candidates AS (
      SELECT
        k,
        ST_Project(
          (SELECT geog FROM exact_pt),
          CASE WHEN k < 8 THEN ${radiusM}::double precision ELSE ${FUZZ_MIN_RADIUS_M}::double precision END,
          ${azimuthRad}::double precision + (k * PI() / 4.0)
        ) AS cand_geog
      FROM generate_series(0, 15) AS k
    ),
    valid_cand AS (
      SELECT c.cand_geog
      FROM candidates c
      CROSS JOIN district_poly dp
      WHERE dp.geom IS NULL OR ST_Covers(dp.geom, c.cand_geog::geometry)
      ORDER BY c.k ASC
      LIMIT 1
    ),
    fallback AS (
      SELECT COALESCE(
        (SELECT cand_geog FROM valid_cand),
        (SELECT cand_geog FROM candidates WHERE k = 0)
      ) AS final_geog
    )
    SELECT ST_Y(final_geog::geometry) AS lat, ST_X(final_geog::geometry) AS lng
    FROM fallback
  `);

  const first = rows[0];
  if (!first) {
    const pureFallback = computeFuzzedLocation(
      params.exactLat,
      params.exactLng,
      params.listingId,
      params.fuzzSecret,
      fuzzEpoch,
    );
    return { publicLat: pureFallback.publicLat, publicLng: pureFallback.publicLng };
  }

  return { publicLat: first.lat, publicLng: first.lng };
}
