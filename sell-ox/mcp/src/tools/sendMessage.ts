/**
 * Phase 3 MCP Tools (`P3-MCP-01`, `01 §18 PCC-05`, `05 §1.2`, `05 §11 #4`):
 *
 * 1. `send_message` — Human-in-the-Loop (HITL) `APPROVAL_REQUIRED` (`isError: false`) chat
 *    message proposal creating `AgentAction(SEND_MESSAGE)` via `InternalMcpBridgeClient`:
 *    - Honors per-client `ClientPolicyResolver` (`NEVER_ALLOW` rejects immediately with 403 /
 *      structured `FORBIDDEN` error without creating any `AgentAction`).
 *    - Sanitizes untrusted message text & preview (`sanitizeUntrustedText`).
 *    - Rejects empty / whitespace-only messages and blocks self-messaging.
 *
 * 2. `create_listing_drafts` — Batch private draft creation capped strictly at
 *    `1..MAX_BATCH_LISTING_DRAFTS` (`<= 50`) items (`BatchCreateListingDraftsRequestSchema`):
 *    - Rejects `0` or `> 50` items cleanly with `VALIDATION_ERROR`.
 *    - Honors `ClientPolicyResolver` (`NEVER_ALLOW` -> `FORBIDDEN` without bridge call;
 *      `ALWAYS_ASK` -> HITL `APPROVAL_REQUIRED` `AgentAction`; `ALLOW_LOW_RISK` -> direct
 *      batch draft creation via `/internal/mcp/listings/batch-draft`).
 */

import { z } from 'zod';
import {
  BatchDraftSourceSchema,
  ItemConditionSchema,
  ListingTypeSchema,
  LocationPrecisionSchema,
  MAX_BATCH_LISTING_DRAFTS,
} from '@sellox/contracts';
import type { McpAuditWriter } from '../audit/audit-writer.js';
import type { ClientPolicyResolver } from '../auth/clientPolicy.js';
import type { InternalMcpBridgeClient } from '../bridge/internalClient.js';
import type { ElicitationHandler } from '../elicitation/index.js';
import { redactToolResponse } from '../redact/dtoRedactor.js';
import { sanitizeUntrustedText } from '../redact/sanitizer.js';
import {
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';
import {
  mapBridgeErrorToToolResult,
  runHitlAction,
  toBridgeMeta,
} from './p2WriteTools.js';
import type { McpReadToolsDataSource } from './registry.js';

export const SEND_MESSAGE_PREVIEW_MAX_LEN = 140 as const;
export const SEND_MESSAGE_BODY_MAX_LEN = 2_000 as const;

export interface Phase3WriteToolDeps {
  readonly bridgeClient: InternalMcpBridgeClient;
  readonly auditWriter?: McpAuditWriter;
  readonly elicitationHandler?: ElicitationHandler;
  readonly clientPolicyResolver?: ClientPolicyResolver;
  readonly dataSource?: Pick<McpReadToolsDataSource, 'getListing'>;
  /** Optional hook to look up counterpart userId for a conversationId to block self-messaging. */
  readonly resolveConversationRecipientId?: (
    conversationId: string,
    actorUserId: string,
  ) => Promise<string | null>;
}

const SendMessageInputSchema = z
  .object({
    conversationId: z.string().trim().min(1).max(128).optional(),
    listingId: z.string().trim().min(1).max(128).optional(),
    recipientUserId: z.string().trim().min(1).max(128).optional(),
    message: z.string().max(SEND_MESSAGE_BODY_MAX_LEN).optional(),
    body: z.string().max(SEND_MESSAGE_BODY_MAX_LEN).optional(),
    idempotencyKey: z.string().min(1).max(128).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (!val.conversationId && !val.listingId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['conversationId'],
        message: 'Either conversationId or listingId is required for send_message',
      });
    }
    if (val.message === undefined && val.body === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message'],
        message: 'message text is required and cannot be empty',
      });
    }
  });

