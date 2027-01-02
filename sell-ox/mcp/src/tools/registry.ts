import type { Language, McpScope } from '@sellox/contracts/core';
import { z } from 'zod';
import type { McpAuditStatusCode, McpAuditWriter } from '../audit/audit-writer.js';
import { redactDto, redactToolResponse } from '../redact/dtoRedactor.js';
import { wrapUntrustedContent } from '../redact/sanitizer.js';
import {
  type McpToolCallResult,
  type McpToolExecutionContext,
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import { registerDiscoveryTools } from './discovery.js';
import { registerInspectionTools } from './inspection.js';
import { registerIntelligenceTools } from './intelligence.js';
import { registerSellingTools } from './selling.js';

export interface McpModeRecord {
  readonly key: string;
  readonly nameEn: string;
  readonly nameMl: string;
  readonly themePrimary: string;
  readonly defaultRadiusKm: number;
  readonly enabled: boolean;
  readonly isVirtual: boolean;
  readonly categories: ReadonlyArray<{
    readonly key: string;
    readonly nameEn: string;
    readonly nameMl: string;
  }>;
}

export interface McpCategorySchemaRecord {
  readonly categoryKey: string;
  readonly modeKey: string;
  readonly schemaVersion: number;
  readonly name: { readonly en: string; readonly ml: string };
  readonly allowedListingTypes: readonly string[];
  readonly requiresCondition: boolean;
  readonly supportsBoundary: boolean;
  readonly fairPriceModelKey: string;
  readonly fields: readonly Record<string, unknown>[];
  readonly filterableFacets: readonly string[];
}

export interface McpRawListingRecord {
  readonly id: string;
  readonly publicCode: string;
  readonly sellerId: string;
  readonly modeKey: string;
  readonly categoryKey: string;
  readonly listingType: 'SALE' | 'RENT' | 'GIVEAWAY';
  readonly status: string;
  readonly title: string;
  readonly description?: string;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
  readonly condition: string | null;
  readonly fairPriceVerdict: 'GOOD' | 'FAIR' | 'HIGH' | 'UNKNOWN';
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly cardSpecs?: ReadonlyArray<{
    readonly key: string;
    readonly label: string;
    readonly valueText: string;
  }>;
  readonly localityName: string;
  readonly district: string;
  readonly publicLat: number;
  readonly publicLng: number;
  readonly locationPrecision: 'EXACT' | 'APPROXIMATE';
  readonly approxRadiusMeters?: number | null;
  readonly hasBoundary: boolean;
  readonly boundary?: Record<string, unknown> | null;
  readonly boundaryAreaCent?: number | null;
  readonly distanceMeters?: number | null;
  readonly etaMinutes?: number | null;
  readonly thumbnailUrl?: string | null;
  readonly media?: ReadonlyArray<Record<string, unknown>>;
  readonly mediaCount: number;
  readonly externalVideoUrl?: string | null;
  readonly isPromoted: boolean;
  readonly fairPriceBand?: Record<string, unknown> | null;
  readonly priceChangeCount?: number;
  readonly relistCount?: number;
  readonly riskNotice?: { readonly level: string; readonly reasons: readonly string[] } | null;
  readonly seller: {
    readonly id: string;
    readonly displayName: string;
    readonly verifications: readonly string[];
    readonly ratingAvg: number | null;
    readonly ratingCount?: number;
    readonly soldCount?: number;
    readonly responseTimeMinutes?: number | null;
    readonly memberSince?: string;
    readonly isProSeller: boolean;
    // Intentionally optional so tests can verify dtoRedactor strips leaked PII if present
    readonly [extra: string]: unknown;
  };
  readonly qna?: ReadonlyArray<{
    readonly question: string;
    readonly answer: string | null;
    readonly answeredAt?: string | null;
  }>;
  readonly stats?: {
    readonly views: number;
    readonly saves: number;
    readonly chats?: number;
    readonly pendingOffers?: number;
    readonly priceHint?: string | null;
  };
  readonly publishedAt: string | null;
  readonly expiresAt: string | null;
  // Intentionally allow extra keys so tests can assert redaction of leaked `location`, `riskScore`, etc.
  readonly [extra: string]: unknown;
}

export interface McpResolvedLocality {
  readonly name: string;
  readonly lat: number;
  readonly lng: number;
  readonly radiusKm: number;
}

export interface McpSearchListingsParams {
  readonly mode: string;
  readonly categoryKey?: string;
  readonly listingType?: 'SALE' | 'RENT' | 'GIVEAWAY';
  readonly q?: string;
  readonly priceMinInr?: number;
  readonly priceMaxInr?: number;
  readonly conditions?: readonly string[];
  readonly locality?: string;
  readonly lat?: number;
  readonly lng?: number;
  readonly radiusKm?: number;
  readonly attributeFilters?: Readonly<Record<string, unknown>>;
  readonly sort: string;
  readonly limit: number;
  readonly cursor?: string;
  readonly viewerId: string | null;
  readonly lang: Language;
}

export interface McpSearchListingsResult {
  readonly items: readonly McpRawListingRecord[];
  readonly resolvedLocality?: McpResolvedLocality | null;
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  /** HTTP status when the page could not be loaded. `items` is then empty. */
  readonly failedStatus?: number;
  readonly totalApprox: number;
}

export interface McpNearbyListingsParams {
  readonly lat: number;
  readonly lng: number;
  readonly radiusKm: number;
  readonly mode: string;
  readonly categoryKey?: string;
  readonly listingType?: 'SALE' | 'RENT' | 'GIVEAWAY';
  readonly priceMaxInr?: number;
  readonly travelMode?: 'walk' | 'two_wheeler' | 'car';
  readonly limit: number;
  readonly cursor?: string;
  readonly viewerId: string | null;
  readonly lang: Language;
}

export interface McpNearbyListingsResult {
  readonly items: readonly McpRawListingRecord[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
  readonly totalApprox: number;
}

export interface McpMarketStatsParams {
  readonly categoryKey: string;
  readonly listingType: 'SALE' | 'RENT';
  readonly locality?: string;
  readonly lat?: number;
  readonly lng?: number;
  readonly radiusKm: number;
  readonly windowDays: 30 | 90 | 180;
  readonly lang: Language;
}

export interface McpMarketStatsResult {
  readonly categoryKey: string;
  readonly areaLabel: string;
  readonly windowDays: number;
  readonly insufficientSample: boolean;
  readonly activeCount: number;
  readonly soldCount: number;
  readonly p25PriceInr: number | null;
  readonly medianPriceInr: number | null;
  readonly p75PriceInr: number | null;
  readonly avgDaysOnMarket: number | null;
  readonly pricePerUnit: {
    readonly unit: 'cent' | 'sqft';
    readonly p25: number | null;
    readonly median: number | null;
    readonly p75: number | null;
  } | null;
}

export interface McpListMyListingsParams {
  readonly ownerUserId: string;
  readonly status: string;
  readonly mode?: string;
  readonly limit: number;
  readonly cursor?: string;
  readonly lang: Language;
}

export interface McpListMyListingsResult {
  readonly quota: {
    readonly activeUsed: number;
    readonly activeLimit: number;
    readonly draftCount: number;
  };
  readonly items: readonly McpRawListingRecord[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

export interface McpReadToolsDataSource {
  listModes(params: { readonly includeDisabled: boolean; readonly lang: Language }): Promise<readonly McpModeRecord[]>;
  getCategorySchema(params: { readonly categoryKey: string; readonly lang: Language }): Promise<McpCategorySchemaRecord | null>;
  searchListings(params: McpSearchListingsParams): Promise<McpSearchListingsResult>;
  nearbyListings(params: McpNearbyListingsParams): Promise<McpNearbyListingsResult>;
  getListing(params: {
    readonly listingId: string;
    readonly includeQna: boolean;
    readonly viewerId: string | null;
    readonly lang: Language;
  }): Promise<McpRawListingRecord | null>;
  getListingsByIds(params: {
    readonly listingIds: readonly string[];
    readonly viewerId: string | null;
    readonly lang: Language;
  }): Promise<readonly McpRawListingRecord[]>;
  getMarketStats(params: McpMarketStatsParams): Promise<McpMarketStatsResult | null>;
  listMyListings(params: McpListMyListingsParams): Promise<McpListMyListingsResult>;
}

export interface McpToolRuntimeDeps {
  readonly dataSource: McpReadToolsDataSource;
  readonly auditWriter?: McpAuditWriter;
}

export function formatInrParts(amountInr: number, listingType: string): {
  readonly formatted: string;
  readonly shortFormatted: string;
} {
  if (listingType === 'GIVEAWAY' || amountInr === 0) {
    return { formatted: 'Free', shortFormatted: 'Free' };
  }
  const formatted = `₹${amountInr.toLocaleString('en-IN')}`;
  let shortFormatted: string;
  if (amountInr >= 10_000_000) {
    shortFormatted = `₹${(amountInr / 10_000_000).toFixed(amountInr % 10_000_000 === 0 ? 0 : 1)} Cr`;
  } else if (amountInr >= 100_000) {
    shortFormatted = `₹${(amountInr / 100_000).toFixed(amountInr % 100_000 === 0 ? 0 : 1)} L`;
  } else if (amountInr >= 1_000) {
    shortFormatted = `₹${Math.round(amountInr / 1_000)}k`;
  } else {
    shortFormatted = formatted;
  }
  return { formatted, shortFormatted };
}

/**
 * Projects a raw listing record into a safe, redacted `McpListingCard` with prompt-injection
 * neutralization (`wrapUntrustedContent`) and zero PII / exact-location leakage.
 */
export function toSafeMcpListingCard(row: McpRawListingRecord): Record<string, unknown> {
  const { formatted, shortFormatted } = formatInrParts(row.priceInr, row.listingType);
  const untrusted = wrapUntrustedContent(
    {
      title: row.title.slice(0, 120),
      sellerDisplayName: row.seller.displayName,
    },
    'listing',
  );

  const rawCard = {
    id: row.id,
    publicCode: row.publicCode,
    modeKey: row.modeKey,
    categoryKey: row.categoryKey,
    listingType: row.listingType,
    status: row.status,
    price: {
      amountInr: row.priceInr,
      formatted,
      shortFormatted,
      negotiable: row.negotiable,
      listingType: row.listingType,
    },
    fairPriceVerdict: row.fairPriceVerdict,
    condition: row.condition,
    openToExchange: row.openToExchange,
    cardSpecs: row.cardSpecs ?? [],
    localityName: row.localityName,
    district: row.district,
    publicLocation: {
      lat: row.publicLat,
      lng: row.publicLng,
      precision: row.locationPrecision,
      approxRadiusMeters:
        row.locationPrecision === 'APPROXIMATE'
          ? (row.approxRadiusMeters ?? 450)
          : null,
    },
    hasBoundary: row.hasBoundary,
    ...(row.distanceMeters !== undefined ? { distanceMeters: row.distanceMeters } : {}),
    ...(row.etaMinutes !== undefined ? { etaMinutes: row.etaMinutes } : {}),
    thumbnailUrl: row.thumbnailUrl ?? null,
    mediaCount: row.mediaCount,
    isPromoted: row.isPromoted,
    sellerSummary: {
      id: row.seller.id,
      verifications: [...row.seller.verifications],
      ratingAvg: row.seller.ratingAvg,
      isProSeller: row.seller.isProSeller,
    },
    publishedAt: row.publishedAt,
    ...untrusted,
  };

  return redactDto(rawCard);
}

/**
 * Executes an MCP tool handler with automatic `dtoRedactor` enforcement on success payloads
 * and non-blocking `McpAuditWriter` logging (`05 §4.1`, `05 §8`).
 */
export async function executeAuditedTool(params: {
  readonly toolName: string;
  readonly requiredScopes: readonly McpScope[];
  readonly ctx: McpToolExecutionContext;
  readonly deps: McpToolRuntimeDeps;
  readonly args?: Record<string, unknown>;
  readonly limitForRedaction?: number;
  readonly run: () => Promise<{
    readonly result: McpToolCallResult;
    readonly resultCount?: number | null;
    readonly statusCode?: McpAuditStatusCode;
    readonly errorCode?: string | null;
  }>;
}): Promise<McpToolCallResult> {
  const startedAt = Date.now();
  let statusCode: McpAuditStatusCode = 'OK';
  let errorCode: string | null = null;
  let resultCount: number | null = null;

  try {
    const outcome = await params.run();
    resultCount = outcome.resultCount ?? null;
    statusCode = outcome.statusCode ?? (outcome.result.isError ? 'ERROR' : 'OK');
    errorCode = outcome.errorCode ?? null;

    if (outcome.result.structuredContent !== undefined) {
      const redacted = redactToolResponse(outcome.result.structuredContent, {
        limit: params.limitForRedaction,
      });
      return {
        ...outcome.result,
        structuredContent: redacted,
      };
    }
    return outcome.result;
  } catch (err) {
    statusCode = 'ERROR';
    errorCode = 'INTERNAL_ERROR';
    const message = err instanceof Error ? err.message : 'Unexpected MCP tool error';
    params.ctx.logger.error(
      { toolName: params.toolName, requestId: params.ctx.requestId, errMessage: message },
      'MCP read tool execution failed',
    );
    return buildMcpToolErrorResult({
      code: 'INTERNAL_ERROR',
      message: 'Failed to execute marketplace read tool',
      requestId: params.ctx.requestId,
    });
  } finally {
    params.deps.auditWriter?.enqueue({
      userId: params.ctx.principal.userId,
      clientId: params.ctx.principal.clientId,
      apiTokenId: params.ctx.principal.tokenId,
      toolName: params.toolName,
      scopesUsed: params.requiredScopes,
      durationMs: Date.now() - startedAt,
      resultCount,
      statusCode,
      errorCode,
      args: params.args,
    });
  }
}

/**
 * Canonical Phase 2/3 tool names hidden from `tools/list` and denied with `FORBIDDEN`
 * whenever `FEATURE_MCP_WRITES=false` (`05 §1.2–1.3`, `05 §3.2`).
 */
export const PHASE2_GUARDED_TOOL_SPECS: ReadonlyArray<{
  readonly name: string;
  readonly isWrite: boolean;
  readonly allowAnonymous: boolean;
  readonly requiredScopes: readonly McpScope[];
  readonly description: string;
}> = Object.freeze([
  // Phase 2 read/analysis tools
  { name: 'search_listings_nl', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 natural-language marketplace search.' },
  { name: 'search_in_area', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 polygon/bbox area search.' },
  { name: 'find_similar', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 visual/semantic similarity search.' },
  { name: 'export_results', isWrite: false, allowAnonymous: false, requiredScopes: ['listings:read'], description: 'Phase 2 tabular export (PAT/OAuth only).' },
  { name: 'get_listings_batch', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 batch listing fetch.' },
  { name: 'get_price_history', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 listing price history.' },
  { name: 'get_seller_profile', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 seller public trust profile.' },
  { name: 'estimate_price', isWrite: false, allowAnonymous: true, requiredScopes: ['market:read'], description: 'Phase 2 fair-price estimator.' },
  { name: 'price_trend', isWrite: false, allowAnonymous: true, requiredScopes: ['market:read'], description: 'Phase 2 price trend series.' },
  { name: 'area_heatmap', isWrite: false, allowAnonymous: true, requiredScopes: ['market:read'], description: 'Phase 2 spatial price heatmap.' },
  { name: 'assess_listing_risk', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 buyer safety risk summary.' },
  { name: 'rank_best_value', isWrite: false, allowAnonymous: true, requiredScopes: ['listings:read'], description: 'Phase 2 composite value ranker.' },
  // Phase 2 write / HITL tools
  { name: 'create_listing_draft', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 direct private listing draft creation.' },
  { name: 'publish_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated listing publication.' },
  { name: 'update_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated listing edit.' },
  { name: 'mark_listing_sold', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated mark-sold transition.' },
  { name: 'pause_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated listing pause.' },
  { name: 'delete_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated listing deletion.' },
  { name: 'renew_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['listings:write'], description: 'Phase 2 approval-gated listing renewal.' },
  { name: 'save_search', isWrite: true, allowAnonymous: false, requiredScopes: ['alerts:write'], description: 'Phase 2 direct saved-search creation.' },
  { name: 'list_saved_searches', isWrite: false, allowAnonymous: false, requiredScopes: ['alerts:write'], description: 'Phase 2 saved-search list.' },
  { name: 'watch_listing', isWrite: true, allowAnonymous: false, requiredScopes: ['alerts:write'], description: 'Phase 2 watchlist toggle.' },
  { name: 'send_offer', isWrite: true, allowAnonymous: false, requiredScopes: ['offers:write'], description: 'Phase 2 approval-gated offer proposal.' },
  { name: 'ask_seller_question', isWrite: true, allowAnonymous: false, requiredScopes: ['chats:write'], description: 'Phase 2 approval-gated seller question.' },
  { name: 'get_conversations', isWrite: false, allowAnonymous: false, requiredScopes: ['chats:read'], description: 'Phase 2 participant conversation inbox.' },
  { name: 'get_messages', isWrite: false, allowAnonymous: false, requiredScopes: ['chats:read'], description: 'Phase 2 participant conversation messages.' },
  { name: 'get_action_status', isWrite: false, allowAnonymous: false, requiredScopes: [], description: 'Phase 2 AgentAction HITL status lookup.' },
]);

/**
 * Registers all Phase 1 canonical `7+1` read tools AND Phase 2/3 guarded tool stubs
 * (hidden from `tools/list` and denied with `FORBIDDEN` when `FEATURE_MCP_WRITES=false`).
 */
export function registerPhase1McpTools(
  registry: McpToolRegistry,
  deps: McpToolRuntimeDeps,
): McpToolRegistry {
  registerDiscoveryTools(registry, deps);
  registerInspectionTools(registry, deps);
  registerIntelligenceTools(registry, deps);
  registerSellingTools(registry, deps);

  for (const spec of PHASE2_GUARDED_TOOL_SPECS) {
    registerMcpTool(registry, {
      name: spec.name,
      description: spec.description,
      phase: 2,
      isWrite: spec.isWrite,
      allowAnonymous: spec.allowAnonymous,
      requiredScopes: spec.requiredScopes,
      inputJsonSchema: {
        type: 'object',
        additionalProperties: true,
      },
      inputSchema: z.record(z.string(), z.unknown()),
      async handler(_args, ctx) {
        return buildMcpToolErrorResult({
          code: 'FORBIDDEN',
          message: `Tool '${spec.name}' is disabled in Phase 1 (FEATURE_MCP_WRITES=false)`,
          requestId: ctx.requestId,
        });
      },
    });
  }

  return registry;
}
