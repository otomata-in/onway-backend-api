import crypto from 'node:crypto';
import {
  CreatedPublicApiKeyResponseSchema,
  PUBLIC_API_KEY_PREFIX_LIVE,
  PUBLIC_API_KEY_PREFIX_SANDBOX,
  PUBLIC_API_PLAINTEXT_KEY_REGEX,
  PUBLIC_API_SCOPES,
  PUBLIC_API_TIER_LIMITS,
  PUBLIC_API_VERSION,
  PublicApiKeyDtoSchema,
  PublicApiScopeSchema,
  type CreatePublicApiKeyRequest,
  type CreatedPublicApiKeyResponse,
  type FairPriceBand,
  type ListingMediaDto,
  type PublicApiKeyDto,
  type PublicApiKeysListResponse,
  type PublicApiScope,
  type PublicApiTier,
  type PublicListingDto,
  type PublicListingsQuery,
  type PublicListingsResponse,
  type RevokePublicApiKeyResponse,
  buildListingCardSpecs,
  redactToPublicListingDto,
  toPricePerUnitDisplayDto,
} from '@sellox/contracts';
import {
  ModeKeySchema,
  type ItemCondition,
  type ListingStatus,
  type ListingType,
  type LocationPrecision,
  type MediaStatus,
  type MediaType,
  type ModeKey,
  type PriceVerdict,
  type QuotaTier,
  type RiskLevel,
  type RiskSignalType,
  type VerificationType,
} from '@sellox/contracts/core';
import {
  Prisma,
  normalizePublicCode,
  parseGeoJsonPolygon,
  type PrismaClient,
} from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { RedisLike } from '../../plugins/redis.js';
import { formatInrDisplay } from '../listings/service.js';
import { formatShortPriceInr } from '../map/service.js';

const MS_PER_DAY = 86_400_000;
const PUBLIC_KEY_AUTH_CACHE_TTL_SEC = 60;
const MAX_ACTIVE_PUBLIC_API_KEYS_PER_USER = 20;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const LEGACY_SCOPE_MAP: Readonly<Record<string, PublicApiScope>> = Object.freeze({
  'listings:read': 'public:listings:read',
  'market:read': 'public:catalog:read',
  'partners:quotes': 'public:partners:quotes',
  'partners:webhooks': 'public:partners:webhooks',
});

export interface AuthenticatedPublicApiKey {
  readonly id: string;
  readonly ownerUserId: string;
  readonly name: string;
  readonly keyPrefix: string;
  readonly keyHash: string;
  readonly tier: PublicApiTier;
  readonly rateLimitPerMin: number;
  readonly scopes: readonly PublicApiScope[];
}

interface StoredKeyOptionalMeta {
  readonly allowedOrigins: readonly string[];
  readonly webhookUrl: string | null;
  readonly expiresAt: string | null;
}

interface PublicListingsCursor {
  readonly v: 1;
  readonly sort: string;
  readonly id: string;
  readonly ts?: string;
  readonly priceInr?: number;
  readonly distanceM?: number;
}

interface RawPublicMediaJson {
  readonly id: string;
  readonly type: MediaType;
  readonly status: MediaStatus;
  readonly sortOrder: number;
  readonly urlThumb: string | null;
  readonly urlCard: string | null;
  readonly urlFull: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly durationS: number | null;
  readonly blurhash: string | null;
  readonly takenInApp: boolean;
}

interface RawPublicRiskSignalJson {
  readonly signalType: RiskSignalType;
  readonly riskLevel: RiskLevel;
}

interface RawPublicListingRow {
  readonly id: string;
  readonly public_code: string;
  readonly seller_id: string;
  readonly mode_key: string;
  readonly category_key: string;
  readonly listing_type: ListingType;
  readonly status: ListingStatus;
  readonly title: string;
  readonly description: string;
  readonly price_inr: number;
  readonly negotiable: boolean;
  readonly open_to_exchange: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Record<string, unknown> | null;
  readonly price_verdict: PriceVerdict;
  readonly locality_name: string;
  readonly district: string;
  readonly state: string;
  readonly location_precision: LocationPrecision;
  readonly public_lat: number;
  readonly public_lng: number;
  readonly has_boundary: boolean;
  readonly boundary_geojson: string | null;
  readonly boundary_area_cent?: number | null;
  readonly risk_level: RiskLevel;
  readonly published_at: Date | null;
  readonly expires_at: Date | null;
  readonly created_at: Date;
  readonly distance_m: number | null;
  readonly seller_name: string;
  readonly seller_avatar_url: string | null;
  readonly seller_phone_verified: boolean;
  readonly seller_email_verified: boolean;
  readonly seller_govt_id_verified: boolean;
  readonly seller_rating_avg: number | null;
  readonly seller_rating_count: number;
  readonly seller_member_since: Date;
  readonly seller_quota_tier: QuotaTier;
  readonly seller_is_dealer: boolean;
  readonly val_verdict: PriceVerdict | null;
  readonly p25_inr: number | null;
  readonly median_inr: number | null;
  readonly p75_inr: number | null;
  readonly val_sample_size: number | null;
  readonly val_radius_used_m: number | null;
  readonly explanation_en: string | null;
  readonly media: RawPublicMediaJson[] | null;
  readonly risk_signals: RawPublicRiskSignalJson[] | null;
  readonly is_inspected: boolean;
}

