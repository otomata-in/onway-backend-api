import crypto from 'node:crypto';
import {
  ACTIVE_LISTING_LIMITS,
  type ApiEnv,
  BRAND_CONSTANTS,
  CANONICAL_MODES,
  MEDIA_LIMITS,
  TECHNOPARK_CENTER,
} from '@sellox/config';
import type {
  CategoriesQuery,
  CategoryNodeDto,
  LocalityDto,
  LocalitySearchQuery,
  MetaLegalDto,
  MetaVersionDto,
  MetaVersionQuery,
  ModeSummaryDto,
  ModesQuery,
} from '@sellox/contracts';
import {
  type CategorySchemaDto,
  CategorySchemaDtoSchema,
  type GeoPoint,
  type Language,
  type ListingType,
  type ModeKey,
  ModeKeySchema,
} from '@sellox/contracts/core';
import type { PrismaClient } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { RedisLike } from '../../plugins/redis.js';

export const CONFIG_CACHE_TTL_SEC = 300;
export const META_VERSION_CACHE_TTL_SEC = 60;

export const REDIS_KEYS = Object.freeze({
  MODES_V1: 'cfg:modes:v1',
  CATEGORIES_V1: 'cfg:categories:v1',
  categorySchemaV1: (key: string) => `cfg:cat_schema:v1:${key}`,
});

const DEFAULT_APP_VERSION = '1.0.0';
const LEGAL_UPDATED_AT = '2026-12-13T00:00:00.000Z';
const LEGAL_POLICY_VERSION = '2026.12';

const DEFAULT_MODE_ICONS: Readonly<Record<ModeKey, string>> = Object.freeze({
  all: 'apps',
  real_estate: 'home_work',
  motors: 'directions_car',
  gadgets: 'smartphone',
  appliances: 'kitchen',
  furniture: 'chair',
  fashion: 'checkroom',
  hobbies: 'sports_esports',
  pets: 'pets',
  commercial: 'storefront',
  free: 'redeem',
});

interface CachedModeRecord {
  readonly key: ModeKey;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly themePrimaryHex: string;
  readonly iconKey: string;
  readonly defaultRadiusKm: number;
  readonly sortOrder: number;
  readonly enabled: boolean;
  readonly isVirtual: boolean;
}

interface CachedCategoryRecord {
  readonly key: string;
  readonly parentKey: string | null;
  readonly modeKey: ModeKey;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly iconKey: string;
  readonly sortOrder: number;
  readonly schemaVersion: number;
  readonly enabled: boolean;
}

interface RawLocalityRow {
  readonly id: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly district: string;
  readonly state: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusM: number;
  readonly activeListingsCount: number | bigint | null;
}

export interface ExtendedMetaVersionDto extends MetaVersionDto {
  readonly minSupportedAppVersion: string;
  readonly latestAppVersion: string;
  readonly mapTileUrl: string;
  readonly mapDarkTileUrl: string | null;
  readonly mapTileAttribution: string;
  readonly defaultCenter: GeoPoint;
  readonly features: MetaVersionDto['features'] & {
    readonly mcpWritesEnabled: boolean;
    readonly oauthEnabled: boolean;
    readonly aiDraftEnabled: boolean;
  };
}

export interface LocalizedLegalSummaryDto {
  readonly privacyPolicyTitle: string;
  readonly privacyPolicySummary: string;
  readonly termsTitle: string;
  readonly termsSummary: string;
  readonly prohibitedItemsTitle: string;
  readonly prohibitedItemsSummary: string;
  readonly grievanceOfficerDesignation: string;
  readonly grievanceOfficerAddress: string;
  readonly jurisdiction: string;
}

export interface ExtendedMetaLegalDto extends MetaLegalDto {
  readonly locale: Language;
  readonly prohibitedItems: NonNullable<MetaLegalDto['communityGuidelines']>;
  readonly localized: LocalizedLegalSummaryDto;
}

