import crypto from 'node:crypto';
import {
  ConversationIdParamSchema,
  MaskedCallResponseSchema,
  type MaskedCallResponse,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const MASKED_CALL_TTL_SECONDS = 900; // 15 minutes virtual bridge window

export interface MaskedCallBridgeRequest {
  readonly callId: string;
  readonly conversationId: string;
  readonly callerId: string;
  readonly calleeId: string;
}

export interface MaskedCallBridgeResult {
  readonly maskedNumber: string;
  readonly providerRef: string;
  readonly status: 'INITIATED' | 'RINGING' | 'CONNECTED' | 'ENDED' | 'FAILED';
}

export interface MaskedCallProvider {
  readonly name: string;
  initiateCall(input: MaskedCallBridgeRequest): Promise<MaskedCallBridgeResult>;
}

/**
 * Safe mock masked-call provider used when `MASKED_CALL_PROVIDER` is unset or `'mock'`.
 * Always returns a synthetic virtual relay number and never exposes any real `phoneE164`.
 */
export class MockMaskedCallProvider implements MaskedCallProvider {
  public readonly name = 'mock';

  public async initiateCall(input: MaskedCallBridgeRequest): Promise<MaskedCallBridgeResult> {
    const hash = crypto.createHash('sha256').update(input.callId).digest();
    const suffix = String((hash.readUInt32BE(0) % 900000) + 100000);
    return {
      maskedNumber: `+918040${suffix}`,
      providerRef: `mock_${input.callId.slice(0, 12)}`,
      status: 'INITIATED',
    };
  }
}

export function resolveMaskedCallProvider(providerEnv?: string): MaskedCallProvider {
  const mode = (providerEnv ?? process.env.MASKED_CALL_PROVIDER ?? 'mock').trim().toLowerCase();
  // Live telephony adapters (e.g. exotel/knowlarity/twilio) plug in here once credentials are provisioned.
  // Until then, safely fall back to the mock relay bridge so no raw phoneE164 is ever leaked.
  if (mode === '' || mode === 'mock') {
    return new MockMaskedCallProvider();
  }
  return new MockMaskedCallProvider();
}

export interface MaskedCallServiceDeps {
  readonly prisma: PrismaClient;
  readonly provider?: MaskedCallProvider;
  readonly now?: () => Date;
}

export class MaskedCallService {
  private readonly prisma: PrismaClient;
  private readonly provider: MaskedCallProvider;
  private readonly now: () => Date;

  constructor(deps: MaskedCallServiceDeps) {
    this.prisma = deps.prisma;
    this.provider = deps.provider ?? resolveMaskedCallProvider();
    this.now = deps.now ?? (() => new Date());
  }

  public async initiateConversationCall(
    conversationId: string,
    callerId: string,
  ): Promise<MaskedCallResponse> {
    const conv = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        id: true,
        buyerId: true,
        sellerId: true,
        status: true,
      },
    });

    if (!conv) {
      throw new ApiHttpError('NOT_FOUND', `Conversation "${conversationId}" not found`);
    }
    if (conv.buyerId !== callerId && conv.sellerId !== callerId) {
      throw new ApiHttpError('FORBIDDEN', 'Only conversation participants can initiate a call');
    }
    if (conv.status === 'BLOCKED') {
      throw new ApiHttpError('FORBIDDEN', 'Calls are disabled for blocked conversations');
    }

    const calleeId = conv.buyerId === callerId ? conv.sellerId : conv.buyerId;
    const callId = crypto.randomUUID();
    const now = this.now();
    const expiresAt = new Date(now.getTime() + MASKED_CALL_TTL_SECONDS * 1_000);

    const bridge = await this.provider.initiateCall({
      callId,
      conversationId: conv.id,
      callerId,
      calleeId,
    });

    // Strict zero-PII invariant: only return synthetic virtual relay metadata, never phoneE164.
    return {
      callId,
      maskedNumber: bridge.maskedNumber,
      status: bridge.status,
      expiresAt: expiresAt.toISOString(),
      providerRef: bridge.providerRef,
    };
  }
}

export interface MaskedCallRoutesOptions {
  readonly provider?: MaskedCallProvider;
  readonly now?: () => Date;
}

const maskedCallRoutes: FastifyPluginAsync<MaskedCallRoutesOptions> = async (
  app: FastifyInstance,
  opts: MaskedCallRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new MaskedCallService({
    prisma: app.prisma,
    ...(opts.provider !== undefined ? { provider: opts.provider } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'POST',
    url: '/v1/conversations/:id/call',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Conversations'],
      summary: 'Initiate a privacy-preserving masked voice call between conversation participants',
      params: ConversationIdParamSchema,
      response: { 201: apiSuccessSchema(MaskedCallResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.initiateConversationCall(req.params.id, req.authUser.userId);
      return reply.code(201).send({ data, meta: { requestId: req.requestId } });
    },
  });
};

export default maskedCallRoutes;