export function hashPublicApiKey(plaintextKey: string): string {
  return crypto.createHash('sha256').update(plaintextKey, 'utf8').digest('hex');
}

export function publicApiKeyRedisCacheKey(keyHash: string): string {
  return `auth:pub_key:${keyHash}`;
}

function publicApiKeyMetaRedisKey(keyId: string): string {
  return `pub_key:meta:${keyId}`;
}

export function generatePublicApiKeySecret(tier: PublicApiTier): {
  readonly plaintextKey: string;
  readonly keyPrefix: string;
  readonly keyHash: string;
} {
  const prefixBase =
    tier === 'SANDBOX'
      ? PUBLIC_API_KEY_PREFIX_SANDBOX
      : PUBLIC_API_KEY_PREFIX_LIVE;
  const shortId = crypto.randomBytes(4).toString('hex'); // 8 hex chars
  const secretHex = crypto.randomBytes(24).toString('hex'); // 48 hex chars
  const keyPrefix = `${prefixBase}${shortId}`;
  const plaintextKey = `${keyPrefix}_${secretHex}`;
  const keyHash = hashPublicApiKey(plaintextKey);
  return { plaintextKey, keyPrefix, keyHash };
}

function normalizePublicApiScopes(rawScopes: readonly string[]): PublicApiScope[] {
  const normalized: PublicApiScope[] = [];
  const seen = new Set<PublicApiScope>();

  for (const raw of rawScopes) {
    const mapped = LEGACY_SCOPE_MAP[raw] ?? raw;
    const parsed = PublicApiScopeSchema.safeParse(mapped);
    if (parsed.success && !seen.has(parsed.data)) {
      seen.add(parsed.data);
      normalized.push(parsed.data);
    }
  }

  if (normalized.length === 0) {
    return ['public:listings:read', 'public:catalog:read'];
  }
  return normalized;
}

function resolveModeKey(raw: string): ModeKey {
  const parsed = ModeKeySchema.safeParse(raw);
  return parsed.success ? parsed.data : 'all';
}

function buildVerifications(row: RawPublicListingRow): VerificationType[] {
  const list: VerificationType[] = [];
  if (row.seller_phone_verified) list.push('PHONE');
  if (row.seller_email_verified) list.push('EMAIL');
  if (row.seller_govt_id_verified) list.push('GOVT_ID');
  return list;
}

function mapRawMediaToDto(item: RawPublicMediaJson): ListingMediaDto {
  return {
    id: item.id,
    type: item.type,
    status: item.status,
    sortOrder: item.sortOrder,
    width: item.width,
    height: item.height,
    durationSec: item.durationS,
    blurHash: item.blurhash,
    takenInApp: Boolean(item.takenInApp),
    variants: {
      thumb320: item.urlThumb,
      card720: item.urlCard,
      full1440: item.urlFull,
    },
  };
}

function encodeCursor(payload: PublicListingsCursor): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(raw: string, expectedSort: string): PublicListingsCursor {
  try {
    const decoded = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as Partial<PublicListingsCursor>;
    if (
      !decoded ||
      decoded.v !== 1 ||
      typeof decoded.id !== 'string' ||
      !UUID_REGEX.test(decoded.id) ||
      decoded.sort !== expectedSort
    ) {
      throw new Error('Cursor mismatch');
    }
    return decoded as PublicListingsCursor;
  } catch {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
  }
}

export interface PublicApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly redis: RedisLike;
  readonly webBaseUrl?: string;
  readonly now?: () => Date;
}

export class PublicApiService {
  private readonly prisma: PrismaClient;
  private readonly redis: RedisLike;
  private readonly webBaseUrl: string;
  private readonly getNow: () => Date;

