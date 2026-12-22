import { MeBoostsResponseSchema, apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { BoostsApiService } from '../boosts/service.js';

const meBoostsRoutes: FastifyPluginAsync = async (app: FastifyInstance): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new BoostsApiService({ prisma: app.prisma });

  typed.route({
    method: 'GET',
    url: '/v1/me/boosts',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me', 'Boosts'],
      summary: 'List active and historical boosts for the authenticated user',
      response: { 200: apiSuccessSchema(MeBoostsResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listMyBoosts(req.authUser.userId);
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default meBoostsRoutes;
