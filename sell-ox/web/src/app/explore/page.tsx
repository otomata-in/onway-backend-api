'use client';

import {
  MODE_KEYS,
  type CategoryNodeDto,
  type GeoBoundsDto,
  type GeoPoint,
  type GeoPolygon,
  type HeatmapCellDto,
  type HeatmapResponse,
  type ListingCardDto,
  type MapClusterDto,
  type MapPinDto,
  type MapViewportResponse,
  type ModeKey,
  type NlSearchParseResponse,
  type ParsedSearchChip,
  type SafeMeetSpotDto,
  type SafeMeetSpotsResponse,
  type SearchAttributesMap,
  type SearchListingsResponse,
  type SortOrder,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatCompactInr,
  formatInr,
  readCompareIds,
  subscribeCompareIds,
  toggleCompareId,
} from '../../lib/consumerApi';
import {
  MULTI_CITY_HUBS,
  resolveCityHub,
  resolveModeKey,
  type WebCityKey,
} from '../../lib/webApiClient';

// ============================================================================
// Pure Web Mercator (EPSG:3857) Slippy-Tile & Viewport Math (`z = 5..16`)
// Zero external API keys — standard 256×256 OpenStreetMap tiles
// ============================================================================

export const OSM_TILE_SIZE = 256;
export const MIN_EXPLORE_ZOOM = 5;
export const MAX_EXPLORE_ZOOM = 16;
export const AUTO_SEARCH_IDLE_MS = 1500;
export const PLOT_BOUNDARY_MIN_ZOOM = 14;

export type DistanceScope = 'viewport' | 'radius' | 'india';

const DISTANCE_RADIUS_STEPS = [2, 5, 10, 25, 50, 100] as const;
const INDIA_CENTER: GeoPoint = { lat: 22.5, lng: 79.0 };

export interface OsmTileDescriptor {
  readonly key: string;
  readonly z: number;
  readonly x: number;
  readonly y: number;
  readonly url: string;
  readonly leftPx: number;
  readonly topPx: number;
}

export function clampExploreZoom(zoom: number): number {
  return Math.min(
    MAX_EXPLORE_ZOOM,
    Math.max(MIN_EXPLORE_ZOOM, Math.round(zoom)),
  );
}

export function lngLatToWorldPx(
  lng: number,
  lat: number,
  zoom: number,
): { readonly x: number; readonly y: number } {
  const worldSize = OSM_TILE_SIZE * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * worldSize;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const y =
    (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) *
    worldSize;
  return { x, y };
}

export function worldPxToLngLat(
  x: number,
  y: number,
  zoom: number,
): GeoPoint {
  const worldSize = OSM_TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / worldSize) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / worldSize;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return {
    lat: Math.max(-85, Math.min(85, lat)),
    lng: Math.max(-180, Math.min(180, lng)),
  };
}

export function computeViewportBounds(
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
): GeoBoundsDto {
  const centerPx = lngLatToWorldPx(center.lng, center.lat, zoom);
  const nw = worldPxToLngLat(
    centerPx.x - widthPx / 2,
    centerPx.y - heightPx / 2,
    zoom,
  );
  const se = worldPxToLngLat(
    centerPx.x + widthPx / 2,
    centerPx.y + heightPx / 2,
    zoom,
  );
  return {
    minLat: Math.min(se.lat, nw.lat),
    maxLat: Math.max(se.lat, nw.lat),
    minLng: Math.min(nw.lng, se.lng),
    maxLng: Math.max(nw.lng, se.lng),
  };
}

export function computeVisibleOsmTiles(
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
): readonly OsmTileDescriptor[] {
  const z = clampExploreZoom(zoom);
  const numTiles = Math.pow(2, z);
  const centerPx = lngLatToWorldPx(center.lng, center.lat, z);
  const topLeftX = centerPx.x - widthPx / 2;
  const topLeftY = centerPx.y - heightPx / 2;

  const minTileX = Math.floor(topLeftX / OSM_TILE_SIZE);
  const maxTileX = Math.floor((topLeftX + widthPx) / OSM_TILE_SIZE);
  const minTileY = Math.floor(topLeftY / OSM_TILE_SIZE);
  const maxTileY = Math.floor((topLeftY + heightPx) / OSM_TILE_SIZE);

  const tiles: OsmTileDescriptor[] = [];
  for (let ty = minTileY; ty <= maxTileY; ty += 1) {
    if (ty < 0 || ty >= numTiles) {
      continue;
    }
    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      const wrappedX = ((tx % numTiles) + numTiles) % numTiles;
      tiles.push({
        key: `${z}-${tx}-${ty}`,
        z,
        x: wrappedX,
        y: ty,
        url: `https://tile.openstreetmap.org/${z}/${wrappedX}/${ty}.png`,
        leftPx: Math.round(tx * OSM_TILE_SIZE - topLeftX),
        topPx: Math.round(ty * OSM_TILE_SIZE - topLeftY),
      });
    }
  }
  return tiles;
}

export function projectGeoToViewport(
  point: GeoPoint,
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
): { readonly x: number; readonly y: number } {
  const centerPx = lngLatToWorldPx(center.lng, center.lat, zoom);
  const ptPx = lngLatToWorldPx(point.lng, point.lat, zoom);
  return {
    x: ptPx.x - (centerPx.x - widthPx / 2),
    y: ptPx.y - (centerPx.y - heightPx / 2),
  };
}

