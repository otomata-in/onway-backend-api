import {
  GeoPolygonSchema,
  MAX_GEO_POLYGON_VERTICES,
  type GeoPoint,
  type GeoPolygon,
  type GeoPositionTuple,
  type LocalizedText,
} from '@sellox/contracts';
import {
  AdminLocalityPatchBodySchema,
  type AdminLocalityPatchBody,
} from '../../lib/apiClient';
import { assertAdminOnly, type AdminActorIdentity } from '../../lib/authGuard';

// ============================================================================
// Locality Gazetteer & GeoJSON Service Boundary Validator/Editor
// (`P3-ADM-03`, `01 §3` Kochi Rollout, `09 §12.4 #4`)
// ============================================================================

export interface PolygonValidationResult {
  readonly valid: boolean;
  readonly polygon: GeoPolygon | null;
  readonly vertexCount: number;
  readonly isClosedRing: boolean;
  readonly approxAreaSqDeg: number;
  readonly errors: readonly string[];
}

function computeRingShoelaceAreaSqDeg(
  ring: readonly GeoPositionTuple[],
): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const curr = ring[i];
    const next = ring[i + 1];
    if (!curr || !next) continue;
    sum += curr[0] * next[1] - next[0] * curr[1];
  }
  return Math.abs(sum) / 2;
}

/**
 * Closes an open array of `[lng, lat]` vertices if the final point does not
 * equal the first point, returning a validated `GeoPolygon`.
 */
export function closeGeoPolygonRing(
  vertices: ReadonlyArray<readonly [number, number]>,
): GeoPolygon {
  if (vertices.length < 3) {
    throw new Error('Polygon requires at least 3 distinct [lng, lat] vertices');
  }
  const tuples: GeoPositionTuple[] = vertices.map(([lng, lat]) => [lng, lat]);
  const first = tuples[0];
  const last = tuples[tuples.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
    tuples.push([first[0], first[1]]);
  }
  return GeoPolygonSchema.parse({
    type: 'Polygon',
    coordinates: [tuples],
  });
}

/**
 * Validates a raw GeoJSON Polygon input against `@sellox/contracts`
 * `GeoPolygonSchema` (ring closure, `>= 3` distinct vertices, `<= 64` vertices,
 * WGS84 bounds) plus non-zero area verification.
 */
export function validateServiceBoundaryPolygon(
  candidate: unknown,
): PolygonValidationResult {
  const parsed = GeoPolygonSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      valid: false,
      polygon: null,
      vertexCount: 0,
      isClosedRing: false,
      approxAreaSqDeg: 0,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const ring = parsed.data.coordinates[0] ?? [];
  const area = computeRingShoelaceAreaSqDeg(ring);
  if (area <= 1e-10) {
    return {
      valid: false,
      polygon: null,
      vertexCount: ring.length,
      isClosedRing: true,
      approxAreaSqDeg: 0,
      errors: [
        'GeoJSON Polygon ring is collinear / zero-area and cannot define a service locality boundary',
      ],
    };
  }

  return {
    valid: true,
    polygon: parsed.data,
    vertexCount: ring.length,
    isClosedRing: true,
    approxAreaSqDeg: Math.round(area * 1_000_000) / 1_000_000,
    errors: [],
  };
}

export function computePolygonCentroid(polygon: GeoPolygon): GeoPoint {
  const ring = polygon.coordinates[0] ?? [];
  const distinctCount = Math.max(1, ring.length - 1);
  let lngSum = 0;
  let latSum = 0;
  for (let i = 0; i < distinctCount; i += 1) {
    const pt = ring[i];
    if (!pt) continue;
    lngSum += pt[0];
    latSum += pt[1];
  }
  return {
    lat: Math.round((latSum / distinctCount) * 1_000_000) / 1_000_000,
    lng: Math.round((lngSum / distinctCount) * 1_000_000) / 1_000_000,
  };
}

/**
 * Builds an `ADMIN`-gated `PATCH /v1/admin/localities/:id` payload to activate
 * or update a locality service boundary (e.g., Kochi / Ernakulam Phase 3 rollout).
 */
export function buildLocalityBoundaryActivationPatch(params: {
  readonly actor: AdminActorIdentity | null | undefined;
  readonly names: LocalizedText;
  readonly district: string;
  readonly state?: string;
  readonly boundary: unknown;
  readonly enabledForSelling: boolean;
  readonly defaultRadiusKm?: number;
  readonly aliases?: readonly string[];
}): AdminLocalityPatchBody {
  assertAdminOnly(params.actor);

  const boundaryCheck = validateServiceBoundaryPolygon(params.boundary);
  if (!boundaryCheck.valid || !boundaryCheck.polygon) {
    throw new Error(
      `Invalid locality GeoJSON Polygon boundary (max ${MAX_GEO_POLYGON_VERTICES} vertices): ${boundaryCheck.errors.join('; ')}`,
    );
  }

  const center = computePolygonCentroid(boundaryCheck.polygon);
  return AdminLocalityPatchBodySchema.parse({
    name: params.names.en,
    names: params.names,
    district: params.district,
    state: params.state ?? 'Kerala',
    center,
    boundary: boundaryCheck.polygon,
    defaultRadiusKm: params.defaultRadiusKm ?? 10,
    enabledForSelling: params.enabledForSelling,
    ...(params.aliases !== undefined ? { aliases: [...params.aliases] } : {}),
  });
}

export const KOCHI_ERNAKULAM_DEFAULT_POLYGON: GeoPolygon = {
  type: 'Polygon',
  coordinates: [
    [
      [76.2412, 9.9312],
      [76.3725, 9.9312],
      [76.3725, 10.0685],
      [76.2412, 10.0685],
      [76.2412, 9.9312],
    ],
  ],
};
