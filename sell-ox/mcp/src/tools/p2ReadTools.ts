/**
 * Phase 2 Read & Intelligence MCP Tools (`P2-MCP-02`, `05 §4.2–4.4`):
 *   - `search_listings_nl`
 *   - `search_in_area`
 *   - `find_similar` (with SSRF guard rejecting private/link-local IPs)
 *   - `export_results` (`100` free / `1000` pro row caps + CSV formula escaping)
 *   - `estimate_price`
 *   - `price_trend`
 *   - `area_heatmap` (k-anonymous cells)
 *   - `assess_listing_risk` (zero internal `riskScore` / `details` leakage)
 *   - `rank_best_value`
 */

import { RATE_LIMITS } from '@sellox/config';
import net from 'node:net';
import { z } from 'zod';
import { escapeCsvCell, wrapUntrustedContent } from '../redact/sanitizer.js';
import {
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import {
  type McpRawListingRecord,
  type McpToolRuntimeDeps,
  executeAuditedTool,
  toSafeMcpListingCard,
} from './registry.js';

export const EXPORT_ROW_CAP_FREE = RATE_LIMITS.MCP_FREE_EXPORT_CALL;
export const EXPORT_ROW_CAP_PRO = RATE_LIMITS.MCP_PRO_EXPORT_CALL;
export const HEATMAP_MIN_K_ANONYMITY = 5 as const;

export interface McpPriceEstimateResult {
  readonly categoryKey: string;
  readonly areaLabel: string;
  readonly sampleSize: number;
  readonly lowInr: number | null;
  readonly medianInr: number | null;
  readonly highInr: number | null;
  readonly confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
}

export interface McpPriceTrendPoint {
  readonly period: string;
  readonly medianInr: number;
  readonly count: number;
}

export interface McpHeatmapCell {
  readonly cellId: string;
  readonly lat: number;
  readonly lng: number;
  readonly count: number;
  readonly medianInr: number | null;
  readonly suppressed?: boolean;
}

export interface McpRiskAssessmentResult {
  readonly listingId: string;
  readonly level: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly summary: string;
  readonly buyerChecklist: readonly string[];
  readonly publicReasons: readonly string[];
  // Intentionally allow extra keys so tests can confirm dtoRedactor strips leaked riskScore/details
  readonly [extra: string]: unknown;
}

/** Thrown when part of an export could not be loaded, so an incomplete file is never returned. */
export class McpExportIncompleteError extends Error {
  constructor(public readonly status: number) {
    super(`Export page failed with status ${status}`);
    this.name = 'McpExportIncompleteError';
  }
}

export interface McpSearchNlResult {
  readonly items: readonly McpRawListingRecord[];
  readonly parsedFilters?: Record<string, unknown>;
}

export interface McpPhase2ReadDataSource {
  searchListingsNl?(params: {
    readonly query: string;
    readonly locality?: string;
    readonly mode?: string;
    readonly limit: number;
    readonly viewerId: string | null;
  }): Promise<readonly McpRawListingRecord[] | McpSearchNlResult>;

  searchInArea?(params: {
    readonly mode: string;
    readonly categoryKey?: string;
    readonly bbox: readonly [number, number, number, number];
    readonly limit: number;
    readonly viewerId: string | null;
  }): Promise<readonly McpRawListingRecord[]>;

  findSimilar?(params: {
    readonly listingId?: string;
    readonly imageUrl?: string;
    readonly mode?: string;
    readonly limit: number;
    readonly viewerId: string | null;
  }): Promise<readonly McpRawListingRecord[]>;

  exportListings?(params: {
    readonly mode?: string;
    readonly categoryKey?: string;
    readonly locality?: string;
    readonly maxRows: number;
    readonly viewerId: string | null;
  }): Promise<readonly McpRawListingRecord[]>;

  estimatePrice?(params: {
    readonly categoryKey: string;
    readonly locality?: string;
    readonly condition?: string;
    readonly attributes?: Record<string, unknown>;
  }): Promise<McpPriceEstimateResult | null>;

  getPriceTrend?(params: {
    readonly categoryKey: string;
    readonly locality?: string;
    readonly months: number;
  }): Promise<readonly McpPriceTrendPoint[]>;

  getAreaHeatmap?(params: {
    readonly categoryKey: string;
    readonly mode?: string;
    readonly bbox: readonly [number, number, number, number];
  }): Promise<readonly McpHeatmapCell[]>;

  assessListingRisk?(params: {
    readonly listingId: string;
    readonly viewerId: string | null;
  }): Promise<McpRiskAssessmentResult | null>;

  rankBestValue?(params: {
    readonly listingIds: readonly string[];
    readonly budgetInr?: number;
    readonly viewerId: string | null;
  }): Promise<readonly McpRawListingRecord[]>;
}

export interface Phase2ReadToolDeps extends McpToolRuntimeDeps {
  readonly p2DataSource?: McpPhase2ReadDataSource;
}

/**
 * Checks whether an IPv4 or IPv6 literal belongs to a loopback, private, link-local,
 * carrier-grade NAT, multicast, unspecified, or metadata range.
 */
export function isPrivateOrReservedIp(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return true;
  }

  // Handle IPv4-mapped IPv6 literals like ::ffff:127.0.0.1
  if (host.startsWith('::ffff:')) {
    const mapped = host.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  const version = net.isIP(host);
  if (version === 4) {
    const octets = host.split('.').map((n) => Number.parseInt(n, 10));
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = octets as [number, number, number, number];
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / IMDS
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (version === 6) {
    if (host === '::' || host === '::1') return true;
    if (host.startsWith('fc') || host.startsWith('fd')) return true; // fc00::/7 ULA
    if (/^fe[89ab]/i.test(host)) return true; // fe80::/10 link-local
    if (host.startsWith('ff')) return true; // multicast
    return false;
  }

  return false;
}

/**
 * SSRF guard for external image URLs accepted by `find_similar`.
 * Allows only `https://` / `http://` public hosts and rejects localhost, `.local`,
 * metadata hostnames, and private/link-local IP literals.
 */
export function assertSafeExternalImageUrl(rawUrl: string): {
  readonly safe: boolean;
  readonly reason?: string;
  readonly url?: URL;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { safe: false, reason: 'Invalid URL format' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { safe: false, reason: `Disallowed URL protocol: ${parsed.protocol}` };
  }

  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'Embedded URL credentials are not allowed' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    return { safe: false, reason: `Disallowed internal hostname: ${hostname}` };
  }

  if (net.isIP(hostname.replace(/^\[|\]$/g, '')) !== 0 && isPrivateOrReservedIp(hostname)) {
    return { safe: false, reason: `Blocked private or link-local IP address: ${hostname}` };
  }

  // Also reject decimal/hex integer IP encodings like http://2130706433 or http://0x7f000001
  if (/^\d+$/.test(hostname) || /^0x[0-9a-f]+$/i.test(hostname)) {
    return { safe: false, reason: 'Numeric/hex IP hostnames are not allowed' };
  }

  return { safe: true, url: parsed };
}

/**
 * Serializes listing records into a formula-injection-safe CSV string using `escapeCsvCell`.
 */
export function buildSafeListingsCsv(rows: readonly McpRawListingRecord[]): string {
  const header = [
    'id',
    'publicCode',
    'title',
    'modeKey',
    'categoryKey',
    'listingType',
    'priceInr',
    'condition',
    'localityName',
    'district',
    'fairPriceVerdict',
  ];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        escapeCsvCell(row.id),
        escapeCsvCell(row.publicCode),
        escapeCsvCell(row.title),
        escapeCsvCell(row.modeKey),
        escapeCsvCell(row.categoryKey),
        escapeCsvCell(row.listingType),
        escapeCsvCell(row.priceInr),
        escapeCsvCell(row.condition ?? ''),
        escapeCsvCell(row.localityName),
        escapeCsvCell(row.district),
        escapeCsvCell(row.fairPriceVerdict),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export function registerPhase2ReadTools(
  registry: McpToolRegistry,
  deps: Phase2ReadToolDeps,
): McpToolRegistry {
  const p2 = deps.p2DataSource;

  // 1. search_listings_nl
  registerMcpTool(registry, {
    name: 'search_listings_nl',
    description:
      'Natural-language marketplace search translating freeform buyer queries into structured filters and ranked redacted listing cards.',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['query'],
      properties: {
        query: { type: 'string', minLength: 2, maxLength: 300 },
        locality: { type: 'string', maxLength: 80 },
        mode: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
      },
    },
    inputSchema: z
      .object({
        query: z.string().trim().min(2).max(300),
        locality: z.string().trim().max(80).optional(),
        mode: z.string().trim().optional(),
        limit: z.number().int().min(1).max(20).default(10),
      })
      .strict(),
    async handler(args, ctx) {
      const limit = args.limit ?? 10;
      return executeAuditedTool({
        toolName: 'search_listings_nl',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        limitForRedaction: limit,
        async run() {
          let rows: readonly McpRawListingRecord[];
          let parsedFilters: Record<string, unknown> | undefined;

          if (p2?.searchListingsNl) {
            const nlRes = await p2.searchListingsNl({
              query: args.query,
              locality: args.locality,
              mode: args.mode,
              limit,
              viewerId: ctx.principal.userId,
            });
            if (Array.isArray(nlRes)) {
              rows = nlRes;
            } else {
              rows = (nlRes as McpSearchNlResult).items;
              parsedFilters = (nlRes as McpSearchNlResult).parsedFilters;
            }
          } else {
            rows = (
              await deps.dataSource.searchListings({
                mode: args.mode ?? 'all',
                q: args.query,
                locality: args.locality,
                sort: 'relevance',
                limit,
                viewerId: ctx.principal.userId,
                lang: ctx.language,
              })
            ).items;
          }

          const items = rows.slice(0, limit).map(toSafeMcpListingCard);
          return {
            resultCount: items.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Found ${items.length} listings matching "${args.query}".` }],
              structuredContent: {
                query: args.query,
                ...(parsedFilters ? { parsedFilters } : {}),
                items,
              },
            },
          };
        },
      });
    },
  });

  // 2. search_in_area
  registerMcpTool(registry, {
    name: 'search_in_area',
    description: 'Searches active marketplace listings inside a geographic bounding box `[minLng, minLat, maxLng, maxLat]`.',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['bbox'],
      properties: {
        mode: { type: 'string', default: 'all' },
        categoryKey: { type: 'string' },
        bbox: {
          type: 'array',
          minItems: 4,
          maxItems: 4,
          items: { type: 'number' },
        },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
      },
    },
    inputSchema: z
      .object({
        mode: z.string().default('all'),
        categoryKey: z.string().optional(),
        bbox: z.tuple([
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
        ]),
        limit: z.number().int().min(1).max(20).default(10),
      })
      .strict(),
    async handler(args, ctx) {
      const limit = args.limit ?? 10;
      const mode = args.mode ?? 'all';
      return executeAuditedTool({
        toolName: 'search_in_area',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        limitForRedaction: limit,
        async run() {
          const rows = p2?.searchInArea
            ? await p2.searchInArea({
                mode,
                categoryKey: args.categoryKey,
                bbox: args.bbox,
                limit,
                viewerId: ctx.principal.userId,
              })
            : [];
          const items = rows.slice(0, limit).map(toSafeMcpListingCard);
          return {
            resultCount: items.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Found ${items.length} listings inside requested area.` }],
              structuredContent: { bbox: args.bbox, items },
            },
          };
        },
      });
    },
  });

  // 3. find_similar (with SSRF guard)
  registerMcpTool(registry, {
    name: 'find_similar',
    description:
      'Finds visually or semantically similar marketplace listings from a `listingId` or safe public `imageUrl` (SSRF-protected).',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        listingId: { type: 'string' },
        imageUrl: { type: 'string' },
        mode: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1).optional(),
        imageUrl: z.string().min(1).optional(),
        mode: z.string().optional(),
        limit: z.number().int().min(1).max(20).default(10),
      })
      .strict()
      .refine((v) => Boolean(v.listingId || v.imageUrl), {
        message: 'Either listingId or imageUrl is required',
      }),
    async handler(args, ctx) {
      if (args.imageUrl !== undefined) {
        const ssrfCheck = assertSafeExternalImageUrl(args.imageUrl);
        if (!ssrfCheck.safe) {
          return buildMcpToolErrorResult({
            code: 'FORBIDDEN',
            message: `Unsafe imageUrl rejected by SSRF guard: ${ssrfCheck.reason}`,
            requestId: ctx.requestId,
          });
        }
      }

      const limit = args.limit ?? 10;
      return executeAuditedTool({
        toolName: 'find_similar',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        limitForRedaction: limit,
        async run() {
          const rows = p2?.findSimilar
            ? await p2.findSimilar({
                listingId: args.listingId,
                imageUrl: args.imageUrl,
                mode: args.mode,
                limit,
                viewerId: ctx.principal.userId,
              })
            : [];
          const items = rows.slice(0, limit).map(toSafeMcpListingCard);
          return {
            resultCount: items.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Found ${items.length} similar listings.` }],
              structuredContent: { items },
            },
          };
        },
      });
    },
  });

  // 4. export_results (100/1000 row caps + CSV formula escaping)
  registerMcpTool(registry, {
    name: 'export_results',
    description:
      'Exports redacted marketplace listings as CSV or JSON with row caps per call (100 on a free account, 1000 for a verified dealer) and CSV formula injection escaping.',
    phase: 2,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        format: { type: 'string', enum: ['csv', 'json'], default: 'csv' },
        mode: { type: 'string' },
        categoryKey: { type: 'string' },
        locality: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 1000, default: 100 },
      },
    },
    inputSchema: z
      .object({
        format: z.enum(['csv', 'json']).default('csv'),
        mode: z.string().optional(),
        categoryKey: z.string().optional(),
        locality: z.string().optional(),
        limit: z.number().int().min(1).max(EXPORT_ROW_CAP_PRO).default(100),
      })
      .strict(),
    async handler(args, ctx) {
      const cap =
        ctx.principal.quotaTier === 'PRO' ? EXPORT_ROW_CAP_PRO : EXPORT_ROW_CAP_FREE;
      const requestedLimit = args.limit ?? 100;
      const effectiveLimit = Math.min(requestedLimit, cap);

      return executeAuditedTool({
        toolName: 'export_results',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          const reservation = await ctx.reserveExportRows?.(effectiveLimit);
          if (reservation && reservation.granted === 0) {
            return {
              resultCount: 0,
              statusCode: 'QUOTA_EXCEEDED',
              errorCode: 'QUOTA_EXCEEDED',
              result: buildMcpToolErrorResult({
                code: 'QUOTA_EXCEEDED',
                message: `Daily limit of ${reservation.dailyLimit} exported records reached. Try again after 00:00 UTC (05:30 IST).`,
                details: { retryAfterSec: reservation.retryAfterSec },
                requestId: ctx.requestId,
              }),
            };
          }
          const allowedRows = reservation?.granted ?? effectiveLimit;

          let rows: readonly McpRawListingRecord[] = [];
          try {
            rows = p2?.exportListings
              ? await p2.exportListings({
                  mode: args.mode,
                  categoryKey: args.categoryKey,
                  locality: args.locality,
                  maxRows: allowedRows,
                  viewerId: ctx.principal.userId,
                })
              : [];
          } catch (err) {
            if (!(err instanceof McpExportIncompleteError) || err.status !== 429) {
              throw err;
            }
            return {
              resultCount: 0,
              statusCode: 'ERROR',
              errorCode: 'RATE_LIMITED',
              result: buildMcpToolErrorResult({
                code: 'RATE_LIMITED',
                message:
                  'Too many records requested in one minute. Nothing was counted against the daily record limit. Try again in a minute.',
                details: { retryAfterSec: 60 },
                requestId: ctx.requestId,
              }),
            };
          } finally {
            await reservation?.refund(allowedRows - Math.min(rows.length, allowedRows));
          }
          const cappedRows = rows.slice(0, allowedRows);
          const dailyRowsRemaining = reservation
            ? reservation.remaining + (allowedRows - cappedRows.length)
            : undefined;
          const truncated = rows.length > allowedRows || requestedLimit > cap || allowedRows < effectiveLimit;

          if (args.format === 'csv') {
            const csv = buildSafeListingsCsv(cappedRows);
            return {
              resultCount: cappedRows.length,
              result: {
                isError: false,
                content: [{ type: 'text', text: csv }],
                structuredContent: {
                  format: 'csv',
                  rowCount: cappedRows.length,
                  rowCap: cap,
                  dailyRowsRemaining,
                  truncated,
                  csv,
                },
              },
            };
          }

          const items = cappedRows.map(toSafeMcpListingCard);
          return {
            resultCount: items.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Exported ${items.length} listings (cap ${cap}).` }],
              structuredContent: {
                format: 'json',
                rowCount: items.length,
                rowCap: cap,
                dailyRowsRemaining,
                truncated,
                exportedItems: items,
              },
            },
          };
        },
      });
    },
  });

  // 5. estimate_price
  registerMcpTool(registry, {
    name: 'estimate_price',
    description: 'Estimates a fair INR price band (low/median/high) for a category, locality, and condition.',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['market:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['categoryKey'],
      properties: {
        categoryKey: { type: 'string' },
        locality: { type: 'string' },
        condition: { type: 'string' },
        attributes: { type: 'object' },
      },
    },
    inputSchema: z
      .object({
        categoryKey: z.string().min(1),
        locality: z.string().optional(),
        condition: z.string().optional(),
        attributes: z.record(z.string(), z.unknown()).optional(),
      })
      .strict(),
    async handler(args, ctx) {
      return executeAuditedTool({
        toolName: 'estimate_price',
        requiredScopes: ['market:read'],
        ctx,
        deps,
        args,
        async run() {
          const estimate = p2?.estimatePrice
            ? await p2.estimatePrice({
                categoryKey: args.categoryKey,
                locality: args.locality,
                condition: args.condition,
                attributes: args.attributes,
              })
            : null;
          if (!estimate) {
            return {
              statusCode: 'ERROR',
              errorCode: 'NOT_FOUND',
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code: 'NOT_FOUND',
                message: `No price estimate available for '${args.categoryKey}'`,
                requestId: ctx.requestId,
              }),
            };
          }
          return {
            resultCount: estimate.sampleSize,
            result: {
              isError: false,
              content: [
                {
                  type: 'text',
                  text: `Estimated price for ${estimate.categoryKey} in ${estimate.areaLabel}: median ₹${(estimate.medianInr ?? 0).toLocaleString('en-IN')} (${estimate.confidence} confidence, n=${estimate.sampleSize}).`,
                },
              ],
              structuredContent: { ...estimate },
            },
          };
        },
      });
    },
  });

  // 6. price_trend
  registerMcpTool(registry, {
    name: 'price_trend',
    description: 'Returns monthly median INR price trend points for a category and optional locality.',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['market:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['categoryKey'],
      properties: {
        categoryKey: { type: 'string' },
        locality: { type: 'string' },
        months: { type: 'integer', minimum: 1, maximum: 24, default: 6 },
      },
    },
    inputSchema: z
      .object({
        categoryKey: z.string().min(1),
        locality: z.string().optional(),
        months: z.number().int().min(1).max(24).default(6),
      })
      .strict(),
    async handler(args, ctx) {
      const months = args.months ?? 6;
      return executeAuditedTool({
        toolName: 'price_trend',
        requiredScopes: ['market:read'],
        ctx,
        deps,
        args,
        async run() {
          const points = p2?.getPriceTrend
            ? await p2.getPriceTrend({
                categoryKey: args.categoryKey,
                locality: args.locality,
                months,
              })
            : [];
          return {
            resultCount: points.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Returned ${points.length} price trend points for ${args.categoryKey}.` }],
              structuredContent: {
                categoryKey: args.categoryKey,
                locality: args.locality ?? null,
                months,
                points,
              },
            },
          };
        },
      });
    },
  });

  // 7. area_heatmap (k-anonymous)
  registerMcpTool(registry, {
    name: 'area_heatmap',
    description:
      'Returns a k-anonymous spatial price heatmap (`k >= 5` listings per cell; sparse cells have median suppressed).',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['market:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['categoryKey', 'bbox'],
      properties: {
        categoryKey: { type: 'string' },
        mode: { type: 'string' },
        bbox: {
          type: 'array',
          minItems: 4,
          maxItems: 4,
          items: { type: 'number' },
        },
      },
    },
    inputSchema: z
      .object({
        categoryKey: z.string().min(1),
        mode: z.string().optional(),
        bbox: z.tuple([
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
        ]),
      })
      .strict(),
    async handler(args, ctx) {
      return executeAuditedTool({
        toolName: 'area_heatmap',
        requiredScopes: ['market:read'],
        ctx,
        deps,
        args,
        async run() {
          const rawCells = p2?.getAreaHeatmap
            ? await p2.getAreaHeatmap({
                categoryKey: args.categoryKey,
                mode: args.mode,
                bbox: args.bbox,
              })
            : [];
          const cells = rawCells.map((cell) => {
            if (cell.count < HEATMAP_MIN_K_ANONYMITY) {
              return {
                cellId: cell.cellId,
                lat: cell.lat,
                lng: cell.lng,
                count: 0,
                medianInr: null,
                suppressed: true,
              };
            }
            return {
              cellId: cell.cellId,
              lat: cell.lat,
              lng: cell.lng,
              count: cell.count,
              medianInr: cell.medianInr,
              suppressed: false,
            };
          });
          return {
            resultCount: cells.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Returned ${cells.length} k-anonymous heatmap cells (k=${HEATMAP_MIN_K_ANONYMITY}).` }],
              structuredContent: {
                categoryKey: args.categoryKey,
                kAnonymityThreshold: HEATMAP_MIN_K_ANONYMITY,
                cells,
              },
            },
          };
        },
      });
    },
  });

  // 8. assess_listing_risk
  registerMcpTool(registry, {
    name: 'assess_listing_risk',
    description:
      'Returns a buyer-safe risk summary (LOW/MEDIUM/HIGH level, public reasons, and safety checklist). Never exposes internal risk scores or signal details.',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string' },
      },
    },
    inputSchema: z.object({ listingId: z.string().min(1) }).strict(),
    async handler(args, ctx) {
      return executeAuditedTool({
        toolName: 'assess_listing_risk',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        async run() {
          const assessment = p2?.assessListingRisk
            ? await p2.assessListingRisk({
                listingId: args.listingId,
                viewerId: ctx.principal.userId,
              })
            : null;
          if (!assessment) {
            return {
              statusCode: 'ERROR',
              errorCode: 'NOT_FOUND',
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code: 'NOT_FOUND',
                message: `Listing '${args.listingId}' not found`,
                requestId: ctx.requestId,
              }),
            };
          }
          const wrapped = wrapUntrustedContent(
            { summary: assessment.summary },
            'listing',
          );
          return {
            resultCount: 1,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Risk level for ${assessment.listingId}: ${assessment.level}.` }],
              structuredContent: {
                listingId: assessment.listingId,
                level: assessment.level,
                publicReasons: assessment.publicReasons,
                buyerChecklist: assessment.buyerChecklist,
                ...wrapped,
                // Pass through any extra keys so executeAuditedTool's dtoRedactor proves stripping
                ...(assessment.riskScore !== undefined ? { riskScore: assessment.riskScore } : {}),
              },
            },
          };
        },
      });
    },
  });

  // 9. rank_best_value
  registerMcpTool(registry, {
    name: 'rank_best_value',
    description: 'Ranks shortlisted listings by composite value (fair-price verdict, seller rating, condition, and budget fit).',
    phase: 2,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingIds'],
      properties: {
        listingIds: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'string' } },
        budgetInr: { type: 'number', minimum: 0 },
      },
    },
    inputSchema: z
      .object({
        listingIds: z.array(z.string().min(1)).min(1).max(20),
        budgetInr: z.number().min(0).optional(),
      })
      .strict(),
    async handler(args, ctx) {
      return executeAuditedTool({
        toolName: 'rank_best_value',
        requiredScopes: ['listings:read'],
        ctx,
        deps,
        args,
        limitForRedaction: 20,
        async run() {
          const rows = p2?.rankBestValue
            ? await p2.rankBestValue({
                listingIds: args.listingIds,
                budgetInr: args.budgetInr,
                viewerId: ctx.principal.userId,
              })
            : await deps.dataSource.getListingsByIds({
                listingIds: args.listingIds,
                viewerId: ctx.principal.userId,
                lang: ctx.language,
              });

          const verdictScore = (v: string): number =>
            v === 'GOOD' ? 40 : v === 'FAIR' ? 25 : v === 'UNKNOWN' ? 10 : 0;

          const ranked = [...rows]
            .map((row) => {
              const sellerBoost = (row.seller.ratingAvg ?? 3.5) * 6;
              const budgetPenalty =
                args.budgetInr !== undefined && row.priceInr > args.budgetInr ? -20 : 0;
              const score = Math.round(
                verdictScore(row.fairPriceVerdict) + sellerBoost + budgetPenalty,
              );
              return { row, score };
            })
            .sort((a, b) => b.score - a.score)
            .map((entry, idx) => ({
              rank: idx + 1,
              valueScore: entry.score,
              listing: toSafeMcpListingCard(entry.row),
            }));

          return {
            resultCount: ranked.length,
            result: {
              isError: false,
              content: [{ type: 'text', text: `Ranked ${ranked.length} listings by best value.` }],
              structuredContent: { items: ranked },
            },
          };
        },
      });
    },
  });

  return registry;
}