function parseSemverTuple(version: string): readonly [number, number, number] | null {
  const clean = version.trim().replace(/^v/i, '').split(/[+-]/)[0] ?? '';
  const parts = clean.split('.');
  if (parts.length < 2 || parts.length > 3) {
    return null;
  }
  const major = Number(parts[0]);
  const minor = Number(parts[1]);
  const patch = parts[2] !== undefined ? Number(parts[2]) : 0;
  if (
    !Number.isInteger(major) ||
    !Number.isInteger(minor) ||
    !Number.isInteger(patch) ||
    major < 0 ||
    minor < 0 ||
    patch < 0
  ) {
    return null;
  }
  return [major, minor, patch] as const;
}

export function isVersionBelowMinimum(candidate: string, minimum: string): boolean {
  const cand = parseSemverTuple(candidate);
  const min = parseSemverTuple(minimum);
  if (!cand || !min) {
    return false;
  }
  if (cand[0] !== min[0]) {
    return cand[0] < min[0];
  }
  if (cand[1] !== min[1]) {
    return cand[1] < min[1];
  }
  return cand[2] < min[2];
}

export function computeWeakEtag(namespace: string, payload: unknown): string {
  const digest = crypto
    .createHash('sha256')
    .update(JSON.stringify(payload), 'utf8')
    .digest('hex')
    .slice(0, 20);
  return `W/"${namespace}-${digest}"`;
}

function stripWeakPrefix(tag: string): string {
  const trimmed = tag.trim();
  return trimmed.startsWith('W/') || trimmed.startsWith('w/')
    ? trimmed.slice(2).trim()
    : trimmed;
}

export function matchesIfNoneMatch(
  ifNoneMatchHeader: string | string[] | undefined,
  currentEtag: string,
): boolean {
  const raw = Array.isArray(ifNoneMatchHeader)
    ? ifNoneMatchHeader.join(',')
    : ifNoneMatchHeader;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return false;
  }
  if (raw.trim() === '*') {
    return true;
  }

  const expectedOpaque = stripWeakPrefix(currentEtag);
  const candidates = raw.split(',');
  for (const candidate of candidates) {
    if (stripWeakPrefix(candidate) === expectedOpaque) {
      return true;
    }
  }
  return false;
}

export interface ConfigServiceDeps {
  readonly config: ApiEnv;
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
}

export class ConfigService {
  private readonly config: ApiEnv;
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;

  constructor(deps: ConfigServiceDeps) {
    this.config = deps.config;
    this.prisma = deps.prisma;
    this.redis = deps.redis;
  }

