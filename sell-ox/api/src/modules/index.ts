import type { FastifyInstance } from 'fastify';
import adminRoutes, { type AdminRoutesOptions } from './admin/routes.js';
import aiConnectRoutes, { type AiConnectRoutesOptions } from './ai-connect/routes.js';
import conversationsRoutes, {
  type ConversationsRoutesOptions,
} from './conversations/routes.js';
import grievancesRoutes, { type GrievancesRoutesOptions } from './grievances/routes.js';
import intelRoutes, { type IntelRoutesOptions } from './intel/routes.js';
import listingsRoutes, { type ListingsRoutesOptions } from './listings/routes.js';
import mapRoutes, { type MapRoutesOptions } from './map/routes.js';
import meBlocksRoutes from './me/blocks.js';
import meDeleteAccountRoutes from './me/deleteAccount.js';
import meExportRoutes from './me/export.js';
import meListingsRoutes from './me/listings.js';
import meStatsRoutes from './me/stats.js';
import mediaRoutes, { type MediaRoutesOptions } from './media/routes.js';
import notificationsRoutes from './notifications/routes.js';
import reportsRoutes, { type ReportsRoutesOptions } from './reports/routes.js';
import savedSearchesRoutes, {
  type SavedSearchesRoutesOptions,
} from './saved-searches/routes.js';
import searchRoutes, { type SearchRoutesOptions } from './search/routes.js';
import usersRoutes from './users/routes.js';
import verificationsRoutes, {
  type VerificationsRoutesOptions,
} from './verifications/routes.js';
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
  'me/stats',
  'me/blocks',
  'me/export',
  'me/deleteAccount',
  'verifications',
  'conversations',
  'ai-connect',
  'admin',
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
  await app.register(meStatsRoutes);
  await app.register(meBlocksRoutes);
  await app.register(meExportRoutes);
  await app.register(meDeleteAccountRoutes);
  await app.register(verificationsRoutes, options.verifications ?? {});
  await app.register(conversationsRoutes, options.conversations ?? {});
  await app.register(aiConnectRoutes, options.aiConnect ?? {});
  await app.register(adminRoutes, options.admin ?? {});
}

export {
  adminRoutes,
  aiConnectRoutes,
  conversationsRoutes,
  grievancesRoutes,
  intelRoutes,
  listingsRoutes,
  mapRoutes,
  meBlocksRoutes,
  meDeleteAccountRoutes,
  meExportRoutes,
  meListingsRoutes,
  meStatsRoutes,
  mediaRoutes,
  notificationsRoutes,
  reportsRoutes,
  savedSearchesRoutes,
  searchRoutes,
  usersRoutes,
  verificationsRoutes,
  watchlistRoutes,
  type AdminRoutesOptions,
  type AiConnectRoutesOptions,
  type ConversationsRoutesOptions,
  type GrievancesRoutesOptions,
  type IntelRoutesOptions,
  type ListingsRoutesOptions,
  type MapRoutesOptions,
  type MediaRoutesOptions,
  type ReportsRoutesOptions,
  type SavedSearchesRoutesOptions,
  type SearchRoutesOptions,
  type VerificationsRoutesOptions,
  type WatchlistRoutesOptions,
};

