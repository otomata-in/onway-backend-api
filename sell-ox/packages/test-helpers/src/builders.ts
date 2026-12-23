import { createHash, createHmac } from 'node:crypto';
import {
  BRAND_CONSTANTS,
  LISTING_VALIDITY,
  LOCATION_FUZZING,
  TTLS,
} from '@sellox/config';
import {
  type AgentActionKind,
  AgentActionKindSchema,
  type AgentActionStatus,
  AgentActionStatusSchema,
  type AlertFrequency,
  AlertFrequencySchema,
  type ApiTokenKind,
  type BoostPlan,
  type ConversationStatus,
  ConversationStatusSchema,
  type DealStage,
  DealStageSchema,
  type GeoPoint,
  type GeoPolygon,
  GeoPolygonSchema,
  type GeoPositionTuple,
  InrAmountSchema,
  type ItemCondition,
  ItemConditionSchema,
  type Language,
  LanguageSchema,
  type ListingStatus,
  ListingStatusSchema,
  type ListingType,
  ListingTypeSchema,
  type LocationPrecision,
  LocationPrecisionSchema,
  type McpScope,
  McpScopeSchema,
  type MvpCategoryKey,
  MvpCategoryKeySchema,
  type MvpModeKey,
  MvpModeKeySchema,
  type OfferStatus,
  OfferStatusSchema,
  type PriceVerdict,
  PriceVerdictSchema,
  type QuotaTier,
  QuotaTierSchema,
  type UserRole,
  UserRoleSchema,
  type UserStatus,
  UserStatusSchema,
  type VerificationType,
  type VisitStatus,
  VisitStatusSchema,
} from '@sellox/contracts';

// ============================================================================
// Canonical Test Constants & Kerala Launch Corridor Coordinates (12 §3.4)
// ============================================================================

/** Canonical Kerala unit conversions (`03 §4.3`, `12 §5.1 SP-02`). */
export const SQM_PER_CENT = 40.468564224;
export const SQFT_PER_CENT = 435.6;

/** Mean WGS84 spherical Earth radius in metres. */
const EARTH_MEAN_RADIUS_M = 6_371_008.8;

/** Deterministic base UTC timestamp (`2026-12-13T10:00:00.000Z` = `15:30:00 IST`). */
export const DEFAULT_TEST_EPOCH = Object.freeze(
  new Date('2026-12-13T10:00:00.000Z'),
);

/** Deterministic 32+ char test HMAC secret for `publicLocation` coordinate fuzzing (`00 D-26`). */
export const DEFAULT_TEST_FUZZ_SECRET =
  'sellox-deterministic-test-location-fuzz-secret-32b';

export const TEST_COORDS = Object.freeze({
  /** Technopark Phase 1 — canonical guest default map center (`00 D-12`). */
  TECHNOPARK: Object.freeze({ lat: 8.5581, lng: 76.8816 } satisfies GeoPoint),
  /** Kazhakkoottam Jn (~1.45 km NW of Technopark). */
  KAZHAKKOOTTAM: Object.freeze({ lat: 8.5681, lng: 76.8731 } satisfies GeoPoint),
  /** Kulathoor (~1.23 km S of Technopark). */
  KULATHOOR: Object.freeze({ lat: 8.5472, lng: 76.8837 } satisfies GeoPoint),
  /** Sreekaryam (~3.55 km SE of Technopark). */
  SREEKARYAM: Object.freeze({ lat: 8.5458, lng: 76.9114 } satisfies GeoPoint),
  /** Attingal, Thiruvananthapuram district (in-boundary Phase 1 point, `SP-06`). */
  ATTINGAL_TVM: Object.freeze({ lat: 8.696, lng: 76.8152 } satisfies GeoPoint),
  /** Kakkanad Infopark, Kochi (out-of-boundary Phase 1 publish test point, `J-07` / `SP-06`). */
  KOCHI_KAKKANAD: Object.freeze({ lat: 10.0099, lng: 76.3616 } satisfies GeoPoint),
});

// ============================================================================
// Deterministic Sequence Counter (Zero `Math.random()` / `Date.now()`)
// ============================================================================

let builderSequence = 1;

/**
 * Resets the deterministic builder counter (call in `beforeEach` for reproducible snapshots).
 */
export function resetBuilderSequence(startAt = 1): void {
  if (!Number.isInteger(startAt) || startAt < 1) {
    throw new RangeError('Builder sequence startAt must be a positive integer.');
  }
  builderSequence = startAt;
}

/**
 * Reads and increments the deterministic builder sequence counter.
 */
export function nextBuilderSequence(): number {
  const current = builderSequence;
  builderSequence += 1;
  return current;
}

function makeDeterministicUuid(entityPrefixHex: string, seq: number): string {
  const prefix = entityPrefixHex.padStart(8, '0').slice(0, 8).toLowerCase();
  const tail = seq.toString(16).padStart(12, '0').slice(-12).toLowerCase();
  return `${prefix}-0000-4000-8000-${tail}`;
}

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function makePublicListingCode(seq: number): string {
  // Deterministic 6-char Crockford Base32 suffix prefixed with `SX-`
  const digest = createHash('sha256')
    .update(`sellox-public-code:${String(seq)}`)
    .digest();
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const byteVal = digest[i] ?? 0;
    code += CROCKFORD_ALPHABET[byteVal % CROCKFORD_ALPHABET.length];
  }
  return `${BRAND_CONSTANTS.PUBLIC_CODE_PREFIX}${code}`;
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const sortedKeys = Object.keys(record).sort();
  const entries = sortedKeys.map(
    (k) => `${JSON.stringify(k)}:${canonicalJsonStringify(record[k])}`,
  );
  return `{${entries.join(',')}}`;
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 3_600_000);
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 86_400_000);
}

