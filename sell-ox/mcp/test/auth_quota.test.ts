import { Writable } from 'node:stream';
import { CANONICAL_MODES, createLogger } from '@sellox/config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  InMemoryMcpRedis,
  InMemoryPatTokenRepository,
  McpToolRegistry,
  type McpServerInstance,
  createMcpHttpServer,
  evictPatAuthCache,
  hashPatToken,
  registerMcpTool,
} from '../src/index.js';

function createSilentTestLogger() {
  const sink = new Writable({
    write(_chunk, _enc, cb) {
      cb();
    },
  });
  return createLogger({
    service: 'sellox-mcp-test',
    env: 'test',
    level: 'info',
    destination: sink,
  });
}

function buildTestToolRegistry(): McpToolRegistry {
  const registry = new McpToolRegistry();

  registerMcpTool(registry, {
    name: 'get_modes',
    description: 'Return canonical Sell-Ox marketplace modes.',
    phase: 1,
    isWrite: false,
    allowAnonymous: true,
    requiredScopes: ['listings:read'],
    inputJsonSchema: {
      type: 'object',
      properties: {
        mvpOnly: { type: 'boolean' },
      },
    },
    inputSchema: z.object({
      mvpOnly: z.boolean().default(true),
    }),
    async handler(args) {
      const modes = CANONICAL_MODES.filter((m) => (args.mvpOnly ? m.isMvp : true)).map((m) => ({
        key: m.key,
        nameEn: m.nameEn,
        nameMl: m.nameMl,
      }));
      return {
        isError: false,
        content: [{ type: 'text', text: `Returned ${modes.length} modes` }],
        structuredContent: { modes },
      };
    },
  });

  registerMcpTool(registry, {
    name: 'list_my_listings',
    description: 'List authenticated seller listings.',
    phase: 1,
    isWrite: false,
    allowAnonymous: false,
    requiredScopes: ['account:read'],
    inputJsonSchema: {
      type: 'object',
      properties: {},
    },
    inputSchema: z.object({}),
    async handler(_args, ctx) {
      return {
        isError: false,
        content: [{ type: 'text', text: `Listings for ${ctx.principal.userId}` }],
        structuredContent: { ownerUserId: ctx.principal.userId, items: [] },
      };
    },
  });

  registerMcpTool(registry, {
    name: 'create_listing_draft',
    description: 'Create private listing draft (Phase 2 write tool).',
    phase: 2,
    isWrite: true,
    allowAnonymous: false,
    requiredScopes: ['listings:write'],
    inputJsonSchema: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
    inputSchema: z.object({
      title: z.string().min(3),
    }),
    async handler(args) {
      return {
        isError: false,
        content: [{ type: 'text', text: `Created draft: ${args.title}` }],
        structuredContent: { status: 'DRAFT', title: args.title },
      };
    },
  });

  return registry;
}

const RAW_PAT_USER_A = 'sx_pat_7f3a9c1b_UserASecretToken0123456789abcdef';
const RAW_PAT_USER_A_SECOND = 'sx_pat_7f3a9c2c_UserASecondSecretToken0123456789';
const RAW_PAT_USER_B_PRO = 'sx_pat_8b2d4e6f_UserBProSecretToken0123456789abc';
const RAW_PAT_REVOKED = 'sx_pat_deadbeef_RevokedSecretToken0123456789abcd';
const RAW_PAT_EXPIRED = 'sx_pat_cafebabe_ExpiredSecretToken0123456789abcd';
const RAW_PAT_SUSPENDED = 'sx_pat_bad0user_SuspendedUserToken0123456789abcd';

const USER_A_ID = 'a1b2c3d4-0000-4000-8000-000000000001';
const USER_B_ID = 'a1b2c3d4-0000-4000-8000-000000000002';
const USER_SUSPENDED_ID = 'a1b2c3d4-0000-4000-8000-000000000099';

