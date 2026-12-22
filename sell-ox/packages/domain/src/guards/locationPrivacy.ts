import crypto from 'node:crypto';
import { LOCATION_FUZZING } from '@sellox/config';
import type { LocationPrecision } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';

/**
 * Pure Deterministic Location Privacy, Polar Fuzzing & Projection Guards
 * (`00 D-22, D-26`, `03 §8.1`, `10 §19`).
 *
 * Strictly zero ambient clock, PRNG, database, or environment reads.
 */

/** Mean WGS84 spherical Earth radius in metres for Haversine & direct geodesy. */
export const EARTH_RADIUS_METERS = 6_371_008.8;

/** Pin move threshold (`> 100 m`) triggering `fuzzEpoch` increment (`10 §19.3–19.4`). */
export const FUZZ_EPOCH_ROTATION_MOVE_METERS = 100;

/** Large pin move threshold (`> 5,000 m`) triggering risk re-scan & alert re-match (`10 §19.3`). */
export const SIGNIFICANT_LOCATION_MOVE_METERS = 5_000;

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

export interface FuzzPolarVector {
  readonly radiusM: number;
  readonly azimuthRad: number;
}

export interface ComputeFuzzedLocationInput {
  readonly listingId: string;
  readonly exactLat: number;
  readonly exactLng: number;
  readonly fuzzSecret: string;
  readonly fuzzEpoch?: number;
}

export interface FuzzedLocationResult extends FuzzPolarVector {
  readonly publicLat: number;
  readonly publicLng: number;
}

export interface ComputePublicLocationInput extends ComputeFuzzedLocationInput {
  readonly precision: LocationPrecision;
}

export interface EvaluateLocationMoveInput {
  readonly oldLat: number;
  readonly oldLng: number;
  readonly newLat: number;
  readonly newLng: number;
  readonly currentPrecision: LocationPrecision;
  readonly nextPrecision: LocationPrecision;
  readonly currentFuzzEpoch: number;
}

export interface LocationMoveEvaluation {
  readonly distanceMovedM: number;
  readonly shouldRotateEpoch: boolean;
  readonly nextFuzzEpoch: number;
  readonly requiresServiceBoundaryRecheck: boolean;
}

export interface ResolveVisibleLocationInput<TBoundary = unknown> {
  readonly exact: GeoPoint;
  readonly fuzzed: GeoPoint;
  readonly precision: LocationPrecision;
  readonly boundary?: TBoundary | null;
  readonly viewerIsOwner?: boolean;
  readonly exactRevealedInDeal?: boolean;
  /**
   * When `true` (MCP tool/resource projection), deal-scoped exact reveals and owner
   * bypasses NEVER expose private `APPROXIMATE` coordinates (`AGENTS.md §4`, `10 §19.4`).
   */
  readonly isMcpContext?: boolean;
}

