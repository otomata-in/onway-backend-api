'use client';

import {
  ENGLISH_ONLY_MESSAGE,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_PRIVACY_OFFSET_METERS,
  MAX_REAL_ESTATE_OFFSET_METERS,
  classifyCategoryPricingKind,
  containsNonEnglishScript,
  findNonEnglishAttributeFields,
  evaluateVisibleWhen,
  formatExactUnitInr,
  formatReadableUnitInr,
  geoDistanceMeters,
  normalizeAreaUnitLabels,
  normalizeLotUnitLabels,
  resolveListingUnitPricing,
  validateListingAttributesAgainstSchema,
  type AiDraftJobDto,
  type CategoryFieldDef,
  type CategoryNodeDto,
  type CategoryPricingKind,
  type CategorySchemaDto,
  type CompleteUploadResponse,
  type GeoPoint,
  type GeoPolygon,
  type GeoPositionTuple,
  type ItemCondition,
  type ListingDetailDto,
  type ListingStatus,
  type ListingStatusChangeResponse,
  type ListingType,
  type LocalityDto,
  type LocationPrecision,
  type ModeKey,
  type ModeSummaryDto,
  type PresignUploadResponse,
} from '@sellox/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type MouseEvent,
} from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

type ConcreteModeKey = Exclude<ModeKey, 'all'>;

const CONCRETE_MODES_ORDER: readonly ConcreteModeKey[] = [
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
];

const ITEM_CONDITIONS: ReadonlyArray<{
  readonly value: ItemCondition;
  readonly label: string;
  readonly hint: string;
}> = [
  { value: 'NEW', label: 'Brand New', hint: 'Unused / sealed' },
  { value: 'LIKE_NEW', label: 'Like New', hint: 'Minimal use, Mint' },
  { value: 'GOOD', label: 'Good', hint: 'Normal wear, 100% working' },
  { value: 'FAIR', label: 'Fair', hint: 'Visible wear, functional' },
  { value: 'FOR_PARTS', label: 'For Parts / Repair', hint: 'Needs servicing' },
];

interface CityLocalityPreset {
  readonly id: string;
  readonly city: string;
  readonly locality: string;
  readonly district: string;
  readonly lat: number;
  readonly lng: number;
}

const HYPERLOCAL_PRESETS: readonly CityLocalityPreset[] = [
  {
    id: 'kochi-kakkanad',
    city: 'Kochi',
    locality: 'Kakkanad / Infopark',
    district: 'Ernakulam',
    lat: 10.0159,
    lng: 76.3419,
  },
  {
    id: 'thrissur-guruvayur',
    city: 'Thrissur',
    locality: 'Guruvayur',
    district: 'Thrissur',
    lat: 10.5946,
    lng: 76.0411,
  },
  {
    id: 'thrissur-swaraj',
    city: 'Thrissur',
    locality: 'Swaraj Round',
    district: 'Thrissur',
    lat: 10.5276,
    lng: 76.2144,
  },
  {
    id: 'kozhikode-mavoor',
    city: 'Kozhikode',
    locality: 'Mavoor Road / Cyberpark',
    district: 'Kozhikode',
    lat: 11.2588,
    lng: 75.7804,
  },
  {
    id: 'tvm-kazhakkoottam',
    city: 'Thiruvananthapuram',
    locality: 'Kazhakkoottam / Technopark',
    district: 'Thiruvananthapuram',
    lat: 8.5581,
    lng: 76.8816,
  },
  {
    id: 'blr-indiranagar',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    district: 'Bengaluru Urban',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: 'chennai-omr',
    city: 'Chennai',
    locality: 'OMR / Adyar',
    district: 'Chennai',
    lat: 13.0067,
    lng: 80.2572,
  },
  {
    id: 'cbe-rs-puram',
    city: 'Coimbatore',
    locality: 'RS Puram',
    district: 'Coimbatore',
    lat: 11.0085,
    lng: 76.9516,
  },
  {
    id: 'hyd-hitec',
    city: 'Hyderabad',
    locality: 'HITEC City / Gachibowli',
    district: 'Hyderabad',
    lat: 17.4435,
    lng: 78.3772,
  },
  {
    id: 'mumbai-bandra',
    city: 'Mumbai',
    locality: 'Bandra / Andheri',
    district: 'Mumbai',
    lat: 19.0596,
    lng: 72.8295,
  },
  {
    id: 'pune-hinjewadi',
    city: 'Pune',
    locality: 'Hinjewadi / Kothrud',
    district: 'Pune',
    lat: 18.5913,
    lng: 73.7389,
  },
  {
    id: 'delhi-connaught',
    city: 'Delhi NCR',
    locality: 'Connaught Place / Gurugram',
    district: 'New Delhi',
    lat: 28.6139,
    lng: 77.2090,
  },
  {
    id: 'kolkata-saltlake',
    city: 'Kolkata',
    locality: 'Salt Lake / Park Street',
    district: 'Kolkata',
    lat: 22.5726,
    lng: 88.3639,
  },
];

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);
const MAX_SHORT_VIDEO_DURATION_SEC = 30;
const SHORT_VIDEO_WARN_BYTES = 30 * 1024 * 1024;
const SHORT_VIDEO_HARD_CAP_BYTES = 50 * 1024 * 1024;
const MAX_PHOTOS = 15;
const OSM_TILE_SIZE = 256;
const LOCAL_DRAFT_BACKUP_KEY = 'sellox_sell_draft_backup_v1';

interface UploadedShortVideoItem {
  readonly filename: string;
  readonly sizeBytes: number;
  readonly durationSec: number;
  readonly previewUrl: string;
  readonly mediaId: string | null;
  readonly status: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';
  readonly sizeWarning?: string;
  readonly errorText?: string;
}

function probeVideoDurationSec(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      resolve(0);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const timeoutId = window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Timed out reading video metadata.'));
    }, 8000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timeoutId);
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      URL.revokeObjectURL(objectUrl);
      resolve(dur);
    };
    video.onerror = () => {
      window.clearTimeout(timeoutId);
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read video metadata. Please use an MP4, WebM, or MOV clip.'));
    };
    video.src = objectUrl;
  });
}

const TYPING_MODE_RULES: ReadonlyArray<{
  readonly mode: ConcreteModeKey;
  readonly pattern: RegExp;
}> = [
  {
    mode: 'gadgets',
    pattern:
      /\b(iphone|samsung\s+galaxy|macbook|laptop|ipad|airpods|playstation|ps5|xbox|oneplus|pixel\s+\d|dslr|mirrorless|smartwatch|thinkpad)\b/i,
  },
  {
    mode: 'motors',
    pattern:
      /\b(maruti|suzuki|hyundai|creta|baleno|swift|innova|fortuner|bullet|royal\s+enfield|ktm|duke|pulsar|activa|scooty|thar|scorpio|xuv|sedan|hatchback|suv|motorcycle|scooter|car|bike)\b/i,
  },
  {
    mode: 'real_estate',
    pattern:
      /\b(cent|cents|acre|acres|bhk|plot|villa|flat|apartment|sqft|sq\.?\s*ft|duplex|bungalow|penthouse|farmland|commercial\s+space)\b/i,
  },
  {
    mode: 'furniture',
    pattern:
      /\b(sofa|wardrobe|dining\s+table|bookshelf|recliner|almirah|cot|bunk\s+bed|study\s+table|tv\s+unit|coffee\s+table)\b/i,
  },
  {
    mode: 'appliances',
    pattern:
      /\b(fridge|refrigerator|washing\s+machine|air\s+conditioner|split\s+ac|window\s+ac|microwave|oven|dishwasher|geyser|water\s+purifier|chimney|\bac\b)\b/i,
  },
];

function detectTypingModeConflict(
  selectedMode: ConcreteModeKey,
  title: string,
  description: string,
): ConcreteModeKey | null {
  if (selectedMode === 'free') return null;
  const combined = `${title} ${description}`.trim();
  if (combined.length < 4) return null;
  for (const rule of TYPING_MODE_RULES) {
    if (rule.mode !== selectedMode && rule.pattern.test(combined)) {
      return rule.mode;
    }
  }
  return null;
}

interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    readonly [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtorLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtorLike;
    webkitSpeechRecognition?: SpeechRecognitionCtorLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface LocalDraftBackup {
  readonly version: 1;
  readonly savedAt: string;
  readonly draftListingId: string | null;
  readonly draftPublicCode: string | null;
  readonly selectedMode: ConcreteModeKey;
  readonly selectedCategoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly description: string;
  readonly priceInrInput: string;
  readonly pricingBasis: SellPricingBasis;
  readonly perUnitRateInput: string;
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly externalVideoUrl: string;
  readonly pinPoint: GeoPoint;
  readonly anchorLocation: GeoPoint;
  readonly privacyRadiusM: number;
  readonly locationPrecision: LocationPrecision;
  readonly boundaryVertices: readonly GeoPoint[];
  readonly selectedLocalityLabel: string;
}

interface PublishedCelebrationState {
  readonly id: string;
  readonly publicCode: string | null;
  readonly status: ListingStatus;
  readonly wasEdit: boolean;
}

interface AiSuggestionChipItem {
  readonly id: string;
  readonly label: string;
  readonly preview: string;
  readonly confidencePct: number;
  readonly kind: 'title' | 'description' | 'priceInr' | 'condition' | 'attr';
  readonly attrKey?: string;
  readonly value: unknown;
}

type ExternalVideoPlatform = 'youtube' | 'instagram' | 'facebook';

interface ParsedExternalVideo {
  readonly valid: boolean;
  readonly normalized: string | null;
  readonly platform: ExternalVideoPlatform | null;
  readonly platformLabel: string | null;
  readonly youtubeVideoId: string | null;
  readonly error: string | null;
}

function parseExternalVideoLink(raw: string): ParsedExternalVideo {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: true,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: null,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: 'Enter a valid https:// URL from YouTube, Instagram Reels, or Facebook Video.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: 'Video link must start with https:// or http://.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const pathname = parsed.pathname;

  // YouTube (watch, shorts, live, embed, youtu.be) — any video length allowed
  if (
    host === 'youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId: string | null = null;
    if (host === 'youtu.be') {
      const seg = pathname.split('/').filter(Boolean)[0];
      if (seg && /^[A-Za-z0-9_-]{6,20}$/.test(seg)) {
        videoId = seg;
      }
    } else {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{6,20}$/.test(vParam)) {
        videoId = vParam;
      } else {
        const match = pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{6,20})/);
        if (match?.[1]) {
          videoId = match[1];
        }
      }
    }

    if (videoId) {
      return {
        valid: true,
        normalized: trimmed,
        platform: 'youtube',
        platformLabel: 'YouTube Video',
        youtubeVideoId: videoId,
        error: null,
      };
    }
    return {
      valid: false,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: 'Paste a direct YouTube watch, Shorts, or youtu.be video link.',
    };
  }

  // Instagram Reels / Video posts
  if (host === 'instagram.com' || host === 'instagr.am') {
    if (/^\/(?:reel|reels|p|tv)\/[A-Za-z0-9_-]+/i.test(pathname)) {
      return {
        valid: true,
        normalized: trimmed,
        platform: 'instagram',
        platformLabel: 'Instagram Reels',
        youtubeVideoId: null,
        error: null,
      };
    }
    return {
      valid: false,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: 'Paste a direct Instagram Reels or post link (instagram.com/reel/...).',
    };
  }

  // Facebook Video / Reels / fb.watch
  if (host === 'facebook.com' || host === 'fb.watch' || host === 'web.facebook.com') {
    const isFbVideo =
      host === 'fb.watch' ||
      /^\/(?:watch|reel|videos|share\/v|share\/r)/i.test(pathname) ||
      /\/videos\//i.test(pathname) ||
      parsed.searchParams.has('v');
    if (isFbVideo) {
      return {
        valid: true,
        normalized: trimmed,
        platform: 'facebook',
        platformLabel: 'Facebook Video',
        youtubeVideoId: null,
        error: null,
      };
    }
    return {
      valid: false,
      normalized: null,
      platform: null,
      platformLabel: null,
      youtubeVideoId: null,
      error: 'Paste a direct Facebook Video, Reel, or fb.watch link.',
    };
  }

  return {
    valid: false,
    normalized: null,
    platform: null,
    platformLabel: null,
    youtubeVideoId: null,
    error: 'Supported video platforms: YouTube, Instagram Reels, and Facebook Video.',
  };
}

function lngToWorldX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * OSM_TILE_SIZE * Math.pow(2, zoom);
}

function latToWorldY(lat: number, zoom: number): number {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const rad = (clamped * Math.PI) / 180;
  const merc = Math.log(Math.tan(Math.PI / 4 + rad / 2));
  return ((1 - merc / Math.PI) / 2) * OSM_TILE_SIZE * Math.pow(2, zoom);
}

function worldXToLng(worldX: number, zoom: number): number {
  return (worldX / (OSM_TILE_SIZE * Math.pow(2, zoom))) * 360 - 180;
}

function worldYToLat(worldY: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * worldY) / (OSM_TILE_SIZE * Math.pow(2, zoom));
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function metersPerPixelAtLat(lat: number, zoom: number): number {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
}

function clampPointWithinMeters(
  anchor: GeoPoint,
  target: GeoPoint,
  maxMeters: number,
): { readonly point: GeoPoint; readonly clamped: boolean; readonly distanceM: number } {
  const dist = geoDistanceMeters(anchor, target);
  if (maxMeters <= 0) {
    return { point: anchor, clamped: dist > 1, distanceM: 0 };
  }
  if (dist <= maxMeters) {
    return { point: target, clamped: false, distanceM: Math.round(dist) };
  }
  const ratio = (maxMeters * 0.992) / dist;
  const clampedPt: GeoPoint = {
    lat: Number((anchor.lat + (target.lat - anchor.lat) * ratio).toFixed(6)),
    lng: Number((anchor.lng + (target.lng - anchor.lng) * ratio).toFixed(6)),
  };
  return {
    point: clampedPt,
    clamped: true,
    distanceM: Math.round(geoDistanceMeters(anchor, clampedPt)),
  };
}

interface PendingAiModeConflict {
  readonly detectedMode: ConcreteModeKey;
  readonly detectedCategoryKey: string;
  readonly suggestion: NonNullable<AiDraftJobDto['suggestion']>;
}

interface UploadedPhotoItem {
  readonly localId: string;
  readonly filename: string;
  readonly sizeBytes: number;
  readonly previewUrl: string;
  readonly mediaId: string | null;
  readonly status: 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';
  readonly errorText?: string;
  readonly file?: File;
  readonly progressPct?: number;
}

/**
 * Computes signed shoelace area in `(lng, lat)` space and returns a closed
 * counter-clockwise (CCW, positive signed area per RFC 7946 right-hand rule)
 * GeoJSON Polygon when 3+ distinct vertices are provided.
 */
function buildClosedCcwGeoPolygon(vertices: readonly GeoPoint[]): GeoPolygon | null {
  if (vertices.length < 3) {
    return null;
  }
  const rounded: GeoPositionTuple[] = vertices.map((pt) => [
    Number(pt.lng.toFixed(6)),
    Number(pt.lat.toFixed(6)),
  ]);

  const distinct = new Set(rounded.map(([lng, lat]) => `${lng},${lat}`));
  if (distinct.size < 3) {
    return null;
  }

  // Signed shoelace sum: 0.5 * sum(x_i * y_{i+1} - x_{i+1} * y_i). Positive => CCW.
  let doubleSignedArea = 0;
  for (let i = 0; i < rounded.length; i += 1) {
    const curr = rounded[i];
    const next = rounded[(i + 1) % rounded.length];
    if (!curr || !next) continue;
    doubleSignedArea += curr[0] * next[1] - next[0] * curr[1];
  }

  const ordered = doubleSignedArea < 0 ? [...rounded].reverse() : [...rounded];
  const first = ordered[0];
  if (!first) {
    return null;
  }
  const closedRing: GeoPositionTuple[] = [...ordered, [first[0], first[1]]];

  return {
    type: 'Polygon',
    coordinates: [closedRing],
  };
}

/**
 * Approximates planar polygon area in square feet and Kerala cents (1 cent = 435.6 sq.ft).
 */
function estimatePlotAreaSqFt(vertices: readonly GeoPoint[]): {
  readonly sqFt: number;
  readonly cents: number;
} {
  if (vertices.length < 3) {
    return { sqFt: 0, cents: 0 };
  }
  const ref = vertices[0];
  if (!ref) {
    return { sqFt: 0, cents: 0 };
  }
  const latRad = (ref.lat * Math.PI) / 180;
  const metersPerDegLat = 111_132;
  const metersPerDegLng = 111_320 * Math.cos(latRad);

  let areaM2Twice = 0;
  for (let i = 0; i < vertices.length; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    if (!a || !b) continue;
    const ax = (a.lng - ref.lng) * metersPerDegLng;
    const ay = (a.lat - ref.lat) * metersPerDegLat;
    const bx = (b.lng - ref.lng) * metersPerDegLng;
    const by = (b.lat - ref.lat) * metersPerDegLat;
    areaM2Twice += ax * by - bx * ay;
  }
  const areaSqMeters = Math.abs(areaM2Twice) * 0.5;
  const sqFt = areaSqMeters * 10.7639104;
  return {
    sqFt: Math.round(sqFt),
    cents: Number((sqFt / 435.6).toFixed(2)),
  };
}

type WizardStep = 1 | 2 | 3 | 4 | 5;

export type SellPricingBasis = 'PER_UNIT' | 'TOTAL';

const DEFAULT_LAND_AREA_UNITS: ReadonlyArray<{
  readonly value: string;
  readonly label: string;
}> = [
  { value: 'cents', label: 'Cent' },
  { value: 'acres', label: 'Acre' },
  { value: 'sqft', label: 'Sq.ft' },
  { value: 'sqm', label: 'Sq.m' },
];

const DEFAULT_LOT_UNITS: ReadonlyArray<{
  readonly value: string;
  readonly label: string;
}> = [
  { value: 'unit', label: 'Unit' },
  { value: 'piece', label: 'Piece' },
  { value: 'pack', label: 'Pack' },
  { value: 'box', label: 'Box' },
  { value: 'kg', label: 'Kg' },
  { value: 'ton', label: 'Ton' },
  { value: 'litre', label: 'Litre' },
  { value: 'meter', label: 'Meter' },
];

function parsePositiveWizardNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const num = Number(raw.trim());
    if (Number.isFinite(num) && num > 0) {
      return num;
    }
  }
  return null;
}

export function formatUnitToggleName(unitSingular: string): string {
  switch (unitSingular.trim().toLowerCase()) {
    case 'cent':
      return 'Cent';
    case 'acre':
      return 'Acre';
    case 'sqft':
      return 'Sq.ft';
    case 'sqm':
      return 'Sq.m';
    case 'unit':
      return 'Unit';
    case 'piece':
      return 'Piece';
    case 'pack':
      return 'Pack';
    case 'box':
      return 'Box';
    case 'kg':
      return 'Kg';
    case 'ton':
      return 'Ton';
    case 'litre':
      return 'Litre';
    case 'meter':
      return 'Meter';
    default: {
      const cleaned = unitSingular.trim();
      return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Unit';
    }
  }
}

export interface WizardPrimaryUnitMeta {
  readonly isLand: boolean;
  readonly quantity: number | null;
  readonly usingBoundaryFallback: boolean;
  readonly unitSingular: string;
  readonly unitPlural: string;
  readonly unitDisplayTitle: string;
  readonly togglePerUnitLabel: string;
  readonly toggleTotalLabel: string;
  readonly quantityLabel: string;
  readonly quantityFieldKey: 'area_value' | 'lot_quantity';
  readonly unitFieldKey: 'area_unit' | 'lot_unit';
  readonly rawSelectedUnitValue: string;
}

export function resolveWizardPrimaryUnitMeta(params: {
  readonly categoryKey: string;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly boundaryAreaCent?: number | null;
}): WizardPrimaryUnitMeta {
  const normKey = params.categoryKey.trim().toLowerCase();
  const isLand = normKey === 'real_estate.land';

  if (isLand) {
    const explicitArea = parsePositiveWizardNumber(params.attributes.area_value);
    const boundaryCent = parsePositiveWizardNumber(params.boundaryAreaCent);
    const usingBoundaryFallback = explicitArea === null && boundaryCent !== null;
    const quantity = explicitArea ?? boundaryCent;
    const rawSelectedUnit =
      typeof params.attributes.area_unit === 'string' && params.attributes.area_unit.trim()
        ? params.attributes.area_unit.trim()
        : 'cents';
    const unitMeta = normalizeAreaUnitLabels(
      usingBoundaryFallback ? 'cents' : rawSelectedUnit,
    );
    const unitDisplayTitle = formatUnitToggleName(unitMeta.singular);
    return {
      isLand: true,
      quantity,
      usingBoundaryFallback,
      unitSingular: unitMeta.singular,
      unitPlural: unitMeta.plural,
      unitDisplayTitle,
      togglePerUnitLabel: `Price per ${unitDisplayTitle}`,
      toggleTotalLabel: 'Total Plot Price',
      quantityLabel: 'Plot Area',
      quantityFieldKey: 'area_value',
      unitFieldKey: 'area_unit',
      rawSelectedUnitValue: rawSelectedUnit,
    };
  }

  const lotQty = parsePositiveWizardNumber(params.attributes.lot_quantity);
  const rawLotUnit =
    typeof params.attributes.lot_unit === 'string' && params.attributes.lot_unit.trim()
      ? params.attributes.lot_unit.trim()
      : 'unit';
  const unitMeta = normalizeLotUnitLabels(rawLotUnit);
  const unitDisplayTitle = formatUnitToggleName(unitMeta.singular);
  return {
    isLand: false,
    quantity: lotQty,
    usingBoundaryFallback: false,
    unitSingular: unitMeta.singular,
    unitPlural: unitMeta.plural,
    unitDisplayTitle,
    togglePerUnitLabel: `Price per ${unitDisplayTitle}`,
    toggleTotalLabel: 'Total Lot Price',
    quantityLabel: 'Lot Quantity',
    quantityFieldKey: 'lot_quantity',
    unitFieldKey: 'lot_unit',
    rawSelectedUnitValue: rawLotUnit,
  };
}

export interface BidirectionalPrimaryUnitResult {
  readonly meta: WizardPrimaryUnitMeta;
  readonly effectivePerUnitInr: number | null;
  readonly effectiveTotalInr: number | null;
  readonly nextPriceInrInput: string;
  readonly nextPerUnitRateInput: string;
  readonly exactRateFormatted: string | null;
  readonly compactRateFormatted: string | null;
  readonly rateSummaryFormatted: string | null;
  readonly totalSummaryFormatted: string | null;
  readonly quantitySummaryFormatted: string | null;
  readonly attributesPatch: {
    readonly pricing_basis: SellPricingBasis;
    readonly price_unit: string;
    readonly price_per_unit_inr: number | undefined;
  };
}

