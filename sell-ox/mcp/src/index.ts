import { fileURLToPath } from 'node:url';
import { CANONICAL_MODES, createLogger, PAGINATION, parseEnv } from '@sellox/config';
import { disconnectDb, getPrismaClient } from '@sellox/db';
import {
  McpAuditWriter,
  type PrismaMcpAuditLogDelegateLike,
} from './audit/audit-writer.js';
import {
  type PrismaApiTokenDelegateLike,
  createPrismaPatTokenRepository,
} from './auth/patAuth.js';
import {
  type PrismaOAuthConsentDelegateLike,
  createClientPolicyResolver,
  createPrismaClientPolicyRepository,
} from './auth/clientPolicy.js';
import {
  MCP_SERVER_VERSION,
  type McpServerInstance,
  createMcpHttpServer,
} from './server.js';
import {
  type McpCategorySchemaRecord,
  type McpMarketStatsResult,
  type McpModeRecord,
  type McpRawListingRecord,
  type McpReadToolsDataSource,
  registerPhase1McpTools,
} from './tools/registry.js';
import {
  McpExportIncompleteError,
  type McpHeatmapCell,
  type McpPhase2ReadDataSource,
  type McpPriceEstimateResult,
  type McpPriceTrendPoint,
  type McpRiskAssessmentResult,
  registerPhase2ReadTools,
} from './tools/p2ReadTools.js';
import { registerPhase2WriteTools } from './tools/p2WriteTools.js';
import { registerPhase3WriteTools } from './tools/sendMessage.js';
import { registerAiTools } from './tools/aiTools.js';
import { createInternalMcpBridgeClient } from './bridge/internalClient.js';
import {
  DEFAULT_LOCALITIES,
  type SelloxLocalitySummary,
  registerSelloxResources,
} from './resources/index.js';
import { registerSelloxPrompts } from './prompts/index.js';
import { McpToolRegistry } from './transport/streamableHttp.js';

export * from './auth/patAuth.js';
export * from './auth/clientPolicy.js';
export * from './oauth/index.js';
export * from './ratelimit/quotaLua.js';
export * from './transport/sessionStore.js';
export * from './transport/streamableHttp.js';
export * from './server.js';
export * from './audit/audit-writer.js';
export * from './redact/dtoRedactor.js';
export * from './redact/sanitizer.js';
export * from './bridge/internalClient.js';
export * from './elicitation/index.js';
export * from './resources/index.js';
export * from './prompts/index.js';
export * from './tools/registry.js';
export * from './tools/p2ReadTools.js';
export * from './tools/p2WriteTools.js';
export * from './tools/sendMessage.js';
export * from './tools/aiTools.js';

export const DEFAULT_API_INTERNAL_BASE_URL = 'http://127.0.0.1:4100' as const;
export const DEFAULT_API_FETCH_TIMEOUT_MS = 8_000 as const;