export interface VisibleLocationProjection<TBoundary = unknown> {
  readonly lat: number;
  readonly lng: number;
  readonly precision: LocationPrecision;
  readonly configuredPrecision: LocationPrecision;
  readonly isExact: boolean;
  readonly boundary: TBoundary | null;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

function normalizeLongitude(lngDeg: number): number {
  const wrapped = ((((lngDeg + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 && lngDeg > 0 ? 180 : wrapped;
}

/**
 * Validates WGS84 latitude `[-90, 90]` and longitude `[-180, 180]`.
 */
export function assertValidCoordinates(
  lat: number,
  lng: number,
  fieldPrefix = 'location',
): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw DomainError.validation(`${fieldPrefix}.lat must be within [-90, 90]`, [
      {
        field: `${fieldPrefix}.lat`,
        issue: 'invalid_latitude',
        message: 'Latitude must be a finite number between -90 and 90',
      },
    ]);
  }

  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw DomainError.validation(`${fieldPrefix}.lng must be within [-180, 180]`, [
      {
        field: `${fieldPrefix}.lng`,
        issue: 'invalid_longitude',
        message: 'Longitude must be a finite number between -180 and 180',
      },
    ]);
  }
}

/**
 * Computes great-circle Haversine distance in metres between two WGS84 points (`00 D-22`).
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  assertValidCoordinates(lat1, lng1, 'origin');
  assertValidCoordinates(lat2, lng2, 'destination');

  if (lat1 === lat2 && lng1 === lng2) {
    return 0;
  }

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(phi1) * Math.cos(phi2) * sinHalfLng * sinHalfLng;
  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  return EARTH_RADIUS_METERS * c;
}

/**
 * Returns `true` when moving a listing pin from `(oldLat, oldLng)` to `(newLat, newLng)`
 * exceeds `100 m` and MUST rotate `fuzzEpoch` to prevent triangulation (`10 §19.3–19.4`).
 */
export function shouldRotateFuzzEpoch(
  oldLat: number,
  oldLng: number,
  newLat: number,
  newLng: number,
  thresholdMeters = FUZZ_EPOCH_ROTATION_MOVE_METERS,
): boolean {
  return haversineDistanceMeters(oldLat, oldLng, newLat, newLng) > thresholdMeters;
}

/**
 * Deterministically derives a uniform-area polar offset vector `(radiusM, azimuthRad)`
 * inside the `[250, 600) m` annulus from `HMAC-SHA256(fuzzSecret, "${listingId}:${fuzzEpoch}")`
 * (`00 D-26`, `03 §8.1`, `10 §19.3`).
 */
export function computeFuzzPolarVector(
  listingId: string,
  fuzzSecret: string,
  fuzzEpoch = 0,
): FuzzPolarVector {
  const trimmedId = listingId.trim();
  if (trimmedId.length === 0) {
    throw DomainError.validation('listingId is required for location fuzzing', [
      { field: 'listingId', issue: 'required', message: 'listingId must not be empty' },
    ]);
  }

  if (fuzzSecret.length < LOCATION_FUZZING.MIN_SECRET_LENGTH) {
    throw DomainError.validation(
      `LOCATION_FUZZ_SECRET must be at least ${LOCATION_FUZZING.MIN_SECRET_LENGTH} characters`,
      [
        {
          field: 'fuzzSecret',
          issue: 'secret_too_short',
          message: `Fuzz secret requires >= ${LOCATION_FUZZING.MIN_SECRET_LENGTH} characters`,
        },
      ],
    );
  }

  if (!Number.isInteger(fuzzEpoch) || fuzzEpoch < 0) {
    throw DomainError.validation('fuzzEpoch must be a non-negative integer', [
      {
        field: 'fuzzEpoch',
        issue: 'invalid_epoch',
        message: 'fuzzEpoch must be an integer >= 0',
      },
    ]);
  }

  const seedPayload = `${trimmedId}:${fuzzEpoch}`;
  const digest = crypto.createHmac('sha256', fuzzSecret).update(seedPayload).digest();

  // Strictly in [0, 1) since uint32 <= 4294967295 < 4294967296
  const u1 = digest.readUInt32BE(0) / 4_294_967_296;
  const u2 = digest.readUInt32BE(4) / 4_294_967_296;

  const minSq = LOCATION_FUZZING.MIN_METERS ** 2;
  const maxSq = LOCATION_FUZZING.MAX_METERS ** 2;
  const radiusM = Math.sqrt(u1 * (maxSq - minSq) + minSq);
  const azimuthRad = u2 * 2 * Math.PI;

  return Object.freeze({ radiusM, azimuthRad });
}

/**
 * Projects a WGS84 point by `(radiusM, azimuthRad)` on the sphere (matching PostGIS `ST_Project`).
 */
export function projectPolarOffset(
  lat: number,
  lng: number,
  radiusM: number,
  azimuthRad: number,
): GeoPoint {
  assertValidCoordinates(lat, lng);

  if (!Number.isFinite(radiusM) || radiusM < 0) {
    throw DomainError.validation('radiusM must be a non-negative finite number', [
      { field: 'radiusM', issue: 'invalid_radius', message: 'Offset radius must be >= 0' },
    ]);
  }

  if (radiusM === 0) {
    return Object.freeze({ lat, lng });
  }

  const angularDist = radiusM / EARTH_RADIUS_METERS;
  const phi1 = toRadians(lat);
  const lambda1 = toRadians(lng);

  const sinPhi1 = Math.sin(phi1);
  const cosPhi1 = Math.cos(phi1);
  const sinDelta = Math.sin(angularDist);
  const cosDelta = Math.cos(angularDist);

  const sinPhi2 = sinPhi1 * cosDelta + cosPhi1 * sinDelta * Math.cos(azimuthRad);
  const phi2 = Math.asin(Math.min(1, Math.max(-1, sinPhi2)));

  const y = Math.sin(azimuthRad) * sinDelta * cosPhi1;
  const x = cosDelta - sinPhi1 * Math.sin(phi2);
  const lambda2 = lambda1 + Math.atan2(y, x);

  return Object.freeze({
    lat: Number(toDegrees(phi2).toFixed(7)),
    lng: Number(normalizeLongitude(toDegrees(lambda2)).toFixed(7)),
  });
}

/**
 * Computes deterministic fuzzed public coordinates inside `[250, 600) m` (`00 D-26`).
 */
export function computeFuzzedLocation(
  input: ComputeFuzzedLocationInput,
): FuzzedLocationResult {
  assertValidCoordinates(input.exactLat, input.exactLng, 'exact');
  const { radiusM, azimuthRad } = computeFuzzPolarVector(
    input.listingId,
    input.fuzzSecret,
    input.fuzzEpoch ?? 0,
  );
  const projected = projectPolarOffset(
    input.exactLat,
    input.exactLng,
    radiusM,
    azimuthRad,
  );

  return Object.freeze({
    publicLat: projected.lat,
    publicLng: projected.lng,
    radiusM,
    azimuthRad,
  });
}

/**
 * Computes public coordinates honoring `LocationPrecision` (`EXACT` vs `APPROXIMATE`).
 */
export function computePublicLocation(
  input: ComputePublicLocationInput,
): { readonly publicLat: number; readonly publicLng: number } {
  assertValidCoordinates(input.exactLat, input.exactLng, 'exact');
  if (input.precision === 'EXACT') {
    return Object.freeze({
      publicLat: input.exactLat,
      publicLng: input.exactLng,
    });
  }

  const fuzzed = computeFuzzedLocation(input);
  return Object.freeze({
    publicLat: fuzzed.publicLat,
    publicLng: fuzzed.publicLng,
  });
}

/**
 * Evaluates pin movement & precision change rules (`10 §19.3`):
 * - Increments `fuzzEpoch` whenever pin moves `> 100 m` OR precision reverts `EXACT -> APPROXIMATE`.
 * - Flags moves `> 5,000 m` for service-boundary recheck, risk scan, and alert rematch.
 */
export function evaluateLocationMove(
  input: EvaluateLocationMoveInput,
): LocationMoveEvaluation {
  const distanceMovedM = haversineDistanceMeters(
    input.oldLat,
    input.oldLng,
    input.newLat,
    input.newLng,
  );
  const revertedToApproximate =
    input.currentPrecision === 'EXACT' && input.nextPrecision === 'APPROXIMATE';
  const movedOverThreshold = distanceMovedM > FUZZ_EPOCH_ROTATION_MOVE_METERS;
  const shouldRotateEpoch = revertedToApproximate || movedOverThreshold;

  return Object.freeze({
    distanceMovedM,
    shouldRotateEpoch,
    nextFuzzEpoch: shouldRotateEpoch ? input.currentFuzzEpoch + 1 : input.currentFuzzEpoch,
    requiresServiceBoundaryRecheck: distanceMovedM > SIGNIFICANT_LOCATION_MOVE_METERS,
  });
}

/**
 * Resolves the location & polygon boundary safe to expose to a specific viewer (`00 D-26`, `10 §19`):
 * - Exact coordinates & `boundary` are exposed ONLY when `precision === 'EXACT'`, OR
 *   in non-MCP contexts when `viewerIsOwner === true` or `exactRevealedInDeal === true`.
 * - Whenever `precision === 'APPROXIMATE'` and viewer is neither owner nor deal-revealed
 *   (or whenever `isMcpContext === true`), returns `fuzzed` coordinates and **suppresses `boundary` (`null`)**!
 */
export function resolveVisibleLocation<TBoundary = unknown>(
  input: ResolveVisibleLocationInput<TBoundary>,
): VisibleLocationProjection<TBoundary> {
  assertValidCoordinates(input.exact.lat, input.exact.lng, 'exact');
  assertValidCoordinates(input.fuzzed.lat, input.fuzzed.lng, 'fuzzed');

  const allowPrivateBypass =
    input.isMcpContext !== true &&
    (input.viewerIsOwner === true || input.exactRevealedInDeal === true);

  const isExact = input.precision === 'EXACT' || allowPrivateBypass;

  if (isExact) {
    return Object.freeze({
      lat: input.exact.lat,
      lng: input.exact.lng,
      precision: 'EXACT',
      configuredPrecision: input.precision,
      isExact: true,
      boundary: input.boundary ?? null,
    });
  }

  return Object.freeze({
    lat: input.fuzzed.lat,
    lng: input.fuzzed.lng,
    precision: 'APPROXIMATE',
    configuredPrecision: input.precision,
    isExact: false,
    boundary: null,
  });
}