function deriveModeFromCategory(categoryKey: MvpCategoryKey): MvpModeKey {
  const prefix = categoryKey.split('.')[0];
  return MvpModeKeySchema.parse(prefix);
}

// ============================================================================
// Deterministic Spatial Fuzzing & GeoJSON CCW Polygon Helpers
// ============================================================================

/**
 * Computes a deterministic HMAC-SHA256 fuzzed public coordinate strictly inside
 * the canonical `250–600 m` annulus (`00 D-26`, `12 §5.1 SP-04`).
 */
export function computeDeterministicPublicLocation(
  exactLocation: GeoPoint,
  listingId: string,
  fuzzEpoch = 0,
  secret = DEFAULT_TEST_FUZZ_SECRET,
): GeoPoint {
  if (secret.length < LOCATION_FUZZING.MIN_SECRET_LENGTH) {
    throw new RangeError(
      `LOCATION_FUZZ_SECRET must be at least ${String(LOCATION_FUZZING.MIN_SECRET_LENGTH)} characters.`,
    );
  }

  const mac = createHmac('sha256', secret)
    .update(`${listingId}:${String(fuzzEpoch)}`, 'utf8')
    .digest();

  const u1 = mac.readUInt32BE(0) / 0x1_0000_0000;
  const u2 = mac.readUInt32BE(4) / 0x1_0000_0000;

  // Keep 5 m safety cushion inside [250, 600) m so 6-decimal rounding never touches boundary
  const minR = LOCATION_FUZZING.MIN_METERS + 5; // 255 m
  const maxR = LOCATION_FUZZING.MAX_METERS - 5; // 595 m
  const distanceM = Math.sqrt(u1 * (maxR * maxR - minR * minR) + minR * minR);
  const bearingRad = u2 * 2 * Math.PI;

  const angularDist = distanceM / EARTH_MEAN_RADIUS_M;
  const lat1 = (exactLocation.lat * Math.PI) / 180;
  const lng1 = (exactLocation.lng * Math.PI) / 180;

  const sinLat2 =
    Math.sin(lat1) * Math.cos(angularDist) +
    Math.cos(lat1) * Math.sin(angularDist) * Math.cos(bearingRad);
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));

  const y = Math.sin(bearingRad) * Math.sin(angularDist) * Math.cos(lat1);
  const x = Math.cos(angularDist) - Math.sin(lat1) * Math.sin(lat2);
  const lng2 = lng1 + Math.atan2(y, x);

  return {
    lat: Number(((lat2 * 180) / Math.PI).toFixed(6)),
    lng: Number(((lng2 * 180) / Math.PI).toFixed(6)),
  };
}

/**
 * Verifies whether a closed GeoJSON `[lng, lat][]` linear ring is wound
 * Counter-Clockwise (CCW, positive planar signed area per RFC 7946 / `ST_IsPolygonCCW`).
 */
export function isRingCounterClockwise(
  ring: readonly GeoPositionTuple[],
): boolean {
  if (ring.length < 4) {
    return false;
  }
  let signedDoubleArea = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const curr = ring[i];
    const next = ring[i + 1];
    if (!curr || !next) {
      continue;
    }
    signedDoubleArea += curr[0] * next[1] - next[0] * curr[1];
  }
  return signedDoubleArea > 0;
}

/**
 * Computes approximate local geodesic area in square metres for a small WGS84 polygon
 * (accurate within `< 0.05%` for Kerala residential/commercial plots).
 */
export function computePolygonAreaSqMeters(polygon: GeoPolygon): number {
  const ring = polygon.coordinates[0];
  if (!ring || ring.length < 4) {
    return 0;
  }

  const origin = ring[0];
  if (!origin) {
    return 0;
  }

  const lat0Rad = (origin[1] * Math.PI) / 180;
  const metersPerDegLat = (Math.PI / 180) * EARTH_MEAN_RADIUS_M;
  const metersPerDegLng = metersPerDegLat * Math.cos(lat0Rad);

  let doubleArea = 0;
  for (let i = 0; i < ring.length - 1; i += 1) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    if (!p1 || !p2) {
      continue;
    }
    const x1 = (p1[0] - origin[0]) * metersPerDegLng;
    const y1 = (p1[1] - origin[1]) * metersPerDegLat;
    const x2 = (p2[0] - origin[0]) * metersPerDegLng;
    const y2 = (p2[1] - origin[1]) * metersPerDegLat;
    doubleArea += x1 * y2 - x2 * y1;
  }

  return Math.abs(doubleArea) / 2;
}

export interface PlotPolygonOptions {
  readonly center?: GeoPoint;
  /** Target area in Kerala cents (`1 cent = 40.468564224 m²`, default: `5.0`). */
  readonly cents?: number;
  /** Width-to-depth aspect ratio (default: `1.25`). */
  readonly aspectRatio?: number;
}