export function computeBidirectionalPrimaryUnitPricing(params: {
  readonly categoryKey: string;
  readonly basis: SellPricingBasis;
  readonly perUnitRateInput: string;
  readonly totalPriceInput: string;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly boundaryAreaCent?: number | null;
}): BidirectionalPrimaryUnitResult {
  const meta = resolveWizardPrimaryUnitMeta({
    categoryKey: params.categoryKey,
    attributes: params.attributes,
    boundaryAreaCent: params.boundaryAreaCent,
  });

  const parsedPerUnit = parsePositiveWizardNumber(params.perUnitRateInput);
  const parsedTotal = parsePositiveWizardNumber(params.totalPriceInput);
  const qty = meta.quantity;

  let effectivePerUnitInr: number | null = null;
  let effectiveTotalInr: number | null = null;
  let nextPriceInrInput = params.totalPriceInput;
  let nextPerUnitRateInput = params.perUnitRateInput;

  if (params.basis === 'PER_UNIT') {
    effectivePerUnitInr = parsedPerUnit !== null ? Math.max(1, Math.round(parsedPerUnit)) : null;
    if (effectivePerUnitInr !== null && qty !== null && qty > 0) {
      effectiveTotalInr = Math.max(1, Math.round(effectivePerUnitInr * qty));
      nextPriceInrInput = String(effectiveTotalInr);
    } else {
      effectiveTotalInr = null;
      nextPriceInrInput = '';
    }
  } else {
    effectiveTotalInr = parsedTotal !== null ? Math.max(1, Math.round(parsedTotal)) : null;
    if (effectiveTotalInr !== null && qty !== null && qty > 0) {
      effectivePerUnitInr = Math.max(1, Math.round(effectiveTotalInr / qty));
      nextPerUnitRateInput = String(effectivePerUnitInr);
    } else {
      effectivePerUnitInr = null;
    }
  }

  const exactRateFormatted =
    effectivePerUnitInr !== null
      ? `${formatExactUnitInr(effectivePerUnitInr)} / ${meta.unitSingular}`
      : null;
  const compactRateFormatted =
    effectivePerUnitInr !== null
      ? `${formatReadableUnitInr(effectivePerUnitInr)}/${meta.unitSingular}`
      : null;
  const rateSummaryFormatted =
    effectivePerUnitInr !== null && exactRateFormatted && compactRateFormatted
      ? effectivePerUnitInr >= 100_000
        ? `${exactRateFormatted} (${compactRateFormatted})`
        : exactRateFormatted
      : null;

  const totalSummaryFormatted =
    effectiveTotalInr !== null ? formatInr(effectiveTotalInr) : null;
  const quantitySummaryFormatted =
    qty !== null
      ? `${Number.isInteger(qty) ? qty.toLocaleString('en-IN') : Number(qty.toFixed(2))} ${
          qty === 1 ? meta.unitSingular : meta.unitPlural
        }`
      : null;

  return {
    meta,
    effectivePerUnitInr,
    effectiveTotalInr,
    nextPriceInrInput,
    nextPerUnitRateInput,
    exactRateFormatted,
    compactRateFormatted,
    rateSummaryFormatted,
    totalSummaryFormatted,
    quantitySummaryFormatted,
    attributesPatch: {
      pricing_basis: params.basis,
      price_unit: meta.unitSingular,
      price_per_unit_inr: effectivePerUnitInr ?? undefined,
    },
  };
}

export function computeWizardAreaRatePreview(params: {
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly priceInr: number;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly boundaryAreaCent?: number | null;
}): string | null {
  if (!Number.isFinite(params.priceInr) || params.priceInr <= 0) {
    return null;
  }

  const resolved = resolveListingUnitPricing({
    categoryKey: params.categoryKey,
    listingType: params.listingType,
    priceInr: params.priceInr,
    attributes: params.attributes,
    boundaryAreaCent: params.boundaryAreaCent,
  });

  if (resolved) {
    const prettyUnit =
      resolved.unit === 'sqft'
        ? 'sq.ft'
        : resolved.unit === 'sqft/mo'
          ? 'sq.ft / mo'
          : resolved.unit === 'sqm'
            ? 'sq.m'
            : resolved.unit === 'sqm/mo'
              ? 'sq.m / mo'
              : resolved.unit.endsWith('/mo')
                ? `${resolved.unit.slice(0, -3)} / mo`
                : resolved.unit;
    return `≈ ${formatExactUnitInr(resolved.value)} / ${prettyUnit}`;
  }

  // Fallback for residential SALE when seller filled `area_value` prior to `built_up_sqft`
  const normKey = params.categoryKey.trim().toLowerCase();
  if (
    params.listingType === 'SALE' &&
    (normKey === 'real_estate.house' ||
      normKey === 'real_estate.apartment' ||
      normKey === 'real_estate.villa')
  ) {
    const areaVal = parsePositiveWizardNumber(params.attributes.area_value);
    if (areaVal !== null) {
      const unitMeta = normalizeAreaUnitLabels(params.attributes.area_unit ?? 'sqft');
      const sqft =
        unitMeta.singular === 'cent'
          ? areaVal * 435.6
          : unitMeta.singular === 'acre'
            ? areaVal * 43_560
            : unitMeta.singular === 'sqm'
              ? areaVal * 10.7639104
              : areaVal;
      if (sqft > 0) {
        const perSqft = Math.max(1, Math.round(params.priceInr / sqft));
        return `≈ ${formatExactUnitInr(perSqft)} / sq.ft`;
      }
    }
  }

  return null;
}

export function computeSingleItemPriceMeta(params: {
  readonly listingType: ListingType;
  readonly isFreeMode: boolean;
  readonly isRealEstate: boolean;
  readonly parsedPriceInr: number;
}): {
  readonly label: string;
  readonly helperText: string;
} {
  if (params.isFreeMode || params.listingType === 'GIVEAWAY') {
    return {
      label: 'Giveaway Price (₹ INR)',
      helperText: 'Free (₹0 Giveaway)',
    };
  }
  if (params.listingType === 'RENT') {
    return {
      label: 'Monthly Rent (₹ INR) *',
      helperText:
        Number.isFinite(params.parsedPriceInr) && params.parsedPriceInr > 0
          ? `${formatInr(params.parsedPriceInr)} / month`
          : 'Enter whole-rupee monthly rent in INR',
    };
  }
  return {
    label: 'Item Price (₹ INR) — Full Product Price *',
    helperText:
      Number.isFinite(params.parsedPriceInr) && params.parsedPriceInr > 0
        ? `${formatInr(params.parsedPriceInr)} — Exact price for entire item`
        : 'Enter integer INR amount — Exact price for entire item',
  };
}

