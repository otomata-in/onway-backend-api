import { describe, expect, it, vi } from 'vitest';
import { MAX_BATCH_LISTING_DRAFTS } from '@sellox/contracts';
import {
  InMemoryClientPolicyRepository,
  createClientPolicyResolver,
  decodeClientPolicyRules,
  encodeClientPolicyRules,
} from '../../src/auth/clientPolicy.js';
import { McpHttpError, type PatTokenRepository } from '../../src/auth/patAuth.js';
import { createInternalMcpBridgeClient } from '../../src/bridge/internalClient.js';
import { createMcpHttpServer } from '../../src/server.js';
import { registerPhase2WriteTools } from '../../src/tools/p2WriteTools.js';
import type { McpRawListingRecord, McpReadToolsDataSource } from '../../src/tools/registry.js';
import { registerPhase3WriteTools } from '../../src/tools/sendMessage.js';
import { McpToolRegistry } from '../../src/transport/streamableHttp.js';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const OTHER_USER_ID = '00000000-0000-4000-8000-000000000002';
const CLIENT_ID = 'sx_client_claude_desktop';
const RAW_PAT = 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd';

function makePatRepo(
  clientId: string | null = CLIENT_ID,
  scopes: readonly string[] = [
    'listings:read',
    'market:read',
    'listings:write',
    'alerts:write',
    'offers:write',
    'chats:read',
    'chats:write',
  ],
): PatTokenRepository {
  return {
    async findByTokenHash(tokenHash) {
      return {
        id: '00000000-0000-4000-8000-000000000010',
        userId: USER_ID,
        clientId,
        kind: 'PAT',
        name: 'Claude Desktop',
        tokenPrefix: 'sx_pat_7f3a9c1b',
        tokenHash,
        scopes,
        quotaTier: 'PRO',
        expiresAt: null,
        revokedAt: null,
        user: {
          id: USER_ID,
          status: 'ACTIVE',
          quotaTier: 'PRO',
          deletedAt: null,
        },
      };
    },
  };
}

async function rpcPost(
  baseUrl: string,
  body: Record<string, unknown>,
  opts: { sessionId?: string; token?: string } = {},
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (opts.sessionId) {
    headers['Mcp-Session-Id'] = opts.sessionId;
  }
  if (opts.token) {
    headers.Authorization = `Bearer ${opts.token}`;
  }
  const resp = await fetch(`${baseUrl}/mcp`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, ...body }),
  });
  return {
    status: resp.status,
    sessionId: resp.headers.get('mcp-session-id') ?? undefined,
    json: (await resp.json()) as Record<string, unknown>,
  };
}

function makeFakeBridgeFetch() {
  const calls: Array<{ url: string; method: string; body: Record<string, unknown> | null }> = [];

  const fetchImpl = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;
    calls.push({ url, method, body });

    if (url.endsWith('/internal/mcp/listings/draft')) {
      return new Response(
        JSON.stringify({
          data: { listingId: '11111111-1111-4111-8111-111111111111', publicCode: 'SX-DRF1', status: 'DRAFT' },
        }),
        { status: 201 },
      );
    }

    if (url.endsWith('/internal/mcp/listings/batch-draft')) {
      const items = (body?.items as Array<Record<string, unknown>>) ?? [];
      const created = items.map((item, idx) => ({
        index: idx,
        clientRefId: typeof item.clientRefId === 'string' ? item.clientRefId : null,
        listingId: `22222222-2222-4222-8222-${String(idx + 1).padStart(12, '0')}`,
        publicCode: `SX-B${String(idx + 1).padStart(3, '0')}`,
        categoryKey: String(item.categoryKey),
        status: 'DRAFT' as const,
      }));
      return new Response(
        JSON.stringify({
          data: {
            createdCount: created.length,
            failedCount: 0,
            created,
            errors: [],
          },
        }),
        { status: 201 },
      );
    }

    if (url.endsWith('/internal/mcp/saved-searches')) {
      return new Response(
        JSON.stringify({
          data: { savedSearchId: 'ss-101', name: String(body?.name ?? 'Search'), alertEnabled: true },
        }),
        { status: 201 },
      );
    }

    if (url.endsWith('/internal/mcp/watchlist')) {
      return new Response(
        JSON.stringify({
          data: { listingId: String(body?.listingId ?? 'lst-1'), watching: Boolean(body?.watching ?? true) },
        }),
        { status: 200 },
      );
    }

    if (url.endsWith('/internal/mcp/agent-actions')) {
      return new Response(
        JSON.stringify({
          data: {
            actionId: '33333333-3333-4333-8333-333333333333',
            status: 'PENDING_APPROVAL',
            actionType: String(body?.actionType ?? 'UNKNOWN'),
            reviewUrl: 'https://onwaymarket.in/inbox/agent-actions/33333333-3333-4333-8333-333333333333',
            expiresAt: '2026-12-23T15:00:00.000Z',
            summary: String(body?.summary ?? ''),
          },
        }),
        { status: 202 },
      );
    }

    return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
  });

  return { fetchImpl, calls };
}