export function projectPolygonToSvgPoints(
  polygon: GeoPolygon,
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
): string {
  const outerRing = polygon.coordinates[0] ?? [];
  return outerRing
    .map(([lng, lat]) => {
      const pt = projectGeoToViewport(
        { lat, lng },
        center,
        zoom,
        widthPx,
        heightPx,
      );
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');
}

export function computePinScaleForZoom(zoom: number): number {
  if (zoom <= 9) return 0.74;
  if (zoom === 10) return 0.8;
  if (zoom === 11) return 0.85;
  if (zoom === 12) return 0.89;
  if (zoom === 13) return 0.93;
  return 1.0;
}

export function metersPerPixelAtLat(lat: number, zoom: number): number {
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  return (156543.03392 * cosLat) / Math.pow(2, zoom);
}

export function computeZoomForRadiusKm(
  lat: number,
  radiusKm: number,
  widthPx: number,
  heightPx: number,
): number {
  const minDim = Math.max(240, Math.min(widthPx, heightPx));
  const diameterMeters = Math.max(200, radiusKm * 2000);
  const targetMetersPerPx = diameterMeters / (minDim * 0.72);
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const exactZoom = Math.log2((156543.03392 * cosLat) / targetMetersPerPx);
  return clampExploreZoom(Math.floor(exactZoom));
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function computePolygonCentroidAndArea(
  polygon: GeoPolygon,
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
): {
  readonly centroidX: number;
  readonly centroidY: number;
  readonly areaSqM: number;
  readonly areaLabel: string;
} | null {
  const outerRing = polygon.coordinates[0] ?? [];
  if (outerRing.length < 3) {
    return null;
  }
  let sumX = 0;
  let sumY = 0;
  let sumLat = 0;
  const ringLen =
    outerRing.length > 3 &&
    outerRing[0]![0] === outerRing[outerRing.length - 1]![0] &&
    outerRing[0]![1] === outerRing[outerRing.length - 1]![1]
      ? outerRing.length - 1
      : outerRing.length;

  for (let i = 0; i < ringLen; i += 1) {
    const [lng, lat] = outerRing[i]!;
    const pt = projectGeoToViewport(
      { lat, lng },
      center,
      zoom,
      widthPx,
      heightPx,
    );
    sumX += pt.x;
    sumY += pt.y;
    sumLat += lat;
  }
  const avgLat = sumLat / ringLen;
  const metersPerDegLat = 111132.92;
  const metersPerDegLng = 111319.49 * Math.cos((avgLat * Math.PI) / 180);

  let shoelace = 0;
  for (let i = 0; i < ringLen; i += 1) {
    const [lng1, lat1] = outerRing[i]!;
    const [lng2, lat2] = outerRing[(i + 1) % ringLen]!;
    const x1 = lng1 * metersPerDegLng;
    const y1 = lat1 * metersPerDegLat;
    const x2 = lng2 * metersPerDegLng;
    const y2 = lat2 * metersPerDegLat;
    shoelace += x1 * y2 - x2 * y1;
  }
  const areaSqM = Math.abs(shoelace) * 0.5;
  let areaLabel: string;
  if (areaSqM >= 4046.86) {
    areaLabel = `${(areaSqM / 4046.86).toFixed(2)} acres`;
  } else if (areaSqM >= 40.4686) {
    areaLabel = `${(areaSqM / 40.4686).toFixed(1)} cents`;
  } else {
    areaLabel = `${Math.max(1, Math.round(areaSqM * 10.7639)).toLocaleString('en-IN')} sq.ft`;
  }

  return {
    centroidX: sumX / ringLen,
    centroidY: sumY / ringLen,
    areaSqM,
    areaLabel,
  };
}

export interface LaidOutMapPin {
  readonly pin: MapPinDto;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly displaced: boolean;
}

export function layoutMapPinsForZoom(
  pins: readonly MapPinDto[],
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
  selectedPinId: string | null = null,
): readonly LaidOutMapPin[] {
  const scale = computePinScaleForZoom(zoom);
  const pad = 4;

  const projected = pins
    .map((pin, idx) => {
      const pos = projectGeoToViewport(
        pin.publicLocation,
        center,
        zoom,
        widthPx,
        heightPx,
      );
      return { pin, idx, anchorX: pos.x, anchorY: pos.y };
    })
    .filter(
      (item) =>
        item.anchorX >= -80 &&
        item.anchorX <= widthPx + 80 &&
        item.anchorY >= -60 &&
        item.anchorY <= heightPx + 60,
    );

  // Place selected and promoted pins first so they stay closest to their exact anchor
  projected.sort((a, b) => {
    const aSel = a.pin.listingId === selectedPinId ? 1 : 0;
    const bSel = b.pin.listingId === selectedPinId ? 1 : 0;
    if (aSel !== bSel) return bSel - aSel;
    const aProm = a.pin.isPromoted ? 1 : 0;
    const bProm = b.pin.isPromoted ? 1 : 0;
    if (aProm !== bProm) return bProm - aProm;
    return a.idx - b.idx;
  });

  const placedRects: {
    left: number;
    right: number;
    top: number;
    bottom: number;
  }[] = [];

  const collides = (cx: number, cy: number, w: number, h: number): boolean => {
    const left = cx - w / 2 - pad;
    const right = cx + w / 2 + pad;
    const top = cy - h / 2 - pad;
    const bottom = cy + h / 2 + pad;
    for (const r of placedRects) {
      if (left < r.right && right > r.left && top < r.bottom && bottom > r.top) {
        return true;
      }
    }
    return false;
  };

  const results: LaidOutMapPin[] = [];

  for (const item of projected) {
    const labelText = `${item.pin.isPromoted ? '★ ' : ''}${
      item.pin.shortPrice || formatCompactInr(item.pin.priceInr)
    }`;
    const width = Math.max(54, Math.min(132, labelText.length * 7.6 + 22)) * scale;
    const height = 28 * scale;

    const naturalX = item.anchorX;
    const naturalY = item.anchorY - height / 2 - 5;

    let labelX = naturalX;
    let labelY = naturalY;

    if (collides(naturalX, naturalY, width, height)) {
      let found = false;
      const maxSteps = 54;
      for (let step = 1; step <= maxSteps; step += 1) {
        const angle = step * 0.58;
        const radius = (14 + step * 5.2) * scale;
        const candX = naturalX + Math.cos(angle) * radius;
        const candY = naturalY + Math.sin(angle) * radius;
        if (
          candX < width / 2 + 8 ||
          candX > widthPx - width / 2 - 8 ||
          candY < height / 2 + 8 ||
          candY > heightPx - height / 2 - 8
        ) {
          continue;
        }
        if (!collides(candX, candY, width, height)) {
          labelX = candX;
          labelY = candY;
          found = true;
          break;
        }
      }
      if (!found) {
        // Fallback deterministic spiral offset
        const angle = results.length * 0.9;
        const radius = 26 * scale;
        labelX = Math.max(
          width / 2 + 8,
          Math.min(widthPx - width / 2 - 8, naturalX + Math.cos(angle) * radius),
        );
        labelY = Math.max(
          height / 2 + 8,
          Math.min(heightPx - height / 2 - 8, naturalY + Math.sin(angle) * radius),
        );
      }
    }

    placedRects.push({
      left: labelX - width / 2,
      right: labelX + width / 2,
      top: labelY - height / 2,
      bottom: labelY + height / 2,
    });

    const displaced = Math.hypot(labelX - naturalX, labelY - naturalY) > 6;

    results.push({
      pin: item.pin,
      anchorX: item.anchorX,
      anchorY: item.anchorY,
      labelX,
      labelY,
      width,
      height,
      scale,
      displaced,
    });
  }

  return results;
}

const EXPLORE_SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly label: string;
}[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'nearest', label: 'Nearest First' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
];

function serializeAttributeQueryParams(
  attrs: SearchAttributesMap,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(attrs)) {
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      out[`attr.${k}`] = String(val);
    } else if (Array.isArray(val)) {
      out[`attr.${k}`] = val.join(',');
    } else if (val && typeof val === 'object') {
      if (val.min !== undefined) {
        out[`attr.${k}_min`] = String(val.min);
      }
      if (val.max !== undefined) {
        out[`attr.${k}_max`] = String(val.max);
      }
    }
  }
  return out;
}

