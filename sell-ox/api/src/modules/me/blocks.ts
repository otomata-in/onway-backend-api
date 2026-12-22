import {
  BlockUserDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const MeBlocksResponseSchema = apiSuccessSchema(z.array(BlockUserDtoSchema));

const meBlocksRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/me/blocks',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'List users blocked by the authenticated caller (no PII exposed)',
      response: {
        200: MeBlocksResponseSchema,
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const blocks = await app.prisma.block.findMany({
        where: { blockerId: req.authUser.userId },
        orderBy: { createdAt: 'desc' },
        include: {
          blocked: {
            select: {
              id: true,
              displayName: true,
              avatarUrl: true,
            },
          },
        },
      });

      const data = blocks.map((b) => ({
        userId: b.blocked.id,
        displayName: b.blocked.displayName,
        avatarUrl: b.blocked.avatarUrl,
        blockedAt: b.createdAt.toISOString(),
      }));

      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meBlocksRoutes;
