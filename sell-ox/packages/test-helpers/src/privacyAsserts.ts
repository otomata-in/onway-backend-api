import type { GeoPoint, LocationPrecision } from '@sellox/contracts';

/**
 * Keys that must NEVER appear anywhere in an API or MCP payload
 * (including `/v1/me` own-profile responses).
 */
export const ALWAYS_FORBIDDEN_RESPONSE_KEYS = [
  'location',
  'exactLocation',
  'exact_location',
  'exactLat',
  'exact_lat',
  'exactLng',
  'exact_lng',
  'password',
  'passwordHash',
  'password_hash',
  'tokenHash',
  'token_hash',
  'otpHash',
  'otp_hash',
  'riskScore',
  'risk_score',
  'ipHash',
  'ip_hash',
  'govtIdHash',
  'govt_id_hash',
] as const;

/**
 * PII keys forbidden in all public discovery, listing, seller, chat, and MCP payloads
 * (`allowOwnProfile: false`, the default). Permitted only when `allowOwnProfile: true` (`/v1/me`).
 */
export const OWN_PROFILE_ONLY_PII_KEYS = [
  'phone',
  'phoneE164',
  'phone_e164',
  'email',
] as const;

/** Complete canonical set of keys forbidden in public API/MCP responses (`12 §8.2`). */
export const FORBIDDEN_PUBLIC_RESPONSE_KEYS = [
  ...ALWAYS_FORBIDDEN_RESPONSE_KEYS,
  ...OWN_PROFILE_ONLY_PII_KEYS,
] as const;

export type PrivacyLeakReason =
  | 'FORBIDDEN_KEY'
  | 'PII_PHONE_PATTERN'
  | 'PII_EMAIL_PATTERN'
  | 'SECRET_TOKEN_PATTERN'
  | 'UNFUZZED_APPROXIMATE_COORDINATE'
  | 'APPROXIMATE_BOUNDARY_LEAK';

export interface PrivacyLeakDetails {
  readonly path: string;
  readonly reason: PrivacyLeakReason;
  readonly offendingKey?: string;
  readonly distanceMeters?: number;
}

export class PrivacyLeakAssertionError extends Error {
  public readonly path: string;
  public readonly reason: PrivacyLeakReason;
  public readonly offendingKey: string | undefined;
  public readonly distanceMeters: number | undefined;

  public constructor(message: string, details: PrivacyLeakDetails) {
    super(message);
    this.name = 'PrivacyLeakAssertionError';
    this.path = details.path;
    this.reason = details.reason;
    this.offendingKey = details.offendingKey;
    this.distanceMeters = details.distanceMeters;
  }
}

export interface PrivacyAssertOptions {
  /**
   * Set `true` ONLY when asserting the authenticated owner's `/v1/me` response where
   * `phone` / `phoneE164` / `email` are expected.
   * Internal hashes, secrets, `riskScore`, and raw `location` / `exactLocation` remain forbidden.
   * @default false
   */
  readonly allowOwnProfile?: boolean;
  /**
   * Set `true` ONLY when asserting the one-time `POST /v1/me/api-tokens` creation response
   * that returns a freshly minted `sx_pat_...` secret once.
   * @default false
   */
  readonly allowPlaintextPat?: boolean;
  /**
   * Known private/exact WGS84 coordinates for the seeded listing(s).
   * When `precision === "APPROXIMATE"`, any coordinate in the payload within `< minFuzzDistanceMeters`
   * (`200 m` default; Sell-Ox fuzzing annulus is `250–600 m`) throws `PrivacyLeakAssertionError`.
   */
  readonly knownExactCoords?: GeoPoint | readonly GeoPoint[];
  /**
   * Expected location precision of the inspected payload.
   * @default 'APPROXIMATE'
   */
  readonly precision?: LocationPrecision;
  /**
   * Minimum allowed Haversine distance in metres from `knownExactCoords` when `precision === "APPROXIMATE"`.
   * @default 200
   */
  readonly minFuzzDistanceMeters?: number;
  /**
   * Additional forbidden property names to reject for this assertion.
   */
  readonly additionalForbiddenKeys?: readonly string[];
  /**
   * When `true` (default when `precision === "APPROXIMATE"`), rejects non-null `boundary`
   * GeoJSON polygons on `APPROXIMATE` listings (`AGENTS.md §4`, `12 §5.1 SP-05`).
   * @default true
   */
  readonly forbidApproximateBoundary?: boolean;
}

/** Mean WGS84 spherical Earth radius in metres (IUGG). */
const EARTH_MEAN_RADIUS_M = 6_371_008.8;

/** Matches raw E.164 Indian mobile/landline strings (`+919876543210`, `+91 98765 43210`, `+91-98765-43210`). */
const INDIAN_E164_PHONE_RE =
  /(?:^|[^\d])\+91(?:[\s-]?\d{5}[\s-]?\d{5}|\d{10})(?!\d)/;

