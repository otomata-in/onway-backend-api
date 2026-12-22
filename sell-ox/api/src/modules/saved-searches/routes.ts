import {
  CreateSavedSearchBodySchema,
  DeleteSavedSearchResponseSchema,
  SavedSearchDtoSchema,
  SavedSearchIdParamSchema,
  UpdateSavedSearchBodySchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { SavedSearchesService } from './service.js';

export interface SavedSearchesRoutesOptions {
  readonly now?: () => Date;
}

const savedSearchesRoutes: FastifyPluginAsync<SavedSearchesRoutesOptions> = async (
  app: FastifyInstance,
  opts: SavedSearchesRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new SavedSearchesService({
    prisma: app.prisma,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/saved-searches',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['SavedSearches'],
      summary: 'List authenticated user saved searches',
      response: {
        200: apiSuccessSchema(z.array(SavedSearchDtoSchema)),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.list(req.authUser.userId);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/saved-searches',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['SavedSearches'],
      summary: 'Create a saved search alert (25 Free / 100 Pro quota)',
      body: CreateSavedSearchBodySchema,
      response: {
        201: apiSuccessSchema(SavedSearchDtoSchema),
      },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.create(req.authUser.userId, req.body);
      reply.code(201);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/saved-searches/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['SavedSearches'],
      summary: 'Update a saved search alert or pause/resume it',
      params: SavedSearchIdParamSchema,
      body: UpdateSavedSearchBodySchema,
      response: {
        200: apiSuccessSchema(SavedSearchDtoSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.update(
        req.authUser.userId,
        req.params.id,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/saved-searches/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['SavedSearches'],
      summary: 'Delete a saved search alert',
      params: SavedSearchIdParamSchema,
      response: {
        200: apiSuccessSchema(DeleteSavedSearchResponseSchema),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.remove(req.authUser.userId, req.params.id);
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default savedSearchesRoutes;
