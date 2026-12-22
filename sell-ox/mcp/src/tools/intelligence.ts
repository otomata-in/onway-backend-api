import { z } from 'zod';
import {
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import {
  type McpToolRuntimeDeps,
  executeAuditedTool,
} from './registry.js';

const MarketStatsInputSchema = z
  .object({
    categoryKey: z.string().regex(/^[a-z_]+\.[a-z0-9_]+$/),
    listingType: z.enum(['SALE', 'RENT']).default('SALE'),
    locality: z.string().max(80).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    radiusKm: z.number().min(1).max(50).default(10),
    windowDays: z.union([z.literal(30), z.literal(90), z.literal(180)]).default(90),
    lang: z.enum(['en', 'ml']).optional(),
  })
  .strict();

export function registerIntelligenceTools(
  registry: McpToolRegistry,
  deps: McpToolRuntimeDeps,
): void {
  // 15. market_stats
  registerMcpTool(registry, {
    name: 'market_stats',
    description:
      'Returns aggregate market supply/demand statistics (activeCount, soldCount, p25/median/p75 INR, avgDaysOnMarket, pricePerUnit) for a category and area. Suppresses percentiles when fewer than 3 samples match.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['market:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['categoryKey'],
      properties: {
        categoryKey: { type: 'string' },
        listingType: { type: 'string', enum: ['SALE', 'RENT'], default: 'SALE' },
        locality: { type: 'string' },
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lng: { type: 'number', minimum: -180, maximum: 180 },
        radiusKm: { type: 'number', minimum: 1, maximum: 50, default: 10 },
        windowDays: { type: 'integer', enum: [30, 90, 180], default: 90 },
        lang: { type: 'string', enum: ['en', 'ml'], default: 'en' },
      },
    },
    inputSchema: MarketStatsInputSchema,
    async handler(args, ctx) {
      const lang = args.lang ?? ctx.language;

      return executeAuditedTool({
        toolName: 'market_stats',
        requiredScopes: ['market:read'],
        ctx,
        deps,
        args,
        async run() {
          const stats = await deps.dataSource.getMarketStats({
            categoryKey: args.categoryKey,
            listingType: args.listingType ?? 'SALE',
            locality: args.locality,
            lat: args.lat,
            lng: args.lng,
            radiusKm: args.radiusKm ?? 10,
            windowDays: args.windowDays ?? 90,
            lang,
          });

          if (!stats) {
            return {
              statusCode: 'ERROR',
              errorCode: 'NOT_FOUND',
              resultCount: 0,
              result: buildMcpToolErrorResult({
                code: 'NOT_FOUND',
                message: `No market segment found for category '${args.categoryKey}'`,
                requestId: ctx.requestId,
              }),
            };
          }

          const totalSamples = stats.activeCount + stats.soldCount;
          const insufficientSample = stats.insufficientSample || totalSamples < 3;

          const payload = {
            categoryKey: stats.categoryKey,
            areaLabel: stats.areaLabel,
            windowDays: stats.windowDays,
            insufficientSample,
            activeCount: stats.activeCount,
            soldCount: stats.soldCount,
            p25PriceInr: insufficientSample ? null : stats.p25PriceInr,
            medianPriceInr: insufficientSample ? null : stats.medianPriceInr,
            p75PriceInr: insufficientSample ? null : stats.p75PriceInr,
            avgDaysOnMarket: insufficientSample ? null : stats.avgDaysOnMarket,
            pricePerUnit: insufficientSample ? null : stats.pricePerUnit,
          };

          const text = insufficientSample
            ? `Insufficient market sample for **${stats.categoryKey}** in ${stats.areaLabel} (${totalSamples} listings in ${stats.windowDays}d; minimum 3 required).`
            : `**${stats.categoryKey}** in ${stats.areaLabel} (${stats.windowDays}d): ${stats.activeCount} active, ${stats.soldCount} sold · Median ₹${(stats.medianPriceInr ?? 0).toLocaleString('en-IN')} (P25 ₹${(stats.p25PriceInr ?? 0).toLocaleString('en-IN')} – P75 ₹${(stats.p75PriceInr ?? 0).toLocaleString('en-IN')})`;

          return {
            resultCount: totalSamples,
            result: {
              isError: false,
              content: [{ type: 'text', text }],
              structuredContent: payload,
            },
          };
        },
      });
    },
  });
}
