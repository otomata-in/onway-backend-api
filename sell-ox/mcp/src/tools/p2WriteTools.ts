/**
 * Phase 2 Write / HITL MCP Tools & Authenticated Read Helpers (`P2-MCP-03`, `05 §6`):
 *
 * Direct low-risk writes (via `InternalMcpBridgeClient`):
 *   - `create_listing_draft`
 *   - `save_search`
 *   - `watch_listing`
 *
 * Human-in-the-loop (HITL) `APPROVAL_REQUIRED` (`isError: false`) public writes:
 *   - `publish_listing`
 *   - `update_listing`
 *   - `mark_listing_sold`
 *   - `renew_listing`
 *   - `send_offer`
 *   - `ask_seller_question`
 *
 * Authenticated read helpers:
 *   - `get_conversations`
 *   - `get_messages`
 *   - `get_action_status`
 */

import { z } from 'zod';
import type { McpScope } from '@sellox/contracts/core';
import type { McpAuditWriter } from '../audit/audit-writer.js';
import {
  type InternalBridgeCallMeta,
  type InternalMcpBridgeClient,
  InternalMcpBridgeError,
} from '../bridge/internalClient.js';
import {
  type ElicitationHandler,
  tryElicitationOrFallback,
} from '../elicitation/index.js';
import { redactToolResponse } from '../redact/dtoRedactor.js';
import { wrapUntrustedContent } from '../redact/sanitizer.js';
import {
  type McpToolCallResult,
  type McpToolExecutionContext,
  type McpToolRegistry,
  buildMcpToolErrorResult,
  registerMcpTool,
} from '../transport/streamableHttp.js';

export interface Phase2WriteToolDeps {
  readonly bridgeClient: InternalMcpBridgeClient;
  readonly auditWriter?: McpAuditWriter;
  readonly elicitationHandler?: ElicitationHandler;
}

function toBridgeMeta(
  ctx: McpToolExecutionContext,
  idempotencyKey?: string,
): InternalBridgeCallMeta {
  return {
    requestId: ctx.requestId,
    actorUserId: ctx.principal.userId ?? 'anonymous',
    lang: ctx.language,
    clientId: ctx.principal.clientId,
    apiTokenId: ctx.principal.tokenId,
    ...(idempotencyKey ? { idempotencyKey } : {}),
  };
}

function mapBridgeErrorToToolResult(err: unknown, requestId: string): McpToolCallResult {
  if (err instanceof InternalMcpBridgeError) {
    return buildMcpToolErrorResult({
      code:
        err.code === 'NOT_FOUND' ||
        err.code === 'FORBIDDEN' ||
        err.code === 'UNAUTHORIZED' ||
        err.code === 'VALIDATION_ERROR' ||
        err.code === 'CONFLICT' ||
        err.code === 'UPSTREAM_UNAVAILABLE'
          ? err.code
          : 'INTERNAL_ERROR',
      message: err.message,
      requestId,
    });
  }
  return buildMcpToolErrorResult({
    code: 'INTERNAL_ERROR',
    message: err instanceof Error ? err.message : 'Internal bridge error',
    requestId,
  });
}

