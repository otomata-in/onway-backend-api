import crypto from 'node:crypto';
import {
  AiChatRequestSchema,
  type AiChatRequest,
  AiChatSseEventDtoSchema,
  type AiChatSseEventDto,
  type ListingCardDto,
} from '@sellox/contracts';
import {
  createIntelligenceProvider,
  type IntelligenceProvider,
} from '@sellox/intelligence';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  buildAiLanguageSteeringInstruction,
  resolveUserLanguage,
  t,
} from '../../i18n/index.js';

export interface AiChatHitlProposal {
  readonly agentActionId: string;
  readonly kind: Extract<AiChatSseEventDto, { event: 'hitl_confirm' }>['data']['kind'];
  readonly summary: string;
  readonly payloadDigest: string;
  readonly expiresAt: string;
}

export interface AiChatRoutesOptions {
  readonly intelligenceProvider?: IntelligenceProvider;
  /** Optional hook to supply matched listing cards emitted as `listing_cards` SSE events. */
  readonly searchListingsForChat?: (
    query: string,
    req: AiChatRequest,
  ) => Promise<readonly ListingCardDto[]>;
  /** Optional hook to propose a HITL confirm card emitted as `hitl_confirm` SSE events. */
  readonly proposeHitlAction?: (
    toolName: string,
    args: Record<string, unknown>,
    userId: string,
  ) => Promise<AiChatHitlProposal | null>;
}

/**
 * Validates and formats a single `AiChatSseEventDto` as a standard SSE frame.
 */
export function formatAiChatSseEvent(event: AiChatSseEventDto): string {
  const validated = AiChatSseEventDtoSchema.parse(event);
  return `event: ${validated.event}\ndata: ${JSON.stringify(validated.data)}\n\n`;
}

function splitTextIntoDeltas(text: string, maxChunkLen = 80): string[] {
  if (text.length === 0) {
    return [];
  }
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += maxChunkLen) {
    chunks.push(text.slice(i, i + maxChunkLen));
  }
  return chunks;
}

const aiChatRoutes: FastifyPluginAsync<AiChatRoutesOptions> = async (
  app: FastifyInstance,
  opts: AiChatRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const provider =
    opts.intelligenceProvider ??
    createIntelligenceProvider(app.config);

  typed.route({
    method: 'POST',
    url: '/v1/ai/chat',
    config: { rateLimit: 'RATE_AI' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI'],
      summary: 'Stream in-app AI shopping/selling assistant responses over SSE',
      body: AiChatRequestSchema,
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const sessionId = req.body.sessionId ?? crypto.randomUUID();

      reply.hijack();
      const raw = reply.raw;
      raw.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
        'X-Request-Id': req.requestId,
      });

      const writeEvent = (event: AiChatSseEventDto): void => {
        if (!raw.writableEnded) {
          raw.write(formatAiChatSseEvent(event));
        }
      };

      const lang = resolveUserLanguage(req.body.locale);
      const steeringInstruction = buildAiLanguageSteeringInstruction(lang);

      try {
        const turnMessages = [
          ...(steeringInstruction
            ? [{ role: 'user' as const, content: steeringInstruction }]
            : []),
          ...req.body.history.map((h) => ({
            role: h.role,
            content: h.content,
          })),
          { role: 'user' as const, content: req.body.message },
        ];

        const turn = await provider.chatAssistantTurn({
          requestId: req.requestId,
          language: lang,
          userContext: {
            activeModeKey: req.body.modeKey ?? 'all',
            ...(req.body.point !== undefined
              ? { lat: req.body.point.lat, lng: req.body.point.lng }
              : {}),
            ...(req.body.listingId !== undefined ? { listingId: req.body.listingId } : {}),
          },
          messages: turnMessages,
          tools: [],
        });

        const chunks = splitTextIntoDeltas(turn.replyText);
        let sequence = 0;
        for (const delta of chunks) {
          writeEvent({
            event: 'text_delta',
            data: { delta, sequence },
          });
          sequence += 1;
        }

        if (opts.searchListingsForChat) {
          const listings = await opts.searchListingsForChat(req.body.message, req.body);
          if (listings.length > 0) {
            writeEvent({
              event: 'listing_cards',
              data: {
                listings: listings.slice(0, 12),
                querySummary: req.body.message.slice(0, 240),
              },
            });
          }
        }

        if (opts.proposeHitlAction && turn.toolCalls.length > 0) {
          for (const call of turn.toolCalls) {
            const proposal = await opts.proposeHitlAction(
              call.name,
              call.arguments,
              req.authUser.userId,
            );
            if (proposal) {
              writeEvent({
                event: 'hitl_confirm',
                data: proposal,
              });
            }
          }
        }

        writeEvent({
          event: 'done',
          data: {
            sessionId,
            requestId: req.requestId,
            finishReason: turn.finishReason === 'TOOL_CALLS' ? 'tool_wait' : 'stop',
          },
        });
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message.slice(0, 400)
            : t(lang, 'ai.assistant_fallback_error');
        writeEvent({
          event: 'error',
          data: {
            code: 'UPSTREAM_UNAVAILABLE',
            message,
            retryable: true,
          },
        });
      } finally {
        if (!raw.writableEnded) {
          raw.end();
        }
      }
    },
  });
};

export default aiChatRoutes;
