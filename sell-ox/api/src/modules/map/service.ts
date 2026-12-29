import {
  type ListingType,
  MAX_VIEWPORT_ITEMS,
  MAX_VIEWPORT_PROMOTED_PINS,
  type MapClusterDto,
  type MapPinDto,
  type MapViewportQuery,
  type MapViewportResponse,
  type ModeKey,
  ModeKeySchema,
  resolveListingUnitPricing,
} from '@sellox/contracts';
import {
  type AttrFilterClause,
  MAP_BOUNDARY_ZOOM_THRESHOLD,
  MAP_DISPLAY_PIN_LIMIT,
  MAP_PROMOTED_MAX_RATIO,
  type MapPinRow,
  type MapViewportResult,
  type PrismaClient,
  SAFE_ATTRIBUTE_KEY_REGEX,
  queryMapViewport,
} from '@sellox/db';
import crypto from 'node:crypto';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { RedisLike } from '../../plugins/redis.js';
import {
  type RoutingClient,
  createRoutingClient,
} from './routingClient.js';

export const MAP_TILE_CACHE_TTL_SEC = 25;
export const MAP_TILE_LOCK_TTL_MS = 3_000;
const LOCK_POLL_ATTEMPTS = 3;
const LOCK_POLL_DELAY_MS = 40;

export type MapViewportQueryFn = (
  input: Parameters<typeof queryMapViewport>[0],
  db?: Parameters<typeof queryMapViewport>[1],
) => Promise<MapViewportResult>;

export interface MapServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly routingClient?: RoutingClient | undefined;
  readonly routingBaseUrl?: string | undefined;
  readonly queryViewport?: MapViewportQueryFn | undefined;
  readonly cacheTtlSec?: number | undefined;
  readonly lockTtlMs?: number | undefined;
}

export interface ParsedBbox {
  readonly minLng: number;
  readonly minLat: number;
  readonly maxLng: number;
  readonly maxLat: number;
}

export function parseBbox(raw: string): ParsedBbox {
  const parts = raw.split(',').map((p) => Number(p));
  const [minLng = 0, minLat = 0, maxLng = 0, maxLat = 0] = parts;
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isFinite(n)) ||
    minLng >= maxLng ||
    minLat >= maxLat
  ) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      'bbox must be formatted as minLng,minLat,maxLng,maxLat with min < max',
    );
  }
  return { minLng, minLat, maxLng, maxLat };
}

export function formatShortPriceInr(
  priceInr: number,
  listingType: ListingType,
): string {
  if (listingType === 'GIVEAWAY' || priceInr <= 0) {
    return 'Free';
  }
  if (priceInr >= 10_000_000) {
    const cr = priceInr / 10_000_000;
    return `₹${Number.isInteger(cr) ? cr : cr.toFixed(1).replace(/\.0$/, '')} Cr`;
  }
  if (priceInr >= 100_000) {
    const l = priceInr / 100_000;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1).replace(/\.0$/, '')} L`;
  }
  if (priceInr >= 1_000) {
    const k = priceInr / 1_000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `₹${priceInr}`;
}

export function parseAttributeFilters(
  rawQuery: Readonly<Record<string, unknown>>,
): AttrFilterClause[] {
  const clauses: AttrFilterClause[] = [];
  const ranges = new Map<string, { min?: number; max?: number }>();

  for (const [param, value] of Object.entries(rawQuery)) {
    if (!param.startsWith('attr.') || value === undefined || value === null) {
      continue;
    }

    const rest = param.slice('attr.'.length);
    const isMin = rest.endsWith('.min');
    const isMax = rest.endsWith('.max');
    const key = isMin || isMax ? rest.slice(0, -4) : rest;

    if (!SAFE_ATTRIBUTE_KEY_REGEX.test(key)) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Invalid attribute filter key '${key}': must match /^[a-z0-9_]+$/`,
      );
    }

    const strVal = Array.isArray(value)
      ? value.map(String).join(',')
      : String(value).trim();
    if (strVal.length === 0) {
      continue;
    }

    if (isMin || isMax) {
      const num = Number(strVal);
      if (!Number.isFinite(num)) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `Attribute range bound '${param}' must be a finite number`,
        );
      }
      const existing = ranges.get(key) ?? {};
      if (isMin) {
        existing.min = num;
      } else {
        existing.max = num;
      }
      ranges.set(key, existing);
      continue;
    }

    if (strVal === 'true' || strVal === 'false') {
      clauses.push({ key, kind: 'bool', value: strVal === 'true' });
    } else if (strVal.includes(',')) {
      const values = strVal
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v.length > 0);
      if (values.length > 0) {
        clauses.push({ key, kind: 'enum_in', values });
      }
    } else {
      clauses.push({ key, kind: 'exact', value: strVal });
    }
  }

  for (const [key, range] of ranges.entries()) {
    clauses.push({
      key,
      kind: 'range',
      ...(range.min !== undefined ? { min: range.min } : {}),
      ...(range.max !== undefined ? { max: range.max } : {}),
    });
  }

  return clauses;
}