  public getMetaVersion(query: MetaVersionQuery): ExtendedMetaVersionDto {
    const minSupported = {
      android: DEFAULT_APP_VERSION,
      ios: DEFAULT_APP_VERSION,
      web: DEFAULT_APP_VERSION,
    };
    const latest = {
      android: DEFAULT_APP_VERSION,
      ios: DEFAULT_APP_VERSION,
      web: DEFAULT_APP_VERSION,
    };

    const platformKey =
      query.platform === 'IOS'
        ? 'ios'
        : query.platform === 'WEB'
          ? 'web'
          : 'android';
    const minForPlatform = minSupported[platformKey];
    const forceUpdate =
      query.appVersion !== undefined
        ? isVersionBelowMinimum(query.appVersion, minForPlatform)
        : false;

    const aiDraftEnabled = Boolean(
      this.config.AI_PROVIDER === 'mock' || this.config.GEMINI_API_KEY !== undefined,
    );
    const mcpWritesEnabled = this.config.FEATURE_MCP_WRITES;
    const oauthEnabled = this.config.OAUTH_ENABLED;
    const defaultCenter: GeoPoint = {
      lat: TECHNOPARK_CENTER.LAT,
      lng: TECHNOPARK_CENTER.LNG,
    };

    const resolvedDarkTileUrl =
      this.config.MAP_DARK_TILE_URL ?? this.config.MAP_TILE_URL;

    return {
      minSupportedVersion: minSupported,
      latestVersion: latest,
      minSupportedAppVersion: minForPlatform,
      latestAppVersion: latest[platformKey],
      forceUpdate,
      mapTileUrl: this.config.MAP_TILE_URL,
      mapDarkTileUrl: resolvedDarkTileUrl,
      mapTileAttribution: this.config.MAP_TILE_ATTRIBUTION,
      defaultCenter,
      map: {
        tileUrl: this.config.MAP_TILE_URL,
        darkTileUrl: resolvedDarkTileUrl,
        attribution: this.config.MAP_TILE_ATTRIBUTION,
        defaultCenter,
        defaultZoom: TECHNOPARK_CENTER.ZOOM,
      },
      serviceArea: {
        sellAllowedDistricts: [
          'ALL_INDIA',
          'Thiruvananthapuram',
          'Ernakulam',
          'Kozhikode',
          'Thrissur',
          'Coimbatore',
          'Bengaluru Urban',
          'Chennai',
          'Hyderabad',
          'Mumbai',
          'Delhi',
          'Kolkata',
          'Pune',
          'Ahmedabad',
        ],
        browseRestricted: false,
      },
      features: {
        aiListingDraft: aiDraftEnabled,
        fairPriceBands: true,
        structuredOffers: true,
        maskedCalls: true,
        visits: true,
        boosts: true,
        paidBoosts: false,
        referralBoosts: true,
        mcpWrites: mcpWritesEnabled,
        videoUploads: true,
        mcpWritesEnabled,
        oauthEnabled,
        aiDraftEnabled,
      },
      limits: {
        maxPhotosPerListing: MEDIA_LIMITS.MAX_PHOTOS_PER_LISTING,
        maxImageBytes: MEDIA_LIMITS.MAX_IMAGE_BYTES,
        maxVideoBytes: MEDIA_LIMITS.MAX_VIDEO_BYTES,
        maxActiveListingsFree: ACTIVE_LISTING_LIMITS.FREE,
        maxActiveListingsPro: ACTIVE_LISTING_LIMITS.PRO,
      },
    };
  }

