import crypto from 'node:crypto';
import { Writable } from 'node:stream';
import { createLogger } from '@sellox/config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  InMemoryMcpRedis,
  InMemoryOAuthStore,
  InMemoryPatTokenRepository,
  type McpServerInstance,
  OAUTH_AUTHORIZATION_SERVER_PATH,
  OAUTH_AUTHORIZE_PATH,
  OAUTH_PROTECTED_RESOURCE_PATH,
  OAUTH_REGISTER_PATH,
  OAUTH_REVOKE_PATH,
  OAUTH_TOKEN_PATH,
  createMcpHttpServer,
  sha256Base64Url,
  sha256Hex,
} from '../../src/index.js';

function createSilentLogger() {
  const sink = new Writable({
    write(_chunk, _enc, cb) {
      cb();
    },
  });
  return createLogger({
    service: 'sellox-mcp-oauth-test',
    env: 'test',
    level: 'info',
    destination: sink,
  });
}

function makePkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = sha256Base64Url(verifier);
  return { verifier, challenge };
}

describe('P2-MCP-01: OAuth 2.1 + PKCE (S256 only), DCR, Rotation & Revocation', () => {
  const PUBLIC_BASE = 'https://mcp.sell-ox.com';
  const TEST_USER_ID = '00000000-0000-4000-8000-000000000042';

  let server: McpServerInstance;
  let baseUrl: string;
  let oauthStore: InMemoryOAuthStore;
  let revokedHashesLog: string[];

  beforeEach(async () => {
    oauthStore = new InMemoryOAuthStore();
    revokedHashesLog = [];

    server = createMcpHttpServer({
      logger: createSilentLogger(),
      redis: new InMemoryMcpRedis(),
      patRepository: new InMemoryPatTokenRepository(),
      mcpPublicBaseUrl: PUBLIC_BASE,
      oauthEnabled: true,
      oauthStore,
      resolveOAuthUserId: async () => TEST_USER_ID,
      onOAuthTokensRevoked: async (hashes) => {
        revokedHashesLog.push(...hashes);
      },
    });

    const bound = await server.listen(0, '127.0.0.1');
    baseUrl = bound.url;
  });

  afterEach(async () => {
    await server.close();
  });

  async function registerClient(redirectUris: string[], scope = 'listings:read market:read') {
    const res = await fetch(`${baseUrl}${OAUTH_REGISTER_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Claude Desktop Test',
        redirect_uris: redirectUris,
        token_endpoint_auth_method: 'none',
        scope,
      }),
    });
    const body = (await res.json()) as Record<string, unknown>;
    return { status: res.status, body };
  }

  async function issueAuthCode(clientId: string, redirectUri: string, challenge: string) {
    const res = await fetch(`${baseUrl}${OAUTH_AUTHORIZE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        approved: true,
        client_id: clientId,
        redirect_uri: redirectUri,
        scopes: ['listings:read', 'market:read'],
        state: 'state_abcdef123456',
        code_challenge: challenge,
        code_challenge_method: 'S256',
      }),
    });
    const body = (await res.json()) as Record<string, unknown>;
    return { status: res.status, body };
  }

  it('serves RFC 9728 Protected Resource Metadata', async () => {
    const res = await fetch(`${baseUrl}${OAUTH_PROTECTED_RESOURCE_PATH}`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      resource: string;
      authorization_servers: string[];
      bearer_methods_supported: string[];
      scopes_supported: string[];
    };
    expect(body.resource).toBe(`${PUBLIC_BASE}/mcp`);
    expect(body.authorization_servers).toEqual([PUBLIC_BASE]);
    expect(body.bearer_methods_supported).toEqual(['header']);
    expect(body.scopes_supported).toContain('listings:read');
    expect(body.scopes_supported).toContain('listings:write');
  });

  it('serves RFC 8414 Authorization Server Metadata with S256 only', async () => {
    const res = await fetch(`${baseUrl}${OAUTH_AUTHORIZATION_SERVER_PATH}`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      issuer: string;
      authorization_endpoint: string;
      token_endpoint: string;
      registration_endpoint: string;
      revocation_endpoint: string;
      code_challenge_methods_supported: string[];
      response_types_supported: string[];
      grant_types_supported: string[];
    };
    expect(body.issuer).toBe(PUBLIC_BASE);
    expect(body.authorization_endpoint).toBe(`${PUBLIC_BASE}${OAUTH_AUTHORIZE_PATH}`);
    expect(body.token_endpoint).toBe(`${PUBLIC_BASE}${OAUTH_TOKEN_PATH}`);
    expect(body.registration_endpoint).toBe(`${PUBLIC_BASE}${OAUTH_REGISTER_PATH}`);
    expect(body.revocation_endpoint).toBe(`${PUBLIC_BASE}${OAUTH_REVOKE_PATH}`);
    expect(body.code_challenge_methods_supported).toEqual(['S256']);
    expect(body.response_types_supported).toEqual(['code']);
    expect(body.grant_types_supported).toEqual(['authorization_code', 'refresh_token']);
  });

  it('enforces DCR redirect_uri allowlist (https or strict loopback http only)', async () => {
    // Valid HTTPS & loopback HTTP
    const okHttps = await registerClient(['https://claude.ai/api/mcp/auth_callback']);
    expect(okHttps.status).toBe(201);
    expect(typeof okHttps.body.client_id).toBe('string');

    const okLoopback = await registerClient(['http://127.0.0.1:8787/callback']);
    expect(okLoopback.status).toBe(201);

    const okLocalhost = await registerClient(['http://localhost:3333/callback']);
    expect(okLocalhost.status).toBe(201);

    // Forbidden redirect URIs
    const badUris = [
      'http://evil.example.com/callback',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'https://*.example.com/callback',
      'https://claude.ai/callback#fragment',
      'https://user:pass@claude.ai/callback',
    ];

    for (const uri of badUris) {
      const bad = await registerClient([uri]);
      expect(bad.status, `Expected 400 for redirect_uri: ${uri}`).toBe(400);
      expect(bad.body.error).toBe('invalid_request');
    }
  });

  it('rejects PKCE plain method with 400 on GET and POST /oauth/authorize', async () => {
    const redirectUri = 'http://127.0.0.1:9000/cb';
    const reg = await registerClient([redirectUri]);
    const clientId = reg.body.client_id as string;
    const { challenge } = makePkcePair();

    // GET with plain
    const getUrl = new URL(`${baseUrl}${OAUTH_AUTHORIZE_PATH}`);
    getUrl.searchParams.set('response_type', 'code');
    getUrl.searchParams.set('client_id', clientId);
    getUrl.searchParams.set('redirect_uri', redirectUri);
    getUrl.searchParams.set('scope', 'listings:read');
    getUrl.searchParams.set('state', 'state_12345678');
    getUrl.searchParams.set('code_challenge', challenge);
    getUrl.searchParams.set('code_challenge_method', 'plain');

    const getRes = await fetch(getUrl);
    expect(getRes.status).toBe(400);
    const getBody = (await getRes.json()) as { error: string; error_description: string };
    expect(getBody.error).toBe('invalid_request');
    expect(getBody.error_description).toMatch(/plain/i);

    // POST with plain
    const postRes = await fetch(`${baseUrl}${OAUTH_AUTHORIZE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        approved: true,
        client_id: clientId,
        redirect_uri: redirectUri,
        scopes: ['listings:read'],
        state: 'state_12345678',
        code_challenge: challenge,
        code_challenge_method: 'plain',
      }),
    });
    expect(postRes.status).toBe(400);
    const postBody = (await postRes.json()) as { error: string; error_description: string };
    expect(postBody.error).toBe('invalid_request');
    expect(postBody.error_description).toMatch(/plain/i);
  });

  it('completes PKCE S256 authorization code exchange and rejects wrong code_verifier', async () => {
    const redirectUri = 'https://claude.ai/api/mcp/auth_callback';
    const reg = await registerClient([redirectUri]);
    const clientId = reg.body.client_id as string;
    const { verifier, challenge } = makePkcePair();

    // GET authorize metadata
    const getUrl = new URL(`${baseUrl}${OAUTH_AUTHORIZE_PATH}`);
    getUrl.searchParams.set('response_type', 'code');
    getUrl.searchParams.set('client_id', clientId);
    getUrl.searchParams.set('redirect_uri', redirectUri);
    getUrl.searchParams.set('scope', 'listings:read market:read');
    getUrl.searchParams.set('state', 'state_98765432');
    getUrl.searchParams.set('code_challenge', challenge);
    getUrl.searchParams.set('code_challenge_method', 'S256');
    const getRes = await fetch(getUrl);
    expect(getRes.status).toBe(200);

    // POST authorize approved
    const authRes = await issueAuthCode(clientId, redirectUri, challenge);
    expect(authRes.status).toBe(200);
    const code = authRes.body.code as string;
    expect(code).toMatch(/^sx_ac_/);

    // Wrong verifier -> 400 invalid_grant
    const wrongVerifier = crypto.randomBytes(32).toString('base64url');
    const badTokenRes = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: wrongVerifier,
      }),
    });
    expect(badTokenRes.status).toBe(400);
    expect(((await badTokenRes.json()) as { error: string }).error).toBe('invalid_grant');

    // Valid verifier -> 200 with tokens
    const okTokenRes = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    });
    expect(okTokenRes.status).toBe(200);
    const tokens = (await okTokenRes.json()) as {
      access_token: string;
      token_type: string;
      expires_in: number;
      refresh_token: string;
      scope: string;
    };
    expect(tokens.token_type).toBe('Bearer');
    expect(tokens.access_token).toMatch(/^sx_oa_/);
    expect(tokens.refresh_token).toMatch(/^sx_rt_/);
    expect(tokens.scope).toBe('listings:read market:read');
  });

  it('detects authorization code replay and revokes all associated tokens', async () => {
    const redirectUri = 'http://127.0.0.1:9100/cb';
    const reg = await registerClient([redirectUri]);
    const clientId = reg.body.client_id as string;
    const { verifier, challenge } = makePkcePair();

    const authRes = await issueAuthCode(clientId, redirectUri, challenge);
    const code = authRes.body.code as string;

    const firstExchange = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    });
    expect(firstExchange.status).toBe(200);
    const firstTokens = (await firstExchange.json()) as {
      access_token: string;
      refresh_token: string;
    };

    // Replay consumed code
    const replayExchange = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    });
    expect(replayExchange.status).toBe(400);
    expect(((await replayExchange.json()) as { error: string }).error).toBe('invalid_grant');

    // Verify both access & refresh tokens issued from that code are revoked
    const accessHash = sha256Hex(firstTokens.access_token);
    const refreshHash = sha256Hex(firstTokens.refresh_token);
    const accessRecord = await oauthStore.findAccessTokenByHash(accessHash);
    const refreshRecord = await oauthStore.findRefreshTokenByHash(refreshHash);
    expect(accessRecord?.revokedAt).not.toBeNull();
    expect(refreshRecord?.revokedAt).not.toBeNull();
    expect(revokedHashesLog).toContain(accessHash);
  });

  it('rotates refresh tokens and revokes entire family on reuse detection', async () => {
    const redirectUri = 'http://127.0.0.1:9200/cb';
    const reg = await registerClient([redirectUri]);
    const clientId = reg.body.client_id as string;
    const { verifier, challenge } = makePkcePair();

    const authRes = await issueAuthCode(clientId, redirectUri, challenge);
    const code = authRes.body.code as string;

    // Initial exchange -> (AT1, RT1)
    const ex1 = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    });
    const t1 = (await ex1.json()) as { access_token: string; refresh_token: string };

    // Rotate RT1 -> (AT2, RT2)
    const ex2 = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: t1.refresh_token,
        client_id: clientId,
      }),
    });
    expect(ex2.status).toBe(200);
    const t2 = (await ex2.json()) as { access_token: string; refresh_token: string };
    expect(t2.refresh_token).not.toBe(t1.refresh_token);

    // Replay old RT1 -> must detect reuse and revoke entire family (AT1, AT2, RT2)
    const reuseRes = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        refresh_token: t1.refresh_token,
        client_id: clientId,
      }),
    });
    expect(reuseRes.status).toBe(400);
    expect(((await reuseRes.json()) as { error: string }).error).toBe('invalid_grant');

    const at1 = await oauthStore.findAccessTokenByHash(sha256Hex(t1.access_token));
    const at2 = await oauthStore.findAccessTokenByHash(sha256Hex(t2.access_token));
    const rt2 = await oauthStore.findRefreshTokenByHash(sha256Hex(t2.refresh_token));
    expect(at1?.revokedAt).not.toBeNull();
    expect(at2?.revokedAt).not.toBeNull();
    expect(rt2?.revokedAt).not.toBeNull();
    expect(revokedHashesLog).toContain(sha256Hex(t1.access_token));
    expect(revokedHashesLog).toContain(sha256Hex(t2.access_token));
  });

  it('revokes access tokens and entire token family on POST /oauth/revoke', async () => {
    const redirectUri = 'http://127.0.0.1:9300/cb';
    const reg = await registerClient([redirectUri]);
    const clientId = reg.body.client_id as string;
    const { verifier, challenge } = makePkcePair();

    const authRes = await issueAuthCode(clientId, redirectUri, challenge);
    const ex = await fetch(`${baseUrl}${OAUTH_TOKEN_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code: authRes.body.code as string,
        redirect_uri: redirectUri,
        client_id: clientId,
        code_verifier: verifier,
      }),
    });
    const tokens = (await ex.json()) as { access_token: string; refresh_token: string };

    // Revoke refresh token -> revokes whole family including access token
    const revRes = await fetch(`${baseUrl}${OAUTH_REVOKE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        token: tokens.refresh_token,
        token_type_hint: 'refresh_token',
        client_id: clientId,
      }),
    });
    expect(revRes.status).toBe(200);
    expect(await revRes.json()).toEqual({ revoked: true });

    const at = await oauthStore.findAccessTokenByHash(sha256Hex(tokens.access_token));
    const rt = await oauthStore.findRefreshTokenByHash(sha256Hex(tokens.refresh_token));
    expect(at?.revokedAt).not.toBeNull();
    expect(rt?.revokedAt).not.toBeNull();
    expect(revokedHashesLog).toContain(sha256Hex(tokens.access_token));

    // Revoking an unknown token returns 200 { revoked: false } per RFC 7009
    const unknownRev = await fetch(`${baseUrl}${OAUTH_REVOKE_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'sx_oa_nonexistent_token_value' }),
    });
    expect(unknownRev.status).toBe(200);
    expect(await unknownRev.json()).toEqual({ revoked: false });
  });
});
