/**
 * Canonical Sell-Ox Constants, Quotas, Limits, Geo Defaults & Mode Metadata.
 *
 * Source of truth:
 * - docs/00_FOUNDATION_DECISIONS.md v1.1 (§1, §3, §4.1, §8, §10, §13, §14)
 * - docs/execution/DECISIONS.md (DEC-001: REC-01 full_1440, REC-02 25/100 saved searches, REC-04 onwaymarket.in)
 *
 * Zero imports from other @sellox/* packages (leaf node of the DAG).
 */

export const BRAND_CONSTANTS = {
  CODE_ID: 'sellox',
  DISPLAY_NAME: 'Sell-Ox',
  DEEP_LINK_SCHEME: 'sellox',
  PRIMARY_DOMAIN: 'onwaymarket.in',
  ANDROID_APP_ID: 'app.sellox.android',
  IOS_BUNDLE_ID: 'app.sellox.ios',
  PUBLIC_CODE_PREFIX: 'SX-',
} as const;

export const SUPPORTED_LANGUAGES = ['en', 'ml'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

/** Canonical UTC storage / IST presentation timezone (00 D-23). */
export const DISPLAY_TIMEZONE = 'Asia/Kolkata' as const;

/** Canonical WGS84 spatial reference identifier (00 D-22). */
export const GEO_SRID = 4326 as const;

/** Canonical pgvector & Gemini embedding dimensionality (00 §6, §13). */
export const EMBEDDING_DIM = 768 as const;

/** Max 32-bit signed integer INR price (00 D-21: whole rupees only, zero paise). */
export const MAX_PRICE_INR = 2_147_483_647 as const;

/** Canonical local development ports (00 §3). */
export const LOCAL_DEV_PORTS = {
  API: 4100,
  MCP: 4200,
  ADMIN: 4300,
  POSTGRES: 5433,
  REDIS: 6380,
  MINIO_API: 9000,
  MINIO_CONSOLE: 9001,
} as const;

/**
 * Processed WebP longest-edge pixel variants (00 §10 + DEC-001 REC-01).
 * Note: full_1440 (1440px) ratified in DEC-001 REC-01.
 */
export const IMAGE_VARIANTS = {
  thumb_320: 320,
  card_720: 720,
  full_1440: 1440,
} as const;

export type ImageVariantKey = keyof typeof IMAGE_VARIANTS;

/** Media upload & processing bounds (00 D-07, 00 §14). */
export const MEDIA_LIMITS = {
  MIN_PHOTOS_PER_LISTING: 1,
  MAX_PHOTOS_PER_LISTING: 15,
  MAX_IMAGE_BYTES: 15 * 1024 * 1024, // 15 MB
  MAX_VIDEOS_PER_LISTING: 1,
  MAX_VIDEO_DURATION_SEC: 60,
  MAX_VIDEO_BYTES: 100 * 1024 * 1024, // 100 MB (Phase 2)
  FORBIDDEN_MIME_TYPES: ['image/svg+xml'] as const,
} as const;

/** Saved search caps per user tier (00 §14 + DEC-001 REC-02: 25 Free / 100 Pro). */
export const SAVED_SEARCH_LIMITS = {
  FREE: 25,
  PRO: 100,
} as const;

/** Concurrent active listings per user tier (00 §14). */
export const ACTIVE_LISTING_LIMITS = {
  FREE: 20,
  PRO: 200,
} as const;

/** Listing validity durations & reminder offset in days (00 §10, §14). */
export const LISTING_VALIDITY = {
  DEFAULT_DAYS: 30,
  REAL_ESTATE_DAYS: 60,
  EXPIRING_REMINDER_DAYS: 3,
} as const;

/** Anti-spam posting & messaging velocity caps for newly created accounts (00 §14). */
export const NEW_ACCOUNT_LIMITS = {
  FIRST_24H_LISTINGS: 3,
  FIRST_7D_NEW_CHATS_PER_DAY: 20,
  NEW_CHAT_AGE_GATE_DAYS: 7,
} as const;

/** REST, Chat & MCP rate/export quotas (00 §14). */
export const RATE_LIMITS = {
  REST_AUTH_RPM: 120,
  REST_ANON_RPM: 60,
  CHAT_MSG_PER_MIN: 60,
  MCP_ANON_RPH: 30,
  MCP_FREE_RPD: 600,
  MCP_PRO_RPD: 10_000,
  MCP_FREE_EXPORT_CALL: 200,
  MCP_FREE_EXPORT_DAY: 2_000,
  MCP_PRO_EXPORT_CALL: 1_000,
  MCP_PRO_EXPORT_DAY: 20_000,
} as const;

/** Token, OTP, Offer, AgentAction & Idempotency TTLs/limits (00 D-20, 00 §8, 00 §14). */
export const TTLS = {
  JWT_ACCESS_SEC: 900, // 15 minutes
  REFRESH_DAYS: 30,
  AGENT_ACTION_HOURS: 24,
  OFFER_HOURS: 48,
  OTP_DIGITS: 6,
  OTP_TTL_SEC: 300, // 5 minutes
  OTP_MAX_ATTEMPTS: 5,
  OTP_MAX_REQ_15M: 3,
  OTP_WINDOW_SEC: 900, // 15 minutes
  IDEMPOTENCY_TTL_SEC: 86_400, // 24 hours
} as const;

/** Deterministic HMAC-SHA256 coordinate fuzzing annulus bounds in metres (00 D-26). */
export const LOCATION_FUZZING = {
  MIN_METERS: 250,
  MAX_METERS: 600,
  MIN_SECRET_LENGTH: 32,
} as const;

/** Launch center: Technopark / Kazhakkoottam, Thiruvananthapuram (00 D-12). */
export const TECHNOPARK_CENTER = {
  LAT: 8.5581,
  LNG: 76.8816,
  ZOOM: 14,
} as const;

export const DEFAULT_MAP_CENTER = TECHNOPARK_CENTER;

/** Explore search radius slider bounds in km (PCC-08-Conventions). */
export const SEARCH_RADIUS_KM = {
  MIN: 1,
  MAX: 50,
} as const;

/** Cursor pagination defaults & caps (00 §8). */
export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
} as const;

