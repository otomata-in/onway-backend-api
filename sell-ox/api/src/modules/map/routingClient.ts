import type { TravelMode } from '@sellox/contracts';

export interface GeoCoord {
  readonly lat: number;
  readonly lng: number;
}

export interface RoutingEstimate {
  readonly distanceMeters: number;
  readonly etaMinutes: number;
  readonly source: 'routing' | 'geodesic';
}

export interface RoutingClient {
  batchDistancesAndEtas(
    origin: GeoCoord,
    destinations: readonly GeoCoord[],
    travelMode?: TravelMode,
  ): Promise<readonly RoutingEstimate[]>;
}

export interface CreateRoutingClientOptions {
  readonly baseUrl?: string | undefined;
  readonly timeoutMs?: number | undefined;
  readonly fetchFn?: typeof fetch | undefined;
}

const EARTH_RADIUS_M = 6_371_000;
const DEFAULT_ROUTING_TIMEOUT_MS = 1_200;

const FALLBACK_SPEED_KMH: Readonly<Record<string, number>> = Object.freeze({
  walk: 4.5,
  two_wheeler: 28,
  car: 30,
});

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Pure WGS84 haversine geodesic distance in integer metres.
 */
export function haversineDistanceMeters(a: GeoCoord, b: GeoCoord): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(Math.min(1, h)), Math.sqrt(Math.max(0, 1 - h)));
  return Math.max(0, Math.round(EARTH_RADIUS_M * c));
}

export function estimateFallbackEtaMinutes(
  distanceMeters: number,
  travelMode?: TravelMode,
): number {
  const speedKmh = FALLBACK_SPEED_KMH[travelMode ?? 'car'] ?? 30;
  const speedMetersPerMin = (speedKmh * 1000) / 60;
  return Math.max(0, Math.round(distanceMeters / speedMetersPerMin));
}

function buildGeodesicFallbacks(
  origin: GeoCoord,
  destinations: readonly GeoCoord[],
  travelMode?: TravelMode,
): RoutingEstimate[] {
  return destinations.map((dest) => {
    const distanceMeters = haversineDistanceMeters(origin, dest);
    return {
      distanceMeters,
      etaMinutes: estimateFallbackEtaMinutes(distanceMeters, travelMode),
      source: 'geodesic' as const,
    };
  });
}

function mapOsrmProfile(travelMode?: TravelMode): string {
  switch (travelMode) {
    case 'walk':
      return 'foot';
    case 'two_wheeler':
      return 'bike';
    default:
      return 'driving';
  }
}

interface OsrmTableResponse {
  readonly code?: unknown;
  readonly distances?: unknown;
  readonly durations?: unknown;
}

/**
 * Optional OSRM/Valhalla routing client with strict timeout and graceful
 * fallback to geodesic metres when `ROUTING_BASE_URL` is unset, unreachable,
 * or times out.
 */
export function createRoutingClient(
  options: CreateRoutingClientOptions = {},
): RoutingClient {
  const baseUrl = options.baseUrl?.trim().replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? DEFAULT_ROUTING_TIMEOUT_MS;
  const fetchImpl = options.fetchFn ?? fetch;

  return {
    async batchDistancesAndEtas(
      origin: GeoCoord,
      destinations: readonly GeoCoord[],
      travelMode?: TravelMode,
    ): Promise<readonly RoutingEstimate[]> {
      if (destinations.length === 0) {
        return [];
      }

      if (!baseUrl) {
        return buildGeodesicFallbacks(origin, destinations, travelMode);
      }

      const profile = mapOsrmProfile(travelMode);
      const coords = [origin, ...destinations]
        .map((p) => `${p.lng},${p.lat}`)
        .join(';');
      const url = `${baseUrl}/table/v1/${profile}/${coords}?sources=0&annotations=duration,distance`;

      try {
        const response = await fetchImpl(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (!response.ok) {
          return buildGeodesicFallbacks(origin, destinations, travelMode);
        }

        const payload = (await response.json()) as OsrmTableResponse;
        const distMatrix = Array.isArray(payload.distances)
          ? payload.distances
          : null;
        const durMatrix = Array.isArray(payload.durations)
          ? payload.durations
          : null;
        const firstDistRow =
          distMatrix && Array.isArray(distMatrix[0]) ? distMatrix[0] : null;
        const firstDurRow =
          durMatrix && Array.isArray(durMatrix[0]) ? durMatrix[0] : null;

        if (!firstDistRow || !firstDurRow) {
          return buildGeodesicFallbacks(origin, destinations, travelMode);
        }

        return destinations.map((dest, idx) => {
          const rawDist = firstDistRow[idx + 1];
          const rawDur = firstDurRow[idx + 1];
          if (
            typeof rawDist === 'number' &&
            Number.isFinite(rawDist) &&
            rawDist >= 0 &&
            typeof rawDur === 'number' &&
            Number.isFinite(rawDur) &&
            rawDur >= 0
          ) {
            return {
              distanceMeters: Math.round(rawDist),
              etaMinutes: Math.max(0, Math.round(rawDur / 60)),
              source: 'routing' as const,
            };
          }
          const distanceMeters = haversineDistanceMeters(origin, dest);
          return {
            distanceMeters,
            etaMinutes: estimateFallbackEtaMinutes(distanceMeters, travelMode),
            source: 'geodesic' as const,
          };
        });
      } catch {
        return buildGeodesicFallbacks(origin, destinations, travelMode);
      }
    },
  };
}