  public getMetaLegal(locale: Language): ExtendedMetaLegalDto {
    const baseDomain = `https://${BRAND_CONSTANTS.PRIMARY_DOMAIN}`;

    const privacyPolicy = {
      version: LEGAL_POLICY_VERSION,
      updatedAt: LEGAL_UPDATED_AT,
      title: {
        en: 'Privacy Policy (DPDP Act 2023)',
        ml: 'സ്വകാര്യതാ നയം (DPDP നിയമം 2023)',
      },
      summary: {
        en: 'Sell-Ox protects your location privacy with 250–600m coordinate fuzzing by default, strips photo GPS/EXIF metadata unconditionally, never exposes your phone number or email publicly, and supports full DPDP data export and erasure.',
        ml: 'സെൽ-ഓക്സ് നിങ്ങളുടെ സ്വകാര്യ ലൊക്കേഷൻ 250–600 മീറ്റർ പരിധിയിൽ മറച്ചുവെക്കുകയും ഫോട്ടോകളിലെ GPS/EXIF വിവരങ്ങൾ പൂർണ്ണമായി നീക്കം ചെയ്യുകയും ചെയ്യുന്നു. ഫോൺ നമ്പറും ഇമെയിലും പരസ്യമായി വെളിപ്പെടുത്തില്ല; DPDP നിയമപ്രകാരം ഡാറ്റ എക്സ്പോർട്ടും അക്കൗണ്ട് നീക്കംചെയ്യലും ലഭ്യമാണ്.',
      },
      url: `${baseDomain}/legal/privacy`,
    };

    const termsOfService = {
      version: LEGAL_POLICY_VERSION,
      updatedAt: LEGAL_UPDATED_AT,
      title: {
        en: 'Terms of Service',
        ml: 'സേവന നിബന്ധനകൾ',
      },
      summary: {
        en: 'Sell-Ox is a hyperlocal classifieds discovery venue. Users inspect items in person before paying; never send advance payments or share OTPs.',
        ml: 'സെൽ-ഓക്സ് ഒരു ഹൈപ്പർലോക്കൽ ക്ലാസിഫൈഡ്സ് വേദിയാണ്. നേരിട്ട് പരിശോധിച്ച് ഉറപ്പുവരുത്തിയ ശേഷം മാത്രം പണം നൽകുക; മുൻകൂർ പണമോ ഒടിപിയോ കൈമാറരുത്.',
      },
      url: `${baseDomain}/legal/terms`,
    };

    const prohibitedItems = {
      version: LEGAL_POLICY_VERSION,
      updatedAt: LEGAL_UPDATED_AT,
      title: {
        en: 'Prohibited Items & Community Guidelines',
        ml: 'നിരോധിത ഇനങ്ങളും കമ്മ്യൂണിറ്റി മാർഗ്ഗനിർദ്ദേശങ്ങളും',
      },
      summary: {
        en: 'Weapons, narcotics, alcohol, tobacco, prescription medicines, wildlife, counterfeit goods, government IDs, financial scams, and adult/NCII content are strictly prohibited and subject to immediate removal and statutory reporting.',
        ml: 'ആയുധങ്ങൾ, ലഹരിവസ്തുക്കൾ, മദ്യം, പുകയില, കുറിപ്പടി മരുന്നുകൾ, വന്യജീവികൾ, വ്യാജ ഉൽപ്പന്നങ്ങൾ, സർക്കാർ തിരിച്ചറിയൽ രേഖകൾ, സാമ്പത്തിക തട്ടിപ്പുകൾ, അശ്ലീല/NCII ഉള്ളടക്കങ്ങൾ എന്നിവ കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
      },
      url: `${baseDomain}/legal/guidelines`,
    };

    const grievanceOfficer = {
      name: this.config.GRIEVANCE_OFFICER_NAME,
      designation: {
        en: 'Grievance Officer — Sell-Ox India (IT Rules, 2021)',
        ml: 'ഗ്രീവൻസ് ഓഫീസർ — സെൽ-ഓക്സ് ഇന്ത്യ (ഐടി ചട്ടങ്ങൾ, 2021)',
      },
      email: this.config.GRIEVANCE_OFFICER_EMAIL,
      address: {
        en: 'Sell-Ox Trust & Legal Operations, Technopark Campus, Kazhakkoottam, Thiruvananthapuram, Kerala 695581',
        ml: 'സെൽ-ഓക്സ് ട്രസ്റ്റ് & ലീഗൽ ഓപ്പറേഷൻസ്, ടെക്നോപാർക്ക് ക്യാമ്പസ്, കഴക്കൂട്ടം, തിരുവനന്തപുരം, കേരളം 695581',
      },
      grievanceEndpoint: '/v1/grievances',
      acknowledgementHours: 24,
      resolutionDays: 15,
    };

    const jurisdiction = {
      en: 'Courts at Thiruvananthapuram, Kerala, India (IT Act 2000, IT Rules 2021 & DPDP Act 2023)',
      ml: 'തിരുവനന്തപുരം കോടതികളുടെ അധികാരപരിധി, കേരളം, ഇന്ത്യ (ഐടി നിയമം 2000, ഐടി ചട്ടങ്ങൾ 2021 & DPDP നിയമം 2023)',
    };

    return {
      locale,
      privacyPolicy,
      termsOfService,
      communityGuidelines: prohibitedItems,
      prohibitedItems,
      grievanceOfficer,
      jurisdiction,
      localized: (() => {
        const locKey: 'en' | 'ml' = locale === 'ml' ? 'ml' : 'en';
        return {
          privacyPolicyTitle: privacyPolicy.title[locKey],
          privacyPolicySummary: privacyPolicy.summary[locKey],
          termsTitle: termsOfService.title[locKey],
          termsSummary: termsOfService.summary[locKey],
          prohibitedItemsTitle: prohibitedItems.title[locKey],
          prohibitedItemsSummary: prohibitedItems.summary[locKey],
          grievanceOfficerDesignation: grievanceOfficer.designation[locKey],
          grievanceOfficerAddress: grievanceOfficer.address[locKey],
          jurisdiction: jurisdiction[locKey],
        };
      })(),
    };
  }