const McpBatchListingDraftItemSchema = z
  .object({
    clientRefId: z.string().trim().min(1).max(64).optional(),
    modeKey: z.string().trim().min(1).max(64).optional(),
    categoryKey: z.string().trim().min(1).max(128),
    listingType: ListingTypeSchema.default('SALE'),
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    priceInr: z.number().min(0).optional(),
    negotiable: z.boolean().default(true).optional(),
    condition: z.union([ItemConditionSchema, z.string().min(1)]).nullable().optional(),
    openToExchange: z.boolean().default(false).optional(),
    attributes: z.record(z.string(), z.unknown()).default({}).optional(),
    locality: z.string().trim().min(1).max(120).optional(),
    localityId: z.string().uuid().optional(),
    location: z
      .object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .optional(),
    locationPrecision: LocationPrecisionSchema.default('APPROXIMATE').optional(),
    mediaIds: z.array(z.string().uuid()).max(16).optional(),
  })
  .strict()
  .superRefine((item, ctx) => {
    if (
      item.categoryKey.startsWith('real_estate.') &&
      item.condition !== undefined &&
      item.condition !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['condition'],
        message: 'condition must be null for real_estate.* listings',
      });
    }
    if (item.categoryKey.startsWith('free.') && item.listingType !== 'GIVEAWAY') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['listingType'],
        message: 'free.* listings must set listingType to GIVEAWAY',
      });
    }
    if (
      item.listingType === 'GIVEAWAY' &&
      item.priceInr !== undefined &&
      item.priceInr !== 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['priceInr'],
        message: 'GIVEAWAY listings must have priceInr === 0',
      });
    }
  });

const CreateListingDraftsBatchInputSchema = z
  .object({
    items: z
      .array(McpBatchListingDraftItemSchema)
      .min(1, 'Batch draft request must include at least 1 listing item')
      .max(
        MAX_BATCH_LISTING_DRAFTS,
        `Batch draft request cannot exceed MAX_BATCH_LISTING_DRAFTS (${MAX_BATCH_LISTING_DRAFTS}) items`,
      ),
    source: BatchDraftSourceSchema.default('MCP_BATCH').optional(),
    idempotencyKey: z.string().min(1).max(128).optional(),
  })
  .strict();

