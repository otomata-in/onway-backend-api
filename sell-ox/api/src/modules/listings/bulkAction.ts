import { apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const BulkListingActionEnum = z.enum([
  'PUBLISH',
  'PAUSE',
  'RENEW',
  'DELETE',
  'PRICE_ADJUST_PCT',
]);

export const BulkListingActionBodySchema = z
  .object({
    listingIds: z.array(z.string().uuid()).min(1).max(50),
    action: BulkListingActionEnum,
    percentDelta: z.number().min(-50).max(100).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.action === 'PRICE_ADJUST_PCT' &&
      (val.percentDelta === undefined || !Number.isFinite(val.percentDelta))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['percentDelta'],
        message: 'percentDelta (-50 to 100) is required when action is PRICE_ADJUST_PCT',
      });
    }
  });

const BulkListingActionErrorSchema = z.object({
  listingId: z.string().uuid(),
  reason: z.string(),
});

export const BulkListingActionResponseSchema = z.object({
  action: BulkListingActionEnum,
  succeededCount: z.number().int().min(0),
  failedCount: z.number().int().min(0),
  updatedIds: z.array(z.string().uuid()),
  errors: z.array(BulkListingActionErrorSchema),
});

export const bulkListingActionRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'POST',
    url: '/v1/listings/bulk-action',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Listings'],
      summary: 'Execute a bulk seller action across up to 50 owned listings',
      body: BulkListingActionBodySchema,
      response: {
        200: apiSuccessSchema(BulkListingActionResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const { action, percentDelta } = req.body;
      const uniqueIds = Array.from(new Set(req.body.listingIds));
      const now = new Date();
      const defaultExpiry = new Date(now.getTime() + THIRTY_DAYS_MS);

      const listings = await app.prisma.listing.findMany({
        where: {
          id: { in: uniqueIds },
          deletedAt: null,
        },
        select: {
          id: true,
          sellerId: true,
          status: true,
          listingType: true,
          priceInr: true,
          publishedAt: true,
          expiresAt: true,
        },
      });

      const byId = new Map(listings.map((item) => [item.id, item]));
      const updatedIds: string[] = [];
      const errors: Array<{ listingId: string; reason: string }> = [];

      for (const listingId of uniqueIds) {
        const listing = byId.get(listingId);
        if (!listing) {
          errors.push({ listingId, reason: 'Listing not found or already deleted' });
          continue;
        }
        if (listing.sellerId !== userId) {
          errors.push({ listingId, reason: 'You do not own this listing' });
          continue;
        }

        try {
          if (action === 'PUBLISH') {
            if (
              listing.status !== 'DRAFT' &&
              listing.status !== 'PAUSED' &&
              listing.status !== 'EXPIRED'
            ) {
              errors.push({
                listingId,
                reason: `Cannot publish listing in ${listing.status} status`,
              });
              continue;
            }
            await app.prisma.listing.update({
              where: { id: listing.id },
              data: {
                status: 'ACTIVE',
                publishedAt: listing.publishedAt ?? now,
                expiresAt: defaultExpiry,
                version: { increment: 1 },
              },
            });
            updatedIds.push(listing.id);
          } else if (action === 'PAUSE') {
            if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') {
              errors.push({
                listingId,
                reason: `Cannot pause listing in ${listing.status} status`,
              });
              continue;
            }
            await app.prisma.listing.update({
              where: { id: listing.id },
              data: {
                status: 'PAUSED',
                version: { increment: 1 },
              },
            });
            updatedIds.push(listing.id);
          } else if (action === 'RENEW') {
            if (
              listing.status !== 'ACTIVE' &&
              listing.status !== 'EXPIRED' &&
              listing.status !== 'PAUSED'
            ) {
              errors.push({
                listingId,
                reason: `Cannot renew listing in ${listing.status} status`,
              });
              continue;
            }
            const baseMs =
              listing.expiresAt && listing.expiresAt.getTime() > now.getTime()
                ? listing.expiresAt.getTime()
                : now.getTime();
            const nextExpiresAt = new Date(baseMs + THIRTY_DAYS_MS);
            await app.prisma.listing.update({
              where: { id: listing.id },
              data: {
                expiresAt: nextExpiresAt,
                ...(listing.status === 'EXPIRED' ? { status: 'ACTIVE' } : {}),
                version: { increment: 1 },
              },
            });
            updatedIds.push(listing.id);
          } else if (action === 'DELETE') {
            await app.prisma.listing.update({
              where: { id: listing.id },
              data: {
                deletedAt: now,
                status: 'REMOVED',
                version: { increment: 1 },
              },
            });
            updatedIds.push(listing.id);
          } else if (action === 'PRICE_ADJUST_PCT') {
            if (listing.listingType === 'GIVEAWAY') {
              errors.push({
                listingId,
                reason: 'Cannot adjust price on a GIVEAWAY listing',
              });
              continue;
            }
            if (
              listing.status === 'SOLD' ||
              listing.status === 'REMOVED' ||
              listing.status === 'REJECTED'
            ) {
              errors.push({
                listingId,
                reason: `Cannot adjust price for listing in ${listing.status} status`,
              });
              continue;
            }
            const delta = percentDelta ?? 0;
            const newPriceInr = Math.max(1, Math.round(listing.priceInr * (1 + delta / 100)));
            await app.prisma.$transaction([
              app.prisma.listing.update({
                where: { id: listing.id },
                data: {
                  priceInr: newPriceInr,
                  version: { increment: 1 },
                },
              }),
              app.prisma.listingPriceHistory.create({
                data: {
                  listingId: listing.id,
                  oldPriceInr: listing.priceInr,
                  newPriceInr,
                  changedById: userId,
                  source: 'SELLER',
                },
              }),
            ]);
            updatedIds.push(listing.id);
          }
        } catch (err) {
          errors.push({
            listingId,
            reason: err instanceof Error ? err.message : 'Failed to apply bulk action',
          });
        }
      }

      return {
        data: {
          action,
          succeededCount: updatedIds.length,
          failedCount: errors.length,
          updatedIds,
          errors,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default bulkListingActionRoutes;