export interface McpLiveDataSourceOptions {
  readonly baseUrl?: string;
  readonly internalToken?: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

interface ApiEnvelope<T> {
  readonly ok: boolean;
  readonly status: number;
  readonly data: T | null;
  readonly meta: Record<string, unknown>;
}

function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? DEFAULT_API_INTERNAL_BASE_URL).trim().replace(/\/+$/, '');
  if (!trimmed) {
    return DEFAULT_API_INTERNAL_BASE_URL;
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

function createApiFetcher(options: McpLiveDataSourceOptions = {}) {
  const baseUrl = normalizeApiBaseUrl(
    options.baseUrl ?? process.env.API_INTERNAL_BASE_URL ?? DEFAULT_API_INTERNAL_BASE_URL,
  );
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_FETCH_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const internalToken = options.internalToken;

  return async function apiFetch<T = unknown>(params: {
    readonly method?: 'GET' | 'POST';
    readonly path: string;
    readonly query?: Record<string, string | number | boolean | undefined>;
    readonly body?: Record<string, unknown>;
    readonly lang?: string;
    readonly actorUserId?: string | null;
  }): Promise<ApiEnvelope<T>> {
    const cleanPath = params.path.startsWith('/') ? params.path : `/${params.path}`;
    const url = new URL(`${baseUrl}${cleanPath}`);

    if (params.query) {
      for (const [k, v] of Object.entries(params.query)) {
        if (v !== undefined && v !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Accept-Language': params.lang ?? 'en',
    };
    if (internalToken) {
      headers['X-Internal-Mcp-Token'] = internalToken;
    }
    if (params.actorUserId) {
      headers['X-Actor-User-Id'] = params.actorUserId;
    }
    if (params.method === 'POST') {
      headers['Content-Type'] = 'application/json';
    }

    try {
      const response = await fetchImpl(url.toString(), {
        method: params.method ?? 'GET',
        headers,
        body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });

      const text = await response.text();
      let parsed: Record<string, unknown> | null = null;
      if (text.length > 0) {
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        return { ok: false, status: response.status, data: null, meta: {} };
      }

      const data =
        parsed && 'data' in parsed && parsed.data !== undefined
          ? (parsed.data as T)
          : ((parsed ?? null) as T | null);
      const meta =
        parsed && typeof parsed.meta === 'object' && parsed.meta !== null
          ? (parsed.meta as Record<string, unknown>)
          : {};

      return { ok: true, status: response.status, data, meta };
    } catch {
      return { ok: false, status: 502, data: null, meta: {} };
    }
  };
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asNullableNumber(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

/**
 * Normalizes a live `/v1/search`, `/v1/map/listings`, `/v1/listings/:id`, or
 * `/v1/me/listings` DTO into the canonical `McpRawListingRecord` shape while
 * preserving `boundary`, `boundaryAreaCent`, `attributes`, `media`, and `externalVideoUrl`.
 */
function mapApiListingToMcpRecord(rawInput: unknown): McpRawListingRecord {
  const raw = asRecord(rawInput);
  const priceObj = asRecord(raw.price);
  const publicLoc = asRecord(raw.publicLocation ?? raw.location);
  const sellerRaw = asRecord(raw.seller ?? raw.sellerSummary);
  const statsRaw = asRecord(raw.stats ?? raw.sellerStats);
  const mediaArr = Array.isArray(raw.media)
    ? (raw.media.filter((m) => m && typeof m === 'object') as Record<string, unknown>[])
    : [];

  const rawListingType = asString(raw.listingType ?? priceObj.listingType, 'SALE').toUpperCase();
  const listingType: 'SALE' | 'RENT' | 'GIVEAWAY' =
    rawListingType === 'RENT' || rawListingType === 'GIVEAWAY' ? rawListingType : 'SALE';

  const rawVerdict = asString(
    raw.fairPriceVerdict ?? raw.priceVerdict ?? asRecord(raw.fairPriceBand).verdict,
    'UNKNOWN',
  ).toUpperCase();
  const fairPriceVerdict: 'GOOD' | 'FAIR' | 'HIGH' | 'UNKNOWN' =
    rawVerdict === 'GOOD' || rawVerdict === 'FAIR' || rawVerdict === 'HIGH'
      ? rawVerdict
      : 'UNKNOWN';

  const rawPrecision = asString(raw.locationPrecision ?? publicLoc.precision, 'APPROXIMATE').toUpperCase();
  const locationPrecision: 'EXACT' | 'APPROXIMATE' =
    rawPrecision === 'EXACT' ? 'EXACT' : 'APPROXIMATE';

  const boundary =
    raw.boundary && typeof raw.boundary === 'object' && !Array.isArray(raw.boundary)
      ? (raw.boundary as Record<string, unknown>)
      : null;

  const thumbnailUrl =
    typeof raw.thumbnailUrl === 'string'
      ? raw.thumbnailUrl
      : typeof mediaArr[0]?.thumbUrl === 'string'
        ? String(mediaArr[0].thumbUrl)
        : typeof mediaArr[0]?.url === 'string'
          ? String(mediaArr[0].url)
          : null;

  const sellerVerifications = Array.isArray(sellerRaw.verifications)
    ? sellerRaw.verifications.filter((v): v is string => typeof v === 'string')
    : [];

  const qna = Array.isArray(raw.qna)
    ? raw.qna
        .filter((q) => q && typeof q === 'object')
        .map((q) => {
          const qr = q as Record<string, unknown>;
          return {
            question: asString(qr.question),
            answer: typeof qr.answer === 'string' ? qr.answer : null,
            answeredAt: typeof qr.answeredAt === 'string' ? qr.answeredAt : null,
          };
        })
    : undefined;

  const cardSpecs = Array.isArray(raw.cardSpecs)
    ? raw.cardSpecs
        .filter((s) => s && typeof s === 'object')
        .map((s) => {
          const sr = s as Record<string, unknown>;
          return {
            key: asString(sr.key),
            label: asString(sr.label),
            valueText: asString(sr.valueText),
          };
        })
    : undefined;

  const riskNoticeRaw = asRecord(raw.riskNotice);
  const riskNotice =
    typeof riskNoticeRaw.level === 'string'
      ? {
          level: riskNoticeRaw.level,
          reasons: Array.isArray(riskNoticeRaw.reasons)
            ? riskNoticeRaw.reasons.filter((r): r is string => typeof r === 'string')
            : [],
        }
      : null;

  return {
    id: asString(raw.id ?? raw.listingId),
    publicCode: asString(raw.publicCode, asString(raw.id).slice(0, 8)),
    sellerId: asString(raw.sellerId ?? sellerRaw.id),
    modeKey: asString(raw.modeKey, 'all'),
    categoryKey: asString(raw.categoryKey),
    listingType,
    status: asString(raw.status, 'ACTIVE'),
    title: asString(raw.title),
    description: typeof raw.description === 'string' ? raw.description : undefined,
    priceInr: asNumber(raw.priceInr ?? priceObj.amountInr, 0),
    negotiable: Boolean(raw.negotiable ?? priceObj.negotiable ?? true),
    openToExchange: Boolean(raw.openToExchange ?? false),
    condition: typeof raw.condition === 'string' ? raw.condition : null,
    fairPriceVerdict,
    attributes: asRecord(raw.attributes),
    ...(cardSpecs ? { cardSpecs } : {}),
    localityName: asString(raw.localityName, asString(asRecord(raw.locality).name)),
    district: asString(raw.district, asString(asRecord(raw.locality).district)),
    publicLat: asNumber(raw.publicLat ?? publicLoc.lat, 0),
    publicLng: asNumber(raw.publicLng ?? publicLoc.lng, 0),
    locationPrecision,
    approxRadiusMeters: asNullableNumber(raw.approxRadiusMeters ?? publicLoc.approxRadiusMeters),
    hasBoundary: Boolean(raw.hasBoundary ?? boundary !== null),
    boundary,
    boundaryAreaCent: asNullableNumber(raw.boundaryAreaCent),
    distanceMeters: asNullableNumber(raw.distanceMeters),
    etaMinutes: asNullableNumber(raw.etaMinutes),
    thumbnailUrl,
    media: mediaArr,
    mediaCount: asNumber(raw.mediaCount, mediaArr.length),
    externalVideoUrl: typeof raw.externalVideoUrl === 'string' ? raw.externalVideoUrl : null,
    isPromoted: Boolean(raw.isPromoted ?? false),
    fairPriceBand:
      raw.fairPriceBand && typeof raw.fairPriceBand === 'object'
        ? (raw.fairPriceBand as Record<string, unknown>)
        : null,
    priceChangeCount: asNumber(raw.priceChangeCount, 0),
    relistCount: asNumber(raw.relistCount, 0),
    riskNotice,
    seller: {
      id: asString(sellerRaw.id, asString(raw.sellerId)),
      displayName: asString(sellerRaw.displayName, 'Sell-Ox Seller'),
      verifications: sellerVerifications,
      ratingAvg: asNullableNumber(sellerRaw.ratingAvg),
      ratingCount: asNumber(sellerRaw.ratingCount, 0),
      soldCount: asNumber(sellerRaw.soldCount, 0),
      responseTimeMinutes: asNullableNumber(sellerRaw.responseTimeMinutes),
      memberSince: typeof sellerRaw.memberSince === 'string' ? sellerRaw.memberSince : undefined,
      isProSeller: Boolean(sellerRaw.isProSeller ?? false),
    },
    ...(qna ? { qna } : {}),
    stats: {
      views: asNumber(statsRaw.views, 0),
      saves: asNumber(statsRaw.saves, 0),
      chats: asNumber(statsRaw.chats, 0),
      pendingOffers: asNumber(statsRaw.pendingOffers, 0),
      priceHint: typeof statsRaw.priceHint === 'string' ? statsRaw.priceHint : null,
    },
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : null,
    expiresAt: typeof raw.expiresAt === 'string' ? raw.expiresAt : null,
  };
}

/**
 * Creates a live HTTP-backed Phase 1 `McpReadToolsDataSource` querying `@sellox/api`
 * `/v1/*` REST endpoints with timeout and graceful fallback.
 * Never writes directly to core marketplace tables.
 */
export function createPhase1McpDataSource(
  options: McpLiveDataSourceOptions = {},
): McpReadToolsDataSource {
  const apiFetch = createApiFetcher(options);

  return {
    async listModes({ includeDisabled, lang }) {
      const [modesRes, catsRes] = await Promise.all([
        apiFetch<unknown[]>({
          path: '/v1/modes',
          query: includeDisabled ? { includeDisabled: true } : undefined,
          lang,
        }),
        apiFetch<unknown[]>({
          path: '/v1/categories',
          lang,
        }),
      ]);

      const categoriesByMode = new Map<
        string,
        Array<{ readonly key: string; readonly nameEn: string; readonly nameMl: string }>
      >();
      if (catsRes.ok && Array.isArray(catsRes.data)) {
        for (const rawCat of catsRes.data) {
          const cat = asRecord(rawCat);
          const modeKey = asString(cat.modeKey);
          const key = asString(cat.key);
          if (!modeKey || !key) continue;
          const nameObj = asRecord(cat.name);
          const list = categoriesByMode.get(modeKey) ?? [];
          list.push({
            key,
            nameEn: asString(cat.nameEn ?? nameObj.en ?? cat.name, key),
            nameMl: asString(cat.nameMl ?? nameObj.ml ?? cat.nameEn ?? cat.name, key),
          });
          categoriesByMode.set(modeKey, list);
        }
      }

      if (modesRes.ok && Array.isArray(modesRes.data) && modesRes.data.length > 0) {
        return modesRes.data.map((rawMode): McpModeRecord => {
          const m = asRecord(rawMode);
          const key = asString(m.key);
          const nameObj = asRecord(m.name);
          const fallback = CANONICAL_MODES.find((c) => c.key === key);
          return {
            key,
            nameEn: asString(m.nameEn ?? nameObj.en ?? m.name, fallback?.nameEn ?? key),
            nameMl: asString(m.nameMl ?? nameObj.ml ?? m.nameEn, fallback?.nameMl ?? key),
            themePrimary: asString(
              m.themePrimary ?? m.themePrimaryHex,
              fallback?.themePrimaryHex ?? '#2563EB',
            ),
            defaultRadiusKm: asNumber(m.defaultRadiusKm, fallback?.defaultRadiusKm ?? 10),
            enabled: typeof m.enabled === 'boolean' ? m.enabled : true,
            isVirtual: Boolean(m.isVirtual ?? key === 'all'),
            categories: categoriesByMode.get(key) ?? [],
          };
        });
      }

      // Fallback when API is unreachable (e.g. offline unit tests) — return all canonical modes
      return CANONICAL_MODES.map((mode) => ({
        key: mode.key,
        nameEn: mode.nameEn,
        nameMl: mode.nameMl,
        themePrimary: mode.themePrimaryHex,
        defaultRadiusKm: mode.defaultRadiusKm,
        enabled: true,
        isVirtual: mode.isVirtual,
        categories: categoriesByMode.get(mode.key) ?? [],
      }));
    },

    async getCategorySchema({ categoryKey, lang }) {
      const res = await apiFetch<Record<string, unknown>>({
        path: `/v1/categories/${encodeURIComponent(categoryKey)}/schema`,
        lang,
      });
      if (!res.ok || !res.data) {
        return null;
      }
      const d = res.data;
      const nameObj = asRecord(d.name);
      const schema: McpCategorySchemaRecord = {
        categoryKey: asString(d.categoryKey, categoryKey),
        modeKey: asString(d.modeKey, categoryKey.split('.')[0] ?? 'all'),
        schemaVersion: asNumber(d.schemaVersion, 1),
        name: {
          en: asString(nameObj.en ?? d.nameEn, categoryKey),
          ml: asString(nameObj.ml ?? d.nameMl ?? nameObj.en, categoryKey),
        },
        allowedListingTypes: Array.isArray(d.allowedListingTypes)
          ? d.allowedListingTypes.filter((v): v is string => typeof v === 'string')
          : ['SALE'],
        requiresCondition: Boolean(d.requiresCondition ?? true),
        supportsBoundary: Boolean(d.supportsBoundary ?? false),
        fairPriceModelKey: asString(d.fairPriceModelKey, 'default'),
        fields: Array.isArray(d.fields)
          ? (d.fields.filter((f) => f && typeof f === 'object') as Record<string, unknown>[])
          : [],
        filterableFacets: Array.isArray(d.filterableFacets)
          ? d.filterableFacets.filter((v): v is string => typeof v === 'string')
          : [],
      };
      return schema;
    },

    async searchListings(params) {
      let lat = params.lat;
      let lng = params.lng;
      let resolvedLocality: {
        readonly name: string;
        readonly lat: number;
        readonly lng: number;
        readonly radiusKm: number;
      } | null = null;

      // Resolve locality name to coordinates when lat/lng are not explicitly provided
      if (params.locality && (lat === undefined || lng === undefined)) {
        const locRes = await apiFetch<unknown[]>({
          path: '/v1/localities/search',
          query: { q: params.locality, limit: 1 },
          lang: params.lang,
        });
        if (locRes.ok && Array.isArray(locRes.data) && locRes.data.length > 0) {
          const first = asRecord(locRes.data[0]);
          const locLat = asNullableNumber(first.lat ?? asRecord(first.center).lat);
          const locLng = asNullableNumber(first.lng ?? asRecord(first.center).lng);
          if (locLat !== null && locLng !== null) {
            lat = locLat;
            lng = locLng;
            resolvedLocality = {
              name: asString(first.name, params.locality),
              lat: locLat,
              lng: locLng,
              radiusKm: params.radiusKm ?? asNumber(first.defaultRadiusKm, 10),
            };
          }
        }
      }

      const query: Record<string, string | number | boolean | undefined> = {
        mode: params.mode && params.mode !== 'all' ? params.mode : undefined,
        category: params.categoryKey,
        listingType: params.listingType,
        q: params.q,
        priceMin: params.priceMinInr,
        priceMax: params.priceMaxInr,
        condition:
          params.conditions && params.conditions.length > 0
            ? params.conditions.join(',')
            : undefined,
        lat,
        lng,
        radiusKm: lat !== undefined && lng !== undefined ? (params.radiusKm ?? 10) : undefined,
        sort: params.sort,
        limit: params.limit,
        cursor: params.cursor,
      };

      if (params.attributeFilters) {
        for (const [k, v] of Object.entries(params.attributeFilters)) {
          if (v === undefined || v === null) continue;
          if (Array.isArray(v)) {
            query[`attr.${k}`] = v.join(',');
          } else if (typeof v === 'object') {
            const range = v as { min?: number; max?: number };
            if (range.min !== undefined) query[`attr.${k}.min`] = range.min;
            if (range.max !== undefined) query[`attr.${k}.max`] = range.max;
          } else {
            query[`attr.${k}`] = String(v);
          }
        }
      }

      const res = await apiFetch<unknown[]>({
        path: '/v1/search',
        query,
        lang: params.lang,
        actorUserId: params.viewerId,
      });

      if (!res.ok) {
        return {
          items: [],
          resolvedLocality,
          nextCursor: null,
          hasMore: false,
          totalApprox: 0,
          failedStatus: res.status,
        };
      }

      const rawItems = Array.isArray(res.data) ? res.data : [];
      return {
        items: rawItems.map(mapApiListingToMcpRecord),
        resolvedLocality,
        nextCursor: typeof res.meta.nextCursor === 'string' ? res.meta.nextCursor : null,
        hasMore: Boolean(res.meta.hasMore),
        totalApprox: asNumber(res.meta.totalApprox, rawItems.length),
      };
    },

    async nearbyListings(params) {
      const res = await apiFetch<unknown[]>({
        path: '/v1/search',
        query: {
          lat: params.lat,
          lng: params.lng,
          radiusKm: params.radiusKm,
          sort: 'nearest',
          mode: params.mode && params.mode !== 'all' ? params.mode : undefined,
          category: params.categoryKey,
          listingType: params.listingType,
          priceMax: params.priceMaxInr,
          limit: params.limit,
          cursor: params.cursor,
        },
        lang: params.lang,
        actorUserId: params.viewerId,
      });

      if (!res.ok) {
        return {
          items: [],
          nextCursor: null,
          hasMore: false,
          totalApprox: 0,
        };
      }

      const rawItems = Array.isArray(res.data) ? res.data : [];
      return {
        items: rawItems.map(mapApiListingToMcpRecord),
        nextCursor: typeof res.meta.nextCursor === 'string' ? res.meta.nextCursor : null,
        hasMore: Boolean(res.meta.hasMore),
        totalApprox: asNumber(res.meta.totalApprox, rawItems.length),
      };
    },

    async getListing({ listingId, viewerId, lang }) {
      const res = await apiFetch<Record<string, unknown>>({
        path: `/v1/listings/${encodeURIComponent(listingId)}`,
        lang,
        actorUserId: viewerId,
      });
      if (!res.ok || !res.data) {
        return null;
      }
      return mapApiListingToMcpRecord(res.data);
    },

    async getListingsByIds({ listingIds, viewerId, lang }) {
      const settled = await Promise.all(
        listingIds.map(async (id) => {
          const res = await apiFetch<Record<string, unknown>>({
            path: `/v1/listings/${encodeURIComponent(id)}`,
            lang,
            actorUserId: viewerId,
          });
          return res.ok && res.data ? mapApiListingToMcpRecord(res.data) : null;
        }),
      );
      return settled.filter((item): item is McpRawListingRecord => item !== null);
    },

    async getMarketStats(params) {
      const res = await apiFetch<Record<string, unknown>>({
        path: '/v1/intel/market-stats',
        query: {
          categoryKey: params.categoryKey,
          listingType: params.listingType,
          district: params.locality,
          lat: params.lat,
          lng: params.lng,
          radiusKm: params.radiusKm,
          windowDays: params.windowDays,
        },
        lang: params.lang,
      });
      if (!res.ok || !res.data) {
        return null;
      }
      const d = res.data;
      const ppuRaw = asRecord(d.pricePerUnit);
      const result: McpMarketStatsResult = {
        categoryKey: asString(d.categoryKey, params.categoryKey),
        areaLabel: asString(d.areaLabel ?? d.district, params.locality ?? 'India'),
        windowDays: asNumber(d.windowDays, params.windowDays),
        insufficientSample: Boolean(d.insufficientSample),
        activeCount: asNumber(d.activeCount, 0),
        soldCount: asNumber(d.soldCount, 0),
        p25PriceInr: asNullableNumber(d.p25PriceInr),
        medianPriceInr: asNullableNumber(d.medianPriceInr),
        p75PriceInr: asNullableNumber(d.p75PriceInr),
        avgDaysOnMarket: asNullableNumber(d.avgDaysOnMarket),
        pricePerUnit:
          ppuRaw.unit === 'cent' || ppuRaw.unit === 'sqft'
            ? {
                unit: ppuRaw.unit,
                p25: asNullableNumber(ppuRaw.p25),
                median: asNullableNumber(ppuRaw.median),
                p75: asNullableNumber(ppuRaw.p75),
              }
            : null,
      };
      return result;
    },

    async listMyListings(params) {
      const query = {
        status: params.status !== 'ALL' ? params.status : undefined,
        mode: params.mode,
        limit: params.limit,
        cursor: params.cursor,
      };

      let res = await apiFetch<unknown[]>({
        path: '/v1/me/listings',
        query,
        lang: params.lang,
        actorUserId: params.ownerUserId,
      });
      if (!res.ok && res.status === 404) {
        res = await apiFetch<unknown[]>({
          path: '/v1/listings/mine',
          query,
          lang: params.lang,
          actorUserId: params.ownerUserId,
        });
      }

      if (!res.ok) {
        return {
          quota: { activeUsed: 0, activeLimit: 10, draftCount: 0 },
          items: [],
          nextCursor: null,
          hasMore: false,
        };
      }

      const rawItems = Array.isArray(res.data) ? res.data : [];
      const items = rawItems.map(mapApiListingToMcpRecord);
      const activeUsed = items.filter((i) => i.status === 'ACTIVE').length;
      const draftCount = items.filter((i) => i.status === 'DRAFT').length;
      const quotaMeta = asRecord(res.meta.quota);

      return {
        quota: {
          activeUsed: asNumber(quotaMeta.activeUsed, activeUsed),
          activeLimit: asNumber(quotaMeta.activeLimit, 10),
          draftCount: asNumber(quotaMeta.draftCount, draftCount),
        },
        items,
        nextCursor: typeof res.meta.nextCursor === 'string' ? res.meta.nextCursor : null,
        hasMore: Boolean(res.meta.hasMore),
      };
    },
  };
}

/**
 * Creates a live HTTP-backed Phase 2 `McpPhase2ReadDataSource` wired to
 * `/v1/search/parse`, `/v1/map/listings`, `/v1/listings/:id/similar`,
 * `/v1/search/image`, `/v1/intel/price-estimate`, `/v1/intel/price-trend`,
 * `/v1/map/heatmap`, and `/v1/listings/:id/price-insight`.
 */
export function createPhase2McpDataSource(
  dataSource: McpReadToolsDataSource,
  options: McpLiveDataSourceOptions = {},
): McpPhase2ReadDataSource {
  const apiFetch = createApiFetcher(options);
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_API_FETCH_TIMEOUT_MS;

  return {
    async searchListingsNl({ query, locality, mode, limit, viewerId }) {
      const parseRes = await apiFetch<Record<string, unknown>>({
        method: 'POST',
        path: '/v1/search/parse',
        body: { query },
        actorUserId: viewerId,
      });

      const parsedData = parseRes.ok && parseRes.data ? parseRes.data : {};
      const parsedFilters =
        typeof parsedData.filters === 'object' && parsedData.filters !== null
          ? (parsedData.filters as Record<string, unknown>)
          : parsedData;

      const resolvedMode =
        mode ?? (typeof parsedFilters.mode === 'string' ? parsedFilters.mode : 'all');
      const resolvedCategory =
        typeof parsedFilters.category === 'string' ? parsedFilters.category : undefined;
      const resolvedListingType =
        typeof parsedFilters.listingType === 'string' &&
        (parsedFilters.listingType === 'SALE' ||
          parsedFilters.listingType === 'RENT' ||
          parsedFilters.listingType === 'GIVEAWAY')
          ? parsedFilters.listingType
          : undefined;
      const resolvedPriceMin = asNullableNumber(parsedFilters.priceMin) ?? undefined;
      const resolvedPriceMax = asNullableNumber(parsedFilters.priceMax) ?? undefined;
      const resolvedLocality =
        locality ?? (typeof parsedFilters.locality === 'string' ? parsedFilters.locality : undefined);
      const resolvedQ =
        typeof parsedFilters.q === 'string' && parsedFilters.q.trim().length > 0
          ? parsedFilters.q.trim()
          : query;

      const searchRes = await dataSource.searchListings({
        mode: resolvedMode,
        categoryKey: resolvedCategory,
        listingType: resolvedListingType,
        q: resolvedQ,
        priceMinInr: resolvedPriceMin,
        priceMaxInr: resolvedPriceMax,
        locality: resolvedLocality,
        sort: 'relevance',
        limit,
        viewerId,
        lang: 'en',
      });

      return {
        items: searchRes.items,
        parsedFilters,
      };
    },

    async searchInArea({ mode, categoryKey, bbox, limit, viewerId }) {
      const res = await apiFetch<Record<string, unknown>>({
        path: '/v1/map/listings',
        query: {
          bbox: bbox.join(','),
          zoom: 13,
          mode: mode && mode !== 'all' ? mode : undefined,
          category: categoryKey,
          limit,
        },
        actorUserId: viewerId,
      });

      if (!res.ok || !res.data) {
        return [];
      }

      const rawItems = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data.listings)
          ? res.data.listings
          : Array.isArray(res.data.items)
            ? res.data.items
            : Array.isArray(res.data.pins)
              ? res.data.pins
              : [];

      return rawItems.slice(0, limit).map(mapApiListingToMcpRecord);
    },

    async findSimilar({ listingId, imageUrl, mode, limit, viewerId }) {
      if (listingId) {
        const res = await apiFetch<Record<string, unknown> | unknown[]>({
          path: `/v1/listings/${encodeURIComponent(listingId)}/similar`,
          query: { limit },
          actorUserId: viewerId,
        });
        if (!res.ok || !res.data) {
          return [];
        }
        const rawItems = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data.similar)
            ? res.data.similar
            : Array.isArray(res.data.items)
              ? res.data.items
              : [];
        return rawItems.slice(0, limit).map(mapApiListingToMcpRecord);
      }

      if (imageUrl) {
        try {
          const imgRes = await fetchImpl(imageUrl, {
            signal: AbortSignal.timeout(timeoutMs),
          });
          if (!imgRes.ok) {
            return [];
          }
          const contentType = (imgRes.headers.get('content-type') ?? 'image/jpeg')
            .split(';')[0]!
            .trim()
            .toLowerCase();
          const mimeType =
            contentType === 'image/png' || contentType === 'image/webp'
              ? contentType
              : 'image/jpeg';
          const bytes = Buffer.from(await imgRes.arrayBuffer());
          const searchRes = await apiFetch<Record<string, unknown>>({
            method: 'POST',
            path: '/v1/search/image',
            body: {
              mimeType,
              imageBase64: bytes.toString('base64'),
              ...(mode ? { modeKey: mode } : {}),
              limit,
            },
            actorUserId: viewerId,
          });
          if (!searchRes.ok || !searchRes.data) {
            return [];
          }
          const matches = Array.isArray(searchRes.data.matches)
            ? searchRes.data.matches
            : Array.isArray(searchRes.data.items)
              ? searchRes.data.items
              : [];
          const listingIds = matches
            .map((m) => asString(asRecord(m).listingId ?? asRecord(m).id))
            .filter(Boolean)
            .slice(0, limit);
          if (listingIds.length === 0) {
            return [];
          }
          return dataSource.getListingsByIds({ listingIds, viewerId, lang: 'en' });
        } catch {
          return [];
        }
      }

      return [];
    },

    async exportListings({ mode, categoryKey, locality, maxRows, viewerId }) {
      const collected: McpRawListingRecord[] = [];
      let cursor: string | undefined;

      while (collected.length < maxRows) {
        const pageSize = Math.min(PAGINATION.MAX_LIMIT, maxRows - collected.length);
        const page = await dataSource.searchListings({
          mode: mode ?? 'all',
          categoryKey,
          locality,
          sort: 'newest',
          limit: pageSize,
          cursor,
          viewerId,
          lang: 'en',
        });
        if (page.failedStatus !== undefined) {
          // A missing page must not look like the end of the results
          throw new McpExportIncompleteError(page.failedStatus);
        }
        collected.push(...page.items);
        if (!page.hasMore || !page.nextCursor || page.items.length === 0) {
          break;
        }
        cursor = page.nextCursor;
      }

      return collected.slice(0, maxRows);
    },

    async estimatePrice({ categoryKey, locality, attributes }) {
      const attrs = attributes ?? {};
      const res = await apiFetch<Record<string, unknown>>({
        path: '/v1/intel/price-estimate',
        query: {
          categoryKey,
          district: locality,
          areaSqft: asNullableNumber(attrs.built_up_sqft ?? attrs.areaSqft) ?? undefined,
          areaCent: asNullableNumber(attrs.area_cent ?? attrs.areaCent) ?? undefined,
          areaAcre: asNullableNumber(attrs.area_acre ?? attrs.areaAcre) ?? undefined,
          odometerKm: asNullableNumber(attrs.odometer_km ?? attrs.odometerKm) ?? undefined,
        },
      });
      if (!res.ok || !res.data) {
        return null;
      }
      const band = asRecord(res.data.band);
      const insight = asRecord(res.data.insight);
      const sampleSize = asNumber(insight.sampleCount ?? band.comparableCount, 0);
      const confidenceNum = asNullableNumber(insight.confidence);
      const confidence: McpPriceEstimateResult['confidence'] =
        insight.suppressed === true || sampleSize < 3
          ? 'INSUFFICIENT'
          : confidenceNum !== null && confidenceNum >= 0.75
            ? 'HIGH'
            : confidenceNum !== null && confidenceNum >= 0.45
              ? 'MEDIUM'
              : 'LOW';

      return {
        categoryKey: asString(res.data.categoryKey, categoryKey),
        areaLabel: locality ?? 'India',
        sampleSize,
        lowInr: asNullableNumber(insight.p25Inr ?? band.bandMinInr),
        medianInr: asNullableNumber(insight.medianInr ?? band.medianInr),
        highInr: asNullableNumber(insight.p75Inr ?? band.bandMaxInr),
        confidence,
      };
    },

    async getPriceTrend({ categoryKey, locality, months }) {
      const res = await apiFetch<Record<string, unknown>>({
        path: '/v1/intel/price-trend',
        query: {
          categoryKey,
          district: locality,
          months,
        },
      });
      if (!res.ok || !res.data || !Array.isArray(res.data.points)) {
        return [];
      }
      return res.data.points
        .filter((p) => p && typeof p === 'object')
        .map((p): McpPriceTrendPoint => {
          const pt = p as Record<string, unknown>;
          return {
            period: asString(pt.periodStart ?? pt.period),
            medianInr: asNumber(pt.medianInr, 0),
            count: asNumber(pt.sampleCount ?? pt.count, 0),
          };
        });
    },

    async getAreaHeatmap({ categoryKey, mode, bbox }) {
      const res = await apiFetch<Record<string, unknown>>({
        path: '/v1/map/heatmap',
        query: {
          categoryKey,
          modeKey: mode,
          bbox: bbox.join(','),
        },
      });
      if (!res.ok || !res.data || !Array.isArray(res.data.cells)) {
        return [];
      }
      return res.data.cells
        .filter((c) => c && typeof c === 'object')
        .map((c): McpHeatmapCell => {
          const cell = c as Record<string, unknown>;
          const center = asRecord(cell.center);
          return {
            cellId: asString(cell.cellId),
            lat: asNumber(center.lat ?? cell.lat, 0),
            lng: asNumber(center.lng ?? cell.lng, 0),
            count: asNumber(cell.sampleCount ?? cell.count, 0),
            medianInr: asNullableNumber(cell.medianInr ?? cell.value),
            suppressed: Boolean(cell.suppressed),
          };
        });
    },

    async assessListingRisk({ listingId, viewerId }) {
      const [listing, insightRes] = await Promise.all([
        dataSource.getListing({ listingId, includeQna: false, viewerId, lang: 'en' }),
        apiFetch<Record<string, unknown>>({
          path: `/v1/listings/${encodeURIComponent(listingId)}/price-insight`,
          actorUserId: viewerId,
        }),
      ]);

      if (!listing) {
        return null;
      }

      const insight = insightRes.ok && insightRes.data ? insightRes.data : null;
      const publicReasons: string[] = [];
      let riskLevel: McpRiskAssessmentResult['level'] = 'LOW';

      if (listing.riskNotice?.reasons?.length) {
        publicReasons.push(...listing.riskNotice.reasons);
        if (listing.riskNotice.level === 'HIGH') {
          riskLevel = 'HIGH';
        } else if (listing.riskNotice.level === 'MEDIUM') {
          riskLevel = 'MEDIUM';
        }
      }

      const deltaPct = asNullableNumber(insight?.deltaPct);
      if (deltaPct !== null && deltaPct <= -45) {
        publicReasons.push(
          `Asking price is ${Math.abs(Math.round(deltaPct))}% below local peer median — verify item authenticity and ownership documents in person.`,
        );
        if (riskLevel === 'LOW') riskLevel = 'MEDIUM';
      } else if (deltaPct !== null && deltaPct >= 35) {
        publicReasons.push(
          `Asking price is ${Math.round(deltaPct)}% above local peer median.`,
        );
      }

      if (listing.seller.verifications.length === 0) {
        publicReasons.push('Seller has no completed verification badges yet.');
      }
      if ((listing.relistCount ?? 0) >= 3) {
        publicReasons.push(`Listing has been relisted ${listing.relistCount} times.`);
        if (riskLevel === 'LOW') riskLevel = 'MEDIUM';
      }

      if (publicReasons.length === 0) {
        publicReasons.push('No unusual pricing or listing anomalies detected.');
      }

      const buyerChecklist = [
        'Inspect the item in person at a well-lit public SafeMeetSpot before paying.',
        'Never send advance UPI/QR deposits or booking tokens prior to physical verification.',
        'Verify original bills, serial numbers, or RC/title documents for high-value items.',
        'Keep all negotiation and meetup coordination inside Sell-Ox chat.',
      ];

      const summary =
        typeof insight?.summaryText === 'string'
          ? `${riskLevel} buyer risk. ${insight.summaryText}`
          : `${riskLevel} buyer risk based on public listing and pricing signals.`;

      return {
        listingId: listing.id,
        level: riskLevel,
        summary,
        buyerChecklist,
        publicReasons,
      };
    },

    async rankBestValue({ listingIds, viewerId }) {
      return dataSource.getListingsByIds({ listingIds, viewerId, lang: 'en' });
    },
  };
}

/**
 * Bootstraps the production/local `@sellox/mcp` Streamable HTTP server (`02 §4.3`, `05 §2.1`).
 * Mounts Phase 1 + Phase 2 live read tools, AI parity tools, resources, prompts,
 * and (when configured) HITL write tools.
 */
export async function bootstrapMcpRuntime(
  rawEnv: NodeJS.ProcessEnv = process.env,
): Promise<McpServerInstance> {
  const env = parseEnv(rawEnv, 'mcp');
  const logger = createLogger({
    service: env.OTEL_SERVICE_NAME === 'sellox' ? 'sellox-mcp' : env.OTEL_SERVICE_NAME,
    env: env.NODE_ENV,
    level: env.LOG_LEVEL,
  });

  const prisma = getPrismaClient();
  const patRepository = createPrismaPatTokenRepository(
    prisma as unknown as PrismaApiTokenDelegateLike,
  );

  const auditWriter = new McpAuditWriter({
    delegate: prisma as unknown as PrismaMcpAuditLogDelegateLike,
    onError: (err, batchSize) => {
      logger.error(
        { batchSize, errMessage: err instanceof Error ? err.message : String(err) },
        'Failed to flush MCP audit log batch',
      );
    },
  });

  const apiBaseUrl = normalizeApiBaseUrl(
    env.API_INTERNAL_BASE_URL || rawEnv.API_INTERNAL_BASE_URL || DEFAULT_API_INTERNAL_BASE_URL,
  );
  const internalToken = rawEnv.MCP_INTERNAL_SERVICE_TOKEN ?? rawEnv.INTERNAL_MCP_TOKEN ?? '';

  const registry = new McpToolRegistry();
  const dataSource = createPhase1McpDataSource({
    baseUrl: apiBaseUrl,
    internalToken: internalToken || undefined,
  });
  const p2DataSource = createPhase2McpDataSource(dataSource, {
    baseUrl: apiBaseUrl,
    internalToken: internalToken || undefined,
  });

  // Always register Phase 1 + Phase 2 live read tools, AI tools, resources, and prompts
  registerPhase1McpTools(registry, {
    dataSource,
    auditWriter,
  });
  registerPhase2ReadTools(registry, {
    dataSource,
    p2DataSource,
    auditWriter,
  });
  registerAiTools(registry, {
    apiBaseUrl,
    internalToken: internalToken || undefined,
    dataSource,
    auditWriter,
  });

  const apiFetch = createApiFetcher({
    baseUrl: apiBaseUrl,
    internalToken: internalToken || undefined,
  });

  registerSelloxResources(registry, {
    async listCategoriesForMode(modeKey, lang) {
      const res = await apiFetch<unknown[]>({
        path: '/v1/categories',
        query: modeKey !== 'all' ? { mode: modeKey } : undefined,
        lang,
      });
      if (!res.ok || !Array.isArray(res.data)) {
        return [];
      }
      return res.data.map((raw) => {
        const c = asRecord(raw);
        const nameObj = asRecord(c.name);
        const key = asString(c.key);
        return {
          key,
          nameEn: asString(c.nameEn ?? nameObj.en ?? c.name, key),
          nameMl: asString(c.nameMl ?? nameObj.ml ?? c.nameEn ?? c.name, key),
        };
      });
    },
    async listLocalities() {
      const res = await apiFetch<unknown[]>({
        path: '/v1/localities/search',
        query: { q: 'a', limit: 50 },
      });
      if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) {
        return DEFAULT_LOCALITIES;
      }
      return res.data.map((raw): SelloxLocalitySummary => {
        const l = asRecord(raw);
        const center = asRecord(l.center);
        const name = asString(l.name);
        return {
          slug: asString(l.slug, name.toLowerCase().replace(/\s+/g, '-')),
          name,
          district: asString(l.district),
          lat: asNumber(l.lat ?? center.lat, 0),
          lng: asNumber(l.lng ?? center.lng, 0),
          defaultRadiusKm: asNumber(l.defaultRadiusKm, 10),
        };
      });
    },
  });
  registerSelloxPrompts(registry);

  // Register write / HITL tools when internal service token is configured
  if (apiBaseUrl && internalToken) {
    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: apiBaseUrl,
      internalToken,
    });
    const clientPolicyResolver = createClientPolicyResolver({
      repository: createPrismaClientPolicyRepository(
        prisma as unknown as PrismaOAuthConsentDelegateLike,
      ),
    });
    registerPhase2WriteTools(registry, {
      bridgeClient,
      auditWriter,
      clientPolicyResolver,
    });
    registerPhase3WriteTools(registry, {
      bridgeClient,
      auditWriter,
      clientPolicyResolver,
      dataSource,
    });
  }

  const port = rawEnv.PORT ? Number.parseInt(rawEnv.PORT, 10) : env.MCP_PORT;

  const server = createMcpHttpServer({
    version: MCP_SERVER_VERSION,
    logger,
    redisUrl: env.REDIS_URL,
    patRepository,
    registry,
    allowedOrigins: env.CORS_ALLOWED_ORIGINS,
    featureMcpWrites: env.FEATURE_MCP_WRITES,
    oauthEnabled: env.OAUTH_ENABLED,
    mcpPublicBaseUrl: env.MCP_PUBLIC_BASE_URL,
    apiInternalBaseUrl: apiBaseUrl,
    dbHealthCheck: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
  });

  server.attachSignalHandlers(process);

  const shutdown = (): void => {
    void server
      .close()
      .finally(() => auditWriter.close())
      .finally(() => disconnectDb());
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  const bound = await server.listen(port, '0.0.0.0');
  logger.info(
    {
      port: bound.port,
      featureMcpWrites: env.FEATURE_MCP_WRITES,
      oauthEnabled: env.OAUTH_ENABLED,
      visibleAnonymousTools: registry.listVisibleTools({
        principal: {
          kind: 'ANONYMOUS',
          principalHash: 'startup',
          ipHash: 'startup',
          scopes: [],
          quotaTier: 'ANON',
          userId: null,
          tokenId: null,
          clientId: null,
          clientName: 'anonymous',
        },
        featureMcpWrites: env.FEATURE_MCP_WRITES,
      }).length,
    },
    'sellox-mcp Streamable HTTP server listening',
  );

  return server;
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  void bootstrapMcpRuntime();
}
