import {
  BoostCheckoutResponseSchema,
  BoostPlansListResponseSchema,
  CreateBoostCheckoutRequestSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { BoostService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { BoostsApiService } from './service.js';

export interface BoostsRoutesOptions {
  readonly boostService?: BoostService;
  readonly now?: () => Date;
}

const boostsRoutes: FastifyPluginAsync<BoostsRoutesOptions> = async (
  app: FastifyInstance,
  opts: BoostsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new BoostsApiService({
    prisma: app.prisma,
    ...(opts.boostService !== undefined ? { boostService: opts.boostService } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  for (const plansUrl of ['/v1/boosts/plans', '/v1/boost-plans'] as const) {
    typed.route({
      method: 'GET',
      url: plansUrl,
      config: { rateLimit: 'RATE_DEFAULT' },
      schema: {
        tags: ['Boosts'],
        summary: 'List available listing boost plans and INR pricing',
        response: { 200: apiSuccessSchema(BoostPlansListResponseSchema) },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'public, max-age=300');
        const data = service.listPlans();
        return { data, meta: { requestId: req.requestId } };
      },
    });
  }

  for (const checkoutUrl of ['/v1/boosts/checkout', '/v1/listings/:id/boost'] as const) {
    typed.route({
      method: 'POST',
      url: checkoutUrl,
      config: { rateLimit: 'RATE_WRITE', idempotency: true },
      preHandler: [app.authenticate],
      schema: {
        tags: ['Boosts'],
        summary: 'Create a boost checkout order for an owned listing',
        body: CreateBoostCheckoutRequestSchema,
        response: { 201: apiSuccessSchema(BoostCheckoutResponseSchema) },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        if (!req.authUser) {
          throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
        }
        const data = await service.createCheckout(
          req.authUser.userId,
          req.authUser.role,
          req.body,
        );
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      },
    });
  }
};

export default boostsRoutes;
