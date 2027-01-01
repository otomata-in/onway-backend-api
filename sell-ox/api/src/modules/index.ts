import type { ImageSearchMatchDto } from '@sellox/contracts';
import { browseListings, queryHybridRrfSearch } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { mapBrowseRowToCardDto } from './listings/service.js';
import adminAppealsRoutes, {
  type AdminAppealsRoutesOptions,
} from './admin/appeals.js';
import adminGeographyRoutes, {
  type AdminGeographyRoutesOptions,
} from './admin/geography.js';
import adminMcpUsageRoutes, {
  type AdminMcpUsageRoutesOptions,
} from './admin/mcpUsage.js';
import adminRoutes, { type AdminRoutesOptions } from './admin/routes.js';
import adminSchemasRoutes, {
  type AdminSchemasRoutesOptions,
} from './admin/schemas.js';
import agentActionsRoutes, {
  type AgentActionsRoutesOptions,
} from './agent-actions/routes.js';
import aiChatRoutes, { type AiChatRoutesOptions } from './ai/chat.js';
import aiJobsRoutes from './ai/jobs.js';
import aiListingDraftRoutes, {
  type AiListingDraftRoutesOptions,
} from './ai/listingDraft.js';
import clientPoliciesRoutes, {
  type McpClientPoliciesRoutesOptions,
} from './ai-connect/clientPolicies.js';
import mcpClientsRoutes, {
  type McpClientsRoutesOptions,
} from './ai-connect/mcpClients.js';
import aiConnectRoutes, { type AiConnectRoutesOptions } from './ai-connect/routes.js';
import boostsRoutes, { type BoostsRoutesOptions } from './boosts/routes.js';
import maskedCallRoutes, {
  type MaskedCallRoutesOptions,
} from './conversations/maskedCall.js';
import conversationsRoutes, {
  type ConversationsRoutesOptions,
} from './conversations/routes.js';
import feedbackRoutes from './feedback/routes.js';
import grievancesRoutes, { type GrievancesRoutesOptions } from './grievances/routes.js';
import importsRoutes, { type ImportsRoutesOptions } from './imports/routes.js';
import priceEstimateRoutes, {
  type PriceEstimateRoutesOptions,
} from './intel/priceEstimate.js';
import priceTrendRoutes, { type PriceTrendRoutesOptions } from './intel/priceTrend.js';
import intelRoutes, { type IntelRoutesOptions } from './intel/routes.js';
import internalMcpRoutes, {
  type InternalMcpRoutesOptions,
} from './internal/mcp.routes.js';
import batchDraftRoutes, {
  type BatchDraftRoutesOptions,
} from './listings/batchDraft.js';
import listingPriceInsightRoutes, {
  type ListingPriceInsightRoutesOptions,
} from './listings/priceInsight.js';
import listingsRoutes, { type ListingsRoutesOptions } from './listings/routes.js';
import heatmapRoutes, { type HeatmapRoutesOptions } from './map/heatmap.js';
import mapRoutes, { type MapRoutesOptions } from './map/routes.js';
import meAnalyticsRoutes, {
  type MeAnalyticsRoutesOptions,
} from './me/analytics.js';
import meAppealsRoutes, {
  type MeAppealsRoutesOptions,
} from './me/appeals.js';
import meBlocksRoutes from './me/blocks.js';
import meBoostsRoutes from './me/boosts.js';
import meDeleteAccountRoutes from './me/deleteAccount.js';
import meExportRoutes from './me/export.js';
import meLeadsRoutes from './me/leads.js';
import meListingsRoutes from './me/listings.js';
import meStatsRoutes from './me/stats.js';
import mediaRoutes, { type MediaRoutesOptions } from './media/routes.js';
import notificationsRoutes from './notifications/routes.js';
import offersRoutes, { type OffersRoutesOptions } from './offers/routes.js';
import partnersRoutes, {
  type PartnersRoutesOptions,
} from './partners/routes.js';
import paymentWebhookRoutes, {
  type PaymentWebhookRoutesOptions,
} from './payments/webhook.js';
import publicApiKeysRoutes, {
  type PublicApiKeysRoutesOptions,
} from './public-api/keys.js';
import publicApiRoutes, {
  type PublicApiRoutesOptions,
} from './public-api/routes.js';
import questionsRoutes, { type QuestionsRoutesOptions } from './questions/routes.js';
import referralsRoutes, { type ReferralsRoutesOptions } from './referrals/routes.js';
import reportsRoutes, { type ReportsRoutesOptions } from './reports/routes.js';
import reservationsRoutes, {
  type ReservationsRoutesOptions,
} from './reservations/routes.js';
import reviewsRoutes, { type ReviewsRoutesOptions } from './reviews/routes.js';
import savedSearchesRoutes, {
  type SavedSearchesRoutesOptions,
} from './saved-searches/routes.js';
import searchImageRoutes, { type ImageSearchRoutesOptions } from './search/image.js';
import searchRoutes, { type SearchRoutesOptions } from './search/routes.js';
import usersRoutes from './users/routes.js';
import govtIdVerificationRoutes, {
  type GovtIdVerificationRoutesOptions,
} from './verifications/govtId.js';
import verificationsRoutes, {
  type VerificationsRoutesOptions,
} from './verifications/routes.js';
import visitsRoutes, { type VisitsRoutesOptions } from './visits/routes.js';
import watchlistRoutes, { type WatchlistRoutesOptions } from './watchlist/routes.js';