  private async loadRawModes(): Promise<readonly CachedModeRecord[]> {
    const cachedJson = await this.redis.get(REDIS_KEYS.MODES_V1);
    if (cachedJson) {
      try {
        const parsed = JSON.parse(cachedJson) as CachedModeRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Re-populate cache on corrupted JSON
      }
    }

    const dbRows = await this.prisma.mode.findMany({
      orderBy: { sortOrder: 'asc' },
    });

    let records: CachedModeRecord[];
    if (dbRows.length > 0) {
      records = dbRows
        .map((row): CachedModeRecord | null => {
          const parsedKey = ModeKeySchema.safeParse(row.key);
          if (!parsedKey.success) {
            return null;
          }
          return {
            key: parsedKey.data,
            nameEn: row.nameEn,
            nameMl: row.nameMl,
            themePrimaryHex: row.themePrimaryHex,
            iconKey: row.iconKey,
            defaultRadiusKm: row.defaultRadiusKm,
            sortOrder: row.sortOrder,
            enabled: row.enabled,
            isVirtual: row.isVirtual,
          };
        })
        .filter((item): item is CachedModeRecord => item !== null);
    } else {
      records = CANONICAL_MODES.map((m) => ({
        key: m.key,
        nameEn: m.nameEn,
        nameMl: m.nameMl,
        themePrimaryHex: m.themePrimaryHex,
        iconKey: DEFAULT_MODE_ICONS[m.key],
        defaultRadiusKm: m.defaultRadiusKm,
        sortOrder: m.sortOrder,
        enabled: m.isMvp,
        isVirtual: m.isVirtual,
      }));
    }

    await this.redis.set(
      REDIS_KEYS.MODES_V1,
      JSON.stringify(records),
      'EX',
      CONFIG_CACHE_TTL_SEC,
    );

    return records;
  }

  public async listModes(
    query: ModesQuery,
    locale: Language,
  ): Promise<ModeSummaryDto[]> {
    const raw = await this.loadRawModes();
    const filtered = query.includeDisabled ? raw : raw.filter((m) => m.enabled);

    return filtered.map((m) => ({
      key: m.key,
      name: locale === 'ml' ? m.nameMl : m.nameEn,
      names: {
        en: m.nameEn,
        ml: m.nameMl,
      },
      themePrimary: m.themePrimaryHex,
      iconKey: m.iconKey,
      defaultRadiusKm: m.defaultRadiusKm,
      displayOrder: m.sortOrder,
      enabled: m.enabled,
      isVirtual: m.isVirtual,
    }));
  }

  private async loadRawCategories(): Promise<readonly CachedCategoryRecord[]> {
    const cachedJson = await this.redis.get(REDIS_KEYS.CATEGORIES_V1);
    if (cachedJson) {
      try {
        const parsed = JSON.parse(cachedJson) as CachedCategoryRecord[];
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Fall through to DB reload
      }
    }

    const dbRows = await this.prisma.category.findMany({
      orderBy: [{ modeKey: 'asc' }, { sortOrder: 'asc' }],
    });

    const idToKey = new Map<string, string>();
    for (const row of dbRows) {
      idToKey.set(row.id, row.key);
    }

    const records: CachedCategoryRecord[] = [];
    for (const row of dbRows) {
      const parsedMode = ModeKeySchema.safeParse(row.modeKey);
      if (!parsedMode.success) {
        continue;
      }
      const parentKey =
        row.parentId !== null
          ? (idToKey.get(row.parentId) ?? parsedMode.data)
          : parsedMode.data;

      records.push({
        key: row.key,
        parentKey,
        modeKey: parsedMode.data,
        nameEn: row.nameEn,
        nameMl: row.nameMl,
        iconKey: row.iconKey,
        sortOrder: row.sortOrder,
        schemaVersion: row.schemaVersion,
        enabled: row.enabled,
      });
    }

    await this.redis.set(
      REDIS_KEYS.CATEGORIES_V1,
      JSON.stringify(records),
      'EX',
      CONFIG_CACHE_TTL_SEC,
    );

    return records;
  }

