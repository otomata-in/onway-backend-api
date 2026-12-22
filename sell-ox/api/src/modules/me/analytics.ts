import { ACTIVE_LISTING_LIMITS } from '@sellox/config';
import {
  type SellerAnalyticsWindow,
  type SellerFunnelAnalyticsDto,
  SellerFunnelAnalyticsDtoSchema,
  SellerFunnelAnalyticsQuerySchema,
  type SellerFunnelDailyPointDto,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const MS_PER_DAY = 86_400_000;

export interface MeAnalyticsRoutesOptions {
  readonly now?: () => Date;
}

function resolveWindowDays(window: SellerAnalyticsWindow): number {
  switch (window) {
    case '7d':
      return 7;
    case '90d':
      return 90;
    case '30d':
    default:
      return 30;
  }
}

function toUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function computePct(numerator: number, denominator: number): number {
  if (denominator <= 0 || numerator <= 0) {
    return 0;
  }
  return Math.min(100, Number(((numerator / denominator) * 100).toFixed(2)));
}

export class SellerAnalyticsService {
  private readonly prisma: PrismaClient;
  private readonly getNow: () => Date;

  constructor(deps: { readonly prisma: PrismaClient; readonly now?: () => Date }) {
    this.prisma = deps.prisma;
    this.getNow = deps.now ?? (() => new Date());
  }

  public async getFunnelAnalytics(
    userId: string,
    query: {
      readonly window: SellerAnalyticsWindow;
      readonly mode?: SellerFunnelAnalyticsDto['mode'];
      readonly listingId?: string;
    },
  ): Promise<SellerFunnelAnalyticsDto> {
    const now = this.getNow();
    const windowDays = resolveWindowDays(query.window);

    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
    );
    const startUtc = new Date(todayUtc.getTime() - (windowDays - 1) * MS_PER_DAY);
    const endExclusiveUtc = new Date(todayUtc.getTime() + MS_PER_DAY);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        quotaTier: true,
        isDealer: true,
      },
    });
    if (!user) {
      throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
    }

    if (query.listingId) {
      const targetListing = await this.prisma.listing.findUnique({
        where: { id: query.listingId },
        select: { id: true, sellerId: true, deletedAt: true },
      });
      if (!targetListing || targetListing.deletedAt !== null) {
        throw new ApiHttpError('NOT_FOUND', `Listing "${query.listingId}" not found`);
      }
      if (targetListing.sellerId !== userId) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'You can only view analytics for your own listings',
        );
      }
    }

    const modeFilter =
      query.mode && query.mode !== 'all' ? { modeKey: query.mode } : {};
    const listingFilter = {
      sellerId: userId,
      deletedAt: null,
      ...(query.listingId ? { id: query.listingId } : {}),
      ...modeFilter,
    };

    const [
      sellerListings,
      activeListingsUsed,
      dailyStatsRows,
      offerRows,
      completedConvs,
    ] = await Promise.all([
      this.prisma.listing.findMany({
        where: listingFilter,
        select: {
          id: true,
          status: true,
          soldAt: true,
        },
      }),
      this.prisma.listing.count({
        where: {
          sellerId: userId,
          deletedAt: null,
          status: { in: ['ACTIVE', 'RESERVED', 'PENDING_REVIEW'] },
        },
      }),
      this.prisma.listingStatsDaily.findMany({
        where: {
          day: {
            gte: startUtc,
            lt: endExclusiveUtc,
          },
          listing: listingFilter,
        },
        select: {
          day: true,
          viewsCount: true,
          savesCount: true,
          chatsCount: true,
        },
      }),
      this.prisma.offer.findMany({
        where: {
          createdAt: {
            gte: startUtc,
            lt: endExclusiveUtc,
          },
          conversation: {
            listing: listingFilter,
          },
        },
        select: {
          id: true,
          createdAt: true,
        },
      }),
      this.prisma.conversation.findMany({
        where: {
          dealStage: 'COMPLETED',
          updatedAt: {
            gte: startUtc,
            lt: endExclusiveUtc,
          },
          listing: listingFilter,
        },
        select: {
          id: true,
          listingId: true,
          updatedAt: true,
        },
      }),
    ]);

    const buckets = new Map<
      string,
      { views: number; saves: number; chats: number; offers: number; deals: number }
    >();
    for (let i = 0; i < windowDays; i++) {
      const d = new Date(startUtc.getTime() + i * MS_PER_DAY);
      buckets.set(toUtcDateString(d), {
        views: 0,
        saves: 0,
        chats: 0,
        offers: 0,
        deals: 0,
      });
    }

    for (const row of dailyStatsRows) {
      const key = toUtcDateString(row.day);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.views += row.viewsCount;
        bucket.saves += row.savesCount;
        bucket.chats += row.chatsCount;
      }
    }

    for (const offer of offerRows) {
      const key = toUtcDateString(offer.createdAt);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.offers += 1;
      }
    }

    const completedListingIds = new Set<string>();
    for (const conv of completedConvs) {
      completedListingIds.add(conv.listingId);
      const key = toUtcDateString(conv.updatedAt);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.deals += 1;
      }
    }

    for (const listing of sellerListings) {
      if (
        listing.status === 'SOLD' &&
        listing.soldAt !== null &&
        listing.soldAt.getTime() >= startUtc.getTime() &&
        listing.soldAt.getTime() < endExclusiveUtc.getTime() &&
        !completedListingIds.has(listing.id)
      ) {
        const key = toUtcDateString(listing.soldAt);
        const bucket = buckets.get(key);
        if (bucket) {
          bucket.deals += 1;
        }
      }
    }

    let totalViews = 0;
    let totalSaves = 0;
    let totalChats = 0;
    let totalOffers = 0;
    let totalDeals = 0;
    const dailySeries: SellerFunnelDailyPointDto[] = [];

    for (const [date, b] of buckets.entries()) {
      totalViews += b.views;
      totalSaves += b.saves;
      totalChats += b.chats;
      totalOffers += b.offers;
      totalDeals += b.deals;
      dailySeries.push({
        date,
        views: b.views,
        saves: b.saves,
        chats: b.chats,
        offers: b.offers,
        deals: b.deals,
      });
    }

    const isPro = user.quotaTier === 'PRO' || user.isDealer;
    const activeListingsLimit = isPro
      ? ACTIVE_LISTING_LIMITS.PRO
      : ACTIVE_LISTING_LIMITS.FREE;

    return SellerFunnelAnalyticsDtoSchema.parse({
      window: query.window,
      mode: query.mode ?? null,
      views: totalViews,
      saves: totalSaves,
      chats: totalChats,
      offers: totalOffers,
      deals: totalDeals,
      conversionRates: {
        viewToSavePct: computePct(totalSaves, totalViews),
        viewToChatPct: computePct(totalChats, totalViews),
        chatToOfferPct: computePct(totalOffers, totalChats),
        offerToDealPct: computePct(totalDeals, totalOffers),
      },
      dailySeries,
      activeListingsUsed,
      activeListingsLimit,
      generatedAt: now.toISOString(),
    });
  }
}

/**
 * Phase 3 Seller Funnel Analytics (`P3-API-02`):
 * - `GET /v1/me/analytics?window=7d|30d|90d`
 */
const meAnalyticsRoutes: FastifyPluginAsync<MeAnalyticsRoutesOptions> = async (
  app: FastifyInstance,
  opts: MeAnalyticsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new SellerAnalyticsService({
    prisma: app.prisma,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/analytics',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Fetch seller funnel analytics (views -> saves -> chats -> offers -> deals) over 7d, 30d, or 90d',
      querystring: SellerFunnelAnalyticsQuerySchema,
      response: {
        200: apiSuccessSchema(SellerFunnelAnalyticsDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getFunnelAnalytics(req.authUser.userId, {
        window: req.query.window,
        ...(req.query.mode !== undefined ? { mode: req.query.mode } : {}),
        ...(req.query.listingId !== undefined
          ? { listingId: req.query.listingId }
          : {}),
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default meAnalyticsRoutes;