/** Promoted listing density caps (AGENTS.md §4). */
export const PROMOTED_CAPS = {
  MAP_MAX_RATIO: 0.15,
  MAP_MAX_PINS: 30,
  BROWSE_PAGE1_MAX_ITEMS: 2,
} as const;

/** Canonical Mode Identifiers (00 §4.1). */
export const MODE_KEYS = [
  'all',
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
] as const;

export type ModeKey = (typeof MODE_KEYS)[number];

/** Canonical MVP Mode Identifiers (00 D-11, §4.1). */
export const MVP_MODE_KEYS = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
] as const;

export type MvpModeKey = (typeof MVP_MODE_KEYS)[number];

export interface CanonicalModeMeta {
  readonly key: ModeKey;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly themePrimaryHex: `#${string}`;
  readonly isMvp: boolean;
  readonly launchPhase: 1 | 3;
  readonly defaultRadiusKm: number;
  readonly isVirtual: boolean;
  readonly sortOrder: number;
}

/**
 * Complete canonical Mode metadata table from 00_FOUNDATION_DECISIONS.md §4.1.
 * `all` is a virtual mode aggregating all enabled modes.
 */
export const CANONICAL_MODES: readonly CanonicalModeMeta[] = [
  {
    key: 'all',
    nameEn: 'All Items',
    nameMl: 'എല്ലാം',
    themePrimaryHex: '#4F46E5',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 5,
    isVirtual: true,
    sortOrder: 0,
  },
  {
    key: 'real_estate',
    nameEn: 'Real Estate',
    nameMl: 'റിയൽ എസ്റ്റേറ്റ്',
    themePrimaryHex: '#059669',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 10,
    isVirtual: false,
    sortOrder: 1,
  },
  {
    key: 'motors',
    nameEn: 'Motors',
    nameMl: 'വാഹനങ്ങൾ',
    themePrimaryHex: '#DC2626',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 15,
    isVirtual: false,
    sortOrder: 2,
  },
  {
    key: 'gadgets',
    nameEn: 'Mobiles & Gadgets',
    nameMl: 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ',
    themePrimaryHex: '#7C3AED',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 5,
    isVirtual: false,
    sortOrder: 3,
  },
  {
    key: 'appliances',
    nameEn: 'Home Appliances',
    nameMl: 'ഗൃഹോപകരണങ്ങൾ',
    themePrimaryHex: '#0891B2',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 5,
    isVirtual: false,
    sortOrder: 4,
  },
  {
    key: 'furniture',
    nameEn: 'Furniture & Home',
    nameMl: 'ഫർണിച്ചർ',
    themePrimaryHex: '#B45309',
    isMvp: true,
    launchPhase: 1,
    defaultRadiusKm: 5,
    isVirtual: false,
    sortOrder: 5,
  },
  {
    key: 'fashion',
    nameEn: 'Fashion & Lifestyle',
    nameMl: 'ഫാഷൻ',
    themePrimaryHex: '#DB2777',
    isMvp: false,
    launchPhase: 3,
    defaultRadiusKm: 5,
    isVirtual: false,
    sortOrder: 6,
  },
  {
    key: 'hobbies',
    nameEn: 'Hobbies, Books & Sports',
    nameMl: 'ഹോബികൾ',
    themePrimaryHex: '#0D9488',
    isMvp: false,
    launchPhase: 3,
    defaultRadiusKm: 10,
    isVirtual: false,
    sortOrder: 7,
  },
  {
    key: 'pets',
    nameEn: 'Pets & Supplies',
    nameMl: 'വളർത്തുമൃഗങ്ങൾ',
    themePrimaryHex: '#D97706',
    isMvp: false,
    launchPhase: 3,
    defaultRadiusKm: 15,
    isVirtual: false,
    sortOrder: 8,
  },
  {
    key: 'commercial',
    nameEn: 'Commercial & Industrial',
    nameMl: 'വ്യാവസായികം',
    themePrimaryHex: '#475569',
    isMvp: false,
    launchPhase: 3,
    defaultRadiusKm: 25,
    isVirtual: false,
    sortOrder: 9,
  },
  {
    key: 'free',
    nameEn: 'Free & Giveaway',
    nameMl: 'സൗജന്യം',
    themePrimaryHex: '#16A34A',
    isMvp: false,
    launchPhase: 3,
    defaultRadiusKm: 3,
    isVirtual: false,
    sortOrder: 10,
  },
] as const;

export const CANONICAL_MODES_BY_KEY: Readonly<Record<ModeKey, CanonicalModeMeta>> = Object.freeze(
  Object.fromEntries(CANONICAL_MODES.map((m) => [m.key, m])) as Record<ModeKey, CanonicalModeMeta>,
);

/** Consolidated namespace export for ergonomic lookup across domain/api/workers/mcp. */
export const SELLOX_QUOTAS = {
  IMAGE_VARIANTS,
  MEDIA_LIMITS,
  SAVED_SEARCH_LIMITS,
  ACTIVE_LISTING_LIMITS,
  LISTING_VALIDITY,
  NEW_ACCOUNT_LIMITS,
  RATE_LIMITS,
  TTLS,
  LOCATION_FUZZING,
  TECHNOPARK_CENTER,
  SEARCH_RADIUS_KM,
  PAGINATION,
  PROMOTED_CAPS,
  EMBEDDING_DIM,
} as const;