  public async listCategories(
    query: CategoriesQuery,
    locale: Language,
  ): Promise<CategoryNodeDto[]> {
    const raw = await this.loadRawCategories();

    const filtered = raw.filter((cat) => {
      if (!query.includeDisabled && !cat.enabled) {
        return false;
      }
      if (query.mode !== undefined && query.mode !== 'all' && cat.modeKey !== query.mode) {
        return false;
      }
      return true;
    });

    return filtered.map((cat) => ({
      key: cat.key,
      parentKey: cat.parentKey,
      modeKey: cat.modeKey,
      name: locale === 'ml' ? cat.nameMl : cat.nameEn,
      names: {
        en: cat.nameEn,
        ml: cat.nameMl,
      },
      iconKey: cat.iconKey,
      schemaVersion: cat.schemaVersion,
      enabled: cat.enabled,
    }));
  }

  public async getCategorySchema(key: string): Promise<CategorySchemaDto> {
    const cacheKey = REDIS_KEYS.categorySchemaV1(key);
    const cachedJson = await this.redis.get(cacheKey);
    if (cachedJson) {
      try {
        const parsed = CategorySchemaDtoSchema.safeParse(JSON.parse(cachedJson));
        if (parsed.success) {
          return parsed.data;
        }
      } catch {
        // Reload from DB
      }
    }

    const row = await this.prisma.category.findUnique({
      where: { key },
    });

    if (!row || !row.enabled) {
      throw new ApiHttpError('NOT_FOUND', `Category '${key}' was not found`);
    }

    const allowedListingTypes: ListingType[] = [];
    if (row.allowsSale) {
      allowedListingTypes.push('SALE');
    }
    if (row.allowsRent) {
      allowedListingTypes.push('RENT');
    }
    if (row.allowsGiveaway) {
      allowedListingTypes.push('GIVEAWAY');
    }
    if (allowedListingTypes.length === 0) {
      allowedListingTypes.push('SALE');
    }

    const rawSchemaObj =
      typeof row.schemaJson === 'object' && row.schemaJson !== null && !Array.isArray(row.schemaJson)
        ? (row.schemaJson as Record<string, unknown>)
        : {};

    const isRealEstate =
      row.modeKey === 'real_estate' || row.key.startsWith('real_estate.');

    const candidate = {
      categoryKey: row.key,
      modeKey: row.modeKey,
      schemaVersion: row.schemaVersion,
      name: {
        en: row.nameEn,
        ml: row.nameMl,
      },
      allowedListingTypes,
      requiresCondition: !isRealEstate,
      supportsBoundary: isRealEstate,
      fields: [],
      facets: [],
      cardSlots: [],
      detailSections: [],
      sellSteps: [],
      ...rawSchemaObj,
    };

    const validated = CategorySchemaDtoSchema.safeParse(candidate);
    if (!validated.success) {
      throw new ApiHttpError(
        'INTERNAL_ERROR',
        `Stored schemaJson for category '${key}' failed contract validation`,
      );
    }

    await this.redis.set(
      cacheKey,
      JSON.stringify(validated.data),
      'EX',
      CONFIG_CACHE_TTL_SEC,
    );

    return validated.data;
  }