async function runHitlAction(params: {
  readonly toolName: string;
  readonly actionType: string;
  readonly targetType: 'listing' | 'offer' | 'conversation';
  readonly targetId?: string | null;
  readonly summary: string;
  readonly requiredScopes: readonly McpScope[];
  readonly payload: Record<string, unknown>;
  readonly idempotencyKey?: string;
  readonly ctx: McpToolExecutionContext;
  readonly deps: Phase2WriteToolDeps;
}): Promise<McpToolCallResult> {
  const startedAt = Date.now();
  try {
    const confirmation = await tryElicitationOrFallback({
      supportsElicitation: params.ctx.session.supportsElicitation,
      message: params.summary,
      elicitationHandler: params.deps.elicitationHandler,
    });

    if (confirmation.mode === 'elicitation' && !confirmation.confirmed) {
      params.deps.auditWriter?.enqueue({
        userId: params.ctx.principal.userId,
        clientId: params.ctx.principal.clientId,
        apiTokenId: params.ctx.principal.tokenId,
        toolName: params.toolName,
        scopesUsed: params.requiredScopes,
        durationMs: Date.now() - startedAt,
        resultCount: 0,
        statusCode: 'OK',
        errorCode: null,
        args: params.payload,
      });
      return {
        isError: false,
        content: [
          {
            type: 'text',
            text: `Action "${params.toolName}" was ${confirmation.action}ed by the user.`,
          },
        ],
        structuredContent: {
          status: 'CANCELLED',
          actionType: params.actionType,
          confirmationMode: confirmation.mode,
          confirmationAction: confirmation.action,
        },
      };
    }

    const action = await params.deps.bridgeClient.createAgentAction(
      {
        actionType: params.actionType,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        summary: params.summary,
        payload: params.payload,
        inlineConfirmed: confirmation.confirmed,
      },
      toBridgeMeta(params.ctx, params.idempotencyKey),
    );

    params.deps.auditWriter?.enqueue({
      userId: params.ctx.principal.userId,
      clientId: params.ctx.principal.clientId,
      apiTokenId: params.ctx.principal.tokenId,
      toolName: params.toolName,
      scopesUsed: params.requiredScopes,
      durationMs: Date.now() - startedAt,
      resultCount: 1,
      statusCode: 'APPROVAL_REQUIRED',
      errorCode: null,
      args: params.payload,
    });

    return {
      isError: false,
      content: [
        {
          type: 'text',
          text: `APPROVAL_REQUIRED: Created pending action ${action.actionId} (${params.summary}). Review and confirm at ${action.reviewUrl}`,
        },
      ],
      structuredContent: redactToolResponse({
        status: 'APPROVAL_REQUIRED',
        isError: false,
        actionId: action.actionId,
        actionType: action.actionType,
        reviewUrl: action.reviewUrl,
        expiresAt: action.expiresAt ?? null,
        summary: action.summary,
        confirmationMode: confirmation.mode,
      }),
    };
  } catch (err) {
    params.deps.auditWriter?.enqueue({
      userId: params.ctx.principal.userId,
      clientId: params.ctx.principal.clientId,
      apiTokenId: params.ctx.principal.tokenId,
      toolName: params.toolName,
      scopesUsed: params.requiredScopes,
      durationMs: Date.now() - startedAt,
      resultCount: 0,
      statusCode: 'ERROR',
      errorCode: err instanceof InternalMcpBridgeError ? err.code : 'INTERNAL_ERROR',
      args: params.payload,
    });
    return mapBridgeErrorToToolResult(err, params.ctx.requestId);
  }
}