export default function ExploreMapPage() {
  const defaultHub = MULTI_CITY_HUBS[0]!;

  // Filter & NL Search State
  const [activeCity, setActiveCity] = useState<WebCityKey>(defaultHub.key);
  const [activeMode, setActiveMode] = useState<ModeKey>('all');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(
    null,
  );
  const [categoriesByMode, setCategoriesByMode] = useState<
    Partial<Record<ModeKey, readonly CategoryNodeDto[]>>
  >({});
  const [loadingCategories, setLoadingCategories] = useState<boolean>(false);

  // Opt-In Distance Filter State (default: 'viewport' = Off / Free map browsing)
  const [distanceScope, setDistanceScope] = useState<DistanceScope>('viewport');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [distanceAnchor, setDistanceAnchor] = useState<GeoPoint | null>(null);

  const [nlInput, setNlInput] = useState<string>('');
  const [keywordQuery, setKeywordQuery] = useState<string>('');
  const [sort, setSort] = useState<SortOrder>('newest');
  const [minPriceStr, setMinPriceStr] = useState<string>('');
  const [maxPriceStr, setMaxPriceStr] = useState<string>('');
  const [parsedAttributes, setParsedAttributes] = useState<SearchAttributesMap>({});
  const [parsedChips, setParsedChips] = useState<readonly ParsedSearchChip[]>([]);
  const [parseMeta, setParseMeta] = useState<{
    readonly confidence: number;
    readonly source: string;
    readonly explanations: readonly string[];
  } | null>(null);
  const [parsingNl, setParsingNl] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Slippy Map Viewport State (live camera vs committed query viewport)
  const [center, setCenter] = useState<GeoPoint>(defaultHub.locality.center);
  const [zoom, setZoom] = useState<number>(13);
  const [viewportSize, setViewportSize] = useState<{
    readonly width: number;
    readonly height: number;
  }>({ width: 820, height: 520 });
  const [committedViewport, setCommittedViewport] = useState<{
    readonly center: GeoPoint;
    readonly zoom: number;
    readonly width: number;
    readonly height: number;
  }>({
    center: defaultHub.locality.center,
    zoom: 13,
    width: 820,
    height: 520,
  });
  const [pendingIdleSearch, setPendingIdleSearch] = useState<boolean>(false);
  const [tooManyDismissed, setTooManyDismissed] = useState<boolean>(false);
  const [hoveredPolygonId, setHoveredPolygonId] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestViewportRef = useRef({ center, zoom, viewportSize });
  latestViewportRef.current = { center, zoom, viewportSize };

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    startCenter: GeoPoint;
    moved: boolean;
  } | null>(null);

  const cancelIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    setPendingIdleSearch(false);
  }, []);

  const commitViewportNow = useCallback(
    (overrideCenter?: GeoPoint, overrideZoom?: number) => {
      cancelIdleTimer();
      setTooManyDismissed(false);
      const latest = latestViewportRef.current;
      setCommittedViewport({
        center: overrideCenter ?? latest.center,
        zoom: overrideZoom ?? latest.zoom,
        width: latest.viewportSize.width,
        height: latest.viewportSize.height,
      });
    },
    [cancelIdleTimer],
  );

  const scheduleIdleSearch = useCallback(() => {
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
    }
    setPendingIdleSearch(true);
    idleTimerRef.current = setTimeout(() => {
      idleTimerRef.current = null;
      setPendingIdleSearch(false);
      setTooManyDismissed(false);
      const latest = latestViewportRef.current;
      setCommittedViewport({
        center: latest.center,
        zoom: latest.zoom,
        width: latest.viewportSize.width,
        height: latest.viewportSize.height,
      });
    }, AUTO_SEARCH_IDLE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  // Map Layers & Results State
  const [pins, setPins] = useState<readonly MapPinDto[]>([]);
  const [clusters, setClusters] = useState<readonly MapClusterDto[]>([]);
  const [totalInViewport, setTotalInViewport] = useState<number>(0);
  const [listItems, setListItems] = useState<readonly ListingCardDto[]>([]);
  const [loadingViewport, setLoadingViewport] = useState<boolean>(false);
  const [apiOfflineFallback, setApiOfflineFallback] = useState<boolean>(false);

  // Optional Overlays
  const [showSafeSpots, setShowSafeSpots] = useState<boolean>(false);
  const [safeSpots, setSafeSpots] = useState<readonly SafeMeetSpotDto[]>([]);
  const [selectedSafeSpot, setSelectedSafeSpot] =
    useState<SafeMeetSpotDto | null>(null);

  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [heatmapCells, setHeatmapCells] = useState<readonly HeatmapCellDto[]>(
    [],
  );
  const [heatmapKThreshold, setHeatmapKThreshold] = useState<number>(5);

  // Selected Pin & Compare State
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const activeTheme = MODE_THEMES[activeMode] ?? MODE_THEMES.all;

  // Initialize from URL query parameters on mount
  useEffect(() => {
    setCompareIds(readCompareIds());
    const unsub = subscribeCompareIds(() => setCompareIds(readCompareIds()));

    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const urlMode = sp.get('mode');
      if (urlMode) {
        setActiveMode(resolveModeKey(urlMode));
      }
      const urlCategory = sp.get('category');
      if (urlCategory) {
        setSelectedCategoryKey(urlCategory);
      }
      const urlCity = sp.get('city');
      if (urlCity && MULTI_CITY_HUBS.some((h) => h.key === urlCity)) {
        const hub = resolveCityHub(urlCity);
        setActiveCity(hub.key);
        setCenter(hub.locality.center);
        setCommittedViewport((prev) => ({
          ...prev,
          center: hub.locality.center,
        }));
      } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const gpsPoint: GeoPoint = {
              lat: Number(pos.coords.latitude.toFixed(6)),
              lng: Number(pos.coords.longitude.toFixed(6)),
            };
            setUserLocation(gpsPoint);
            setCenter(gpsPoint);
            setCommittedViewport((prev) => ({ ...prev, center: gpsPoint }));
          },
          () => {
            // Keep default city hub when browser geolocation is declined.
          },
          { enableHighAccuracy: true, timeout: 5000 },
        );
      }
      const urlQ = sp.get('q');
      if (urlQ) {
        setNlInput(urlQ);
        setKeywordQuery(urlQ);
      }
      const urlSort = sp.get('sort');
      if (
        urlSort &&
        EXPLORE_SORT_OPTIONS.some((opt) => opt.value === urlSort)
      ) {
        setSort(urlSort as SortOrder);
      }
      const urlMin = sp.get('minPrice');
      if (urlMin) {
        setMinPriceStr(urlMin);
      }
      const urlMax = sp.get('maxPrice');
      if (urlMax) {
        setMaxPriceStr(urlMax);
      }
    }

    return () => {
      unsub();
    };
  }, []);

  // Measure actual container size dynamically
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width >= 240 && rect.height >= 240) {
        const nextWidth = Math.round(rect.width);
        const nextHeight = Math.round(rect.height);
        setViewportSize({ width: nextWidth, height: nextHeight });
        setCommittedViewport((prev) =>
          prev.width === nextWidth && prev.height === nextHeight
            ? prev
            : { ...prev, width: nextWidth, height: nextHeight },
        );
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const minPriceNum = useMemo(() => {
    const n = Number(minPriceStr);
    return minPriceStr.trim() !== '' && Number.isFinite(n) && n >= 0
      ? Math.floor(n)
      : undefined;
  }, [minPriceStr]);

  const maxPriceNum = useMemo(() => {
    const n = Number(maxPriceStr);
    return maxPriceStr.trim() !== '' && Number.isFinite(n) && n >= 0
      ? Math.floor(n)
      : undefined;
  }, [maxPriceStr]);

  // Dynamically fetch sub-categories when a specific mode is selected
  useEffect(() => {
    if (activeMode === 'all') {
      return;
    }
    if (categoriesByMode[activeMode]) {
      return;
    }
    let cancelled = false;
    const loadCategories = async () => {
      setLoadingCategories(true);
      try {
        const cats = await apiFetch<CategoryNodeDto[]>('/v1/categories', {
          auth: false,
          query: { mode: activeMode },
        });
        if (!cancelled) {
          const enabled = Array.isArray(cats)
            ? cats.filter((c) => c.enabled)
            : [];
          setCategoriesByMode((prev) => ({ ...prev, [activeMode]: enabled }));
        }
      } catch {
        if (!cancelled) {
          setCategoriesByMode((prev) => ({ ...prev, [activeMode]: [] }));
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      }
    };
    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [activeMode, categoriesByMode]);

  const activeModeCategories = useMemo(
    () => (activeMode === 'all' ? [] : categoriesByMode[activeMode] ?? []),
    [activeMode, categoriesByMode],
  );

  const committedBounds = useMemo(
    () =>
      computeViewportBounds(
        committedViewport.center,
        committedViewport.zoom,
        committedViewport.width,
        committedViewport.height,
      ),
    [committedViewport],
  );

  const committedBboxParam = useMemo(
    () =>
      `${committedBounds.minLng.toFixed(5)},${committedBounds.minLat.toFixed(5)},${committedBounds.maxLng.toFixed(5)},${committedBounds.maxLat.toFixed(5)}`,
    [committedBounds],
  );

  const tiles = useMemo(
    () =>
      computeVisibleOsmTiles(
        center,
        zoom,
        viewportSize.width,
        viewportSize.height,
      ),
    [center, zoom, viewportSize.height, viewportSize.width],
  );

  // Fetch viewport pins/clusters + synchronized search list whenever committedViewport or filters change
  useEffect(() => {
    let cancelled = false;
    const validPriceRange =
      minPriceNum === undefined ||
      maxPriceNum === undefined ||
      minPriceNum <= maxPriceNum;
    if (!validPriceRange) {
      return () => {
        cancelled = true;
      };
    }

    const runFetch = async () => {
      setLoadingViewport(true);
      const attrQuery = serializeAttributeQueryParams(parsedAttributes);
      const radiusFilter =
        distanceScope === 'radius' && distanceAnchor
          ? {
              lat: distanceAnchor.lat,
              lng: distanceAnchor.lng,
              radiusKm,
            }
          : undefined;

      try {
        const [mapRes, searchRes] = await Promise.all([
          apiFetch<MapViewportResponse>('/v1/map/listings', {
            auth: false,
            query: {
              bbox: committedBboxParam,
              minLat: Number(committedBounds.minLat.toFixed(5)),
              minLng: Number(committedBounds.minLng.toFixed(5)),
              maxLat: Number(committedBounds.maxLat.toFixed(5)),
              maxLng: Number(committedBounds.maxLng.toFixed(5)),
              zoom: committedViewport.zoom,
              mode: activeMode,
              ...(selectedCategoryKey ? { category: selectedCategoryKey } : {}),
              ...(minPriceNum !== undefined ? { priceMin: minPriceNum } : {}),
              ...(maxPriceNum !== undefined ? { priceMax: maxPriceNum } : {}),
              ...attrQuery,
            },
          }),
          fetchSearchList({
            bboxParam: committedBboxParam,
            center: committedViewport.center,
            activeMode,
            categoryKey: selectedCategoryKey,
            keywordQuery,
            sort,
            minPriceNum,
            maxPriceNum,
            attrQuery,
            radiusFilter,
          }),
        ]);

        if (!cancelled) {
          setPins(mapRes.pins);
          setClusters(mapRes.clusters);
          setTotalInViewport(mapRes.totalInViewport);
          setListItems(searchRes);
          setApiOfflineFallback(false);
        }
      } catch {
        if (!cancelled) {
          setPins([]);
          setClusters([]);
          setTotalInViewport(0);
          setListItems([]);
          setApiOfflineFallback(true);
        }
      } finally {
        if (!cancelled) {
          setLoadingViewport(false);
        }
      }
    };

    void runFetch();

    return () => {
      cancelled = true;
    };
  }, [
    activeMode,
    committedBboxParam,
    committedBounds,
    committedViewport,
    distanceAnchor,
    distanceScope,
    keywordQuery,
    maxPriceNum,
    minPriceNum,
    parsedAttributes,
    radiusKm,
    selectedCategoryKey,
    sort,
  ]);

  // Fetch optional SafeMeetSpots overlay
  useEffect(() => {
    let cancelled = false;
    if (!showSafeSpots) {
      setSafeSpots([]);
      setSelectedSafeSpot(null);
      return () => {
        cancelled = true;
      };
    }

    const loadSpots = async () => {
      try {
        const res = await apiFetch<SafeMeetSpotsResponse>(
          '/v1/safe-meet-spots',
          {
            auth: false,
            query: {
              lat: Number(committedViewport.center.lat.toFixed(5)),
              lng: Number(committedViewport.center.lng.toFixed(5)),
              radiusKm: 15,
              limit: 25,
            },
          },
        );
        if (!cancelled) {
          setSafeSpots(res.items);
        }
      } catch {
        if (!cancelled) {
          setSafeSpots([]);
        }
      }
    };

    void loadSpots();
    return () => {
      cancelled = true;
    };
  }, [committedViewport.center.lat, committedViewport.center.lng, showSafeSpots]);

  // Fetch optional k-Anonymous Fair-Price Heatmap overlay
  useEffect(() => {
    let cancelled = false;
    if (!showHeatmap) {
      setHeatmapCells([]);
      return () => {
        cancelled = true;
      };
    }

    const loadHeatmap = async () => {
      try {
        const res = await apiFetch<HeatmapResponse>('/v1/map/heatmap', {
          auth: false,
          query: {
            bbox: committedBboxParam,
            ...(activeMode !== 'all' ? { modeKey: activeMode } : {}),
            metric: 'MEDIAN_PRICE',
            resolution: committedViewport.zoom >= 14 ? 9 : 8,
          },
        });
        if (!cancelled) {
          setHeatmapCells(res.cells);
          setHeatmapKThreshold(res.kThreshold);
        }
      } catch {
        if (!cancelled) {
          setHeatmapCells([]);
        }
      }
    };

    void loadHeatmap();
    return () => {
      cancelled = true;
    };
  }, [activeMode, committedBboxParam, committedViewport.zoom, showHeatmap]);

  const handleSelectCityHub = (cityKey: WebCityKey) => {
    const hub = resolveCityHub(cityKey);
    setActiveCity(hub.key);
    setDistanceScope('viewport');
    setDistanceAnchor(null);
    setCenter(hub.locality.center);
    setZoom(13);
    setSelectedPinId(null);
    commitViewportNow(hub.locality.center, 13);
  };

  const handleDistanceSelection = (value: string) => {
    setSelectedPinId(null);
    if (value === 'viewport') {
      setDistanceScope('viewport');
      setDistanceAnchor(null);
      commitViewportNow();
      return;
    }
    if (value === 'india') {
      setDistanceScope('india');
      setDistanceAnchor(null);
      setCenter(INDIA_CENTER);
      setZoom(MIN_EXPLORE_ZOOM);
      commitViewportNow(INDIA_CENTER, MIN_EXPLORE_ZOOM);
      return;
    }
    const km = Number(value);
    if (!Number.isFinite(km) || km <= 0) {
      return;
    }
    const anchor = userLocation ?? center;
    const fitZoom = computeZoomForRadiusKm(
      anchor.lat,
      km,
      viewportSize.width,
      viewportSize.height,
    );
    setDistanceScope('radius');
    setRadiusKm(km);
    setDistanceAnchor(anchor);
    setCenter(anchor);
    setZoom(fitZoom);
    commitViewportNow(anchor, fitZoom);
  };

  const handleWidenRadius = () => {
    const currentIndex = DISTANCE_RADIUS_STEPS.findIndex(
      (step) => step > radiusKm,
    );
    if (currentIndex === -1) {
      handleDistanceSelection('india');
      return;
    }
    handleDistanceSelection(String(DISTANCE_RADIUS_STEPS[currentIndex]));
  };

  const handleParseNaturalLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    setParseError(null);
    const trimmed = nlInput.trim();
    if (trimmed.length === 0) {
      setKeywordQuery('');
      setParsedChips([]);
      setParsedAttributes({});
      setParseMeta(null);
      return;
    }
    if (trimmed.length < 2) {
      setKeywordQuery(trimmed);
      return;
    }

    setParsingNl(true);
    try {
      const parsedRes = await apiFetch<NlSearchParseResponse>(
        '/v1/search/parse',
        {
          method: 'POST',
          auth: false,
          body: {
            query: trimmed,
            ...(activeMode !== 'all' ? { modeHint: activeMode } : {}),
            lat: center.lat,
            lng: center.lng,
          },
        },
      );

      setParsedChips(parsedRes.chips);
      setParseMeta({
        confidence: parsedRes.confidence,
        source: parsedRes.parserSource,
        explanations: parsedRes.explanations,
      });

      const pf = parsedRes.parsed;
      if (pf.mode) {
        setActiveMode(pf.mode);
      }
      if (pf.priceMin !== undefined && pf.priceMin !== null) {
        setMinPriceStr(String(pf.priceMin));
      }
      if (pf.priceMax !== undefined && pf.priceMax !== null) {
        setMaxPriceStr(String(pf.priceMax));
      }
      if (pf.attributes && Object.keys(pf.attributes).length > 0) {
        setParsedAttributes(pf.attributes);
      } else {
        setParsedAttributes({});
      }
      if (pf.location) {
        const loc = { lat: pf.location.lat, lng: pf.location.lng };
        setCenter(loc);
        setZoom(13);
        commitViewportNow(loc, 13);
      }
      setKeywordQuery(pf.remainingTextQuery || trimmed);
    } catch (err) {
      setKeywordQuery(trimmed);
      setParseError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Live AI parser unavailable — searching by keyword in viewport.',
      );
    } finally {
      setParsingNl(false);
    }
  };

  const handleRemoveChip = (chip: ParsedSearchChip) => {
    setParsedChips((prev) => prev.filter((c) => c.key !== chip.key));
    if (chip.kind === 'mode') {
      setActiveMode('all');
    } else if (chip.kind === 'price') {
      setMinPriceStr('');
      setMaxPriceStr('');
    } else if (chip.kind === 'keyword') {
      setKeywordQuery('');
    } else if (chip.kind === 'attribute') {
      setParsedAttributes((prev) => {
        const next = { ...prev };
        const rawKey = chip.key.replace(/^attr[.:]/, '');
        delete next[rawKey];
        delete next[chip.key];
        return next;
      });
    }
  };

  const handlePanByPixels = useCallback(
    (dxPx: number, dyPx: number) => {
      cancelIdleTimer();
      setCenter((prev) => {
        const curPx = lngLatToWorldPx(prev.lng, prev.lat, zoom);
        return worldPxToLngLat(curPx.x + dxPx, curPx.y + dyPx, zoom);
      });
      scheduleIdleSearch();
    },
    [cancelIdleTimer, scheduleIdleSearch, zoom],
  );

  const handleZoomStep = useCallback(
    (delta: number) => {
      cancelIdleTimer();
      setZoom((z) => clampExploreZoom(z + delta));
      scheduleIdleSearch();
    },
    [cancelIdleTimer, scheduleIdleSearch],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not initiate map drag when clicking interactive pins/buttons
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    // Cancel any pending 1.5s auto-search timer as soon as user starts dragging
    cancelIdleTimer();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startCenter: center,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st || !st.dragging) {
      return;
    }
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      st.moved = true;
    }
    const startPx = lngLatToWorldPx(
      st.startCenter.lng,
      st.startCenter.lat,
      zoom,
    );
    setCenter(worldPxToLngLat(startPx.x - dx, startPx.y - dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st) {
      const didMove = st.moved;
      st.dragging = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release error
      }
      if (didMove) {
        scheduleIdleSearch();
      }
    }
  };

  const visiblePins = useMemo(() => {
    if (distanceScope === 'radius' && distanceAnchor) {
      return pins.filter(
        (pin) =>
          haversineDistanceKm(distanceAnchor, pin.publicLocation) <= radiusKm,
      );
    }
    return pins;
  }, [distanceAnchor, distanceScope, pins, radiusKm]);

  const laidOutPins = useMemo(
    () =>
      layoutMapPinsForZoom(
        visiblePins,
        center,
        zoom,
        viewportSize.width,
        viewportSize.height,
        selectedPinId,
      ),
    [
      center,
      selectedPinId,
      viewportSize.height,
      viewportSize.width,
      visiblePins,
      zoom,
    ],
  );

  const selectedPin = useMemo(
    () => visiblePins.find((p) => p.listingId === selectedPinId) ?? null,
    [visiblePins, selectedPinId],
  );

  const selectedCardMatch = useMemo(
    () => listItems.find((c) => c.id === selectedPinId) ?? null,
    [listItems, selectedPinId],
  );

  const exactPolygonPins = useMemo(
    () =>
      zoom >= PLOT_BOUNDARY_MIN_ZOOM
        ? visiblePins.filter(
            (p) =>
              p.locationPrecision === 'EXACT' &&
              p.boundary !== null &&
              p.boundary !== undefined &&
              p.boundary.type === 'Polygon',
          )
        : [],
    [visiblePins, zoom],
  );

  const showTooManyBanner =
    totalInViewport > visiblePins.length &&
    visiblePins.length > 0 &&
    !tooManyDismissed;

  const showEmptyDistanceCard =
    distanceScope === 'radius' &&
    !loadingViewport &&
    visiblePins.length === 0 &&
    listItems.length === 0;

  const distanceSelectValue =
    distanceScope === 'viewport'
      ? 'viewport'
      : distanceScope === 'india'
        ? 'india'
        : String(radiusKm);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header + Natural Language Search + City Switcher */}
      <section
        aria-labelledby="explore-map-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: `1px solid ${activeTheme.border}`,
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div>
            <h1
              id="explore-map-heading"
              style={{
                margin: 0,
                fontSize: '23px',
                fontWeight: 800,
                color: '#0F172A',
              }}
            >
              Interactive Hyperlocal Explore Map
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '13.5px', color: '#475569' }}>
              Natural-language search, live OpenStreetMap viewport pins, EXACT
              real-estate plot boundaries, SafeMeetSpots &amp; k-anonymous fair-price
              heatmaps.
            </p>
          </div>

          {compareIds.length > 0 ? (
            <Link
              href={`/compare?ids=${encodeURIComponent(compareIds.join(','))}`}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                backgroundColor: '#4338CA',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 800,
              }}
            >
              Compare Tray ({compareIds.length}/4) →
            </Link>
          ) : null}
        </div>

        {/* Natural-Language Search Bar (`POST /v1/search/parse`) */}
        <form
          onSubmit={(e) => void handleParseNaturalLanguage(e)}
          role="search"
          aria-label="Natural Language AI Marketplace Search"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
        >
          <input
            type="search"
            value={nlInput}
            onChange={(e) => setNlInput(e.target.value)}
            placeholder='Try: "automatic petrol SUV under 15 lakh in Bengaluru" or "3bhk flat Kochi"'
            aria-label="Natural language search query"
            style={{
              flex: '1 1 320px',
              padding: '11px 14px',
              borderRadius: '10px',
              border: `1.5px solid ${activeTheme.border}`,
              fontSize: '14px',
              color: '#0F172A',
            }}
          />
          <button
            type="submit"
            disabled={parsingNl}
            style={{
              padding: '11px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: activeTheme.accent,
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 800,
              cursor: parsingNl ? 'wait' : 'pointer',
            }}
          >
            {parsingNl ? 'Parsing Filters…' : '✨ AI Parse & Search'}
          </button>
          {(nlInput || parsedChips.length > 0 || minPriceStr || maxPriceStr) ? (
            <button
              type="button"
              onClick={() => {
                setNlInput('');
                setKeywordQuery('');
                setMinPriceStr('');
                setMaxPriceStr('');
                setParsedAttributes({});
                setParsedChips([]);
                setParseMeta(null);
                setParseError(null);
              }}
              style={{
                padding: '11px 13px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#F8FAFC',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Reset
            </button>
          ) : null}
        </form>

        {/* Parsed NL Filter Chips */}
        {parsedChips.length > 0 || parseMeta ? (
          <div
            aria-label="Parsed Search Filter Chips"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: activeTheme.softBg,
              border: `1px solid ${activeTheme.border}`,
            }}
          >
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 800,
                color: activeTheme.accent,
                textTransform: 'uppercase',
              }}
            >
              Parsed Filters
              {parseMeta
                ? ` (${Math.round(parseMeta.confidence * 100)}% · ${parseMeta.source})`
                : ''}
              :
            </span>
            {parsedChips.map((chip) => (
              <span
                key={chip.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${activeTheme.border}`,
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#0F172A',
                }}
              >
                <span style={{ color: '#64748B', fontSize: '11px' }}>
                  {chip.kind}:
                </span>
                <span>{chip.label}</span>
                {chip.removable ? (
                  <button
                    type="button"
                    aria-label={`Remove filter ${chip.label}`}
                    onClick={() => handleRemoveChip(chip)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#64748B',
                      fontWeight: 800,
                      cursor: 'pointer',
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        ) : null}

        {parseError ? (
          <div style={{ fontSize: '12.5px', color: '#B45309', fontWeight: 600 }}>
            {parseError}
          </div>
        ) : null}

        {/* 6-City Hub Switcher */}
        <div
          role="group"
          aria-label="City Hub Switcher"
          style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: '#475569',
              marginRight: '4px',
            }}
          >
            City Hub:
          </span>
          {MULTI_CITY_HUBS.map((hub) => {
            const active = activeCity === hub.key;
            return (
              <button
                key={hub.key}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectCityHub(hub.key)}
                style={{
                  padding: '6px 11px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: `1px solid ${active ? '#7459D9' : '#CBD5E1'}`,
                  backgroundColor: active ? '#7459D9' : '#F8FAFC',
                  color: active ? '#FFFFFF' : '#0F172A',
                  cursor: 'pointer',
                }}
              >
                {hub.label}
              </button>
            );
          })}
        </div>

        {/* All 11 Mode Tabs with Dynamic MODE_THEMES Colors */}
        <div
          role="tablist"
          aria-label="Explore 11-Mode Tabs"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}
        >
          {MODE_KEYS.map((modeKey) => {
            const mTheme = MODE_THEMES[modeKey];
            const selected = activeMode === modeKey;
            return (
              <button
                key={modeKey}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveMode(modeKey);
                  setSelectedCategoryKey(null);
                  setSelectedPinId(null);
                }}
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: `1px solid ${selected ? mTheme.accent : mTheme.border}`,
                  backgroundColor: selected ? mTheme.accent : mTheme.softBg,
                  color: selected ? '#FFFFFF' : mTheme.accent,
                  cursor: 'pointer',
                }}
              >
                {mTheme.label}
              </button>
            );
          })}
        </div>

        {/* Dynamic Sub-Category Filter Rail (`GET /v1/categories?mode=...`) */}
        {activeMode !== 'all' ? (
          <div
            role="group"
            aria-label="Sub-Category Filter Rail"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '2px',
            }}
          >
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: '#64748B',
                whiteSpace: 'nowrap',
                marginRight: '2px',
              }}
            >
              Sub-Category:
            </span>
            <button
              type="button"
              aria-pressed={selectedCategoryKey === null}
              onClick={() => {
                setSelectedCategoryKey(null);
                setSelectedPinId(null);
              }}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                border: `1px solid ${
                  selectedCategoryKey === null ? activeTheme.accent : '#CBD5E1'
                }`,
                backgroundColor:
                  selectedCategoryKey === null ? activeTheme.accent : '#F8FAFC',
                color: selectedCategoryKey === null ? '#FFFFFF' : '#334155',
                cursor: 'pointer',
              }}
            >
              All {activeTheme.label}
            </button>
            {loadingCategories && activeModeCategories.length === 0 ? (
              <span style={{ fontSize: '12px', color: '#64748B' }}>
                Loading categories…
              </span>
            ) : (
              activeModeCategories.map((cat) => {
                const isSelected = selectedCategoryKey === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedCategoryKey(isSelected ? null : cat.key);
                      setSelectedPinId(null);
                    }}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      border: `1px solid ${
                        isSelected ? activeTheme.accent : '#CBD5E1'
                      }`,
                      backgroundColor: isSelected
                        ? activeTheme.softBg
                        : '#FFFFFF',
                      color: isSelected ? activeTheme.accent : '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    {cat.name}
                    {typeof cat.activeCountApprox === 'number' &&
                    cat.activeCountApprox > 0
                      ? ` (${cat.activeCountApprox})`
                      : ''}
                  </button>
                );
              })
            )}
          </div>
        ) : null}

        {/* Sort + Distance + Price Range + Map Overlay Toggles */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            paddingTop: '8px',
            borderTop: '1px solid #E2E8F0',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <label
              htmlFor="explore-sort"
              style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
            >
              Sort:
            </label>
            <select
              id="explore-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOrder)}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12.5px',
                fontWeight: 600,
                backgroundColor: '#FFFFFF',
              }}
            >
              {EXPLORE_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <label
              htmlFor="explore-distance"
              style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
            >
              Distance:
            </label>
            <select
              id="explore-distance"
              value={distanceSelectValue}
              onChange={(e) => handleDistanceSelection(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: `1px solid ${
                  distanceScope !== 'viewport' ? '#7459D9' : '#CBD5E1'
                }`,
                fontSize: '12.5px',
                fontWeight: 700,
                backgroundColor:
                  distanceScope !== 'viewport' ? '#F5F3FF' : '#FFFFFF',
                color: distanceScope !== 'viewport' ? '#5B21B6' : '#0F172A',
              }}
            >
              <option value="viewport">Off (Map area)</option>
              {DISTANCE_RADIUS_STEPS.map((km) => (
                <option key={km} value={String(km)}>
                  {km} km
                </option>
              ))}
              <option value="india">All India</option>
            </select>

            <input
              type="number"
              min={0}
              step={500}
              value={minPriceStr}
              onChange={(e) => setMinPriceStr(e.target.value)}
              placeholder="Min ₹"
              aria-label="Minimum price INR"
              style={{
                width: '96px',
                padding: '7px 9px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12.5px',
              }}
            />
            <span style={{ color: '#64748B', fontSize: '12px' }}>–</span>
            <input
              type="number"
              min={0}
              step={500}
              value={maxPriceStr}
              onChange={(e) => setMaxPriceStr(e.target.value)}
              placeholder="Max ₹"
              aria-label="Maximum price INR"
              style={{
                width: '96px',
                padding: '7px 9px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '12.5px',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              aria-pressed={showSafeSpots}
              onClick={() => setShowSafeSpots((v) => !v)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: `1px solid ${showSafeSpots ? '#047857' : '#CBD5E1'}`,
                backgroundColor: showSafeSpots ? '#ECFDF5' : '#F8FAFC',
                color: showSafeSpots ? '#065F46' : '#334155',
                cursor: 'pointer',
              }}
            >
              🛡 SafeMeetSpots {showSafeSpots ? `(${safeSpots.length})` : ''}
            </button>

            <button
              type="button"
              aria-pressed={showHeatmap}
              onClick={() => setShowHeatmap((v) => !v)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: `1px solid ${showHeatmap ? '#B45309' : '#CBD5E1'}`,
                backgroundColor: showHeatmap ? '#FFFBEB' : '#F8FAFC',
                color: showHeatmap ? '#92400E' : '#334155',
                cursor: 'pointer',
              }}
            >
              🔥 Fair-Price Heatmap
            </button>
          </div>
        </div>
      </section>

      {/* Split Layout: Interactive Slippy-Tile Map + Synchronized Viewport Results */}
      <style>{`@media (max-width: 900px) { .sx-explore-grid { grid-template-columns: 1fr !important; } }`}</style>
      <div
        className="sx-explore-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 1.65fr) minmax(290px, 1fr)',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* Interactive OpenStreetMap Slippy-Tile Viewport Canvas */}
        <section
          aria-label="Interactive OpenStreetMap Viewport"
          style={{
            backgroundColor: '#0F172A',
            borderRadius: '16px',
            border: '1px solid #1E293B',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            ref={mapContainerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{
              position: 'relative',
              width: '100%',
              height: '520px',
              overflow: 'hidden',
              backgroundColor: '#E2E8F0',
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
            }}
          >
            {/* 1. OpenStreetMap 256×256 Slippy Background Tiles */}
            {tiles.map((tile) => (
              <img
                key={tile.key}
                src={tile.url}
                alt=""
                draggable={false}
                width={OSM_TILE_SIZE}
                height={OSM_TILE_SIZE}
                style={{
                  position: 'absolute',
                  left: `${tile.leftPx}px`,
                  top: `${tile.topPx}px`,
                  width: `${OSM_TILE_SIZE}px`,
                  height: `${OSM_TILE_SIZE}px`,
                  pointerEvents: 'none',
                }}
              />
            ))}

            {/* 2. Optional k-Anonymous Fair-Price Heatmap Overlay */}
            {showHeatmap
              ? heatmapCells
                  .filter((cell) => !cell.suppressed && cell.medianInr !== null)
                  .map((cell) => {
                    const pos = projectGeoToViewport(
                      cell.center,
                      center,
                      zoom,
                      viewportSize.width,
                      viewportSize.height,
                    );
                    return (
                      <div
                        key={cell.cellId}
                        title={`Median ${formatInr(cell.medianInr)} (${cell.sampleCount} samples, k≥${heatmapKThreshold})`}
                        style={{
                          position: 'absolute',
                          left: `${pos.x - 44}px`,
                          top: `${pos.y - 44}px`,
                          width: '88px',
                          height: '88px',
                          borderRadius: '999px',
                          background:
                            'radial-gradient(circle, rgba(217,119,6,0.46) 0%, rgba(245,158,11,0.22) 60%, rgba(245,158,11,0) 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          color: '#78350F',
                          textShadow: '0 0 4px #FFFFFF',
                        }}
                      >
                        {formatCompactInr(cell.medianInr ?? 0)}
                      </div>
                    );
                  })
              : null}

            {/* 2.5. Opt-In Distance Radius Circle Overlay (Only when Distance filter is active) */}
            {distanceScope === 'radius' && distanceAnchor ? (() => {
              const anchorPx = projectGeoToViewport(
                distanceAnchor,
                center,
                zoom,
                viewportSize.width,
                viewportSize.height,
              );
              const radiusPx = Math.max(
                14,
                (radiusKm * 1000) /
                  metersPerPixelAtLat(distanceAnchor.lat, zoom),
              );
              return (
                <svg
                  aria-label={`${radiusKm} km distance radius overlay`}
                  width={viewportSize.width}
                  height={viewportSize.height}
                  viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    pointerEvents: 'none',
                    zIndex: 8,
                  }}
                >
                  <circle
                    cx={anchorPx.x}
                    cy={anchorPx.y}
                    r={radiusPx}
                    fill="rgba(116, 89, 217, 0.09)"
                    stroke="#7459D9"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                  <circle
                    cx={anchorPx.x}
                    cy={anchorPx.y}
                    r={5}
                    fill="#7459D9"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                  <rect
                    x={anchorPx.x - 28}
                    y={Math.max(8, anchorPx.y - radiusPx - 12)}
                    width={56}
                    height={20}
                    rx={10}
                    fill="#5B21B6"
                  />
                  <text
                    x={anchorPx.x}
                    y={Math.max(21, anchorPx.y - radiusPx + 2)}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={10.5}
                    fontWeight={800}
                  >
                    {radiusKm} km
                  </text>
                </svg>
              );
            })() : null}

            {/* 3. Real-Estate GeoJSON Plot Polygon Boundaries (Zoom-gated z >= 14 on EXACT Precision) */}
            {exactPolygonPins.length > 0 ? (
              <svg
                aria-label="Real Estate Plot Polygon Boundaries"
                width={viewportSize.width}
                height={viewportSize.height}
                viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: 10,
                }}
              >
                {exactPolygonPins.map((pin) => {
                  if (!pin.boundary) {
                    return null;
                  }
                  const pTheme =
                    MODE_THEMES[pin.modeKey] ?? MODE_THEMES.real_estate;
                  const pts = projectPolygonToSvgPoints(
                    pin.boundary,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  const isHovered = hoveredPolygonId === pin.listingId;
                  const isSelected = selectedPinId === pin.listingId;
                  const metrics = computePolygonCentroidAndArea(
                    pin.boundary,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  return (
                    <g key={`poly-${pin.listingId}`}>
                      <polygon
                        points={pts}
                        fill={pTheme.accent}
                        fillOpacity={isHovered || isSelected ? 0.38 : 0.2}
                        stroke={isHovered || isSelected ? '#0F172A' : pTheme.accent}
                        strokeWidth={isHovered || isSelected ? 3.5 : 2.25}
                        style={{ pointerEvents: 'auto', cursor: 'pointer' }}
                        onMouseEnter={() => setHoveredPolygonId(pin.listingId)}
                        onMouseLeave={() =>
                          setHoveredPolygonId((prev) =>
                            prev === pin.listingId ? null : prev,
                          )
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPinId(pin.listingId);
                          setSelectedSafeSpot(null);
                        }}
                      />
                      {metrics ? (
                        <g style={{ pointerEvents: 'none' }}>
                          <rect
                            x={metrics.centroidX - 42}
                            y={metrics.centroidY - 11}
                            width={84}
                            height={22}
                            rx={11}
                            fill={
                              isHovered || isSelected
                                ? '#0F172A'
                                : 'rgba(15, 23, 42, 0.78)'
                            }
                            stroke="#FFFFFF"
                            strokeWidth={1.25}
                          />
                          <text
                            x={metrics.centroidX}
                            y={metrics.centroidY + 3.5}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize={10.5}
                            fontWeight={800}
                          >
                            {metrics.areaLabel}
                          </text>
                        </g>
                      ) : null}
                    </g>
                  );
                })}
              </svg>
            ) : null}

            {/* 4. Cluster Count Bubbles (Click to Zoom In) */}
            {clusters.map((cluster) => {
              const pos = projectGeoToViewport(
                cluster.point,
                center,
                zoom,
                viewportSize.width,
                viewportSize.height,
              );
              const sizePx = cluster.count >= 25 ? 48 : cluster.count >= 10 ? 42 : 36;
              return (
                <button
                  key={cluster.clusterId}
                  type="button"
                  onClick={() => {
                    const nextZoom = clampExploreZoom(
                      Math.max(zoom + 1, cluster.expandZoom),
                    );
                    setCenter(cluster.point);
                    setZoom(nextZoom);
                    commitViewportNow(cluster.point, nextZoom);
                  }}
                  title={`${cluster.count} listings${
                    cluster.minPriceInr !== null
                      ? ` · from ${formatCompactInr(cluster.minPriceInr)}`
                      : ''
                  } — Click to zoom in`}
                  style={{
                    position: 'absolute',
                    left: `${pos.x - sizePx / 2}px`,
                    top: `${pos.y - sizePx / 2}px`,
                    width: `${sizePx}px`,
                    height: `${sizePx}px`,
                    borderRadius: '999px',
                    backgroundColor: '#7459D9',
                    color: '#FFFFFF',
                    border: '3px solid #FFFFFF',
                    boxShadow: '0 3px 10px rgba(15,23,42,0.35)',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 12,
                  }}
                >
                  {cluster.count}
                </button>
              );
            })}

            {/* 4.5. Spiral Collision-Avoidance SVG Pointer Leader Lines & Exact Anchor Dots */}
            {laidOutPins.length > 0 ? (
              <svg
                aria-hidden="true"
                width={viewportSize.width}
                height={viewportSize.height}
                viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: 14,
                }}
              >
                {laidOutPins.map((lp) => {
                  const pTheme = MODE_THEMES[lp.pin.modeKey] ?? MODE_THEMES.all;
                  const isSelected = selectedPinId === lp.pin.listingId;
                  const strokeColor = isSelected ? '#0F172A' : pTheme.accent;
                  return (
                    <g key={`leader-${lp.pin.listingId}`}>
                      {lp.displaced ? (
                        <>
                          <line
                            x1={lp.anchorX}
                            y1={lp.anchorY}
                            x2={lp.labelX}
                            y2={lp.labelY}
                            stroke="#FFFFFF"
                            strokeWidth={3.5}
                            strokeLinecap="round"
                            strokeOpacity={0.9}
                          />
                          <line
                            x1={lp.anchorX}
                            y1={lp.anchorY}
                            x2={lp.labelX}
                            y2={lp.labelY}
                            stroke={strokeColor}
                            strokeWidth={1.75}
                            strokeLinecap="round"
                          />
                        </>
                      ) : null}
                      <circle
                        cx={lp.anchorX}
                        cy={lp.anchorY}
                        r={Math.max(3.2, 4.2 * lp.scale)}
                        fill={strokeColor}
                        stroke="#FFFFFF"
                        strokeWidth={1.75}
                      />
                    </g>
                  );
                })}
              </svg>
            ) : null}

            {/* 5. Non-Overlapping Zoom-Scaled Mode-Colored Price Pins (`formatCompactInr`) */}
            {laidOutPins.map((lp) => {
              const { pin } = lp;
              const pTheme = MODE_THEMES[pin.modeKey] ?? MODE_THEMES.all;
              const isSelected = selectedPinId === pin.listingId;
              const effectiveScale = isSelected
                ? Number((lp.scale * 1.1).toFixed(3))
                : lp.scale;
              return (
                <button
                  key={pin.listingId}
                  type="button"
                  onClick={() => {
                    setSelectedPinId(pin.listingId);
                    setSelectedSafeSpot(null);
                  }}
                  aria-label={`${pin.title ?? pin.publicCode} — ${
                    pin.shortPrice || formatCompactInr(pin.priceInr)
                  }`}
                  style={{
                    position: 'absolute',
                    left: `${lp.labelX}px`,
                    top: `${lp.labelY}px`,
                    transform: `translate(-50%, -50%) scale(${effectiveScale})`,
                    padding: '5px 9px',
                    borderRadius: '999px',
                    backgroundColor: isSelected ? '#0F172A' : pTheme.accent,
                    color: '#FFFFFF',
                    border: isSelected
                      ? '2.5px solid #FACC15'
                      : '2px solid #FFFFFF',
                    boxShadow: '0 3px 8px rgba(15,23,42,0.32)',
                    fontSize: '12px',
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    zIndex: isSelected ? 25 : 15,
                  }}
                >
                  {pin.isPromoted ? '★ ' : ''}
                  {pin.shortPrice || formatCompactInr(pin.priceInr)}
                </button>
              );
            })}

            {/* 6. Optional Curated SafeMeetSpot Pins */}
            {showSafeSpots
              ? safeSpots.map((spot) => {
                  const pos = projectGeoToViewport(
                    spot.point,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  if (
                    pos.x < -40 ||
                    pos.x > viewportSize.width + 40 ||
                    pos.y < -40 ||
                    pos.y > viewportSize.height + 40
                  ) {
                    return null;
                  }
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSafeSpot(spot);
                        setSelectedPinId(null);
                      }}
                      title={`SafeMeetSpot: ${spot.name} (${spot.spotType})`}
                      style={{
                        position: 'absolute',
                        left: `${pos.x - 15}px`,
                        top: `${pos.y - 15}px`,
                        width: '30px',
                        height: '30px',
                        borderRadius: '999px',
                        backgroundColor: '#065F46',
                        color: '#FFFFFF',
                        border: '2px solid #A7F3D0',
                        boxShadow: '0 2px 6px rgba(15,23,42,0.3)',
                        fontSize: '14px',
                        cursor: 'pointer',
                        zIndex: 18,
                      }}
                    >
                      🛡
                    </button>
                  );
                })
              : null}

            {/* Top-Left Status Badge */}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'rgba(15, 23, 42, 0.88)',
                color: '#F8FAFC',
                fontSize: '12px',
                fontWeight: 700,
                zIndex: 30,
              }}
            >
              {loadingViewport
                ? 'Refreshing viewport…'
                : `${totalInViewport} in viewport · z=${zoom}`}
              {distanceScope === 'radius' ? ` · ${radiusKm} km` : ''}
              {apiOfflineFallback ? ' · Listings unavailable right now' : ''}
            </div>

            {/* Instant "Search this area" Pill during 1.5s Post-Idle Countdown */}
            {pendingIdleSearch && !loadingViewport ? (
              <button
                type="button"
                onClick={() => commitViewportNow()}
                style={{
                  position: 'absolute',
                  top: '12px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  border: '1.5px solid #7459D9',
                  backgroundColor: '#FFFFFF',
                  color: '#5B21B6',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  boxShadow: '0 4px 12px rgba(15,23,42,0.22)',
                  cursor: 'pointer',
                  zIndex: 34,
                }}
              >
                ↻ Search this area
              </button>
            ) : null}

            {/* Wide-View "Too Many Ads — Please Zoom In" Dismissible Floating Banner */}
            {showTooManyBanner ? (
              <div
                role="status"
                aria-label="Wide area density notice"
                style={{
                  position: 'absolute',
                  top: pendingIdleSearch ? '52px' : '48px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  maxWidth: 'calc(100% - 110px)',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '8px 12px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  color: '#F8FAFC',
                  border: '1px solid rgba(250, 204, 21, 0.55)',
                  boxShadow: '0 6px 20px rgba(15,23,42,0.32)',
                  fontSize: '12px',
                  fontWeight: 600,
                  zIndex: 33,
                }}
              >
                <span>
                  Too many ads in this wide area — Showing {visiblePins.length}{' '}
                  of {totalInViewport} listings. Zoom in to see all ads
                  accurately.
                </span>
                <button
                  type="button"
                  disabled={zoom >= MAX_EXPLORE_ZOOM}
                  onClick={() => {
                    const nextZoom = clampExploreZoom(zoom + 2);
                    setZoom(nextZoom);
                    commitViewportNow(center, nextZoom);
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#FACC15',
                    color: '#0F172A',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: zoom >= MAX_EXPLORE_ZOOM ? 'not-allowed' : 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Zoom in (+2)
                </button>
                <button
                  type="button"
                  aria-label="Dismiss wide area banner"
                  onClick={() => setTooManyDismissed(true)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#CBD5E1',
                    fontSize: '15px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    padding: '0 2px',
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
            ) : null}

            {/* Opt-In Empty Distance Card (Shown ONLY when Distance radius filter is active) */}
            {showEmptyDistanceCard ? (
              <div
                role="status"
                aria-label="No listings in selected distance"
                style={{
                  position: 'absolute',
                  left: '50%',
                  bottom: '38px',
                  transform: 'translateX(-50%)',
                  maxWidth: '360px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #CBD5E1',
                  boxShadow: '0 8px 24px rgba(15,23,42,0.22)',
                  padding: '12px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  zIndex: 31,
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A' }}>
                  No listings in this {radiusKm} km radius
                </div>
                <div style={{ fontSize: '12px', color: '#475569' }}>
                  Widen your distance filter or switch back to free map area
                  browsing.
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleWidenRadius}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#7459D9',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Widen radius
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDistanceSelection('viewport')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      color: '#334155',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Off (Map area)
                  </button>
                </div>
              </div>
            ) : null}

            {/* Top-Right Zoom (`5..16`) & Pan Controls */}
            <div
              aria-label="Map Zoom and Pan Controls"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                zIndex: 30,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 2px 8px rgba(15,23,42,0.18)',
                }}
              >
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoom >= MAX_EXPLORE_ZOOM}
                  onClick={() => handleZoomStep(1)}
                  style={{
                    width: '36px',
                    height: '34px',
                    border: 'none',
                    borderBottom: '1px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    fontSize: '18px',
                    fontWeight: 800,
                    cursor: zoom >= MAX_EXPLORE_ZOOM ? 'not-allowed' : 'pointer',
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoom <= MIN_EXPLORE_ZOOM}
                  onClick={() => handleZoomStep(-1)}
                  style={{
                    width: '36px',
                    height: '34px',
                    border: 'none',
                    backgroundColor: '#FFFFFF',
                    fontSize: '18px',
                    fontWeight: 800,
                    cursor: zoom <= MIN_EXPLORE_ZOOM ? 'not-allowed' : 'pointer',
                  }}
                >
                  −
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 26px)',
                  gap: '2px',
                  padding: '4px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  border: '1px solid #CBD5E1',
                }}
              >
                <span />
                <button
                  type="button"
                  aria-label="Pan north"
                  onClick={() => handlePanByPixels(0, -140)}
                  style={panBtnStyle}
                >
                  ↑
                </button>
                <span />
                <button
                  type="button"
                  aria-label="Pan west"
                  onClick={() => handlePanByPixels(-140, 0)}
                  style={panBtnStyle}
                >
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Recenter on city hub"
                  title="Recenter hub"
                  onClick={() => {
                    const hubCenter = resolveCityHub(activeCity).locality.center;
                    setCenter(hubCenter);
                    commitViewportNow(hubCenter, zoom);
                  }}
                  style={panBtnStyle}
                >
                  ●
                </button>
                <button
                  type="button"
                  aria-label="Pan east"
                  onClick={() => handlePanByPixels(140, 0)}
                  style={panBtnStyle}
                >
                  →
                </button>
                <span />
                <button
                  type="button"
                  aria-label="Pan south"
                  onClick={() => handlePanByPixels(0, 140)}
                  style={panBtnStyle}
                >
                  ↓
                </button>
                <span />
              </div>
            </div>

            {/* Selected Listing Preview Card */}
            {selectedPin ? (
              <div
                role="dialog"
                aria-label="Selected Map Listing Preview"
                style={{
                  position: 'absolute',
                  left: '14px',
                  bottom: '34px',
                  maxWidth: '360px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #CBD5E1',
                  boxShadow: '0 8px 24px rgba(15,23,42,0.28)',
                  padding: '14px 16px',
                  zIndex: 32,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor:
                        (MODE_THEMES[selectedPin.modeKey] ?? MODE_THEMES.all)
                          .softBg,
                      color: (
                        MODE_THEMES[selectedPin.modeKey] ?? MODE_THEMES.all
                      ).accent,
                    }}
                  >
                    {(MODE_THEMES[selectedPin.modeKey] ?? MODE_THEMES.all).label}{' '}
                    · {selectedPin.publicCode}
                  </span>
                  <button
                    type="button"
                    aria-label="Close preview"
                    onClick={() => setSelectedPinId(null)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontSize: '16px',
                      fontWeight: 800,
                      color: '#64748B',
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>

                <div
                  style={{
                    marginTop: '6px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    gap: '6px',
                  }}
                >
                  {selectedPin.categoryKey === 'real_estate.land' &&
                  (selectedCardMatch?.price.pricePerUnit ||
                    selectedPin.shortPrice.includes('/')) ? (
                    <>
                      <span
                        style={{
                          fontSize: '19px',
                          fontWeight: 800,
                          color: '#047857',
                        }}
                      >
                        {selectedCardMatch?.price.pricePerUnit?.formatted ??
                          selectedPin.shortPrice}
                      </span>
                      <span
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: '#0F172A',
                        }}
                      >
                        Total: {formatInr(selectedPin.priceInr)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        style={{
                          fontSize: '19px',
                          fontWeight: 800,
                          color: '#0F172A',
                        }}
                      >
                        {formatInr(selectedPin.priceInr)}
                      </span>
                      {selectedCardMatch?.price.pricePerUnit ? (
                        <span
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 700,
                            color: '#475569',
                          }}
                        >
                          ({selectedCardMatch.price.pricePerUnit.formatted})
                        </span>
                      ) : null}
                    </>
                  )}
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      color:
                        selectedPin.priceVerdict === 'GOOD'
                          ? '#047857'
                          : '#475569',
                    }}
                  >
                    {selectedPin.priceVerdict !== 'UNKNOWN'
                      ? `${selectedPin.priceVerdict} PRICE`
                      : ''}
                  </span>
                </div>

                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: '#1E293B',
                  }}
                >
                  {selectedPin.title ??
                    selectedCardMatch?.title ??
                    `Listing ${selectedPin.publicCode}`}
                </div>

                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '11.5px',
                    color: '#64748B',
                  }}
                >
                  {selectedPin.locationPrecision === 'EXACT'
                    ? 'Exact plot/commercial pin'
                    : '~250–600m privacy-fuzzed neighbourhood pin'}
                </div>

                <div
                  style={{
                    marginTop: '10px',
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <Link
                    href={`/listing/${encodeURIComponent(selectedPin.listingId)}`}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#7459D9',
                      color: '#FFFFFF',
                      textDecoration: 'none',
                      fontSize: '12.5px',
                      fontWeight: 700,
                    }}
                  >
                    View Listing
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const next = toggleCompareId(selectedPin.listingId);
                      setCompareIds(next);
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #A5B4FC',
                      backgroundColor: compareIds.includes(
                        selectedPin.listingId,
                      )
                        ? '#EEF2FF'
                        : '#F8FAFC',
                      color: '#4338CA',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {compareIds.includes(selectedPin.listingId)
                      ? '✓ In Compare'
                      : '+ Compare'}
                  </button>
                </div>
              </div>
            ) : null}

            {/* Selected SafeMeetSpot Popover */}
            {selectedSafeSpot ? (
              <div
                role="dialog"
                aria-label="SafeMeetSpot Details"
                style={{
                  position: 'absolute',
                  left: '14px',
                  bottom: '34px',
                  maxWidth: '340px',
                  backgroundColor: '#ECFDF5',
                  borderRadius: '14px',
                  border: '1px solid #6EE7B7',
                  padding: '12px 14px',
                  zIndex: 32,
                  color: '#064E3B',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: '13.5px' }}>
                    🛡 {selectedSafeSpot.name}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedSafeSpot(null)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  {selectedSafeSpot.spotType.replace(/_/g, ' ')} ·{' '}
                  {selectedSafeSpot.address}
                </div>
                <div style={{ fontSize: '11.5px', marginTop: '4px', fontWeight: 700 }}>
                  {selectedSafeSpot.hasCctv ? '✓ CCTV Monitored ' : ''}
                  {selectedSafeSpot.is24Hours ? '· ✓ 24×7 Open' : ''}
                </div>
              </div>
            ) : null}

            {/* Proper OpenStreetMap Attribution */}
            <div
              style={{
                position: 'absolute',
                right: '8px',
                bottom: '6px',
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                fontSize: '11px',
                color: '#1E293B',
                zIndex: 30,
              }}
            >
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#5B3FC0', textDecoration: 'none', fontWeight: 600 }}
              >
                © OpenStreetMap contributors
              </a>
            </div>
          </div>
        </section>

        {/* Right Side Panel: Synchronized Viewport Listings */}
        <section
          aria-labelledby="viewport-results-heading"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '16px',
            maxHeight: '520px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h2
              id="viewport-results-heading"
              style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}
            >
              Viewport Listings (
              {listItems.length > 0 ? listItems.length : visiblePins.length})
            </h2>
            <span style={{ fontSize: '12px', color: '#64748B' }}>
              Click card to focus pin
            </span>
          </div>

          {listItems.length > 0 ? (
            listItems.map((card) => {
              const cTheme = MODE_THEMES[card.modeKey] ?? MODE_THEMES.all;
              const inCmp = compareIds.includes(card.id);
              const isSel = selectedPinId === card.id;
              return (
                <article
                  key={card.id}
                  onClick={() => setSelectedPinId(card.id)}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    border: `1.5px solid ${isSel ? cTheme.accent : '#E2E8F0'}`,
                    backgroundColor: isSel ? cTheme.softBg : '#F8FAFC',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: '#FFFFFF',
                        color: cTheme.accent,
                        border: `1px solid ${cTheme.border}`,
                      }}
                    >
                      {cTheme.label} · {card.publicCode}
                    </span>
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: 800,
                        textAlign: 'right',
                      }}
                    >
                      {card.categoryKey === 'real_estate.land' &&
                      card.price.pricePerUnit ? (
                        <span>
                          <span style={{ color: '#047857' }}>
                            {card.price.pricePerUnit.formatted}
                          </span>
                          <span
                            style={{
                              marginLeft: '6px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: '#475569',
                            }}
                          >
                            Total {card.price.shortFormatted}
                          </span>
                        </span>
                      ) : card.price.pricePerUnit ? (
                        <span>
                          {card.price.shortFormatted}
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: '#475569',
                            }}
                          >
                            {' '}
                            · {card.price.pricePerUnit.formatted}
                          </span>
                        </span>
                      ) : (
                        card.price.shortFormatted
                      )}
                    </span>
                  </div>

                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0F172A' }}>
                    {card.title}
                  </div>

                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    {card.localityName}, {card.district}
                  </div>

                  <div
                    style={{
                      marginTop: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Link
                      href={`/listing/${encodeURIComponent(card.id)}`}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 700,
                        color: '#5B3FC0',
                        textDecoration: 'underline',
                      }}
                    >
                      View Listing →
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCompareIds(toggleCompareId(card.id));
                      }}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '6px',
                        border: '1px solid #A5B4FC',
                        backgroundColor: inCmp ? '#EEF2FF' : '#FFFFFF',
                        color: '#4338CA',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {inCmp ? '✓ Compare' : '+ Compare'}
                    </button>
                  </div>
                </article>
              );
            })
          ) : visiblePins.length > 0 ? (
            visiblePins.map((pin) => {
              const pTheme = MODE_THEMES[pin.modeKey] ?? MODE_THEMES.all;
              const inCmp = compareIds.includes(pin.listingId);
              return (
                <article
                  key={pin.listingId}
                  onClick={() => setSelectedPinId(pin.listingId)}
                  style={{
                    padding: '12px',
                    borderRadius: '12px',
                    border: `1px solid ${pTheme.border}`,
                    backgroundColor: '#F8FAFC',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontWeight: 800,
                      fontSize: '14px',
                    }}
                  >
                    <span style={{ color: pTheme.accent }}>{pTheme.label}</span>
                    <span>
                      {pin.categoryKey === 'real_estate.land' &&
                      pin.shortPrice.includes('/')
                        ? `${pin.shortPrice} · Total ${formatInr(pin.priceInr)}`
                        : formatInr(pin.priceInr)}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '4px' }}>
                    {pin.title ?? pin.publicCode}
                  </div>
                  <div
                    style={{
                      marginTop: '8px',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Link
                      href={`/listing/${encodeURIComponent(pin.listingId)}`}
                      style={{ fontSize: '12px', fontWeight: 700, color: '#5B3FC0' }}
                    >
                      View Listing →
                    </Link>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCompareIds(toggleCompareId(pin.listingId));
                      }}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: '1px solid #A5B4FC',
                        backgroundColor: inCmp ? '#EEF2FF' : '#FFFFFF',
                        color: '#4338CA',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {inCmp ? '✓ Compare' : '+ Compare'}
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <p style={{ margin: 0, fontSize: '13.5px', color: '#64748B' }}>
              No active pins in this map viewport. Try zooming out or switching
              city hubs above.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

const panBtnStyle = {
  width: '26px',
  height: '24px',
  border: '1px solid #E2E8F0',
  borderRadius: '5px',
  backgroundColor: '#FFFFFF',
  fontSize: '12px',
  fontWeight: 800,
  cursor: 'pointer',
  padding: 0,
} as const;

async function fetchSearchList(params: {
  readonly bboxParam: string;
  readonly center: GeoPoint;
  readonly activeMode: ModeKey;
  readonly categoryKey: string | null;
  readonly keywordQuery: string;
  readonly sort: SortOrder;
  readonly minPriceNum: number | undefined;
  readonly maxPriceNum: number | undefined;
  readonly attrQuery: Record<string, string>;
  readonly radiusFilter?: {
    readonly lat: number;
    readonly lng: number;
    readonly radiusKm: number;
  };
}): Promise<readonly ListingCardDto[]> {
  // Note: `/v1/search` returns `{ data: ListingCardDto[], meta: ... }`, and
  // `apiFetch` unwraps `.data` directly into `ListingCardDto[]`!
  const res = await apiFetch<ListingCardDto[] | SearchListingsResponse>(
    '/v1/search',
    {
      auth: false,
      query: {
        ...(params.radiusFilter
          ? {
              lat: Number(params.radiusFilter.lat.toFixed(5)),
              lng: Number(params.radiusFilter.lng.toFixed(5)),
              radiusKm: params.radiusFilter.radiusKm,
            }
          : {
              bbox: params.bboxParam,
              ...(params.sort === 'nearest'
                ? { lat: params.center.lat, lng: params.center.lng }
                : {}),
            }),
        mode: params.activeMode,
        ...(params.categoryKey ? { category: params.categoryKey } : {}),
        ...(params.keywordQuery ? { q: params.keywordQuery } : {}),
        sort: params.sort,
        ...(params.minPriceNum !== undefined
          ? { priceMin: params.minPriceNum }
          : {}),
        ...(params.maxPriceNum !== undefined
          ? { priceMax: params.maxPriceNum }
          : {}),
        limit: 20,
        ...params.attrQuery,
      },
    },
  );
  if (Array.isArray(res)) {
    return res;
  }
  return Array.isArray((res as SearchListingsResponse)?.data)
    ? (res as SearchListingsResponse).data
    : [];
}