  public async searchLocalities(
    query: LocalitySearchQuery,
    locale: Language,
  ): Promise<LocalityDto[]> {
    const qNorm = query.q && query.q.trim().length > 0 ? query.q.trim() : null;
    const districtFilter =
      query.district && query.district.trim().length > 0
        ? query.district.trim()
        : null;
    const latVal = query.lat ?? null;
    const lngVal = query.lng ?? null;
    const limitVal = query.limit;

    const rows = await this.prisma.$queryRaw<RawLocalityRow[]>`
      SELECT
        l.id,
        l.name_en AS "nameEn",
        l.name_ml AS "nameMl",
        l.district,
        l.state,
        l.lat,
        l.lng,
        l.default_radius_m AS "defaultRadiusM",
        (
          SELECT COUNT(*)::int
          FROM public.listings lst
          WHERE lst.locality_id = l.id
            AND lst.status = 'ACTIVE'
            AND lst.deleted_at IS NULL
        ) AS "activeListingsCount"
      FROM public.localities l
      WHERE
        (${districtFilter}::text IS NULL OR LOWER(l.district) = LOWER(${districtFilter}::text))
        AND (
          ${qNorm}::text IS NULL
          OR public.sellox_unaccent(LOWER(l.name_en)) ILIKE '%' || public.sellox_unaccent(LOWER(${qNorm}::text)) || '%'
          OR l.name_ml ILIKE '%' || ${qNorm}::text || '%'
          OR word_similarity(public.sellox_unaccent(LOWER(${qNorm}::text)), public.sellox_unaccent(LOWER(l.name_en))) > 0.25
          OR EXISTS (
            SELECT 1
            FROM unnest(l.aliases) AS alias_item
            WHERE LOWER(alias_item) ILIKE '%' || LOWER(${qNorm}::text) || '%'
               OR word_similarity(public.sellox_unaccent(LOWER(${qNorm}::text)), public.sellox_unaccent(LOWER(alias_item))) > 0.3
          )
        )
      ORDER BY
        l.is_service_active DESC,
        (CASE WHEN LOWER(l.district) = 'thiruvananthapuram' THEN 0 ELSE 1 END) ASC,
        l.launch_phase ASC,
        CASE
          WHEN ${qNorm}::text IS NOT NULL THEN
            GREATEST(
              word_similarity(public.sellox_unaccent(LOWER(${qNorm}::text)), public.sellox_unaccent(LOWER(l.name_en))),
              CASE WHEN LOWER(l.name_en) = LOWER(${qNorm}::text) OR l.name_ml = ${qNorm}::text THEN 1.0 ELSE 0.0 END,
              COALESCE((
                SELECT MAX(word_similarity(public.sellox_unaccent(LOWER(${qNorm}::text)), public.sellox_unaccent(LOWER(a))))
                FROM unnest(l.aliases) AS a
              ), 0.0)
            )
          ELSE 0.0
        END DESC,
        CASE
          WHEN ${latVal}::double precision IS NOT NULL AND ${lngVal}::double precision IS NOT NULL THEN
            ST_Distance(
              l.centroid,
              ST_SetSRID(ST_MakePoint(${lngVal}::double precision, ${latVal}::double precision), 4326)::geography
            )
          ELSE 0.0
        END ASC,
        l.popularity_rank ASC,
        l.name_en ASC
      LIMIT ${limitVal}::int
    `;

    return rows.map((row) => ({
      id: row.id,
      name: locale === 'ml' ? row.nameMl : row.nameEn,
      names: {
        en: row.nameEn,
        ml: row.nameMl,
      },
      district: row.district,
      state: row.state,
      center: {
        lat: Number(row.lat),
        lng: Number(row.lng),
      },
      defaultRadiusKm: Math.max(0.5, Number(row.defaultRadiusM) / 1000),
      activeListingsCount: Math.max(0, Number(row.activeListingsCount ?? 0)),
    }));
  }
}