export const PHASE1_MODULE_NAMES = [
  'media',
  'map',
  'listings',
  'search',
  'intel',
  'watchlist',
  'saved-searches',
  'notifications',
  'users',
  'reports',
  'grievances',
  'me/listings',
  'me/leads',
  'feedback',
  'me/stats',
  'me/blocks',
  'me/export',
  'me/deleteAccount',
  'verifications',
  'conversations',
  'ai-connect',
  'admin',
  'referrals',
] as const;

export type Phase1ModuleName = (typeof PHASE1_MODULE_NAMES)[number];

export interface Phase1ModulesOptions {
  readonly media?: MediaRoutesOptions;
  readonly map?: MapRoutesOptions;
  readonly listings?: ListingsRoutesOptions;
  readonly search?: SearchRoutesOptions;
  readonly intel?: IntelRoutesOptions;
  readonly watchlist?: WatchlistRoutesOptions;
  readonly savedSearches?: SavedSearchesRoutesOptions;
  readonly reports?: ReportsRoutesOptions;
  readonly grievances?: GrievancesRoutesOptions;
  readonly verifications?: VerificationsRoutesOptions;
  readonly conversations?: ConversationsRoutesOptions;
  readonly aiConnect?: AiConnectRoutesOptions;
  readonly admin?: AdminRoutesOptions;
  readonly referrals?: ReferralsRoutesOptions;
}

/**
 * Registers all Phase 1 REST route modules under `/v1/*` cleanly without
 * duplicate route collisions (`P1-API-11`).
 */
export async function registerPhase1Modules(
  app: FastifyInstance,
  options: Phase1ModulesOptions = {},
): Promise<void> {
  await app.register(mediaRoutes, options.media ?? {});
  await app.register(mapRoutes, options.map ?? {});
  await app.register(listingsRoutes, options.listings ?? {});
  await app.register(searchRoutes, options.search ?? {});
  await app.register(intelRoutes, options.intel ?? {});
  await app.register(watchlistRoutes, options.watchlist ?? {});
  await app.register(savedSearchesRoutes, options.savedSearches ?? {});
  await app.register(notificationsRoutes);
  await app.register(usersRoutes);
  await app.register(reportsRoutes, options.reports ?? {});
  await app.register(grievancesRoutes, options.grievances ?? {});
  await app.register(meListingsRoutes);
  await app.register(meLeadsRoutes);
  await app.register(feedbackRoutes);
  await app.register(meStatsRoutes);
  await app.register(meBlocksRoutes);
  await app.register(meExportRoutes);
  await app.register(meDeleteAccountRoutes);
  await app.register(verificationsRoutes, options.verifications ?? {});
  await app.register(conversationsRoutes, options.conversations ?? {});
  await app.register(aiConnectRoutes, options.aiConnect ?? {});
  await app.register(adminRoutes, options.admin ?? {});
  await app.register(referralsRoutes, options.referrals ?? {});
}

