import {
  buildListingCardSpecs,
  type ListingCardDto,
  ModeKeySchema,
  toPricePerUnitDisplayDto,
  WatchRemoveResponseSchema,
  WatchUpsertResponseSchema,
  WatchlistListingParamSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import {
  AlertService,
  type AlertRepository,
  type AlertTx,
  type MachineContext,
  type WatchSnapshot,
} from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  formatInrDisplay,
  mapDomainErrorToApiError,
  mapMediaItemToDto,
} from '../listings/service.js';
import { formatShortPriceInr } from '../map/service.js';

function toUtcDayStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function createWatchlistAlertRepository(prisma: PrismaClient): AlertRepository {
  return {
    async runInTransaction<T>(fn: (tx: AlertTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const tx: AlertTx = {
          async findListingForWatch(listingId) {
            const row = await ptx.listing.findUnique({
              where: { id: listingId },
              select: { id: true, sellerId: true, status: true, priceInr: true },
            });
            return row;
          },
          async hasActiveBlockBetween(userA, userB) {
            const block = await ptx.block.findFirst({
              where: {
                OR: [
                  { blockerId: userA, blockedId: userB },
                  { blockerId: userB, blockedId: userA },
                ],
              },
              select: { blockerId: true },
            });
            return block !== null;
          },
          async findWatch(userId, listingId) {
            const row = await ptx.watch.findUnique({
              where: { userId_listingId: { userId, listingId } },
            });
            if (!row) return null;
            return {
              id: `${row.userId}:${row.listingId}`,
              userId: row.userId,
              listingId: row.listingId,
              priceAtWatchInr: row.priceAtWatchInr,
              alertBaselinePriceInr: row.priceAtWatchInr,
              notifyOnPriceDrop: row.notifyOnPriceDrop,
              createdAt: row.createdAt,
            };
          },
          async createWatch(snapshot: WatchSnapshot) {
            const row = await ptx.watch.create({
              data: {
                userId: snapshot.userId,
                listingId: snapshot.listingId,
                priceAtWatchInr: snapshot.priceAtWatchInr,
                notifyOnPriceDrop: snapshot.notifyOnPriceDrop,
                createdAt: snapshot.createdAt,
              },
            });
            return {
              id: `${row.userId}:${row.listingId}`,
              userId: row.userId,
              listingId: row.listingId,
              priceAtWatchInr: row.priceAtWatchInr,
              alertBaselinePriceInr: row.priceAtWatchInr,
              notifyOnPriceDrop: row.notifyOnPriceDrop,
              createdAt: row.createdAt,
            };
          },
          async deleteWatch(userId, listingId) {
            const res = await ptx.watch.deleteMany({
              where: { userId, listingId },
            });
            return res.count > 0;
          },
          async incrementListingSavesCount(listingId, delta) {
            await ptx.listing.update({
              where: { id: listingId },
              data: { savesCount: { increment: delta } },
              select: { id: true },
            });
            if (delta === 1) {
              const day = toUtcDayStart(new Date());
              await ptx.listingStatsDaily.upsert({
                where: { listingId_day: { listingId, day } },
                create: {
                  listingId,
                  day,
                  viewsCount: 0,
                  savesCount: 1,
                  chatsCount: 0,
                  callsCount: 0,
                },
                update: { savesCount: { increment: 1 } },
              });
            }
          },
          countActiveSavedSearches: async () => 0,
          findSavedSearchById: async () => null,
          createSavedSearch: async (s) => s,
          updateSavedSearch: async (s) => s,
        };
        return fn(tx);
      });
    },
  };
}

export interface WatchlistRoutesOptions {
  readonly alertService?: AlertService;
  readonly now?: () => Date;
}

