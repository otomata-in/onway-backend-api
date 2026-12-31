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
  type LocalityDto,
  type MapClusterDto,
  type MapPinDto,
  type MapViewportResponse,
  type ModeKey,
  type NlSearchParseResponse,
  type ParsedSearchChip,
  type PriceVerdict,
  type SafeMeetSpotDto,
  type SafeMeetSpotsResponse,
  type SearchAttributesMap,
  type SearchListingsResponse,
  type SortOrder,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../../components/LocaleProvider';
import { MapPricePin, ModePinIcon } from '../../components/MapPricePin';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatCompactInr,
  formatInr,
  readCompareIds,
  readWebSession,
  subscribeCompareIds,
  toggleCompareId,
} from '../../lib/consumerApi';
import {
  INDIAN_STATES_AND_UTS,
  INDIAN_STATE_CENTERS,
  MULTI_CITY_HUBS,
  PAN_INDIA_POPULAR_CITIES,
  resolveCityHub,
  resolveModeKey,
  resolvePanIndiaCity,
  type PanIndiaCityPreset,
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

export type GeoScope = 'viewport' | 'radius' | 'state' | 'india';
export type DistanceScope = GeoScope;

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

function verdictRank(verdict: PriceVerdict | undefined): number {
  switch (verdict) {
    case 'GOOD':
      return 3;
    case 'FAIR':
      return 2;
    case 'HIGH':
      return 1;
    default:
      return 0;
  }
}

export function layoutMapPinsForZoom(
  pins: readonly MapPinDto[],
  center: GeoPoint,
  zoom: number,
  widthPx: number,
  heightPx: number,
  _selectedPinId: string | null = null,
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

  // Deterministic selection-invariant priority (promoted > fair-price verdict > stable index)
  // so clicking/selecting any pin NEVER shifts or realigns neighboring pins.
  projected.sort((a, b) => {
    const aProm = a.pin.isPromoted ? 1 : 0;
    const bProm = b.pin.isPromoted ? 1 : 0;
    if (aProm !== bProm) return bProm - aProm;
    const aVerdict = verdictRank(a.pin.priceVerdict);
    const bVerdict = verdictRank(b.pin.priceVerdict);
    if (aVerdict !== bVerdict) return bVerdict - aVerdict;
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
    const hasHintLine = zoom >= 13 && Boolean(item.pin.title);
    const width = Math.max(66, Math.min(138, labelText.length * 7.6 + 38)) * scale;
    const height = (hasHintLine ? 36 : 28) * scale;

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

const MODE_I18N_KEYS: Readonly<Record<ModeKey, string>> = {
  all: 'modeAll',
  real_estate: 'modeRealEstate',
  motors: 'modeMotors',
  gadgets: 'modeGadgets',
  appliances: 'modeAppliances',
  furniture: 'modeFurniture',
  fashion: 'modeFashion',
  hobbies: 'modeHobbies',
  pets: 'modePets',
  commercial: 'modeCommercial',
  free: 'modeFree',
};

const EXPLORE_SORT_OPTIONS: readonly {
  readonly value: SortOrder;
  readonly labelKey: string;
}[] = [
  { value: 'relevance', labelKey: 'browseSortRelevance' },
  { value: 'nearest', labelKey: 'browseSortNearest' },
  { value: 'newest', labelKey: 'browseSortNewest' },
  { value: 'price_asc', labelKey: 'browseSortPriceAsc' },
  { value: 'price_desc', labelKey: 'browseSortPriceDesc' },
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

function resolveCardThumbUrl(
  card: ListingCardDto | null | undefined,
): string | null {
  return (
    card?.thumbnail?.variants?.card720 ??
    card?.thumbnail?.variants?.thumb320 ??
    null
  );
}

function blurHashToGradient(
  blurHash: string | null | undefined,
  accent: string,
): string {
  if (!blurHash || blurHash.length < 4) {
    return `linear-gradient(135deg, ${accent}22 0%, ${accent}44 100%)`;
  }
  let h1 = 0;
  let h2 = 0;
  for (let i = 0; i < blurHash.length; i += 1) {
    const c = blurHash.charCodeAt(i);
    h1 = (h1 * 31 + c) % 360;
    h2 = (h2 * 17 + c * 7) % 360;
  }
  return `linear-gradient(135deg, hsl(${h1}, 32%, 82%) 0%, hsl(${h2}, 30%, 68%) 100%)`;
}

type TranslateFn = ReturnType<typeof useT>;

function formatRelativeTime(
  isoDate: string | null | undefined,
  t: TranslateFn,
): string {
  if (!isoDate) return '';
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return t('timeJustNow');
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return t('timeMinutesAgo', { minutes: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t('timeHoursAgo', { hours: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 7) return t('timeDaysAgo', { days });
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function formatDistanceBadge(
  distanceMeters: number | null | undefined,
  t: TranslateFn,
  fromPoint?: GeoPoint | null,
  toPoint?: GeoPoint | null,
): string {
  let meters = distanceMeters ?? null;
  if (meters === null && fromPoint && toPoint) {
    meters = Math.round(haversineDistanceKm(fromPoint, toPoint) * 1000);
  }
  if (meters === null || meters < 0) return '';
  if (meters < 1000) {
    return t('distanceMeters', {
      meters: Math.max(50, Math.round(meters / 50) * 50),
    });
  }
  const km = meters / 1000;
  return t('distanceKilometers', {
    km: km < 10 ? km.toFixed(1) : Math.round(km),
  });
}

function getVerdictChip(
  verdict: PriceVerdict,
  t: TranslateFn,
): {
  readonly label: string;
  readonly color: string;
  readonly bg: string;
} | null {
  switch (verdict) {
    case 'GOOD':
      return { label: t('verdictGreatDeal'), color: '#15803D', bg: 'rgba(21, 128, 61, 0.14)' };
    case 'FAIR':
      return { label: t('verdictFairPrice'), color: '#0F766E', bg: 'rgba(15, 118, 110, 0.14)' };
    case 'HIGH':
      return { label: t('verdictAboveMarket'), color: '#D97706', bg: 'rgba(217, 119, 6, 0.14)' };
    default:
      return null;
  }
}

interface SpiderfyState {
  readonly center: GeoPoint;
  readonly pins: readonly MapPinDto[];
}

export default function ExploreMapPage() {
  const t = useT();
  const defaultHub = MULTI_CITY_HUBS[0]!;

  // Filter & NL Search State
  const [activeCity, setActiveCity] = useState<string>(defaultHub.key);
  const [activeMode, setActiveMode] = useState<ModeKey>('all');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(
    null,
  );
  const [categoriesByMode, setCategoriesByMode] = useState<
    Partial<Record<ModeKey, readonly CategoryNodeDto[]>>
  >({});
  const [loadingCategories, setLoadingCategories] = useState<boolean>(false);

  // Pan-India Jump-to-City / Locality Autocomplete & Compact Toolbar Popovers
  const [localityQuery, setLocalityQuery] = useState<string>('');
  const [selectedLocalityLabel, setSelectedLocalityLabel] = useState<string | null>(null);
  const [localitySuggestions, setLocalitySuggestions] = useState<readonly LocalityDto[]>([]);
  const [loadingLocalitySuggestions, setLoadingLocalitySuggestions] = useState<boolean>(false);
  const [locationMenuOpen, setLocationMenuOpen] = useState<boolean>(false);
  const [priceMenuOpen, setPriceMenuOpen] = useState<boolean>(false);
  const [draftMinPriceStr, setDraftMinPriceStr] = useState<string>('');
  const [draftMaxPriceStr, setDraftMaxPriceStr] = useState<string>('');
  const [overlaysMenuOpen, setOverlaysMenuOpen] = useState<boolean>(false);
  const [savingAlert, setSavingAlert] = useState<boolean>(false);
  const [alertNotice, setAlertNotice] = useState<string | null>(null);
  const locationMenuRef = useRef<HTMLDivElement | null>(null);
  const priceMenuRef = useRef<HTMLDivElement | null>(null);
  const overlaysMenuRef = useRef<HTMLDivElement | null>(null);

  // Mobile Ergonomics State (<= 900px)
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [listViewMode, setListViewMode] = useState<'list' | 'grid' | 'large'>('list');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('sellox_explore_list_view_v1');
      if (saved === 'list' || saved === 'grid' || saved === 'large') {
        setListViewMode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSetListViewMode = (mode: 'list' | 'grid' | 'large') => {
    setListViewMode(mode);
    try {
      window.localStorage.setItem('sellox_explore_list_view_v1', mode);
    } catch {
      // ignore storage errors
    }
  };

  // Opt-In Distance & State Scope Filter State (default: 'viewport' = Off / Free map browsing)
  const [distanceScope, setDistanceScope] = useState<DistanceScope>('viewport');
  const [selectedState, setSelectedState] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [distanceAnchor, setDistanceAnchor] = useState<GeoPoint | null>(null);
  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [gpsStatusNotice, setGpsStatusNotice] = useState<string | null>(null);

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
  }>({ width: 820, height: 540 });
  const [committedViewport, setCommittedViewport] = useState<{
    readonly center: GeoPoint;
    readonly zoom: number;
    readonly width: number;
    readonly height: number;
  }>({
    center: defaultHub.locality.center,
    zoom: 13,
    width: 820,
    height: 540,
  });
  const [pendingIdleSearch, setPendingIdleSearch] = useState<boolean>(false);
  const [tooManyDismissed, setTooManyDismissed] = useState<boolean>(false);
  const [hoveredPolygonId, setHoveredPolygonId] = useState<string | null>(null);
  const [spiderfyState, setSpiderfyState] = useState<SpiderfyState | null>(null);

  // Watchlist & Broken Image Fallback State
  const [watchedMap, setWatchedMap] = useState<Record<string, boolean>>({});
  const [watchlistBusyId, setWatchlistBusyId] = useState<string | null>(null);
  const [watchlistNotice, setWatchlistNotice] = useState<string | null>(null);
  const [brokenImgMap, setBrokenImgMap] = useState<Record<string, true>>({});

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const peekCardRefs = useRef<Record<string, HTMLElement | null>>({});
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const latestViewportRef = useRef({ center, zoom, viewportSize });
  latestViewportRef.current = { center, zoom, viewportSize };

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map(),
  );
  const pinchRef = useRef<{ initialDist: number; active: boolean }>({
    initialDist: 0,
    active: false,
  });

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
      setSpiderfyState(null);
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

  const [preZoomCamera, setPreZoomCamera] = useState<{
    center: GeoPoint;
    zoom: number;
    listingId: string;
  } | null>(null);

  const handleZoomToListing = useCallback(
    (
      listingId: string,
      point: GeoPoint,
      opts?: {
        isRealEstate?: boolean;
        hasBoundary?: boolean;
        boundary?: GeoPolygon | null;
      },
    ) => {
      let targetPoint = point;
      const ring = opts?.boundary?.coordinates?.[0];
      if (ring && ring.length >= 3) {
        const count =
          ring.length > 1 &&
          ring[0]?.[0] === ring[ring.length - 1]?.[0] &&
          ring[0]?.[1] === ring[ring.length - 1]?.[1]
            ? ring.length - 1
            : ring.length;
        if (count > 0) {
          let sumLng = 0;
          let sumLat = 0;
          for (let i = 0; i < count; i += 1) {
            sumLng += ring[i]![0]!;
            sumLat += ring[i]![1]!;
          }
          targetPoint = { lat: sumLat / count, lng: sumLng / count };
        }
      }
      const isPlotTarget = Boolean(opts?.hasBoundary || opts?.isRealEstate);
      const targetZoom = Math.min(
        MAX_EXPLORE_ZOOM,
        isPlotTarget ? Math.max(zoom, 17) : Math.max(zoom, 16),
      );
      setPreZoomCamera((prev) =>
        prev ?? {
          center: latestViewportRef.current.center,
          zoom: latestViewportRef.current.zoom,
          listingId,
        },
      );
      setSelectedPinId(listingId);
      setSelectedSafeSpot(null);
      setMobileView('map');
      setCenter(targetPoint);
      setZoom(targetZoom);
      commitViewportNow(targetPoint, targetZoom);
    },
    [commitViewportNow, zoom],
  );

  const handleZoomBack = useCallback(() => {
    if (!preZoomCamera) return;
    const { center: prevCenter, zoom: prevZoom } = preZoomCamera;
    setPreZoomCamera(null);
    setCenter(prevCenter);
    setZoom(prevZoom);
    commitViewportNow(prevCenter, prevZoom);
  }, [commitViewportNow, preZoomCamera]);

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
      const urlLat = Number(sp.get('lat'));
      const urlLng = Number(sp.get('lng'));
      const hasUrlCoords =
        sp.get('lat') !== null &&
        sp.get('lng') !== null &&
        Number.isFinite(urlLat) &&
        Number.isFinite(urlLng) &&
        urlLat >= -90 &&
        urlLat <= 90 &&
        urlLng >= -180 &&
        urlLng <= 180;
      const urlCity = sp.get('city');
      const matchedPanCity = urlCity ? resolvePanIndiaCity(urlCity) : null;
      if (hasUrlCoords) {
        const pt: GeoPoint = { lat: urlLat, lng: urlLng };
        setActiveCity('');
        setCenter(pt);
        setCommittedViewport((prev) => ({ ...prev, center: pt }));
      } else if (matchedPanCity) {
        setActiveCity(matchedPanCity.key);
        setCenter(matchedPanCity.center);
        setCommittedViewport((prev) => ({
          ...prev,
          center: matchedPanCity.center,
        }));
      } else if (urlCity && MULTI_CITY_HUBS.some((h) => h.key === urlCity)) {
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

  // Close open toolbar popovers on outside click or Escape key
  useEffect(() => {
    if (!locationMenuOpen && !priceMenuOpen && !overlaysMenuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        locationMenuOpen &&
        locationMenuRef.current &&
        !locationMenuRef.current.contains(target)
      ) {
        setLocationMenuOpen(false);
      }
      if (
        priceMenuOpen &&
        priceMenuRef.current &&
        !priceMenuRef.current.contains(target)
      ) {
        setPriceMenuOpen(false);
      }
      if (
        overlaysMenuOpen &&
        overlaysMenuRef.current &&
        !overlaysMenuRef.current.contains(target)
      ) {
        setOverlaysMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLocationMenuOpen(false);
        setPriceMenuOpen(false);
        setOverlaysMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [locationMenuOpen, priceMenuOpen, overlaysMenuOpen]);

  // Debounced Jump-to-City / Locality autocomplete (`GET /v1/localities/search?q=...`)
  useEffect(() => {
    const trimmed = localityQuery.trim();
    if (trimmed.length < 2) {
      setLocalitySuggestions([]);
      setLoadingLocalitySuggestions(false);
      return;
    }
    let cancelled = false;
    setLoadingLocalitySuggestions(true);
    const timer = setTimeout(async () => {
      try {
        let items: LocalityDto[] = [];
        try {
          const data = await apiFetch<LocalityDto[]>('/v1/localities/search', {
            method: 'GET',
            query: { q: trimmed, limit: 8 },
            auth: false,
            timeoutMs: 4000,
          });
          items = Array.isArray(data) ? data : [];
        } catch (err) {
          if (err instanceof ConsumerApiError && err.status === 404) {
            const fallback = await apiFetch<LocalityDto[]>('/v1/localities', {
              method: 'GET',
              query: { q: trimmed, limit: 8 },
              auth: false,
              timeoutMs: 4000,
            });
            items = Array.isArray(fallback) ? fallback : [];
          } else {
            throw err;
          }
        }
        if (!cancelled) {
          setLocalitySuggestions(items.slice(0, 8));
        }
      } catch {
        if (!cancelled) {
          setLocalitySuggestions([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingLocalitySuggestions(false);
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [localityQuery]);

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
  }, [mobileView]);

  // Mouse-wheel smooth zoom around center (non-passive listener)
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) >= 45) {
        const step = wheelAccumRef.current < 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        cancelIdleTimer();
        setSpiderfyState(null);
        setZoom((z) => clampExploreZoom(z + step));
        scheduleIdleSearch();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [cancelIdleTimer, scheduleIdleSearch, mobileView]);

  // Sync mobile Bottom Peek Carousel scroll when a pin is selected
  useEffect(() => {
    if (!selectedPinId) return;
    const node = peekCardRefs.current[selectedPinId];
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [selectedPinId]);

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
          setWatchedMap((prev) => {
            const next = { ...prev };
            for (const c of searchRes) {
              if (typeof c.isWatched === 'boolean' && !(c.id in next)) {
                next[c.id] = c.isWatched;
              }
            }
            return next;
          });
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

  const handleToggleWatchlist = useCallback(
    async (listingId: string) => {
      if (watchlistBusyId === listingId) return;
      const session = readWebSession();
      if (!session) {
        setWatchlistNotice(t('errorUnauthorized'));
        setTimeout(() => setWatchlistNotice(null), 3200);
        return;
      }
      const currentlyWatched = Boolean(watchedMap[listingId]);
      const nextWatched = !currentlyWatched;
      setWatchedMap((prev) => ({ ...prev, [listingId]: nextWatched }));
      setWatchlistBusyId(listingId);
      try {
        await apiFetch(`/v1/watchlist/${encodeURIComponent(listingId)}`, {
          method: nextWatched ? 'POST' : 'DELETE',
          auth: true,
        });
      } catch {
        setWatchedMap((prev) => ({ ...prev, [listingId]: currentlyWatched }));
        setWatchlistNotice(t('savedUnwatchError'));
        setTimeout(() => setWatchlistNotice(null), 3200);
      } finally {
        setWatchlistBusyId((curr) => (curr === listingId ? null : curr));
      }
    },
    [t, watchedMap, watchlistBusyId],
  );

  const handleLocateMe = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatusNotice(t('exploreGpsAcquireFailed'));
      setTimeout(() => setGpsStatusNotice(null), 3200);
      return;
    }
    setLocatingGps(true);
    setGpsStatusNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const gpsPoint: GeoPoint = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        const targetZoom = Math.max(latestViewportRef.current.zoom, 14);
        setUserLocation(gpsPoint);
        setActiveCity('');
        setSelectedLocalityLabel(null);
        setDistanceScope('viewport');
        setSelectedState('');
        setDistanceAnchor(null);
        setCenter(gpsPoint);
        setZoom(targetZoom);
        setLocationMenuOpen(false);
        commitViewportNow(gpsPoint, targetZoom);
        setLocatingGps(false);
      },
      () => {
        setLocatingGps(false);
        setGpsStatusNotice(t('exploreGpsPermissionBlocked'));
        setTimeout(() => setGpsStatusNotice(null), 3200);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [commitViewportNow, t]);

  const handleSelectPanIndiaCity = (cityPreset: PanIndiaCityPreset) => {
    setActiveCity(cityPreset.key);
    setSelectedLocalityLabel(null);
    setLocalityQuery('');
    setLocationMenuOpen(false);
    setDistanceScope('viewport');
    setSelectedState('');
    setDistanceAnchor(null);
    setCenter(cityPreset.center);
    setZoom(13);
    setSelectedPinId(null);
    setSpiderfyState(null);
    commitViewportNow(cityPreset.center, 13);
  };

  const handleJumpToLocality = (loc: LocalityDto) => {
    setLocalityQuery(`${loc.name}, ${loc.district}`);
    setSelectedLocalityLabel(loc.name);
    setLocationMenuOpen(false);
    setActiveCity('');
    setDistanceScope('viewport');
    setSelectedState('');
    setDistanceAnchor(null);
    setCenter(loc.center);
    setZoom(13);
    setSelectedPinId(null);
    setSpiderfyState(null);
    commitViewportNow(loc.center, 13);
  };

  const handleSelectStateScope = (stateName: string) => {
    setSelectedState(stateName);
    if (!stateName) {
      return;
    }
    const stateCenter = INDIAN_STATE_CENTERS[stateName];
    setActiveCity('');
    setSelectedLocalityLabel(null);
    setDistanceScope('state');
    setDistanceAnchor(null);
    setSelectedPinId(null);
    setSpiderfyState(null);
    if (stateCenter) {
      const pt: GeoPoint = { lat: stateCenter.lat, lng: stateCenter.lng };
      const targetZoom = clampExploreZoom(stateCenter.zoom);
      setCenter(pt);
      setZoom(targetZoom);
      commitViewportNow(pt, targetZoom);
    } else {
      commitViewportNow();
    }
  };

  const handleDistanceSelection = (value: string) => {
    setSelectedPinId(null);
    setSpiderfyState(null);
    if (value === 'viewport') {
      setDistanceScope('viewport');
      setSelectedState('');
      setDistanceAnchor(null);
      commitViewportNow();
      return;
    }
    if (value === 'state') {
      const nextState = selectedState || 'Maharashtra';
      handleSelectStateScope(nextState);
      return;
    }
    if (value === 'india') {
      setDistanceScope('india');
      setActiveCity('');
      setSelectedLocalityLabel(null);
      setSelectedState('');
      setDistanceAnchor(null);
      setLocationMenuOpen(false);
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
    setSelectedState('');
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
          : t('searchParseFallbackNotice'),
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
      setSpiderfyState(null);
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
      setSpiderfyState(null);
      setZoom((z) => clampExploreZoom(z + delta));
      scheduleIdleSearch();
    },
    [cancelIdleTimer, scheduleIdleSearch],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) {
      return;
    }
    cancelIdleTimer();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }

    activePointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });

    // Two-finger touch pinch-to-zoom initialization
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
      pinchRef.current = { initialDist: Math.max(10, dist), active: true };
      if (dragRef.current) {
        dragRef.current.dragging = false;
      }
      return;
    }

    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startCenter: center,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });
    }

    // Handle active two-finger pinch gesture
    if (pinchRef.current.active && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.y - pts[0]!.y);
      const ratio = dist / Math.max(10, pinchRef.current.initialDist);
      if (ratio >= 1.28) {
        pinchRef.current.initialDist = dist;
        setSpiderfyState(null);
        setZoom((z) => clampExploreZoom(z + 1));
      } else if (ratio <= 0.78) {
        pinchRef.current.initialDist = dist;
        setSpiderfyState(null);
        setZoom((z) => clampExploreZoom(z - 1));
      }
      return;
    }

    const st = dragRef.current;
    if (!st || !st.dragging) {
      return;
    }
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      st.moved = true;
      setSpiderfyState(null);
    }
    const startPx = lngLatToWorldPx(
      st.startCenter.lng,
      st.startCenter.lat,
      zoom,
    );
    setCenter(worldPxToLngLat(startPx.x - dx, startPx.y - dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore capture release error
    }

    if (pinchRef.current.active && activePointersRef.current.size < 2) {
      pinchRef.current = { initialDist: 0, active: false };
      scheduleIdleSearch();
      return;
    }

    const st = dragRef.current;
    if (st) {
      const didMove = st.moved;
      st.dragging = false;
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

  const spiderfyPinIds = useMemo(
    () => new Set(spiderfyState?.pins.map((p) => p.listingId) ?? []),
    [spiderfyState],
  );

  const nonSpiderfiedPins = useMemo(
    () =>
      spiderfyPinIds.size === 0
        ? visiblePins
        : visiblePins.filter((p) => !spiderfyPinIds.has(p.listingId)),
    [spiderfyPinIds, visiblePins],
  );

  const laidOutPins = useMemo(
    () =>
      layoutMapPinsForZoom(
        nonSpiderfiedPins,
        center,
        zoom,
        viewportSize.width,
        viewportSize.height,
      ),
    [
      center,
      nonSpiderfiedPins,
      viewportSize.height,
      viewportSize.width,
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

  const cardsById = useMemo(() => {
    const map = new Map<string, ListingCardDto>();
    for (const c of listItems) {
      map.set(c.id, c);
    }
    return map;
  }, [listItems]);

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

  const handleClusterClick = useCallback(
    (cluster: MapClusterDto) => {
      // At zoom >= 13 (or max zoom / tight co-located cluster), fan out spiderfy if matching pins exist
      if (zoom >= 13 || cluster.expandZoom <= zoom || zoom >= MAX_EXPLORE_ZOOM) {
        const insideBounds = visiblePins.filter(
          (p) =>
            p.publicLocation.lat >= cluster.bounds.minLat - 0.002 &&
            p.publicLocation.lat <= cluster.bounds.maxLat + 0.002 &&
            p.publicLocation.lng >= cluster.bounds.minLng - 0.002 &&
            p.publicLocation.lng <= cluster.bounds.maxLng + 0.002,
        );
        if (insideBounds.length >= 2) {
          setSpiderfyState({
            center: cluster.point,
            pins: insideBounds.slice(0, 10),
          });
          setSelectedSafeSpot(null);
          return;
        }
      }
      const nextZoom = clampExploreZoom(Math.max(zoom + 1, cluster.expandZoom));
      setCenter(cluster.point);
      setZoom(nextZoom);
      commitViewportNow(cluster.point, nextZoom);
    },
    [commitViewportNow, visiblePins, zoom],
  );

  const handlePinSelect = useCallback(
    (pin: MapPinDto) => {
      // At zoom >= 13, if >= 2 other pins are co-located within 16px, offer radial spiderfy
      if (zoom >= 13 && !spiderfyPinIds.has(pin.listingId)) {
        const clickedPx = projectGeoToViewport(
          pin.publicLocation,
          center,
          zoom,
          viewportSize.width,
          viewportSize.height,
        );
        const colocated = visiblePins.filter((other) => {
          const otherPx = projectGeoToViewport(
            other.publicLocation,
            center,
            zoom,
            viewportSize.width,
            viewportSize.height,
          );
          return Math.hypot(otherPx.x - clickedPx.x, otherPx.y - clickedPx.y) <= 16;
        });
        if (colocated.length >= 2) {
          setSpiderfyState({
            center: pin.publicLocation,
            pins: colocated.slice(0, 10),
          });
          setSelectedPinId(pin.listingId);
          setSelectedSafeSpot(null);
          return;
        }
      }
      setSelectedPinId(pin.listingId);
      setSelectedSafeSpot(null);
    },
    [center, spiderfyPinIds, viewportSize.height, viewportSize.width, visiblePins, zoom],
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
      : distanceScope === 'state'
        ? 'state'
        : distanceScope === 'india'
          ? 'india'
          : String(radiusKm);

  const activeFilterCount =
    (activeMode !== 'all' ? 1 : 0) +
    (selectedCategoryKey ? 1 : 0) +
    (distanceScope !== 'viewport' ? 1 : 0) +
    (minPriceStr || maxPriceStr ? 1 : 0) +
    (showSafeSpots ? 1 : 0) +
    (showHeatmap ? 1 : 0);

  const hasActiveFilters =
    activeFilterCount > 0 ||
    nlInput.trim().length > 0 ||
    keywordQuery.length > 0 ||
    parsedChips.length > 0 ||
    Object.keys(parsedAttributes).length > 0;

  const activeOverlaysCount = (showSafeSpots ? 1 : 0) + (showHeatmap ? 1 : 0);

  const locationPillLabel = useMemo(() => {
    if (distanceScope === 'india') return t('exploreAllIndiaLabel');
    if (distanceScope === 'state' && selectedState) return selectedState;
    if (selectedLocalityLabel) return selectedLocalityLabel;
    if (activeCity) {
      const panMatch = PAN_INDIA_POPULAR_CITIES.find((c) => c.key === activeCity);
      if (panMatch) return panMatch.label;
      const hubMatch = MULTI_CITY_HUBS.find((h) => h.key === activeCity);
      if (hubMatch) return hubMatch.label;
    }
    if (userLocation) return t('exploreMyLocation');
    return t('exploreOffMapArea');
  }, [activeCity, distanceScope, selectedLocalityLabel, selectedState, t, userLocation]);

  const pricePillLabel = useMemo(() => {
    if (minPriceNum !== undefined && maxPriceNum !== undefined) {
      return `${formatCompactInr(minPriceNum)} – ${formatCompactInr(maxPriceNum)}`;
    }
    if (minPriceNum !== undefined) {
      return `≥ ${formatCompactInr(minPriceNum)}`;
    }
    if (maxPriceNum !== undefined) {
      return `≤ ${formatCompactInr(maxPriceNum)}`;
    }
    return 'Price: Any';
  }, [maxPriceNum, minPriceNum]);

  const handleSaveSearchAlert = useCallback(async () => {
    if (savingAlert) return;
    const session = readWebSession();
    if (!session) {
      setAlertNotice(t('errorUnauthorized'));
      setOverlaysMenuOpen(false);
      setTimeout(() => setAlertNotice(null), 3600);
      return;
    }
    setSavingAlert(true);
    try {
      const modeLabel = activeTheme.label;
      const queryPart = keywordQuery.trim() || nlInput.trim();
      const alertName = `${modeLabel}${queryPart ? `: ${queryPart}` : ''} · ${locationPillLabel}`.slice(0, 80);
      await apiFetch('/v1/saved-searches', {
        method: 'POST',
        auth: true,
        body: {
          name: alertName,
          modeKey: activeMode,
          queryText: queryPart.length > 0 ? queryPart : null,
          filtersJson: {
            ...(selectedCategoryKey ? { category: selectedCategoryKey } : {}),
            ...(minPriceNum !== undefined ? { priceMin: minPriceNum } : {}),
            ...(maxPriceNum !== undefined ? { priceMax: maxPriceNum } : {}),
            ...parsedAttributes,
          },
          center: { lat: center.lat, lng: center.lng },
          radiusKm: distanceScope === 'radius' ? radiusKm : 15,
          alertFrequency: 'INSTANT',
        },
      });
      setAlertNotice(`Saved alert "${alertName}" — instant notifications enabled.`);
      setOverlaysMenuOpen(false);
      setTimeout(() => setAlertNotice(null), 4000);
    } catch (err) {
      setAlertNotice(
        err instanceof ConsumerApiError
          ? err.message
          : t('alertsUpdateError'),
      );
      setTimeout(() => setAlertNotice(null), 3600);
    } finally {
      setSavingAlert(false);
    }
  }, [
    activeMode,
    activeTheme.label,
    center.lat,
    center.lng,
    distanceScope,
    keywordQuery,
    locationPillLabel,
    maxPriceNum,
    minPriceNum,
    nlInput,
    parsedAttributes,
    radiusKm,
    savingAlert,
    selectedCategoryKey,
    t,
  ]);

  const handleResetAllFilters = () => {
    setActiveMode('all');
    setSelectedCategoryKey(null);
    setDistanceScope('viewport');
    setSelectedState('');
    setDistanceAnchor(null);
    setMinPriceStr('');
    setMaxPriceStr('');
    setDraftMinPriceStr('');
    setDraftMaxPriceStr('');
    setNlInput('');
    setKeywordQuery('');
    setParsedAttributes({});
    setParsedChips([]);
    setParseMeta(null);
    setParseError(null);
    setShowSafeSpots(false);
    setShowHeatmap(false);
    setSelectedPinId(null);
    setSpiderfyState(null);
    setPriceMenuOpen(false);
    setOverlaysMenuOpen(false);
  };

  const peekEntries = useMemo(() => {
    if (listItems.length > 0) {
      return listItems.slice(0, 20).map((card) => ({
        id: card.id,
        card,
        pin: visiblePins.find((p) => p.listingId === card.id) ?? null,
      }));
    }
    return visiblePins.slice(0, 20).map((pin) => ({
      id: pin.listingId,
      card: cardsById.get(pin.listingId) ?? null,
      pin,
    }));
  }, [cardsById, listItems, visiblePins]);

  const resultsCount = listItems.length > 0 ? listItems.length : visiblePins.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <style>{`
        .sx-explore-mobile-bar {
          display: none;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          width: 100%;
        }
        .sx-explore-filters-body {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .sx-explore-map-canvas {
          height: 580px;
        }
        .sx-explore-desktop-preview {
          display: block;
        }
        .sx-explore-mobile-peek {
          display: none;
        }
        .sx-toolbar-select {
          height: 32px;
          padding: 0 24px 0 9px;
          border-radius: 8px;
          border: 1px solid var(--sx-border);
          background-color: var(--sx-surface);
          color: var(--sx-ink);
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          max-width: 185px;
        }
        .sx-toolbar-pill {
          height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid var(--sx-border);
          background-color: var(--sx-surface);
          color: var(--sx-ink);
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          white-space: nowrap;
        }
        .sx-toolbar-popover {
          position: absolute;
          top: calc(100% + 6px);
          z-index: 70;
          background-color: var(--sx-surface);
          border: 1px solid var(--sx-border);
          border-radius: 12px;
          box-shadow: var(--sx-shadow-lg, 0 14px 36px rgba(15, 23, 42, 0.18));
          padding: 10px;
        }
        @media (max-width: 900px) {
          .sx-explore-mobile-bar {
            display: flex;
          }
          .sx-explore-filters-body[data-open="false"] {
            display: none;
          }
          .sx-explore-filters-body[data-open="true"] {
            padding-top: 8px;
            border-top: 1px solid var(--sx-border-subtle);
          }
          .sx-explore-grid {
            grid-template-columns: 1fr !important;
          }
          .sx-explore-map-pane[data-mobile-hidden="true"] {
            display: none !important;
          }
          .sx-explore-list-pane[data-mobile-hidden="true"] {
            display: none !important;
          }
          .sx-explore-map-canvas {
            height: min(68vh, 520px);
          }
          .sx-explore-desktop-preview {
            display: none !important;
          }
          .sx-explore-mobile-peek {
            display: flex;
          }
        }
      `}</style>

      {/* Compact 2-Row Explore Toolbar */}
      <section
        aria-labelledby="explore-map-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: `1px solid ${activeTheme.border}`,
          borderRadius: '14px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          boxShadow: 'var(--sx-shadow-sm)',
        }}
      >
        <h1
          id="explore-map-heading"
          style={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: 0,
            margin: '-1px',
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        >
          {t('navExplore')}
        </h1>

        {/* ROW 1: Unified Location Dropdown + AI NL Search Bar + Compare Tray + Mobile Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {/* Unified Location Dropdown Pill */}
          <div ref={locationMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={locationMenuOpen}
              onClick={() => {
                setLocationMenuOpen((v) => !v);
                setPriceMenuOpen(false);
                setOverlaysMenuOpen(false);
              }}
              className="sx-toolbar-pill"
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '10px',
                borderColor: locationMenuOpen
                  ? activeTheme.accent
                  : 'var(--sx-border)',
                backgroundColor: locationMenuOpen
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                maxWidth: '180px',
              }}
            >
              <span aria-hidden="true">📍</span>
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {locationPillLabel}
              </span>
              <span style={{ fontSize: '10px', color: 'var(--sx-ink-muted)' }}>
                ▾
              </span>
            </button>

            {locationMenuOpen ? (
              <div
                role="dialog"
                aria-label="Choose location, city, or locality"
                className="sx-toolbar-popover"
                style={{
                  left: 0,
                  width: 'min(340px, 90vw)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                {/* Quick GPS & All India Actions */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button
                    type="button"
                    disabled={locatingGps}
                    onClick={() => handleLocateMe()}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-brand-border)',
                      backgroundColor: 'var(--sx-brand-soft)',
                      color: 'var(--sx-brand)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: locatingGps ? 'wait' : 'pointer',
                    }}
                  >
                    {locatingGps ? t('statusLoading') : `📍 ${t('exploreMyLocation')}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDistanceSelection('india')}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: `1px solid ${
                        distanceScope === 'india'
                          ? 'var(--sx-brand)'
                          : 'var(--sx-border)'
                      }`,
                      backgroundColor:
                        distanceScope === 'india'
                          ? 'var(--sx-brand)'
                          : 'var(--sx-surface-subtle)',
                      color:
                        distanceScope === 'india' ? '#FFFFFF' : 'var(--sx-ink)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    🇮🇳 {t('exploreAllIndiaLabel')}
                  </button>
                </div>

                {/* Live Jump to Any City / Locality Search Box */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <input
                    type="search"
                    value={localityQuery}
                    onChange={(e) => setLocalityQuery(e.target.value)}
                    placeholder={t('onboardingLocalitySearchHint')}
                    aria-label={t('onboardingLocalitySearchHint')}
                    style={{
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      boxSizing: 'border-box',
                    }}
                  />
                  {localityQuery.trim().length >= 2 &&
                  (loadingLocalitySuggestions || localitySuggestions.length > 0) ? (
                    <div
                      role="listbox"
                      aria-label="Locality jump suggestions"
                      style={{
                        maxHeight: '168px',
                        overflowY: 'auto',
                        border: '1px solid var(--sx-border-subtle)',
                        borderRadius: '8px',
                        backgroundColor: 'var(--sx-surface)',
                        padding: '4px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                      }}
                    >
                      {loadingLocalitySuggestions ? (
                        <div
                          style={{
                            padding: '6px 8px',
                            fontSize: '12px',
                            color: 'var(--sx-ink-muted)',
                          }}
                        >
                          {t('statusLoading')}
                        </div>
                      ) : (
                        localitySuggestions.map((loc) => (
                          <button
                            key={loc.id}
                            type="button"
                            role="option"
                            aria-selected="false"
                            onClick={() => handleJumpToLocality(loc)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '6px 8px',
                              borderRadius: '6px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: 'var(--sx-ink)',
                              fontSize: '12px',
                              cursor: 'pointer',
                            }}
                          >
                            <strong>{loc.name}</strong>{' '}
                            <span style={{ color: 'var(--sx-ink-muted)' }}>
                              · {loc.district}, {loc.state}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Popular Cities Compact Grid */}
                <div>
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--sx-ink-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      marginBottom: '6px',
                    }}
                  >
                    Popular Cities
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: '5px',
                    }}
                  >
                    {PAN_INDIA_POPULAR_CITIES.map((cityPreset) => {
                      const active = activeCity === cityPreset.key;
                      return (
                        <button
                          key={cityPreset.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectPanIndiaCity(cityPreset)}
                          style={{
                            padding: '6px 6px',
                            borderRadius: '7px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            border: `1px solid ${
                              active ? 'var(--sx-brand)' : 'var(--sx-border)'
                            }`,
                            backgroundColor: active
                              ? 'var(--sx-brand)'
                              : 'var(--sx-surface-subtle)',
                            color: active ? '#FFFFFF' : 'var(--sx-ink)',
                            cursor: 'pointer',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {cityPreset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* AI Natural-Language Search Bar (`POST /v1/search/parse`) */}
          <form
            onSubmit={(e) => void handleParseNaturalLanguage(e)}
            role="search"
            aria-label="Natural Language AI Marketplace Search"
            style={{
              flex: '1 1 240px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              minWidth: 0,
            }}
          >
            <input
              type="search"
              value={nlInput}
              onChange={(e) => setNlInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
              style={{
                flex: '1 1 auto',
                minWidth: 0,
                height: '36px',
                padding: '0 12px',
                borderRadius: '10px',
                border: `1.5px solid ${activeTheme.border}`,
                backgroundColor: 'var(--sx-surface-subtle)',
                fontSize: '13.5px',
                color: 'var(--sx-ink)',
              }}
            />
            <button
              type="submit"
              disabled={parsingNl}
              style={{
                height: '36px',
                padding: '0 14px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeTheme.accent,
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                cursor: parsingNl ? 'wait' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {parsingNl ? t('statusLoading') : `✨ ${t('actionSearch')}`}
            </button>
          </form>

          {compareIds.length > 0 ? (
            <Link
              href={`/compare?ids=${encodeURIComponent(compareIds.join(','))}`}
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-brand)',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '12.5px',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              {t('compareTitleWithCount', { count: compareIds.length })} →
            </Link>
          ) : null}

          {/* Mobile Compact Controls (<= 900px): [Map | List] + [Filters (N)] */}
          <div
            className="sx-explore-mobile-bar"
            role="region"
            aria-label="Mobile Explore Controls"
          >
            <div
              role="group"
              aria-label="Map or List view toggle"
              style={{
                display: 'inline-flex',
                padding: '2px',
                borderRadius: '999px',
                backgroundColor: 'var(--sx-surface-elevated)',
                border: '1px solid var(--sx-border)',
              }}
            >
              <button
                type="button"
                aria-pressed={mobileView === 'map'}
                onClick={() => setMobileView('map')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor:
                    mobileView === 'map' ? activeTheme.accent : 'transparent',
                  color:
                    mobileView === 'map' ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                🗺 {t('actionMapView')}
              </button>
              <button
                type="button"
                aria-pressed={mobileView === 'list'}
                onClick={() => setMobileView('list')}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: 'none',
                  backgroundColor:
                    mobileView === 'list' ? activeTheme.accent : 'transparent',
                  color:
                    mobileView === 'list' ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                  fontSize: '12px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                ☰ {t('exploreListView')} ({resultsCount})
              </button>
            </div>

            <button
              type="button"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((v) => !v)}
              style={{
                padding: '6px 11px',
                borderRadius: '999px',
                border: `1px solid ${
                  mobileFiltersOpen || activeFilterCount > 0
                    ? activeTheme.accent
                    : 'var(--sx-border)'
                }`,
                backgroundColor: mobileFiltersOpen
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface-subtle)',
                color: mobileFiltersOpen
                  ? activeTheme.accent
                  : 'var(--sx-ink)',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <span>⚙ {t('actionFilter')}</span>
              {activeFilterCount > 0 ? (
                <span
                  style={{
                    minWidth: '17px',
                    height: '17px',
                    padding: '0 4px',
                    borderRadius: '999px',
                    backgroundColor: activeTheme.accent,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {activeFilterCount}
                </span>
              ) : null}
              <span style={{ fontSize: '9px' }}>
                {mobileFiltersOpen ? '▲' : '▼'}
              </span>
            </button>
          </div>
        </div>

        {/* Compact Parsed NL Filter Chips (only shown when active) */}
        {parsedChips.length > 0 || parseMeta ? (
          <div
            aria-label="Parsed Search Filter Chips"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              borderRadius: '8px',
              backgroundColor: 'var(--sx-surface-elevated)',
              border: `1px solid ${activeTheme.border}`,
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                color: activeTheme.accent,
                textTransform: 'uppercase',
              }}
            >
              {t('searchParsedFiltersLabel')}
              {parseMeta
                ? ` (${Math.round(parseMeta.confidence * 100)}%)`
                : ''}
              :
            </span>
            {parsedChips.map((chip) => (
              <span
                key={chip.key}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--sx-surface)',
                  border: `1px solid ${activeTheme.border}`,
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                }}
              >
                <span style={{ color: 'var(--sx-ink-muted)', fontSize: '10.5px' }}>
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
                      color: 'var(--sx-ink-muted)',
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
          <div style={{ fontSize: '12px', color: 'var(--sx-warning)', fontWeight: 600 }}>
            {parseError}
          </div>
        ) : null}

        {/* ROW 2: Compact Dropdown Filter Strip (Single row on desktop, collapsible on mobile) */}
        <div
          className="sx-explore-filters-body"
          data-open={mobileFiltersOpen ? 'true' : 'false'}
          role="region"
          aria-label="Explore Filters"
        >
          {/* Mode <select> */}
          <select
            id="explore-mode"
            aria-label="Marketplace Mode"
            value={activeMode}
            onChange={(e) => {
              setActiveMode(e.target.value as ModeKey);
              setSelectedCategoryKey(null);
              setSelectedPinId(null);
              setSpiderfyState(null);
            }}
            className="sx-toolbar-select"
            style={{
              borderColor:
                activeMode !== 'all' ? activeTheme.accent : 'var(--sx-border)',
              backgroundColor:
                activeMode !== 'all'
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface)',
              color: activeMode !== 'all' ? activeTheme.accent : 'var(--sx-ink)',
              fontWeight: 700,
            }}
          >
            {MODE_KEYS.map((modeKey) => (
              <option key={modeKey} value={modeKey}>
                {t(MODE_I18N_KEYS[modeKey])}
              </option>
            ))}
          </select>

          {/* Sub-Category <select> (shown cleanly when activeMode !== 'all' and categories exist) */}
          {activeMode !== 'all' &&
          (loadingCategories || activeModeCategories.length > 0) ? (
            <select
              id="explore-subcategory"
              aria-label="Sub-Category"
              value={selectedCategoryKey ?? ''}
              disabled={loadingCategories && activeModeCategories.length === 0}
              onChange={(e) => {
                setSelectedCategoryKey(e.target.value || null);
                setSelectedPinId(null);
              }}
              className="sx-toolbar-select"
              style={{
                borderColor: selectedCategoryKey
                  ? activeTheme.accent
                  : 'var(--sx-border)',
                backgroundColor: selectedCategoryKey
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface)',
                color: selectedCategoryKey
                  ? activeTheme.accent
                  : 'var(--sx-ink)',
              }}
            >
              <option value="">
                {loadingCategories && activeModeCategories.length === 0
                  ? t('statusLoading')
                  : `${t('exploreAllSubCategories')} ${t(MODE_I18N_KEYS[activeMode])}`}
              </option>
              {activeModeCategories.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.name}
                  {typeof cat.activeCountApprox === 'number' &&
                  cat.activeCountApprox > 0
                    ? ` (${cat.activeCountApprox})`
                    : ''}
                </option>
              ))}
            </select>
          ) : null}

          {/* Area / Distance <select> */}
          <select
            id="explore-distance"
            aria-label="Area or Distance Radius"
            value={distanceSelectValue}
            onChange={(e) => handleDistanceSelection(e.target.value)}
            className="sx-toolbar-select"
            style={{
              borderColor:
                distanceScope !== 'viewport'
                  ? 'var(--sx-brand)'
                  : 'var(--sx-border)',
              backgroundColor:
                distanceScope !== 'viewport'
                  ? 'var(--sx-brand-soft)'
                  : 'var(--sx-surface)',
              color:
                distanceScope !== 'viewport'
                  ? 'var(--sx-brand)'
                  : 'var(--sx-ink)',
              fontWeight: 700,
            }}
          >
            <option value="viewport">{t('exploreOffMapArea')}</option>
            {DISTANCE_RADIUS_STEPS.map((km) => (
              <option key={km} value={String(km)}>
                {t('exploreRadiusKm', { km })}
              </option>
            ))}
            <option value="state">{t('exploreStateScopeLabel')}</option>
            <option value="india">{t('exploreAllIndiaLabel')}</option>
          </select>

          {/* State <select> (shown only when distanceScope === 'state') */}
          {distanceScope === 'state' ? (
            <select
              id="explore-state-scope"
              aria-label={t('exploreSelectStateHint')}
              value={selectedState}
              onChange={(e) => handleSelectStateScope(e.target.value)}
              className="sx-toolbar-select"
              style={{
                borderColor: 'var(--sx-brand)',
                backgroundColor: 'var(--sx-brand-soft)',
                color: 'var(--sx-brand)',
                fontWeight: 700,
              }}
            >
              <option value="">{t('exploreSelectStateHint')}</option>
              {INDIAN_STATES_AND_UTS.map((stateName) => (
                <option key={stateName} value={stateName}>
                  {stateName}
                </option>
              ))}
            </select>
          ) : null}

          {/* Price Popover Pill */}
          <div ref={priceMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={priceMenuOpen}
              onClick={() => {
                if (!priceMenuOpen) {
                  setDraftMinPriceStr(minPriceStr);
                  setDraftMaxPriceStr(maxPriceStr);
                }
                setPriceMenuOpen((v) => !v);
                setLocationMenuOpen(false);
                setOverlaysMenuOpen(false);
              }}
              className="sx-toolbar-pill"
              style={{
                borderColor:
                  minPriceStr || maxPriceStr || priceMenuOpen
                    ? 'var(--sx-brand)'
                    : 'var(--sx-border)',
                backgroundColor:
                  minPriceStr || maxPriceStr
                    ? 'var(--sx-brand-soft)'
                    : 'var(--sx-surface)',
                color:
                  minPriceStr || maxPriceStr
                    ? 'var(--sx-brand)'
                    : 'var(--sx-ink)',
              }}
            >
              <span>{pricePillLabel}</span>
              <span style={{ fontSize: '10px', opacity: 0.75 }}>▾</span>
            </button>

            {priceMenuOpen ? (
              <div
                role="dialog"
                aria-label="Price range filter"
                className="sx-toolbar-popover"
                style={{
                  left: 0,
                  width: '250px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  Price Range (INR)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={draftMinPriceStr}
                    onChange={(e) => setDraftMinPriceStr(e.target.value)}
                    placeholder="Min ₹"
                    aria-label="Minimum price INR"
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      borderRadius: '7px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                    }}
                  />
                  <span style={{ color: 'var(--sx-ink-muted)', fontSize: '12px' }}>
                    –
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={draftMaxPriceStr}
                    onChange={(e) => setDraftMaxPriceStr(e.target.value)}
                    placeholder="Max ₹"
                    aria-label="Maximum price INR"
                    style={{
                      width: '100%',
                      padding: '6px 8px',
                      borderRadius: '7px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftMinPriceStr('');
                      setDraftMaxPriceStr('');
                      setMinPriceStr('');
                      setMaxPriceStr('');
                      setPriceMenuOpen(false);
                    }}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '7px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink-secondary)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t('actionClear')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMinPriceStr(draftMinPriceStr.trim());
                      setMaxPriceStr(draftMaxPriceStr.trim());
                      setPriceMenuOpen(false);
                    }}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: '7px',
                      border: 'none',
                      backgroundColor: activeTheme.accent,
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {t('actionApply')}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Sort <select> */}
          <select
            id="explore-sort"
            aria-label={t('actionSort')}
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOrder)}
            className="sx-toolbar-select"
          >
            {EXPLORE_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.labelKey)}
              </option>
            ))}
          </select>

          {/* Overlays Popover Pill */}
          <div ref={overlaysMenuRef} style={{ position: 'relative' }}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={overlaysMenuOpen}
              onClick={() => {
                setOverlaysMenuOpen((v) => !v);
                setLocationMenuOpen(false);
                setPriceMenuOpen(false);
              }}
              className="sx-toolbar-pill"
              style={{
                borderColor:
                  activeOverlaysCount > 0 || overlaysMenuOpen
                    ? 'var(--sx-brand)'
                    : 'var(--sx-border)',
                backgroundColor:
                  activeOverlaysCount > 0
                    ? 'var(--sx-brand-soft)'
                    : 'var(--sx-surface)',
                color:
                  activeOverlaysCount > 0
                    ? 'var(--sx-brand)'
                    : 'var(--sx-ink)',
              }}
            >
              <span>
                Overlays{activeOverlaysCount > 0 ? ` (${activeOverlaysCount})` : ''}
              </span>
              <span style={{ fontSize: '10px', opacity: 0.75 }}>▾</span>
            </button>

            <div
              role="dialog"
              aria-label="Map overlays and alerts"
              hidden={!overlaysMenuOpen}
              className="sx-toolbar-popover"
              style={{
                right: 0,
                width: '236px',
                display: overlaysMenuOpen ? 'flex' : 'none',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  cursor: 'pointer',
                  padding: '4px 2px',
                }}
              >
                <input
                  type="checkbox"
                  checked={showHeatmap}
                  onChange={(e) => setShowHeatmap(e.target.checked)}
                />
                <span>🔥 {t('exploreHeatmapTitle')}</span>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  cursor: 'pointer',
                  padding: '4px 2px',
                }}
              >
                <input
                  type="checkbox"
                  checked={showSafeSpots}
                  onChange={(e) => setShowSafeSpots(e.target.checked)}
                />
                <span>
                  🛡 {t('exploreSafeMeetSpot')} {showSafeSpots ? `(${safeSpots.length})` : ''}
                </span>
              </label>

              <div
                style={{
                  borderTop: '1px solid var(--sx-border-subtle)',
                  paddingTop: '8px',
                }}
              >
                <button
                  type="button"
                  disabled={savingAlert}
                  onClick={() => void handleSaveSearchAlert()}
                  style={{
                    width: '100%',
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-brand-border)',
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: 'var(--sx-brand)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: savingAlert ? 'wait' : 'pointer',
                  }}
                >
                  {savingAlert ? t('statusLoading') : `🔔 ${t('exploreLassoSaveArea')}`}
                </button>
              </div>
            </div>
          </div>

          {/* Reset button (shown only when filters are active) */}
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetAllFilters}
              className="sx-toolbar-pill"
              style={{
                borderColor: 'var(--sx-border)',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink-secondary)',
              }}
            >
              {t('browseReset')}
            </button>
          ) : null}
        </div>

        {watchlistNotice || gpsStatusNotice || alertNotice ? (
          <div
            role="status"
            style={{
              padding: '7px 11px',
              borderRadius: '8px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
              color: 'var(--sx-ink)',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            {alertNotice ?? watchlistNotice ?? gpsStatusNotice}
          </div>
        ) : null}
      </section>

      {/* Split Layout: Interactive Slippy-Tile Map + Synchronized Viewport Results */}
      <div
        className="sx-explore-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(320px, 1.65fr) minmax(300px, 1fr)',
          gap: '18px',
          alignItems: 'start',
        }}
      >
        {/* Interactive OpenStreetMap Slippy-Tile Viewport Canvas */}
        <section
          className="sx-explore-map-pane"
          data-mobile-hidden={mobileView === 'list' ? 'true' : 'false'}
          aria-label="Interactive OpenStreetMap Viewport"
          style={{
            backgroundColor: 'var(--sx-surface-elevated)',
            borderRadius: '16px',
            border: '1px solid var(--sx-border)',
            overflow: 'hidden',
            position: 'relative',
            boxShadow: 'var(--sx-shadow-sm)',
          }}
        >
          <div
            ref={mapContainerRef}
            className="sx-explore-map-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              position: 'relative',
              width: '100%',
              overflow: 'hidden',
              backgroundColor: 'var(--sx-surface-elevated)',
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

            {/* 2.5. Opt-In Distance Radius Circle Overlay */}
            {distanceScope === 'radius' && distanceAnchor
              ? (() => {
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
                        {t('exploreRadiusKm', { km: radiusKm })}
                      </text>
                    </svg>
                  );
                })()
              : null}

            {/* 2.75. Amber ~400m Privacy Circle around Selected APPROXIMATE Pin */}
            {selectedPin && selectedPin.locationPrecision === 'APPROXIMATE'
              ? (() => {
                  const pt = projectGeoToViewport(
                    selectedPin.publicLocation,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  const privacyRadiusPx = Math.max(
                    22,
                    400 / metersPerPixelAtLat(selectedPin.publicLocation.lat, zoom),
                  );
                  return (
                    <svg
                      aria-label="Approximate 400m privacy area"
                      width={viewportSize.width}
                      height={viewportSize.height}
                      viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        pointerEvents: 'none',
                        zIndex: 9,
                      }}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={privacyRadiusPx}
                        fill="rgba(217, 119, 6, 0.14)"
                        stroke="#D97706"
                        strokeWidth={2}
                        strokeDasharray="6 4"
                      />
                      <rect
                        x={pt.x - 42}
                        y={pt.y + privacyRadiusPx - 10}
                        width={84}
                        height={18}
                        rx={9}
                        fill="rgba(180, 83, 9, 0.92)"
                      />
                      <text
                        x={pt.x}
                        y={pt.y + privacyRadiusPx + 2.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={9.5}
                        fontWeight={800}
                      >
                        {t('approximateAreaHint', { meters: 400 })}
                      </text>
                    </svg>
                  );
                })()
              : null}

            {/* 2.9. Blue GPS "My Location" Dot + Accuracy Halo */}
            {userLocation
              ? (() => {
                  const gpsPx = projectGeoToViewport(
                    userLocation,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  if (
                    gpsPx.x < -30 ||
                    gpsPx.x > viewportSize.width + 30 ||
                    gpsPx.y < -30 ||
                    gpsPx.y > viewportSize.height + 30
                  ) {
                    return null;
                  }
                  return (
                    <div
                      aria-label="Your current GPS location"
                      title="Your location"
                      style={{
                        position: 'absolute',
                        left: `${gpsPx.x}px`,
                        top: `${gpsPx.y}px`,
                        transform: 'translate(-50%, -50%)',
                        width: '36px',
                        height: '36px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(37, 99, 235, 0.18)',
                        border: '1px solid rgba(37, 99, 235, 0.35)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                        zIndex: 11,
                      }}
                    >
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '999px',
                          backgroundColor: '#2563EB',
                          border: '2.5px solid #FFFFFF',
                          boxShadow: '0 1px 6px rgba(37, 99, 235, 0.6)',
                        }}
                      />
                    </div>
                  );
                })()
              : null}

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
                        stroke={
                          isHovered || isSelected ? '#0F172A' : pTheme.accent
                        }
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

            {/* 4. Cluster Count + minPrice Pills (Zoom In or Spiderfy Fan-Out at z >= 13) */}
            {clusters.map((cluster) => {
              const pos = projectGeoToViewport(
                cluster.point,
                center,
                zoom,
                viewportSize.width,
                viewportSize.height,
              );
              const hasMinPrice = cluster.minPriceInr !== null;
              return (
                <button
                  key={cluster.clusterId}
                  type="button"
                  onClick={() => handleClusterClick(cluster)}
                  title={`${cluster.count} listings${
                    hasMinPrice
                      ? ` · from ${formatCompactInr(cluster.minPriceInr!)}`
                      : ''
                  } — Click to ${zoom >= 13 ? 'fan out' : 'zoom in'}`}
                  style={{
                    position: 'absolute',
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    transform: 'translate(-50%, -50%)',
                    minWidth: hasMinPrice ? '64px' : '40px',
                    padding: hasMinPrice ? '5px 10px' : '8px 10px',
                    borderRadius: '999px',
                    backgroundColor: activeTheme.accent,
                    color: '#FFFFFF',
                    border: '2.5px solid #FFFFFF',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.34)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    lineHeight: 1.1,
                    zIndex: 12,
                  }}
                >
                  <span
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 900,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {cluster.count}
                  </span>
                  {hasMinPrice ? (
                    <span
                      style={{
                        fontSize: '9.5px',
                        fontWeight: 700,
                        opacity: 0.94,
                        whiteSpace: 'nowrap',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      from {formatCompactInr(cluster.minPriceInr!)}
                    </span>
                  ) : null}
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

            {/* 5. Non-Overlapping Zoom-Scaled MapPricePin Components */}
            {laidOutPins.map((lp) => {
              const { pin } = lp;
              const isSelected = selectedPinId === pin.listingId;
              return (
                <MapPricePin
                  key={pin.listingId}
                  pin={pin}
                  isSelected={isSelected}
                  zoom={zoom}
                  scale={lp.scale}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePinSelect(pin);
                  }}
                  style={{
                    position: 'absolute',
                    left: `${lp.labelX}px`,
                    top: `${lp.labelY}px`,
                    zIndex: isSelected ? 26 : 15,
                  }}
                />
              );
            })}

            {/* 5.5. Radial Spiderfy Fan-Out Overlay (Tight / Co-located Clusters at z >= 13) */}
            {spiderfyState && spiderfyState.pins.length > 0
              ? (() => {
                  const origin = projectGeoToViewport(
                    spiderfyState.center,
                    center,
                    zoom,
                    viewportSize.width,
                    viewportSize.height,
                  );
                  const count = spiderfyState.pins.length;
                  const radius = Math.min(115, 62 + count * 6);
                  const spokes = spiderfyState.pins.map((pin, idx) => {
                    const angle = (2 * Math.PI * idx) / count - Math.PI / 2;
                    return {
                      pin,
                      x: origin.x + Math.cos(angle) * radius,
                      y: origin.y + Math.sin(angle) * radius,
                    };
                  });
                  return (
                    <>
                      <svg
                        aria-hidden="true"
                        width={viewportSize.width}
                        height={viewportSize.height}
                        viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          pointerEvents: 'none',
                          zIndex: 27,
                        }}
                      >
                        {spokes.map((sp) => (
                          <g key={`spider-line-${sp.pin.listingId}`}>
                            <line
                              x1={origin.x}
                              y1={origin.y}
                              x2={sp.x}
                              y2={sp.y}
                              stroke="#FFFFFF"
                              strokeWidth={4}
                              strokeLinecap="round"
                              strokeOpacity={0.92}
                            />
                            <line
                              x1={origin.x}
                              y1={origin.y}
                              x2={sp.x}
                              y2={sp.y}
                              stroke={activeTheme.accent}
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeDasharray="4 3"
                            />
                          </g>
                        ))}
                      </svg>

                      {/* Center Spiderfy Close Button */}
                      <button
                        type="button"
                        aria-label="Close expanded cluster"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSpiderfyState(null);
                        }}
                        style={{
                          position: 'absolute',
                          left: `${origin.x}px`,
                          top: `${origin.y}px`,
                          transform: 'translate(-50%, -50%)',
                          width: '30px',
                          height: '30px',
                          borderRadius: '999px',
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          border: '2px solid #FFFFFF',
                          boxShadow: '0 4px 12px rgba(15,23,42,0.4)',
                          fontSize: '15px',
                          fontWeight: 900,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 29,
                        }}
                      >
                        ×
                      </button>

                      {spokes.map((sp) => {
                        const isSelected = selectedPinId === sp.pin.listingId;
                        return (
                          <MapPricePin
                            key={`spider-pin-${sp.pin.listingId}`}
                            pin={sp.pin}
                            isSelected={isSelected}
                            zoom={zoom}
                            inSpiderfy
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPinId(sp.pin.listingId);
                              setSelectedSafeSpot(null);
                            }}
                            style={{
                              position: 'absolute',
                              left: `${sp.x}px`,
                              top: `${sp.y}px`,
                              zIndex: isSelected ? 30 : 28,
                            }}
                          />
                        );
                      })}
                    </>
                  );
                })()
              : null}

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
                ? t('statusLoading')
                : `${t('listingsInViewCount', { count: totalInViewport })} · z=${zoom}`}
              {distanceScope === 'radius' ? ` · ${t('exploreRadiusKm', { km: radiusKm })}` : ''}
              {distanceScope === 'state' && selectedState ? ` · ${selectedState}` : ''}
              {apiOfflineFallback ? ` · ${t('exploreErrorLoadingMap')}` : ''}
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
                  border: '1.5px solid var(--sx-brand)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-brand)',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  boxShadow: 'var(--sx-shadow-lg)',
                  cursor: 'pointer',
                  zIndex: 34,
                }}
              >
                ↻ {t('exploreSearchThisArea')}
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
                  {t('exploreZoomInBannerTitle')} —{' '}
                  {t('exploreZoomInBannerSubtitle', {
                    shownCount: visiblePins.length,
                    totalCount: totalInViewport,
                  })}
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
                  {t('exploreZoomIn')} (+2)
                </button>
                <button
                  type="button"
                  aria-label={t('exploreDismiss')}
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

            {/* Opt-In Empty Distance Card */}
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
                  backgroundColor: 'var(--sx-surface)',
                  borderRadius: '14px',
                  border: '1px solid var(--sx-border)',
                  boxShadow: 'var(--sx-shadow-lg)',
                  padding: '12px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  zIndex: 31,
                }}
              >
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                  }}
                >
                  {t('browseEmptySubtitle', { radiusKm })}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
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
                      backgroundColor: 'var(--sx-brand)',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {t('browseWidenRadius')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDistanceSelection('viewport')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink-secondary)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t('exploreOffMapArea')}
                  </button>
                </div>
              </div>
            ) : null}

            {/* Top-Right Zoom (`5..16`), GPS "My Location" & Pan Controls */}
            <div
              aria-label="Map Zoom and Pan Controls"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '8px',
                zIndex: 30,
              }}
            >
              {preZoomCamera ? (
                <button
                  type="button"
                  data-testid="map-floating-zoom-back-btn"
                  onClick={handleZoomBack}
                  style={{
                    padding: '7px 11px',
                    borderRadius: '999px',
                    border: '1px solid var(--sx-brand-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: 'var(--sx-shadow-sm)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ↩ {t('exploreZoomBack')}
                </button>
              ) : null}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  boxShadow: 'var(--sx-shadow-sm)',
                }}
              >
                <button
                  type="button"
                  aria-label={t('exploreZoomIn')}
                  disabled={zoom >= MAX_EXPLORE_ZOOM}
                  onClick={() => handleZoomStep(1)}
                  style={{
                    width: '36px',
                    height: '34px',
                    border: 'none',
                    borderBottom: '1px solid var(--sx-border-subtle)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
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
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '18px',
                    fontWeight: 800,
                    cursor: zoom <= MIN_EXPLORE_ZOOM ? 'not-allowed' : 'pointer',
                  }}
                >
                  −
                </button>
              </div>

              {/* Floating GPS "My Location" Button */}
              <button
                type="button"
                aria-label={t('exploreMyLocation')}
                title={locatingGps ? t('statusLoading') : t('exploreMyLocation')}
                disabled={locatingGps}
                onClick={handleLocateMe}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  border: `1px solid ${userLocation ? '#2563EB' : 'var(--sx-border)'}`,
                  backgroundColor: 'var(--sx-surface)',
                  color: userLocation ? '#2563EB' : 'var(--sx-ink)',
                  boxShadow: 'var(--sx-shadow-sm)',
                  cursor: locatingGps ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                </svg>
              </button>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 26px)',
                  gap: '2px',
                  padding: '4px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface)',
                  border: '1px solid var(--sx-border)',
                  boxShadow: 'var(--sx-shadow-sm)',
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

            {/* Selected Listing Preview Card (Desktop) */}
            {selectedPin
              ? (() => {
                  const pTheme =
                    MODE_THEMES[selectedPin.modeKey] ?? MODE_THEMES.all;
                  const thumbUrl =
                    resolveCardThumbUrl(selectedCardMatch) ??
                    selectedPin.thumbnailUrl ??
                    null;
                  const isBroken = Boolean(brokenImgMap[selectedPin.listingId]);
                  const isWatched = Boolean(watchedMap[selectedPin.listingId]);
                  const verdictChip = getVerdictChip(selectedPin.priceVerdict, t);
                  const distLabel = formatDistanceBadge(
                    selectedCardMatch?.distanceMeters ?? selectedPin.distanceMeters,
                    t,
                    userLocation ?? center,
                    selectedPin.publicLocation,
                  );
                  const relTime = formatRelativeTime(
                    selectedCardMatch?.publishedAt,
                    t,
                  );
                  const sellerVerified =
                    (selectedCardMatch?.seller.verifications.length ?? 0) > 0;
                  const specs = (selectedCardMatch?.cardSpecs ?? []).slice(0, 3);

                  return (
                    <div
                      className="sx-explore-desktop-preview"
                      role="dialog"
                      aria-label="Selected Map Listing Preview"
                      style={{
                        position: 'absolute',
                        left: '14px',
                        bottom: '34px',
                        width: '360px',
                        maxWidth: 'calc(100% - 28px)',
                        backgroundColor: 'var(--sx-surface)',
                        borderRadius: '14px',
                        border: '1px solid var(--sx-border)',
                        boxShadow: 'var(--sx-shadow-lg)',
                        padding: '12px',
                        zIndex: 32,
                      }}
                    >
                      <div style={{ display: 'flex', gap: '12px' }}>
                        {/* Thumbnail with blurHash gradient + graceful fallback + Watchlist Heart */}
                        <div
                          style={{
                            position: 'relative',
                            width: '92px',
                            height: '92px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            background: blurHashToGradient(
                              selectedCardMatch?.thumbnail?.blurHash,
                              pTheme.accent,
                            ),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {thumbUrl && !isBroken ? (
                            <img
                              src={thumbUrl}
                              alt={selectedPin.title ?? selectedPin.publicCode}
                              onError={() =>
                                setBrokenImgMap((prev) => ({
                                  ...prev,
                                  [selectedPin.listingId]: true,
                                }))
                              }
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <ModePinIcon
                              modeKey={selectedPin.modeKey}
                              color={pTheme.accent}
                              size={28}
                            />
                          )}
                          <button
                            type="button"
                            aria-label={
                              isWatched
                                ? t('shellWatchlistRemove')
                                : t('shellWatchlistAdd')
                            }
                            aria-pressed={isWatched}
                            disabled={watchlistBusyId === selectedPin.listingId}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleToggleWatchlist(selectedPin.listingId);
                            }}
                            style={{
                              position: 'absolute',
                              top: '5px',
                              right: '5px',
                              width: '26px',
                              height: '26px',
                              borderRadius: '999px',
                              border: 'none',
                              backgroundColor: 'rgba(15, 23, 42, 0.68)',
                              color: isWatched ? '#F43F5E' : '#FFFFFF',
                              fontSize: '13px',
                              lineHeight: 1,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {isWatched ? '♥' : '♡'}
                          </button>
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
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
                                fontSize: '10.5px',
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: '999px',
                                backgroundColor: 'var(--sx-surface-elevated)',
                                color: pTheme.accent,
                                border: `1px solid ${pTheme.border}`,
                              }}
                            >
                              {pTheme.label} · {selectedPin.publicCode}
                            </span>
                            <button
                              type="button"
                              aria-label={t('actionClose')}
                              onClick={() => setSelectedPinId(null)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                fontSize: '16px',
                                fontWeight: 800,
                                color: 'var(--sx-ink-muted)',
                                cursor: 'pointer',
                                padding: 0,
                              }}
                            >
                              ×
                            </button>
                          </div>

                          <div
                            style={{
                              marginTop: '4px',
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
                                    fontSize: '17px',
                                    fontWeight: 800,
                                    color: 'var(--sx-success)',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {selectedCardMatch?.price.pricePerUnit
                                    ?.formatted ?? selectedPin.shortPrice}
                                </span>
                                <span
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    color: 'var(--sx-ink-secondary)',
                                  }}
                                >
                                  {t('shellListingTotalPrice', {
                                    price: formatInr(selectedPin.priceInr),
                                  })}
                                </span>
                              </>
                            ) : (
                              <>
                                <span
                                  style={{
                                    fontSize: '17px',
                                    fontWeight: 800,
                                    color: 'var(--sx-ink)',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {formatInr(selectedPin.priceInr)}
                                </span>
                                {selectedCardMatch?.price.pricePerUnit ? (
                                  <span
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 700,
                                      color: 'var(--sx-ink-muted)',
                                    }}
                                  >
                                    ({selectedCardMatch.price.pricePerUnit.formatted})
                                  </span>
                                ) : null}
                              </>
                            )}
                            {verdictChip ? (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  color: verdictChip.color,
                                  backgroundColor: verdictChip.bg,
                                }}
                              >
                                {verdictChip.label}
                              </span>
                            ) : null}
                          </div>

                          <div
                            style={{
                              marginTop: '3px',
                              fontSize: '13px',
                              fontWeight: 700,
                              color: 'var(--sx-ink)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {selectedPin.title ??
                              selectedCardMatch?.title ??
                              `Listing ${selectedPin.publicCode}`}
                          </div>

                          {specs.length > 0 ? (
                            <div
                              style={{
                                marginTop: '4px',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '4px',
                              }}
                            >
                              {specs.map((sp) => (
                                <span
                                  key={sp.key}
                                  style={{
                                    fontSize: '10.5px',
                                    fontWeight: 600,
                                    padding: '1px 6px',
                                    borderRadius: '6px',
                                    backgroundColor: 'var(--sx-surface-elevated)',
                                    color: 'var(--sx-ink-secondary)',
                                  }}
                                >
                                  {sp.valueText}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: '8px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '6px',
                          fontSize: '11px',
                          color: 'var(--sx-ink-muted)',
                        }}
                      >
                        <span>
                          {selectedPin.locationPrecision === 'EXACT'
                            ? t('settingsPrecisionExact')
                            : t('exploreApproximatePrivacyRing')}
                          {distLabel ? ` · ${distLabel}` : ''}
                          {relTime ? ` · ${relTime}` : ''}
                        </span>
                        {selectedCardMatch ? (
                          <span
                            style={{
                              fontWeight: 700,
                              color: 'var(--sx-ink-secondary)',
                            }}
                          >
                            {selectedCardMatch.seller.displayName}
                            {sellerVerified ? (
                              <span
                                title="Verified Seller"
                                style={{
                                  marginLeft: '4px',
                                  color: 'var(--sx-success)',
                                  fontWeight: 900,
                                }}
                              >
                                ✓
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                      </div>

                      <div
                        style={{
                          marginTop: '9px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                        }}
                      >
                        <button
                          type="button"
                          data-testid="pin-popup-zoom-btn"
                          onClick={() =>
                            handleZoomToListing(
                              selectedPin.listingId,
                              selectedPin.publicLocation,
                              {
                                isRealEstate:
                                  selectedPin.modeKey === 'real_estate',
                                hasBoundary: Boolean(
                                  selectedPin.hasBoundary || selectedPin.boundary,
                                ),
                                boundary: selectedPin.boundary ?? null,
                              },
                            )
                          }
                          style={{
                            flex: 1,
                            minWidth: '112px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-success, #059669)',
                            backgroundColor: 'rgba(5, 150, 105, 0.1)',
                            color: 'var(--sx-success, #047857)',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {selectedPin.modeKey === 'real_estate' ||
                          selectedPin.hasBoundary
                            ? `📐 ${t('exploreZoomToPlot')}`
                            : `🔍 ${t('exploreZoomToAd')}`}
                        </button>
                        {preZoomCamera ? (
                          <button
                            type="button"
                            data-testid="pin-popup-zoom-back-btn"
                            onClick={handleZoomBack}
                            style={{
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface-elevated)',
                              color: 'var(--sx-ink)',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            ↩ {t('exploreZoomBack')}
                          </button>
                        ) : null}
                        <Link
                          href={`/listing/${encodeURIComponent(selectedPin.listingId)}`}
                          style={{
                            flex: 1,
                            minWidth: '96px',
                            textAlign: 'center',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--sx-brand)',
                            color: '#FFFFFF',
                            textDecoration: 'none',
                            fontSize: '12px',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {t('notifActionViewListing')}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            const next = toggleCompareId(selectedPin.listingId);
                            setCompareIds(next);
                          }}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-brand-border)',
                            backgroundColor: compareIds.includes(
                              selectedPin.listingId,
                            )
                              ? 'var(--sx-brand-soft)'
                              : 'var(--sx-surface-subtle)',
                            color: 'var(--sx-brand)',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {compareIds.includes(selectedPin.listingId)
                            ? `✓ ${t('savedCompareToggle')}`
                            : `+ ${t('savedCompareToggle')}`}
                        </button>
                      </div>
                    </div>
                  );
                })()
              : null}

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
                  backgroundColor: 'var(--sx-surface)',
                  borderRadius: '14px',
                  border: '1.5px solid var(--sx-success)',
                  boxShadow: 'var(--sx-shadow-lg)',
                  padding: '12px 14px',
                  zIndex: 32,
                  color: 'var(--sx-ink)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: '13.5px', color: 'var(--sx-success)' }}>
                    🛡 {selectedSafeSpot.name}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedSafeSpot(null)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--sx-ink-muted)',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ fontSize: '12px', marginTop: '4px', color: 'var(--sx-ink-secondary)' }}>
                  {selectedSafeSpot.spotType.replace(/_/g, ' ')} ·{' '}
                  {selectedSafeSpot.address}
                </div>
                <div
                  style={{
                    fontSize: '11.5px',
                    marginTop: '4px',
                    fontWeight: 700,
                    color: 'var(--sx-success)',
                  }}
                >
                  {selectedSafeSpot.hasCctv ? '✓ CCTV Monitored ' : ''}
                  {selectedSafeSpot.is24Hours
                    ? `· ✓ ${t('exploreSafeMeetSpot24Hours')}`
                    : ''}
                </div>
              </div>
            ) : null}

            {/* Mobile Horizontal Swipeable Bottom Peek Carousel (SxMapPeekCarousel parity) */}
            {peekEntries.length > 0 ? (
              <div
                className="sx-explore-mobile-peek"
                aria-label="Map Peek Listings Carousel"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: '26px',
                  gap: '10px',
                  padding: '0 12px',
                  overflowX: 'auto',
                  scrollSnapType: 'x mandatory',
                  WebkitOverflowScrolling: 'touch',
                  zIndex: 32,
                }}
              >
                {peekEntries.map(({ id, card, pin }) => {
                  const modeKey = card?.modeKey ?? pin?.modeKey ?? 'all';
                  const theme = MODE_THEMES[modeKey] ?? MODE_THEMES.all;
                  const isSel = selectedPinId === id;
                  const thumbUrl =
                    resolveCardThumbUrl(card) ?? pin?.thumbnailUrl ?? null;
                  const isBroken = Boolean(brokenImgMap[id]);
                  const isWatched = Boolean(watchedMap[id]);
                  const title =
                    card?.title ?? pin?.title ?? pin?.publicCode ?? 'Listing';
                  const priceStr = card
                    ? card.price.shortFormatted
                    : pin
                      ? pin.shortPrice || formatCompactInr(pin.priceInr)
                      : '';
                  const specs = (card?.cardSpecs ?? []).slice(0, 2);

                  return (
                    <article
                      key={`peek-${id}`}
                      ref={(el) => {
                        peekCardRefs.current[id] = el;
                      }}
                      onClick={() => {
                        setSelectedPinId(id);
                        setSelectedSafeSpot(null);
                        const pt = card?.publicPoint ?? pin?.publicLocation;
                        if (pt) {
                          setCenter(pt);
                        }
                      }}
                      style={{
                        flex: '0 0 278px',
                        scrollSnapAlign: 'center',
                        backgroundColor: 'var(--sx-surface)',
                        border: `2px solid ${isSel ? theme.accent : 'var(--sx-border)'}`,
                        borderRadius: '14px',
                        padding: '10px',
                        boxShadow: 'var(--sx-shadow-lg)',
                        display: 'flex',
                        gap: '10px',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: '74px',
                          height: '74px',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          background: blurHashToGradient(
                            card?.thumbnail?.blurHash,
                            theme.accent,
                          ),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {thumbUrl && !isBroken ? (
                          <img
                            src={thumbUrl}
                            alt={title}
                            onError={() =>
                              setBrokenImgMap((prev) => ({ ...prev, [id]: true }))
                            }
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                        ) : (
                          <ModePinIcon
                            modeKey={modeKey}
                            color={theme.accent}
                            size={24}
                          />
                        )}
                        <button
                          type="button"
                          aria-label={
                            isWatched
                              ? 'Remove from watchlist'
                              : 'Save to watchlist'
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleWatchlist(id);
                          }}
                          style={{
                            position: 'absolute',
                            top: '4px',
                            right: '4px',
                            width: '22px',
                            height: '22px',
                            borderRadius: '999px',
                            border: 'none',
                            backgroundColor: 'rgba(15, 23, 42, 0.7)',
                            color: isWatched ? '#F43F5E' : '#FFFFFF',
                            fontSize: '11.5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {isWatched ? '♥' : '♡'}
                        </button>
                      </div>

                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '3px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '15px',
                              fontWeight: 800,
                              color: 'var(--sx-ink)',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {priceStr}
                          </span>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              data-testid="mobile-peek-zoom-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                const targetPt =
                                  pin?.publicLocation ?? card?.publicPoint;
                                if (targetPt) {
                                  handleZoomToListing(id, targetPt, {
                                    isRealEstate:
                                      (pin?.modeKey ?? card?.modeKey) ===
                                      'real_estate',
                                    hasBoundary: Boolean(
                                      pin?.hasBoundary || pin?.boundary,
                                    ),
                                    boundary: pin?.boundary ?? null,
                                  });
                                }
                              }}
                              style={{
                                padding: '3px 7px',
                                borderRadius: '6px',
                                border: '1px solid var(--sx-success, #059669)',
                                backgroundColor: 'rgba(5, 150, 105, 0.12)',
                                color: 'var(--sx-success, #047857)',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {(pin?.modeKey ?? card?.modeKey) === 'real_estate' ||
                              pin?.hasBoundary
                                ? '📐 Plot'
                                : '🔍 Zoom'}
                            </button>
                            {preZoomCamera ? (
                              <button
                                type="button"
                                data-testid="mobile-peek-zoom-back-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleZoomBack();
                                }}
                                style={{
                                  padding: '3px 7px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--sx-border)',
                                  backgroundColor: 'var(--sx-surface-elevated)',
                                  color: 'var(--sx-ink)',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                ↩ {t('actionBack')}
                              </button>
                            ) : null}
                            <Link
                              href={`/listing/${encodeURIComponent(id)}`}
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                color: 'var(--sx-brand)',
                                textDecoration: 'none',
                              }}
                            >
                              {t('assistantViewListing')} →
                            </Link>
                          </div>
                        </div>
                        <div
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {title}
                        </div>
                        {specs.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              gap: '4px',
                              overflow: 'hidden',
                            }}
                          >
                            {specs.map((sp) => (
                              <span
                                key={sp.key}
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 600,
                                  padding: '1px 5px',
                                  borderRadius: '5px',
                                  backgroundColor: 'var(--sx-surface-elevated)',
                                  color: 'var(--sx-ink-secondary)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {sp.valueText}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div
                            style={{
                              fontSize: '11px',
                              color: 'var(--sx-ink-muted)',
                            }}
                          >
                            {card
                              ? `${card.localityName}, ${card.district}`
                              : theme.label}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : null}

            {/* Proper OpenStreetMap Attribution */}
            <div
              style={{
                position: 'absolute',
                right: '8px',
                bottom: '4px',
                padding: '2px 8px',
                borderRadius: '6px',
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-border-subtle)',
                fontSize: '11px',
                color: 'var(--sx-ink-secondary)',
                zIndex: 30,
              }}
            >
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: 'var(--sx-brand)',
                  textDecoration: 'none',
                  fontWeight: 600,
                }}
              >
                © OpenStreetMap contributors
              </a>
            </div>
          </div>
        </section>

        {/* Right Side Panel: Synchronized Viewport Listings with Real Thumbnails */}
        <section
          className="sx-explore-list-pane"
          data-mobile-hidden={mobileView === 'map' ? 'true' : 'false'}
          aria-labelledby="viewport-results-heading"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '14px',
            maxHeight: '540px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            boxShadow: 'var(--sx-shadow-sm)',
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
              style={{
                margin: 0,
                fontSize: '15.5px',
                fontWeight: 800,
                color: 'var(--sx-ink)',
              }}
            >
              {t('exploreListingsInView', { count: resultsCount })}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                Click card to focus pin
              </span>
              <div
                role="group"
                aria-label="Change viewport listing view"
                data-testid="explore-listing-view-switcher"
                style={{
                  display: 'inline-flex',
                  padding: '2px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  border: '1px solid var(--sx-border-subtle)',
                  gap: '2px',
                }}
              >
                {(['list', 'grid', 'large'] as const).map((mode) => {
                  const active = listViewMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={active}
                      title={
                        mode === 'list'
                          ? t('browseListTooltip')
                          : mode === 'grid'
                            ? t('browseGridTooltip')
                            : 'Large'
                      }
                      onClick={() => handleSetListViewMode(mode)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: active ? 700 : 600,
                        backgroundColor: active ? 'var(--sx-surface)' : 'transparent',
                        color: active ? 'var(--sx-brand)' : 'var(--sx-ink-muted)',
                      }}
                    >
                      {mode === 'list' ? 'List' : mode === 'grid' ? 'Grid' : 'Large'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {listItems.length > 0 ? (
            <div
              className="sx-explore-cards"
              data-view-mode={listViewMode}
            >
            {listItems.map((card) => {
              const cTheme = MODE_THEMES[card.modeKey] ?? MODE_THEMES.all;
              const inCmp = compareIds.includes(card.id);
              const isSel = selectedPinId === card.id;
              const thumbUrl = resolveCardThumbUrl(card);
              const isBroken = Boolean(brokenImgMap[card.id]);
              const isWatched = Boolean(watchedMap[card.id]);
              const verdictChip = getVerdictChip(card.fairPriceVerdict, t);
              const distLabel = formatDistanceBadge(
                card.distanceMeters,
                t,
                userLocation ?? center,
                card.publicPoint,
              );
              const relTime = formatRelativeTime(card.publishedAt, t);
              const sellerVerified = card.seller.verifications.length > 0;
              const specs = card.cardSpecs.slice(0, 3);

              return (
                <article
                  key={card.id}
                  onClick={() => {
                    setSelectedPinId(card.id);
                    setSelectedSafeSpot(null);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '12px',
                    border: `1.5px solid ${isSel ? cTheme.accent : 'var(--sx-border-subtle)'}`,
                    backgroundColor: isSel
                      ? 'var(--sx-brand-soft)'
                      : 'var(--sx-surface-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: listViewMode === 'list' ? 'row' : 'column',
                    gap: '10px',
                  }}
                >
                  {/* Thumbnail with blurHash gradient + graceful fallback + Watchlist Heart */}
                  <div
                    style={{
                      position: 'relative',
                      width: listViewMode === 'list' ? '86px' : '100%',
                      height:
                        listViewMode === 'large'
                          ? '180px'
                          : listViewMode === 'grid'
                            ? '112px'
                            : '86px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      flexShrink: 0,
                      background: blurHashToGradient(
                        card.thumbnail?.blurHash,
                        cTheme.accent,
                      ),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {thumbUrl && !isBroken ? (
                      <img
                        src={thumbUrl}
                        alt={card.title}
                        loading="lazy"
                        onError={() =>
                          setBrokenImgMap((prev) => ({
                            ...prev,
                            [card.id]: true,
                          }))
                        }
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <ModePinIcon
                        modeKey={card.modeKey}
                        color={cTheme.accent}
                        size={26}
                      />
                    )}
                    <button
                      type="button"
                      aria-label={
                        isWatched
                          ? `Remove ${card.title} from watchlist`
                          : `Save ${card.title} to watchlist`
                      }
                      aria-pressed={isWatched}
                      disabled={watchlistBusyId === card.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleWatchlist(card.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        width: '24px',
                        height: '24px',
                        borderRadius: '999px',
                        border: 'none',
                        backgroundColor: 'rgba(15, 23, 42, 0.68)',
                        color: isWatched ? '#F43F5E' : '#FFFFFF',
                        fontSize: '12px',
                        lineHeight: 1,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isWatched ? '♥' : '♡'}
                    </button>
                  </div>

                  {/* Card Metadata */}
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '1px 7px',
                          borderRadius: '999px',
                          backgroundColor: 'var(--sx-surface)',
                          color: cTheme.accent,
                          border: `1px solid ${cTheme.border}`,
                        }}
                      >
                        {t(MODE_I18N_KEYS[card.modeKey] ?? 'modeAll')}
                      </span>
                      <span
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: 'var(--sx-ink)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {card.categoryKey === 'real_estate.land' &&
                        card.price.pricePerUnit ? (
                          <span>
                            <span style={{ color: 'var(--sx-success)' }}>
                              {card.price.pricePerUnit.formatted}
                            </span>
                            <span
                              style={{
                                marginLeft: '5px',
                                fontSize: '11px',
                                fontWeight: 700,
                                color: 'var(--sx-ink-muted)',
                              }}
                            >
                              ({card.price.shortFormatted})
                            </span>
                          </span>
                        ) : (
                          card.price.shortFormatted
                        )}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--sx-ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {card.title}
                    </div>

                    {/* Up to 3 compact cardSpecs + Fair-Price Verdict */}
                    {(specs.length > 0 || verdictChip) ? (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px',
                          alignItems: 'center',
                        }}
                      >
                        {verdictChip ? (
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              padding: '1px 6px',
                              borderRadius: '999px',
                              color: verdictChip.color,
                              backgroundColor: verdictChip.bg,
                            }}
                          >
                            {verdictChip.label}
                          </span>
                        ) : null}
                        {specs.map((sp) => (
                          <span
                            key={sp.key}
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 600,
                              padding: '1px 6px',
                              borderRadius: '6px',
                              backgroundColor: 'var(--sx-surface-elevated)',
                              color: 'var(--sx-ink-secondary)',
                            }}
                          >
                            {sp.valueText}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {/* Locality, Distance, Relative Time & Seller Verified Tick */}
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--sx-ink-muted)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '4px',
                        alignItems: 'center',
                      }}
                    >
                      <span>
                        {card.localityName}, {card.district}
                      </span>
                      {distLabel ? <span>· {distLabel}</span> : null}
                      {relTime ? <span>· {relTime}</span> : null}
                      <span>
                        · {card.seller.displayName}
                        {sellerVerified ? (
                          <span
                            title="Verified Seller"
                            style={{
                              marginLeft: '3px',
                              color: 'var(--sx-success)',
                              fontWeight: 900,
                            }}
                          >
                            ✓
                          </span>
                        ) : null}
                      </span>
                    </div>

                    <div
                      style={{
                        marginTop: '2px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const matchedPin = visiblePins.find(
                            (p) => p.listingId === card.id,
                          );
                          handleZoomToListing(
                            card.id,
                            matchedPin?.publicLocation ?? card.publicPoint,
                            {
                              isRealEstate: card.modeKey === 'real_estate',
                              hasBoundary: Boolean(
                                matchedPin?.hasBoundary || matchedPin?.boundary,
                              ),
                              boundary: matchedPin?.boundary ?? null,
                            },
                          );
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--sx-success, #059669)',
                          backgroundColor: 'rgba(5, 150, 105, 0.1)',
                          color: 'var(--sx-success, #047857)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {card.modeKey === 'real_estate' ? '📐 Plot' : '🔍 Zoom'}
                      </button>
                      <Link
                        href={`/listing/${encodeURIComponent(card.id)}`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--sx-brand)',
                          textDecoration: 'underline',
                        }}
                      >
                        {t('notifActionViewListing')} →
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCompareIds(toggleCompareId(card.id));
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--sx-brand-border)',
                          backgroundColor: inCmp
                            ? 'var(--sx-brand-soft)'
                            : 'var(--sx-surface)',
                          color: 'var(--sx-brand)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {inCmp
                          ? `✓ ${t('savedCompareToggle')}`
                          : `+ ${t('savedCompareToggle')}`}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
          ) : visiblePins.length > 0 ? (
            visiblePins.map((pin) => {
              const pTheme = MODE_THEMES[pin.modeKey] ?? MODE_THEMES.all;
              const inCmp = compareIds.includes(pin.listingId);
              const isBroken = Boolean(brokenImgMap[pin.listingId]);
              const isWatched = Boolean(watchedMap[pin.listingId]);
              const distLabel = formatDistanceBadge(
                pin.distanceMeters,
                t,
                userLocation ?? center,
                pin.publicLocation,
              );
              return (
                <article
                  key={pin.listingId}
                  onClick={() => setSelectedPinId(pin.listingId)}
                  style={{
                    padding: '10px',
                    borderRadius: '12px',
                    border: `1px solid ${pTheme.border}`,
                    backgroundColor: 'var(--sx-surface-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      position: 'relative',
                      width: '72px',
                      height: '72px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      flexShrink: 0,
                      background: blurHashToGradient(null, pTheme.accent),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {pin.thumbnailUrl && !isBroken ? (
                      <img
                        src={pin.thumbnailUrl}
                        alt={pin.title ?? pin.publicCode}
                        loading="lazy"
                        onError={() =>
                          setBrokenImgMap((prev) => ({
                            ...prev,
                            [pin.listingId]: true,
                          }))
                        }
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <ModePinIcon
                        modeKey={pin.modeKey}
                        color={pTheme.accent}
                        size={24}
                      />
                    )}
                    <button
                      type="button"
                      aria-label={
                        isWatched
                          ? 'Remove from watchlist'
                          : 'Save to watchlist'
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleWatchlist(pin.listingId);
                      }}
                      style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        width: '22px',
                        height: '22px',
                        borderRadius: '999px',
                        border: 'none',
                        backgroundColor: 'rgba(15, 23, 42, 0.68)',
                        color: isWatched ? '#F43F5E' : '#FFFFFF',
                        fontSize: '11.5px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isWatched ? '♥' : '♡'}
                    </button>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontWeight: 800,
                        fontSize: '13.5px',
                        color: 'var(--sx-ink)',
                      }}
                    >
                      <span style={{ color: pTheme.accent }}>
                        {t(MODE_I18N_KEYS[pin.modeKey] ?? 'modeAll')}
                      </span>
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {pin.categoryKey === 'real_estate.land' &&
                        pin.shortPrice.includes('/')
                          ? `${pin.shortPrice} · Total ${formatInr(pin.priceInr)}`
                          : formatInr(pin.priceInr)}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        marginTop: '3px',
                        color: 'var(--sx-ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {pin.title ?? pin.publicCode}
                    </div>
                    {distLabel ? (
                      <div
                        style={{
                          fontSize: '11px',
                          color: 'var(--sx-ink-muted)',
                          marginTop: '2px',
                        }}
                      >
                        {distLabel} away
                      </div>
                    ) : null}
                    <div
                      style={{
                        marginTop: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Link
                        href={`/listing/${encodeURIComponent(pin.listingId)}`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--sx-brand)',
                        }}
                      >
                        {t('notifActionViewListing')} →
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
                          border: '1px solid var(--sx-brand-border)',
                          backgroundColor: inCmp
                            ? 'var(--sx-brand-soft)'
                            : 'var(--sx-surface)',
                          color: 'var(--sx-brand)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {inCmp
                          ? `✓ ${t('savedCompareToggle')}`
                          : `+ ${t('savedCompareToggle')}`}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <p
              style={{
                margin: 0,
                fontSize: '13.5px',
                color: 'var(--sx-ink-muted)',
              }}
            >
              {t('exploreEmptyTitle')}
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
  border: '1px solid var(--sx-border-subtle)',
  borderRadius: '5px',
  backgroundColor: 'var(--sx-surface-subtle)',
  color: 'var(--sx-ink)',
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