export default function SellWizardPage() {
  const router = useRouter();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [sessionChecked, setSessionChecked] = useState<boolean>(false);

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Modes & Categories
  const [modes, setModes] = useState<readonly ModeSummaryDto[]>([]);
  const [modesLoading, setModesLoading] = useState<boolean>(false);
  const [selectedMode, setSelectedMode] = useState<ConcreteModeKey>('real_estate');
  const [categoriesByMode, setCategoriesByMode] = useState<
    Readonly<Record<string, readonly CategoryNodeDto[]>>
  >({});
  const [categoriesLoading, setCategoriesLoading] = useState<boolean>(false);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>('');

  // Draft listing tracking (created lazily on Step 2 upload or Step 4/5 save/publish)
  const [draftListingId, setDraftListingId] = useState<string | null>(null);
  const [draftPublicCode, setDraftPublicCode] = useState<string | null>(null);
  const [editingOriginalStatus, setEditingOriginalStatus] =
    useState<ListingStatus | null>(null);
  const [hydratingDraft, setHydratingDraft] = useState<boolean>(false);
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [draftSaveNotice, setDraftSaveNotice] = useState<string | null>(null);
  const [localBackupPreview, setLocalBackupPreview] =
    useState<LocalDraftBackup | null>(null);
  const draftPromiseRef = useRef<Promise<string> | null>(null);
  const hydrationLockRef = useRef<boolean>(false);
  const hydratedFromUrlRef = useRef<boolean>(false);

  // Step 2: Photos, Direct Short Video, External Video Link & AI Draft Auto-Fill
  const [photos, setPhotos] = useState<readonly UploadedPhotoItem[]>([]);
  const [shortVideo, setShortVideo] = useState<UploadedShortVideoItem | null>(null);
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [dragOverPhotoId, setDragOverPhotoId] = useState<string | null>(null);
  const [externalVideoUrl, setExternalVideoUrl] = useState<string>('');
  const [dismissedTypingConflictMode, setDismissedTypingConflictMode] =
    useState<ConcreteModeKey | null>(null);
  const [aiJob, setAiJob] = useState<AiDraftJobDto | null>(null);
  const [aiPolling, setAiPolling] = useState<boolean>(false);
  const [aiUserNote, setAiUserNote] = useState<string>('');
  const [aiSuggestedFields, setAiSuggestedFields] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [pendingAiModeConflict, setPendingAiModeConflict] =
    useState<PendingAiModeConflict | null>(null);

  // Voice description dictation (Web Speech API)
  const [voiceSupported, setVoiceSupported] = useState<boolean>(false);
  const [voiceListening, setVoiceListening] = useState<boolean>(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'ml-IN'>('en-IN');
  const [voiceStatusText, setVoiceStatusText] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  // Boundary drawn-area sync badge
  const [appliedDrawnAreaCents, setAppliedDrawnAreaCents] = useState<number | null>(
    null,
  );

  // Publish celebration state
  const [publishedResult, setPublishedResult] =
    useState<PublishedCelebrationState | null>(null);

  // Step 3: Category Schema & Dynamic Attributes
  const [categorySchema, setCategorySchema] = useState<CategorySchemaDto | null>(null);
  const [schemaLoading, setSchemaLoading] = useState<boolean>(false);
  const [listingType, setListingType] = useState<ListingType>('SALE');
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [priceInrInput, setPriceInrInput] = useState<string>('');
  const [pricingBasis, setPricingBasis] = useState<SellPricingBasis>('PER_UNIT');
  const [perUnitRateInput, setPerUnitRateInput] = useState<string>('');
  const [negotiable, setNegotiable] = useState<boolean>(true);
  const [openToExchange, setOpenToExchange] = useState<boolean>(false);
  const [condition, setCondition] = useState<ItemCondition | null>(null);
  const [attributes, setAttributes] = useState<Readonly<Record<string, unknown>>>({});

  // Step 4: Location, Plot Boundary & Publish
  const defaultPreset = HYPERLOCAL_PRESETS[0]!;
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [localitySearchQuery, setLocalitySearchQuery] = useState<string>('');
  const [localityResults, setLocalityResults] = useState<readonly LocalityDto[]>([]);
  const [selectedLocalityId, setSelectedLocalityId] = useState<string | undefined>(undefined);
  const [selectedLocalityLabel, setSelectedLocalityLabel] = useState<string>(
    `${defaultPreset.locality}, ${defaultPreset.city}`,
  );
  const [pinPoint, setPinPoint] = useState<GeoPoint>({
    lat: defaultPreset.lat,
    lng: defaultPreset.lng,
  });
  const [anchorLocation, setAnchorLocation] = useState<GeoPoint>({
    lat: defaultPreset.lat,
    lng: defaultPreset.lng,
  });
  const [mapCenter, setMapCenter] = useState<GeoPoint>({
    lat: defaultPreset.lat,
    lng: defaultPreset.lng,
  });
  const [mapZoom, setMapZoom] = useState<number>(17);
  const [privacyRadiusM, setPrivacyRadiusM] = useState<number>(1000);
  const [pinClampNotice, setPinClampNotice] = useState<string | null>(null);
  const [canvasTool, setCanvasTool] = useState<'PIN' | 'POLYGON'>('PIN');
  const [boundaryVertices, setBoundaryVertices] = useState<readonly GeoPoint[]>([]);
  const [locationPrecision, setLocationPrecision] =
    useState<LocationPrecision>('APPROXIMATE');

  // Errors & submission state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationDetails, setValidationDetails] = useState<readonly string[]>([]);
  const [publishing, setPublishing] = useState<boolean>(false);

  const activeTheme = MODE_THEMES[selectedMode] ?? MODE_THEMES.all;
  const isRealEstate =
    selectedMode === 'real_estate' || selectedCategoryKey.startsWith('real_estate.');
  const isFreeMode = selectedMode === 'free';
  const isCategoryLocked =
    editingOriginalStatus === 'ACTIVE' || editingOriginalStatus === 'RESERVED';

  useEffect(() => {
    setSession(readWebSession());
    setSessionChecked(true);
    setVoiceSupported(getSpeechRecognitionCtor() !== null);

    // Only auto-read GPS when not opening an existing edit/draft URL
    const hasEditParam =
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).has('edit') ||
        new URLSearchParams(window.location.search).has('draftId'));

    if (!hasEditParam && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (hydratedFromUrlRef.current) return;
          const pt = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          };
          setPinPoint(pt);
          setAnchorLocation(pt);
          setMapCenter(pt);
          setSelectedPresetId('');
          setSelectedLocalityLabel(
            `Current GPS (${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)})`,
          );
        },
        () => {
          // Keep preset fallback when permission is not granted yet.
        },
        { enableHighAccuracy: true, timeout: 5000 },
      );
    }
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  // Stop speech recognition cleanly on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, []);

  // Hydrate existing listing / draft from `?edit=<id>` or `?draftId=<id>`, or detect local backup
  useEffect(() => {
    if (!sessionChecked || !session || typeof window === 'undefined') {
      return;
    }
    if (hydratedFromUrlRef.current) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const editOrDraftId = params.get('edit')?.trim() || params.get('draftId')?.trim();

    if (!editOrDraftId) {
      try {
        const raw = window.localStorage.getItem(LOCAL_DRAFT_BACKUP_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<LocalDraftBackup>;
          if (
            parsed &&
            parsed.version === 1 &&
            (Boolean(parsed.title?.trim()) ||
              Boolean(parsed.description?.trim()) ||
              Boolean(parsed.selectedCategoryKey))
          ) {
            setLocalBackupPreview(parsed as LocalDraftBackup);
          }
        }
      } catch {
        // Ignore malformed localStorage backup
      }
      return;
    }

    hydratedFromUrlRef.current = true;
    hydrationLockRef.current = true;
    let cancelled = false;

    const hydrateListing = async () => {
      setHydratingDraft(true);
      setErrorMessage(null);
      try {
        const detail = await apiFetch<ListingDetailDto>(
          `/v1/listings/${encodeURIComponent(editOrDraftId)}`,
        );
        if (cancelled) return;

        setDraftListingId(detail.id);
        setDraftPublicCode(detail.publicCode);
        setEditingOriginalStatus(detail.status);

        const resolvedMode: ConcreteModeKey =
          detail.modeKey !== 'all' &&
          CONCRETE_MODES_ORDER.includes(detail.modeKey as ConcreteModeKey)
            ? (detail.modeKey as ConcreteModeKey)
            : 'real_estate';
        setSelectedMode(resolvedMode);
        setSelectedCategoryKey(detail.categoryKey);
        setListingType(detail.listingType);
        setTitle(detail.title ?? '');
        setDescription(detail.description ?? '');
        setPriceInrInput(
          detail.listingType === 'GIVEAWAY'
            ? '0'
            : detail.price?.amountInr > 0
              ? String(detail.price.amountInr)
              : '',
        );
        setNegotiable(Boolean(detail.price?.negotiable));
        setOpenToExchange(Boolean(detail.openToExchange));
        setCondition(detail.condition ?? null);

        const attrs =
          detail.attributes && typeof detail.attributes === 'object'
            ? { ...detail.attributes }
            : {};
        setAttributes(attrs);

        if (typeof attrs.external_video_url === 'string') {
          setExternalVideoUrl(attrs.external_video_url);
        }
        if (
          attrs.pricing_basis === 'PER_UNIT' ||
          attrs.pricing_basis === 'TOTAL'
        ) {
          setPricingBasis(attrs.pricing_basis);
        }
        if (
          typeof attrs.price_per_unit_inr === 'number' &&
          Number.isFinite(attrs.price_per_unit_inr) &&
          attrs.price_per_unit_inr > 0
        ) {
          setPerUnitRateInput(String(attrs.price_per_unit_inr));
        }

        if (Array.isArray(detail.media) && detail.media.length > 0) {
          const sorted = [...detail.media].sort((a, b) => a.sortOrder - b.sortOrder);
          const mappedPhotos: UploadedPhotoItem[] = sorted.map((m, idx) => ({
            localId: `hydrated-${m.id}`,
            filename: `Photo ${idx + 1}`,
            sizeBytes: 0,
            previewUrl:
              m.variants.card720 ??
              m.variants.thumb320 ??
              m.variants.full1440 ??
              '',
            mediaId: m.id,
            status:
              m.status === 'READY'
                ? 'READY'
                : m.status === 'PROCESSING'
                  ? 'PROCESSING'
                  : m.status === 'FAILED' || m.status === 'REJECTED'
                    ? 'FAILED'
                    : 'READY',
          }));
          setPhotos(mappedPhotos);
        }

        if (detail.publicPoint) {
          setPinPoint(detail.publicPoint);
          setAnchorLocation(detail.publicPoint);
          setMapCenter(detail.publicPoint);
          setSelectedPresetId('');
        }
        if (detail.localityName || detail.district) {
          setSelectedLocalityLabel(
            [detail.localityName, detail.district].filter(Boolean).join(', '),
          );
        }
        setLocationPrecision(detail.locationPrecision ?? 'APPROXIMATE');
        if (detail.modeKey !== 'real_estate') {
          const approx = detail.approxRadiusMeters ?? 1000;
          setPrivacyRadiusM(
            detail.locationPrecision === 'EXACT'
              ? 0
              : approx >= 2000
                ? 3000
                : 1000,
          );
        }

        const ring = detail.boundary?.coordinates?.[0];
        if (Array.isArray(ring) && ring.length >= 4) {
          const pts: GeoPoint[] = [];
          const lastIdx = ring.length - 1;
          for (let i = 0; i < ring.length; i += 1) {
            const tuple = ring[i];
            if (!tuple) continue;
            if (
              i === lastIdx &&
              ring[0] &&
              tuple[0] === ring[0][0] &&
              tuple[1] === ring[0][1]
            ) {
              continue;
            }
            pts.push({ lat: tuple[1], lng: tuple[0] });
          }
          setBoundaryVertices(pts);
        }

        setDraftSaveNotice(
          detail.status === 'ACTIVE'
            ? `Editing live listing ${detail.publicCode} (category locked).`
            : `Resumed draft ${detail.publicCode}.`,
        );
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof ConsumerApiError
              ? `Could not load listing ${editOrDraftId}: ${err.message}`
              : `Could not load listing ${editOrDraftId}.`,
          );
        }
      } finally {
        if (!cancelled) {
          setHydratingDraft(false);
          window.setTimeout(() => {
            hydrationLockRef.current = false;
          }, 350);
        }
      }
    };

    void hydrateListing();
    return () => {
      cancelled = true;
    };
  }, [sessionChecked, session]);

  // Auto-save form backup to localStorage (debounced)
  useEffect(() => {
    if (
      !session ||
      hydratingDraft ||
      publishedResult ||
      typeof window === 'undefined'
    ) {
      return;
    }
    const hasMeaningfulInput =
      title.trim().length > 0 ||
      description.trim().length > 0 ||
      priceInrInput.trim().length > 0 ||
      Object.keys(attributes).length > 0 ||
      boundaryVertices.length > 0 ||
      Boolean(draftListingId);
    if (!hasMeaningfulInput) return;

    const timer = window.setTimeout(() => {
      try {
        const snapshot: LocalDraftBackup = {
          version: 1,
          savedAt: new Date().toISOString(),
          draftListingId,
          draftPublicCode,
          selectedMode,
          selectedCategoryKey,
          listingType,
          title,
          description,
          priceInrInput,
          pricingBasis,
          perUnitRateInput,
          negotiable,
          openToExchange,
          condition,
          attributes,
          externalVideoUrl,
          pinPoint,
          anchorLocation,
          privacyRadiusM,
          locationPrecision,
          boundaryVertices,
          selectedLocalityLabel,
        };
        window.localStorage.setItem(
          LOCAL_DRAFT_BACKUP_KEY,
          JSON.stringify(snapshot),
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [
    session,
    hydratingDraft,
    publishedResult,
    draftListingId,
    draftPublicCode,
    selectedMode,
    selectedCategoryKey,
    listingType,
    title,
    description,
    priceInrInput,
    pricingBasis,
    perUnitRateInput,
    negotiable,
    openToExchange,
    condition,
    attributes,
    externalVideoUrl,
    pinPoint,
    anchorLocation,
    privacyRadiusM,
    locationPrecision,
    boundaryVertices,
    selectedLocalityLabel,
  ]);

  // Load enabled concrete modes
  useEffect(() => {
    let cancelled = false;
    const loadModes = async () => {
      setModesLoading(true);
      try {
        const list = await apiFetch<ModeSummaryDto[]>('/v1/modes', { auth: false });
        if (cancelled) return;
        const concrete = list.filter(
          (m) => m.enabled && !m.isVirtual && m.key !== 'all',
        );
        setModes(concrete);
        const firstConcrete = concrete[0];
        if (
          firstConcrete &&
          firstConcrete.key !== 'all' &&
          !concrete.some((m) => m.key === selectedMode)
        ) {
          setSelectedMode(firstConcrete.key);
        }
      } catch {
        // Fallback relies on CONCRETE_MODES_ORDER & MODE_THEMES
      } finally {
        if (!cancelled) {
          setModesLoading(false);
        }
      }
    };
    void loadModes();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load categories for the selected mode
  useEffect(() => {
    if (categoriesByMode[selectedMode]) {
      const existing = categoriesByMode[selectedMode] ?? [];
      if (
        existing.length > 0 &&
        !existing.some((c) => c.key === selectedCategoryKey)
      ) {
        setSelectedCategoryKey(existing[0]?.key ?? '');
      }
      return;
    }

    let cancelled = false;
    const loadCategories = async () => {
      setCategoriesLoading(true);
      try {
        const cats = await apiFetch<CategoryNodeDto[]>('/v1/categories', {
          auth: false,
          query: { mode: selectedMode },
        });
        if (cancelled) return;
        const enabledCats = cats.filter((c) => c.enabled);
        setCategoriesByMode((prev) => ({ ...prev, [selectedMode]: enabledCats }));
        if (
          enabledCats.length > 0 &&
          !enabledCats.some((c) => c.key === selectedCategoryKey)
        ) {
          setSelectedCategoryKey(enabledCats[0]?.key ?? '');
        }
      } catch (err) {
        if (!cancelled && err instanceof ConsumerApiError) {
          setErrorMessage(`Could not load categories for ${selectedMode}: ${err.message}`);
        }
      } finally {
        if (!cancelled) {
          setCategoriesLoading(false);
        }
      }
    };
    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [selectedMode, categoriesByMode, selectedCategoryKey]);

  // Enforce mode-level invariants when switching mode/category
  useEffect(() => {
    if (isRealEstate) {
      setCondition(null);
    }
    if (isFreeMode) {
      setListingType('GIVEAWAY');
      setPriceInrInput('0');
      setNegotiable(false);
    } else if (listingType === 'GIVEAWAY') {
      setListingType('SALE');
      if (priceInrInput === '0') {
        setPriceInrInput('');
      }
    }
    if (!isRealEstate) {
      setCanvasTool('PIN');
      if (!hydrationLockRef.current) {
        setBoundaryVertices([]);
      }
      setMapZoom(privacyRadiusM >= 3000 ? 12 : privacyRadiusM >= 1000 ? 14 : 16);
    } else {
      setMapZoom(17);
      setPinClampNotice(null);
      if (
        !hydrationLockRef.current &&
        geoDistanceMeters(anchorLocation, pinPoint) > MAX_REAL_ESTATE_OFFSET_METERS
      ) {
        setPinPoint(anchorLocation);
      }
    }
  }, [isRealEstate, isFreeMode]);

  // Fetch dynamic category schema whenever selectedCategoryKey changes
  useEffect(() => {
    if (!selectedCategoryKey) {
      setCategorySchema(null);
      return;
    }
    let cancelled = false;
    const loadSchema = async () => {
      setSchemaLoading(true);
      try {
        const dto = await apiFetch<CategorySchemaDto>(
          `/v1/categories/${encodeURIComponent(selectedCategoryKey)}/schema`,
          { auth: false },
        );
        if (cancelled) return;
        setCategorySchema(dto);

        if (isFreeMode) {
          setListingType('GIVEAWAY');
          setPriceInrInput('0');
        } else if (!dto.allowedListingTypes.includes(listingType)) {
          const fallbackType = dto.allowedListingTypes[0] ?? 'SALE';
          setListingType(fallbackType);
          if (fallbackType === 'GIVEAWAY') {
            setPriceInrInput('0');
          }
        }

        if (dto.modeKey === 'real_estate' || dto.categoryKey.startsWith('real_estate.')) {
          setCondition(null);
        } else if (dto.requiresCondition && condition === null) {
          setCondition('GOOD');
        }
      } catch (err) {
        if (!cancelled && err instanceof ConsumerApiError) {
          setErrorMessage(`Failed to load schema for ${selectedCategoryKey}: ${err.message}`);
        }
      } finally {
        if (!cancelled) {
          setSchemaLoading(false);
        }
      }
    };
    void loadSchema();
    return () => {
      cancelled = true;
    };
  }, [selectedCategoryKey]);

  // Search localities when typing in Step 4 gazetteer search
  useEffect(() => {
    const trimmed = localitySearchQuery.trim();
    if (trimmed.length < 2) {
      setLocalityResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const results = await apiFetch<LocalityDto[]>('/v1/localities/search', {
            auth: false,
            query: { q: trimmed, limit: 8 },
          });
          if (!cancelled) {
            setLocalityResults(results);
          }
        } catch {
          if (!cancelled) {
            setLocalityResults([]);
          }
        }
      })();
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [localitySearchQuery]);

  /**
   * Ensures a server-side `DRAFT` listing exists so presigned `LISTING` media
   * uploads attach directly to `ListingMedia` and enqueue `media.process`.
   */
  const ensureDraftListing = useCallback(async (): Promise<string> => {
    if (draftListingId) {
      return draftListingId;
    }
    if (draftPromiseRef.current) {
      return draftPromiseRef.current;
    }
    if (!selectedCategoryKey) {
      throw new Error('Select a category in Step 1 before uploading photos.');
    }

    const promise = (async () => {
      const effectiveType: ListingType = isFreeMode ? 'GIVEAWAY' : listingType;
      const effectivePrivacyRadiusM = isRealEstate
        ? locationPrecision === 'EXACT'
          ? 0
          : 400
        : privacyRadiusM;
      const effectiveAnchor = isRealEstate ? pinPoint : anchorLocation;
      const parsedVideo = parseExternalVideoLink(externalVideoUrl);
      const draftAttrs: Record<string, unknown> = {};
      if (parsedVideo.valid && parsedVideo.normalized) {
        draftAttrs.external_video_url = parsedVideo.normalized;
      }
      const created = await apiFetch<
        ListingDetailDto | { id: string; publicCode: string }
      >('/v1/listings', {
        method: 'POST',
        body: {
          categoryKey: selectedCategoryKey,
          listingType: effectiveType,
          ...(title.trim().length >= 5 ? { title: title.trim() } : {}),
          ...(description.trim().length > 0 ? { description: description.trim() } : {}),
          ...(effectiveType === 'GIVEAWAY' ? { priceInr: 0 } : {}),
          negotiable: effectiveType === 'GIVEAWAY' ? false : negotiable,
          openToExchange,
          condition: isRealEstate ? null : condition,
          attributes: draftAttrs,
          location: pinPoint,
          anchorLocation: effectiveAnchor,
          privacyRadiusM: effectivePrivacyRadiusM,
          locationPrecision,
          ...(selectedLocalityId ? { localityId: selectedLocalityId } : {}),
        },
      });
      setDraftListingId(created.id);
      setDraftPublicCode(created.publicCode);
      return created.id;
    })();

    draftPromiseRef.current = promise;
    try {
      return await promise;
    } finally {
      draftPromiseRef.current = null;
    }
  }, [
    draftListingId,
    selectedCategoryKey,
    isFreeMode,
    listingType,
    title,
    description,
    negotiable,
    openToExchange,
    isRealEstate,
    condition,
    pinPoint,
    anchorLocation,
    privacyRadiusM,
    externalVideoUrl,
    locationPrecision,
    selectedLocalityId,
  ]);

  const persistPhotoOrder = useCallback(
    async (nextPhotos: readonly UploadedPhotoItem[]) => {
      if (!draftListingId) return;
      const orderedIds = nextPhotos
        .map((p) => p.mediaId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0);
      if (orderedIds.length < 2) return;
      try {
        await apiFetch(`/v1/listings/${draftListingId}/media/order`, {
          method: 'PATCH',
          body: { mediaIds: orderedIds },
        });
      } catch {
        // Non-fatal; order will also be synced on save/publish
      }
    },
    [draftListingId],
  );

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    setPhotos(next);
    void persistPhotoOrder(next);
  };

  const handleSetAsCover = (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    const next = [...photos];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.unshift(moved);
    setPhotos(next);
    void persistPhotoOrder(next);
  };

  const handlePhotoDragStart = (localId: string) => {
    setDraggedPhotoId(localId);
  };

  const handlePhotoDragOver = (e: DragEvent<HTMLDivElement>, localId: string) => {
    e.preventDefault();
    if (dragOverPhotoId !== localId) {
      setDragOverPhotoId(localId);
    }
  };

  const handlePhotoDrop = (targetLocalId: string) => {
    if (!draggedPhotoId || draggedPhotoId === targetLocalId) {
      setDraggedPhotoId(null);
      setDragOverPhotoId(null);
      return;
    }
    const fromIdx = photos.findIndex((p) => p.localId === draggedPhotoId);
    const toIdx = photos.findIndex((p) => p.localId === targetLocalId);
    if (fromIdx < 0 || toIdx < 0) {
      setDraggedPhotoId(null);
      setDragOverPhotoId(null);
      return;
    }
    const next = [...photos];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    setPhotos(next);
    setDraggedPhotoId(null);
    setDragOverPhotoId(null);
    void persistPhotoOrder(next);
  };

  const uploadSinglePhotoFile = useCallback(
    async (file: File, targetListingId: string, existingLocalId?: string) => {
      const localId =
        existingLocalId ??
        `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      if (existingLocalId) {
        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === existingLocalId
              ? {
                  ...item,
                  status: 'UPLOADING',
                  progressPct: 15,
                  errorText: undefined,
                }
              : item,
          ),
        );
      } else {
        const previewUrl = URL.createObjectURL(file);
        const placeholder: UploadedPhotoItem = {
          localId,
          filename: file.name,
          sizeBytes: file.size,
          previewUrl,
          mediaId: null,
          status: 'UPLOADING',
          file,
          progressPct: 15,
        };
        setPhotos((prev) => [...prev, placeholder]);
      }

      try {
        // 1. Request presigned S3/R2 PUT URL
        const presigned = await apiFetch<PresignUploadResponse>(
          '/v1/media/upload-url',
          {
            method: 'POST',
            body: {
              purpose: 'LISTING',
              listingId: targetListingId,
              type: 'IMAGE',
              filename: file.name,
              mimeType: file.type,
              sizeBytes: file.size,
            },
          },
        );

        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId ? { ...item, progressPct: 55 } : item,
          ),
        );

        // 2. Direct binary PUT to presigned S3/MinIO URL
        const putHeaders: Record<string, string> = {
          ...(presigned.requiredHeaders ?? {}),
        };
        if (!putHeaders['Content-Type'] && !putHeaders['content-type']) {
          putHeaders['Content-Type'] = file.type;
        }
        const putRes = await fetch(presigned.uploadUrl, {
          method: presigned.method ?? 'PUT',
          headers: putHeaders,
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Direct storage PUT failed (${putRes.status})`);
        }
        const etagHeader = putRes.headers.get('etag') ?? undefined;

        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId ? { ...item, progressPct: 88 } : item,
          ),
        );

        // 3. Complete upload & enqueue media.process
        const completed = await apiFetch<CompleteUploadResponse>(
          `/v1/media/${presigned.mediaId}/complete`,
          {
            method: 'POST',
            body: etagHeader ? { etag: etagHeader } : {},
          },
        );

        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  mediaId: completed.id,
                  progressPct: 100,
                  errorText: undefined,
                  status:
                    completed.status === 'READY'
                      ? 'READY'
                      : completed.status === 'PROCESSING'
                        ? 'PROCESSING'
                        : 'READY',
                }
              : item,
          ),
        );
      } catch (err) {
        const msg =
          err instanceof ConsumerApiError
            ? `${err.message} (${err.code})`
            : err instanceof Error
              ? err.message
              : 'Upload failed';
        setPhotos((prev) =>
          prev.map((item) =>
            item.localId === localId
              ? {
                  ...item,
                  status: 'FAILED',
                  progressPct: undefined,
                  errorText: msg,
                }
              : item,
          ),
        );
        setErrorMessage(`Photo upload failed for "${file.name}": ${msg}`);
      }
    },
    [],
  );

  const handlePhotoFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) {
      return;
    }
    const incoming = Array.from(fileList);
    e.target.value = '';

    setErrorMessage(null);
    setValidationDetails([]);

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setErrorMessage(`Maximum ${MAX_PHOTOS} photos allowed per listing.`);
      return;
    }

    const toUpload = incoming.slice(0, remainingSlots);
    for (const file of toUpload) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setErrorMessage(
          `Unsupported file "${file.name}" (${file.type || 'unknown'}). Allowed: JPEG, PNG, WebP.`,
        );
        return;
      }
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        setErrorMessage(
          `"${file.name}" exceeds the 15 MB photo size limit (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
        );
        return;
      }
    }

    let targetListingId: string;
    try {
      targetListingId = await ensureDraftListing();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to initialize listing draft.',
      );
      return;
    }

    for (const file of toUpload) {
      await uploadSinglePhotoFile(file, targetListingId);
    }
  };

  const typingModeConflict = useMemo(
    () => detectTypingModeConflict(selectedMode, title, description),
    [selectedMode, title, description],
  );

  useEffect(() => {
    setDismissedTypingConflictMode(null);
  }, [selectedMode]);

  const handleShortVideoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setDraftSaveNotice(null);

    const lowerName = file.name.toLowerCase();
    const mimeOk =
      ALLOWED_VIDEO_MIME_TYPES.has(file.type) ||
      lowerName.endsWith('.mp4') ||
      lowerName.endsWith('.webm') ||
      lowerName.endsWith('.mov');
    if (!mimeOk) {
      setErrorMessage(
        'Short video must be MP4, WebM, or QuickTime (.mov) format.',
      );
      return;
    }
    if (file.size > SHORT_VIDEO_HARD_CAP_BYTES) {
      setErrorMessage(
        `Video "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB — exceeds the 50 MB hard cap.`,
      );
      return;
    }

    let durationSec = 0;
    try {
      durationSec = await probeVideoDurationSec(file);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to verify video duration.',
      );
      return;
    }

    if (durationSec > MAX_SHORT_VIDEO_DURATION_SEC + 0.5) {
      setErrorMessage(
        `Video "${file.name}" is ${Math.round(durationSec)}s long — direct uploads must be ≤ ${MAX_SHORT_VIDEO_DURATION_SEC}s. For longer walkthroughs, paste a YouTube/Instagram link instead.`,
      );
      return;
    }

    const sizeWarning =
      file.size > SHORT_VIDEO_WARN_BYTES
        ? `File is ${(file.size / (1024 * 1024)).toFixed(1)} MB (above the 30 MB fast-load target, within 50 MB cap).`
        : undefined;

    let targetListingId: string;
    try {
      targetListingId = await ensureDraftListing();
    } catch (err) {
      setErrorMessage(
        err instanceof ConsumerApiError
          ? `Could not create draft listing: ${err.message} (${err.code})`
          : 'Could not initialize draft listing before video upload.',
      );
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setShortVideo({
      filename: file.name,
      sizeBytes: file.size,
      durationSec: Math.round(durationSec),
      previewUrl,
      mediaId: null,
      status: 'UPLOADING',
      ...(sizeWarning ? { sizeWarning } : {}),
    });

    try {
      const contentType = file.type || 'video/mp4';
      const presigned = await apiFetch<PresignUploadResponse>(
        '/v1/media/upload-url',
        {
          method: 'POST',
          body: {
            purpose: 'LISTING',
            listingId: targetListingId,
            type: 'VIDEO',
            mediaType: 'VIDEO',
            filename: file.name,
            mimeType: contentType,
            contentType,
            sizeBytes: file.size,
          },
        },
      );

      const putHeaders: Record<string, string> = {
        ...(presigned.requiredHeaders ?? {}),
      };
      if (!putHeaders['Content-Type'] && !putHeaders['content-type']) {
        putHeaders['Content-Type'] = contentType;
      }
      const putRes = await fetch(presigned.uploadUrl, {
        method: presigned.method ?? 'PUT',
        headers: putHeaders,
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Direct video storage PUT failed (${putRes.status})`);
      }
      const etagHeader = putRes.headers.get('etag') ?? undefined;

      const completed = await apiFetch<CompleteUploadResponse>(
        `/v1/media/${presigned.mediaId}/complete`,
        {
          method: 'POST',
          body: etagHeader ? { etag: etagHeader } : {},
        },
      );

      setShortVideo((prev) =>
        prev
          ? {
              ...prev,
              mediaId: completed.id,
              status:
                completed.status === 'READY'
                  ? 'READY'
                  : completed.status === 'PROCESSING'
                    ? 'PROCESSING'
                    : 'READY',
            }
          : prev,
      );
      setDraftSaveNotice(`Short video "${file.name}" uploaded and attached to your draft.`);
    } catch (err) {
      const msg =
        err instanceof ConsumerApiError
          ? `${err.message} (${err.code})`
          : err instanceof Error
            ? err.message
            : 'Video upload failed';
      setShortVideo((prev) =>
        prev ? { ...prev, status: 'FAILED', errorText: msg } : prev,
      );
      setErrorMessage(`Short video upload failed for "${file.name}": ${msg}`);
    }
  };

  const handleRemoveShortVideo = async () => {
    const current = shortVideo;
    if (!current) return;
    if (current.mediaId) {
      try {
        await apiFetch(`/v1/media/${current.mediaId}`, { method: 'DELETE' });
      } catch {
        // Non-fatal cleanup error
      }
    }
    if (current.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(current.previewUrl);
    }
    setShortVideo(null);
  };

  const handleRetryPhoto = async (photo: UploadedPhotoItem) => {
    if (!photo.file) {
      setErrorMessage(
        'Original file is no longer in memory. Please remove and re-select the photo.',
      );
      return;
    }
    setErrorMessage(null);
    let targetListingId: string;
    try {
      targetListingId = await ensureDraftListing();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to initialize listing draft.',
      );
      return;
    }
    await uploadSinglePhotoFile(photo.file, targetListingId, photo.localId);
  };

  const handleRemovePhoto = async (photo: UploadedPhotoItem) => {
    if (photo.mediaId) {
      try {
        await apiFetch(`/v1/media/${photo.mediaId}`, { method: 'DELETE' });
      } catch {
        // Allow removing from local UI even if already deleted
      }
    }
    if (photo.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(photo.previewUrl);
    }
    setPhotos((prev) => prev.filter((p) => p.localId !== photo.localId));
  };

  const uploadedMediaIds = useMemo(
    () =>
      photos
        .map((p) => p.mediaId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    [photos],
  );

  // Refresh PROCESSING media status in background when draft exists
  useEffect(() => {
    if (!draftListingId) return;
    const hasProcessing = photos.some((p) => p.status === 'PROCESSING');
    if (!hasProcessing) return;

    let cancelled = false;
    const interval = window.setInterval(() => {
      void (async () => {
        try {
          const detail = await apiFetch<ListingDetailDto>(
            `/v1/listings/${draftListingId}`,
          );
          if (cancelled || !Array.isArray(detail.media)) return;
          const statusById = new Map(detail.media.map((m) => [m.id, m.status]));
          setPhotos((prev) =>
            prev.map((item) => {
              if (!item.mediaId) return item;
              const serverStatus = statusById.get(item.mediaId);
              if (serverStatus === 'READY') {
                return { ...item, status: 'READY' };
              }
              if (serverStatus === 'FAILED' || serverStatus === 'REJECTED') {
                return {
                  ...item,
                  status: 'FAILED',
                  errorText: `Media processing ${serverStatus}`,
                };
              }
              return item;
            }),
          );
        } catch {
          // Ignore background poll error
        }
      })();
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [draftListingId, photos]);

  const handleAutoFillWithAi = async () => {
    if (uploadedMediaIds.length === 0) {
      setErrorMessage('Upload at least 1 photo before running Auto-Fill with AI.');
      return;
    }
    setErrorMessage(null);
    setAiPolling(true);

    try {
      const createdJob = await apiFetch<AiDraftJobDto>('/v1/ai/listing-draft', {
        method: 'POST',
        timeoutMs: 12000,
        body: {
          mediaIds: uploadedMediaIds.slice(0, 12),
          modeKeyHint: selectedMode,
          modeHint: selectedMode,
          ...(selectedCategoryKey ? { categoryKeyHint: selectedCategoryKey } : {}),
          listingTypeHint: isFreeMode ? 'GIVEAWAY' : listingType,
          ...(aiUserNote.trim() ? { userNote: aiUserNote.trim() } : {}),
          locale: 'en',
        },
      });
      setAiJob(createdJob);

      // Poll GET /v1/ai/jobs/:id until SUCCEEDED or FAILED (up to 20 attempts)
      let current = createdJob;
      let attempts = 0;
      while (
        (current.status === 'QUEUED' || current.status === 'RUNNING') &&
        attempts < 20
      ) {
        await new Promise((resolve) => window.setTimeout(resolve, 1200));
        current = await apiFetch<AiDraftJobDto>(`/v1/ai/jobs/${createdJob.id}`);
        setAiJob(current);
        attempts += 1;
      }

      if (current.status === 'FAILED') {
        setErrorMessage(
          current.errorMessage ?? 'AI listing draft job failed. You can still fill details manually.',
        );
        return;
      }

      if (current.status === 'SUCCEEDED' && current.suggestion) {
        const sug = current.suggestion;
        const suggestedCategoryKey =
          (sug as { suggestedCategoryKey?: string }).suggestedCategoryKey ??
          sug.categoryKey;
        const derivedModeFromCat = suggestedCategoryKey?.split('.')[0];
        const detectedModeRaw =
          sug.modeKey && sug.modeKey !== 'all' ? sug.modeKey : derivedModeFromCat;
        const detectedMode = CONCRETE_MODES_ORDER.includes(
          detectedModeRaw as ConcreteModeKey,
        )
          ? (detectedModeRaw as ConcreteModeKey)
          : null;

        const nextBadges = new Set<string>(aiSuggestedFields);

        if (sug.title?.en) {
          setTitle(sug.title.en.slice(0, 120));
          nextBadges.add('title');
        }
        if (sug.description?.en) {
          setDescription(sug.description.en.slice(0, 4000));
          nextBadges.add('description');
        }

        const hasModeConflict =
          Boolean(detectedMode) &&
          detectedMode !== selectedMode &&
          !isFreeMode;

        if (hasModeConflict && detectedMode && suggestedCategoryKey) {
          // Hold mode/category/spec changes until seller confirms Switch Mode vs Keep Current
          setPendingAiModeConflict({
            detectedMode,
            detectedCategoryKey: suggestedCategoryKey,
            suggestion: sug,
          });
          setAiSuggestedFields(nextBadges);
          return;
        }

        setPendingAiModeConflict(null);
        if (!isRealEstate && sug.condition) {
          setCondition(sug.condition);
          nextBadges.add('condition');
        }
        if (!isFreeMode && sug.suggestedPriceInr !== null && sug.suggestedPriceInr > 0) {
          const targetCat = suggestedCategoryKey ?? selectedCategoryKey;
          const targetType = sug.listingType ?? listingType;
          if (classifyCategoryPricingKind(targetCat, targetType) === 'PRIMARY_UNIT') {
            setPricingBasis('TOTAL');
          }
          setPriceInrInput(String(sug.suggestedPriceInr));
          nextBadges.add('priceInr');
        }
        if (!isFreeMode && sug.listingType) {
          setListingType(sug.listingType);
        }
        if (suggestedCategoryKey && !isFreeMode) {
          setSelectedCategoryKey(suggestedCategoryKey);
        }
        if (sug.attributes && typeof sug.attributes === 'object') {
          const merged: Record<string, unknown> = { ...attributes };
          for (const [k, v] of Object.entries(sug.attributes)) {
            if (v !== undefined && v !== null) {
              merged[k] = v;
              nextBadges.add(`attr:${k}`);
            }
          }
          setAttributes(merged);
        }
        setAiSuggestedFields(nextBadges);
      }
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`AI Auto-Fill error: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Could not complete AI Auto-Fill right now.');
      }
    } finally {
      setAiPolling(false);
    }
  };

  const handleConfirmSwitchAiMode = () => {
    if (!pendingAiModeConflict) return;
    const { detectedMode, detectedCategoryKey, suggestion: sug } =
      pendingAiModeConflict;
    const nextBadges = new Set<string>(aiSuggestedFields);
    const targetIsRealEstate =
      detectedMode === 'real_estate' ||
      detectedCategoryKey.startsWith('real_estate.');
    const targetIsFree = detectedMode === 'free';

    setSelectedMode(detectedMode);
    setSelectedCategoryKey(detectedCategoryKey);
    if (!targetIsRealEstate && sug.condition) {
      setCondition(sug.condition);
      nextBadges.add('condition');
    } else if (targetIsRealEstate) {
      setCondition(null);
    }
    if (
      !targetIsFree &&
      sug.suggestedPriceInr !== null &&
      sug.suggestedPriceInr > 0
    ) {
      const targetType = sug.listingType ?? listingType;
      if (
        classifyCategoryPricingKind(detectedCategoryKey, targetType) ===
        'PRIMARY_UNIT'
      ) {
        setPricingBasis('TOTAL');
      }
      setPriceInrInput(String(sug.suggestedPriceInr));
      nextBadges.add('priceInr');
    }
    if (!targetIsFree && sug.listingType) {
      setListingType(sug.listingType);
    }
    const merged: Record<string, unknown> = {};
    const parsedVideo = parseExternalVideoLink(externalVideoUrl);
    if (parsedVideo.valid && parsedVideo.normalized) {
      merged.external_video_url = parsedVideo.normalized;
    }
    if (sug.attributes && typeof sug.attributes === 'object') {
      for (const [k, v] of Object.entries(sug.attributes)) {
        if (v !== undefined && v !== null) {
          merged[k] = v;
          nextBadges.add(`attr:${k}`);
        }
      }
    }
    setAttributes(merged);
    setAiSuggestedFields(nextBadges);
    setPendingAiModeConflict(null);
  };

  const handleKeepCurrentMode = () => {
    if (!pendingAiModeConflict) return;
    const sug = pendingAiModeConflict.suggestion;
    const nextBadges = new Set<string>(aiSuggestedFields);
    if (!isFreeMode && sug.suggestedPriceInr !== null && sug.suggestedPriceInr > 0) {
      setPriceInrInput(String(sug.suggestedPriceInr));
      nextBadges.add('priceInr');
    }
    if (!isRealEstate && sug.condition) {
      setCondition(sug.condition);
      nextBadges.add('condition');
    }
    setAiSuggestedFields(nextBadges);
    setPendingAiModeConflict(null);
  };

  // Interactive per-field AI Suggestion Chips
  const aiSuggestionChips = useMemo((): readonly AiSuggestionChipItem[] => {
    const sug = aiJob?.status === 'SUCCEEDED' ? aiJob.suggestion : null;
    if (!sug) return [];

    const conf = sug.confidenceMap ?? {};
    const toPct = (key: string, fallback = 0.86): number => {
      const raw = conf[key] ?? conf[`attributes.${key}`];
      const val = typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
      return Math.max(1, Math.min(99, Math.round(val * 100)));
    };

    const items: AiSuggestionChipItem[] = [];
    if (sug.title?.en) {
      items.push({
        id: 'title',
        label: 'Title',
        preview: sug.title.en.slice(0, 48) + (sug.title.en.length > 48 ? '…' : ''),
        confidencePct: toPct('title', 0.9),
        kind: 'title',
        value: sug.title.en.slice(0, 120),
      });
    }
    if (sug.description?.en) {
      items.push({
        id: 'description',
        label: 'Description',
        preview:
          sug.description.en.slice(0, 48) +
          (sug.description.en.length > 48 ? '…' : ''),
        confidencePct: toPct('description', 0.86),
        kind: 'description',
        value: sug.description.en.slice(0, 4000),
      });
    }
    if (!isFreeMode && sug.suggestedPriceInr !== null && sug.suggestedPriceInr > 0) {
      items.push({
        id: 'priceInr',
        label: 'Suggested Price',
        preview: formatInr(sug.suggestedPriceInr),
        confidencePct: toPct('suggestedPriceInr', 0.82),
        kind: 'priceInr',
        value: sug.suggestedPriceInr,
      });
    }
    if (!isRealEstate && sug.condition) {
      items.push({
        id: 'condition',
        label: 'Condition',
        preview: sug.condition.replace(/_/g, ' '),
        confidencePct: toPct('condition', 0.84),
        kind: 'condition',
        value: sug.condition,
      });
    }
    if (sug.attributes && typeof sug.attributes === 'object') {
      for (const [k, v] of Object.entries(sug.attributes)) {
        if (v === undefined || v === null || v === '') continue;
        const prettyKey = k
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
        const prettyVal = Array.isArray(v)
          ? v.join(', ')
          : typeof v === 'boolean'
            ? v
              ? 'Yes'
              : 'No'
            : String(v);
        items.push({
          id: `attr:${k}`,
          label: prettyKey,
          preview:
            prettyVal.length > 34 ? `${prettyVal.slice(0, 34)}…` : prettyVal,
          confidencePct: toPct(k, 0.83),
          kind: 'attr',
          attrKey: k,
          value: v,
        });
      }
    }
    return items;
  }, [aiJob, isFreeMode, isRealEstate]);

  const handleToggleAiChip = (chip: AiSuggestionChipItem) => {
    const isApplied = aiSuggestedFields.has(chip.id);
    const nextBadges = new Set<string>(aiSuggestedFields);

    if (isApplied) {
      nextBadges.delete(chip.id);
      if (chip.kind === 'title' && title === String(chip.value)) {
        setTitle('');
      } else if (chip.kind === 'description' && description === String(chip.value)) {
        setDescription('');
      } else if (chip.kind === 'priceInr' && priceInrInput === String(chip.value)) {
        setPriceInrInput('');
      } else if (chip.kind === 'condition' && condition === chip.value) {
        setCondition(null);
      } else if (chip.kind === 'attr' && chip.attrKey) {
        setAttributeValue(chip.attrKey, undefined);
      }
    } else {
      nextBadges.add(chip.id);
      if (chip.kind === 'title') {
        setTitle(String(chip.value));
      } else if (chip.kind === 'description') {
        setDescription(String(chip.value));
      } else if (chip.kind === 'priceInr') {
        if (
          classifyCategoryPricingKind(selectedCategoryKey, effectiveListingType) ===
          'PRIMARY_UNIT'
        ) {
          setPricingBasis('TOTAL');
        }
        setPriceInrInput(String(chip.value));
      } else if (chip.kind === 'condition') {
        setCondition(chip.value as ItemCondition);
      } else if (chip.kind === 'attr' && chip.attrKey) {
        setAttributeValue(chip.attrKey, chip.value);
      }
    }
    setAiSuggestedFields(nextBadges);
  };

  const handleApplyAllAiChips = () => {
    if (aiSuggestionChips.length === 0) return;
    const nextBadges = new Set<string>(aiSuggestedFields);
    const nextAttrs: Record<string, unknown> = { ...attributes };

    for (const chip of aiSuggestionChips) {
      nextBadges.add(chip.id);
      if (chip.kind === 'title') {
        setTitle(String(chip.value));
      } else if (chip.kind === 'description') {
        setDescription(String(chip.value));
      } else if (chip.kind === 'priceInr') {
        if (
          classifyCategoryPricingKind(selectedCategoryKey, effectiveListingType) ===
          'PRIMARY_UNIT'
        ) {
          setPricingBasis('TOTAL');
        }
        setPriceInrInput(String(chip.value));
      } else if (chip.kind === 'condition') {
        setCondition(chip.value as ItemCondition);
      } else if (chip.kind === 'attr' && chip.attrKey) {
        nextAttrs[chip.attrKey] = chip.value;
      }
    }
    setAttributes(nextAttrs);
    setAiSuggestedFields(nextBadges);
  };

  // Progressive Voice Description Dictation (en-IN / ml-IN)
  const handleToggleVoiceDictation = () => {
    if (voiceListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setVoiceListening(false);
      setVoiceStatusText(null);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceStatusText('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = voiceLang;
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        let appended = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          if (res?.isFinal && res[0]?.transcript) {
            appended += `${res[0].transcript.trim()} `;
          }
        }
        const cleaned = appended.trim();
        if (cleaned) {
          setDescription((prev) => {
            const sep = prev.trim().length > 0 ? ' ' : '';
            return `${prev.trim()}${sep}${cleaned}`.slice(0, 4000);
          });
        }
      };

      recognition.onerror = (event) => {
        setVoiceListening(false);
        setVoiceStatusText(
          event.error === 'not-allowed'
            ? 'Microphone permission denied. Allow mic access to dictate.'
            : `Voice dictation stopped (${event.error ?? 'error'}).`,
        );
      };

      recognition.onend = () => {
        setVoiceListening(false);
        setVoiceStatusText(null);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setVoiceListening(true);
      setVoiceStatusText(
        `Listening (${voiceLang === 'en-IN' ? 'English · India' : 'Malayalam · India'})… speak now`,
      );
    } catch {
      setVoiceListening(false);
      setVoiceStatusText('Unable to start microphone dictation right now.');
    }
  };

  const handleRestoreLocalBackup = () => {
    if (!localBackupPreview) return;
    hydrationLockRef.current = true;
    setDraftListingId(localBackupPreview.draftListingId);
    setDraftPublicCode(localBackupPreview.draftPublicCode);
    setSelectedMode(localBackupPreview.selectedMode);
    setSelectedCategoryKey(localBackupPreview.selectedCategoryKey);
    setListingType(localBackupPreview.listingType);
    setTitle(localBackupPreview.title);
    setDescription(localBackupPreview.description);
    setPriceInrInput(localBackupPreview.priceInrInput);
    setPricingBasis(localBackupPreview.pricingBasis);
    setPerUnitRateInput(localBackupPreview.perUnitRateInput);
    setNegotiable(localBackupPreview.negotiable);
    setOpenToExchange(localBackupPreview.openToExchange);
    setCondition(localBackupPreview.condition);
    setAttributes(localBackupPreview.attributes ?? {});
    setExternalVideoUrl(localBackupPreview.externalVideoUrl ?? '');
    setPinPoint(localBackupPreview.pinPoint);
    setAnchorLocation(localBackupPreview.anchorLocation);
    setMapCenter(localBackupPreview.pinPoint);
    setPrivacyRadiusM(localBackupPreview.privacyRadiusM);
    setLocationPrecision(localBackupPreview.locationPrecision);
    setBoundaryVertices(localBackupPreview.boundaryVertices ?? []);
    setSelectedLocalityLabel(localBackupPreview.selectedLocalityLabel);
    setLocalBackupPreview(null);
    setDraftSaveNotice('Restored your saved local draft.');
    window.setTimeout(() => {
      hydrationLockRef.current = false;
    }, 350);
  };

  const handleDiscardLocalBackup = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(LOCAL_DRAFT_BACKUP_KEY);
      } catch {
        // Ignore storage error
      }
    }
    setLocalBackupPreview(null);
  };

  const setAttributeValue = (key: string, value: unknown) => {
    setAttributes((prev) => {
      const next: Record<string, unknown> = { ...prev };
      if (
        value === undefined ||
        value === null ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      ) {
        delete next[key];
      } else {
        next[key] = value;
      }
      return next;
    });
  };

  const effectiveListingType: ListingType = isFreeMode ? 'GIVEAWAY' : listingType;
  const pricingKind: CategoryPricingKind = useMemo(
    () => classifyCategoryPricingKind(selectedCategoryKey, effectiveListingType),
    [selectedCategoryKey, effectiveListingType],
  );
  const parsedPriceInr = useMemo(() => {
    if (isFreeMode || effectiveListingType === 'GIVEAWAY') {
      return 0;
    }
    const trimmed = priceInrInput.trim();
    if (!trimmed) return NaN;
    const n = Number(trimmed);
    return Number.isFinite(n) ? Math.trunc(n) : NaN;
  }, [isFreeMode, effectiveListingType, priceInrInput]);

  const visibleSchemaFields = useMemo((): readonly CategoryFieldDef[] => {
    if (!categorySchema) return [];
    return categorySchema.fields.filter((field) => {
      if (
        field.applicableListingTypes &&
        field.applicableListingTypes.length > 0 &&
        !field.applicableListingTypes.includes(effectiveListingType)
      ) {
        return false;
      }
      if (field.visibleWhen && !evaluateVisibleWhen(field.visibleWhen, attributes)) {
        return false;
      }
      return true;
    });
  }, [categorySchema, effectiveListingType, attributes]);

  const validateStep3BeforeAdvance = (): boolean => {
    setErrorMessage(null);
    setValidationDetails([]);
    const errs: string[] = [];

    if (title.trim().length < 5 || title.trim().length > 120) {
      errs.push('Title must be between 5 and 120 characters.');
    }
    if (
      containsNonEnglishScript(title) ||
      containsNonEnglishScript(description) ||
      findNonEnglishAttributeFields(attributes).length > 0
    ) {
      errs.push(ENGLISH_ONLY_MESSAGE);
    }
    if (effectiveListingType !== 'GIVEAWAY') {
      if (
        pricingKind === 'PRIMARY_UNIT' &&
        pricingBasis === 'PER_UNIT' &&
        resolveWizardPrimaryUnitMeta({
          categoryKey: selectedCategoryKey,
          attributes,
          boundaryAreaCent: plotAreaEstimate.cents > 0 ? plotAreaEstimate.cents : null,
        }).quantity === null
      ) {
        errs.push(
          selectedCategoryKey === 'real_estate.land'
            ? 'Enter Plot Area (e.g. 6 cents) alongside Price per Cent, or switch to Total Plot Price.'
            : 'Enter Lot Quantity alongside Price per Unit, or switch to Total Lot Price.',
        );
      } else if (!Number.isInteger(parsedPriceInr) || parsedPriceInr <= 0) {
        errs.push('Enter a valid positive whole-rupee price in INR.');
      }
    }
    if (!isRealEstate && categorySchema?.requiresCondition && !condition) {
      errs.push('Select an item condition.');
    }

    if (categorySchema) {
      const check = validateListingAttributesAgainstSchema(
        attributes,
        categorySchema,
        effectiveListingType,
        {
          priceInr: Number.isNaN(parsedPriceInr) ? undefined : parsedPriceInr,
          condition: isRealEstate ? null : condition,
        },
      );
      if (!check.valid) {
        for (const d of check.errors) {
          errs.push(`${d.field}: ${d.message}`);
        }
      }
    }

    if (errs.length > 0) {
      setErrorMessage('Please fix the highlighted fields before continuing:');
      setValidationDetails(errs);
      return false;
    }
    return true;
  };

  // Interactive OSM Tile Map & Plot Boundary Canvas (Web Mercator EPSG:3857)
  const CANVAS_WIDTH = 560;
  const CANVAS_HEIGHT = 340;

  const mapProjection = useMemo(() => {
    const centerWorldX = lngToWorldX(mapCenter.lng, mapZoom);
    const centerWorldY = latToWorldY(mapCenter.lat, mapZoom);
    const originWorldX = centerWorldX - CANVAS_WIDTH / 2;
    const originWorldY = centerWorldY - CANVAS_HEIGHT / 2;
    const maxTileIndex = Math.pow(2, mapZoom);

    const minTileX = Math.floor(originWorldX / OSM_TILE_SIZE);
    const maxTileX = Math.floor((originWorldX + CANVAS_WIDTH) / OSM_TILE_SIZE);
    const minTileY = Math.floor(originWorldY / OSM_TILE_SIZE);
    const maxTileY = Math.floor((originWorldY + CANVAS_HEIGHT) / OSM_TILE_SIZE);

    const tiles: Array<{
      readonly key: string;
      readonly url: string;
      readonly x: number;
      readonly y: number;
    }> = [];

    for (let tx = minTileX; tx <= maxTileX; tx += 1) {
      for (let ty = minTileY; ty <= maxTileY; ty += 1) {
        if (ty < 0 || ty >= maxTileIndex) continue;
        const wrappedTx = ((tx % maxTileIndex) + maxTileIndex) % maxTileIndex;
        tiles.push({
          key: `${mapZoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${mapZoom}/${wrappedTx}/${ty}.png`,
          x: tx * OSM_TILE_SIZE - originWorldX,
          y: ty * OSM_TILE_SIZE - originWorldY,
        });
      }
    }

    return {
      originWorldX,
      originWorldY,
      tiles,
      metersPerPx: metersPerPixelAtLat(mapCenter.lat, mapZoom),
    };
  }, [mapCenter.lat, mapCenter.lng, mapZoom]);

  const geoToCanvas = useCallback(
    (pt: GeoPoint): { readonly x: number; readonly y: number } => {
      const x = lngToWorldX(pt.lng, mapZoom) - mapProjection.originWorldX;
      const y = latToWorldY(pt.lat, mapZoom) - mapProjection.originWorldY;
      return { x, y };
    },
    [mapZoom, mapProjection.originWorldX, mapProjection.originWorldY],
  );

  const handleCanvasClick = (e: MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const worldX = mapProjection.originWorldX + relX * CANVAS_WIDTH;
    const worldY = mapProjection.originWorldY + relY * CANVAS_HEIGHT;
    const clickedLng = Number(worldXToLng(worldX, mapZoom).toFixed(6));
    const clickedLat = Number(worldYToLat(worldY, mapZoom).toFixed(6));
    const clickedPt: GeoPoint = { lat: clickedLat, lng: clickedLng };

    if (canvasTool === 'POLYGON' && isRealEstate) {
      if (boundaryVertices.length >= 60) return;
      setBoundaryVertices((prev) => [...prev, clickedPt]);
      return;
    }

    if (!isRealEstate) {
      if (privacyRadiusM === 0) {
        setPinPoint(clickedPt);
        setAnchorLocation(clickedPt);
        setPinClampNotice(null);
      } else {
        const maxRadius = Math.min(privacyRadiusM, MAX_PRIVACY_OFFSET_METERS);
        const res = clampPointWithinMeters(anchorLocation, clickedPt, maxRadius);
        setPinPoint(res.point);
        setPinClampNotice(
          res.clamped
            ? `Pin clamped to within ${maxRadius >= 1000 ? `${maxRadius / 1000} km` : `${maxRadius}m`} of your anchor location.`
            : null,
        );
      }
      return;
    }

    setPinPoint(clickedPt);
    setAnchorLocation(clickedPt);
    setPinClampNotice(null);
  };

  const closedPlotPolygon = useMemo(
    () => (isRealEstate ? buildClosedCcwGeoPolygon(boundaryVertices) : null),
    [isRealEstate, boundaryVertices],
  );

  const plotAreaEstimate = useMemo(
    () => estimatePlotAreaSqFt(boundaryVertices),
    [boundaryVertices],
  );

  const primaryUnitPricing = useMemo(() => {
    if (pricingKind !== 'PRIMARY_UNIT') {
      return null;
    }
    return computeBidirectionalPrimaryUnitPricing({
      categoryKey: selectedCategoryKey,
      basis: pricingBasis,
      perUnitRateInput,
      totalPriceInput: priceInrInput,
      attributes,
      boundaryAreaCent: plotAreaEstimate.cents > 0 ? plotAreaEstimate.cents : null,
    });
  }, [
    pricingKind,
    selectedCategoryKey,
    pricingBasis,
    perUnitRateInput,
    priceInrInput,
    attributes,
    plotAreaEstimate.cents,
  ]);

  const areaRatePreview = useMemo(() => {
    if (pricingKind !== 'AREA_RATE') {
      return null;
    }
    return computeWizardAreaRatePreview({
      categoryKey: selectedCategoryKey,
      listingType: effectiveListingType,
      priceInr: parsedPriceInr,
      attributes,
      boundaryAreaCent: plotAreaEstimate.cents > 0 ? plotAreaEstimate.cents : null,
    });
  }, [
    pricingKind,
    selectedCategoryKey,
    effectiveListingType,
    parsedPriceInr,
    attributes,
    plotAreaEstimate.cents,
  ]);

  const singleItemPriceMeta = useMemo(
    () =>
      computeSingleItemPriceMeta({
        listingType: effectiveListingType,
        isFreeMode,
        isRealEstate,
        parsedPriceInr,
      }),
    [effectiveListingType, isFreeMode, isRealEstate, parsedPriceInr],
  );

  const quickUnitOptions = useMemo(() => {
    if (pricingKind !== 'PRIMARY_UNIT') {
      return [];
    }
    const targetKey =
      selectedCategoryKey === 'real_estate.land' ? 'area_unit' : 'lot_unit';
    const schemaField = categorySchema?.fields.find((f) => f.key === targetKey);
    if (schemaField?.options && schemaField.options.length > 0) {
      return schemaField.options.map((opt) => ({
        value: opt.value,
        label: opt.label.en,
      }));
    }
    return selectedCategoryKey === 'real_estate.land'
      ? DEFAULT_LAND_AREA_UNITS
      : DEFAULT_LOT_UNITS;
  }, [pricingKind, selectedCategoryKey, categorySchema]);

  // Keep bidirectional total <-> per-unit values and unit-pricing metadata synchronized
  useEffect(() => {
    if (pricingKind === 'NONE') {
      if (
        attributes.price_per_unit_inr !== undefined ||
        attributes.price_unit !== undefined ||
        attributes.pricing_basis !== undefined
      ) {
        setAttributes((prev) => {
          const next = { ...prev };
          delete next.price_per_unit_inr;
          delete next.price_unit;
          delete next.pricing_basis;
          return next;
        });
      }
      return;
    }

    if (pricingKind !== 'PRIMARY_UNIT' || !primaryUnitPricing) {
      return;
    }

    if (
      pricingBasis === 'PER_UNIT' &&
      perUnitRateInput.trim() !== '' &&
      primaryUnitPricing.nextPriceInrInput !== '' &&
      primaryUnitPricing.nextPriceInrInput !== priceInrInput
    ) {
      setPriceInrInput(primaryUnitPricing.nextPriceInrInput);
    } else if (
      pricingBasis === 'TOTAL' &&
      priceInrInput.trim() !== '' &&
      primaryUnitPricing.effectivePerUnitInr !== null &&
      String(primaryUnitPricing.effectivePerUnitInr) !== perUnitRateInput
    ) {
      setPerUnitRateInput(String(primaryUnitPricing.effectivePerUnitInr));
    }

    const patch = primaryUnitPricing.attributesPatch;
    if (
      attributes.pricing_basis !== patch.pricing_basis ||
      attributes.price_unit !== patch.price_unit ||
      attributes.price_per_unit_inr !== patch.price_per_unit_inr
    ) {
      setAttributes((prev) => {
        const next: Record<string, unknown> = {
          ...prev,
          pricing_basis: patch.pricing_basis,
          price_unit: patch.price_unit,
        };
        if (patch.price_per_unit_inr !== undefined) {
          next.price_per_unit_inr = patch.price_per_unit_inr;
        } else {
          delete next.price_per_unit_inr;
        }
        return next;
      });
    }
  }, [
    pricingKind,
    pricingBasis,
    primaryUnitPricing,
    perUnitRateInput,
    priceInrInput,
    attributes.pricing_basis,
    attributes.price_unit,
    attributes.price_per_unit_inr,
  ]);

  const handleSelectPreset = (preset: CityLocalityPreset) => {
    setSelectedPresetId(preset.id);
    setSelectedLocalityId(undefined);
    setSelectedLocalityLabel(`${preset.locality}, ${preset.city}`);
    const pt = { lat: preset.lat, lng: preset.lng };
    setPinPoint(pt);
    setAnchorLocation(pt);
    setMapCenter(pt);
    setPinClampNotice(null);
    setBoundaryVertices([]);
  };

  const handleSelectGazetteerLocality = (loc: LocalityDto) => {
    setSelectedLocalityId(loc.id);
    setSelectedPresetId('');
    setSelectedLocalityLabel(`${loc.name}, ${loc.district}`);
    setPinPoint(loc.center);
    setAnchorLocation(loc.center);
    setMapCenter(loc.center);
    setPinClampNotice(null);
    setBoundaryVertices([]);
    setLocalitySearchQuery('');
    setLocalityResults([]);
  };

  const handleUseBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMessage('Browser geolocation is not available on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setPinPoint(pt);
        setAnchorLocation(pt);
        setMapCenter(pt);
        setPinClampNotice(null);
        setSelectedPresetId('');
        setSelectedLocalityLabel('Current GPS Coordinates');
      },
      () => {
        setErrorMessage('Unable to read GPS location. Select a locality preset or click the map.');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleApplyDrawnAreaToSpecs = () => {
    if (!isRealEstate || plotAreaEstimate.cents <= 0) return;
    const cents = plotAreaEstimate.cents;
    setAttributes((prev) => ({
      ...prev,
      area_value: cents,
      area_unit: 'cents',
    }));
    if (pricingKind === 'PRIMARY_UNIT' && pricingBasis === 'PER_UNIT') {
      const rateNum = parsePositiveWizardNumber(perUnitRateInput);
      if (rateNum !== null) {
        setPriceInrInput(String(Math.max(1, Math.round(rateNum * cents))));
      }
    }
    setAppliedDrawnAreaCents(cents);
  };

  const handleSaveDraft = async () => {
    if (!selectedCategoryKey) {
      setErrorMessage('Select a category in Step 1 before saving a draft.');
      return;
    }
    setErrorMessage(null);
    setValidationDetails([]);
    setSavingDraft(true);

    try {
      const parsedVideo = parseExternalVideoLink(externalVideoUrl);
      const nextAttrs: Record<string, unknown> = { ...attributes };
      if (parsedVideo.valid && parsedVideo.normalized) {
        nextAttrs.external_video_url = parsedVideo.normalized;
      } else {
        delete nextAttrs.external_video_url;
      }

      const finalPrivacyRadiusM = isRealEstate
        ? locationPrecision === 'EXACT'
          ? 0
          : 400
        : privacyRadiusM;
      const finalAnchorLocation = isRealEstate ? pinPoint : anchorLocation;
      const finalLocation = isRealEstate
        ? pinPoint
        : finalPrivacyRadiusM === 0
          ? finalAnchorLocation
          : clampPointWithinMeters(
              finalAnchorLocation,
              pinPoint,
              Math.min(finalPrivacyRadiusM, MAX_PRIVACY_OFFSET_METERS),
            ).point;
      const finalLocationPrecision: LocationPrecision = isRealEstate
        ? locationPrecision
        : finalPrivacyRadiusM === 0
          ? 'EXACT'
          : 'APPROXIMATE';

      const payload: Record<string, unknown> = {
        ...(!isCategoryLocked ? { categoryKey: selectedCategoryKey } : {}),
        listingType: effectiveListingType,
        ...(title.trim().length >= 5 ? { title: title.trim() } : {}),
        ...(description.trim().length > 0 ? { description: description.trim() } : {}),
        ...(effectiveListingType === 'GIVEAWAY'
          ? { priceInr: 0 }
          : Number.isInteger(parsedPriceInr) && parsedPriceInr > 0
            ? { priceInr: parsedPriceInr }
            : {}),
        negotiable: effectiveListingType === 'GIVEAWAY' ? false : negotiable,
        openToExchange,
        condition: isRealEstate ? null : condition,
        attributes: nextAttrs,
        location: finalLocation,
        anchorLocation: finalAnchorLocation,
        privacyRadiusM: finalPrivacyRadiusM,
        locationPrecision: finalLocationPrecision,
        ...(isRealEstate ? { boundary: closedPlotPolygon } : {}),
        ...(selectedLocalityId ? { localityId: selectedLocalityId } : {}),
      };

      let savedId = draftListingId;
      let savedCode = draftPublicCode;

      if (!savedId) {
        const created = await apiFetch<
          ListingDetailDto | { id: string; publicCode: string }
        >('/v1/listings', {
          method: 'POST',
          body: {
            ...payload,
            categoryKey: selectedCategoryKey,
          },
        });
        savedId = created.id;
        savedCode = created.publicCode;
        setDraftListingId(created.id);
        setDraftPublicCode(created.publicCode);
      } else {
        const updated = await apiFetch<ListingDetailDto>(`/v1/listings/${savedId}`, {
          method: 'PATCH',
          body: payload,
        });
        savedCode = updated.publicCode ?? savedCode;
        if (updated.publicCode) {
          setDraftPublicCode(updated.publicCode);
        }
      }

      if (savedId && uploadedMediaIds.length > 1) {
        try {
          await apiFetch(`/v1/listings/${savedId}/media/order`, {
            method: 'PATCH',
            body: { mediaIds: uploadedMediaIds },
          });
        } catch {
          // Non-fatal
        }
      }

      // Also persist immediate localStorage backup
      if (typeof window !== 'undefined') {
        try {
          const snapshot: LocalDraftBackup = {
            version: 1,
            savedAt: new Date().toISOString(),
            draftListingId: savedId,
            draftPublicCode: savedCode,
            selectedMode,
            selectedCategoryKey,
            listingType: effectiveListingType,
            title,
            description,
            priceInrInput,
            pricingBasis,
            perUnitRateInput,
            negotiable,
            openToExchange,
            condition,
            attributes: nextAttrs,
            externalVideoUrl,
            pinPoint,
            anchorLocation,
            privacyRadiusM,
            locationPrecision,
            boundaryVertices,
            selectedLocalityLabel,
          };
          window.localStorage.setItem(
            LOCAL_DRAFT_BACKUP_KEY,
            JSON.stringify(snapshot),
          );
        } catch {
          // Ignore storage error
        }
      }

      const timeStr = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setDraftSaveNotice(
        `Draft saved${savedCode ? ` (${savedCode})` : ''} at ${timeStr}`,
      );
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Could not save draft: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Could not save draft to server right now. Local backup is preserved.');
      }
    } finally {
      setSavingDraft(false);
    }
  };

  // Step 5 Review Checklist & Pre-Publish Quality Hints
  const reviewChecklist = useMemo(() => {
    const failedCount = photos.filter((p) => p.status === 'FAILED').length;
    const photosOk = uploadedMediaIds.length > 0 && failedCount === 0;
    const categoryOk = selectedCategoryKey.trim().length > 0;
    const titleOk =
      title.trim().length >= 5 &&
      title.trim().length <= 120 &&
      !containsNonEnglishScript(title);
    const priceOk =
      effectiveListingType === 'GIVEAWAY' ||
      (Number.isInteger(parsedPriceInr) && parsedPriceInr > 0);
    const schemaCheck = categorySchema
      ? validateListingAttributesAgainstSchema(
          attributes,
          categorySchema,
          effectiveListingType,
          {
            priceInr: Number.isNaN(parsedPriceInr) ? undefined : parsedPriceInr,
            condition: isRealEstate ? null : condition,
          },
        )
      : { valid: true, errors: [] };
    const specsOk =
      schemaCheck.valid &&
      (!(!isRealEstate && categorySchema?.requiresCondition && !condition));
    const boundaryValid =
      !isRealEstate ||
      boundaryVertices.length === 0 ||
      boundaryVertices.length >= 3;
    const locationOk =
      Number.isFinite(pinPoint.lat) &&
      Number.isFinite(pinPoint.lng) &&
      boundaryValid;

    return [
      {
        id: 'photos',
        label: 'Photos',
        ok: photosOk,
        stepTarget: 2 as WizardStep,
        detail:
          failedCount > 0
            ? `${failedCount} failed upload(s) — retry or remove`
            : uploadedMediaIds.length > 0
              ? `${uploadedMediaIds.length} photo${uploadedMediaIds.length === 1 ? '' : 's'} uploaded (cover ready)`
              : 'Upload at least 1 photo',
      },
      {
        id: 'category',
        label: 'Category',
        ok: categoryOk,
        stepTarget: 1 as WizardStep,
        detail: categoryOk
          ? `${activeTheme.label} · ${categorySchema?.name.en ?? selectedCategoryKey}`
          : 'Select a category',
      },
      {
        id: 'title',
        label: 'Title',
        ok: titleOk,
        stepTarget: 3 as WizardStep,
        detail: titleOk
          ? title.trim()
          : 'Enter an English title between 5 and 120 characters',
      },
      {
        id: 'price',
        label: 'Price',
        ok: priceOk,
        stepTarget: 3 as WizardStep,
        detail:
          effectiveListingType === 'GIVEAWAY'
            ? 'Free (₹0 Giveaway)'
            : priceOk
              ? `${formatInr(parsedPriceInr)}${effectiveListingType === 'RENT' ? ' / mo' : ''}`
              : 'Enter a valid positive INR price',
      },
      {
        id: 'specs',
        label: 'Area / Specs',
        ok: specsOk,
        stepTarget: 3 as WizardStep,
        detail: specsOk
          ? `${Object.keys(attributes).length} spec field(s) filled`
          : schemaCheck.errors[0]
            ? `${schemaCheck.errors[0].field}: ${schemaCheck.errors[0].message}`
            : 'Complete required category specs',
      },
      {
        id: 'location',
        label: 'Location / Boundary',
        ok: locationOk,
        stepTarget: 4 as WizardStep,
        detail: !boundaryValid
          ? 'Plot boundary needs 3+ vertices (or clear it)'
          : `${selectedLocalityLabel} · ${locationPrecision}${
              isRealEstate && closedPlotPolygon
                ? ` · ~${plotAreaEstimate.cents} cents polygon`
                : !isRealEstate && privacyRadiusM > 0
                  ? ` · ${privacyRadiusM / 1000} km privacy shift`
                  : ''
            }`,
      },
    ];
  }, [
    photos,
    uploadedMediaIds.length,
    selectedCategoryKey,
    title,
    effectiveListingType,
    parsedPriceInr,
    categorySchema,
    attributes,
    isRealEstate,
    condition,
    boundaryVertices.length,
    pinPoint.lat,
    pinPoint.lng,
    activeTheme.label,
    selectedLocalityLabel,
    locationPrecision,
    closedPlotPolygon,
    plotAreaEstimate.cents,
    privacyRadiusM,
  ]);

  const prePublishQualityHints = useMemo(() => {
    const hints: Array<{
      readonly id: string;
      readonly severity: 'warning' | 'tip';
      readonly title: string;
      readonly message: string;
      readonly stepTarget: WizardStep;
    }> = [];

    // Missing-zero / unusually low price check for Real Estate & Motors
    if (
      effectiveListingType === 'SALE' &&
      Number.isInteger(parsedPriceInr) &&
      parsedPriceInr > 0
    ) {
      if (isRealEstate && parsedPriceInr < 100_000) {
        hints.push({
          id: 'low-price-real-estate',
          severity: 'warning',
          title: 'Double-check your price — possible missing zero',
          message: `You entered ${formatInr(parsedPriceInr)} for a Real Estate sale. Make sure you entered the full rupee amount (e.g. ₹45,00,000 instead of ₹45,000).`,
          stepTarget: 3,
        });
      } else if (
        selectedMode === 'motors' &&
        ((selectedCategoryKey.includes('car') && parsedPriceInr < 25_000) ||
          parsedPriceInr < 5_000)
      ) {
        hints.push({
          id: 'low-price-motors',
          severity: 'warning',
          title: 'Double-check your vehicle price — possible missing zero',
          message: `You entered ${formatInr(parsedPriceInr)} for a Motors listing. Verify that all zeros are included so buyers trust your listing.`,
          stepTarget: 3,
        });
      }
    }

    if (uploadedMediaIds.length < 3) {
      hints.push({
        id: 'more-photos-tip',
        severity: 'tip',
        title: 'Add 3+ photos for 2× more buyer chats',
        message: `You currently have ${uploadedMediaIds.length} photo${uploadedMediaIds.length === 1 ? '' : 's'}. Listings with at least 3 clear angles get significantly more inquiries.`,
        stepTarget: 2,
      });
    }

    if (description.trim().length < 40) {
      hints.push({
        id: 'short-description-tip',
        severity: 'tip',
        title: 'Add a richer description',
        message:
          'Mention ownership history, included accessories, or nearby landmarks to answer buyer questions upfront.',
        stepTarget: 3,
      });
    }

    if (isRealEstate && !closedPlotPolygon) {
      hints.push({
        id: 'plot-boundary-tip',
        severity: 'tip',
        title: 'Draw your plot boundary on the map',
        message:
          'Tracing 3+ corners on the OSM map highlights your exact plot footprint and computes area in cents automatically.',
        stepTarget: 4,
      });
    }

    return hints;
  }, [
    effectiveListingType,
    parsedPriceInr,
    isRealEstate,
    selectedMode,
    selectedCategoryKey,
    uploadedMediaIds.length,
    description,
    closedPlotPolygon,
  ]);

  const handleResetForPostAnother = () => {
    setPublishedResult(null);
    setDraftListingId(null);
    setDraftPublicCode(null);
    setEditingOriginalStatus(null);
    setDraftSaveNotice(null);
    setStep(1);
    setTitle('');
    setDescription('');
    setPriceInrInput('');
    setPerUnitRateInput('');
    setAttributes({});
    setPhotos([]);
    setExternalVideoUrl('');
    setAiJob(null);
    setAiUserNote('');
    setAiSuggestedFields(new Set());
    setPendingAiModeConflict(null);
    setBoundaryVertices([]);
    setAppliedDrawnAreaCents(null);
    setErrorMessage(null);
    setValidationDetails([]);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(LOCAL_DRAFT_BACKUP_KEY);
      } catch {
        // Ignore
      }
      if (window.location.search) {
        router.replace('/sell');
      }
    }
  };

  const handleCreateAndPublish = async () => {
    setErrorMessage(null);
    setValidationDetails([]);

    if (!validateStep3BeforeAdvance()) {
      setStep(3);
      return;
    }
    if (uploadedMediaIds.length === 0) {
      setErrorMessage('Please upload at least 1 photo in Step 2 before publishing.');
      setStep(2);
      return;
    }
    const parsedVideo = parseExternalVideoLink(externalVideoUrl);
    if (!parsedVideo.valid) {
      setErrorMessage(
        parsedVideo.error ?? 'Please fix the external video link in Step 2 before publishing.',
      );
      setStep(2);
      return;
    }
    if (isRealEstate && boundaryVertices.length > 0 && boundaryVertices.length < 3) {
      setErrorMessage(
        'A Real Estate plot boundary requires at least 3 distinct vertices (or clear the boundary).',
      );
      setStep(4);
      return;
    }

    const sanitizedAttrs: Record<string, unknown> = categorySchema
      ? {
          ...validateListingAttributesAgainstSchema(
            attributes,
            categorySchema,
            effectiveListingType,
            {
              priceInr: parsedPriceInr,
              condition: isRealEstate ? null : condition,
            },
          ).sanitizedAttributes,
        }
      : { ...attributes };

    if (parsedVideo.normalized) {
      sanitizedAttrs.external_video_url = parsedVideo.normalized;
    } else {
      delete sanitizedAttrs.external_video_url;
    }

    const finalPriceInr = effectiveListingType === 'GIVEAWAY' ? 0 : parsedPriceInr;
    const finalCondition = isRealEstate ? null : condition;
    const finalBoundary = isRealEstate ? closedPlotPolygon : null;
    const finalPrivacyRadiusM = isRealEstate
      ? locationPrecision === 'EXACT'
        ? 0
        : 400
      : privacyRadiusM;
    const finalAnchorLocation = isRealEstate ? pinPoint : anchorLocation;
    const finalLocation = isRealEstate
      ? pinPoint
      : finalPrivacyRadiusM === 0
        ? finalAnchorLocation
        : clampPointWithinMeters(
            finalAnchorLocation,
            pinPoint,
            Math.min(finalPrivacyRadiusM, MAX_PRIVACY_OFFSET_METERS),
          ).point;
    const finalLocationPrecision: LocationPrecision = isRealEstate
      ? locationPrecision
      : finalPrivacyRadiusM === 0
        ? 'EXACT'
        : 'APPROXIMATE';

    setPublishing(true);
    try {
      let listingId = draftListingId;
      let publicCode = draftPublicCode;

      if (!listingId) {
        const created = await apiFetch<
          ListingDetailDto | { id: string; publicCode: string }
        >('/v1/listings', {
          method: 'POST',
          body: {
            categoryKey: selectedCategoryKey,
            listingType: effectiveListingType,
            title: title.trim(),
            description: description.trim(),
            priceInr: finalPriceInr,
            negotiable: effectiveListingType === 'GIVEAWAY' ? false : negotiable,
            openToExchange,
            condition: finalCondition,
            attributes: sanitizedAttrs,
            location: finalLocation,
            anchorLocation: finalAnchorLocation,
            privacyRadiusM: finalPrivacyRadiusM,
            locationPrecision: finalLocationPrecision,
            boundary: finalBoundary,
            ...(selectedLocalityId ? { localityId: selectedLocalityId } : {}),
          },
        });
        listingId = created.id;
        publicCode = created.publicCode;
        setDraftListingId(created.id);
        setDraftPublicCode(created.publicCode);
      } else {
        const updated = await apiFetch<ListingDetailDto>(`/v1/listings/${listingId}`, {
          method: 'PATCH',
          body: {
            ...(!isCategoryLocked ? { categoryKey: selectedCategoryKey } : {}),
            listingType: effectiveListingType,
            title: title.trim(),
            description: description.trim(),
            priceInr: finalPriceInr,
            negotiable: effectiveListingType === 'GIVEAWAY' ? false : negotiable,
            openToExchange,
            condition: finalCondition,
            attributes: sanitizedAttrs,
            location: finalLocation,
            anchorLocation: finalAnchorLocation,
            privacyRadiusM: finalPrivacyRadiusM,
            locationPrecision: finalLocationPrecision,
            boundary: finalBoundary,
            ...(selectedLocalityId ? { localityId: selectedLocalityId } : {}),
          },
        });
        if (updated.publicCode) {
          publicCode = updated.publicCode;
          setDraftPublicCode(updated.publicCode);
        }
      }

      // Ensure media order is synced if 2+ uploaded photos exist
      if (uploadedMediaIds.length > 1) {
        try {
          await apiFetch(`/v1/listings/${listingId}/media/order`, {
            method: 'PATCH',
            body: { mediaIds: uploadedMediaIds },
          });
        } catch {
          // Non-fatal if media set differs
        }
      }

      let finalStatus: ListingStatus = editingOriginalStatus ?? 'ACTIVE';
      const isEditingLive =
        editingOriginalStatus === 'ACTIVE' || editingOriginalStatus === 'RESERVED';

      if (!isEditingLive) {
        // Wait briefly if media worker is finishing PROCESSING -> READY
        for (let waitAttempt = 0; waitAttempt < 4; waitAttempt += 1) {
          try {
            const detail = await apiFetch<ListingDetailDto>(`/v1/listings/${listingId}`);
            const hasReady = detail.media?.some((m) => m.status === 'READY');
            if (hasReady) break;
          } catch {
            break;
          }
          await new Promise((resolve) => window.setTimeout(resolve, 900));
        }

        const publishRes = await apiFetch<ListingStatusChangeResponse>(
          `/v1/listings/${listingId}/publish`,
          {
            method: 'POST',
            body: { acceptWarnings: true },
          },
        );
        finalStatus = publishRes.status;
      }

      // Clear local draft backup once published/updated
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.removeItem(LOCAL_DRAFT_BACKUP_KEY);
        } catch {
          // Ignore
        }
      }

      setPublishedResult({
        id: listingId,
        publicCode,
        status: finalStatus,
        wasEdit: isEditingLive,
      });
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`${err.message} (${err.code})`);
        const detailLines = err.details
          .map((d) => {
            if (d && typeof d === 'object' && 'message' in d) {
              const field =
                'field' in d && typeof d.field === 'string' ? `${d.field}: ` : '';
              return `${field}${String((d as { message: unknown }).message)}`;
            }
            return null;
          })
          .filter((x): x is string => Boolean(x));
        setValidationDetails(detailLines);
      } else {
        setErrorMessage('Failed to publish listing. Your draft is preserved.');
      }
    } finally {
      setPublishing(false);
    }
  };

  const renderAiBadge = (fieldId: string) => {
    if (!aiSuggestedFields.has(fieldId)) return null;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          marginLeft: '8px',
          padding: '2px 8px',
          borderRadius: '999px',
          backgroundColor: 'var(--sx-brand-soft)',
          border: '1px solid var(--sx-brand-border)',
          color: 'var(--sx-brand)',
          fontSize: '11px',
          fontWeight: 700,
        }}
      >
        ✨ AI suggested
      </span>
    );
  };

  const renderDynamicSchemaField = (field: CategoryFieldDef) => {
    const isRequired = field.requiredForPublish || field.required === true;
    const val = attributes[field.key];
    const unitLabel = field.unit?.en;
    const badgeKey = `attr:${field.key}`;

    return (
      <div
        key={field.key}
        style={{
          padding: '14px',
          borderRadius: '12px',
          backgroundColor: 'var(--sx-surface-subtle)',
          border: '1px solid var(--sx-border-subtle)',
        }}
      >
        <label
          htmlFor={`schema-field-${field.key}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            fontSize: '13.5px',
            fontWeight: 700,
            color: 'var(--sx-ink)',
            marginBottom: '8px',
          }}
        >
          <span>
            {field.label.en}
            {unitLabel ? ` (${unitLabel})` : ''}
          </span>
          {isRequired && (
            <span style={{ color: 'var(--sx-danger)', marginLeft: '4px' }} aria-label="required">
              *
            </span>
          )}
          {renderAiBadge(badgeKey)}
        </label>

        {field.type === 'boolean' && (
          <div style={{ display: 'flex', gap: '8px' }}>
            {[
              { boolVal: true, text: 'Yes' },
              { boolVal: false, text: 'No' },
            ].map((item) => {
              const active = val === item.boolVal;
              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => setAttributeValue(field.key, item.boolVal)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: active
                      ? `2px solid ${activeTheme.accent}`
                      : '1px solid var(--sx-border)',
                    backgroundColor: active ? activeTheme.softBg : 'var(--sx-surface)',
                    color: active ? activeTheme.accent : 'var(--sx-ink-secondary)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {item.text}
                </button>
              );
            })}
          </div>
        )}

        {field.type === 'enum' && field.options && (
          field.options.length <= 6 && field.uiHint?.widget !== 'dropdown' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {field.options.map((opt) => {
                const active = val === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setAttributeValue(field.key, active && !isRequired ? undefined : opt.value)
                    }
                    style={{
                      padding: '7px 13px',
                      borderRadius: '999px',
                      border: active
                        ? `2px solid ${activeTheme.accent}`
                        : '1px solid var(--sx-border)',
                      backgroundColor: active ? activeTheme.softBg : 'var(--sx-surface)',
                      color: active ? activeTheme.accent : 'var(--sx-ink)',
                      fontSize: '13px',
                      fontWeight: active ? 700 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label.en}
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              id={`schema-field-${field.key}`}
              value={typeof val === 'string' ? val : ''}
              onChange={(e) => setAttributeValue(field.key, e.target.value || undefined)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                fontSize: '14px',
                color: 'var(--sx-ink)',
              }}
            >
              <option value="">Select {field.label.en}…</option>
              {field.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label.en}
                </option>
              ))}
            </select>
          )
        )}

        {field.type === 'multi_enum' && field.options && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {field.options.map((opt) => {
              const currentArr = Array.isArray(val)
                ? val.filter((v): v is string => typeof v === 'string')
                : [];
              const selected = currentArr.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const nextArr = selected
                      ? currentArr.filter((v) => v !== opt.value)
                      : [...currentArr, opt.value];
                    setAttributeValue(field.key, nextArr);
                  }}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '999px',
                    border: selected
                      ? `2px solid ${activeTheme.accent}`
                      : '1px solid var(--sx-border)',
                    backgroundColor: selected ? activeTheme.softBg : 'var(--sx-surface)',
                    color: selected ? activeTheme.accent : 'var(--sx-ink-secondary)',
                    fontSize: '12.5px',
                    fontWeight: selected ? 700 : 600,
                    cursor: 'pointer',
                  }}
                >
                  {selected ? '✓ ' : '+ '}
                  {opt.label.en}
                </button>
              );
            })}
          </div>
        )}

        {(field.type === 'integer' || field.type === 'number') && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              id={`schema-field-${field.key}`}
              type="number"
              step={field.type === 'integer' ? 1 : 'any'}
              min={field.validation?.min}
              max={field.validation?.max}
              placeholder={field.uiHint?.placeholder?.en ?? `Enter ${field.label.en.toLowerCase()}`}
              value={typeof val === 'number' && Number.isFinite(val) ? String(val) : ''}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw.trim() === '') {
                  setAttributeValue(field.key, undefined);
                  return;
                }
                const num = Number(raw);
                if (Number.isFinite(num)) {
                  setAttributeValue(
                    field.key,
                    field.type === 'integer' ? Math.trunc(num) : num,
                  );
                }
              }}
              style={{
                flex: 1,
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                fontSize: '14px',
                color: 'var(--sx-ink)',
              }}
            />
            {unitLabel && (
              <span
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  color: 'var(--sx-ink-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                {unitLabel}
              </span>
            )}
          </div>
        )}

        {(field.type === 'string' || field.type === 'text') && (
          field.type === 'text' || (field.validation?.maxLength ?? 0) > 200 ? (
            <textarea
              id={`schema-field-${field.key}`}
              rows={3}
              maxLength={field.validation?.maxLength}
              placeholder={field.uiHint?.placeholder?.en ?? ''}
              value={typeof val === 'string' ? val : ''}
              onChange={(e) => setAttributeValue(field.key, e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                fontSize: '14px',
                color: 'var(--sx-ink)',
                fontFamily: 'inherit',
              }}
            />
          ) : (
            <input
              id={`schema-field-${field.key}`}
              type="text"
              maxLength={field.validation?.maxLength}
              placeholder={field.uiHint?.placeholder?.en ?? ''}
              value={typeof val === 'string' ? val : ''}
              onChange={(e) => setAttributeValue(field.key, e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                fontSize: '14px',
                color: 'var(--sx-ink)',
              }}
            />
          )
        )}

        {field.type === 'date' && (
          <input
            id={`schema-field-${field.key}`}
            type="date"
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => setAttributeValue(field.key, e.target.value || undefined)}
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface)',
              fontSize: '14px',
              color: 'var(--sx-ink)',
            }}
          />
        )}

        {(field.validation?.min !== undefined || field.validation?.max !== undefined) && (
          <div style={{ marginTop: '4px', fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
            {field.validation.min !== undefined ? `Min: ${field.validation.min}` : ''}
            {field.validation.min !== undefined && field.validation.max !== undefined
              ? ' · '
              : ''}
            {field.validation.max !== undefined ? `Max: ${field.validation.max}` : ''}
          </div>
        )}
      </div>
    );
  };

  if (!sessionChecked) {
    return (
      <div style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
        Checking seller session…
      </div>
    );
  }

  // Signed-out Auth Gate -> /login?from=/sell
  if (!session) {
    return (
      <div
        style={{
          maxWidth: '640px',
          margin: '28px auto',
          padding: '32px',
          borderRadius: '18px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          boxShadow: 'var(--sx-shadow-sm)',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 11px',
            borderRadius: '999px',
            backgroundColor: 'var(--sx-brand-soft)',
            border: '1px solid var(--sx-brand-border)',
            color: 'var(--sx-brand)',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '12px',
          }}
        >
          ✨ AI-Assisted Schema-Driven Sell Wizard
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '26px', color: 'var(--sx-ink)' }}>
          Sign in to list on Sell-Ox
        </h1>
        <p style={{ margin: '0 0 22px', fontSize: '15px', color: 'var(--sx-ink-secondary)' }}>
          Post across 10 specialized modes — Real Estate (with interactive OSM map plot
          polygon boundaries), Motors, Gadgets, Appliances, Furniture, Fashion, Hobbies,
          Pets, Commercial, and Free Giveaways — with 1-click AI photo auto-fill and up to
          3 km privacy location shift.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            href="/login?from=/sell"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '12px 20px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-brand)',
              color: 'var(--sx-surface)',
              textDecoration: 'none',
              fontSize: '15px',
              fontWeight: 700,
            }}
          >
            Sign In with Phone OTP →
          </Link>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '12px 18px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface-elevated)',
              border: '1px solid var(--sx-border)',
              color: 'var(--sx-ink)',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >
            Browse Listings
          </Link>
        </div>
      </div>
    );
  }

  // Publish Celebration View
  if (publishedResult) {
    const isPendingReview = publishedResult.status === 'PENDING_REVIEW';
    return (
      <div
        data-testid="publish-celebration-view"
        style={{
          maxWidth: '680px',
          margin: '28px auto 48px',
          padding: '32px',
          borderRadius: '18px',
          backgroundColor: 'var(--sx-surface)',
          border: '1.5px solid var(--sx-border)',
          boxShadow: 'var(--sx-shadow-lg)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '44px', marginBottom: '10px' }}>
          {isPendingReview ? '🛡️' : '🎉'}
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 14px',
            borderRadius: '999px',
            backgroundColor: isPendingReview
              ? 'rgba(217, 119, 6, 0.14)'
              : 'rgba(5, 150, 105, 0.14)',
            border: `1px solid ${isPendingReview ? 'var(--sx-warning)' : 'var(--sx-success)'}`,
            color: isPendingReview ? 'var(--sx-warning)' : 'var(--sx-success)',
            fontSize: '12.5px',
            fontWeight: 800,
            marginBottom: '12px',
          }}
        >
          Status: {publishedResult.status}
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '26px', color: 'var(--sx-ink)' }}>
          {publishedResult.wasEdit
            ? 'Listing Updated Successfully!'
            : isPendingReview
              ? 'Listing Submitted for Quick Review'
              : 'Your Listing is Live on Sell-Ox!'}
        </h1>
        <p
          style={{
            margin: '0 auto 22px',
            maxWidth: '520px',
            fontSize: '14.5px',
            color: 'var(--sx-ink-secondary)',
          }}
        >
          {publishedResult.publicCode ? (
            <>
              Reference <strong>{publishedResult.publicCode}</strong> ·{' '}
            </>
          ) : null}
          <strong>{title.trim() || 'Your listing'}</strong>
          {isPendingReview
            ? ' is undergoing automated safety & quality checks and will go live shortly.'
            : ' is now discoverable by nearby buyers across map and search.'}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <Link
            href={`/listing/${publishedResult.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '12px 20px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-brand)',
              color: 'var(--sx-surface)',
              textDecoration: 'none',
              fontSize: '14.5px',
              fontWeight: 800,
            }}
          >
            View Listing →
          </Link>
          <Link
            href={`/me?boost=${encodeURIComponent(publishedResult.id)}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '12px 18px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
              color: 'var(--sx-brand)',
              textDecoration: 'none',
              fontSize: '14.5px',
              fontWeight: 700,
            }}
          >
            ⚡ Boost Listing
          </Link>
          <button
            type="button"
            onClick={handleResetForPostAnother}
            style={{
              padding: '12px 18px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface-elevated)',
              border: '1px solid var(--sx-border)',
              color: 'var(--sx-ink)',
              fontSize: '14.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Post Another
          </button>
        </div>
      </div>
    );
  }

  const modeCardsToRender: ReadonlyArray<{
    readonly key: ConcreteModeKey;
    readonly label: string;
    readonly mlName?: string;
  }> =
    modes.length > 0
      ? modes
          .filter((m): m is ModeSummaryDto & { key: ConcreteModeKey } => m.key !== 'all')
          .map((m) => ({
            key: m.key,
            label: m.names?.en ?? m.name,
            mlName: m.names?.ml,
          }))
      : CONCRETE_MODES_ORDER.map((k) => ({
          key: k,
          label: MODE_THEMES[k].label,
        }));

  const currentModeCategories = categoriesByMode[selectedMode] ?? [];
  const pinCanvasCoords = geoToCanvas(pinPoint);
  const anchorCanvasCoords = geoToCanvas(anchorLocation);
  const parsedExternalVideo = useMemo(
    () => parseExternalVideoLink(externalVideoUrl),
    [externalVideoUrl],
  );
  const pinOffsetMeters = useMemo(
    () => Math.round(geoDistanceMeters(anchorLocation, pinPoint)),
    [anchorLocation, pinPoint],
  );

  return (
    <div style={{ maxWidth: '980px', margin: '0 auto 40px' }}>
      {/* Themed Wizard Banner */}
      <div
        style={{
          padding: '22px 26px',
          borderRadius: '16px',
          backgroundColor: 'var(--sx-surface)',
          border: `1.5px solid ${activeTheme.border}`,
          boxShadow: 'var(--sx-shadow-sm)',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: activeTheme.accent,
            }}
          >
            Sell-Ox Creator Studio · {activeTheme.label}
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: '24px', color: 'var(--sx-ink)' }}>
            {editingOriginalStatus === 'ACTIVE' || editingOriginalStatus === 'RESERVED'
              ? `Edit Listing${draftPublicCode ? ` (${draftPublicCode})` : ''}`
              : draftListingId
                ? `Continue Draft${draftPublicCode ? ` (${draftPublicCode})` : ''}`
                : 'Create Hyperlocal Listing'}
          </h1>
          {draftSaveNotice && (
            <div
              role="status"
              style={{
                marginTop: '4px',
                fontSize: '12px',
                fontWeight: 700,
                color: 'var(--sx-success)',
              }}
            >
              ✓ {draftSaveNotice}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {draftPublicCode && (
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: 'var(--sx-surface-elevated)',
                border: `1px solid ${activeTheme.border}`,
                color: 'var(--sx-ink)',
                fontSize: '12.5px',
                fontWeight: 700,
              }}
            >
              {editingOriginalStatus === 'ACTIVE' ? 'Live' : 'Draft'}: {draftPublicCode}
            </span>
          )}
          <button
            type="button"
            data-testid="save-draft-header-btn"
            disabled={savingDraft || !selectedCategoryKey}
            onClick={() => void handleSaveDraft()}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-elevated)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: savingDraft || !selectedCategoryKey ? 'not-allowed' : 'pointer',
              opacity: savingDraft || !selectedCategoryKey ? 0.65 : 1,
            }}
          >
            {savingDraft ? 'Saving…' : '💾 Save Draft'}
          </button>
          <span style={{ fontSize: '13px', color: 'var(--sx-ink-secondary)', fontWeight: 600 }}>
            Seller: {session.user.displayName}
          </span>
        </div>
      </div>

      {hydratingDraft && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-brand-soft)',
            border: '1px solid var(--sx-brand-border)',
            color: 'var(--sx-ink)',
            fontSize: '13.5px',
            fontWeight: 700,
            marginBottom: '16px',
          }}
        >
          Loading saved listing details…
        </div>
      )}

      {localBackupPreview && (
        <div
          data-testid="local-draft-resume-banner"
          style={{
            padding: '14px 18px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-brand-soft)',
            border: '1px solid var(--sx-brand-border)',
            color: 'var(--sx-ink)',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ fontSize: '13px' }}>
            <strong>Resume your unsaved draft?</strong>{' '}
            <span style={{ color: 'var(--sx-ink-secondary)' }}>
              {localBackupPreview.title.trim()
                ? `"${localBackupPreview.title.trim().slice(0, 60)}"`
                : localBackupPreview.selectedCategoryKey}{' '}
              · Saved {new Date(localBackupPreview.savedAt).toLocaleString()}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleRestoreLocalBackup}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--sx-brand)',
                color: 'var(--sx-surface)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Resume Draft
            </button>
            <button
              type="button"
              onClick={handleDiscardLocalBackup}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink-secondary)',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* 5-Step Stepper */}
      <nav
        aria-label="Sell Wizard Steps"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '10px',
          marginBottom: '20px',
        }}
      >
        {(
          [
            { num: 1 as const, title: '1. Mode & Category' },
            { num: 2 as const, title: '2. Photos & AI Draft' },
            { num: 3 as const, title: '3. Dynamic Details' },
            { num: 4 as const, title: '4. Location & Map' },
            { num: 5 as const, title: '5. Review & Publish' },
          ] as const
        ).map((item) => {
          const isCurrent = step === item.num;
          const isDone = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num <= step || selectedCategoryKey) {
                  if (item.num >= 4 && step === 3 && !validateStep3BeforeAdvance()) {
                    return;
                  }
                  setStep(item.num);
                }
              }}
              style={{
                padding: '11px 12px',
                borderRadius: '12px',
                textAlign: 'left',
                border: isCurrent
                  ? `2px solid ${activeTheme.accent}`
                  : '1px solid var(--sx-border)',
                backgroundColor: isCurrent
                  ? activeTheme.accent
                  : isDone
                    ? 'var(--sx-surface-elevated)'
                    : 'var(--sx-surface)',
                color: isCurrent ? '#FFFFFF' : 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isDone ? '✓ ' : ''}
              {item.title}
            </button>
          );
        })}
      </nav>

      {errorMessage && (
        <div
          role="alert"
          style={{
            padding: '14px 16px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
            fontSize: '13.5px',
            fontWeight: 600,
            marginBottom: '18px',
          }}
        >
          <div>{errorMessage}</div>
          {validationDetails.length > 0 && (
            <ul style={{ margin: '8px 0 0', paddingLeft: '20px', fontWeight: 500 }}>
              {validationDetails.map((line, i) => (
                <li key={`${line}-${i}`}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEP 1: MODE & CATEGORY                                              */}
      {/* ==================================================================== */}
      {step === 1 && (
        <section
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '19px', color: 'var(--sx-ink)' }}>
            Step 1 — Choose Marketplace Mode &amp; Category
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            Each mode unlocks tailored specs, price intelligence, and privacy defaults.
          </p>

          {isCategoryLocked && (
            <div
              data-testid="category-locked-banner"
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'var(--sx-surface-elevated)',
                border: '1px solid var(--sx-border)',
                color: 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 600,
                marginBottom: '16px',
              }}
            >
              🔒 Category is locked to <code>{selectedCategoryKey}</code> because this listing
              is already <strong>{editingOriginalStatus}</strong>. You can update photos,
              title, price, specs, and location in the next steps.
            </div>
          )}

          {modesLoading && (
            <div style={{ fontSize: '13px', color: 'var(--sx-ink-muted)', marginBottom: '12px' }}>
              Loading marketplace modes…
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: '10px',
              marginBottom: '24px',
            }}
          >
            {modeCardsToRender.map((m) => {
              const theme = MODE_THEMES[m.key] ?? MODE_THEMES.all;
              const active = selectedMode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  disabled={isCategoryLocked && !active}
                  onClick={() => {
                    if (isCategoryLocked) return;
                    setSelectedMode(m.key);
                    setErrorMessage(null);
                  }}
                  style={{
                    padding: '13px 14px',
                    borderRadius: '12px',
                    textAlign: 'left',
                    border: active
                      ? `2px solid ${theme.accent}`
                      : '1px solid var(--sx-border)',
                    backgroundColor: active ? 'var(--sx-surface-elevated)' : 'var(--sx-surface)',
                    cursor: isCategoryLocked && !active ? 'not-allowed' : 'pointer',
                    opacity: isCategoryLocked && !active ? 0.45 : 1,
                  }}
                >
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: 800,
                      color: theme.accent,
                    }}
                  >
                    {m.label}
                  </div>
                  {m.mlName && (
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--sx-ink-secondary)',
                        marginTop: '2px',
                      }}
                    >
                      {m.mlName}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <h3 style={{ margin: '0 0 10px', fontSize: '15.5px', color: 'var(--sx-ink)' }}>
            Select {activeTheme.label} Category
          </h3>

          {categoriesLoading ? (
            <div style={{ padding: '16px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
              Loading categories for {activeTheme.label}…
            </div>
          ) : currentModeCategories.length === 0 ? (
            <div style={{ padding: '16px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
              No active categories returned for {activeTheme.label}. Check API connectivity.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: '10px',
                marginBottom: '24px',
              }}
            >
              {currentModeCategories.map((cat) => {
                const isSelected = selectedCategoryKey === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    disabled={isCategoryLocked && !isSelected}
                    onClick={() => {
                      if (isCategoryLocked) return;
                      setSelectedCategoryKey(cat.key);
                      setAttributes({});
                      setPerUnitRateInput('');
                      if (!isFreeMode) {
                        setPriceInrInput('');
                      }
                      if (
                        classifyCategoryPricingKind(
                          cat.key,
                          isFreeMode ? 'GIVEAWAY' : listingType,
                        ) === 'PRIMARY_UNIT'
                      ) {
                        setPricingBasis('PER_UNIT');
                      }
                      setErrorMessage(null);
                    }}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      textAlign: 'left',
                      border: isSelected
                        ? `2px solid ${activeTheme.accent}`
                        : '1px solid var(--sx-border)',
                      backgroundColor: isSelected
                        ? 'var(--sx-surface-elevated)'
                        : 'var(--sx-surface-subtle)',
                      cursor: isCategoryLocked && !isSelected ? 'not-allowed' : 'pointer',
                      opacity: isCategoryLocked && !isSelected ? 0.45 : 1,
                    }}
                  >
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                      {cat.names?.en ?? cat.name}
                    </div>
                    <div
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--sx-ink-muted)',
                        marginTop: '2px',
                      }}
                    >
                      {cat.names?.ml ? `${cat.names.ml} · ` : ''}
                      <code>{cat.key}</code>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {isFreeMode && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'rgba(5, 150, 105, 0.12)',
                border: '1px solid var(--sx-success)',
                color: 'var(--sx-success)',
                fontSize: '13px',
                fontWeight: 600,
                marginBottom: '18px',
              }}
            >
              🎁 Free / Giveaway Mode selected: Listing type is automatically locked to{' '}
              <code>GIVEAWAY</code> at <strong>₹0 (Free)</strong>.
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              disabled={!selectedCategoryKey}
              onClick={() => setStep(2)}
              style={{
                padding: '12px 22px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: !selectedCategoryKey
                  ? 'var(--sx-ink-muted)'
                  : activeTheme.accent,
                color: '#FFFFFF',
                fontSize: '14.5px',
                fontWeight: 700,
                cursor: !selectedCategoryKey ? 'not-allowed' : 'pointer',
              }}
            >
              Next: Photos &amp; AI Auto-Fill →
            </button>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 2: PHOTOS & AI DRAFT AUTO-FILL                                  */}
      {/* ==================================================================== */}
      {step === 2 && (
        <section
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '19px', color: 'var(--sx-ink)' }}>
            Step 2 — Direct Presigned Photo Upload &amp; AI Auto-Fill
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            Upload up to {MAX_PHOTOS} photos (JPEG, PNG, or WebP · max 15 MB each). Drag &amp;
            drop or use the arrow/cover controls to reorder your gallery.
          </p>

          <div
            style={{
              padding: '22px',
              borderRadius: '14px',
              border: `2px dashed ${activeTheme.border}`,
              backgroundColor: 'var(--sx-surface-subtle)',
              textAlign: 'center',
              marginBottom: '20px',
            }}
          >
            <label
              htmlFor="sell-photo-picker"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 20px',
                borderRadius: '10px',
                backgroundColor: activeTheme.accent,
                color: 'var(--sx-surface)',
                fontSize: '14px',
                fontWeight: 700,
                cursor: photos.length >= MAX_PHOTOS ? 'not-allowed' : 'pointer',
              }}
            >
              📷 Select Photos ({photos.length}/{MAX_PHOTOS})
            </label>
            <input
              id="sell-photo-picker"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={photos.length >= MAX_PHOTOS}
              onChange={(e) => void handlePhotoFilesSelected(e)}
              style={{ display: 'none' }}
            />
            <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
              First photo becomes the cover card thumbnail. SVG files are strictly blocked.
            </div>
          </div>

          {photos.length > 0 && (
            <div
              data-testid="photo-gallery-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: '12px',
                marginBottom: '22px',
              }}
            >
              {photos.map((photo, index) => {
                const isDragTarget = dragOverPhotoId === photo.localId;
                return (
                  <div
                    key={photo.localId}
                    draggable
                    onDragStart={() => handlePhotoDragStart(photo.localId)}
                    onDragOver={(e) => handlePhotoDragOver(e, photo.localId)}
                    onDrop={() => handlePhotoDrop(photo.localId)}
                    onDragEnd={() => {
                      setDraggedPhotoId(null);
                      setDragOverPhotoId(null);
                    }}
                    style={{
                      border: isDragTarget
                        ? `2px dashed ${activeTheme.accent}`
                        : index === 0
                          ? `2px solid ${activeTheme.accent}`
                          : '1px solid var(--sx-border)',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      opacity: draggedPhotoId === photo.localId ? 0.55 : 1,
                      cursor: 'grab',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        height: '120px',
                        backgroundColor: 'var(--sx-surface-elevated)',
                      }}
                    >
                      {photo.previewUrl ? (
                        <img
                          src={photo.previewUrl}
                          alt={photo.filename}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--sx-ink-muted)',
                            fontSize: '12px',
                          }}
                        >
                          Photo #{index + 1}
                        </div>
                      )}
                      {index === 0 && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '6px',
                            left: '6px',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--sx-ink)',
                            color: 'var(--sx-surface)',
                            fontSize: '10.5px',
                            fontWeight: 700,
                          }}
                        >
                          ★ Cover
                        </span>
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '6px',
                          padding: '2px 6px',
                          borderRadius: '6px',
                          backgroundColor: 'rgba(15, 23, 42, 0.72)',
                          color: 'var(--sx-surface)',
                          fontSize: '10px',
                          fontWeight: 700,
                        }}
                      >
                        #{index + 1}
                      </span>
                    </div>

                    <div style={{ padding: '8px 10px' }}>
                      <div
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color:
                            photo.status === 'FAILED'
                              ? 'var(--sx-danger)'
                              : photo.status === 'UPLOADING'
                                ? 'var(--sx-brand)'
                                : 'var(--sx-success)',
                        }}
                      >
                        {photo.status === 'UPLOADING'
                          ? `Uploading ${photo.progressPct ?? 25}%…`
                          : photo.status === 'PROCESSING'
                            ? '✓ Uploaded (Processing)'
                            : photo.status === 'READY'
                              ? '✓ Ready'
                              : '✕ Upload Failed'}
                      </div>

                      {photo.status === 'UPLOADING' && (
                        <div
                          aria-label="Upload progress"
                          style={{
                            marginTop: '6px',
                            height: '5px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--sx-surface-elevated)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${photo.progressPct ?? 25}%`,
                              height: '100%',
                              backgroundColor: 'var(--sx-brand)',
                              transition: 'width 180ms ease',
                            }}
                          />
                        </div>
                      )}

                      {photo.status === 'FAILED' && photo.errorText && (
                        <div
                          style={{
                            marginTop: '3px',
                            fontSize: '10.5px',
                            color: 'var(--sx-danger)',
                            lineHeight: 1.3,
                          }}
                        >
                          {photo.errorText.slice(0, 80)}
                        </div>
                      )}

                      {/* Reorder / Set Cover / Retry / Remove controls */}
                      <div
                        style={{
                          marginTop: '8px',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '4px',
                        }}
                      >
                        <button
                          type="button"
                          aria-label={`Move photo ${index + 1} left`}
                          disabled={index === 0}
                          onClick={() => handleMovePhoto(index, -1)}
                          style={{
                            padding: '4px 7px',
                            borderRadius: '6px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: index === 0 ? 'not-allowed' : 'pointer',
                            opacity: index === 0 ? 0.4 : 1,
                          }}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          aria-label={`Move photo ${index + 1} right`}
                          disabled={index === photos.length - 1}
                          onClick={() => handleMovePhoto(index, 1)}
                          style={{
                            padding: '4px 7px',
                            borderRadius: '6px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: index === photos.length - 1 ? 'not-allowed' : 'pointer',
                            opacity: index === photos.length - 1 ? 0.4 : 1,
                          }}
                        >
                          →
                        </button>
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetAsCover(index)}
                            style={{
                              padding: '4px 7px',
                              borderRadius: '6px',
                              border: '1px solid var(--sx-brand-border)',
                              backgroundColor: 'var(--sx-brand-soft)',
                              color: 'var(--sx-brand)',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ★ Cover
                          </button>
                        )}
                        {photo.status === 'FAILED' && (
                          <button
                            type="button"
                            data-testid="retry-photo-upload-btn"
                            onClick={() => void handleRetryPhoto(photo)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: '1px solid var(--sx-danger)',
                              backgroundColor: 'var(--sx-danger-soft)',
                              color: 'var(--sx-danger)',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ↻ Retry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRemovePhoto(photo)}
                          style={{
                            padding: '4px 7px',
                            borderRadius: '6px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink-secondary)',
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Optional Direct Short Video Upload (<=30s, <=30MB target / <=50MB hard cap) */}
          <div
            data-testid="direct-short-video-card"
            style={{
              padding: '16px 18px',
              borderRadius: '14px',
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border)',
              marginBottom: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '6px',
              }}
            >
              <label
                htmlFor="sell-short-video-input"
                style={{ fontSize: '14px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                🎥 Direct Short Video Upload (≤ 30s · ≤ 30 MB target / 50 MB max) — Optional
              </label>
              {shortVideo && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    backgroundColor:
                      shortVideo.status === 'FAILED'
                        ? 'var(--sx-danger-soft)'
                        : 'rgba(5, 150, 105, 0.14)',
                    border:
                      shortVideo.status === 'FAILED'
                        ? '1px solid var(--sx-danger)'
                        : '1px solid var(--sx-success)',
                    color:
                      shortVideo.status === 'FAILED'
                        ? 'var(--sx-danger)'
                        : 'var(--sx-success)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                  }}
                >
                  {shortVideo.status === 'UPLOADING'
                    ? 'Uploading video…'
                    : shortVideo.status === 'PROCESSING'
                      ? '✓ Uploaded (Processing)'
                      : shortVideo.status === 'READY'
                        ? `✓ Ready · ${shortVideo.durationSec}s`
                        : '✕ Upload Failed'}
                </span>
              )}
            </div>

            <div
              style={{
                fontSize: '12.5px',
                color: 'var(--sx-ink-secondary)',
                marginBottom: '10px',
              }}
            >
              Upload a quick MP4, WebM, or MOV walkthrough clip directly into your listing
              photo gallery (max 30 seconds).
            </div>

            {!shortVideo ? (
              <label
                htmlFor="sell-short-video-input"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-brand-border)',
                  backgroundColor: 'var(--sx-brand-soft)',
                  color: 'var(--sx-brand)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>📹 Choose Short Video (MP4 / WebM / MOV)</span>
                <input
                  id="sell-short-video-input"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => void handleShortVideoSelected(e)}
                  style={{ display: 'none' }}
                />
              </label>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <video
                  src={shortVideo.previewUrl}
                  controls
                  playsInline
                  preload="metadata"
                  style={{
                    width: '100%',
                    maxWidth: '420px',
                    maxHeight: '240px',
                    borderRadius: '10px',
                    backgroundColor: '#020617',
                    border: '1px solid var(--sx-border)',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12.5px',
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  <span>
                    <strong>{shortVideo.filename}</strong> ·{' '}
                    {(shortVideo.sizeBytes / (1024 * 1024)).toFixed(1)} MB ·{' '}
                    {shortVideo.durationSec}s
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRemoveShortVideo()}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(220, 38, 38, 0.45)',
                      backgroundColor: 'var(--sx-danger-soft)',
                      color: 'var(--sx-danger)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Remove Video
                  </button>
                </div>
                {shortVideo.sizeWarning && (
                  <div
                    role="status"
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(217, 119, 6, 0.14)',
                      border: '1px solid rgba(217, 119, 6, 0.45)',
                      color: 'var(--sx-warning)',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    ⚠️ {shortVideo.sizeWarning}
                  </div>
                )}
                {shortVideo.errorText && (
                  <div
                    role="alert"
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--sx-danger)',
                    }}
                  >
                    {shortVideo.errorText}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional External Video Link (YouTube / Instagram Reels / Facebook Video) */}
          <div
            data-testid="external-video-link-card"
            style={{
              padding: '16px 18px',
              borderRadius: '14px',
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border)',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '6px',
              }}
            >
              <label
                htmlFor="sell-external-video-url"
                style={{ fontSize: '14px', fontWeight: 800, color: 'var(--sx-ink)' }}
              >
                🎬 Video Link (YouTube / Instagram Reels / Facebook Video) — Optional
              </label>
              {parsedExternalVideo.valid && parsedExternalVideo.platformLabel && (
                <span
                  data-testid="external-video-preview-badge"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(5, 150, 105, 0.14)',
                    border: '1px solid var(--sx-success)',
                    color: 'var(--sx-success)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                  }}
                >
                  ✓ {parsedExternalVideo.platformLabel} linked
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                color: 'var(--sx-ink-secondary)',
                marginBottom: '10px',
              }}
            >
              Paste a walkthrough or demo video URL of any length. Stored in{' '}
              <code>external_video_url</code> and shown as a 16:9 Video Card on your listing.
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                id="sell-external-video-url"
                type="url"
                placeholder="https://youtu.be/... or https://www.instagram.com/reel/... or https://fb.watch/..."
                value={externalVideoUrl}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setExternalVideoUrl(nextVal);
                  const parsed = parseExternalVideoLink(nextVal);
                  if (parsed.valid && parsed.normalized) {
                    setAttributeValue('external_video_url', parsed.normalized);
                  } else if (nextVal.trim() === '') {
                    setAttributeValue('external_video_url', undefined);
                  }
                }}
                style={{
                  flex: '1 1 280px',
                  boxSizing: 'border-box',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border:
                    !parsedExternalVideo.valid && externalVideoUrl.trim().length > 0
                      ? '1.5px solid var(--sx-danger)'
                      : '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  fontSize: '13.5px',
                  color: 'var(--sx-ink)',
                }}
              />
              {externalVideoUrl.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExternalVideoUrl('');
                    setAttributeValue('external_video_url', undefined);
                  }}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink-secondary)',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {!parsedExternalVideo.valid && parsedExternalVideo.error && (
              <div
                role="alert"
                style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--sx-danger)',
                }}
              >
                {parsedExternalVideo.error}
              </div>
            )}
          </div>

          {/* AI Auto-Fill Card */}
          <div
            style={{
              padding: '18px',
              borderRadius: '14px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ maxWidth: '540px' }}>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                  ✨ Auto-Fill Listing Details from Photos
                </div>
                <div
                  style={{
                    fontSize: '12.5px',
                    color: 'var(--sx-ink-secondary)',
                    marginTop: '3px',
                  }}
                >
                  Analyzes your uploaded photos via <code>POST /v1/ai/listing-draft</code> to
                  pre-populate title, description, condition, and category schema specs.
                </div>
              </div>

              <button
                type="button"
                disabled={aiPolling || uploadedMediaIds.length === 0}
                onClick={() => void handleAutoFillWithAi()}
                style={{
                  padding: '11px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor:
                    aiPolling || uploadedMediaIds.length === 0
                      ? 'var(--sx-ink-muted)'
                      : 'var(--sx-brand)',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor:
                    aiPolling || uploadedMediaIds.length === 0 ? 'not-allowed' : 'pointer',
                }}
              >
                {aiPolling
                  ? '✨ Analyzing Photos…'
                  : aiJob?.status === 'SUCCEEDED'
                    ? '↻ Regenerate AI Draft'
                    : '✨ Auto-Fill with AI'}
              </button>
            </div>

            <div style={{ marginTop: '12px' }}>
              <input
                type="text"
                maxLength={500}
                placeholder="Optional note for AI (e.g. '2021 single owner, 32,000 km, full service history')"
                value={aiUserNote}
                onChange={(e) => setAiUserNote(e.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-brand-border)',
                  backgroundColor: 'var(--sx-surface)',
                  fontSize: '13px',
                  color: 'var(--sx-ink)',
                }}
              />
            </div>

            {pendingAiModeConflict && (
              <div
                role="alert"
                data-testid="ai-mode-conflict-banner"
                style={{
                  marginTop: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(217, 119, 6, 0.14)',
                  border: '1.5px solid var(--sx-warning)',
                  color: 'var(--sx-ink)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 700 }}>
                  ⚠️ AI detected a{' '}
                  <strong>
                    {MODE_THEMES[pendingAiModeConflict.detectedMode]?.label ??
                      pendingAiModeConflict.detectedMode}
                  </strong>{' '}
                  item (<code>{pendingAiModeConflict.detectedCategoryKey}</code>). Switch mode or
                  keep current ({activeTheme.label})?
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={isCategoryLocked}
                    onClick={handleConfirmSwitchAiMode}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--sx-warning)',
                      color: 'var(--sx-surface)',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      cursor: isCategoryLocked ? 'not-allowed' : 'pointer',
                      opacity: isCategoryLocked ? 0.5 : 1,
                    }}
                  >
                    Switch Mode
                  </button>
                  <button
                    type="button"
                    onClick={handleKeepCurrentMode}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-warning)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Keep Current
                  </button>
                </div>
              </div>
            )}

            {aiJob && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface)',
                  border: '1px solid var(--sx-brand-border)',
                  fontSize: '12.5px',
                  color: 'var(--sx-ink)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong>AI Job Status:</strong> {aiJob.status}
                    {aiJob.suggestion && (
                      <span>
                        {' '}
                        — <strong>{aiSuggestedFields.size}</strong> of{' '}
                        <strong>{aiSuggestionChips.length}</strong> suggested field(s) active
                      </span>
                    )}
                  </div>
                  {aiSuggestionChips.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={handleApplyAllAiChips}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: 'var(--sx-brand)',
                          color: 'var(--sx-surface)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        ✓ Apply All
                      </button>
                      <button
                        type="button"
                        disabled={aiPolling}
                        onClick={() => void handleAutoFillWithAi()}
                        style={{
                          padding: '5px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface-elevated)',
                          color: 'var(--sx-ink)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: aiPolling ? 'not-allowed' : 'pointer',
                        }}
                      >
                        ↻ Regenerate
                      </button>
                    </div>
                  )}
                </div>

                {aiSuggestionChips.length > 0 && (
                  <div
                    data-testid="ai-suggestion-chips"
                    style={{
                      marginTop: '10px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '7px',
                    }}
                  >
                    {aiSuggestionChips.map((chip) => {
                      const applied = aiSuggestedFields.has(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          aria-pressed={applied}
                          onClick={() => handleToggleAiChip(chip)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 11px',
                            borderRadius: '999px',
                            border: applied
                              ? '1.5px solid var(--sx-brand)'
                              : '1px solid var(--sx-border)',
                            backgroundColor: applied
                              ? 'var(--sx-brand-soft)'
                              : 'var(--sx-surface-subtle)',
                            color: 'var(--sx-ink)',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <span>{applied ? '✓' : '+'}</span>
                          <strong>{chip.label}:</strong>
                          <span style={{ color: 'var(--sx-ink-secondary)' }}>
                            {chip.preview}
                          </span>
                          <span
                            style={{
                              padding: '1px 6px',
                              borderRadius: '999px',
                              backgroundColor: 'var(--sx-surface)',
                              border: '1px solid var(--sx-border)',
                              fontSize: '10.5px',
                              fontWeight: 800,
                              color: 'var(--sx-brand)',
                            }}
                          >
                            {chip.confidencePct}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {aiJob.suggestion?.qualityWarnings &&
                  aiJob.suggestion.qualityWarnings.length > 0 && (
                    <ul
                      style={{
                        margin: '8px 0 0',
                        paddingLeft: '18px',
                        color: 'var(--sx-warning)',
                      }}
                    >
                      {aiJob.suggestion.qualityWarnings.map((w) => (
                        <li key={`${w.code}-${w.message}`}>{w.message}</li>
                      ))}
                    </ul>
                  )}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink-secondary)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Back to Category
            </button>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => void handleSaveDraft()}
                style={{
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  color: 'var(--sx-ink)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  cursor: savingDraft ? 'not-allowed' : 'pointer',
                }}
              >
                {savingDraft ? 'Saving…' : '💾 Save Draft'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!parsedExternalVideo.valid) {
                    setErrorMessage(
                      parsedExternalVideo.error ?? 'Enter a valid external video link or clear it.',
                    );
                    return;
                  }
                  setErrorMessage(null);
                  setStep(3);
                }}
                style={{
                  padding: '12px 22px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: activeTheme.accent,
                  color: 'var(--sx-surface)',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Next: Core Details &amp; Specs →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 3: CORE DETAILS & DYNAMIC SCHEMA ATTRIBUTES                     */}
      {/* ==================================================================== */}
      {step === 3 && (
        <section
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '19px', color: 'var(--sx-ink)' }}>
            Step 3 — Core Details &amp; Dynamic {categorySchema?.name.en ?? selectedCategoryKey}{' '}
            Specs
          </h2>
          <p style={{ margin: '0 0 20px', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            Schema v{categorySchema?.schemaVersion ?? 1} · Fields adapt live to listing type
            and conditional <code>visibleWhen</code> rules.
          </p>

          {/* Listing Type */}
          <div style={{ marginBottom: '18px' }}>
            <div
              style={{
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                marginBottom: '8px',
              }}
            >
              Listing Type
            </div>
            {isFreeMode ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  backgroundColor: '#F0FDF4',
                  border: '1.5px solid #15803D',
                  color: '#15803D',
                  fontSize: '13.5px',
                  fontWeight: 800,
                }}
              >
                🔒 GIVEAWAY (Locked for Free Mode · ₹0)
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {(categorySchema?.allowedListingTypes ?? ['SALE']).map((lt) => {
                  const active = listingType === lt;
                  return (
                    <button
                      key={lt}
                      type="button"
                      onClick={() => {
                        setListingType(lt);
                        if (lt === 'GIVEAWAY') {
                          setPriceInrInput('0');
                        }
                      }}
                      style={{
                        padding: '9px 16px',
                        borderRadius: '10px',
                        border: active
                          ? `2px solid ${activeTheme.accent}`
                          : '1px solid var(--sx-border)',
                        backgroundColor: active ? activeTheme.softBg : 'var(--sx-surface)',
                        color: active ? activeTheme.accent : 'var(--sx-ink-secondary)',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {lt === 'SALE' ? 'For Sale' : lt === 'RENT' ? 'For Rent' : 'Free Giveaway'}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Title */}
          <div style={{ marginBottom: '18px' }}>
            <label
              htmlFor="sell-title-input"
              style={{
                display: 'flex',
                alignItems: 'center',
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                marginBottom: '6px',
              }}
            >
              <span>Listing Title (5–120 chars) *</span>
              {renderAiBadge('title')}
            </label>
            <input
              id="sell-title-input"
              type="text"
              minLength={5}
              maxLength={120}
              required
              placeholder="e.g. 3 BHK Independent House in Bengaluru or iPhone 15 Pro 256GB"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid var(--sx-border)',
                fontSize: '15px',
                color: 'var(--sx-ink)',
              }}
            />
          </div>

          {/* Description */}
          <div style={{ marginBottom: '18px' }}>
            <label
              htmlFor="sell-description-input"
              style={{
                display: 'flex',
                alignItems: 'center',
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                marginBottom: '6px',
              }}
            >
              <span>Description</span>
              {renderAiBadge('description')}
            </label>
            <textarea
              id="sell-description-input"
              rows={4}
              maxLength={4000}
              placeholder="Highlight ownership history, condition, included accessories, or landmark proximity (do not include phone numbers)."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid var(--sx-border)',
                fontSize: '14px',
                color: 'var(--sx-ink)',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {/* Live Mode-Conflict Detector While Typing */}
          {typingModeConflict && dismissedTypingConflictMode !== typingModeConflict && (
            <div
              role="status"
              data-testid="live-typing-mode-conflict-banner"
              style={{
                marginBottom: '18px',
                padding: '12px 14px',
                borderRadius: '10px',
                backgroundColor: 'rgba(217, 119, 6, 0.14)',
                border: '1.5px solid var(--sx-warning)',
                color: 'var(--sx-ink)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 700 }}>
                💡 This looks like a{' '}
                <strong>
                  {MODE_THEMES[typingModeConflict]?.label ?? typingModeConflict}
                </strong>{' '}
                listing (you are currently in <strong>{activeTheme.label}</strong>).
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={isCategoryLocked}
                  onClick={() => {
                    setSelectedMode(typingModeConflict);
                    setDismissedTypingConflictMode(null);
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--sx-warning)',
                    color: 'var(--sx-surface)',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: isCategoryLocked ? 'not-allowed' : 'pointer',
                    opacity: isCategoryLocked ? 0.5 : 1,
                  }}
                >
                  Switch Mode
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedTypingConflictMode(typingModeConflict)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-warning)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Keep Current
                </button>
              </div>
            </div>
          )}

          {/* Price INR & Negotiable / Exchange */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <div>
              {pricingKind === 'PRIMARY_UNIT' && primaryUnitPricing ? (
                <div>
                  {/* 2-Button Basis Toggle: Price per Cent/Unit vs Total Plot/Lot Price */}
                  <div
                    role="group"
                    aria-label="Unit Pricing Mode Toggle"
                    style={{
                      display: 'inline-flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      padding: '4px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      border: '1px solid var(--sx-border)',
                      marginBottom: '10px',
                    }}
                  >
                    <button
                      type="button"
                      aria-pressed={pricingBasis === 'PER_UNIT'}
                      onClick={() => {
                        if (pricingBasis === 'PER_UNIT') return;
                        if (
                          Number.isFinite(parsedPriceInr) &&
                          parsedPriceInr > 0 &&
                          primaryUnitPricing.meta.quantity !== null &&
                          primaryUnitPricing.meta.quantity > 0
                        ) {
                          const derived = Math.max(
                            1,
                            Math.round(parsedPriceInr / primaryUnitPricing.meta.quantity),
                          );
                          setPerUnitRateInput(String(derived));
                        }
                        setPricingBasis('PER_UNIT');
                      }}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor:
                          pricingBasis === 'PER_UNIT' ? activeTheme.accent : 'transparent',
                        color: pricingBasis === 'PER_UNIT' ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                        fontSize: '13px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {primaryUnitPricing.meta.togglePerUnitLabel}
                    </button>
                    <button
                      type="button"
                      aria-pressed={pricingBasis === 'TOTAL'}
                      onClick={() => {
                        if (pricingBasis === 'TOTAL') return;
                        setPricingBasis('TOTAL');
                      }}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor:
                          pricingBasis === 'TOTAL' ? activeTheme.accent : 'transparent',
                        color: pricingBasis === 'TOTAL' ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                        fontSize: '13px',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {primaryUnitPricing.meta.toggleTotalLabel}
                    </button>
                  </div>

                  {/* Side-by-Side Inline Quantity + Per-Unit / Total Price Inputs */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(160px, 1fr) minmax(190px, 1.25fr)',
                      gap: '10px',
                      alignItems: 'start',
                    }}
                  >
                    <div>
                      <label
                        htmlFor="sell-inline-unit-qty"
                        style={{
                          display: 'block',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--sx-ink)',
                          marginBottom: '6px',
                        }}
                      >
                        {primaryUnitPricing.meta.quantityLabel} *
                      </label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          id="sell-inline-unit-qty"
                          type="number"
                          min={0}
                          step={primaryUnitPricing.meta.isLand ? 'any' : 1}
                          placeholder={primaryUnitPricing.meta.isLand ? 'e.g. 6' : 'e.g. 50'}
                          value={
                            typeof attributes[primaryUnitPricing.meta.quantityFieldKey] ===
                              'number' &&
                            Number.isFinite(
                              attributes[primaryUnitPricing.meta.quantityFieldKey] as number,
                            )
                              ? String(attributes[primaryUnitPricing.meta.quantityFieldKey])
                              : ''
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (raw.trim() === '') {
                              setAttributeValue(
                                primaryUnitPricing.meta.quantityFieldKey,
                                undefined,
                              );
                              if (
                                pricingBasis === 'PER_UNIT' &&
                                !(
                                  primaryUnitPricing.meta.isLand &&
                                  plotAreaEstimate.cents > 0
                                )
                              ) {
                                setPriceInrInput('');
                              }
                              return;
                            }
                            const num = Number(raw);
                            if (!Number.isFinite(num) || num <= 0) {
                              return;
                            }
                            const normalizedQty = primaryUnitPricing.meta.isLand
                              ? num
                              : Math.trunc(num);
                            const defaultUnitVal =
                              quickUnitOptions[0]?.value ??
                              (primaryUnitPricing.meta.isLand ? 'cents' : 'unit');
                            setAttributes((prev) => ({
                              ...prev,
                              [primaryUnitPricing.meta.quantityFieldKey]: normalizedQty,
                              ...(prev[primaryUnitPricing.meta.unitFieldKey] === undefined
                                ? { [primaryUnitPricing.meta.unitFieldKey]: defaultUnitVal }
                                : {}),
                            }));
                            if (pricingBasis === 'PER_UNIT') {
                              const rateNum = parsePositiveWizardNumber(perUnitRateInput);
                              if (rateNum !== null) {
                                setPriceInrInput(
                                  String(Math.max(1, Math.round(rateNum * normalizedQty))),
                                );
                              }
                            }
                          }}
                          style={{
                            width: '100%',
                            minWidth: '72px',
                            boxSizing: 'border-box',
                            padding: '11px 10px',
                            borderRadius: '10px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            fontSize: '14.5px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                          }}
                        />
                        <select
                          aria-label={`${primaryUnitPricing.meta.quantityLabel} Unit`}
                          value={primaryUnitPricing.meta.rawSelectedUnitValue}
                          onChange={(e) =>
                            setAttributeValue(
                              primaryUnitPricing.meta.unitFieldKey,
                              e.target.value,
                            )
                          }
                          style={{
                            padding: '10px 8px',
                            borderRadius: '10px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            fontSize: '13px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                          }}
                        >
                          {quickUnitOptions.map((u) => (
                            <option key={u.value} value={u.value}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {primaryUnitPricing.meta.usingBoundaryFallback && (
                        <div
                          style={{
                            marginTop: '4px',
                            fontSize: '11.5px',
                            color: '#047857',
                            fontWeight: 600,
                          }}
                        >
                          Using drawn polygon (~{plotAreaEstimate.cents} cents)
                        </div>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="sell-price-inr"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--sx-ink)',
                          marginBottom: '6px',
                        }}
                      >
                        <span>
                          {pricingBasis === 'PER_UNIT'
                            ? `${primaryUnitPricing.meta.togglePerUnitLabel} (₹ INR) *`
                            : `${primaryUnitPricing.meta.toggleTotalLabel} (₹ INR) *`}
                        </span>
                        {renderAiBadge('priceInr')}
                      </label>

                      {pricingBasis === 'PER_UNIT' ? (
                        <input
                          id="sell-price-inr"
                          type="number"
                          min={0}
                          step={1}
                          placeholder={
                            primaryUnitPricing.meta.isLand
                              ? 'e.g. 750000'
                              : 'e.g. 250'
                          }
                          value={perUnitRateInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPerUnitRateInput(raw);
                            if (raw.trim() === '') {
                              setPriceInrInput('');
                              return;
                            }
                            const rateNum = parsePositiveWizardNumber(raw);
                            if (
                              rateNum !== null &&
                              primaryUnitPricing.meta.quantity !== null &&
                              primaryUnitPricing.meta.quantity > 0
                            ) {
                              setPriceInrInput(
                                String(
                                  Math.max(
                                    1,
                                    Math.round(rateNum * primaryUnitPricing.meta.quantity),
                                  ),
                                ),
                              );
                            }
                          }}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '11px 14px',
                            borderRadius: '10px',
                            border: `1.5px solid ${activeTheme.accent}`,
                            backgroundColor: 'var(--sx-surface)',
                            fontSize: '15px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                          }}
                        />
                      ) : (
                        <input
                          id="sell-price-inr"
                          type="number"
                          min={0}
                          step={1}
                          placeholder={
                            primaryUnitPricing.meta.isLand
                              ? 'e.g. 4500000'
                              : 'e.g. 25000'
                          }
                          value={priceInrInput}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setPriceInrInput(raw);
                            if (raw.trim() === '') {
                              setPerUnitRateInput('');
                            }
                          }}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '11px 14px',
                            borderRadius: '10px',
                            border: `1.5px solid ${activeTheme.accent}`,
                            backgroundColor: 'var(--sx-surface)',
                            fontSize: '15px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Crisp Emerald / Accent Live Breakdown Box */}
                  <div
                    data-testid="unit-pricing-breakdown"
                    style={{
                      marginTop: '10px',
                      padding: '11px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #6EE7B7',
                      color: '#064E3B',
                      fontSize: '12.5px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#047857' }}>
                        PER-{primaryUnitPricing.meta.unitDisplayTitle.toUpperCase()} RATE
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 800 }}>
                        {primaryUnitPricing.rateSummaryFormatted ??
                          `Enter ${primaryUnitPricing.meta.togglePerUnitLabel.toLowerCase()}`}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', fontWeight: 700, color: '#047857' }}>
                        {primaryUnitPricing.meta.toggleTotalLabel.toUpperCase()}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 800 }}>
                        {primaryUnitPricing.totalSummaryFormatted
                          ? `${primaryUnitPricing.totalSummaryFormatted}${
                              primaryUnitPricing.quantitySummaryFormatted
                                ? ` for ${primaryUnitPricing.quantitySummaryFormatted}`
                                : ''
                            }`
                          : primaryUnitPricing.meta.quantity === null
                            ? `Enter ${primaryUnitPricing.meta.quantityLabel.toLowerCase()} to compute total`
                            : 'Enter price'}
                      </div>
                    </div>
                  </div>
                </div>
              ) : pricingKind === 'AREA_RATE' ? (
                <div>
                  <label
                    htmlFor="sell-price-inr"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                      marginBottom: '6px',
                    }}
                  >
                    <span>
                      {effectiveListingType === 'RENT'
                        ? 'Monthly Rent (₹ INR) *'
                        : 'Total Property Price (₹ INR) *'}
                    </span>
                    {renderAiBadge('priceInr')}
                  </label>
                  <input
                    id="sell-price-inr"
                    type="number"
                    min={0}
                    step={1}
                    placeholder={
                      effectiveListingType === 'RENT'
                        ? 'Whole rupees / month (e.g. 45000)'
                        : 'Whole rupees (e.g. 6800000)'
                    }
                    value={priceInrInput}
                    onChange={(e) => setPriceInrInput(e.target.value)}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '11px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                    }}
                  />
                  <div
                    style={{
                      marginTop: '6px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12.5px',
                      color: '#047857',
                      fontWeight: 700,
                    }}
                  >
                    <span>
                      {Number.isFinite(parsedPriceInr) && parsedPriceInr > 0
                        ? effectiveListingType === 'RENT'
                          ? `${formatInr(parsedPriceInr)} / month`
                          : formatInr(parsedPriceInr)
                        : 'Enter integer INR amount'}
                    </span>
                    {areaRatePreview && (
                      <span
                        data-testid="area-rate-preview"
                        style={{
                          padding: '2px 9px',
                          borderRadius: '999px',
                          backgroundColor: '#ECFDF5',
                          border: '1px solid #6EE7B7',
                          color: '#065F46',
                          fontWeight: 800,
                        }}
                      >
                        {areaRatePreview}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="sell-price-inr"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                      marginBottom: '6px',
                    }}
                  >
                    <span>{singleItemPriceMeta.label}</span>
                    {renderAiBadge('priceInr')}
                  </label>
                  <input
                    id="sell-price-inr"
                    type="number"
                    min={0}
                    step={1}
                    disabled={isFreeMode || effectiveListingType === 'GIVEAWAY'}
                    placeholder="Whole rupees (e.g. 48000)"
                    value={
                      isFreeMode || effectiveListingType === 'GIVEAWAY'
                        ? '0'
                        : priceInrInput
                    }
                    onChange={(e) => setPriceInrInput(e.target.value)}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '11px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor:
                        isFreeMode || effectiveListingType === 'GIVEAWAY'
                          ? 'rgba(5, 150, 105, 0.12)'
                          : 'var(--sx-surface)',
                      fontSize: '15px',
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                    }}
                  />
                  <div
                    style={{
                      marginTop: '4px',
                      fontSize: '12px',
                      color: '#047857',
                      fontWeight: 700,
                    }}
                  >
                    {singleItemPriceMeta.helperText}
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              {effectiveListingType !== 'GIVEAWAY' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    color: 'var(--sx-ink)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={negotiable}
                    onChange={(e) => setNegotiable(e.target.checked)}
                  />
                  Open to structured price offers (Negotiable)
                </label>
              )}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--sx-ink)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={openToExchange}
                  onChange={(e) => setOpenToExchange(e.target.checked)}
                />
                Open to item exchange / swap proposals
              </label>
            </div>
          </div>

          {/* Item Condition — strictly hidden for real_estate.* */}
          {!isRealEstate && (
            <div style={{ marginBottom: '22px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  marginBottom: '8px',
                }}
              >
                <span>
                  Item Condition {categorySchema?.requiresCondition ? '*' : '(Optional)'}
                </span>
                {renderAiBadge('condition')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {ITEM_CONDITIONS.map((item) => {
                  const active = condition === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setCondition(item.value)}
                      style={{
                        padding: '9px 13px',
                        borderRadius: '10px',
                        textAlign: 'left',
                        border: active
                          ? `2px solid ${activeTheme.accent}`
                          : '1px solid var(--sx-border)',
                        backgroundColor: active ? activeTheme.softBg : 'var(--sx-surface-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: active ? activeTheme.accent : 'var(--sx-ink)',
                        }}
                      >
                        {item.label}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--sx-ink-muted)' }}>{item.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Category Schema Fields */}
          <div style={{ borderTop: '1px solid var(--sx-border-subtle)', paddingTop: '18px', marginBottom: '24px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '16px', color: 'var(--sx-ink)' }}>
              Category Specifications ({visibleSchemaFields.length} active fields)
            </h3>

            {schemaLoading ? (
              <div style={{ padding: '16px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                Loading dynamic schema fields…
              </div>
            ) : visibleSchemaFields.length === 0 ? (
              <div style={{ padding: '14px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                No additional category attributes required for this selection.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '12px',
                }}
              >
                {visibleSchemaFields.map(renderDynamicSchemaField)}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink-secondary)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              ← Back to Photos
            </button>
            <button
              type="button"
              onClick={() => {
                if (validateStep3BeforeAdvance()) {
                  setStep(4);
                }
              }}
              style={{
                padding: '12px 22px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: activeTheme.accent,
                color: 'var(--sx-surface)',
                fontSize: '14.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Next: Location &amp; Publish →
            </button>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* STEP 4: HYPERLOCAL LOCATION, PLOT POLYGON DRAWER & PUBLISH           */}
      {/* ==================================================================== */}
      {step === 4 && (
        <section
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '19px', color: 'var(--sx-ink)' }}>
            Step 4 — Hyperlocal Location, Privacy Precision &amp; Publish
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            Pick a locality or search the gazetteer, click the coordinate pad to place your
            pin{isRealEstate ? ' or draw a closed CCW Real Estate plot boundary polygon' : ''},
            and choose public location precision.
          </p>

          {/* City/Locality Presets + Gazetteer Search */}
          <div style={{ marginBottom: '18px' }}>
            <div
              style={{
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                marginBottom: '8px',
              }}
            >
              Pan-India City &amp; Locality Presets (All India Enabled)
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '7px',
                marginBottom: '12px',
              }}
            >
              {HYPERLOCAL_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    style={{
                      padding: '6px 11px',
                      borderRadius: '999px',
                      border: active
                        ? `2px solid ${activeTheme.accent}`
                        : '1px solid var(--sx-border)',
                      backgroundColor: active ? activeTheme.softBg : 'var(--sx-surface-subtle)',
                      color: active ? activeTheme.accent : 'var(--sx-ink-secondary)',
                      fontSize: '12px',
                      fontWeight: active ? 700 : 600,
                      cursor: 'pointer',
                    }}
                  >
                    🟢 {preset.locality} ({preset.city})
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Search any city, town, locality, or pincode across India…"
                  value={localitySearchQuery}
                  onChange={(e) => setLocalitySearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    fontSize: '13.5px',
                  }}
                />
                {localityResults.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 20,
                      marginTop: '4px',
                      backgroundColor: 'var(--sx-surface)',
                      border: '1px solid var(--sx-border)',
                      borderRadius: '10px',
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                      maxHeight: '220px',
                      overflowY: 'auto',
                    }}
                  >
                    {localityResults.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectGazetteerLocality(loc)}
                        style={{
                          display: 'block',
                          width: '100%',
                          padding: '9px 12px',
                          textAlign: 'left',
                          border: 'none',
                          borderBottom: '1px solid var(--sx-border-subtle)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '13px',
                          cursor: 'pointer',
                        }}
                      >
                        <strong>{loc.name}</strong> · {loc.district}, {loc.state}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleUseBrowserGps}
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #C4B5FD',
                  backgroundColor: '#F3EFFF',
                  color: '#5B3FC0',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                📍 Use My GPS
              </button>
            </div>
          </div>

          {/* Manual Lat/Lng Inputs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div>
              <label
                htmlFor="pin-lat-input"
                style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}
              >
                Latitude (WGS84)
              </label>
              <input
                id="pin-lat-input"
                type="number"
                step="0.000001"
                min={-90}
                max={90}
                value={pinPoint.lat}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= -90 && n <= 90) {
                    setPinPoint((prev) => ({ ...prev, lat: n }));
                    setAnchorLocation((prev) => ({ ...prev, lat: n }));
                    setMapCenter((prev) => ({ ...prev, lat: n }));
                    setPinClampNotice(null);
                  }
                }}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  fontSize: '13.5px',
                }}
              />
            </div>
            <div>
              <label
                htmlFor="pin-lng-input"
                style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}
              >
                Longitude (WGS84)
              </label>
              <input
                id="pin-lng-input"
                type="number"
                step="0.000001"
                min={-180}
                max={180}
                value={pinPoint.lng}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= -180 && n <= 180) {
                    setPinPoint((prev) => ({ ...prev, lng: n }));
                    setAnchorLocation((prev) => ({ ...prev, lng: n }));
                    setMapCenter((prev) => ({ ...prev, lng: n }));
                    setPinClampNotice(null);
                  }
                }}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  fontSize: '13.5px',
                }}
              />
            </div>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                fontSize: '12.5px',
              }}
            >
              <div style={{ color: 'var(--sx-ink-muted)' }}>Active Area</div>
              <div style={{ fontWeight: 700, color: 'var(--sx-ink)' }}>{selectedLocalityLabel}</div>
            </div>
          </div>

          {/* Interactive Pin & Real Estate Plot Polygon Boundary Drawer */}
          <div
            style={{
              border: '1px solid var(--sx-border)',
              borderRadius: '14px',
              padding: '14px',
              backgroundColor: 'var(--sx-surface-subtle)',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '10px',
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setCanvasTool('PIN')}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border:
                      canvasTool === 'PIN'
                        ? `2px solid ${activeTheme.accent}`
                        : '1px solid var(--sx-border)',
                    backgroundColor: canvasTool === 'PIN' ? activeTheme.softBg : 'var(--sx-surface)',
                    color: canvasTool === 'PIN' ? activeTheme.accent : 'var(--sx-ink-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  📍 Click-to-Place Pin
                </button>

                {isRealEstate && (
                  <button
                    type="button"
                    onClick={() => setCanvasTool('POLYGON')}
                    style={{
                      padding: '7px 13px',
                      borderRadius: '8px',
                      border:
                        canvasTool === 'POLYGON'
                          ? '2px solid #047857'
                          : '1px solid var(--sx-border)',
                      backgroundColor: canvasTool === 'POLYGON' ? '#ECFDF5' : 'var(--sx-surface)',
                      color: canvasTool === 'POLYGON' ? '#047857' : 'var(--sx-ink-secondary)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    📐 Draw Plot Boundary Polygon ({boundaryVertices.length} pts)
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  aria-label="Zoom out map"
                  onClick={() => setMapZoom((z) => Math.max(11, z - 1))}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  − Zoom
                </button>
                <span style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--sx-ink-secondary)' }}>
                  z{mapZoom}
                </span>
                <button
                  type="button"
                  aria-label="Zoom in map"
                  onClick={() => setMapZoom((z) => Math.min(18, z + 1))}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Zoom
                </button>

                {!isRealEstate && pinOffsetMeters > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPinPoint(anchorLocation);
                      setPinClampNotice(null);
                    }}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '6px',
                      border: '1px solid #C4B5FD',
                      backgroundColor: '#F3EFFF',
                      color: '#5B3FC0',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Reset to Anchor
                  </button>
                )}

                {isRealEstate && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const d = 0.00035;
                        setBoundaryVertices([
                          { lat: Number((pinPoint.lat - d).toFixed(6)), lng: Number((pinPoint.lng - d).toFixed(6)) },
                          { lat: Number((pinPoint.lat - d).toFixed(6)), lng: Number((pinPoint.lng + d).toFixed(6)) },
                          { lat: Number((pinPoint.lat + d).toFixed(6)), lng: Number((pinPoint.lng + d).toFixed(6)) },
                          { lat: Number((pinPoint.lat + d).toFixed(6)), lng: Number((pinPoint.lng - d).toFixed(6)) },
                        ]);
                      }}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid #6EE7B7',
                        backgroundColor: '#ECFDF5',
                        color: '#065F46',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Auto-Rect Around Pin
                    </button>
                    <button
                      type="button"
                      disabled={boundaryVertices.length === 0}
                      onClick={() => setBoundaryVertices((prev) => prev.slice(0, -1))}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface)',
                        color: 'var(--sx-ink-secondary)',
                        fontSize: '12px',
                        cursor: boundaryVertices.length === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Undo Vertex
                    </button>
                    <button
                      type="button"
                      disabled={boundaryVertices.length === 0}
                      onClick={() => setBoundaryVertices([])}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid #FCA5A5',
                        backgroundColor: '#FEF2F2',
                        color: '#991B1B',
                        fontSize: '12px',
                        cursor: boundaryVertices.length === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Clear Boundary
                    </button>
                  </>
                )}
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <svg
                role="application"
                aria-label="Interactive OpenStreetMap pin and plot boundary canvas"
                viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
                onClick={handleCanvasClick}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '360px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-border-subtle)',
                  cursor: 'crosshair',
                  display: 'block',
                  userSelect: 'none',
                }}
              >
                {/* Real OpenStreetMap slippy map tiles */}
                {mapProjection.tiles.map((tile) => (
                  <image
                    key={tile.key}
                    href={tile.url}
                    x={tile.x}
                    y={tile.y}
                    width={OSM_TILE_SIZE}
                    height={OSM_TILE_SIZE}
                  />
                ))}

                {/* Privacy radius circle (3 km / 1 km for non-real-estate, <= 600m for real-estate APPROXIMATE) */}
                {(!isRealEstate && privacyRadiusM > 0) ||
                (isRealEstate && locationPrecision === 'APPROXIMATE') ? (
                  <circle
                    cx={isRealEstate ? pinCanvasCoords.x : anchorCanvasCoords.x}
                    cy={isRealEstate ? pinCanvasCoords.y : anchorCanvasCoords.y}
                    r={Math.max(
                      18,
                      Math.min(
                        240,
                        (isRealEstate ? 400 : privacyRadiusM) / mapProjection.metersPerPx,
                      ),
                    )}
                    fill="rgba(116, 89, 217, 0.14)"
                    stroke="#7459D9"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                ) : null}

                {/* Anchor marker when non-real-estate pin is shifted */}
                {!isRealEstate && privacyRadiusM > 0 && (
                  <g>
                    <circle
                      cx={anchorCanvasCoords.x}
                      cy={anchorCanvasCoords.y}
                      r={5}
                      fill="#475569"
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                  </g>
                )}

                {/* Real Estate Plot Boundary Polygon */}
                {isRealEstate && boundaryVertices.length >= 2 && (
                  <polygon
                    points={boundaryVertices
                      .map((v) => {
                        const c = geoToCanvas(v);
                        return `${c.x},${c.y}`;
                      })
                      .join(' ')}
                    fill="rgba(4, 120, 87, 0.26)"
                    stroke="#047857"
                    strokeWidth={2.8}
                  />
                )}

                {isRealEstate &&
                  boundaryVertices.map((v, idx) => {
                    const c = geoToCanvas(v);
                    return (
                      <g key={`vertex-${idx}-${v.lat}-${v.lng}`}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={5.5}
                          fill="#047857"
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                        <text
                          x={c.x + 8}
                          y={c.y - 6}
                          fontSize="11"
                          fontWeight="800"
                          fill="#064E3B"
                          stroke="#FFFFFF"
                          strokeWidth={2.5}
                          paintOrder="stroke"
                        >
                          V{idx + 1}
                        </text>
                      </g>
                    );
                  })}

                {/* Active Pin Marker */}
                <circle
                  cx={pinCanvasCoords.x}
                  cy={pinCanvasCoords.y}
                  r={8}
                  fill={activeTheme.accent}
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
                <text
                  x={pinCanvasCoords.x + 12}
                  y={pinCanvasCoords.y + 4}
                  fontSize="12"
                  fontWeight="800"
                  fill="#0F172A"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  Pin ({pinPoint.lat.toFixed(4)}, {pinPoint.lng.toFixed(4)})
                </text>
              </svg>
              <span
                style={{
                  position: 'absolute',
                  right: '8px',
                  bottom: '8px',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(255, 255, 255, 0.88)',
                  color: 'var(--sx-ink-secondary)',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  pointerEvents: 'none',
                }}
              >
                © OpenStreetMap contributors
              </span>
            </div>

            <div
              style={{
                marginTop: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '12px',
                color: 'var(--sx-ink-secondary)',
              }}
            >
              <span>
                {canvasTool === 'POLYGON' && isRealEstate
                  ? 'Click 3+ corners directly on the OpenStreetMap tiles to trace a closed CCW GeoJSON Polygon around your plot.'
                  : !isRealEstate && privacyRadiusM > 0
                    ? `Click anywhere within the dashed circle to shift your public pin (Offset: ${pinOffsetMeters}m / ${privacyRadiusM >= 1000 ? `${privacyRadiusM / 1000} km` : `${privacyRadiusM}m`}).`
                    : 'Click anywhere on the map to place your exact listing pin.'}
              </span>
              {isRealEstate && closedPlotPolygon && (
                <strong style={{ color: '#047857' }}>
                  ✓ Valid Closed CCW Polygon ({boundaryVertices.length} vertices · ~
                  {plotAreaEstimate.cents} cents / {plotAreaEstimate.sqFt.toLocaleString('en-IN')}{' '}
                  sq.ft)
                </strong>
              )}
            </div>
            {pinClampNotice && (
              <div
                role="status"
                style={{
                  marginTop: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#5B3FC0',
                }}
              >
                🛡️ {pinClampNotice}
              </div>
            )}
          </div>

          {/* Location Privacy Selector */}
          <div style={{ marginBottom: '24px' }}>
            <div
              style={{
                fontSize: '13.5px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                marginBottom: '8px',
              }}
            >
              {isRealEstate
                ? 'Public Property Location Precision'
                : 'Privacy Location Shift (Up to 3 km)'}
            </div>

            {isRealEstate ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '12px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setLocationPrecision('APPROXIMATE')}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    textAlign: 'left',
                    border:
                      locationPrecision === 'APPROXIMATE'
                        ? '2px solid #7459D9'
                        : '1px solid var(--sx-border)',
                    backgroundColor:
                      locationPrecision === 'APPROXIMATE' ? '#F3EFFF' : 'var(--sx-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#5B3FC0' }}>
                    🛡️ APPROXIMATE (≤ 600m Property Neighbourhood Circle)
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', marginTop: '4px' }}>
                    Recommended for occupied homes. Public buyers only see a fuzzed
                    neighbourhood circle until you confirm a visit.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setLocationPrecision('EXACT')}
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    textAlign: 'left',
                    border:
                      locationPrecision === 'EXACT'
                        ? '2px solid #047857'
                        : '1px solid var(--sx-border)',
                    backgroundColor: locationPrecision === 'EXACT' ? '#ECFDF5' : 'var(--sx-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#047857' }}>
                    📍 EXACT (Plot Pin &amp; Polygon Boundary)
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', marginTop: '4px' }}>
                    Best for land plots, commercial spaces, and storefronts where buyers inspect
                    exact road frontage and plot boundaries on the map.
                  </div>
                </button>
              </div>
            ) : (
              <div
                data-testid="privacy-location-shift-selector"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '12px',
                }}
              >
                {(
                  [
                    {
                      radiusM: 0,
                      precision: 'EXACT' as const,
                      zoom: 16,
                      title: '📍 Exact Location',
                      subtitle: '0m shift — best for storefronts or public pickup points.',
                      accent: '#047857',
                      softBg: '#ECFDF5',
                    },
                    {
                      radiusM: 1000,
                      precision: 'APPROXIMATE' as const,
                      zoom: 14,
                      title: '🛡️ Within 1 km',
                      subtitle: 'Shift pin up to 1 km from your anchor to protect home privacy.',
                      accent: '#5B3FC0',
                      softBg: '#F3EFFF',
                    },
                    {
                      radiusM: 3000,
                      precision: 'APPROXIMATE' as const,
                      zoom: 12,
                      title: '🛡️ Within 3 km',
                      subtitle: 'Maximum privacy — shift pin up to 3 km within your locality.',
                      accent: '#4338CA',
                      softBg: '#EEF2FF',
                    },
                  ] as const
                ).map((opt) => {
                  const active = privacyRadiusM === opt.radiusM;
                  return (
                    <button
                      key={opt.radiusM}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setPrivacyRadiusM(opt.radiusM);
                        setLocationPrecision(opt.precision);
                        setMapZoom(opt.zoom);
                        if (opt.radiusM === 0) {
                          setPinPoint(anchorLocation);
                          setPinClampNotice(null);
                        } else {
                          const clamped = clampPointWithinMeters(
                            anchorLocation,
                            pinPoint,
                            opt.radiusM,
                          );
                          setPinPoint(clamped.point);
                          setPinClampNotice(
                            clamped.clamped
                              ? `Pin adjusted to stay within ${opt.radiusM / 1000} km of your anchor.`
                              : null,
                          );
                        }
                      }}
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        textAlign: 'left',
                        border: active
                          ? `2px solid ${opt.accent}`
                          : '1px solid var(--sx-border)',
                        backgroundColor: active ? opt.softBg : 'var(--sx-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: '14px', fontWeight: 800, color: opt.accent }}>
                        {opt.title}
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', marginTop: '4px' }}>
                        {opt.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <button
              type="button"
              disabled={publishing}
              onClick={() => setStep(3)}
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink-secondary)',
                fontSize: '14px',
                fontWeight: 600,
                cursor: publishing ? 'not-allowed' : 'pointer',
              }}
            >
              ← Back to Details
            </button>

            <button
              type="button"
              disabled={publishing}
              onClick={() => void handleCreateAndPublish()}
              style={{
                padding: '13px 26px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: publishing ? 'var(--sx-ink-muted)' : '#7459D9',
                color: 'var(--sx-surface)',
                fontSize: '15px',
                fontWeight: 800,
                cursor: publishing ? 'not-allowed' : 'pointer',
              }}
            >
              {publishing ? 'Publishing Listing…' : '🚀 Publish Listing Now'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
