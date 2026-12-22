import {
  DeleteMeBodySchema,
  DeleteMeResponseSchema,
  QUEUE_NAMES,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const PURGE_GRACE_DAYS = 30;
const MS_PER_DAY = 86_400_000;

const meDeleteAccountRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'DELETE',
    url: '/v1/me',
    config: {
      rateLimit: 'RATE_WRITE',
      idempotency: true,
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Soft-delete account, scrub PII, revoke tokens/PATs, and enqueue media.purge',
      body: DeleteMeBodySchema,
      response: {
        200: apiSuccessSchema(DeleteMeResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const now = new Date();
      const scheduledPurgeAt = new Date(now.getTime() + PURGE_GRACE_DAYS * MS_PER_DAY);

      const { objectKeysToPurge, patTokenHashes } = await app.prisma.$transaction(
        async (tx) => {
          const user = await tx.user.findUnique({
            where: { id: userId },
            select: { id: true, status: true },
          });

          if (!user) {
            throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
          }

          if (user.status === 'DELETED') {
            return { objectKeysToPurge: [] as string[], patTokenHashes: [] as string[] };
          }

          // Block deletion if user has any active RESERVED listing (either as seller or accepted-offer buyer)
          const [sellerReservedCount, buyerReservedCount] = await Promise.all([
            tx.listing.count({
              where: {
                sellerId: userId,
                status: 'RESERVED',
                deletedAt: null,
              },
            }),
            tx.conversation.count({
              where: {
                buyerId: userId,
                listing: {
                  status: 'RESERVED',
                  deletedAt: null,
                },
                offers: {
                  some: { status: 'ACCEPTED' },
                },
              },
            }),
          ]);

          if (sellerReservedCount > 0 || buyerReservedCount > 0) {
            throw new ApiHttpError(
              'CONFLICT',
              'Cannot delete account while a RESERVED deal is active. Complete or cancel the deal first.',
            );
          }

          const activeApiTokens = await tx.apiToken.findMany({
            where: { userId, revokedAt: null },
            select: { id: true, tokenHash: true },
          });

          const userMedia = await tx.listingMedia.findMany({
            where: {
              listing: { sellerId: userId },
            },
            select: { objectKeyRaw: true },
          });

          // Scrub PII while retaining anonymized row for immutable moderation/audit FK integrity
          await tx.user.update({
            where: { id: userId },
            data: {
              status: 'DELETED',
              displayName: 'Deleted User',
              phoneE164: null,
              email: null,
              avatarUrl: null,
              bio: null,
              phoneVerified: false,
              emailVerified: false,
              govtIdVerified: false,
              deletedAt: now,
              updatedAt: now,
            },
          });

          // Move active/draft/paused listings to REMOVED
          await tx.listing.updateMany({
            where: {
              sellerId: userId,
              deletedAt: null,
              status: { in: ['DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED'] },
            },
            data: {
              status: 'REMOVED',
              deletedAt: now,
              updatedAt: now,
              version: { increment: 1 },
            },
          });

          // Revoke all refresh tokens, API tokens/PATs, and push devices
          await Promise.all([
            tx.refreshToken.updateMany({
              where: { userId, revokedAt: null },
              data: {
                revokedAt: now,
                revokeReason: 'ACCOUNT_DELETED',
              },
            }),
            tx.apiToken.updateMany({
              where: { userId, revokedAt: null },
              data: {
                revokedAt: now,
              },
            }),
            tx.device.updateMany({
              where: { userId, revokedAt: null },
              data: {
                pushEnabled: false,
                revokedAt: now,
              },
            }),
            tx.oAuthRefreshToken?.updateMany
              ? tx.oAuthRefreshToken.updateMany({
                  where: { userId, revokedAt: null },
                  data: { revokedAt: now },
                })
              : Promise.resolve(),
          ]);

          return {
            objectKeysToPurge: userMedia
              .map((m) => m.objectKeyRaw)
              .filter((k): k is string => typeof k === 'string' && k.length > 0),
            patTokenHashes: activeApiTokens.map((t) => t.tokenHash),
          };
        },
      );

      // Immediately evict cached PAT hashes from Redis so revoked tokens fail instantaneously
      if (patTokenHashes.length > 0) {
        const redisKeys = patTokenHashes.map((h) => `auth:pat:${h}`);
        await app.redis.del(...redisKeys);
      }

      // Enqueue DPDP media purge job if user owned any uploaded objects
      if (objectKeysToPurge.length > 0) {
        await app.queues.enqueue(QUEUE_NAMES.MEDIA_PURGE, {
          userId,
          objectKeys: objectKeysToPurge,
          reason: 'ACCOUNT_DELETED',
          preserveAuditHashes: true,
        });
      }

      return {
        data: {
          status: 'DELETED' as const,
          scheduledPurgeAt: scheduledPurgeAt.toISOString(),
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meDeleteAccountRoutes;