/**
 * Builds a valid, closed, Counter-Clockwise (CCW) rectangular GeoJSON `Polygon`
 * centered in Kazhakkoottam (`8.5681, 76.8731`) matching `cents * 40.468564224 m²`.
 */
export function makeKazhakkoottamPlotPolygon(
  options: PlotPolygonOptions = {},
): GeoPolygon {
  const center = options.center ?? TEST_COORDS.KAZHAKKOOTTAM;
  const cents = options.cents ?? 5.0;
  const aspectRatio = options.aspectRatio ?? 1.25;

  if (!Number.isFinite(cents) || cents <= 0) {
    throw new RangeError(`Plot area in cents must be positive (received ${String(cents)}).`);
  }
  if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) {
    throw new RangeError('Plot aspectRatio must be positive.');
  }

  const areaSqm = cents * SQM_PER_CENT;
  const widthMeters = Math.sqrt(areaSqm * aspectRatio);
  const heightMeters = areaSqm / widthMeters;

  const metersPerDegLat = (Math.PI / 180) * EARTH_MEAN_RADIUS_M;
  const metersPerDegLng =
    metersPerDegLat * Math.cos((center.lat * Math.PI) / 180);

  const halfDLng = widthMeters / 2 / metersPerDegLng;
  const halfDLat = heightMeters / 2 / metersPerDegLat;

  const minLng = Number((center.lng - halfDLng).toFixed(7));
  const maxLng = Number((center.lng + halfDLng).toFixed(7));
  const minLat = Number((center.lat - halfDLat).toFixed(7));
  const maxLat = Number((center.lat + halfDLat).toFixed(7));

  // Counter-Clockwise (CCW) exterior ring: SW -> SE -> NE -> NW -> SW
  const ccwRing: GeoPositionTuple[] = [
    [minLng, minLat],
    [maxLng, minLat],
    [maxLng, maxLat],
    [minLng, maxLat],
    [minLng, minLat],
  ];

  return GeoPolygonSchema.parse({
    type: 'Polygon',
    coordinates: [ccwRing],
  });
}

// ============================================================================
// 1. User Builder & Public Seller Projection
// ============================================================================

export interface QuietHoursPrefs {
  readonly enabled: boolean;
  readonly startIst: string;
  readonly endIst: string;
}

export interface UserFixture {
  readonly id: string;
  readonly phoneE164: string | null;
  readonly email: string | null;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly role: UserRole;
  readonly status: UserStatus;
  readonly language: Language;
  readonly quotaTier: QuotaTier;
  readonly ratingAvg: number;
  readonly ratingCount: number;
  readonly trustScore: number;
  readonly verifiedBadges: readonly VerificationType[];
  readonly quietHours: QuietHoursPrefs;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export interface MakeUserOverrides {
  readonly id?: string;
  readonly phoneE164?: string | null;
  readonly email?: string | null;
  readonly displayName?: string;
  readonly avatarUrl?: string | null;
  readonly role?: UserRole;
  readonly status?: UserStatus;
  readonly language?: Language;
  readonly quotaTier?: QuotaTier;
  readonly ratingAvg?: number;
  readonly ratingCount?: number;
  readonly trustScore?: number;
  readonly verifiedBadges?: readonly VerificationType[];
  readonly quietHours?: QuietHoursPrefs;
  readonly version?: number;
  readonly now?: Date;
  readonly deletedAt?: Date | null;
}

export interface SellerPublicDtoFixture {
  readonly id: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly ratingAvg: number;
  readonly ratingCount: number;
  readonly verifiedBadges: readonly VerificationType[];
  readonly memberSince: string;
}

export function makeUser(overrides: MakeUserOverrides = {}): UserFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const paddedPhoneSuffix = String(10_000 + (seq % 90_000)).padStart(5, '0');

  const role = UserRoleSchema.parse(overrides.role ?? 'USER');
  const status = UserStatusSchema.parse(overrides.status ?? 'ACTIVE');
  const language = LanguageSchema.parse(overrides.language ?? 'en');
  const quotaTier = QuotaTierSchema.parse(overrides.quotaTier ?? 'FREE');

  return {
    id: overrides.id ?? makeDeterministicUuid('10000000', seq),
    phoneE164:
      overrides.phoneE164 !== undefined
        ? overrides.phoneE164
        : `+9198765${paddedPhoneSuffix}`,
    email:
      overrides.email !== undefined
        ? overrides.email
        : `user${String(seq)}@test.onwaymarket.in`,
    displayName: overrides.displayName ?? `Kerala User ${String(seq)}`,
    avatarUrl: overrides.avatarUrl ?? null,
    role,
    status,
    language,
    quotaTier,
    ratingAvg: overrides.ratingAvg ?? 4.8,
    ratingCount: overrides.ratingCount ?? 5,
    trustScore: overrides.trustScore ?? 70,
    verifiedBadges: overrides.verifiedBadges ?? ['PHONE'],
    quietHours: overrides.quietHours ?? {
      enabled: true,
      startIst: '22:00',
      endIst: '07:00',
    },
    version: overrides.version ?? 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: overrides.deletedAt ?? null,
  };
}

/**
 * Projects a `UserFixture` into a safe public seller summary with zero PII (`phoneE164`, `email`).
 */
export function toSellerPublicDto(user: UserFixture): SellerPublicDtoFixture {
  return {
    id: user.id,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    verifiedBadges: [...user.verifiedBadges],
    memberSince: user.createdAt.toISOString(),
  };
}

