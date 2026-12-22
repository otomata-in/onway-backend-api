/**
 * Authenticated internal HTTP bridge client for `@sellox/mcp` -> `@sellox/api` (`/internal/mcp/*`).
 *
 * Pure `node:http` / Node 22 `fetch` implementation — zero Fastify/BullMQ imports.
 * All marketplace mutations MUST go through this bridge (`05 §3`, `05 §6`).
 */

import crypto from 'node:crypto';
import type { Language } from '@sellox/contracts/core';

export const DEFAULT_INTERNAL_BRIDGE_TIMEOUT_MS = 5_000 as const;

export interface InternalMcpClientConfig {
  readonly baseUrl: string;
  readonly internalToken: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

export interface InternalBridgeCallMeta {
  readonly requestId: string;
  readonly actorUserId: string;
  readonly idempotencyKey?: string;
  readonly lang?: Language;
  readonly clientId?: string | null;
  readonly apiTokenId?: string | null;
}

export class InternalMcpBridgeError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly requestId: string | undefined;

  constructor(params: {
    readonly message: string;
    readonly statusCode: number;
    readonly code: string;
    readonly requestId?: string;
  }) {
    super(params.message);
    this.name = 'InternalMcpBridgeError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.requestId = params.requestId;
  }
}

export interface InternalAgentActionResult {
  readonly actionId: string;
  readonly status: 'PENDING_APPROVAL' | 'APPROVED' | 'EXECUTED' | 'REJECTED' | 'EXPIRED' | 'FAILED';
  readonly actionType: string;
  readonly reviewUrl: string;
  readonly expiresAt?: string | null;
  readonly summary: string;
  readonly metadata?: Record<string, unknown>;
}

export interface InternalDraftListingResult {
  readonly listingId: string;
  readonly publicCode?: string;
  readonly status: 'DRAFT';
  readonly editUrl?: string;
}

export interface InternalBatchDraftCreatedItem {
  readonly index: number;
  readonly clientRefId?: string | null;
  readonly listingId: string;
  readonly publicCode: string;
  readonly categoryKey: string;
  readonly status: 'DRAFT';
}

export interface InternalBatchDraftErrorItem {
  readonly index: number;
  readonly clientRefId?: string | null;
  readonly code: string;
  readonly message: string;
}

export interface InternalBatchDraftListingsResult {
  readonly createdCount: number;
  readonly failedCount: number;
  readonly created: readonly InternalBatchDraftCreatedItem[];
  readonly errors: readonly InternalBatchDraftErrorItem[];
}

export interface InternalSavedSearchResult {
  readonly savedSearchId: string;
  readonly name: string;
  readonly alertEnabled: boolean;
}

export interface InternalWatchResult {
  readonly listingId: string;
  readonly watching: boolean;
}

export interface InternalConversationsResult {
  readonly items: readonly Record<string, unknown>[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

export interface InternalMessagesResult {
  readonly conversationId: string;
  readonly items: readonly Record<string, unknown>[];
  readonly nextCursor: string | null;
  readonly hasMore: boolean;
}

function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    throw new Error('Internal MCP bridge baseUrl must be a non-empty URL');
  }
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
}