export function buildMapTileCacheKey(input: {
  readonly bbox: ParsedBbox;
  readonly zoom: number;
  readonly mode: ModeKey;
  readonly category?: string | undefined;
  readonly listingType?: string | undefined;
  readonly priceMin?: number | undefined;
  readonly priceMax?: number | undefined;
  readonly conditions?: readonly string[] | undefined;
  readonly polygon?: string | undefined;
  readonly since?: string | undefined;
  readonly attrFilters: readonly AttrFilterClause[];
  readonly viewerId?: string | null | undefined;
}): string {
  // Exact 4-decimal (~11m) bbox coordinates — no coarse zoom quantization so
  // "Search this area" and zoomed-out pans always reflect the exact viewport.
  const fingerprint = {
    b: [
      input.bbox.minLng.toFixed(4),
      input.bbox.minLat.toFixed(4),
      input.bbox.maxLng.toFixed(4),
      input.bbox.maxLat.toFixed(4),
    ],
    z: input.zoom,
    m: input.mode,
    c: input.category ?? null,
    t: input.listingType ?? null,
    p0: input.priceMin ?? null,
    p1: input.priceMax ?? null,
    cond: input.conditions ? [...input.conditions].sort() : [],
    poly: input.polygon ?? null,
    s: input.since ?? null,
    a: [...input.attrFilters].sort((x, y) => x.key.localeCompare(y.key)),
    v: input.viewerId ?? 'anon',
  };

  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify(fingerprint))
    .digest('hex')
    .slice(0, 24);
  return `map:tile:z${input.zoom}:${input.mode}:${hash}`;
}

export function mapPinRowToDto(
  row: MapPinRow,
  options?: {
    readonly zoom?: number;
    readonly isPromoted?: boolean;
  },
): MapPinDto {
  const zoom = options?.zoom ?? MAP_BOUNDARY_ZOOM_THRESHOLD;
  const isPromoted = options?.isPromoted ?? row.isPromoted;

  const parsedMode = ModeKeySchema.safeParse(row.modeKey);
  const pinModeKey: ModeKey = parsedMode.success ? parsedMode.data : 'all';

  // Simplified boundary polygon ONLY for real_estate + EXACT + zoom >= 14
  const allowBoundary =
    zoom >= MAP_BOUNDARY_ZOOM_THRESHOLD &&
    row.modeKey === 'real_estate' &&
    row.locationPrecision === 'EXACT' &&
    row.boundary !== null;

  const boundary =
    allowBoundary && row.boundary
      ? {
          type: 'Polygon' as const,
          coordinates: row.boundary.coordinates.map((ring) =>
            ring.map(([lng, lat]) => [lng, lat] as [number, number]),
          ),
        }
      : null;

  const resolved = resolveListingUnitPricing({
    categoryKey: row.categoryKey,
    modeKey: row.modeKey,
    listingType: row.listingType,
    priceInr: row.priceInr,
    attributes: row.attributes,
    boundaryAreaCent: row.boundaryAreaCent,
  });
  const shortPrice =
    resolved !== null && resolved.isPrimaryUnitRate
      ? resolved.pinFormatted
      : formatShortPriceInr(row.priceInr, row.listingType);

  return {
    listingId: row.listingId,
    publicCode: row.publicCode,
    publicLocation: {
      lat: row.publicLat,
      lng: row.publicLng,
    },
    locationPrecision: row.locationPrecision,
    priceInr: row.priceInr,
    shortPrice,
    modeKey: pinModeKey,
    categoryKey: row.categoryKey,
    listingType: row.listingType,
    priceVerdict: row.priceVerdict,
    isPromoted,
    isNewSince: row.isNewSince,
    hasBoundary: row.hasBoundary,
    ...(boundary !== null ? { boundary } : {}),
    ...(row.thumbUrl ? { thumbnailUrl: row.thumbUrl } : {}),
    ...(row.title ? { title: row.title } : {}),
  };
}