  constructor(deps: PublicApiServiceDeps) {
    this.prisma = deps.prisma;
    this.redis = deps.redis;
    this.webBaseUrl = (deps.webBaseUrl ?? 'https://onwaymarket.in').replace(/\/+$/, '');
    this.getNow = deps.now ?? (() => new Date());
  }

  private async loadKeyMeta(keyId: string): Promise<StoredKeyOptionalMeta> {
    const cached = await this.redis.get(publicApiKeyMetaRedisKey(keyId));
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as Partial<StoredKeyOptionalMeta>;
        return {
          allowedOrigins: Array.isArray(parsed.allowedOrigins)
            ? parsed.allowedOrigins.filter((x): x is string => typeof x === 'string')
            : [],
          webhookUrl: typeof parsed.webhookUrl === 'string' ? parsed.webhookUrl : null,
          expiresAt: typeof parsed.expiresAt === 'string' ? parsed.expiresAt : null,
        };
      } catch {
        // Fall through to defaults
      }
    }
    return {
      allowedOrigins: [],
      webhookUrl: null,
      expiresAt: null,
    };
  }

  public async listKeys(ownerUserId: string): Promise<PublicApiKeysListResponse> {
    const now = this.getNow();
    const rows = await this.prisma.publicApiKey.findMany({
      where: { ownerUserId },
      orderBy: { createdAt: 'desc' },
    });

    const items: PublicApiKeyDto[] = [];
    for (const row of rows) {
      const meta = await this.loadKeyMeta(row.id);
      const tier = row.tier as PublicApiTier;
      const tierConfig = PUBLIC_API_TIER_LIMITS[tier];
      const isExpired =
        meta.expiresAt !== null && new Date(meta.expiresAt).getTime() <= now.getTime();
      const status =
        row.revokedAt !== null ? 'REVOKED' : isExpired ? 'EXPIRED' : 'ACTIVE';

      items.push(
        PublicApiKeyDtoSchema.parse({
          id: row.id,
          name: row.name,
          tier,
          keyPrefix: row.keyPrefix,
          scopes: normalizePublicApiScopes(row.scopes),
          status,
          rateLimitRpm: row.rateLimitPerMin > 0 ? row.rateLimitPerMin : tierConfig.requestsPerMinute,
          dailyQuota: tierConfig.requestsPerDay,
          allowedOrigins: [...meta.allowedOrigins],
          webhookUrl: meta.webhookUrl,
          lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
          expiresAt: meta.expiresAt,
          createdAt: row.createdAt.toISOString(),
        }),
      );
    }

    return { items };
  }

  public async createKey(
    ownerUserId: string,
    body: CreatePublicApiKeyRequest,
  ): Promise<CreatedPublicApiKeyResponse> {
    const now = this.getNow();

    const user = await this.prisma.user.findUnique({
      where: { id: ownerUserId },
      select: { id: true, status: true, deletedAt: true },
    });
    if (!user || user.deletedAt !== null || user.status !== 'ACTIVE') {
      throw new ApiHttpError('UNAUTHORIZED', 'Active authenticated user account required');
    }

    const activeCount = await this.prisma.publicApiKey.count({
      where: {
        ownerUserId,
        revokedAt: null,
      },
    });
    if (activeCount >= MAX_ACTIVE_PUBLIC_API_KEYS_PER_USER) {
      throw new ApiHttpError(
        'QUOTA_EXCEEDED',
        `Maximum of ${MAX_ACTIVE_PUBLIC_API_KEYS_PER_USER} active public API keys reached`,
      );
    }

    const tier: PublicApiTier = body.tier;
    const tierConfig = PUBLIC_API_TIER_LIMITS[tier];
    const scopes =
      body.scopes.length > 0
        ? [...body.scopes]
        : (['public:listings:read', 'public:catalog:read'] as PublicApiScope[]);

    for (const s of scopes) {
      if (!(PUBLIC_API_SCOPES as readonly string[]).includes(s)) {
        throw new ApiHttpError('VALIDATION_ERROR', `Unsupported public API scope '${s}'`);
      }
    }

    const { plaintextKey, keyPrefix, keyHash } = generatePublicApiKeySecret(tier);
    const expiresAtIso = new Date(
      now.getTime() + body.expiresInDays * MS_PER_DAY,
    ).toISOString();

    const created = await this.prisma.publicApiKey.create({
      data: {
        ownerUserId,
        name: body.name.trim(),
        keyPrefix,
        keyHash,
        tier,
        rateLimitPerMin: tierConfig.requestsPerMinute,
        scopes,
      },
    });

    const meta: StoredKeyOptionalMeta = {
      allowedOrigins: [...body.allowedOrigins],
      webhookUrl: body.webhookUrl ?? null,
      expiresAt: expiresAtIso,
    };
    const metaTtlSec = Math.max(60, body.expiresInDays * 86_400);
    await this.redis.set(
      publicApiKeyMetaRedisKey(created.id),
      JSON.stringify(meta),
      'EX',
      metaTtlSec,
    );

    return CreatedPublicApiKeyResponseSchema.parse({
      id: created.id,
      name: created.name,
      tier,
      keyPrefix: created.keyPrefix,
      scopes: normalizePublicApiScopes(created.scopes),
      status: 'ACTIVE',
      rateLimitRpm: created.rateLimitPerMin,
      dailyQuota: tierConfig.requestsPerDay,
      allowedOrigins: [...meta.allowedOrigins],
      webhookUrl: meta.webhookUrl,
      lastUsedAt: null,
      expiresAt: expiresAtIso,
      createdAt: created.createdAt.toISOString(),
      plaintextKey,
    });
  }

  public async revokeKey(
    ownerUserId: string,
    keyId: string,
  ): Promise<RevokePublicApiKeyResponse> {
    const existing = await this.prisma.publicApiKey.findFirst({
      where: {
        id: keyId,
        ownerUserId,
        revokedAt: null,
      },
      select: {
        id: true,
        keyHash: true,
      },
    });

    if (!existing) {
      throw new ApiHttpError('NOT_FOUND', 'Public API key not found');
    }

    const revokedAt = this.getNow();
    await this.prisma.publicApiKey.update({
      where: { id: existing.id },
      data: { revokedAt },
    });

    // Immediately evict cached public API key auth entry from Redis
    await this.redis.del(publicApiKeyRedisCacheKey(existing.keyHash));

    return {
      id: existing.id,
      revoked: true,
      revokedAt: revokedAt.toISOString(),
    };
  }

  public async authenticateKey(
    rawHeader: string | string[] | undefined,
    requiredScope?: PublicApiScope,
  ): Promise<AuthenticatedPublicApiKey> {
    const candidate = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const trimmed = typeof candidate === 'string' ? candidate.trim() : '';

    if (trimmed.length === 0) {
      throw new ApiHttpError(
        'UNAUTHORIZED',
        'Missing X-Api-Key header (expected sx_pub_test_* or sx_pub_live_*)',
      );
    }

    if (!PUBLIC_API_PLAINTEXT_KEY_REGEX.test(trimmed)) {
      throw new ApiHttpError('UNAUTHORIZED', 'Malformed public API key format');
    }

    const now = this.getNow();
    const keyHash = hashPublicApiKey(trimmed);
    const cacheKey = publicApiKeyRedisCacheKey(keyHash);

    let authKey: AuthenticatedPublicApiKey | null = null;
    const cachedRaw = await this.redis.get(cacheKey);
    if (cachedRaw) {
      try {
        authKey = JSON.parse(cachedRaw) as AuthenticatedPublicApiKey;
      } catch {
        authKey = null;
      }
    }

    if (!authKey) {
      const dbRow = await this.prisma.publicApiKey.findUnique({
        where: { keyHash },
        include: {
          owner: {
            select: {
              id: true,
              status: true,
              deletedAt: true,
            },
          },
        },
      });

      if (
        !dbRow ||
        dbRow.revokedAt !== null ||
        !dbRow.owner ||
        dbRow.owner.deletedAt !== null ||
        dbRow.owner.status !== 'ACTIVE'
      ) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid or revoked public API key');
      }

      const meta = await this.loadKeyMeta(dbRow.id);
      if (meta.expiresAt !== null && new Date(meta.expiresAt).getTime() <= now.getTime()) {
        throw new ApiHttpError('UNAUTHORIZED', 'Public API key has expired');
      }

      const tier = dbRow.tier as PublicApiTier;
      const tierConfig = PUBLIC_API_TIER_LIMITS[tier];
      authKey = {
        id: dbRow.id,
        ownerUserId: dbRow.ownerUserId,
        name: dbRow.name,
        keyPrefix: dbRow.keyPrefix,
        keyHash: dbRow.keyHash,
        tier,
        rateLimitPerMin:
          dbRow.rateLimitPerMin > 0
            ? dbRow.rateLimitPerMin
            : tierConfig.requestsPerMinute,
        scopes: normalizePublicApiScopes(dbRow.scopes),
      };

      await this.redis.set(
        cacheKey,
        JSON.stringify(authKey),
        'EX',
        PUBLIC_KEY_AUTH_CACHE_TTL_SEC,
      );
    }

    await this.prisma.publicApiKey
      .update({
        where: { id: authKey.id },
        data: { lastUsedAt: now },
      })
      .catch(() => undefined);

    if (requiredScope && !authKey.scopes.includes(requiredScope)) {
      throw new ApiHttpError(
        'INSUFFICIENT_SCOPE',
        `Public API key lacks required scope '${requiredScope}'`,
      );
    }

    return authKey;
  }

  private mapRowToPublicListingDto(
    row: RawPublicListingRow,
    includeDetailFields: boolean,
  ): PublicListingDto {
    const mediaList = (row.media ?? []).map(mapRawMediaToDto);
    const thumbnail = mediaList[0] ?? null;
    const isExact = row.location_precision === 'EXACT';
    const parsedBoundary =
      isExact && row.boundary_geojson ? parseGeoJsonPolygon(row.boundary_geojson) : null;
    const boundary =
      isExact && parsedBoundary
        ? {
            type: 'Polygon' as const,
            coordinates: parsedBoundary.coordinates.map((ring) =>
              ring.map(([lng, lat]) => [lng, lat] as [number, number]),
            ),
          }
        : null;

    const fairPriceBand: FairPriceBand | null =
      row.val_verdict !== null
        ? {
            verdict: row.val_verdict,
            bandMinInr: row.p25_inr,
            bandMaxInr: row.p75_inr,
            medianInr: row.median_inr,
            deltaPct:
              row.median_inr && row.median_inr > 0
                ? Number(
                    (((row.price_inr - row.median_inr) / row.median_inr) * 100).toFixed(1),
                  )
                : null,
            comparableCount: row.val_sample_size ?? 0,
            radiusKm:
              row.val_radius_used_m !== null
                ? Number((row.val_radius_used_m / 1_000).toFixed(1))
                : 5,
            windowDays: 90,
            explanation:
              row.explanation_en ?? 'Computed from nearby comparable listings.',
          }
        : null;

    const rawCandidate: Record<string, unknown> = {
      id: row.id,
      publicCode: row.public_code,
      apiVersion: PUBLIC_API_VERSION,
      modeKey: resolveModeKey(row.mode_key),
      categoryKey: row.category_key,
      listingType: row.listing_type,
      status: row.status,
      title: row.title,
      ...(includeDetailFields ? { description: row.description } : {}),
      attributes: row.attributes ? { ...row.attributes } : {},
      price: {
        amountInr: row.price_inr,
        formatted: formatInrDisplay(row.price_inr, row.listing_type),
        shortFormatted: formatShortPriceInr(row.price_inr, row.listing_type),
        negotiable: row.negotiable,
        listingType: row.listing_type,
        pricePerUnit: toPricePerUnitDisplayDto({
          categoryKey: row.category_key,
          modeKey: row.mode_key,
          listingType: row.listing_type,
          priceInr: row.price_inr,
          attributes: row.attributes,
          boundaryAreaCent: row.boundary_area_cent ?? null,
        }),
      },
      fairPriceVerdict: row.price_verdict,
      fairPriceBand,
      condition: row.condition,
      openToExchange: row.open_to_exchange,
      thumbnail,
      ...(includeDetailFields ? { media: mediaList } : {}),
      mediaCount: mediaList.length,
      cardSpecs: buildListingCardSpecs({
        categoryKey: row.category_key,
        modeKey: row.mode_key,
        listingType: row.listing_type,
        attributes: row.attributes,
        boundaryAreaCent: row.boundary_area_cent ?? null,
      }),
      localityName: row.locality_name,
      district: row.district,
      state: row.state || 'Kerala',
      publicPoint: {
        lat: Number(row.public_lat),
        lng: Number(row.public_lng),
      },
      locationPrecision: row.location_precision,
      hasBoundary: Boolean(row.has_boundary),
      boundary,
      approxRadiusMeters: isExact ? null : 450,
      riskNotice:
        row.risk_level !== 'LOW' ? { level: row.risk_level, reasons: [] } : null,
      riskSignals: (row.risk_signals ?? []).map((sig) => ({
        signalType: sig.signalType,
        riskLevel: sig.riskLevel,
      })),
      isInspected: Boolean(row.is_inspected),
      seller: {
        id: row.seller_id,
        displayName: row.seller_name,
        avatarUrl: row.seller_avatar_url,
        verifications: buildVerifications(row),
        ratingAvg:
          row.seller_rating_count > 0 && row.seller_rating_avg !== null
            ? Number(row.seller_rating_avg)
            : null,
        ratingCount: Number(row.seller_rating_count ?? 0),
        memberSince: row.seller_member_since.toISOString(),
        isProSeller: row.seller_quota_tier === 'PRO' || Boolean(row.seller_is_dealer),
      },
      canonicalWebUrl: `${this.webBaseUrl}/l/${row.public_code}`,
      publishedAt: row.published_at ? row.published_at.toISOString() : null,
      expiresAt: row.expires_at ? row.expires_at.toISOString() : null,
    };

    return redactToPublicListingDto(rawCandidate);
  }

  public async listPublicListings(
    query: PublicListingsQuery,
    tier: PublicApiTier,
  ): Promise<PublicListingsResponse> {
    if (query.sort === 'nearest' && (query.lat === undefined || query.lng === undefined)) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        "Sort 'nearest' requires both 'lat' and 'lng' query parameters",
      );
    }

    const tierMaxPage = PUBLIC_API_TIER_LIMITS[tier].maxPageSize;
    const effectiveLimit = Math.min(query.limit, tierMaxPage);
    const effectiveSort = query.sort ?? 'newest';
    const cursorObj = query.cursor ? decodeCursor(query.cursor, effectiveSort) : null;

    const clauses: Prisma.Sql[] = [
      Prisma.sql`l.status = 'ACTIVE'`,
      Prisma.sql`l.deleted_at IS NULL`,
    ];

    if (query.mode && query.mode !== 'all') {
      clauses.push(Prisma.sql`l.mode_key = ${query.mode}`);
    }

    if (query.categoryKey) {
      const prefix = `${query.categoryKey}.%`;
      clauses.push(
        Prisma.sql`(l.category_key = ${query.categoryKey} OR l.category_key LIKE ${prefix})`,
      );
    }

    if (query.listingType) {
      clauses.push(Prisma.sql`l.listing_type = ${query.listingType}::"ListingType"`);
    }

    if (query.district) {
      clauses.push(Prisma.sql`LOWER(l.district) = LOWER(${query.district})`);
    }

    if (query.localityId) {
      clauses.push(Prisma.sql`l.locality_id = ${query.localityId}::uuid`);
    }

    if (query.minPriceInr !== undefined) {
      clauses.push(Prisma.sql`l.price_inr >= ${query.minPriceInr}`);
    }

    if (query.maxPriceInr !== undefined) {
      clauses.push(Prisma.sql`l.price_inr <= ${query.maxPriceInr}`);
    }

    if (query.condition) {
      clauses.push(Prisma.sql`l.condition = ${query.condition}::"ItemCondition"`);
    }

    if (query.q && query.q.trim().length > 0) {
      const qText = query.q.trim();
      const qLike = `%${qText}%`;
      clauses.push(
        Prisma.sql`(
          l.search_tsv @@ websearch_to_tsquery('simple', ${qText})
          OR l.title ILIKE ${qLike}
          OR l.locality_name ILIKE ${qLike}
          OR l.district ILIKE ${qLike}
        )`,
      );
    }

    const hasGeoOrigin = query.lat !== undefined && query.lng !== undefined;
    const distanceExpr = hasGeoOrigin
      ? Prisma.sql`ST_Distance(
          l.public_location,
          ST_SetSRID(ST_MakePoint(${query.lng!}::double precision, ${query.lat!}::double precision), 4326)::geography
        )`
      : Prisma.sql`NULL::double precision`;

    if (hasGeoOrigin && query.radiusKm !== undefined) {
      const radiusMeters = query.radiusKm * 1_000;
      clauses.push(
        Prisma.sql`ST_DWithin(
          l.public_location,
          ST_SetSRID(ST_MakePoint(${query.lng!}::double precision, ${query.lat!}::double precision), 4326)::geography,
          ${radiusMeters}::double precision
        )`,
      );
    }

    const sortTsExpr = Prisma.sql`COALESCE(l.published_at, l.created_at)`;

    if (cursorObj) {
      if (effectiveSort === 'price_asc' && cursorObj.priceInr !== undefined) {
        clauses.push(
          Prisma.sql`(l.price_inr > ${cursorObj.priceInr} OR (l.price_inr = ${cursorObj.priceInr} AND l.id > ${cursorObj.id}::uuid))`,
        );
      } else if (effectiveSort === 'price_desc' && cursorObj.priceInr !== undefined) {
        clauses.push(
          Prisma.sql`(l.price_inr < ${cursorObj.priceInr} OR (l.price_inr = ${cursorObj.priceInr} AND l.id > ${cursorObj.id}::uuid))`,
        );
      } else if (
        effectiveSort === 'nearest' &&
        hasGeoOrigin &&
        cursorObj.distanceM !== undefined
      ) {
        clauses.push(
          Prisma.sql`(${distanceExpr} > ${cursorObj.distanceM}::double precision OR (${distanceExpr} = ${cursorObj.distanceM}::double precision AND l.id > ${cursorObj.id}::uuid))`,
        );
      } else if (cursorObj.ts !== undefined) {
        const cursorDate = new Date(cursorObj.ts);
        clauses.push(
          Prisma.sql`(${sortTsExpr} < ${cursorDate} OR (${sortTsExpr} = ${cursorDate} AND l.id > ${cursorObj.id}::uuid))`,
        );
      }
    }

    const orderBySql =
      effectiveSort === 'price_asc'
        ? Prisma.sql`l.price_inr ASC, l.id ASC`
        : effectiveSort === 'price_desc'
          ? Prisma.sql`l.price_inr DESC, l.id ASC`
          : effectiveSort === 'nearest' && hasGeoOrigin
            ? Prisma.sql`${distanceExpr} ASC, l.id ASC`
            : Prisma.sql`${sortTsExpr} DESC, l.id ASC`;

    const whereSql = Prisma.join(clauses, ' AND ');
    const takePlusOne = effectiveLimit + 1;

    const rows = await this.prisma.$queryRaw<RawPublicListingRow[]>(Prisma.sql`
      SELECT
        l.id,
        l.public_code,
        l.seller_id,
        l.mode_key,
        l.category_key,
        l.listing_type,
        l.status,
        l.title,
        l.description,
        l.price_inr,
        l.negotiable,
        l.open_to_exchange,
        l.condition,
        l.attributes,
        l.price_verdict,
        l.locality_name,
        l.district,
        COALESCE(loc.state, 'Kerala') AS state,
        l.location_precision,
        l.public_lat,
        l.public_lng,
        (l.boundary IS NOT NULL) AS has_boundary,
        CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
            THEN ST_AsGeoJSON(l.boundary::geometry)
          ELSE NULL
        END AS boundary_geojson,
        l.boundary_area_cent,
        l.risk_level,
        l.published_at,
        l.expires_at,
        l.created_at,
        ${distanceExpr} AS distance_m,
        u.display_name AS seller_name,
        u.avatar_url AS seller_avatar_url,
        u.phone_verified AS seller_phone_verified,
        u.email_verified AS seller_email_verified,
        u.govt_id_verified AS seller_govt_id_verified,
        u.rating_avg AS seller_rating_avg,
        u.rating_count AS seller_rating_count,
        u.created_at AS seller_member_since,
        u.quota_tier AS seller_quota_tier,
        u.is_dealer AS seller_is_dealer,
        pv.verdict AS val_verdict,
        pv.p25_inr,
        pv.median_inr,
        pv.p75_inr,
        pv.sample_size AS val_sample_size,
        pv.radius_used_m AS val_radius_used_m,
        pv.explanation_en,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', lm.id,
                'type', lm.type,
                'status', lm.status,
                'sortOrder', lm.sort_order,
                'urlThumb', lm.url_thumb,
                'urlCard', lm.url_card,
                'urlFull', lm.url_full,
                'width', lm.width,
                'height', lm.height,
                'durationS', lm.duration_s,
                'blurhash', lm.blurhash,
                'takenInApp', lm.taken_in_app
              )
              ORDER BY lm.sort_order ASC
            )
            FROM public.listing_media lm
            WHERE lm.listing_id = l.id
              AND lm.status = 'READY'
          ),
          '[]'::json
        ) AS media,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'signalType', rs.signal_type,
                'riskLevel', rs.risk_level
              )
              ORDER BY rs.created_at DESC
            )
            FROM public.risk_signals rs
            WHERE rs.listing_id = l.id
              AND rs.resolved_at IS NULL
          ),
          '[]'::json
        ) AS risk_signals,
        EXISTS (
          SELECT 1
          FROM public.partner_bookings pb
          WHERE pb.listing_id = l.id
            AND pb.inspection_badge_issued = true
        ) AS is_inspected
      FROM public.listings l
      INNER JOIN public.users u ON u.id = l.seller_id
      LEFT JOIN public.localities loc ON loc.id = l.locality_id
      LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
      WHERE ${whereSql}
      ORDER BY ${orderBySql}
      LIMIT ${takePlusOne}::int
    `);

    const hasMore = rows.length > effectiveLimit;
    const pageRows = hasMore ? rows.slice(0, effectiveLimit) : rows;
    const lastRow = pageRows[pageRows.length - 1];

    let nextCursor: string | null = null;
    if (hasMore && lastRow) {
      const sortTs = (lastRow.published_at ?? lastRow.created_at).toISOString();
      nextCursor = encodeCursor({
        v: 1,
        sort: effectiveSort,
        id: lastRow.id,
        ts: sortTs,
        priceInr: lastRow.price_inr,
        ...(lastRow.distance_m !== null ? { distanceM: Number(lastRow.distance_m) } : {}),
      });
    }

    const items = pageRows.map((row) => this.mapRowToPublicListingDto(row, false));

    return {
      items,
      pagination: {
        cursor: query.cursor ?? null,
        nextCursor,
        hasMore,
        limit: effectiveLimit,
      },
    };
  }

  public async getPublicListingByIdOrCode(idOrCode: string): Promise<PublicListingDto> {
    const trimmed = idOrCode.trim();
    const isUuid = UUID_REGEX.test(trimmed);
    const normalizedCode = isUuid ? null : normalizePublicCode(trimmed);
    if (!isUuid && !normalizedCode) {
      throw new ApiHttpError('NOT_FOUND', `Listing '${idOrCode}' was not found`);
    }

    const idPredicate = isUuid
      ? Prisma.sql`l.id = ${trimmed}::uuid`
      : Prisma.sql`l.public_code = ${normalizedCode!}`;

    const rows = await this.prisma.$queryRaw<RawPublicListingRow[]>(Prisma.sql`
      SELECT
        l.id,
        l.public_code,
        l.seller_id,
        l.mode_key,
        l.category_key,
        l.listing_type,
        l.status,
        l.title,
        l.description,
        l.price_inr,
        l.negotiable,
        l.open_to_exchange,
        l.condition,
        l.attributes,
        l.price_verdict,
        l.locality_name,
        l.district,
        COALESCE(loc.state, 'Kerala') AS state,
        l.location_precision,
        l.public_lat,
        l.public_lng,
        (l.boundary IS NOT NULL) AS has_boundary,
        CASE
          WHEN l.location_precision = 'EXACT' AND l.boundary IS NOT NULL
            THEN ST_AsGeoJSON(l.boundary::geometry)
          ELSE NULL
        END AS boundary_geojson,
        l.boundary_area_cent,
        l.risk_level,
        l.published_at,
        l.expires_at,
        l.created_at,
        NULL::double precision AS distance_m,
        u.display_name AS seller_name,
        u.avatar_url AS seller_avatar_url,
        u.phone_verified AS seller_phone_verified,
        u.email_verified AS seller_email_verified,
        u.govt_id_verified AS seller_govt_id_verified,
        u.rating_avg AS seller_rating_avg,
        u.rating_count AS seller_rating_count,
        u.created_at AS seller_member_since,
        u.quota_tier AS seller_quota_tier,
        u.is_dealer AS seller_is_dealer,
        pv.verdict AS val_verdict,
        pv.p25_inr,
        pv.median_inr,
        pv.p75_inr,
        pv.sample_size AS val_sample_size,
        pv.radius_used_m AS val_radius_used_m,
        pv.explanation_en,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', lm.id,
                'type', lm.type,
                'status', lm.status,
                'sortOrder', lm.sort_order,
                'urlThumb', lm.url_thumb,
                'urlCard', lm.url_card,
                'urlFull', lm.url_full,
                'width', lm.width,
                'height', lm.height,
                'durationS', lm.duration_s,
                'blurhash', lm.blurhash,
                'takenInApp', lm.taken_in_app
              )
              ORDER BY lm.sort_order ASC
            )
            FROM public.listing_media lm
            WHERE lm.listing_id = l.id
              AND lm.status = 'READY'
          ),
          '[]'::json
        ) AS media,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'signalType', rs.signal_type,
                'riskLevel', rs.risk_level
              )
              ORDER BY rs.created_at DESC
            )
            FROM public.risk_signals rs
            WHERE rs.listing_id = l.id
              AND rs.resolved_at IS NULL
          ),
          '[]'::json
        ) AS risk_signals,
        EXISTS (
          SELECT 1
          FROM public.partner_bookings pb
          WHERE pb.listing_id = l.id
            AND pb.inspection_badge_issued = true
        ) AS is_inspected
      FROM public.listings l
      INNER JOIN public.users u ON u.id = l.seller_id
      LEFT JOIN public.localities loc ON loc.id = l.locality_id
      LEFT JOIN public.price_valuations pv ON pv.listing_id = l.id
      WHERE ${idPredicate}
        AND l.status IN ('ACTIVE', 'RESERVED')
        AND l.deleted_at IS NULL
      LIMIT 1
    `);

    const row = rows[0];
    if (!row) {
      throw new ApiHttpError('NOT_FOUND', `Listing '${idOrCode}' was not found`);
    }

    return this.mapRowToPublicListingDto(row, true);
  }
}

