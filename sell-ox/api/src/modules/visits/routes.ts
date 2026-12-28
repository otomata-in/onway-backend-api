import {
  CancelVisitRequestSchema,
  CompleteVisitRequestSchema,
  ConfirmVisitRequestSchema,
  ConversationIdParamSchema,
  ProposeVisitRequestSchema,
  RescheduleVisitRequestSchema,
  SafeMeetSpotsQuerySchema,
  SafeMeetSpotsResponseSchema,
  VisitDtoSchema,
  VisitIdParamSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { VisitService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { VisitsApiService } from './service.js';

export interface VisitsRoutesOptions {
  readonly visitService?: VisitService;
  readonly now?: () => Date;
}

function extractExplicitRevealFlag(rawBody: unknown): boolean | undefined {
  if (typeof rawBody !== 'string' || rawBody.trim().length === 0) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Object.prototype.hasOwnProperty.call(parsed, 'revealExactLocation') &&
      typeof parsed.revealExactLocation === 'boolean'
    ) {
      return parsed.revealExactLocation;
    }
  } catch {
    // Ignore malformed rawBody fallback
  }
  return undefined;
}

/**
 * Phase 3 Visit Scheduling, Turn-Taking Lifecycle & `SafeMeetSpot` Suggestions (`P3-API-01`):
 * - `POST /v1/conversations/:id/visits`
 * - `GET /v1/conversations/:id/visits`
 * - `POST /v1/visits/:id/confirm`
 * - `POST /v1/visits/:id/reschedule`
 * - `POST /v1/visits/:id/cancel`
 * - `POST /v1/visits/:id/complete`
 * - `GET /v1/safe-meet-spots`
 */
const visitsRoutes: FastifyPluginAsync<VisitsRoutesOptions> = async (
  app: FastifyInstance,
  opts: VisitsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new VisitsApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.visitService !== undefined ? { visitService: opts.visitService } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/visits',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'Propose an in-person inspection visit (exactLocationRevealed is strictly false while PROPOSED)',
      params: ConversationIdParamSchema,
      body: ProposeVisitRequestSchema,
      response: { 201: apiSuccessSchema(VisitDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.proposeVisit(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/conversations/:id/visits',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'List visits for a conversation (participants only; exact location suppressed unless CONFIRMED)',
      params: ConversationIdParamSchema,
      response: { 200: apiSuccessSchema(z.array(VisitDtoSchema)) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listConversationVisits(
        req.params.id,
        req.authUser.userId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/visits/:id/confirm',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'Confirm a proposed or rescheduled visit as counterparty',
      params: VisitIdParamSchema,
      body: ConfirmVisitRequestSchema.optional(),
      response: { 200: apiSuccessSchema(VisitDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const explicitReveal = extractExplicitRevealFlag(
        (req as unknown as { rawBody?: unknown }).rawBody,
      );
      const data = await service.confirmVisit(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body ?? {},
        explicitReveal ?? true,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/visits/:id/reschedule',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'Reschedule an open visit and revoke exact-location reveal until re-confirmed',
      params: VisitIdParamSchema,
      body: RescheduleVisitRequestSchema,
      response: { 200: apiSuccessSchema(VisitDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.rescheduleVisit(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/visits/:id/cancel',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'Cancel an open visit and immediately revoke exact-location reveal',
      params: VisitIdParamSchema,
      body: CancelVisitRequestSchema.optional(),
      response: { 200: apiSuccessSchema(VisitDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.cancelVisit(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body ?? {},
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/visits/:id/complete',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Visits'],
      summary: 'Mark a CONFIRMED visit as COMPLETED or NO_SHOW',
      params: VisitIdParamSchema,
      body: CompleteVisitRequestSchema.optional(),
      response: { 200: apiSuccessSchema(VisitDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.completeVisit(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body ?? { outcome: 'COMPLETED' },
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/safe-meet-spots',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Visits'],
      summary: 'Suggest nearby curated public SafeMeetSpots (police aid posts, metro stations, malls, techparks)',
      querystring: SafeMeetSpotsQuerySchema,
      response: { 200: apiSuccessSchema(SafeMeetSpotsResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Vary', 'Accept-Language');
      const data = await service.listSafeMeetSpots(req.query, req.locale);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default visitsRoutes;