function enforceBudgetAndPrivacy(
  result: MapViewportResult,
  mode: ModeKey,
  zoom: number,
): MapViewportResponse {
  const clusters: MapClusterDto[] = [...result.clusters]
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_VIEWPORT_ITEMS)
    .map((c) => ({
      clusterId: c.clusterId,
      point: { lat: c.point.lat, lng: c.point.lng },
      count: c.count,
      minPriceInr: c.minPriceInr,
      medianPriceInr: c.medianPriceInr,
      bounds: {
        minLat: c.bounds.minLat,
        minLng: c.bounds.minLng,
        maxLat: c.bounds.maxLat,
        maxLng: c.bounds.maxLng,
      },
      expandZoom: c.expandZoom,
    }));

  const remainingPinBudget = Math.max(0, MAX_VIEWPORT_ITEMS - clusters.length);
  const slicedPins = result.pins.slice(0, remainingPinBudget);

  // Enforce strict <= 15% promoted cap (and max 30 promoted pins per viewport)
  const promotedCap = Math.min(
    MAX_VIEWPORT_PROMOTED_PINS,
    Math.floor(slicedPins.length * MAP_PROMOTED_MAX_RATIO),
  );
  let promotedAssigned = 0;

  const pins: MapPinDto[] = slicedPins.map((pin) => {
    const isPromoted = pin.isPromoted && promotedAssigned < promotedCap;
    if (isPromoted) {
      promotedAssigned += 1;
    }
    return mapPinRowToDto(pin, { zoom, isPromoted });
  });

  return {
    mode,
    zoom,
    totalInViewport: result.totalInViewport,
    clusters,
    pins,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class MapService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly routingClient: RoutingClient;
  private readonly queryViewport: MapViewportQueryFn;
  private readonly cacheTtlSec: number;
  private readonly lockTtlMs: number;

  constructor(deps: MapServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.routingClient =
      deps.routingClient ??
      createRoutingClient({ baseUrl: deps.routingBaseUrl });
    this.queryViewport = deps.queryViewport ?? queryMapViewport;
    this.cacheTtlSec = deps.cacheTtlSec ?? MAP_TILE_CACHE_TTL_SEC;
    this.lockTtlMs = deps.lockTtlMs ?? MAP_TILE_LOCK_TTL_MS;
  }

  public async getViewportListings(
    query: MapViewportQuery,
    rawQuery: Readonly<Record<string, unknown>>,
    viewerId?: string | null,
  ): Promise<MapViewportResponse> {
    const bbox = parseBbox(query.bbox);
    const attrFilters = parseAttributeFilters(rawQuery);
    const conditions =
      query.condition === undefined
        ? undefined
        : Array.isArray(query.condition)
          ? query.condition
          : [query.condition];

    const cacheKey = buildMapTileCacheKey({
      bbox,
      zoom: query.zoom,
      mode: query.mode,
      category: query.category,
      listingType: query.listingType,
      priceMin: query.priceMin,
      priceMax: query.priceMax,
      conditions,
      polygon: query.polygon,
      since: query.since,
      attrFilters,
      viewerId,
    });

    const lockKey = `lock:${cacheKey}`;
    let payload: MapViewportResponse | null = null;

    // 1. Fast Redis tile cache lookup
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      try {
        payload = JSON.parse(cached) as MapViewportResponse;
      } catch {
        payload = null;
      }
    }

    // 2. Single-flight stampede guard (`SET NX PX 3000`) on cache miss
    if (!payload) {
      const acquired = await this.redis.set(
        lockKey,
        '1',
        'PX',
        this.lockTtlMs,
        'NX',
      );

      if (acquired === 'OK') {
        try {
          const result = await this.queryViewport(
            {
              minLng: bbox.minLng,
              minLat: bbox.minLat,
              maxLng: bbox.maxLng,
              maxLat: bbox.maxLat,
              zoom: query.zoom,
              modeKey: query.mode,
              categoryKey: query.category,
              listingType: query.listingType,
              priceMin: query.priceMin,
              priceMax: query.priceMax,
              conditions,
              polygonGeoJson: query.polygon,
              since: query.since,
              attrFilters,
              viewerId: viewerId ?? null,
              limit: MAP_DISPLAY_PIN_LIMIT,
            },
            this.prisma,
          );
          payload = enforceBudgetAndPrivacy(result, query.mode, query.zoom);
          await this.redis.set(
            cacheKey,
            JSON.stringify(payload),
            'EX',
            this.cacheTtlSec,
          );
        } finally {
          await this.redis.del(lockKey);
        }
      } else {
        // Another request is populating the tile; poll briefly before falling through
        for (let i = 0; i < LOCK_POLL_ATTEMPTS; i += 1) {
          await sleep(LOCK_POLL_DELAY_MS);
          const retryCached = await this.redis.get(cacheKey);
          if (retryCached) {
            try {
              payload = JSON.parse(retryCached) as MapViewportResponse;
              break;
            } catch {
              payload = null;
            }
          }
        }

        if (!payload) {
          const result = await this.queryViewport(
            {
              minLng: bbox.minLng,
              minLat: bbox.minLat,
              maxLng: bbox.maxLng,
              maxLat: bbox.maxLat,
              zoom: query.zoom,
              modeKey: query.mode,
              categoryKey: query.category,
              listingType: query.listingType,
              priceMin: query.priceMin,
              priceMax: query.priceMax,
              conditions,
              polygonGeoJson: query.polygon,
              since: query.since,
              attrFilters,
              viewerId: viewerId ?? null,
              limit: MAP_DISPLAY_PIN_LIMIT,
            },
            this.prisma,
          );
          payload = enforceBudgetAndPrivacy(result, query.mode, query.zoom);
        }
      }
    }

    // 3. Exclude per-user hidden listings (e.g. listings the viewer reported)
    // Applied after tile cache lookup so newly reported ads disappear immediately.
    if (
      viewerId &&
      payload.pins.length > 0 &&
      typeof this.prisma.hiddenListing?.findMany === 'function'
    ) {
      const hiddenRows = await this.prisma.hiddenListing.findMany({
        where: { userId: viewerId },
        select: { listingId: true },
      });
      if (hiddenRows.length > 0) {
        const hiddenSet = new Set(hiddenRows.map((r) => r.listingId));
        const filteredPins = payload.pins.filter(
          (pin) => !hiddenSet.has(pin.listingId),
        );
        const removedCount = payload.pins.length - filteredPins.length;
        if (removedCount > 0) {
          payload = {
            ...payload,
            totalInViewport: Math.max(0, payload.totalInViewport - removedCount),
            pins: filteredPins,
          };
        }
      }
    }

    // 4. Optional routing ETA batching (applied outside shared tile cache)
    if (
      query.travelOriginLat !== undefined &&
      query.travelOriginLng !== undefined &&
      payload.pins.length > 0
    ) {
      const origin = {
        lat: query.travelOriginLat,
        lng: query.travelOriginLng,
      };
      const destinations = payload.pins.map((p) => p.publicLocation);
      const estimates = await this.routingClient.batchDistancesAndEtas(
        origin,
        destinations,
        query.travelMode,
      );

      return {
        ...payload,
        pins: payload.pins.map((pin, idx) => {
          const est = estimates[idx];
          if (!est) {
            return pin;
          }
          return {
            ...pin,
            distanceMeters: est.distanceMeters,
            etaMinutes: est.etaMinutes,
          };
        }),
      };
    }

    return payload;
  }
}