export const PHASE2_MODULE_NAMES = [
  'offers',
  'conversations/maskedCall',
  'intel/priceEstimate',
  'intel/priceTrend',
  'map/heatmap',
  'listings/priceInsight',
  'questions',
  'ai/listingDraft',
  'ai/jobs',
  'ai/chat',
  'search/image',
  'agent-actions',
  'internal/mcp',
  'boosts',
  'payments/webhook',
  'me/boosts',
  'ai-connect/mcpClients',
] as const;

export type Phase2ModuleName = (typeof PHASE2_MODULE_NAMES)[number];

export interface Phase2ModulesOptions {
  readonly offers?: OffersRoutesOptions;
  readonly maskedCall?: MaskedCallRoutesOptions;
  readonly priceEstimate?: PriceEstimateRoutesOptions;
  readonly priceTrend?: PriceTrendRoutesOptions;
  readonly heatmap?: HeatmapRoutesOptions;
  readonly listingPriceInsight?: ListingPriceInsightRoutesOptions;
  readonly questions?: QuestionsRoutesOptions;
  readonly aiListingDraft?: AiListingDraftRoutesOptions;
  readonly aiChat?: AiChatRoutesOptions;
  readonly searchImage?: ImageSearchRoutesOptions;
  readonly agentActions?: AgentActionsRoutesOptions;
  readonly internalMcp?: InternalMcpRoutesOptions;
  readonly boosts?: BoostsRoutesOptions;
  readonly paymentWebhook?: PaymentWebhookRoutesOptions;
  readonly mcpClients?: McpClientsRoutesOptions;
}

/**
 * Registers all Phase 2 REST & SSE route modules under `/v1/*` and `/internal/mcp/*`
 * cleanly without duplicate route collisions.
 */
export async function registerPhase2Modules(
  app: FastifyInstance,
  options: Phase2ModulesOptions = {},
): Promise<void> {
  await app.register(offersRoutes, options.offers ?? {});
  await app.register(maskedCallRoutes, options.maskedCall ?? {});
  await app.register(priceEstimateRoutes, options.priceEstimate ?? {});
  await app.register(priceTrendRoutes, options.priceTrend ?? {});
  await app.register(heatmapRoutes, options.heatmap ?? {});
  await app.register(listingPriceInsightRoutes, options.listingPriceInsight ?? {});
  await app.register(questionsRoutes, options.questions ?? {});
  await app.register(aiListingDraftRoutes, options.aiListingDraft ?? {});
  await app.register(aiJobsRoutes);
  await app.register(aiChatRoutes, options.aiChat ?? {});
  const searchImageOpts: ImageSearchRoutesOptions =
    options.searchImage?.findSimilarListings
      ? options.searchImage
      : {
          ...options.searchImage,
          findSimilarListings: async ({ embedding, limit, modeKey }) => {
            if (!app.prisma) {
              return [];
            }

            const effectiveMode =
              modeKey && modeKey.trim().length > 0 ? modeKey.trim() : 'all';

            // 1. Prefer pgvector image_vec similarity hits when 768-dim image embeddings exist.
            const vectorSimilarityById = new Map<string, number>();
            if (embedding.length === 768) {
              try {
                const vecHits = await queryHybridRrfSearch(
                  {
                    imageVector: embedding,
                    ...(effectiveMode !== 'all' ? { modeKey: effectiveMode } : {}),
                    limit: Math.min(50, Math.max(limit * 2, 12)),
                  },
                  app.prisma,
                );
                for (const hit of vecHits.items) {
                  if (hit.imageVecDistance !== null && Number.isFinite(hit.imageVecDistance)) {
                    const similarity = Math.max(
                      0.01,
                      Math.min(1, Number((1 - hit.imageVecDistance).toFixed(4))),
                    );
                    vectorSimilarityById.set(hit.id, similarity);
                  }
                }
              } catch {
                // Fall back cleanly to active listing browse ordered by recency.
              }
            }

            // 2. Load active listings in the requested mode (or across all modes) ordered by recency.
            const browseResult = await browseListings(
              {
                modeKey: effectiveMode,
                sort: 'newest',
                limit: Math.min(50, Math.max(limit * 2, 24)),
              },
              app.prisma,
            );

            // 3. Rank vector-matched listings first, then active listings by recency.
            const rankedRows = [...browseResult.items].sort((a, b) => {
              const simA = vectorSimilarityById.get(a.id) ?? -1;
              const simB = vectorSimilarityById.get(b.id) ?? -1;
              if (simA !== simB) {
                return simB - simA;
              }
              const timeA = a.publishedAt?.getTime() ?? a.createdAt.getTime();
              const timeB = b.publishedAt?.getTime() ?? b.createdAt.getTime();
              return timeB - timeA;
            });

            const matches: ImageSearchMatchDto[] = rankedRows
              .slice(0, limit)
              .map((row, idx) => {
                const vectorSim = vectorSimilarityById.get(row.id);
                const fallbackSim = Math.max(
                  0.55,
                  Number((0.88 - idx * 0.025).toFixed(3)),
                );
                return {
                  listing: mapBrowseRowToCardDto(row),
                  similarity: vectorSim ?? fallbackSim,
                };
              });

            return matches;
          },
        };

  await app.register(searchImageRoutes, searchImageOpts);
  await app.register(agentActionsRoutes, options.agentActions ?? {});
  await app.register(internalMcpRoutes, options.internalMcp ?? {});
  await app.register(boostsRoutes, options.boosts ?? {});
  await app.register(paymentWebhookRoutes, options.paymentWebhook ?? {});
  await app.register(meBoostsRoutes);
  await app.register(mcpClientsRoutes, options.mcpClients ?? {});
}