// ============================================================================
// 2. Listing & Real-Estate Plot Builders + Public Card Projection
// ============================================================================

export interface ListingFixture {
  readonly id: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly modeKey: MvpModeKey;
  readonly categoryKey: MvpCategoryKey;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly localityKey: string;
  readonly localityNameEn: string;
  readonly localityNameMl: string;
  readonly locationPrecision: LocationPrecision;
  /** Private exact seller coordinates — NEVER serialize in public DTOs (`00 D-26`). */
  readonly exactLocation: GeoPoint;
  /** Public coordinates (deterministic `250–600 m` offset when `APPROXIMATE`, exact when `EXACT`). */
  readonly publicLocation: GeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly fuzzEpoch: number;
  readonly boundary: GeoPolygon | null;
  readonly boundaryAreaCent: number | null;
  readonly priceVerdict: PriceVerdict;
  readonly boostedUntil: Date | null;
  readonly boostPlan: BoostPlan | null;
  readonly version: number;
  readonly publishedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeListingOverrides {
  readonly id?: string;
  readonly publicCode?: string;
  readonly sellerId?: string;
  readonly categoryKey?: MvpCategoryKey;
  readonly modeKey?: MvpModeKey;
  readonly listingType?: ListingType;
  readonly status?: ListingStatus;
  readonly title?: string;
  readonly description?: string;
  readonly priceInr?: number;
  readonly negotiable?: boolean;
  readonly condition?: ItemCondition | null;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly localityKey?: string;
  readonly localityNameEn?: string;
  readonly localityNameMl?: string;
  readonly locationPrecision?: LocationPrecision;
  readonly exactLocation?: GeoPoint;
  readonly publicLocation?: GeoPoint;
  readonly fuzzEpoch?: number;
  readonly boundary?: GeoPolygon | null;
  readonly boundaryAreaCent?: number | null;
  readonly priceVerdict?: PriceVerdict;
  readonly boostedUntil?: Date | null;
  readonly boostPlan?: BoostPlan | null;
  readonly version?: number;
  readonly now?: Date;
  readonly expiresAt?: Date | null;
}

export interface PublicListingCardDtoFixture {
  readonly id: string;
  readonly publicCode: string;
  readonly modeKey: MvpModeKey;
  readonly categoryKey: MvpCategoryKey;
  readonly listingType: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly condition: ItemCondition | null;
  readonly localityKey: string;
  readonly localityNameEn: string;
  readonly localityNameMl: string;
  readonly locationPrecision: LocationPrecision;
  readonly publicLocation: GeoPoint;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly boundary: GeoPolygon | null;
  readonly boundaryAreaCent: number | null;
  readonly priceVerdict: PriceVerdict;
  readonly isPromoted: boolean;
  readonly publishedAt: string | null;
  readonly seller: SellerPublicDtoFixture;
}

export function makeListing(
  overrides: MakeListingOverrides = {},
): ListingFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const id = overrides.id ?? makeDeterministicUuid('20000000', seq);
  const sellerId = overrides.sellerId ?? makeDeterministicUuid('10000000', seq);

  const categoryKey = MvpCategoryKeySchema.parse(
    overrides.categoryKey ?? 'gadgets.mobile',
  );
  const derivedMode = deriveModeFromCategory(categoryKey);
  const modeKey = MvpModeKeySchema.parse(overrides.modeKey ?? derivedMode);
  const isRealEstate = categoryKey.startsWith('real_estate.');

  const listingType = ListingTypeSchema.parse(overrides.listingType ?? 'SALE');
  const status = ListingStatusSchema.parse(overrides.status ?? 'ACTIVE');

  const rawPrice =
    overrides.priceInr ?? (listingType === 'GIVEAWAY' ? 0 : 75_000);
  const priceInr = InrAmountSchema.parse(rawPrice);
  if (listingType === 'GIVEAWAY' && priceInr !== 0) {
    throw new RangeError('GIVEAWAY listings must have priceInr === 0 (00 D-21).');
  }

  let condition: ItemCondition | null;
  if (isRealEstate) {
    if (overrides.condition !== undefined && overrides.condition !== null) {
      throw new RangeError(
        `condition MUST be null for all real_estate.* listings (received "${overrides.condition}").`,
      );
    }
    condition = null;
  } else {
    condition =
      overrides.condition === null
        ? null
        : ItemConditionSchema.parse(overrides.condition ?? 'LIKE_NEW');
  }

  const locationPrecision = LocationPrecisionSchema.parse(
    overrides.locationPrecision ?? 'APPROXIMATE',
  );
  const exactLocation: GeoPoint = overrides.exactLocation ?? {
    ...TEST_COORDS.TECHNOPARK,
  };
  const fuzzEpoch = overrides.fuzzEpoch ?? 0;
  const publicLocation: GeoPoint =
    overrides.publicLocation ??
    (locationPrecision === 'EXACT'
      ? { ...exactLocation }
      : computeDeterministicPublicLocation(exactLocation, id, fuzzEpoch));

  const boundary = overrides.boundary
    ? GeoPolygonSchema.parse(overrides.boundary)
    : null;
  const validityDays = isRealEstate
    ? LISTING_VALIDITY.REAL_ESTATE_DAYS
    : LISTING_VALIDITY.DEFAULT_DAYS;