/** Matches raw email addresses embedded inside string values. */
const EMAIL_VALUE_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

/** Matches Sell-Ox Personal Access Token secrets (`sx_pat_...`), ignoring truncated `sx_pat_xxxx...` display prefixes. */
const SELLOX_PAT_SECRET_RE = /\bsx_pat_[A-Za-z0-9_-]{6,}(?!\.\.\.)\b/;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle Haversine distance in metres between two WGS84 `{ lat, lng }` points.
 */
export function haversineDistanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_MEAN_RADIUS_M * c;
}

function isValidWgs84Coord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function normalizeExactCoordsList(
  coords: GeoPoint | readonly GeoPoint[] | undefined,
): readonly GeoPoint[] {
  if (!coords) {
    return [];
  }
  if (Array.isArray(coords)) {
    return coords as readonly GeoPoint[];
  }
  return [coords as GeoPoint];
}

function verifyCoordinateFuzzDistance(
  candidate: GeoPoint,
  path: string,
  knownExactList: readonly GeoPoint[],
  minFuzzDistanceMeters: number,
): void {
  for (const exact of knownExactList) {
    const distanceM = haversineDistanceMeters(candidate, exact);
    if (distanceM < minFuzzDistanceMeters) {
      const roundedDist = Math.round(distanceM * 100) / 100;
      throw new PrivacyLeakAssertionError(
        `Unfuzzed or insufficiently fuzzed coordinate leak at ${path} [UNFUZZED_APPROXIMATE_COORDINATE]: ` +
          `returned (${candidate.lat}, ${candidate.lng}) is ${roundedDist} m from private exact coordinate ` +
          `(${exact.lat}, ${exact.lng}), violating minimum ${minFuzzDistanceMeters} m APPROXIMATE threshold.`,
        {
          path,
          reason: 'UNFUZZED_APPROXIMATE_COORDINATE',
          distanceMeters: roundedDist,
        },
      );
    }
  }
}

function inspectGeoJsonCoordinateArray(
  node: unknown,
  path: string,
  knownExactList: readonly GeoPoint[],
  minFuzzDistanceMeters: number,
): void {
  if (!Array.isArray(node)) {
    return;
  }

  // GeoJSON position tuple: [lng, lat]
  if (
    node.length === 2 &&
    typeof node[0] === 'number' &&
    typeof node[1] === 'number' &&
    isValidWgs84Coord(node[1], node[0])
  ) {
    verifyCoordinateFuzzDistance(
      { lat: node[1], lng: node[0] },
      path,
      knownExactList,
      minFuzzDistanceMeters,
    );
    return;
  }

  for (let idx = 0; idx < node.length; idx += 1) {
    inspectGeoJsonCoordinateArray(
      node[idx],
      `${path}[${idx}]`,
      knownExactList,
      minFuzzDistanceMeters,
    );
  }
}

function formatKeySegment(parentPath: string, key: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key)
    ? `${parentPath}.${key}`
    : `${parentPath}[${JSON.stringify(key)}]`;
}

/**
 * Recursively walks any parsed JSON response payload (API envelope, MCP `structuredContent`,
 * MCP text JSON, or Socket.IO event payload) and throws a `PrivacyLeakAssertionError` if:
 *
 * 1. Any forbidden property key (`location`, `exactLocation`, `exactLat`, `exactLng`, `phone`,
 *    `phoneE164`, `phone_e164`, `email`, `passwordHash`, `tokenHash`, `otpHash`, `riskScore`,
 *    `ipHash`, `govtIdHash`) appears anywhere in the tree.
 * 2. Any string value contains a raw E.164 Indian phone (`+91...`), email address, or `sx_pat_`
 *    secret token when `allowOwnProfile: false` (default).
 * 3. Any returned coordinate (`{ lat, lng }`, `{ publicLat, publicLng }`, `{ latitude, longitude }`,
 *    or GeoJSON `[lng, lat]`) lies within `< 200 m` of `knownExactCoords` when `precision === "APPROXIMATE"`.
 * 4. A non-null `boundary` polygon is present when `precision === "APPROXIMATE"` (`SP-05`).
 */