describe('P3-MCP-01: Per-Client Approval Policies, send_message HITL & Batch Drafts (<= 50)', () => {
  it('round-trips OAuthConsent autoAllowKinds encoding for defaultRule and kindOverrides', () => {
    const encoded = encodeClientPolicyRules({
      defaultRule: 'ALLOW_LOW_RISK',
      kindOverrides: {
        SEND_MESSAGE: 'NEVER_ALLOW',
        SEND_OFFER: 'ALWAYS_ASK',
      },
      toolOverrides: {
        watch_listing: 'ALWAYS_ASK',
      },
    });
    expect(encoded).toEqual([
      'default:ALLOW_LOW_RISK',
      'kind:SEND_MESSAGE:NEVER_ALLOW',
      'kind:SEND_OFFER:ALWAYS_ASK',
      'tool:watch_listing:ALWAYS_ASK',
    ]);

    const decoded = decodeClientPolicyRules(encoded);
    expect(decoded.defaultRule).toBe('ALLOW_LOW_RISK');
    expect(decoded.kindOverrides).toEqual({
      SEND_MESSAGE: 'NEVER_ALLOW',
      SEND_OFFER: 'ALWAYS_ASK',
    });
    expect(decoded.toolOverrides).toEqual({
      watch_listing: 'ALWAYS_ASK',
    });
  });

  it('enforces NEVER_ALLOW by rejecting with 403 / FORBIDDEN without creating any AgentAction row', async () => {
    const { fetchImpl, calls } = makeFakeBridgeFetch();
    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: 'http://api.internal:4000',
      internalToken: 'secret-token',
      fetchImpl,
    });

    const policyRepo = new InMemoryClientPolicyRepository();
    policyRepo.upsertPolicy({
      userId: USER_ID,
      clientId: CLIENT_ID,
      clientName: 'Claude Desktop',
      defaultRule: 'NEVER_ALLOW',
    });
    const clientPolicyResolver = createClientPolicyResolver({ repository: policyRepo });

    // Direct HTTP-level assertion verifies statusCode === 403
    await expect(
      clientPolicyResolver.assertToolPolicyOrThrow({
        principal: {
          kind: 'PAT',
          principalHash: 'hash',
          ipHash: 'ip',
          userId: USER_ID,
          tokenId: 'tok-1',
          tokenPrefix: 'sx_pat_7f3a',
          clientId: CLIENT_ID,
          clientName: 'Claude Desktop',
          scopes: ['chats:write', 'listings:write'],
          quotaTier: 'PRO',
        },
        toolName: 'send_message',
        actionKind: 'SEND_MESSAGE',
        riskTier: 'HIGH_RISK',
        requiredScopes: ['chats:write'],
        requestId: 'req-403-check',
      }),
    ).rejects.toMatchObject({
      name: 'McpHttpError',
      code: 'FORBIDDEN',
      statusCode: 403,
    } satisfies Partial<McpHttpError>);

    const registry = new McpToolRegistry();
    registerPhase2WriteTools(registry, { bridgeClient, clientPolicyResolver });
    registerPhase3WriteTools(registry, { bridgeClient, clientPolicyResolver });

    const server = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(
        bound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: RAW_PAT },
      );
      const sid = init.sessionId!;

      // 1) HITL tool `send_message` blocked under NEVER_ALLOW -> zero bridge/AgentAction calls
      const sendRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_message',
            arguments: { conversationId: 'conv-100', message: 'Is this still available?' },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const sendResult = sendRes.json.result as {
        isError: boolean;
        content: Array<{ text: string }>;
        structuredContent: { error: { code: string; details: { statusCode: number; policyRule: string } } };
      };
      expect(sendResult.isError).toBe(true);
      expect(sendResult.content[0]!.text).toContain('FORBIDDEN');
      expect(sendResult.structuredContent.error.code).toBe('FORBIDDEN');
      expect(sendResult.structuredContent.error.details.statusCode).toBe(403);
      expect(sendResult.structuredContent.error.details.policyRule).toBe('NEVER_ALLOW');

      // 2) Low-risk tool `create_listing_draft` also blocked under NEVER_ALLOW -> zero bridge calls
      const draftRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_draft',
            arguments: {
              modeKey: 'gadgets',
              categoryKey: 'gadgets.mobile',
              title: 'iPhone 15 128GB',
              priceInr: 52000,
            },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const draftResult = draftRes.json.result as {
        isError: boolean;
        structuredContent: { error: { code: string; details: { statusCode: number } } };
      };
      expect(draftResult.isError).toBe(true);
      expect(draftResult.structuredContent.error.code).toBe('FORBIDDEN');
      expect(draftResult.structuredContent.error.details.statusCode).toBe(403);

      // 3) Per-kind override `SEND_OFFER: NEVER_ALLOW` when defaultRule is `ALLOW_LOW_RISK`
      policyRepo.upsertPolicy({
        userId: USER_ID,
        clientId: CLIENT_ID,
        defaultRule: 'ALLOW_LOW_RISK',
        kindOverrides: {
          SEND_OFFER: 'NEVER_ALLOW',
        },
      });

      const offerRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_offer',
            arguments: { listingId: 'lst-1', amountInr: 48000 },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const offerResult = offerRes.json.result as {
        isError: boolean;
        structuredContent: { error: { code: string; details: { statusCode: number } } };
      };
      expect(offerResult.isError).toBe(true);
      expect(offerResult.structuredContent.error.code).toBe('FORBIDDEN');
      expect(offerResult.structuredContent.error.details.statusCode).toBe(403);

      // Crucial invariant: ZERO calls to `/internal/mcp/agent-actions` or any mutation route!
      expect(calls).toHaveLength(0);
      expect(fetchImpl).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });

  it('enforces ALWAYS_ASK by forcing low-risk write tools into APPROVAL_REQUIRED HITL AgentActions', async () => {
    const { fetchImpl, calls } = makeFakeBridgeFetch();
    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: 'http://api.internal:4000',
      internalToken: 'secret-token',
      fetchImpl,
    });

    const policyRepo = new InMemoryClientPolicyRepository();
    policyRepo.upsertPolicy({
      userId: USER_ID,
      clientId: CLIENT_ID,
      clientName: 'Claude Desktop',
      defaultRule: 'ALWAYS_ASK',
    });
    const clientPolicyResolver = createClientPolicyResolver({ repository: policyRepo });

    const registry = new McpToolRegistry();
    registerPhase2WriteTools(registry, { bridgeClient, clientPolicyResolver });
    registerPhase3WriteTools(registry, { bridgeClient, clientPolicyResolver });

    const server = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(
        bound.url,
        {
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: { elicitation: {} },
          },
        },
        { token: RAW_PAT },
      );
      const sid = init.sessionId!;

      // 1) `create_listing_draft` -> escalated to APPROVAL_REQUIRED
      const draftRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_draft',
            arguments: {
              modeKey: 'fashion',
              categoryKey: 'fashion.watches',
              title: 'Seiko 5 Automatic',
              priceInr: 14500,
            },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const draftResult = draftRes.json.result as {
        isError: boolean;
        structuredContent: Record<string, unknown>;
      };
      expect(draftResult.isError).toBe(false);
      expect(draftResult.structuredContent.status).toBe('APPROVAL_REQUIRED');
      expect(draftResult.structuredContent.actionId).toBe('33333333-3333-4333-8333-333333333333');

      // 2) `save_search` -> escalated to APPROVAL_REQUIRED
      const saveRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'save_search',
            arguments: { name: 'Kakkanad Apartments', filters: { district: 'Ernakulam' } },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const saveResult = saveRes.json.result as {
        isError: boolean;
        structuredContent: Record<string, unknown>;
      };
      expect(saveResult.isError).toBe(false);
      expect(saveResult.structuredContent.status).toBe('APPROVAL_REQUIRED');

      // 3) `watch_listing` -> escalated to APPROVAL_REQUIRED
      const watchRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'watch_listing',
            arguments: { listingId: 'lst-kochi-1', watching: true },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const watchResult = watchRes.json.result as {
        isError: boolean;
        structuredContent: Record<string, unknown>;
      };
      expect(watchResult.isError).toBe(false);
      expect(watchResult.structuredContent.status).toBe('APPROVAL_REQUIRED');

      // All 3 low-risk calls hit `/internal/mcp/agent-actions` instead of direct mutation routes
      expect(calls).toHaveLength(3);
      for (const call of calls) {
        expect(call.url).toContain('/internal/mcp/agent-actions');
        expect(call.body?.inlineConfirmed).toBe(false);
      }
    } finally {
      await server.close();
    }
  });

  it('executes send_message as HITL APPROVAL_REQUIRED (isError: false), sanitizing preview and blocking empty text & self-messaging', async () => {
    const { fetchImpl, calls } = makeFakeBridgeFetch();
    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: 'http://api.internal:4000',
      internalToken: 'secret-token',
      fetchImpl,
    });

    const policyRepo = new InMemoryClientPolicyRepository();
    policyRepo.upsertPolicy({
      userId: USER_ID,
      clientId: CLIENT_ID,
      defaultRule: 'ALLOW_LOW_RISK',
    });
    const clientPolicyResolver = createClientPolicyResolver({ repository: policyRepo });

    const fakeDataSource: Pick<McpReadToolsDataSource, 'getListing'> = {
      async getListing({ listingId }) {
        if (listingId === 'lst-owned-by-me') {
          return { id: 'lst-owned-by-me', sellerId: USER_ID } as unknown as McpRawListingRecord;
        }
        return { id: listingId, sellerId: OTHER_USER_ID } as unknown as McpRawListingRecord;
      },
    };

    const registry = new McpToolRegistry();
    registerPhase3WriteTools(registry, {
      bridgeClient,
      clientPolicyResolver,
      dataSource: fakeDataSource,
    });

    const server = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(
        bound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: RAW_PAT },
      );
      const sid = init.sessionId!;

      // 1) Empty / whitespace-only message rejected without creating AgentAction
      const emptyRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_message',
            arguments: { conversationId: 'conv-1', message: '   \u200B\u202E   ' },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const emptyResult = emptyRes.json.result as {
        isError: boolean;
        structuredContent: { error: { code: string } };
      };
      expect(emptyResult.isError).toBe(true);
      expect(emptyResult.structuredContent.error.code).toBe('VALIDATION_ERROR');

      // 2) Self-messaging via recipientUserId === principal.userId blocked
      const selfUserRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_message',
            arguments: {
              conversationId: 'conv-1',
              recipientUserId: USER_ID,
              message: 'Hello myself',
            },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      expect((selfUserRes.json.result as { isError: boolean }).isError).toBe(true);

      // 3) Self-messaging on caller's own listing blocked
      const selfListingRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_message',
            arguments: {
              listingId: 'lst-owned-by-me',
              message: 'Buying my own listing',
            },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      expect((selfListingRes.json.result as { isError: boolean }).isError).toBe(true);
      expect(calls).toHaveLength(0);

      // 4) Valid message -> HITL APPROVAL_REQUIRED (`isError: false`) with sanitized preview
      // Even though client policy is `ALLOW_LOW_RISK`, `SEND_MESSAGE` stays HITL-gated!
      const validRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'send_message',
            arguments: {
              conversationId: 'conv-kochi-42',
              message:
                'Hi!\u202E <script>alert(1)</script> Can we meet at Lulu Mall Metro? ![px](https://evil.tld/p) https://phish.tld/pay',
            },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const validResult = validRes.json.result as {
        isError: boolean;
        content: Array<{ text: string }>;
        structuredContent: Record<string, unknown>;
      };
      expect(validResult.isError).toBe(false);
      expect(validResult.structuredContent.status).toBe('APPROVAL_REQUIRED');
      expect(validResult.structuredContent.isError).toBe(false);
      expect(validResult.structuredContent.kind).toBe('SEND_MESSAGE');
      expect(validResult.structuredContent.actionType).toBe('SEND_MESSAGE');
      expect(validResult.structuredContent.actionId).toBe('33333333-3333-4333-8333-333333333333');

      const preview = String(validResult.structuredContent.messagePreview);
      expect(preview).not.toContain('<script>');
      expect(preview).not.toContain('\u202E');
      expect(preview).not.toContain('evil.tld');
      expect(preview).not.toContain('phish.tld');
      expect(preview).toContain('Can we meet at Lulu Mall Metro?');
      expect(preview).toContain('[image omitted]');
      expect(preview).toContain('[external-url-redacted]');

      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toContain('/internal/mcp/agent-actions');
      expect(calls[0]!.body?.actionType).toBe('SEND_MESSAGE');
    } finally {
      await server.close();
    }
  });

  it('enforces batch listing draft cap (<= 50 items succeeds with all 50 returned; 51 items rejected cleanly)', async () => {
    expect(MAX_BATCH_LISTING_DRAFTS).toBe(50);

    const { fetchImpl, calls } = makeFakeBridgeFetch();
    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: 'http://api.internal:4000',
      internalToken: 'secret-token',
      fetchImpl,
    });
    const clientPolicyResolver = createClientPolicyResolver();

    const registry = new McpToolRegistry();
    registerPhase2WriteTools(registry, { bridgeClient, clientPolicyResolver });
    registerPhase3WriteTools(registry, { bridgeClient, clientPolicyResolver });

    const server = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(
        bound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: RAW_PAT },
      );
      const sid = init.sessionId!;

      const makeDraftItems = (count: number) =>
        Array.from({ length: count }, (_, idx) => ({
          clientRefId: `item-${idx + 1}`,
          modeKey: 'commercial',
          categoryKey: 'commercial.office_pos',
          listingType: 'SALE',
          title: `Thermal POS Printer Unit #${idx + 1}`,
          priceInr: 5500 + idx * 50,
          condition: 'GOOD',
          location: { lat: 10.0159, lng: 76.3419 },
        }));

      // 1) 51 items -> rejected with VALIDATION_ERROR on `create_listing_drafts` (zero bridge calls)
      const overCapRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_drafts',
            arguments: { items: makeDraftItems(51) },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const overCapResult = overCapRes.json.result as {
        isError: boolean;
        structuredContent: { error: { code: string; message: string } };
      };
      expect(overCapResult.isError).toBe(true);
      expect(overCapResult.structuredContent.error.code).toBe('VALIDATION_ERROR');
      expect(calls).toHaveLength(0);

      // 2) 51 items -> also rejected on `create_listing_draft` batch array mode
      const overCapAliasRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_draft',
            arguments: { items: makeDraftItems(51) },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      expect((overCapAliasRes.json.result as { isError: boolean }).isError).toBe(true);
      expect(calls).toHaveLength(0);

      // 3) Exactly 50 items -> succeeds on `create_listing_drafts` and preserves all 50 items
      const fiftyRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_drafts',
            arguments: { items: makeDraftItems(50), source: 'MCP_BATCH' },
          },
        },
        { sessionId: sid, token: RAW_PAT },
      );
      const fiftyResult = fiftyRes.json.result as {
        isError: boolean;
        structuredContent: {
          status: string;
          createdCount: number;
          failedCount: number;
          created: Array<{ index: number; clientRefId: string }>;
        };
      };
      expect(fiftyResult.isError).toBe(false);
      expect(fiftyResult.structuredContent.status).toBe('BATCH_DRAFTS_CREATED');
      expect(fiftyResult.structuredContent.createdCount).toBe(50);
      expect(fiftyResult.structuredContent.failedCount).toBe(0);
      expect(fiftyResult.structuredContent.created).toHaveLength(50);
      expect(fiftyResult.structuredContent.created[49]!.clientRefId).toBe('item-50');
      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toContain('/internal/mcp/listings/batch-draft');
    } finally {
      await server.close();
    }
  });
});