describe('P1-MCP-01 — Streamable HTTP /mcp Host, Session Store, PAT Auth & Lua Quotas', () => {
  let redis: InMemoryMcpRedis;
  let patRepo: InMemoryPatTokenRepository;
  let server: McpServerInstance;
  let baseUrl: string;
  let dbHealthy = true;

  beforeEach(async () => {
    const fixedStartMs = Date.parse('2026-12-22T10:00:00.000Z');
    redis = new InMemoryMcpRedis({ now: () => fixedStartMs });
    patRepo = new InMemoryPatTokenRepository();
    dbHealthy = true;

    // Seed PAT tokens (hashed with SHA-256)
    patRepo.upsertRecord({
      id: 'tok_user_a_1',
      userId: USER_A_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Claude Desktop',
      tokenPrefix: 'sx_pat_7f3',
      tokenHash: hashPatToken(RAW_PAT_USER_A),
      scopes: ['LISTINGS_READ', 'MARKET_READ', 'ACCOUNT_READ'],
      quotaTier: 'FREE',
      expiresAt: new Date('2027-03-22T10:00:00.000Z'),
      revokedAt: null,
      user: {
        id: USER_A_ID,
        status: 'ACTIVE',
        quotaTier: 'FREE',
        deletedAt: null,
      },
    });

    patRepo.upsertRecord({
      id: 'tok_user_a_2',
      userId: USER_A_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Cursor IDE',
      tokenPrefix: 'sx_pat_7f3',
      tokenHash: hashPatToken(RAW_PAT_USER_A_SECOND),
      scopes: ['listings:read'],
      quotaTier: 'FREE',
      expiresAt: null,
      revokedAt: null,
      user: {
        id: USER_A_ID,
        status: 'ACTIVE',
        quotaTier: 'FREE',
        deletedAt: null,
      },
    });

    patRepo.upsertRecord({
      id: 'tok_user_b_pro',
      userId: USER_B_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Gemini CLI Pro',
      tokenPrefix: 'sx_pat_8b2',
      tokenHash: hashPatToken(RAW_PAT_USER_B_PRO),
      scopes: ['listings:read', 'market:read', 'account:read', 'listings:write'],
      quotaTier: 'PRO',
      expiresAt: null,
      revokedAt: null,
      user: {
        id: USER_B_ID,
        status: 'ACTIVE',
        quotaTier: 'PRO',
        deletedAt: null,
      },
    });

    patRepo.upsertRecord({
      id: 'tok_revoked',
      userId: USER_A_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Revoked Laptop',
      tokenPrefix: 'sx_pat_dea',
      tokenHash: hashPatToken(RAW_PAT_REVOKED),
      scopes: ['listings:read'],
      quotaTier: 'FREE',
      expiresAt: null,
      revokedAt: new Date('2026-12-20T00:00:00.000Z'),
      user: {
        id: USER_A_ID,
        status: 'ACTIVE',
        quotaTier: 'FREE',
        deletedAt: null,
      },
    });

    patRepo.upsertRecord({
      id: 'tok_expired',
      userId: USER_A_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Expired PAT',
      tokenPrefix: 'sx_pat_caf',
      tokenHash: hashPatToken(RAW_PAT_EXPIRED),
      scopes: ['listings:read'],
      quotaTier: 'FREE',
      expiresAt: new Date('2026-12-21T00:00:00.000Z'),
      revokedAt: null,
      user: {
        id: USER_A_ID,
        status: 'ACTIVE',
        quotaTier: 'FREE',
        deletedAt: null,
      },
    });

    patRepo.upsertRecord({
      id: 'tok_suspended',
      userId: USER_SUSPENDED_ID,
      clientId: null,
      kind: 'PAT',
      name: 'Suspended User PAT',
      tokenPrefix: 'sx_pat_bad',
      tokenHash: hashPatToken(RAW_PAT_SUSPENDED),
      scopes: ['listings:read'],
      quotaTier: 'FREE',
      expiresAt: null,
      revokedAt: null,
      user: {
        id: USER_SUSPENDED_ID,
        status: 'SUSPENDED',
        quotaTier: 'FREE',
        deletedAt: null,
      },
    });

    server = createMcpHttpServer({
      logger: createSilentTestLogger(),
      redis,
      patRepository: patRepo,
      registry: buildTestToolRegistry(),
      allowedOrigins: ['http://localhost:4300', 'https://claude.ai', 'https://chatgpt.com'],
      featureMcpWrites: false,
      mcpPublicBaseUrl: 'https://mcp.onwaymarket.in',
      sseKeepaliveMs: 35,
      dbHealthCheck: async () => {
        if (!dbHealthy) {
          throw new Error('Neon connection unavailable');
        }
      },
    });

    const bound = await server.listen(0, '127.0.0.1');
    baseUrl = bound.url;
  });

  afterEach(async () => {
    await server.close();
  });

  async function postMcp(
    body: unknown,
    headers: Record<string, string> = {},
  ): Promise<Response> {
    return fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...headers,
      },
      body: JSON.stringify(body),
    });
  }

  async function initializeSession(headers: Record<string, string> = {}): Promise<{
    readonly sessionId: string;
    readonly response: Response;
    readonly body: Record<string, unknown>;
  }> {
    const response = await postMcp(
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: { elicitation: {} },
          clientInfo: { name: 'VitestClient', version: '1.0.0' },
        },
      },
      headers,
    );
    const sessionId = response.headers.get('mcp-session-id') ?? '';
    const body = (await response.json()) as Record<string, unknown>;
    return { sessionId, response, body };
  }

  it('serves /health, /healthz, and /readyz (returning 503 UPSTREAM_UNAVAILABLE when DB fails)', async () => {
    const healthResp = await fetch(`${baseUrl}/health`);
    expect(healthResp.status).toBe(200);
    expect(await healthResp.json()).toMatchObject({
      status: 'ok',
      service: 'sellox-mcp',
      version: '0.1.0',
    });

    const healthzResp = await fetch(`${baseUrl}/healthz`);
    expect(healthzResp.status).toBe(200);

    const readyOk = await fetch(`${baseUrl}/readyz`);
    expect(readyOk.status).toBe(200);
    expect(await readyOk.json()).toMatchObject({
      status: 'ready',
      checks: {
        db: { ok: true },
        redis: { ok: true },
      },
    });

    dbHealthy = false;
    const readyFail = await fetch(`${baseUrl}/readyz`);
    expect(readyFail.status).toBe(503);
    expect(await readyFail.json()).toMatchObject({
      error: { code: 'UPSTREAM_UNAVAILABLE' },
      checks: { db: { ok: false } },
    });
  });

  it('negotiates initialize -> Mcp-Session-Id, notifications/initialized, ping, batch & lists', async () => {
    const { sessionId, response, body } = await initializeSession({
      'X-Forwarded-For': '203.0.113.10',
      'X-Request-Id': 'req_init_test_01',
    });

    expect(response.status).toBe(200);
    expect(sessionId).toMatch(/^mcpsess_[\da-f]{32}$/);
    expect(response.headers.get('x-request-id')).toBe('req_init_test_01');
    expect(response.headers.get('ratelimit-limit')).toBe('30');
    expect(response.headers.get('ratelimit-remaining')).toBe('30'); // initialize is exempt from consuming call quota
    expect(body).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      result: {
        protocolVersion: '2025-03-26',
        serverInfo: {
          name: 'sellox',
          version: '0.1.0',
        },
      },
    });

    // Notification returns 202 Accepted
    const notifResp = await postMcp(
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': '203.0.113.10' },
    );
    expect(notifResp.status).toBe(202);

    // JSON-RPC batch over same session
    const batchResp = await postMcp(
      [
        { jsonrpc: '2.0', id: 2, method: 'ping' },
        { jsonrpc: '2.0', id: 3, method: 'tools/list' },
        { jsonrpc: '2.0', id: 4, method: 'resources/list' },
        { jsonrpc: '2.0', id: 5, method: 'prompts/list' },
      ],
      { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': '203.0.113.10' },
    );
    expect(batchResp.status).toBe(200);
    const batchJson = (await batchResp.json()) as Array<{ id: number; result: Record<string, unknown> }>;
    expect(batchJson).toHaveLength(4);
    expect(batchJson[0]?.result).toEqual({});

    // Anonymous Phase 1 sees only `get_modes` (neither `list_my_listings` nor Phase 2 write `create_listing_draft`)
    const listedTools = (batchJson[1]?.result.tools ?? []) as Array<{ name: string }>;
    expect(listedTools.map((t) => t.name)).toEqual(['get_modes']);
  });

  it('blocks cross-principal Mcp-Session-Id hijacking with HTTP 403 FORBIDDEN', async () => {
    // User A creates a PAT-authenticated session
    const { sessionId: userASessionId } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A}`,
      'X-Forwarded-For': '198.51.100.1',
    });

    // User B attempts to hijack User A's Mcp-Session-Id -> 403 FORBIDDEN
    const hijackByUserB = await postMcp(
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      {
        'Mcp-Session-Id': userASessionId,
        Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
        'X-Forwarded-For': '198.51.100.2',
      },
    );
    expect(hijackByUserB.status).toBe(403);
    expect(await hijackByUserB.json()).toMatchObject({
      error: { code: 'FORBIDDEN' },
    });

    // Anonymous caller attempts to hijack User A's Mcp-Session-Id -> 403 FORBIDDEN
    const hijackByAnon = await postMcp(
      { jsonrpc: '2.0', id: 3, method: 'ping' },
      {
        'Mcp-Session-Id': userASessionId,
        'X-Forwarded-For': '198.51.100.1',
      },
    );
    expect(hijackByAnon.status).toBe(403);

    // User B attempts to DELETE User A's session -> 403 FORBIDDEN
    const hijackDelete = await fetch(`${baseUrl}/mcp`, {
      method: 'DELETE',
      headers: {
        'Mcp-Session-Id': userASessionId,
        Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
      },
    });
    expect(hijackDelete.status).toBe(403);

    // Anonymous IP 1 session cannot be hijacked by Anonymous IP 2 -> 403 FORBIDDEN
    const { sessionId: anonIp1Session } = await initializeSession({
      'X-Forwarded-For': '203.0.113.50',
    });
    const hijackByOtherIp = await postMcp(
      { jsonrpc: '2.0', id: 4, method: 'ping' },
      {
        'Mcp-Session-Id': anonIp1Session,
        'X-Forwarded-For': '203.0.113.99',
      },
    );
    expect(hijackByOtherIp.status).toBe(403);
  });

  it('enforces Origin header allowlist against browser DNS-rebinding attacks (403 FORBIDDEN)', async () => {
    const evilOriginResp = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { Origin: 'https://evil-rebinding.attacker.tld' },
    );
    expect(evilOriginResp.status).toBe(403);
    expect(await evilOriginResp.json()).toMatchObject({
      error: { code: 'FORBIDDEN' },
    });

    const spoofedLocalhostOrigin = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { Origin: 'http://localhost.attacker.tld:4200' },
    );
    expect(spoofedLocalhostOrigin.status).toBe(403);

    // Trusted origin succeeds and echoes Access-Control-Allow-Origin
    const trustedResp = await postMcp(
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
      { Origin: 'https://claude.ai' },
    );
    expect(trustedResp.status).toBe(200);
    expect(trustedResp.headers.get('access-control-allow-origin')).toBe('https://claude.ai');
  });

  it('authenticates sx_pat_* via SHA-256 + 60s Redis cache and rejects revoked/expired/invalid PATs', async () => {
    expect(patRepo.lookupCount).toBe(0);

    const { sessionId } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A}`,
    });
    expect(patRepo.lookupCount).toBe(1);

    // Subsequent requests hit `auth:pat:{sha256}` in Redis without querying DB again
    const callResp = await postMcp(
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'list_my_listings', arguments: {} },
      },
      {
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    );
    expect(callResp.status).toBe(200);
    expect(patRepo.lookupCount).toBe(1);
    const callBody = (await callResp.json()) as {
      result: { isError: boolean; structuredContent: { ownerUserId: string } };
    };
    expect(callBody.result.isError).toBe(false);
    expect(callBody.result.structuredContent.ownerUserId).toBe(USER_A_ID);

    // After 61s cache expiry, next request refreshes from DB
    redis.advanceTimeMs(61_000);
    const pingResp = await postMcp(
      { jsonrpc: '2.0', id: 3, method: 'ping' },
      {
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    );
    expect(pingResp.status).toBe(200);
    expect(patRepo.lookupCount).toBe(2);

    // Immediate revocation + cache eviction rejects immediately with 401 UNAUTHORIZED
    const hashA = hashPatToken(RAW_PAT_USER_A);
    patRepo.revokeByTokenHash(hashA);
    await evictPatAuthCache(redis, hashA);

    const afterRevoke = await postMcp(
      { jsonrpc: '2.0', id: 4, method: 'ping' },
      {
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    );
    expect(afterRevoke.status).toBe(401);
    expect(afterRevoke.headers.get('www-authenticate')).toContain('oauth-protected-resource');

    // Seeded revoked PAT -> 401 UNAUTHORIZED
    const revokedResp = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_REVOKED}`,
    });
    expect(revokedResp.response.status).toBe(401);
    expect(revokedResp.body).toMatchObject({ error: { code: 'UNAUTHORIZED' } });

    // Seeded expired PAT -> 401 TOKEN_EXPIRED
    const expiredResp = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_EXPIRED}`,
    });
    expect(expiredResp.response.status).toBe(401);
    expect(expiredResp.body).toMatchObject({ error: { code: 'TOKEN_EXPIRED' } });

    // Malformed PAT -> 401 UNAUTHORIZED
    const malformedResp = await initializeSession({
      Authorization: 'Bearer not_a_sellox_pat',
    });
    expect(malformedResp.response.status).toBe(401);

    // Suspended user PAT -> 403 FORBIDDEN
    const suspendedResp = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_SUSPENDED}`,
    });
    expect(suspendedResp.response.status).toBe(403);
    expect(suspendedResp.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('enforces Tier 0 Anonymous 10 RPM & 30 calls/hr/IP atomic Lua quotas + RateLimit-* headers', async () => {
    const clientIp = '203.0.113.77';
    const { sessionId } = await initializeSession({ 'X-Forwarded-For': clientIp }); // RPM=1, CallQuota=0

    // Make 9 tool calls in minute 1 (total RPM = 10, CallQuota = 9)
    for (let i = 1; i <= 9; i += 1) {
      const resp = await postMcp(
        {
          jsonrpc: '2.0',
          id: i + 1,
          method: 'tools/call',
          params: { name: 'get_modes', arguments: { mvpOnly: true } },
        },
        { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': clientIp },
      );
      expect(resp.status).toBe(200);
      expect(resp.headers.get('ratelimit-limit')).toBe('30');
      expect(resp.headers.get('ratelimit-remaining')).toBe(String(30 - i));
    }

    // 11th HTTP request within the same 60s window hits 10 RPM burst guard -> 429 RATE_LIMITED
    const burstBlocked = await postMcp(
      {
        jsonrpc: '2.0',
        id: 99,
        method: 'tools/call',
        params: { name: 'get_modes', arguments: {} },
      },
      { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': clientIp },
    );
    expect(burstBlocked.status).toBe(429);
    expect(burstBlocked.headers.get('retry-after')).toBeTruthy();
    expect(await burstBlocked.json()).toMatchObject({
      error: { code: 'RATE_LIMITED' },
    });

    // Consume remaining 21 hourly calls across subsequent minutes (total = 30 calls/hr)
    let callsCompleted = 9;
    while (callsCompleted < 30) {
      redis.advanceTimeMs(61_000); // Advance 1 min to reset RPM window while staying inside 1-hour window
      const batchSize = Math.min(10, 30 - callsCompleted);
      for (let j = 0; j < batchSize; j += 1) {
        callsCompleted += 1;
        const okResp = await postMcp(
          {
            jsonrpc: '2.0',
            id: 100 + callsCompleted,
            method: 'tools/call',
            params: { name: 'get_modes', arguments: {} },
          },
          { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': clientIp },
        );
        expect(okResp.status).toBe(200);
        expect(okResp.headers.get('ratelimit-remaining')).toBe(String(30 - callsCompleted));
      }
    }

    // Advance 1 minute so RPM is clean; 31st tool call within the hour must return 429 QUOTA_EXCEEDED!
    redis.advanceTimeMs(61_000);
    const call31 = await postMcp(
      {
        jsonrpc: '2.0',
        id: 999,
        method: 'tools/call',
        params: { name: 'get_modes', arguments: {} },
      },
      { 'Mcp-Session-Id': sessionId, 'X-Forwarded-For': clientIp },
    );
    expect(call31.status).toBe(429);
    expect(call31.headers.get('ratelimit-limit')).toBe('30');
    expect(call31.headers.get('ratelimit-remaining')).toBe('0');
    expect(Number(call31.headers.get('ratelimit-reset'))).toBeGreaterThan(0);
    expect(Number(call31.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await call31.json()).toMatchObject({
      error: { code: 'QUOTA_EXCEEDED' },
    });
  });

  it('enforces Tier 1 Free 600/day across all PATs owned by the same userId and Tier 1 Pro 10,000/day', async () => {
    // Pro PAT advertises 10,000 daily limit
    const { sessionId: proSession, response: proInit } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
    });
    expect(proInit.headers.get('ratelimit-limit')).toBe('10000');
    expect(proInit.headers.get('ratelimit-remaining')).toBe('10000');

    const proCall = await postMcp(
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'get_modes', arguments: {} },
      },
      {
        'Mcp-Session-Id': proSession,
        Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
      },
    );
    expect(proCall.status).toBe(200);
    expect(proCall.headers.get('ratelimit-remaining')).toBe('9999');

    // Free PAT user A: consume 600 tool calls across two distinct PATs owned by USER_A_ID
    const { sessionId: sessA1 } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A}`,
    });
    const { sessionId: sessA2 } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A_SECOND}`,
    });

    // Use JSON-RPC batches of 50 tool calls per HTTP request (12 requests = 600 calls, well under 60 RPM)
    for (let batchIdx = 0; batchIdx < 12; batchIdx += 1) {
      const useSecondToken = batchIdx >= 6;
      const token = useSecondToken ? RAW_PAT_USER_A_SECOND : RAW_PAT_USER_A;
      const sid = useSecondToken ? sessA2 : sessA1;
      const batch = Array.from({ length: 50 }, (_, k) => ({
        jsonrpc: '2.0' as const,
        id: batchIdx * 50 + k + 1,
        method: 'tools/call',
        params: { name: 'get_modes', arguments: {} },
      }));

      const resp = await postMcp(batch, {
        'Mcp-Session-Id': sid,
        Authorization: `Bearer ${token}`,
      });
      expect(resp.status).toBe(200);
      expect(resp.headers.get('ratelimit-limit')).toBe('600');
      expect(resp.headers.get('ratelimit-remaining')).toBe(String(600 - (batchIdx + 1) * 50));
    }

    // 601st call on either PAT owned by USER_A_ID fails with 429 QUOTA_EXCEEDED
    const call601 = await postMcp(
      {
        jsonrpc: '2.0',
        id: 601,
        method: 'tools/call',
        params: { name: 'get_modes', arguments: {} },
      },
      {
        'Mcp-Session-Id': sessA1,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    );
    expect(call601.status).toBe(429);
    expect(call601.headers.get('ratelimit-limit')).toBe('600');
    expect(call601.headers.get('ratelimit-remaining')).toBe('0');
    expect(call601.headers.get('retry-after')).toBeTruthy();
    expect(await call601.json()).toMatchObject({
      error: { code: 'QUOTA_EXCEEDED' },
    });
  });

  it('enforces FEATURE_MCP_WRITES=false kill-switch and McpScope checks on tools/call', async () => {
    // Even Pro PAT with `listings:write` scope is blocked from `create_listing_draft` while FEATURE_MCP_WRITES=false
    const { sessionId: proSession } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
    });

    const writeAttempt = await postMcp(
      {
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'create_listing_draft', arguments: { title: '2022 Activa 6G' } },
      },
      {
        'Mcp-Session-Id': proSession,
        Authorization: `Bearer ${RAW_PAT_USER_B_PRO}`,
      },
    );
    expect(writeAttempt.status).toBe(200);
    const writeResult = (await writeAttempt.json()) as {
      result: { isError: boolean; structuredContent: { error: { code: string } } };
    };
    expect(writeResult.result.isError).toBe(true);
    expect(writeResult.result.structuredContent.error.code).toBe('FORBIDDEN');

    // Token lacking `account:read` calling `list_my_listings` -> INSUFFICIENT_SCOPE
    const { sessionId: limitedSess } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A_SECOND}`,
    });
    const scopeFail = await postMcp(
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'list_my_listings', arguments: {} },
      },
      {
        'Mcp-Session-Id': limitedSess,
        Authorization: `Bearer ${RAW_PAT_USER_A_SECOND}`,
      },
    );
    expect(scopeFail.status).toBe(200);
    const scopeResult = (await scopeFail.json()) as {
      result: {
        isError: boolean;
        structuredContent: { error: { code: string; requiredScope: string } };
      };
    };
    expect(scopeResult.result.isError).toBe(true);
    expect(scopeResult.result.structuredContent.error).toMatchObject({
      code: 'INSUFFICIENT_SCOPE',
      requiredScope: 'account:read',
    });
  });

  it('streams GET /mcp SSE keepalive comments and terminates session cleanly on DELETE /mcp', async () => {
    const { sessionId } = await initializeSession({
      Authorization: `Bearer ${RAW_PAT_USER_A}`,
    });

    const controller = new AbortController();
    const sseResp = await fetch(`${baseUrl}/mcp`, {
      method: 'GET',
      headers: {
        Accept: 'text/event-stream',
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
      signal: controller.signal,
    });

    expect(sseResp.status).toBe(200);
    expect(sseResp.headers.get('content-type')).toContain('text/event-stream');

    const reader = sseResp.body?.getReader();
    expect(reader).toBeDefined();

    const decoder = new TextDecoder();
    let collected = '';
    for (let i = 0; i < 4; i += 1) {
      const chunk = await reader!.read();
      if (chunk.done) {
        break;
      }
      collected += decoder.decode(chunk.value, { stream: true });
      if (collected.includes(': connected') && collected.includes(': ping')) {
        break;
      }
    }

    expect(collected).toContain(`: connected session=${sessionId}`);
    expect(collected).toContain(': ping');

    // DELETE /mcp closes SSE stream and deletes Redis session
    const delResp = await fetch(`${baseUrl}/mcp`, {
      method: 'DELETE',
      headers: {
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    });
    expect(delResp.status).toBe(204);
    controller.abort();

    // Subsequent POST with terminated Mcp-Session-Id -> 404 NOT_FOUND
    const postAfterDelete = await postMcp(
      { jsonrpc: '2.0', id: 9, method: 'ping' },
      {
        'Mcp-Session-Id': sessionId,
        Authorization: `Bearer ${RAW_PAT_USER_A}`,
      },
    );
    expect(postAfterDelete.status).toBe(404);
    expect(await postAfterDelete.json()).toMatchObject({
      error: { code: 'NOT_FOUND' },
    });
  });
});
