import crypto from 'node:crypto';
import {
  InternalMcpWriteRequestSchema,
  type InternalMcpWriteRequest,
  InternalMcpWriteResponseSchema,
  type InternalMcpWriteResponse,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { Prisma } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync, preHandlerAsyncHookHandler } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const INTERNAL_MCP_TOKEN_HEADER = 'x-internal-mcp-token';

export interface InternalMcpRoutesOptions {
  /** Override expected internal token (defaults to `app.config.MCP_INTERNAL_SERVICE_TOKEN`). */
  readonly internalToken?: string;
  readonly now?: () => Date;
}

/**
 * Constant-time token comparison using `crypto.timingSafeEqual`.
 */
export function verifyInternalMcpToken(
  providedHeader: string | string[] | undefined,
  expectedToken: string | undefined,
): boolean {
  if (!expectedToken || expectedToken.length === 0) {
    return false;
  }
  const provided = Array.isArray(providedHeader) ? providedHeader[0] : providedHeader;
  if (!provided || provided.length === 0) {
    return false;
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expectedToken, 'utf8');
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

const INTERNAL_MCP_PATHS = [
  {
    url: '/internal/mcp/drafts',
    summary: 'Internal MCP write bridge for creating draft agent actions',
  },
  {
    url: '/internal/mcp/saved-searches',
    summary: 'Internal MCP write bridge for creating saved-search agent actions',
  },
  {
    url: '/internal/mcp/watchlist',
    summary: 'Internal MCP write bridge for creating watchlist agent actions',
  },
  {
    url: '/internal/mcp/agent-actions',
    summary: 'Internal MCP write bridge for proposing HITL agent actions',
  },
] as const;

const internalMcpRoutes: FastifyPluginAsync<InternalMcpRoutesOptions> = async (
  app: FastifyInstance,
  opts: InternalMcpRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const nowFn = opts.now ?? (() => new Date());

  const requireInternalMcpToken: preHandlerAsyncHookHandler = async (req) => {
    const expected = opts.internalToken ?? app.config.MCP_INTERNAL_SERVICE_TOKEN;
    const provided = req.headers[INTERNAL_MCP_TOKEN_HEADER];
    if (!verifyInternalMcpToken(provided, expected)) {
      throw new ApiHttpError('UNAUTHORIZED', 'Invalid or missing X-Internal-Mcp-Token');
    }
  };

  const handleWriteProposal = async (
    body: InternalMcpWriteRequest,
  ): Promise<InternalMcpWriteResponse> => {
    const now = nowFn();
    const expiresAt = new Date(now.getTime() + body.expiresInMinutes * 60_000);
    const id = crypto.randomUUID();

    const created = await app.prisma.agentAction.create({
      data: {
        id,
        userId: body.userId,
        listingId: body.targetListingId ?? null,
        kind: body.kind,
        status: 'PENDING',
        summaryEn: body.summary,
        summaryMl: body.summary,
        payloadJson: body.payload as Prisma.InputJsonValue,
        payloadDigest: body.payloadDigest,
        expiresAt,
        createdAt: now,
        updatedAt: now,
      },
    });

    return {
      actionId: created.id,
      status: created.status,
      payloadDigest: created.payloadDigest,
      expiresAt: created.expiresAt.toISOString(),
    };
  };

  for (const route of INTERNAL_MCP_PATHS) {
    typed.route({
      method: 'POST',
      url: route.url,
      config: { rateLimit: 'RATE_WRITE' },
      onRequest: [requireInternalMcpToken],
      schema: {
        tags: ['Internal MCP'],
        summary: route.summary,
        body: InternalMcpWriteRequestSchema,
        response: { 201: apiSuccessSchema(InternalMcpWriteResponseSchema) },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        const data = await handleWriteProposal(req.body);
        return reply.code(201).send({ data, meta: { requestId: req.requestId } });
      },
    });
  }
};

export default internalMcpRoutes;
