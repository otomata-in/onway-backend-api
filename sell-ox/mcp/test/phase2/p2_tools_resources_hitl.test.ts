import { describe, expect, it, vi } from 'vitest';
import type { PatTokenRepository } from '../../src/auth/patAuth.js';
import { createInternalMcpBridgeClient } from '../../src/bridge/internalClient.js';
import { tryElicitationOrFallback } from '../../src/elicitation/index.js';
import { createPhase1McpDataSource, createPhase2McpDataSource } from '../../src/index.js';
import { registerSelloxPrompts } from '../../src/prompts/index.js';
import { registerSelloxResources, SELLOX_RESOURCE_URIS } from '../../src/resources/index.js';
import { createMcpHttpServer } from '../../src/server.js';
import {
  assertSafeExternalImageUrl,
  buildSafeListingsCsv,
  EXPORT_ROW_CAP_FREE,
  EXPORT_ROW_CAP_PRO,
  registerPhase2ReadTools,
} from '../../src/tools/p2ReadTools.js';
import { registerPhase2WriteTools } from '../../src/tools/p2WriteTools.js';
import type { McpRawListingRecord } from '../../src/tools/registry.js';
import { McpToolRegistry } from '../../src/transport/streamableHttp.js';

function makeFakeListing(overrides: Partial<McpRawListingRecord> = {}): McpRawListingRecord {
  return {
    id: overrides.id ?? 'lst-1',
    publicCode: overrides.publicCode ?? 'SX-1001',
    sellerId: overrides.sellerId ?? 'usr-seller',
    modeKey: overrides.modeKey ?? 'marketplace',
    categoryKey: overrides.categoryKey ?? 'electronics.phones',
    listingType: overrides.listingType ?? 'SALE',
    status: overrides.status ?? 'ACTIVE',
    title: overrides.title ?? 'iPhone 14 128GB',
    priceInr: overrides.priceInr ?? 42000,
    negotiable: true,
    openToExchange: false,
    condition: 'GOOD',
    fairPriceVerdict: 'GOOD',
    attributes: {},
    localityName: 'Kakkanad',
    district: 'Ernakulam',
    publicLat: 10.0159,
    publicLng: 76.3419,
    locationPrecision: 'APPROXIMATE',
    hasBoundary: false,
    mediaCount: 2,
    isPromoted: false,
    seller: {
      id: 'usr-seller',
      displayName: 'Anu',
      verifications: ['PHONE'],
      ratingAvg: 4.8,
      isProSeller: false,
      phone: '+919999999999', // must be stripped by dtoRedactor
    },
    publishedAt: '2026-12-01T00:00:00.000Z',
    expiresAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makePatRepo(tier: 'FREE' | 'PRO' = 'FREE'): PatTokenRepository {
  return {
    async findByTokenHash(tokenHash) {
      return {
        id: '00000000-0000-4000-8000-000000000010',
        userId: '00000000-0000-4000-8000-000000000001',
        clientId: 'cli-test',
        kind: 'PAT',
        name: 'test-client',
        tokenPrefix: 'sx_pat_7f3a9c1b',
        tokenHash,
        scopes: [
          'listings:read',
          'market:read',
          'listings:write',
          'alerts:write',
          'offers:write',
          'chats:read',
          'chats:write',
        ],
        quotaTier: tier,
        expiresAt: null,
        revokedAt: null,
        user: {
          id: '00000000-0000-4000-8000-000000000001',
          status: 'ACTIVE',
          quotaTier: tier,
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

describe('P2-MCP-02 & P2-MCP-03: Phase 2 Read/Analysis Tools, Resources, Prompts & HITL Writes', () => {
  it('SSRF guard blocks private/link-local IPs including 169.254.169.254 and 127.0.0.1', () => {
    const blocked = [
      'http://169.254.169.254/latest/meta-data/',
      'http://127.0.0.1:8080/secret.png',
      'http://10.0.0.5/internal.jpg',
      'http://172.16.0.1/img.jpg',
      'http://192.168.1.1/img.jpg',
      'http://localhost:4000/img.jpg',
      'http://[::1]/img.jpg',
      'file:///etc/passwd',
      'http://2130706433/img.jpg',
    ];
    for (const url of blocked) {
      expect(assertSafeExternalImageUrl(url).safe, `expected ${url} to be blocked`).toBe(false);
    }
    expect(assertSafeExternalImageUrl('https://cdn.onwaymarket.in/photos/123.jpg').safe).toBe(true);
  });

  it('CSV formula injection escaping prefixes =, +, -, @ cells with a single quote', () => {
    const csv = buildSafeListingsCsv([
      makeFakeListing({
        title: "=CMD|'/C calc'!A0",
        localityName: '+SUM(1,2)',
        district: '-10+20',
        condition: '@HYPERLINK("https://evil.test")',
      }),
    ]);
    expect(csv).toContain("'=CMD|'/C calc'!A0");
    expect(csv).toContain("'+SUM(1,2)");
    expect(csv).toContain("'-10+20");
    expect(csv).toContain("'@HYPERLINK(");
  });

  it('registers and serves all 4 sellox:// resources and 5 prompts over /mcp', async () => {
    const registry = new McpToolRegistry();
    registerSelloxResources(registry);
    registerSelloxPrompts(registry);

    const server = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(bound.url, {
        method: 'initialize',
        params: { protocolVersion: '2025-03-26', clientInfo: { name: 'vitest' } },
      });
      const sid = init.sessionId!;

      const resList = await rpcPost(bound.url, { method: 'resources/list' }, { sessionId: sid });
      const resources = (resList.json.result as { resources: Array<{ uri: string }> }).resources;
      expect(resources.map((r) => r.uri)).toEqual([
        SELLOX_RESOURCE_URIS.modes,
        SELLOX_RESOURCE_URIS.localities,
        SELLOX_RESOURCE_URIS.categoriesTemplate,
        SELLOX_RESOURCE_URIS.safetyGuide,
      ]);

      const readModes = await rpcPost(
        bound.url,
        { method: 'resources/read', params: { uri: 'sellox://modes' } },
        { sessionId: sid },
      );
      expect(JSON.stringify(readModes.json.result)).toContain('gadgets');

      const readCat = await rpcPost(
        bound.url,
        { method: 'resources/read', params: { uri: 'sellox://categories/gadgets' } },
        { sessionId: sid },
      );
      expect(JSON.stringify(readCat.json.result)).toContain('modeKey');

      const readGuide = await rpcPost(
        bound.url,
        { method: 'resources/read', params: { uri: 'sellox://safety-guide' } },
        { sessionId: sid },
      );
      expect(JSON.stringify(readGuide.json.result)).toContain('Safety Guide');

      const promptsList = await rpcPost(bound.url, { method: 'prompts/list' }, { sessionId: sid });
      const prompts = (promptsList.json.result as { prompts: Array<{ name: string }> }).prompts;
      expect(prompts.map((p) => p.name)).toEqual([
        'find_best_deal',
        'compare_shortlist',
        'evaluate_listing_price',
        'draft_seller_reply',
        'check_scam_signals',
      ]);

      const promptGet = await rpcPost(
        bound.url,
        {
          method: 'prompts/get',
          params: { name: 'find_best_deal', arguments: { query: 'laptop', locality: 'Kochi' } },
        },
        { sessionId: sid },
      );
      expect(JSON.stringify(promptGet.json.result)).toContain('laptop');
    } finally {
      await server.close();
    }
  });

  it('stops export_results at the daily record limit and counts only delivered records', async () => {
    const registry = new McpToolRegistry();
    const all = Array.from({ length: 250 }, (_, i) => makeFakeListing({ id: `lst-${i}` }));
    let available = 30;
    let fail = false;
    registerPhase2ReadTools(registry, {
      dataSource: createPhase1McpDataSource(),
      p2DataSource: {
        exportListings: async ({ maxRows }) => {
          if (fail) throw new Error('search is down');
          return all.slice(0, Math.min(maxRows, available));
        },
      },
    });
    const server = createMcpHttpServer({
      patRepository: makePatRepo('FREE'),
      registry,
      featureMcpWrites: true,
    });
    const bound = await server.listen(0, '127.0.0.1');
    const token = 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd';

    try {
      const init = await rpcPost(
        bound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token },
      );
      const exportRows = async () => {
        const res = await rpcPost(
          bound.url,
          {
            method: 'tools/call',
            params: { name: 'export_results', arguments: { format: 'json', limit: 100 } },
          },
          { sessionId: init.sessionId!, token },
        );
        return res.json.result as {
          isError: boolean;
          structuredContent: {
            rowCount?: number;
            dailyRowsRemaining?: number;
            truncated?: boolean;
            error?: { code: string };
          };
        };
      };

      // 100 reserved, 30 delivered: only 30 count
      expect((await exportRows()).structuredContent).toMatchObject({
        rowCount: 30,
        dailyRowsRemaining: 1970,
      });
      // A failed fetch costs nothing
      fail = true;
      expect((await exportRows()).isError).toBe(true);
      fail = false;
      available = 250;
      for (let i = 1; i <= 19; i += 1) {
        expect((await exportRows()).structuredContent).toMatchObject({
          rowCount: 100,
          dailyRowsRemaining: 1970 - i * 100,
        });
      }
      // 70 left: the next call returns those 70, then the limit is reached
      expect((await exportRows()).structuredContent).toMatchObject({
        rowCount: 70,
        dailyRowsRemaining: 0,
        truncated: true,
      });
      const blocked = await exportRows();
      expect(blocked.isError).toBe(true);
      expect(blocked.structuredContent.error?.code).toBe('QUOTA_EXCEEDED');
    } finally {
      await server.close();
    }
  });

  it('never returns an export with a missing page as if it were complete', async () => {
    const pageSizes: string[] = [];
    let blockFrom = Number.POSITIVE_INFINITY;
    const fetchImpl = (async (url: string) => {
      const limit = new URL(url).searchParams.get('limit')!;
      pageSizes.push(limit);
      if (pageSizes.length >= blockFrom) {
        return new Response('{}', { status: 429 });
      }
      const data = Array.from({ length: Number(limit) }, (_, i) => ({
        id: `lst-${pageSizes.length}-${i}`,
      }));
      return new Response(
        JSON.stringify({ data, meta: { hasMore: true, nextCursor: `c${pageSizes.length}` } }),
      );
    }) as unknown as typeof fetch;
    const options = { baseUrl: 'http://api.test', fetchImpl };
    const p2 = createPhase2McpDataSource(createPhase1McpDataSource(options), options);

    expect(await p2.exportListings!({ maxRows: 120, viewerId: null })).toHaveLength(120);
    expect(pageSizes).toEqual(['50', '50', '20']);

    pageSizes.length = 0;
    blockFrom = 2;
    await expect(p2.exportListings!({ maxRows: 120, viewerId: null })).rejects.toMatchObject({
      name: 'McpExportIncompleteError',
      status: 429,
    });
  });

  it('enforces find_similar SSRF block, export caps, k-anonymous heatmap, and risk redaction', async () => {
    const registry = new McpToolRegistry();
    const manyListings = Array.from({ length: 250 }, (_, i) =>
      makeFakeListing({ id: `lst-${i}`, title: i === 0 ? '=1+1' : `Item ${i}` }),
    );
    registerPhase2ReadTools(registry, {
      dataSource: createPhase1McpDataSource(),
      p2DataSource: {
        exportListings: async ({ maxRows }) => manyListings.slice(0, maxRows),
        getAreaHeatmap: async () => [
          { cellId: 'c1', lat: 10.0, lng: 76.3, count: 2, medianInr: 50000 },
          { cellId: 'c2', lat: 10.1, lng: 76.4, count: 7, medianInr: 45000 },
        ],
        assessListingRisk: async () => ({
          listingId: 'lst-1',
          level: 'MEDIUM',
          summary: 'New seller account',
          buyerChecklist: ['Meet in public'],
          publicReasons: ['New account'],
          riskScore: 0.91,
        }),
      },
    });

    const freeServer = createMcpHttpServer({
      patRepository: makePatRepo('FREE'),
      registry,
      featureMcpWrites: true,
    });
    const bound = await freeServer.listen(0, '127.0.0.1');

    try {
      const init = await rpcPost(
        bound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const sid = init.sessionId!;

      // SSRF blocked via tool call
      const ssrfRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'find_similar',
            arguments: { imageUrl: 'http://169.254.169.254/latest/meta-data/' },
          },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      expect(ssrfRes.json).toHaveProperty('result');
      const ssrfToolResult = ssrfRes.json.result as { isError: boolean; content: Array<{ text: string }> };
      expect(ssrfToolResult.isError).toBe(true);
      expect(ssrfToolResult.content[0]!.text).toContain('FORBIDDEN');

      // Export Free cap = 100 & formula escaped
      const exportRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: { name: 'export_results', arguments: { format: 'csv', limit: 500 } },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const exportSc = (exportRes.json.result as { structuredContent: Record<string, unknown> })
        .structuredContent;
      expect(exportSc.rowCap).toBe(EXPORT_ROW_CAP_FREE);
      expect(exportSc.rowCount).toBe(EXPORT_ROW_CAP_FREE);
      expect(exportSc.truncated).toBe(true);
      expect(String(exportSc.csv)).toContain("'=1+1");
      expect(EXPORT_ROW_CAP_FREE).toBe(100);
      expect(EXPORT_ROW_CAP_PRO).toBe(1000);

      // Heatmap k-anonymity suppresses count < 5
      const heatRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: {
            name: 'area_heatmap',
            arguments: { categoryKey: 'electronics.phones', bbox: [76.2, 9.9, 76.5, 10.2] },
          },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const cells = (
        heatRes.json.result as {
          structuredContent: { cells: Array<{ cellId: string; suppressed: boolean; medianInr: number | null }> };
        }
      ).structuredContent.cells;
      expect(cells[0]!.suppressed).toBe(true);
      expect(cells[0]!.medianInr).toBeNull();
      expect(cells[1]!.suppressed).toBe(false);
      expect(cells[1]!.medianInr).toBe(45000);

      // Risk assessment never leaks internal riskScore
      const riskRes = await rpcPost(
        bound.url,
        {
          method: 'tools/call',
          params: { name: 'assess_listing_risk', arguments: { listingId: 'lst-1' } },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const riskSc = (riskRes.json.result as { structuredContent: Record<string, unknown> })
        .structuredContent;
      expect(riskSc.level).toBe('MEDIUM');
      expect(riskSc.riskScore).toBeUndefined();
    } finally {
      await freeServer.close();
    }
  });

  it('distinguishes direct low-risk writes vs HITL APPROVAL_REQUIRED (isError: false) and respects FEATURE_MCP_WRITES gate', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      expect(headers.get('x-internal-mcp-token')).toBe('secret-internal-token');
      if (init?.method === 'POST') {
        expect(headers.get('idempotency-key')).toBeTruthy();
      }

      if (url.endsWith('/internal/mcp/listings/draft')) {
        return new Response(
          JSON.stringify({ data: { listingId: 'drf-1', status: 'DRAFT' } }),
          { status: 201 },
        );
      }
      if (url.endsWith('/internal/mcp/agent-actions')) {
        const body = JSON.parse(String(init?.body)) as { actionType: string; summary: string };
        return new Response(
          JSON.stringify({
            data: {
              actionId: 'act-1',
              status: 'PENDING_APPROVAL',
              actionType: body.actionType,
              reviewUrl: 'https://onwaymarket.in/actions/act-1',
              summary: body.summary,
            },
          }),
          { status: 202 },
        );
      }
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
    });

    const bridgeClient = createInternalMcpBridgeClient({
      baseUrl: 'http://api.internal:4000',
      internalToken: 'secret-internal-token',
      fetchImpl: fetchMock,
    });

    const registry = new McpToolRegistry();
    registerPhase2WriteTools(registry, { bridgeClient });

    // 1. FEATURE_MCP_WRITES=false -> hidden and denied with FORBIDDEN
    const disabledServer = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: false,
    });
    const disabledBound = await disabledServer.listen(0, '127.0.0.1');
    try {
      const init = await rpcPost(
        disabledBound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const list = await rpcPost(
        disabledBound.url,
        { method: 'tools/list' },
        { sessionId: init.sessionId, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      expect(list.json).toHaveProperty('result');
      expect((list.json.result as { tools: unknown[] }).tools).toHaveLength(0);

      const denied = await rpcPost(
        disabledBound.url,
        {
          method: 'tools/call',
          params: { name: 'publish_listing', arguments: { listingId: 'lst-1' } },
        },
        { sessionId: init.sessionId, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const deniedResult = denied.json.result as { isError: boolean; content: Array<{ text: string }> };
      expect(deniedResult.isError).toBe(true);
      expect(deniedResult.content[0]!.text).toContain('FORBIDDEN');
    } finally {
      await disabledServer.close();
    }

    // 2. FEATURE_MCP_WRITES=true -> direct draft write & HITL APPROVAL_REQUIRED (isError: false)
    const enabledServer = createMcpHttpServer({
      patRepository: makePatRepo(),
      registry,
      featureMcpWrites: true,
    });
    const enabledBound = await enabledServer.listen(0, '127.0.0.1');
    try {
      const init = await rpcPost(
        enabledBound.url,
        { method: 'initialize', params: { protocolVersion: '2025-03-26' } },
        { token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const sid = init.sessionId!;

      const draft = await rpcPost(
        enabledBound.url,
        {
          method: 'tools/call',
          params: {
            name: 'create_listing_draft',
            arguments: {
              modeKey: 'marketplace',
              categoryKey: 'electronics.phones',
              title: 'Pixel 9 Pro',
              priceInr: 72000,
            },
          },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const draftResult = draft.json.result as {
        isError: boolean;
        structuredContent: Record<string, unknown>;
      };
      expect(draftResult.isError).toBe(false);
      expect(draftResult.structuredContent.status).toBe('DRAFT_CREATED');
      expect(draftResult.structuredContent.listingId).toBe('drf-1');

      const pub = await rpcPost(
        enabledBound.url,
        {
          method: 'tools/call',
          params: { name: 'publish_listing', arguments: { listingId: 'drf-1' } },
        },
        { sessionId: sid, token: 'sx_pat_7f3a9c1b_9X2kLmNpQrStUvWxYz0123456789abcd' },
      );
      const pubResult = pub.json.result as {
        isError: boolean;
        structuredContent: Record<string, unknown>;
      };
      expect(pubResult.isError).toBe(false);
      expect(pubResult.structuredContent.status).toBe('APPROVAL_REQUIRED');
      expect(pubResult.structuredContent.actionId).toBe('act-1');
    } finally {
      await enabledServer.close();
    }
  });

  it('elicitation helper uses inline fast-path when supported and falls back cleanly otherwise', async () => {
    const fallback = await tryElicitationOrFallback({
      supportsElicitation: false,
      message: 'Publish listing?',
    });
    expect(fallback.mode).toBe('agent_action_inbox');
    expect(fallback.confirmed).toBe(false);

    const accepted = await tryElicitationOrFallback({
      supportsElicitation: true,
      message: 'Publish listing?',
      elicitationHandler: async () => ({ action: 'accept', content: { confirm: true } }),
    });
    expect(accepted.mode).toBe('elicitation');
    expect(accepted.confirmed).toBe(true);
  });
});
