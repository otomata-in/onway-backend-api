import {
  AgentActionDecisionResponseSchema,
  AgentActionDtoSchema,
  AgentActionIdParamSchema,
  AgentActionListQuerySchema,
  AgentActionListResponseSchema,
  ApproveAgentActionRequestSchema,
  RejectAgentActionRequestSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { AgentActionService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { AgentActionsApiService } from './service.js';

export interface AgentActionsRoutesOptions {
  readonly agentActionService?: AgentActionService;
  readonly now?: () => Date;
}

const agentActionsRoutes: FastifyPluginAsync<AgentActionsRoutesOptions> = async (
  app: FastifyInstance,
  opts: AgentActionsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new AgentActionsApiService({
    prisma: app.prisma,
    ...(app.realtimeBroadcaster ? { broadcaster: app.realtimeBroadcaster } : {}),
    ...(app.queues ? { queues: app.queues } : {}),
    ...(opts.agentActionService !== undefined
      ? { agentActionService: opts.agentActionService }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/agent-actions',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Agent Actions'],
      summary: 'List HITL agent actions for the authenticated user',
      querystring: AgentActionListQuerySchema,
      response: { 200: apiSuccessSchema(AgentActionListResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listActions(req.authUser.userId, req.query);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/agent-actions/:id',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Agent Actions'],
      summary: 'Get a single HITL agent action by ID (owner-scoped)',
      params: AgentActionIdParamSchema,
      response: { 200: apiSuccessSchema(AgentActionDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getActionById(req.params.id, req.authUser.userId);
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/agent-actions/:id/approve',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Agent Actions'],
      summary: 'Approve and execute a pending HITL agent action with SHA-256 digest check',
      params: AgentActionIdParamSchema,
      body: ApproveAgentActionRequestSchema.optional(),
      response: { 200: apiSuccessSchema(AgentActionDecisionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.approveAction(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/agent-actions/:id/reject',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Agent Actions'],
      summary: 'Reject a pending HITL agent action',
      params: AgentActionIdParamSchema,
      body: RejectAgentActionRequestSchema.optional(),
      response: { 200: apiSuccessSchema(AgentActionDecisionResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.rejectAction(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
      );
      return { data, meta: { requestId: req.requestId } };
    },
  });
};

export default agentActionsRoutes;