const watchlistRoutes: FastifyPluginAsync<WatchlistRoutesOptions> = async (
  app: FastifyInstance,
  opts: WatchlistRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const alertService =
    opts.alertService ??
    new AlertService({ repo: createWatchlistAlertRepository(app.prisma) });
  const now = opts.now ?? (() => new Date());

  const makeCtx = (userId: string, role: MachineContext['actorRole']): MachineContext => {
    const effectiveRole = role ?? 'USER';
    return {
      now: now(),
      actorId: userId,
      actorRole: effectiveRole,
      actor: { kind: effectiveRole, userId, role: effectiveRole },
    };
  };

  typed.route({
    method: 'GET',
    url: '/v1/watchlist',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Watchlist'],
      summary: 'List authenticated user watched listings with price-drop delta',
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const rows = await app.prisma.watch.findMany({
        where: { userId: req.authUser.userId },
        orderBy: { createdAt: 'desc' },
        select: {
          listingId: true,
          priceAtWatchInr: true,
          notifyOnPriceDrop: true,
          createdAt: true,
          listing: {
            select: {
              id: true,
              publicCode: true,
              modeKey: true,
              categoryKey: true,
              listingType: true,
              status: true,
              title: true,
              priceInr: true,
              negotiable: true,
              openToExchange: true,
              condition: true,
              attributes: true,
              boundaryAreaCent: true,
              priceVerdict: true,
              localityName: true,
              district: true,
              publicLat: true,
              publicLng: true,
              locationPrecision: true,
              boostedUntil: true,
              boostPlan: true,
              publishedAt: true,
              expiresAt: true,
              seller: {
                select: {
                  id: true,
                  displayName: true,
                  avatarUrl: true,
                  phoneVerified: true,
                  emailVerified: true,
                  govtIdVerified: true,
                  ratingAvg: true,
                },
              },
              media: {
                where: { status: 'READY' },
                orderBy: { sortOrder: 'asc' },
                take: 1,
                select: {
                  id: true,
                  type: true,
                  status: true,
                  sortOrder: true,
                  urlThumb: true,
                  urlCard: true,
                  urlFull: true,
                  width: true,
                  height: true,
                  durationS: true,
                  blurhash: true,
                  takenInApp: true,
                },
              },
              _count: {
                select: {
                  media: {
                    where: { status: 'READY' },
                  },
                },
              },
            },
          },
        },
      });

      const data = rows.map((row) => {
        const l = row.listing;
        const priceDropInr = Math.max(0, row.priceAtWatchInr - l.priceInr);
        const priceDropPct =
          row.priceAtWatchInr > 0
            ? Number(((priceDropInr / row.priceAtWatchInr) * 100).toFixed(1))
            : 0;
        const parsedMode = ModeKeySchema.safeParse(l.modeKey);
        const verifications: ListingCardDto['seller']['verifications'] = [];
        if (l.seller.phoneVerified) verifications.push('PHONE');
        if (l.seller.emailVerified) verifications.push('EMAIL');
        if (l.seller.govtIdVerified) verifications.push('GOVT_ID');

        const attrs =
          l.attributes && typeof l.attributes === 'object' && !Array.isArray(l.attributes)
            ? (l.attributes as Record<string, unknown>)
            : {};

        const listingCard: ListingCardDto = {
          id: l.id,
          publicCode: l.publicCode,
          modeKey: parsedMode.success ? parsedMode.data : 'all',
          categoryKey: l.categoryKey,
          listingType: l.listingType,
          status: l.status,
          title: l.title,
          price: {
            amountInr: l.priceInr,
            formatted: formatInrDisplay(l.priceInr, l.listingType),
            shortFormatted: formatShortPriceInr(l.priceInr, l.listingType),
            negotiable: l.negotiable,
            listingType: l.listingType,
            pricePerUnit: toPricePerUnitDisplayDto({
              categoryKey: l.categoryKey,
              modeKey: l.modeKey,
              listingType: l.listingType,
              priceInr: l.priceInr,
              attributes: attrs,
              boundaryAreaCent: l.boundaryAreaCent ?? null,
            }),
          },
          fairPriceVerdict: l.priceVerdict,
          condition: l.condition,
          openToExchange: l.openToExchange,
          thumbnail: l.media?.[0] ? mapMediaItemToDto(l.media[0]) : null,
          mediaCount: l._count?.media ?? l.media?.length ?? 0,
          cardSpecs: buildListingCardSpecs({
            categoryKey: l.categoryKey,
            modeKey: l.modeKey,
            listingType: l.listingType,
            attributes: attrs,
            boundaryAreaCent: l.boundaryAreaCent ?? null,
          }),
          localityName: l.localityName,
          district: l.district,
          publicPoint: {
            lat: l.publicLat,
            lng: l.publicLng,
          },
          locationPrecision: l.locationPrecision,
          hasBoundary: typeof l.boundaryAreaCent === 'number',
          isPromoted: l.boostedUntil !== null && l.boostedUntil.getTime() > Date.now(),
          boostPlan: l.boostPlan,
          isWatched: true,
          seller: {
            id: l.seller.id,
            displayName: l.seller.displayName,
            avatarUrl: l.seller.avatarUrl,
            verifications,
            ratingAvg: l.seller.ratingAvg,
          },
          publishedAt: l.publishedAt ? l.publishedAt.toISOString() : null,
          expiresAt: l.expiresAt ? l.expiresAt.toISOString() : null,
        };

        return {
          listingId: row.listingId,
          priceAtWatchInr: row.priceAtWatchInr,
          currentPriceInr: l.priceInr,
          priceDropInr,
          priceDropPct,
          notifyOnPriceDrop: row.notifyOnPriceDrop,
          watchedAt: row.createdAt.toISOString(),
          listing: listingCard,
        };
      });

      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'PUT',
    url: '/v1/watchlist/:listingId',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Watchlist'],
      summary: 'Save a listing to the user watchlist',
      params: WatchlistListingParamSchema,
      response: {
        200: apiSuccessSchema(WatchUpsertResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      try {
        const res = await alertService.addWatch(
          {
            userId: req.authUser.userId,
            listingId: req.params.listingId,
          },
          makeCtx(req.authUser.userId, req.authUser.role),
        );
        return {
          data: {
            listingId: res.watch.listingId,
            priceAtWatchInr: res.watch.priceAtWatchInr,
            watchedAt: res.watch.createdAt.toISOString(),
          },
          meta: { requestId: req.requestId },
        };
      } catch (err) {
        mapDomainErrorToApiError(err);
      }
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/watchlist/:listingId',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Watchlist'],
      summary: 'Remove a listing from the user watchlist',
      params: WatchlistListingParamSchema,
      response: {
        200: apiSuccessSchema(WatchRemoveResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      try {
        const res = await alertService.removeWatch(
          req.authUser.userId,
          req.params.listingId,
          makeCtx(req.authUser.userId, req.authUser.role),
        );
        return {
          data: { removed: res.removed },
          meta: { requestId: req.requestId },
        };
      } catch (err) {
        mapDomainErrorToApiError(err);
      }
    },
  });
};

export default watchlistRoutes;
