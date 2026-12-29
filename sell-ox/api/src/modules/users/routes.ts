import {
  BlockActionResponseSchema,
  buildListingCardSpecs,
  type ListingCardDto,
  ModeKeySchema,
  PublicUserListingsQuerySchema,
  PublicUserProfileDtoSchema,
  toPricePerUnitDisplayDto,
  UserIdParamSchema,
  type VerificationType,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { formatInrDisplay, mapMediaItemToDto } from '../listings/service.js';
import { formatShortPriceInr } from '../map/service.js';

function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as { createdAt?: string; id?: string };
    if (typeof parsed.createdAt === 'string' && typeof parsed.id === 'string') {
      const date = new Date(parsed.createdAt);
      if (!Number.isNaN(date.getTime())) {
        return { createdAt: date, id: parsed.id };
      }
    }
    return null;
  } catch {
    return null;
  }
}

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

const usersRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/users/:id',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Users'],
      summary: 'Fetch public seller profile (zero raw phone/email/exact coordinates)',
      params: UserIdParamSchema,
      response: {
        200: apiSuccessSchema(PublicUserProfileDtoSchema),
      },
    },
    handler: async (req) => {
      const targetId = req.params.id;
      const user = await app.prisma.user.findUnique({
        where: { id: targetId },
        select: {
          id: true,
          displayName: true,
          bio: true,
          avatarUrl: true,
          phoneVerified: true,
          emailVerified: true,
          govtIdVerified: true,
          ratingAvg: true,
          ratingCount: true,
          soldCount: true,
          responseTimeMedianS: true,
          responseRatePct: true,
          createdAt: true,
          lastActiveAt: true,
          quotaTier: true,
          isDealer: true,
          deletedAt: true,
          homeLocality: {
            select: { nameEn: true, district: true },
          },
          _count: {
            select: {
              listings: {
                where: { status: 'ACTIVE', deletedAt: null },
              },
            },
          },
        },
      });

      if (!user || user.deletedAt !== null) {
        throw new ApiHttpError('NOT_FOUND', `User "${targetId}" not found`);
      }

      const verifications: VerificationType[] = [];
      if (user.phoneVerified) verifications.push('PHONE');
      if (user.emailVerified) verifications.push('EMAIL');
      if (user.govtIdVerified) verifications.push('GOVT_ID');
      if (user.isDealer) verifications.push('DEALER_GST');

      return {
        data: {
          id: user.id,
          displayName: user.displayName,
          bio: user.bio,
          avatarUrl: user.avatarUrl,
          localityName: user.homeLocality?.nameEn ?? null,
          district: user.homeLocality?.district ?? null,
          verifications,
          ratingAvg: user.ratingCount > 0 ? user.ratingAvg : null,
          ratingCount: user.ratingCount,
          soldCount: user.soldCount,
          activeListingCount: user._count.listings,
          responseTimeMinutes:
            user.responseTimeMedianS !== null
              ? Math.round(user.responseTimeMedianS / 60)
              : null,
          responseRatePct: user.responseRatePct,
          memberSince: user.createdAt.toISOString(),
          lastActiveAt: user.lastActiveAt ? user.lastActiveAt.toISOString() : null,
          isProSeller: user.quotaTier === 'PRO' || user.isDealer,
          isDealer: user.isDealer,
        },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/users/:id/listings',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Users'],
      summary: 'List public ACTIVE or SOLD listings for a seller',
      params: UserIdParamSchema,
      querystring: PublicUserListingsQuerySchema,
    },
    handler: async (req) => {
      const targetUserId = req.params.id;
      const viewerId = req.authUser?.userId ?? null;

      if (viewerId && viewerId !== targetUserId) {
        const block = await app.prisma.block.findFirst({
          where: {
            OR: [
              { blockerId: viewerId, blockedId: targetUserId },
              { blockerId: targetUserId, blockedId: viewerId },
            ],
          },
          select: { blockerId: true },
        });
        if (block) {
          return {
            data: [],
            meta: {
              requestId: req.requestId,
              nextCursor: null,
              hasMore: false,
            },
          };
        }
      }

      const limit = req.query.limit;
      const decoded = req.query.cursor ? decodeCursor(req.query.cursor) : null;
      if (req.query.cursor && !decoded) {
        throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
      }

      const rows = await app.prisma.listing.findMany({
        where: {
          sellerId: targetUserId,
          status: req.query.status,
          deletedAt: null,
          ...(req.query.mode && req.query.mode !== 'all'
            ? { modeKey: req.query.mode }
            : {}),
          ...(decoded
            ? {
                OR: [
                  { createdAt: { lt: decoded.createdAt } },
                  {
                    createdAt: decoded.createdAt,
                    id: { lt: decoded.id },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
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
          createdAt: true,
          seller: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
              phoneVerified: true,
              emailVerified: true,
              govtIdVerified: true,
              isDealer: true,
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
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const last = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && last ? encodeCursor(last.createdAt, last.id) : null;

      const data: ListingCardDto[] = pageRows.map((l) => {
        const parsedMode = ModeKeySchema.safeParse(l.modeKey);
        const attrs =
          l.attributes && typeof l.attributes === 'object' && !Array.isArray(l.attributes)
            ? (l.attributes as Record<string, unknown>)
            : {};
        const verifications: VerificationType[] = [];
        if (l.seller.phoneVerified) verifications.push('PHONE');
        if (l.seller.emailVerified) verifications.push('EMAIL');
        if (l.seller.govtIdVerified) verifications.push('GOVT_ID');
        if (l.seller.isDealer) verifications.push('DEALER_GST');

        return {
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
      });

      return {
        data,
        meta: {
          requestId: req.requestId,
          nextCursor,
          hasMore,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/users/:id/block',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Users'],
      summary: 'Block a user and mark shared conversations BLOCKED',
      params: UserIdParamSchema,
      response: {
        200: apiSuccessSchema(BlockActionResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const blockerId = req.authUser.userId;
      const blockedId = req.params.id;
      if (blockerId === blockedId) {
        throw new ApiHttpError('VALIDATION_ERROR', 'You cannot block yourself');
      }

      await app.prisma.$transaction(async (tx) => {
        await tx.block.upsert({
          where: {
            blockerId_blockedId: { blockerId, blockedId },
          },
          create: { blockerId, blockedId },
          update: {},
        });

        await tx.conversation.updateMany({
          where: {
            status: 'OPEN',
            OR: [
              { buyerId: blockerId, sellerId: blockedId },
              { buyerId: blockedId, sellerId: blockerId },
            ],
          },
          data: {
            status: 'BLOCKED',
            version: { increment: 1 },
          },
        });
      });

      return {
        data: { blockedUserId: blockedId, blocked: true },
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/users/:id/block',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Users'],
      summary: 'Unblock a previously blocked user',
      params: UserIdParamSchema,
      response: {
        200: apiSuccessSchema(BlockActionResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      await app.prisma.block.deleteMany({
        where: {
          blockerId: req.authUser.userId,
          blockedId: req.params.id,
        },
      });

      return {
        data: { blockedUserId: req.params.id, blocked: false },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default usersRoutes;