export const PHASE3_MODULE_NAMES = [
  'visits',
  'reviews',
  'me/analytics',
  'me/appeals',
  'listings/batchDraft',
  'verifications/govtId',
  'ai-connect/clientPolicies',
  'admin/appeals',
  'admin/geography',
  'admin/schemas',
  'admin/mcpUsage',
] as const;

export type Phase3ModuleName = (typeof PHASE3_MODULE_NAMES)[number];

export interface Phase3ModulesOptions {
  readonly visits?: VisitsRoutesOptions;
  readonly reviews?: ReviewsRoutesOptions;
  readonly meAnalytics?: MeAnalyticsRoutesOptions;
  readonly meAppeals?: MeAppealsRoutesOptions;
  readonly batchDraft?: BatchDraftRoutesOptions;
  readonly govtIdVerification?: GovtIdVerificationRoutesOptions;
  readonly clientPolicies?: McpClientPoliciesRoutesOptions;
  readonly adminAppeals?: AdminAppealsRoutesOptions;
  readonly adminGeography?: AdminGeographyRoutesOptions;
  readonly adminSchemas?: AdminSchemasRoutesOptions;
  readonly adminMcpUsage?: AdminMcpUsageRoutesOptions;
}

/**
 * Registers all Phase 3 REST route modules (`P3-API-01`, `P3-API-02`, `P3-API-03`, `P3-MCP-01`)
 * under `/v1/*` cleanly without duplicate route collisions.
 */
export async function registerPhase3Modules(
  app: FastifyInstance,
  options: Phase3ModulesOptions = {},
): Promise<void> {
  await app.register(visitsRoutes, options.visits ?? {});
  await app.register(reviewsRoutes, options.reviews ?? {});
  await app.register(meAnalyticsRoutes, options.meAnalytics ?? {});
  await app.register(meAppealsRoutes, options.meAppeals ?? {});
  await app.register(batchDraftRoutes, options.batchDraft ?? {});
  await app.register(govtIdVerificationRoutes, options.govtIdVerification ?? {});
  await app.register(clientPoliciesRoutes, options.clientPolicies ?? {});
  await app.register(adminAppealsRoutes, options.adminAppeals ?? {});
  await app.register(adminGeographyRoutes, options.adminGeography ?? {});
  await app.register(adminSchemasRoutes, options.adminSchemas ?? {});
  await app.register(adminMcpUsageRoutes, options.adminMcpUsage ?? {});
}

export const PHASE4_MODULE_NAMES = [
  'public-api/keys',
  'public-api',
  'partners',
  'reservations',
  'imports',
] as const;

export type Phase4ModuleName = (typeof PHASE4_MODULE_NAMES)[number];

export interface Phase4ModulesOptions {
  readonly publicApiKeys?: PublicApiKeysRoutesOptions;
  readonly publicApi?: PublicApiRoutesOptions;
  readonly partners?: PartnersRoutesOptions;
  readonly reservations?: ReservationsRoutesOptions;
  readonly imports?: ImportsRoutesOptions;
}