export class InternalMcpBridgeClient {
  private readonly baseUrl: string;
  private readonly internalToken: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: InternalMcpClientConfig) {
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.internalToken = config.internalToken;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_INTERNAL_BRIDGE_TIMEOUT_MS;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  public async request<T>(params: {
    readonly method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    readonly path: string;
    readonly meta: InternalBridgeCallMeta;
    readonly body?: Record<string, unknown>;
    readonly query?: Record<string, string | number | boolean | undefined>;
  }): Promise<T> {
    const cleanPath = params.path.startsWith('/') ? params.path : `/${params.path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);

    if (params.query) {
      for (const [k, v] of Object.entries(params.query)) {
        if (v !== undefined) {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Internal-Mcp-Token': this.internalToken,
      'X-Request-Id': params.meta.requestId,
      'X-Actor-User-Id': params.meta.actorUserId,
      'Accept-Language': params.meta.lang ?? 'en',
    };

    if (params.meta.clientId) {
      headers['X-Mcp-Client-Id'] = params.meta.clientId;
    }
    if (params.meta.apiTokenId) {
      headers['X-Mcp-Token-Id'] = params.meta.apiTokenId;
    }
    if (params.method !== 'GET' && params.method !== 'DELETE') {
      headers['Content-Type'] = 'application/json';
      headers['Idempotency-Key'] =
        params.meta.idempotencyKey ?? `mcp_${crypto.randomUUID().replace(/-/g, '')}`;
    } else if (params.meta.idempotencyKey) {
      headers['Idempotency-Key'] = params.meta.idempotencyKey;
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url.toString(), {
        method: params.method,
        headers,
        body: params.body !== undefined ? JSON.stringify(params.body) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'TimeoutError';
      throw new InternalMcpBridgeError({
        message: isTimeout
          ? `Internal MCP bridge timed out after ${this.timeoutMs}ms`
          : 'Failed to reach internal MCP API bridge',
        statusCode: isTimeout ? 504 : 502,
        code: 'UPSTREAM_UNAVAILABLE',
        requestId: params.meta.requestId,
      });
    }

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    if (rawText.length > 0) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = null;
      }
    }

    if (!response.ok) {
      const errObj =
        parsed && typeof parsed.error === 'object' && parsed.error !== null
          ? (parsed.error as Record<string, unknown>)
          : undefined;
      throw new InternalMcpBridgeError({
        message:
          typeof errObj?.message === 'string'
            ? errObj.message
            : `Internal MCP bridge returned HTTP ${response.status}`,
        statusCode: response.status,
        code: typeof errObj?.code === 'string' ? errObj.code : 'INTERNAL_ERROR',
        requestId:
          typeof errObj?.requestId === 'string' ? errObj.requestId : params.meta.requestId,
      });
    }

    if (parsed && 'data' in parsed && parsed.data !== undefined) {
      return parsed.data as T;
    }
    return (parsed ?? {}) as T;
  }

  // --- Direct low-risk writes ---

  public createListingDraft(
    payload: Record<string, unknown>,
    meta: InternalBridgeCallMeta,
  ): Promise<InternalDraftListingResult> {
    return this.request<InternalDraftListingResult>({
      method: 'POST',
      path: '/internal/mcp/listings/draft',
      body: payload,
      meta,
    });
  }

  public createListingDraftsBatch(
    payload: {
      readonly items: readonly Record<string, unknown>[];
      readonly source?: 'CSV_IMPORT' | 'MCP_BATCH' | 'DEALER_API';
    },
    meta: InternalBridgeCallMeta,
  ): Promise<InternalBatchDraftListingsResult> {
    return this.request<InternalBatchDraftListingsResult>({
      method: 'POST',
      path: '/internal/mcp/listings/batch-draft',
      body: {
        items: payload.items,
        source: payload.source ?? 'MCP_BATCH',
      },
      meta,
    });
  }

  public saveSearch(
    payload: Record<string, unknown>,
    meta: InternalBridgeCallMeta,
  ): Promise<InternalSavedSearchResult> {
    return this.request<InternalSavedSearchResult>({
      method: 'POST',
      path: '/internal/mcp/saved-searches',
      body: payload,
      meta,
    });
  }

  public watchListing(
    payload: { readonly listingId: string; readonly watching: boolean },
    meta: InternalBridgeCallMeta,
  ): Promise<InternalWatchResult> {
    return this.request<InternalWatchResult>({
      method: 'POST',
      path: '/internal/mcp/watchlist',
      body: payload,
      meta,
    });
  }

  // --- HITL AgentAction proposals ---

  public createAgentAction(
    payload: {
      readonly actionType: string;
      readonly targetType: 'listing' | 'offer' | 'conversation' | 'saved_search' | 'watchlist';
      readonly targetId?: string | null;
      readonly summary: string;
      readonly payload: Record<string, unknown>;
      readonly inlineConfirmed?: boolean;
    },
    meta: InternalBridgeCallMeta,
  ): Promise<InternalAgentActionResult> {
    return this.request<InternalAgentActionResult>({
      method: 'POST',
      path: '/internal/mcp/agent-actions',
      body: payload,
      meta,
    });
  }

  // --- Authenticated read helpers ---

  public getConversations(
    query: { readonly limit?: number; readonly cursor?: string },
    meta: InternalBridgeCallMeta,
  ): Promise<InternalConversationsResult> {
    return this.request<InternalConversationsResult>({
      method: 'GET',
      path: '/internal/mcp/conversations',
      query,
      meta,
    });
  }

  public getMessages(
    conversationId: string,
    query: { readonly limit?: number; readonly cursor?: string },
    meta: InternalBridgeCallMeta,
  ): Promise<InternalMessagesResult> {
    return this.request<InternalMessagesResult>({
      method: 'GET',
      path: `/internal/mcp/conversations/${encodeURIComponent(conversationId)}/messages`,
      query,
      meta,
    });
  }

  public getActionStatus(
    actionId: string,
    meta: InternalBridgeCallMeta,
  ): Promise<InternalAgentActionResult> {
    return this.request<InternalAgentActionResult>({
      method: 'GET',
      path: `/internal/mcp/agent-actions/${encodeURIComponent(actionId)}`,
      meta,
    });
  }
}

export function createInternalMcpBridgeClient(
  config: InternalMcpClientConfig,
): InternalMcpBridgeClient {
  return new InternalMcpBridgeClient(config);
}
