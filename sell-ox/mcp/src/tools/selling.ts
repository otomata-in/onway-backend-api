import { z } from 'zod';
import { MAX_MCP_LIST_LIMIT, clampMcpLimit } from '../redact/dtoRedactor.js';
import { wrapUntrustedContent } from '../redact/sanitizer.js';
import {
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import {
  type McpToolRuntimeDeps,
  executeAuditedTool,
} from './registry.js';

const ListMyListingsInputSchema = z
  .object({
    status: z
      .enum(['ALL', 'DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED', 'REJECTED'])
      .default('ALL'),
    mode: z.string().optional(),
    limit: z.number().int().min(1).max(MAX_MCP_LIST_LIMIT).default(15),
    cursor: z.string().max(512).optional(),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

export function registerSellingTools(
  registry: McpToolRegistry,
  deps: McpToolRuntimeDeps,
): void {
  // 20. list_my_listings (P1/P2, account:read PAT/OAuth ONLY)
  registerMcpTool(registry, {
    name: 'list_my_listings',
    description:
      'Lists the authenticated seller’s own listings across any lifecycle status along with views, saves, chats, pending offers, and pricing hints. Never exposes raw private coordinates.',
    phase: 1,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: ['account:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: {
          type: 'string',
          enum: ['ALL', 'DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'RESERVED', 'SOLD', 'EXPIRED', 'REJECTED'],
          default: 'ALL',
        },
        mode: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 15 },
        cursor: { type: 'string', maxLength: 512 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: ListMyListingsInputSchema,
    async handler(args, ctx) {
      if (ctx.principal.kind === 'ANONYMOUS' || !ctx.principal.userId) {
        return buildMcpToolErrorResult({
          code: 'UNAUTHORIZED',
          message: 'list_my_listings requires an authenticated PAT with account:read scope',
          requestId: ctx.requestId,
        });
      }

      if (!ctx.principal.scopes.includes('account:read')) {
        return buildMcpToolErrorResult({
          code: 'INSUFFICIENT_SCOPE',
          message: "Tool 'list_my_listings' requires scope 'account:read'",
          requiredScope: 'account:read',
          requestId: ctx.requestId,
        });
      }

      const ownerUserId = ctx.principal.userId;
      const lang = args.lang ?? ctx.language;
      const cappedLimit = clampMcpLimit(args.limit);

      return executeAuditedTool({
        toolName: 'list_my_listings',
        requiredScopes: ['account:read'],
        ctx,
        deps,
        args,
        limitForRedaction: cappedLimit,
        async run() {
          const res = await deps.dataSource.listMyListings({
            ownerUserId,
            status: args.status ?? 'ALL',
            mode: args.mode,
            limit: cappedLimit,
            cursor: args.cursor,
            lang,
          });

          const items = res.items.slice(0, cappedLimit).map((row) => {
            const untrusted = wrapUntrustedContent({ title: row.title }, 'listing');
            return {
              id: row.id,
              publicCode: row.publicCode,
              categoryKey: row.categoryKey,
              status: row.status,
              priceInr: row.priceInr,
              fairPriceVerdict: row.fairPriceVerdict,
              mediaCount: row.mediaCount,
              publicLocation: {
                lat: row.publicLat,
                lng: row.publicLng,
                precision: row.locationPrecision,
                approxRadiusMeters:
                  row.locationPrecision === 'APPROXIMATE'
                    ? (row.approxRadiusMeters ?? 450)
                    : null,
              },
              sellerStats: {
                views: row.stats?.views ?? 0,
                saves: row.stats?.saves ?? 0,
                chats: row.stats?.chats ?? 0,
                pendingOffers: row.stats?.pendingOffers ?? 0,
                priceHint: row.stats?.priceHint ?? null,
              },
              expiresAt: row.expiresAt,
              editDeepLink: `sellox://sell/draft/${row.id}`,
              ...untrusted,
            };
          });

          const text =
            items.length > 0
              ? [
                  `Your listings (active ${res.quota.activeUsed}/${res.quota.activeLimit}, drafts: ${res.quota.draftCount}):`,
                  ...items.map(
                    (item) =>
                      `- \`${item.publicCode}\` [${item.status}] ${item.untrustedListingContent.title} — ₹${item.priceInr.toLocaleString('en-IN')}`,
                  ),
                ].join('\n')
              : `No listings found (status=${args.status}).`;

          return {
            resultCount: items.length,
            result: {
              isError: false,
              content: [{ type: 'text', text }],
              structuredContent: {
                quota: res.quota,
                items,
                meta: {
                  nextCursor: res.nextCursor,
                  hasMore: res.hasMore,
                },
              },
            },
          };
        },
      });
    },
  });
}