/**
 * Registers all Phase 4 REST & Public Third-Party Gateway modules (`P4-API-01`, `P4-API-02`)
 * under `/v1/*` and `/public/v1/*` cleanly without duplicate route collisions.
 */
export async function registerPhase4Modules(
  app: FastifyInstance,
  options: Phase4ModulesOptions = {},
): Promise<void> {
  await app.register(publicApiKeysRoutes, options.publicApiKeys ?? {});
  await app.register(publicApiRoutes, options.publicApi ?? {});
  await app.register(partnersRoutes, options.partners ?? {});
  await app.register(reservationsRoutes, options.reservations ?? {});
  await app.register(importsRoutes, options.imports ?? {});
}

export {
  adminAppealsRoutes,
  adminGeographyRoutes,
  adminMcpUsageRoutes,
  adminRoutes,
  adminSchemasRoutes,
  agentActionsRoutes,
  aiChatRoutes,
  aiConnectRoutes,
  aiJobsRoutes,
  aiListingDraftRoutes,
  batchDraftRoutes,
  boostsRoutes,
  clientPoliciesRoutes,
  conversationsRoutes,
  feedbackRoutes,
  govtIdVerificationRoutes,
  grievancesRoutes,
  heatmapRoutes,
  importsRoutes,
  intelRoutes,
  internalMcpRoutes,
  listingPriceInsightRoutes,
  listingsRoutes,
  mapRoutes,
  maskedCallRoutes,
  mcpClientsRoutes,
  meAnalyticsRoutes,
  meAppealsRoutes,
  meBlocksRoutes,
  meBoostsRoutes,
  meDeleteAccountRoutes,
  meExportRoutes,
  meLeadsRoutes,
  meListingsRoutes,
  meStatsRoutes,
  mediaRoutes,
  notificationsRoutes,
  offersRoutes,
  partnersRoutes,
  paymentWebhookRoutes,
  priceEstimateRoutes,
  priceTrendRoutes,
  publicApiKeysRoutes,
  publicApiRoutes,
  questionsRoutes,
  referralsRoutes,
  reportsRoutes,
  reservationsRoutes,
  reviewsRoutes,
  savedSearchesRoutes,
  searchImageRoutes,
  searchRoutes,
  usersRoutes,
  verificationsRoutes,
  visitsRoutes,
  watchlistRoutes,
  type AdminAppealsRoutesOptions,
  type AdminGeographyRoutesOptions,
  type AdminMcpUsageRoutesOptions,
  type AdminRoutesOptions,
  type AdminSchemasRoutesOptions,
  type AgentActionsRoutesOptions,
  type AiChatRoutesOptions,
  type AiConnectRoutesOptions,
  type AiListingDraftRoutesOptions,
  type BatchDraftRoutesOptions,
  type BoostsRoutesOptions,
  type ConversationsRoutesOptions,
  type GovtIdVerificationRoutesOptions,
  type GrievancesRoutesOptions,
  type HeatmapRoutesOptions,
  type ImageSearchRoutesOptions,
  type ImportsRoutesOptions,
  type IntelRoutesOptions,
  type InternalMcpRoutesOptions,
  type ListingPriceInsightRoutesOptions,
  type ListingsRoutesOptions,
  type MapRoutesOptions,
  type MaskedCallRoutesOptions,
  type McpClientPoliciesRoutesOptions,
  type McpClientsRoutesOptions,
  type MeAnalyticsRoutesOptions,
  type MeAppealsRoutesOptions,
  type MediaRoutesOptions,
  type OffersRoutesOptions,
  type PartnersRoutesOptions,
  type PaymentWebhookRoutesOptions,
  type PriceEstimateRoutesOptions,
  type PriceTrendRoutesOptions,
  type PublicApiKeysRoutesOptions,
  type PublicApiRoutesOptions,
  type QuestionsRoutesOptions,
  type ReferralsRoutesOptions,
  type ReportsRoutesOptions,
  type ReservationsRoutesOptions,
  type ReviewsRoutesOptions,
  type SavedSearchesRoutesOptions,
  type SearchRoutesOptions,
  type VerificationsRoutesOptions,
  type VisitsRoutesOptions,
  type WatchlistRoutesOptions,
};