export function assertNoLeakedPiiOrLocation(
  payload: unknown,
  opts: PrivacyAssertOptions = {},
): void {
  const allowOwnProfile = opts.allowOwnProfile ?? false;
  const allowPlaintextPat = opts.allowPlaintextPat ?? false;
  const precision: LocationPrecision = opts.precision ?? 'APPROXIMATE';
  const minFuzzDistanceMeters = opts.minFuzzDistanceMeters ?? 200;
  const forbidApproximateBoundary = opts.forbidApproximateBoundary ?? true;
  const knownExactList = normalizeExactCoordsList(opts.knownExactCoords);

  const forbiddenKeys = new Set<string>(ALWAYS_FORBIDDEN_RESPONSE_KEYS);
  if (!allowOwnProfile) {
    for (const piiKey of OWN_PROFILE_ONLY_PII_KEYS) {
      forbiddenKeys.add(piiKey);
    }
  }
  if (opts.additionalForbiddenKeys) {
    for (const extraKey of opts.additionalForbiddenKeys) {
      forbiddenKeys.add(extraKey);
    }
  }

  const visited = new WeakSet<object>();

  const walk = (node: unknown, currentPath: string): void => {
    if (node === null || node === undefined) {
      return;
    }

    if (typeof node === 'string') {
      if (!allowPlaintextPat && SELLOX_PAT_SECRET_RE.test(node)) {
        throw new PrivacyLeakAssertionError(
          `Plaintext PAT secret leaked in string value at ${currentPath} [SECRET_TOKEN_PATTERN]: ` +
            `matched "sx_pat_*" token pattern.`,
          {
            path: currentPath,
            reason: 'SECRET_TOKEN_PATTERN',
          },
        );
      }

      if (!allowOwnProfile) {
        if (INDIAN_E164_PHONE_RE.test(node)) {
          throw new PrivacyLeakAssertionError(
            `Raw Indian E.164 phone number leaked in string value at ${currentPath} [PII_PHONE_PATTERN].`,
            {
              path: currentPath,
              reason: 'PII_PHONE_PATTERN',
            },
          );
        }

        if (EMAIL_VALUE_RE.test(node)) {
          throw new PrivacyLeakAssertionError(
            `Raw email address leaked in string value at ${currentPath} [PII_EMAIL_PATTERN].`,
            {
              path: currentPath,
              reason: 'PII_EMAIL_PATTERN',
            },
          );
        }
      }
      return;
    }

    if (typeof node !== 'object') {
      return;
    }

    if (visited.has(node)) {
      return;
    }
    visited.add(node);

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i += 1) {
        walk(node[i], `${currentPath}[${i}]`);
      }
      return;
    }

    if (node instanceof Date) {
      return;
    }

    const record = node as Record<string, unknown>;

    // 1. Check all keys on this object first
    for (const key of Object.keys(record)) {
      const childPath = formatKeySegment(currentPath, key);

      if (forbiddenKeys.has(key)) {
        throw new PrivacyLeakAssertionError(
          `Forbidden private/PII key "${key}" leaked at ${childPath} [FORBIDDEN_KEY].`,
          {
            path: childPath,
            reason: 'FORBIDDEN_KEY',
            offendingKey: key,
          },
        );
      }

      if (
        precision === 'APPROXIMATE' &&
        forbidApproximateBoundary &&
        key === 'boundary' &&
        record[key] !== null &&
        record[key] !== undefined
      ) {
        throw new PrivacyLeakAssertionError(
          `Non-null "boundary" polygon leaked on APPROXIMATE listing payload at ${childPath} [APPROXIMATE_BOUNDARY_LEAK].`,
          {
            path: childPath,
            reason: 'APPROXIMATE_BOUNDARY_LEAK',
            offendingKey: key,
          },
        );
      }
    }

    // 2. Check coordinate pairs against knownExactCoords when precision === 'APPROXIMATE'
    if (precision === 'APPROXIMATE' && knownExactList.length > 0) {
      if (isValidWgs84Coord(record['lat'], record['lng'])) {
        verifyCoordinateFuzzDistance(
          { lat: record['lat'] as number, lng: record['lng'] as number },
          currentPath,
          knownExactList,
          minFuzzDistanceMeters,
        );
      }

      if (isValidWgs84Coord(record['publicLat'], record['publicLng'])) {
        verifyCoordinateFuzzDistance(
          {
            lat: record['publicLat'] as number,
            lng: record['publicLng'] as number,
          },
          currentPath,
          knownExactList,
          minFuzzDistanceMeters,
        );
      }

      if (isValidWgs84Coord(record['latitude'], record['longitude'])) {
        verifyCoordinateFuzzDistance(
          {
            lat: record['latitude'] as number,
            lng: record['longitude'] as number,
          },
          currentPath,
          knownExactList,
          minFuzzDistanceMeters,
        );
      }

      if (Array.isArray(record['coordinates'])) {
        inspectGeoJsonCoordinateArray(
          record['coordinates'],
          formatKeySegment(currentPath, 'coordinates'),
          knownExactList,
          minFuzzDistanceMeters,
        );
      }
    }

    // 3. Recurse into child values
    for (const [key, value] of Object.entries(record)) {
      walk(value, formatKeySegment(currentPath, key));
    }
  };

  walk(payload, '$');
}