export function registerPhase2WriteTools(
  registry: McpToolRegistry,
  deps: Phase2WriteToolDeps,
): McpToolRegistry {
  // --- Direct low-risk writes ---

  registerMcpTool(registry, {
    name: 'create_listing_draft',
    description: 'Creates a private DRAFT listing via the internal API bridge (low-risk direct write, not publicly visible).',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['modeKey', 'categoryKey', 'title', 'priceInr'],
      properties: {
        modeKey: { type: 'string' },
        categoryKey: { type: 'string' },
        listingType: { type: 'string', enum: ['SALE', 'RENT', 'GIVEAWAY'], default: 'SALE' },
        title: { type: 'string', minLength: 3, maxLength: 120 },
        description: { type: 'string', maxLength: 4000 },
        priceInr: { type: 'number', min: 0 },
        condition: { type: 'string' },
        locality: { type: 'string' },
        attributes: { type: 'object' },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        modeKey: z.string().min(1),
        categoryKey: z.string().min(1),
        listingType: z.enum(['SALE', 'RENT', 'GIVEAWAY']).default('SALE'),
        title: z.string().trim().min(3).max(120),
        description: z.string().max(4000).optional(),
        priceInr: z.number().min(0),
        condition: z.string().optional(),
        locality: z.string().optional(),
        attributes: z.record(z.string(), z.unknown()).optional(),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    async handler(args, ctx) {
      const startedAt = Date.now();
      try {
        const created = await deps.bridgeClient.createListingDraft(
          args,
          toBridgeMeta(ctx, args.idempotencyKey),
        );
        deps.auditWriter?.enqueue({
          userId: ctx.principal.userId,
          clientId: ctx.principal.clientId,
          apiTokenId: ctx.principal.tokenId,
          toolName: 'create_listing_draft',
          scopesUsed: ['listings:write'],
          durationMs: Date.now() - startedAt,
          resultCount: 1,
          statusCode: 'OK',
          errorCode: null,
          args,
        });
        return {
          isError: false,
          content: [{ type: 'text', text: `Created private listing draft ${created.listingId}.` }],
          structuredContent: redactToolResponse({
            ...created,
            status: 'DRAFT_CREATED',
          }),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  registerMcpTool(registry, {
    name: 'save_search',
    description: 'Creates a private saved search alert (low-risk direct write).',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['alerts:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['name', 'filters'],
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 80 },
        filters: { type: 'object' },
        alertEnabled: { type: 'boolean', default: true },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        name: z.string().trim().min(1).max(80),
        filters: z.record(z.string(), z.unknown()),
        alertEnabled: z.boolean().default(true),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    async handler(args, ctx) {
      const startedAt = Date.now();
      try {
        const saved = await deps.bridgeClient.saveSearch(
          args,
          toBridgeMeta(ctx, args.idempotencyKey),
        );
        deps.auditWriter?.enqueue({
          userId: ctx.principal.userId,
          clientId: ctx.principal.clientId,
          apiTokenId: ctx.principal.tokenId,
          toolName: 'save_search',
          scopesUsed: ['alerts:write'],
          durationMs: Date.now() - startedAt,
          resultCount: 1,
          statusCode: 'OK',
          errorCode: null,
          args,
        });
        return {
          isError: false,
          content: [{ type: 'text', text: `Saved search "${saved.name}" (${saved.savedSearchId}).` }],
          structuredContent: redactToolResponse({
            status: 'SAVED',
            ...saved,
          }),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  registerMcpTool(registry, {
    name: 'watch_listing',
    description: 'Adds or removes a listing from the user watchlist (low-risk direct write).',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['alerts:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string' },
        watching: { type: 'boolean', default: true },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        watching: z.boolean().default(true),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    async handler(args, ctx) {
      const startedAt = Date.now();
      try {
        const updated = await deps.bridgeClient.watchListing(
          { listingId: args.listingId, watching: args.watching ?? true },
          toBridgeMeta(ctx, args.idempotencyKey),
        );
        deps.auditWriter?.enqueue({
          userId: ctx.principal.userId,
          clientId: ctx.principal.clientId,
          apiTokenId: ctx.principal.tokenId,
          toolName: 'watch_listing',
          scopesUsed: ['alerts:write'],
          durationMs: Date.now() - startedAt,
          resultCount: 1,
          statusCode: 'OK',
          errorCode: null,
          args,
        });
        return {
          isError: false,
          content: [
            {
              type: 'text',
              text: updated.watching
                ? `Now watching listing ${updated.listingId}.`
                : `Stopped watching listing ${updated.listingId}.`,
            },
          ],
          structuredContent: redactToolResponse({
            status: 'UPDATED',
            ...updated,
          }),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  // --- HITL APPROVAL_REQUIRED public writes ---

  registerMcpTool(registry, {
    name: 'publish_listing',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to publish a draft listing publicly.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string' },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'publish_listing',
        actionType: 'PUBLISH_LISTING',
        targetType: 'listing',
        targetId: args.listingId,
        summary: `Publish listing ${args.listingId}`,
        requiredScopes: ['listings:write'],
        payload: { listingId: args.listingId },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  registerMcpTool(registry, {
    name: 'update_listing',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to edit a published listing.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId', 'patch'],
      properties: {
        listingId: { type: 'string' },
        patch: { type: 'object' },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        patch: z.record(z.string(), z.unknown()),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'update_listing',
        actionType: 'UPDATE_LISTING',
        targetType: 'listing',
        targetId: args.listingId,
        summary: `Update listing ${args.listingId}`,
        requiredScopes: ['listings:write'],
        payload: { listingId: args.listingId, patch: args.patch },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  registerMcpTool(registry, {
    name: 'mark_listing_sold',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to mark a listing as SOLD.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string' },
        soldOutsideSellox: { type: 'boolean', default: false },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        soldOutsideSellox: z.boolean().default(false),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'mark_listing_sold',
        actionType: 'MARK_LISTING_SOLD',
        targetType: 'listing',
        targetId: args.listingId,
        summary: `Mark listing ${args.listingId} as sold`,
        requiredScopes: ['listings:write'],
        payload: { listingId: args.listingId, soldOutsideSellox: args.soldOutsideSellox },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  registerMcpTool(registry, {
    name: 'renew_listing',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to renew an expired or expiring listing.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId'],
      properties: {
        listingId: { type: 'string' },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'renew_listing',
        actionType: 'RENEW_LISTING',
        targetType: 'listing',
        targetId: args.listingId,
        summary: `Renew listing ${args.listingId}`,
        requiredScopes: ['listings:write'],
        payload: { listingId: args.listingId },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  registerMcpTool(registry, {
    name: 'send_offer',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to send a price offer to a seller.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['offers:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId', 'amountInr'],
      properties: {
        listingId: { type: 'string' },
        amountInr: { type: 'number', min: 1 },
        note: { type: 'string', maxLength: 500 },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        amountInr: z.number().min(1),
        note: z.string().max(500).optional(),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'send_offer',
        actionType: 'SEND_OFFER',
        targetType: 'offer',
        targetId: args.listingId,
        summary: `Send offer of ₹${args.amountInr.toLocaleString('en-IN')} on listing ${args.listingId}`,
        requiredScopes: ['offers:write'],
        payload: { listingId: args.listingId, amountInr: args.amountInr, note: args.note },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  registerMcpTool(registry, {
    name: 'ask_seller_question',
    description: 'Requests human approval (`APPROVAL_REQUIRED`) to send a question to a seller.',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['chats:write'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['listingId', 'message'],
      properties: {
        listingId: { type: 'string' },
        message: { type: 'string', minLength: 1, maxLength: 1000 },
        idempotencyKey: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        listingId: z.string().min(1),
        message: z.string().trim().min(1).max(1000),
        idempotencyKey: z.string().min(1).max(128).optional(),
      })
      .strict(),
    handler: (args, ctx) =>
      runHitlAction({
        toolName: 'ask_seller_question',
        actionType: 'ASK_SELLER_QUESTION',
        targetType: 'conversation',
        targetId: args.listingId,
        summary: `Ask seller a question on listing ${args.listingId}`,
        requiredScopes: ['chats:write'],
        payload: { listingId: args.listingId, message: args.message },
        idempotencyKey: args.idempotencyKey,
        ctx,
        deps,
      }),
  });

  // --- Authenticated read helpers ---

  registerMcpTool(registry, {
    name: 'get_conversations',
    description: 'Lists the authenticated user marketplace conversations (no contact PII leaked).',
    phase: 2,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: ['chats:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 10 },
        cursor: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        limit: z.number().int().min(1).max(20).default(10),
        cursor: z.string().optional(),
      })
      .strict(),
    async handler(args, ctx) {
      try {
        const res = await deps.bridgeClient.getConversations(args, toBridgeMeta(ctx));
        return {
          isError: false,
          content: [{ type: 'text', text: `Returned ${res.items.length} conversations.` }],
          structuredContent: redactToolResponse(
            { items: res.items, nextCursor: res.nextCursor, hasMore: res.hasMore },
            { limit: args.limit },
          ),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  registerMcpTool(registry, {
    name: 'get_messages',
    description: 'Reads messages inside a conversation the authenticated user participates in (wrapped as untrusted chat content).',
    phase: 2,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: ['chats:read'],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['conversationId'],
      properties: {
        conversationId: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 20 },
        cursor: { type: 'string' },
      },
    },
    inputSchema: z
      .object({
        conversationId: z.string().min(1),
        limit: z.number().int().min(1).max(20).default(20),
        cursor: z.string().optional(),
      })
      .strict(),
    async handler(args, ctx) {
      try {
        const res = await deps.bridgeClient.getMessages(
          args.conversationId,
          { limit: args.limit, cursor: args.cursor },
          toBridgeMeta(ctx),
        );
        const safeItems = res.items.slice(0, args.limit).map((m) => wrapUntrustedContent({ ...m }, 'chat'));
        return {
          isError: false,
          content: [{ type: 'text', text: `Returned ${safeItems.length} messages.` }],
          structuredContent: redactToolResponse(
            {
              conversationId: res.conversationId,
              items: safeItems,
              nextCursor: res.nextCursor,
              hasMore: res.hasMore,
            },
            { limit: args.limit },
          ),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  registerMcpTool(registry, {
    name: 'get_action_status',
    description: 'Checks the current approval/execution status of a pending HITL `AgentAction`.',
    phase: 2,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: [],
    inputJsonSchema: {
      type: 'object',
      additionalProperties: false,
      required: ['actionId'],
      properties: {
        actionId: { type: 'string' },
      },
    },
    inputSchema: z.object({ actionId: z.string().min(1) }).strict(),
    async handler(args, ctx) {
      try {
        const status = await deps.bridgeClient.getActionStatus(args.actionId, toBridgeMeta(ctx));
        return {
          isError: false,
          content: [{ type: 'text', text: `Action ${status.actionId} is ${status.status}.` }],
          structuredContent: redactToolResponse({ ...status }),
        };
      } catch (err) {
        return mapBridgeErrorToToolResult(err, ctx.requestId);
      }
    },
  });

  return registry;
}
