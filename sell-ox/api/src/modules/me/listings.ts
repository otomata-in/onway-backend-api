import {
  buildListingCardSpecs,
  DEFAULT_PAGE_LIMIT,
  ListingCardDtoSchema,
  type ListingStatus,
  MeListingsQuerySchema,
  PaginationMetaSchema,
  toPricePerUnitDisplayDto,
  type VerificationType,
} from '@sellox/contracts';
import { z } from 'zod';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const SellerListingStatsSchema = z.object({
  views: z.number().int().min(0),
  saves: z.number().int().min(0),
  chats: z.number().int().min(0),
  pendingOffers: z.number().int().min(0),
  priceHint: z.string().nullable().optional(),
});

const MeListingItemSchema = ListingCardDtoSchema.extend({
  sellerStats: SellerListingStatsSchema,
});

const MeListingsResponseSchema = z.object({
  data: z.array(MeListingItemSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

interface CursorPayload {
  readonly v: 1;
  readonly s: string; // ISO createdAt
  readonly id: string;
}

function encodeCursor(createdAt: Date, id: string): string {
  const payload: CursorPayload = { v: 1, s: createdAt.toISOString(), id };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(raw: string): CursorPayload {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as Partial<CursorPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.s !== 'string' ||
      typeof parsed.id !== 'string' ||
      Number.isNaN(Date.parse(parsed.s))
    ) {
      throw new Error('Malformed cursor payload');
    }
    return { v: 1, s: parsed.s, id: parsed.id };
  } catch {
    throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
  }
}

function formatInr(amount: number, listingType: string): { formatted: string; shortFormatted: string } {
  if (listingType === 'GIVEAWAY' || amount === 0) {
    return { formatted: 'Free', shortFormatted: 'Free' };
  }
  const formatted = `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
  let shortFormatted = formatted;
  if (amount >= 10_000_000) {
    shortFormatted = `₹${(amount / 10_000_000).toFixed(amount % 10_000_000 === 0 ? 0 : 1)} Cr`;
  } else if (amount >= 100_000) {
    shortFormatted = `₹${(amount / 100_000).toFixed(amount % 100_000 === 0 ? 0 : 1)} L`;
  } else if (amount >= 1_000) {
    shortFormatted = `₹${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}k`;
  }
  return { formatted, shortFormatted };
}

const meListingsRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/me/listings',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'List authenticated seller inventory with telemetry stats',
      querystring: MeListingsQuerySchema,
      response: {
        200: MeListingsResponseSchema,
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const limit = req.query.limit ?? DEFAULT_PAGE_LIMIT;
      const decodedCursor = req.query.cursor ? decodeCursor(req.query.cursor) : null;

      const where: Record<string, unknown> = {
        sellerId: userId,
        deletedAt: null,
        ...(req.query.status ? { status: req.query.status as ListingStatus } : {}),
        ...(req.query.mode && req.query.mode !== 'all' ? { modeKey: req.query.mode } : {}),
      };

      if (decodedCursor) {
        const cursorDate = new Date(decodedCursor.s);
        where.OR = [
          { createdAt: { lt: cursorDate } },
          { createdAt: cursorDate, id: { gt: decodedCursor.id } },
        ];
      }

      const [rows, totalApprox] = await Promise.all([
        app.prisma.listing.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          take: limit + 1,
          include: {
            media: {
              orderBy: { sortOrder: 'asc' },
              take: 1,
            },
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
            _count: {
              select: {
                media: true,
                offers: {
                  where: { status: 'PENDING' },
                },
              },
            },
          },
        }),
        app.prisma.listing.count({
          where: {
            sellerId: userId,
            deletedAt: null,
            ...(req.query.status ? { status: req.query.status as ListingStatus } : {}),
            ...(req.query.mode && req.query.mode !== 'all' ? { modeKey: req.query.mode } : {}),
          },
        }),
      ]);

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const lastRow = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && lastRow ? encodeCursor(lastRow.createdAt, lastRow.id) : null;

      const data = pageRows.map((row) => {
        const thumb = row.media[0] ?? null;
        const { formatted, shortFormatted } = formatInr(row.priceInr, row.listingType);
        const attrs =
          row.attributes && typeof row.attributes === 'object' && !Array.isArray(row.attributes)
            ? (row.attributes as Record<string, unknown>)
            : {};
        const verifications: VerificationType[] = [];
        if (row.seller.phoneVerified) verifications.push('PHONE');
        if (row.seller.emailVerified) verifications.push('EMAIL');
        if (row.seller.govtIdVerified) verifications.push('GOVT_ID');
        if (row.seller.isDealer) verifications.push('DEALER_GST');

        return {
          id: row.id,
          publicCode: row.publicCode,
          modeKey: row.modeKey as z.infer<typeof ListingCardDtoSchema>['modeKey'],
          categoryKey: row.categoryKey,
          listingType: row.listingType,
          status: row.status,
          title: row.title,
          price: {
            amountInr: row.priceInr,
            formatted,
            shortFormatted,
            negotiable: row.negotiable,
            listingType: row.listingType,
            pricePerUnit: toPricePerUnitDisplayDto({
              categoryKey: row.categoryKey,
              modeKey: row.modeKey,
              listingType: row.listingType,
              priceInr: row.priceInr,
              attributes: attrs,
              boundaryAreaCent: row.boundaryAreaCent,
            }),
          },
          fairPriceVerdict: row.priceVerdict,
          condition: row.condition,
          openToExchange: row.openToExchange,
          thumbnail: thumb
            ? {
                id: thumb.id,
                type: thumb.type,
                status: thumb.status,
                sortOrder: thumb.sortOrder,
                width: thumb.width,
                height: thumb.height,
                durationSec: thumb.durationS,
                blurHash: thumb.blurhash,
                takenInApp: thumb.takenInApp,
                variants: {
                  thumb320: thumb.urlThumb,
                  card720: thumb.urlCard,
                  full1440: thumb.urlFull,
                  poster720: null,
                  video720p: null,
                },
              }
            : null,
          mediaCount: row._count.media,
          cardSpecs: buildListingCardSpecs({
            categoryKey: row.categoryKey,
            modeKey: row.modeKey,
            listingType: row.listingType,
            attributes: attrs,
            boundaryAreaCent: row.boundaryAreaCent,
          }),
          localityName: row.localityName,
          district: row.district,
          publicPoint: {
            lat: row.publicLat,
            lng: row.publicLng,
          },
          locationPrecision: row.locationPrecision,
          hasBoundary: row.boundaryAreaCent !== null,
          isPromoted: row.boostedUntil !== null && row.boostedUntil.getTime() > Date.now(),
          boostPlan: row.boostPlan ?? null,
          seller: {
            id: row.seller.id,
            displayName: row.seller.displayName,
            avatarUrl: row.seller.avatarUrl,
            verifications,
            ratingAvg: row.seller.ratingAvg !== null ? Number(row.seller.ratingAvg) : null,
          },
          publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
          expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
          sellerStats: {
            views: row.viewsCount,
            saves: row.savesCount,
            chats: row.chatsCount,
            pendingOffers: row._count.offers,
            priceHint:
              row.priceVerdict === 'HIGH'
                ? 'Priced above similar nearby listings'
                : row.priceVerdict === 'GOOD'
                  ? 'Great price compared to nearby listings'
                  : null,
          },
        };
      });

      return {
        data,
        meta: {
          requestId: req.requestId,
          cursor: req.query.cursor ?? null,
          nextCursor,
          hasMore,
          limit,
          totalApprox: Math.min(totalApprox, 1000),
        },
      };
    },
  });
};

export default meListingsRoutes;