export function registerPhase3WriteTools(
  registry: McpToolRegistry,
  deps: Phase3WriteToolDeps,
): McpToolRegistry {
  // 1. `send_message` HITL APPROVAL_REQUIRED tool
  registerMcpTool(registry, {
    name: 'send_message',
    description:
      'Requests human approval (`APPROVAL_REQUIRED`, `isError: false`) to send a chat message in a marketplace conversation.',
    phase: 3,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['chats:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        conversationId: {
          type: 'string',
          description: 'Existing conversation ID to send the message into.',
        },
        listingId: {
          type: 'string',
          description: 'Target listing ID when starting or referencing a listing thread.',
        },
        recipientUserId: {
          type: 'string',
          description: 'Optional counterpart user ID (validated against self-messaging).',
        },
        message: {
          type: 'string',
          minLength: 1,
          maxLength: SEND_MESSAGE_BODY_MAX_LEN,
          description: 'Message text to propose for human approval.',
        },
        body: {
          type: 'string',
          minLength: 1,
          maxLength: SEND_MESSAGE_BODY_MAX_LEN,
          description: 'Alias for `message` text.',
        },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: SendMessageInputSchema,
    async handler(args, ctx) {
      const startedAt = Date.now();

      // 1. Policy check FIRST so `NEVER_ALLOW` rejects immediately with 403 FORBIDDEN
      let disableInlineElicitation = false;
      if (deps.clientPolicyResolver) {
        const policyDecision = await deps.clientPolicyResolver.evaluateToolCall({
          principal: ctx.principal,
          toolName: 'send_message',
          actionKind: 'SEND_MESSAGE',
          riskTier: 'HIGH_RISK',
          requiredScopes: ['chats:write'],
          requestId: ctx.requestId,
        });

        if (!policyDecision.allowed) {
          deps.auditWriter?.enqueue({
            userId: ctx.principal.userId,
            clientId: ctx.principal.clientId,
            apiTokenId: ctx.principal.tokenId,
            toolName: 'send_message',
            scopesUsed: ['chats:write'],
            durationMs: Date.now() - startedAt,
            resultCount: 0,
            statusCode: 'ERROR',
            errorCode: 'FORBIDDEN',
            args,
          });
          return policyDecision.errorResult;
        }
        disableInlineElicitation = policyDecision.disableInlineElicitation;
      }

      // 2. Reject empty or control-char-only text after sanitization
      const rawText = (args.message ?? args.body ?? '').trim();
      const sanitizedMessage = sanitizeUntrustedText(rawText, {
        maxLength: SEND_MESSAGE_BODY_MAX_LEN,
      }).trim();

      if (rawText.length === 0 || sanitizedMessage.length === 0) {
        return buildMcpToolErrorResult({
          code: 'VALIDATION_ERROR',
          message: 'send_message requires non-empty message text.',
          requestId: ctx.requestId,
        });
      }

      // 3. Block self-messaging (explicit recipientUserId, listing seller check, or conversation participant lookup)
      const actorUserId = ctx.principal.userId;
      if (actorUserId) {
        if (args.recipientUserId && args.recipientUserId === actorUserId) {
          return buildMcpToolErrorResult({
            code: 'VALIDATION_ERROR',
            message: 'Self-messaging is not allowed: recipientUserId matches authenticated user.',
            requestId: ctx.requestId,
          });
        }

        if (args.listingId && deps.dataSource) {
          const listing = await deps.dataSource.getListing({
            listingId: args.listingId,
            includeQna: false,
            viewerId: actorUserId,
            lang: ctx.language,
          });
          if (listing && listing.sellerId === actorUserId && !args.conversationId) {
            return buildMcpToolErrorResult({
              code: 'VALIDATION_ERROR',
              message: 'Self-messaging is not allowed: you cannot message yourself on your own listing.',
              requestId: ctx.requestId,
            });
          }
        }

        if (args.conversationId && deps.resolveConversationRecipientId) {
          const counterpartId = await deps.resolveConversationRecipientId(
            args.conversationId,
            actorUserId,
          );
          if (counterpartId !== null && counterpartId === actorUserId) {
            return buildMcpToolErrorResult({
              code: 'VALIDATION_ERROR',
              message: 'Self-messaging is not allowed in a conversation with yourself.',
              requestId: ctx.requestId,
            });
          }
        }
      }

      const sanitizedPreview = sanitizeUntrustedText(sanitizedMessage, {
        maxLength: SEND_MESSAGE_PREVIEW_MAX_LEN,
      });
      const targetId = args.conversationId ?? args.listingId ?? null;
      const targetLabel = args.conversationId
        ? `conversation ${args.conversationId}`
        : `listing ${args.listingId}`;

      return runHitlAction({
        toolName: 'send_message',
        actionType: 'SEND_MESSAGE',
        actionKind: 'SEND_MESSAGE',
        riskTier: 'HIGH_RISK',
        targetType: 'conversation',
        targetId,
        summary: `Send message in ${targetLabel}: "${sanitizedPreview}"`,
        requiredScopes: ['chats:write'],
        payload: {
          ...(args.conversationId !== undefined ? { conversationId: args.conversationId } : {}),
          ...(args.listingId !== undefined ? { listingId: args.listingId } : {}),
          ...(args.recipientUserId !== undefined ? { recipientUserId: args.recipientUserId } : {}),
          message: sanitizedMessage,
          messagePreview: sanitizedPreview,
        },
        extraStructuredFields: {
          kind: 'SEND_MESSAGE',
          messagePreview: sanitizedPreview,
        },
        idempotencyKey: args.idempotencyKey,
        disableInlineElicitation,
        skipPolicyEvaluation: true,
        ctx,
        deps,
      });
    },
  });

  // 2. `create_listing_drafts` batch tool (`1..50` items via `MAX_BATCH_LISTING_DRAFTS = 50`)
  registerMcpTool(registry, {
    name: 'create_listing_drafts',
    description: `Creates a batch of 1..${MAX_BATCH_LISTING_DRAFTS} private DRAFT listings via the internal API bridge (rejects > ${MAX_BATCH_LISTING_DRAFTS} items).`,
    phase: 3,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['items'],
      properties: {
        items: {
          type: 'array',
          minItems: 1,
          maxItems: MAX_BATCH_LISTING_DRAFTS,
          items: {
            type: 'object',
            required: ['categoryKey'],
            properties: {
              clientRefId: { type: 'string', maxLength: 64 },
              modeKey: { type: 'string' },
              categoryKey: { type: 'string' },
              listingType: { type: 'string', enum: ['SALE', 'RENT', 'GIVEAWAY'], default: 'SALE' },
              title: { type: 'string', minLength: 3, maxLength: 120 },
              description: { type: 'string', maxLength: 4000 },
              priceInr: { type: 'number', min: 0 },
              negotiable: { type: 'boolean', default: true },
              condition: { type: ['string', 'null'] },
              openToExchange: { type: 'boolean', default: false },
              attributes: { type: 'object' },
              locality: { type: 'string' },
              localityId: { type: 'string', format: 'uuid' },
              location: {
                type: 'object',
                required: ['lat', 'lng'],
                properties: {
                  lat: { type: 'number', minimum: -90, maximum: 90 },
                  lng: { type: 'number', minimum: -180, maximum: 180 },
                },
              },
              locationPrecision: { type: 'string', enum: ['EXACT', 'APPROXIMATE'] },
              mediaIds: { type: 'array', maxItems: 16, items: { type: 'string', format: 'uuid' } },
            },
          },
        },
        source: {
          type: 'string',
          enum: ['CSV_IMPORT', 'MCP_BATCH', 'DEALER_API'],
          default: 'MCP_BATCH',
        },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: CreateListingDraftsBatchInputSchema,
    async handler(args, ctx) {
      const startedAt = Date.now();
      const source = args.source ?? 'MCP_BATCH';

      if (deps.clientPolicyResolver) {
        const policyDecision = await deps.clientPolicyResolver.evaluateToolCall({
          principal: ctx.principal,
          toolName: 'create_listing_drafts',
          riskTier: 'LOW_RISK',
          requiredScopes: ['listings:write'],
          requestId: ctx.requestId,
        });

        if (!policyDecision.allowed) {
          deps.auditWriter?.enqueue({
            userId: ctx.principal.userId,
            clientId: ctx.principal.clientId,
            apiTokenId: ctx.principal.tokenId,
            toolName: 'create_listing_drafts',
            scopesUsed: ['listings:write'],
            durationMs: Date.now() - startedAt,
            resultCount: 0,
            statusCode: 'ERROR',
            errorCode: 'FORBIDDEN',
            args,
          });
          return policyDecision.errorResult;
        }

        if (policyDecision.decision === 'REQUIRE_APPROVAL') {
          return runHitlAction({
            toolName: 'create_listing_drafts',
            actionType: 'BATCH_CREATE_LISTING_DRAFTS',
            riskTier: 'LOW_RISK',
            targetType: 'listing',
            targetId: null,
            summary: `Create batch of ${args.items.length} listing drafts`,
            requiredScopes: ['listings:write'],
            payload: {
              items: args.items,
              source,
            },
            extraStructuredFields: {
              requestedCount: args.items.length,
            },
            idempotencyKey: args.idempotencyKey,
            disableInlineElicitation: policyDecision.disableInlineElicitation,
            skipPolicyEvaluation: true,
            ctx,
            deps,
          });
        }
      }

      try {
        const batchResult = await deps.bridgeClient.createListingDraftsBatch(
          {
            items: args.items,
            source,
          },
          toBridgeMeta(ctx, args.idempotencyKey),
        );

        deps.auditWriter?.enqueue({
          userId: ctx.principal.userId,
          clientId: ctx.principal.clientId,
          apiTokenId: ctx.principal.tokenId,
          toolName: 'create_listing_drafts',
          scopesUsed: ['listings:write'],
          durationMs: Date.now() - startedAt,
          resultCount: batchResult.createdCount,
          statusCode: 'OK',
          errorCode: null,
          args: { itemCount: args.items.length, source },
        });

        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: `Created ${batchResult.createdCount} of ${args.items.length} private listing drafts.`,
            },
          ],
          structuredContent: redactToolResponse({
            status: 'BATCH_DRAFTS_CREATED',
            createdCount: batchResult.createdCount,
            failedCount: batchResult.failedCount,
            created: batchResult.created,
            errors: batchResult.errors,
          }),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  return registry;
}

export { registerPhase3WriteTools as registerSendMessageTools };