  const publishedAt = status === 'DRAFT' ? null : now;
  const expiresAt =
    overrides.expiresAt !== undefined
      ? overrides.expiresAt
      : status === 'DRAFT'
        ? null
        : addDays(now, validityDays);

  return {
    id,
    publicCode: overrides.publicCode ?? makePublicListingCode(seq),
    sellerId,
    modeKey,
    categoryKey,
    listingType,
    status,
    title:
      overrides.title ?? `iPhone 15 Pro 256GB Natural Titanium #${String(seq)}`,
    description:
      overrides.description ??
      'Single-owner Kerala unit near Technopark with original box and invoice.',
    priceInr,
    negotiable: overrides.negotiable ?? true,
    condition,
    attributes: overrides.attributes ?? {
      brand: 'Apple',
      model: 'iPhone 15 Pro',
      storage_gb: 256,
      ram_gb: 8,
      warranty_remaining: false,
    },
    localityKey: overrides.localityKey ?? 'kazhakkoottam',
    localityNameEn: overrides.localityNameEn ?? 'Kazhakkoottam',
    localityNameMl: overrides.localityNameMl ?? 'കഴക്കൂട്ടം',
    locationPrecision,
    exactLocation,
    publicLocation,
    publicLat: publicLocation.lat,
    publicLng: publicLocation.lng,
    fuzzEpoch,
    boundary,
    boundaryAreaCent: overrides.boundaryAreaCent ?? null,
    priceVerdict: PriceVerdictSchema.parse(overrides.priceVerdict ?? 'FAIR'),
    boostedUntil: overrides.boostedUntil ?? null,
    boostPlan: overrides.boostPlan ?? null,
    version: overrides.version ?? 1,
    publishedAt,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Projects a `ListingFixture` into a public discovery card DTO strictly respecting
 * Sell-Ox privacy rules: omits `exactLocation`, omits seller `phoneE164`/`email`,
 * and suppresses `boundary` when `locationPrecision === 'APPROXIMATE'` (`SP-05`).
 */
export function toPublicListingCardDto(
  listing: ListingFixture,
  seller?: UserFixture,
): PublicListingCardDtoFixture {
  const effectiveSeller =
    seller ??
    makeUser({
      id: listing.sellerId,
      now: listing.createdAt,
    });

  return {
    id: listing.id,
    publicCode: listing.publicCode,
    modeKey: listing.modeKey,
    categoryKey: listing.categoryKey,
    listingType: listing.listingType,
    status: listing.status,
    title: listing.title,
    priceInr: listing.priceInr,
    negotiable: listing.negotiable,
    condition: listing.condition,
    localityKey: listing.localityKey,
    localityNameEn: listing.localityNameEn,
    localityNameMl: listing.localityNameMl,
    locationPrecision: listing.locationPrecision,
    publicLocation: { ...listing.publicLocation },
    publicLat: listing.publicLat,
    publicLng: listing.publicLng,
    boundary:
      listing.locationPrecision === 'EXACT' && listing.boundary
        ? listing.boundary
        : null,
    boundaryAreaCent: listing.boundaryAreaCent,
    priceVerdict: listing.priceVerdict,
    isPromoted:
      listing.boostedUntil !== null &&
      listing.boostedUntil.getTime() > listing.createdAt.getTime(),
    publishedAt: listing.publishedAt ? listing.publishedAt.toISOString() : null,
    seller: toSellerPublicDto(effectiveSeller),
  };
}

export interface MakeRealEstatePlotOverrides {
  readonly id?: string;
  readonly publicCode?: string;
  readonly sellerId?: string;
  readonly categoryKey?: Extract<
    MvpCategoryKey,
    | 'real_estate.land'
    | 'real_estate.house'
    | 'real_estate.villa'
    | 'real_estate.commercial_space'
  >;
  /** Plot size in Kerala cents (`1 cent = 40.468564224 m²`, default `5.0`). */
  readonly cents?: number;
  /** Center point in Kazhakkoottam (`8.5681, 76.8731` default). */
  readonly center?: GeoPoint;
  /** Alias matching `12 §3.4` (`default: 'EXACT'` for plot polygons). */
  readonly precision?: LocationPrecision;
  readonly locationPrecision?: LocationPrecision;
  readonly polygonGeoJson?: GeoPolygon;
  readonly priceInr?: number;
  readonly status?: ListingStatus;
  readonly title?: string;
  readonly description?: string;
  readonly attributes?: Readonly<Record<string, unknown>>;
  readonly now?: Date;
}

/**
 * Deterministic `real_estate.land` plot builder in Kazhakkoottam (`8.5681, 76.8731`)
 * with a valid closed Counter-Clockwise (CCW) GeoJSON `Polygon` (`12 §3.4`, `SP-01`, `SP-02`).
 */
export function makeRealEstatePlot(
  overrides: MakeRealEstatePlotOverrides = {},
): ListingFixture {
  const seq = nextBuilderSequence();
  const id = overrides.id ?? makeDeterministicUuid('30000000', seq);
  const cents = overrides.cents ?? 5.0;
  const center = overrides.center ?? TEST_COORDS.KAZHAKKOOTTAM;
  const precision =
    overrides.locationPrecision ?? overrides.precision ?? 'EXACT';

  const polygon =
    overrides.polygonGeoJson !== undefined
      ? GeoPolygonSchema.parse(overrides.polygonGeoJson)
      : makeKazhakkoottamPlotPolygon({ center, cents });

  const computedCents =
    overrides.polygonGeoJson !== undefined
      ? Number((computePolygonAreaSqMeters(polygon) / SQM_PER_CENT).toFixed(2))
      : Number(cents.toFixed(2));

  return makeListing({
    id,
    publicCode: overrides.publicCode ?? makePublicListingCode(10_000 + seq),
    sellerId: overrides.sellerId ?? makeDeterministicUuid('10000000', seq),
    modeKey: 'real_estate',
    categoryKey: overrides.categoryKey ?? 'real_estate.land',
    listingType: 'SALE',
    status: overrides.status ?? 'ACTIVE',
    title:
      overrides.title ??
      `${String(computedCents)} Cent Residential Plot near Kazhakkoottam Jn #${String(seq)}`,
    description:
      overrides.description ??
      'Dry square residential plot with 16ft tarred road frontage, 1.5 km from Technopark.',
    priceInr: overrides.priceInr ?? 4_000_000,
    condition: null,
    locationPrecision: precision,
    exactLocation: { ...center },
    boundary: polygon,
    boundaryAreaCent: computedCents,
    localityKey: 'kazhakkoottam',
    localityNameEn: 'Kazhakkoottam',
    localityNameMl: 'കഴക്കൂട്ടം',
    attributes: overrides.attributes ?? {
      area_value: computedCents,
      area_unit: 'cents',
      area_sqft_normalized: Number((computedCents * SQFT_PER_CENT).toFixed(2)),
      road_access: true,
      road_width_ft: 16,
      plot_facing: 'EAST',
    },
    now: overrides.now,
  });
}

// ============================================================================
// 3. Conversation, Offer & Visit Builders
// ============================================================================

export interface ConversationFixture {
  readonly id: string;
  readonly listingId: string;
  readonly buyerId: string;
  readonly sellerId: string;
  readonly status: ConversationStatus;
  readonly dealStage: DealStage;
  readonly buyerUnreadCount: number;
  readonly sellerUnreadCount: number;
  readonly buyerLastReadAt: Date | null;
  readonly sellerLastReadAt: Date | null;
  readonly buyerMuted: boolean;
  readonly sellerMuted: boolean;
  readonly exactLocationRevealedToBuyer: boolean;
  readonly lastMessageAt: Date;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeConversationOverrides {
  readonly id?: string;
  readonly listingId?: string;
  readonly buyerId?: string;
  readonly sellerId?: string;
  readonly status?: ConversationStatus;
  readonly dealStage?: DealStage;
  readonly buyerUnreadCount?: number;
  readonly sellerUnreadCount?: number;
  readonly exactLocationRevealedToBuyer?: boolean;
  readonly version?: number;
  readonly now?: Date;
}

export function makeConversation(
  overrides: MakeConversationOverrides = {},
): ConversationFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const buyerId = overrides.buyerId ?? makeDeterministicUuid('10000000', seq);
  const sellerId =
    overrides.sellerId ?? makeDeterministicUuid('10000000', seq + 1000);

  if (buyerId === sellerId) {
    throw new RangeError(
      'Conversation buyerId and sellerId must refer to distinct users.',
    );
  }

  return {
    id: overrides.id ?? makeDeterministicUuid('40000000', seq),
    listingId: overrides.listingId ?? makeDeterministicUuid('20000000', seq),
    buyerId,
    sellerId,
    status: ConversationStatusSchema.parse(overrides.status ?? 'OPEN'),
    dealStage: DealStageSchema.parse(overrides.dealStage ?? 'ENQUIRY'),
    buyerUnreadCount: overrides.buyerUnreadCount ?? 0,
    sellerUnreadCount: overrides.sellerUnreadCount ?? 0,
    buyerLastReadAt: null,
    sellerLastReadAt: null,
    buyerMuted: false,
    sellerMuted: false,
    exactLocationRevealedToBuyer:
      overrides.exactLocationRevealedToBuyer ?? false,
    lastMessageAt: now,
    version: overrides.version ?? 1,
    createdAt: now,
    updatedAt: now,
  };
}

export interface OfferFixture {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly senderId: string;
  readonly parentOfferId: string | null;
  readonly amountInr: number;
  readonly status: OfferStatus;
  readonly note: string | null;
  readonly version: number;
  readonly expiresAt: Date;
  readonly respondedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeOfferOverrides {
  readonly id?: string;
  readonly conversationId?: string;
  readonly listingId?: string;
  readonly senderId?: string;
  readonly parentOfferId?: string | null;
  readonly amountInr?: number;
  readonly status?: OfferStatus;
  readonly note?: string | null;
  readonly version?: number;
  readonly now?: Date;
  readonly expiresAt?: Date;
  readonly respondedAt?: Date | null;
}

export function makeOffer(overrides: MakeOfferOverrides = {}): OfferFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const amountInr = InrAmountSchema.parse(overrides.amountInr ?? 48_000);
  if (amountInr <= 0) {
    throw new RangeError('Offer amountInr must be strictly greater than 0 INR.');
  }

  return {
    id: overrides.id ?? makeDeterministicUuid('50000000', seq),
    conversationId:
      overrides.conversationId ?? makeDeterministicUuid('40000000', seq),
    listingId: overrides.listingId ?? makeDeterministicUuid('20000000', seq),
    senderId: overrides.senderId ?? makeDeterministicUuid('10000000', seq),
    parentOfferId: overrides.parentOfferId ?? null,
    amountInr,
    status: OfferStatusSchema.parse(overrides.status ?? 'PENDING'),
    note: overrides.note ?? null,
    version: overrides.version ?? 1,
    expiresAt: overrides.expiresAt ?? addHours(now, TTLS.OFFER_HOURS),
    respondedAt: overrides.respondedAt ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export interface VisitFixture {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string;
  readonly proposerId: string;
  readonly status: VisitStatus;
  readonly scheduledAt: Date;
  readonly safeMeetSpotId: string | null;
  readonly locationLabel: string;
  readonly meetLocation: GeoPoint;
  readonly exactLocationRevealed: boolean;
  readonly notes: string | null;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeVisitOverrides {
  readonly id?: string;
  readonly conversationId?: string;
  readonly listingId?: string;
  readonly proposerId?: string;
  readonly status?: VisitStatus;
  readonly scheduledAt?: Date;
  readonly safeMeetSpotId?: string | null;
  readonly locationLabel?: string;
  readonly meetLocation?: GeoPoint;
  readonly exactLocationRevealed?: boolean;
  readonly notes?: string | null;
  readonly version?: number;
  readonly now?: Date;
}

export function makeVisit(overrides: MakeVisitOverrides = {}): VisitFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;

  return {
    id: overrides.id ?? makeDeterministicUuid('60000000', seq),
    conversationId:
      overrides.conversationId ?? makeDeterministicUuid('40000000', seq),
    listingId: overrides.listingId ?? makeDeterministicUuid('20000000', seq),
    proposerId: overrides.proposerId ?? makeDeterministicUuid('10000000', seq),
    status: VisitStatusSchema.parse(overrides.status ?? 'PROPOSED'),
    scheduledAt: overrides.scheduledAt ?? addHours(now, 24),
    safeMeetSpotId:
      overrides.safeMeetSpotId !== undefined
        ? overrides.safeMeetSpotId
        : makeDeterministicUuid('005afee0', 1),
    locationLabel:
      overrides.locationLabel ?? 'Technopark Phase 1 Main Gate Safe-Meet Spot',
    meetLocation: overrides.meetLocation ?? { ...TEST_COORDS.TECHNOPARK },
    exactLocationRevealed: overrides.exactLocationRevealed ?? false,
    notes: overrides.notes ?? null,
    version: overrides.version ?? 1,
    createdAt: now,
    updatedAt: now,
  };
}

// ============================================================================
// 4. SavedSearch, AgentAction & PAT Token Builders
// ============================================================================

export interface SavedSearchFixture {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly modeKey: MvpModeKey;
  readonly categoryKey: MvpCategoryKey | null;
  readonly query: string | null;
  readonly filters: Readonly<Record<string, unknown>>;
  readonly center: GeoPoint | null;
  readonly radiusKm: number | null;
  readonly polygon: GeoPolygon | null;
  readonly frequency: AlertFrequency;
  readonly isEnabled: boolean;
  readonly lastNotifiedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeSavedSearchOverrides {
  readonly id?: string;
  readonly userId?: string;
  readonly name?: string;
  readonly modeKey?: MvpModeKey;
  readonly categoryKey?: MvpCategoryKey | null;
  readonly query?: string | null;
  readonly filters?: Readonly<Record<string, unknown>>;
  readonly center?: GeoPoint | null;
  readonly radiusKm?: number | null;
  readonly polygon?: GeoPolygon | null;
  readonly frequency?: AlertFrequency;
  readonly isEnabled?: boolean;
  readonly now?: Date;
}

export function makeSavedSearch(
  overrides: MakeSavedSearchOverrides = {},
): SavedSearchFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const polygon = overrides.polygon
    ? GeoPolygonSchema.parse(overrides.polygon)
    : null;

  return {
    id: overrides.id ?? makeDeterministicUuid('70000000', seq),
    userId: overrides.userId ?? makeDeterministicUuid('10000000', seq),
    name: overrides.name ?? `Kazhakkoottam Plots Alert #${String(seq)}`,
    modeKey: MvpModeKeySchema.parse(overrides.modeKey ?? 'real_estate'),
    categoryKey:
      overrides.categoryKey === null
        ? null
        : MvpCategoryKeySchema.parse(
            overrides.categoryKey ?? 'real_estate.land',
          ),
    query: overrides.query ?? null,
    filters: overrides.filters ?? { priceMax: 5_000_000 },
    center:
      overrides.center !== undefined
        ? overrides.center
        : polygon
          ? null
          : { ...TEST_COORDS.KAZHAKKOOTTAM },
    radiusKm:
      overrides.radiusKm !== undefined ? overrides.radiusKm : polygon ? null : 5,
    polygon,
    frequency: AlertFrequencySchema.parse(overrides.frequency ?? 'INSTANT'),
    isEnabled: overrides.isEnabled ?? true,
    lastNotifiedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export interface AgentActionFixture {
  readonly id: string;
  readonly userId: string;
  readonly kind: AgentActionKind;
  readonly status: AgentActionStatus;
  readonly toolName: string;
  readonly listingId: string | null;
  readonly conversationId: string | null;
  readonly mcpClientId: string | null;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly payloadDigest: string;
  readonly targetVersion: number;
  readonly errorText: string | null;
  readonly version: number;
  readonly expiresAt: Date;
  readonly decidedAt: Date | null;
  readonly executedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface MakeAgentActionOverrides {
  readonly id?: string;
  readonly userId?: string;
  readonly kind?: AgentActionKind;
  readonly status?: AgentActionStatus;
  readonly toolName?: string;
  readonly listingId?: string | null;
  readonly conversationId?: string | null;
  readonly mcpClientId?: string | null;
  readonly payload?: Readonly<Record<string, unknown>>;
  readonly payloadDigest?: string;
  readonly targetVersion?: number;
  readonly errorText?: string | null;
  readonly version?: number;
  readonly now?: Date;
  readonly expiresAt?: Date;
}

const DEFAULT_TOOL_BY_ACTION_KIND: Readonly<Record<AgentActionKind, string>> = {
  PUBLISH_LISTING: 'publish_listing',
  UPDATE_LISTING: 'update_listing',
  MARK_SOLD: 'mark_sold',
  RENEW_LISTING: 'renew_listing',
  SEND_OFFER: 'send_offer',
  ASK_QUESTION: 'ask_seller_question',
  SEND_MESSAGE: 'send_message',
};

export function makeAgentAction(
  overrides: MakeAgentActionOverrides = {},
): AgentActionFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const kind = AgentActionKindSchema.parse(overrides.kind ?? 'SEND_OFFER');
  const status = AgentActionStatusSchema.parse(overrides.status ?? 'PENDING');
  const listingId =
    overrides.listingId !== undefined
      ? overrides.listingId
      : makeDeterministicUuid('20000000', seq);

  const payload: Readonly<Record<string, unknown>> = overrides.payload ?? {
    listingId,
    amountInr: 48_000,
  };
  const payloadDigest =
    overrides.payloadDigest ?? sha256Hex(canonicalJsonStringify(payload));

  return {
    id: overrides.id ?? makeDeterministicUuid('80000000', seq),
    userId: overrides.userId ?? makeDeterministicUuid('10000000', seq),
    kind,
    status,
    toolName: overrides.toolName ?? DEFAULT_TOOL_BY_ACTION_KIND[kind],
    listingId,
    conversationId: overrides.conversationId ?? null,
    mcpClientId: overrides.mcpClientId ?? null,
    payload,
    payloadDigest,
    targetVersion: overrides.targetVersion ?? 1,
    errorText: overrides.errorText ?? null,
    version: overrides.version ?? 1,
    expiresAt:
      overrides.expiresAt ?? addHours(now, TTLS.AGENT_ACTION_HOURS),
    decidedAt: null,
    executedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export interface ApiTokenRecordFixture {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly kind: ApiTokenKind;
  readonly tokenPrefix: string;
  readonly tokenHash: string;
  readonly scopes: readonly McpScope[];
  readonly quotaTier: QuotaTier;
  readonly lastUsedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly revokedAt: Date | null;
  readonly createdAt: Date;
}

export interface PatTokenFixture {
  /** Raw `sx_pat_...` bearer token returned ONCE at creation; never stored in `record`. */
  readonly plaintextToken: string;
  /** Database-safe `ApiToken` record storing only SHA-256 `tokenHash` and masked `tokenPrefix`. */
  readonly record: ApiTokenRecordFixture;
}

export interface MakePatTokenOverrides {
  readonly id?: string;
  readonly userId?: string;
  readonly name?: string;
  readonly scopes?: readonly McpScope[];
  readonly quotaTier?: QuotaTier;
  readonly plaintextSecretSuffix?: string;
  readonly expiresAt?: Date | null;
  readonly revokedAt?: Date | null;
  readonly now?: Date;
}

export function makePatToken(
  overrides: MakePatTokenOverrides = {},
): PatTokenFixture {
  const seq = nextBuilderSequence();
  const now = overrides.now ?? DEFAULT_TEST_EPOCH;
  const id = overrides.id ?? makeDeterministicUuid('90000000', seq);
  const userId = overrides.userId ?? makeDeterministicUuid('10000000', seq);

  const scopes = (
    overrides.scopes ?? ['listings:read', 'market:read']
  ).map((scope) => McpScopeSchema.parse(scope));

  const suffix =
    overrides.plaintextSecretSuffix ??
    sha256Hex(`sellox-test-pat:${id}:${String(seq)}`).slice(0, 40);
  const plaintextToken = `sx_pat_${suffix}`;
  const tokenHash = sha256Hex(plaintextToken);
  // Safe 11-char display prefix (`sx_pat_` + first 4 hex chars)
  const tokenPrefix = `${plaintextToken.slice(0, 11)}...`;

  return {
    plaintextToken,
    record: {
      id,
      userId,
      name: overrides.name ?? `MCP Read Assistant PAT #${String(seq)}`,
      kind: 'PAT',
      tokenPrefix,
      tokenHash,
      scopes,
      quotaTier: QuotaTierSchema.parse(overrides.quotaTier ?? 'FREE'),
      lastUsedAt: null,
      expiresAt:
        overrides.expiresAt !== undefined
          ? overrides.expiresAt
          : addDays(now, 90),
      revokedAt: overrides.revokedAt ?? null,
      createdAt: now,
    },
  };
}
