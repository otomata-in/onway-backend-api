import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  OAuthAuthorizeDecisionRequestSchema,
  OAuthAuthorizeRequestSchema,
  type OAuthAuthorizeResponse,
} from '@sellox/contracts';
import { parseScopeString } from './dcr.js';
import {
  OAUTH_AUTHORIZATION_CODE_TTL_SEC,
  type OAuthStore,
  readOAuthRequestBody,
  sendOAuthError,
  sendOAuthJson,
  sha256Hex,
} from './store.js';

export const OAUTH_AUTHORIZE_PATH = '/oauth/authorize' as const;

export interface HandleAuthorizeOptions {
  readonly store: OAuthStore;
  readonly now?: () => Date;
  readonly codeTtlSec?: number;
  readonly extraHeaders?: Readonly<Record<string, string>>;
  /**
   * Resolves the authenticated user ID for `POST /oauth/authorize` consent decisions.
   * Defaults to reading `x-sellox-user-id` header or `user_id` body field ONLY when explicitly
   * provided by an upstream auth proxy; production deployments must inject a verified session resolver.
   */
  readonly resolveUserId?: (
    req: IncomingMessage,
    body: Record<string, unknown>,
  ) => Promise<string | null>;
}

function buildRedirectUrlWithParams(
  redirectUri: string,
  params: Readonly<Record<string, string>>,
): string {
  const target = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) {
    target.searchParams.set(k, v);
  }
  return target.toString();
}

/**
 * Validates that PKCE `code_challenge_method` is strictly `S256` and `code_challenge` is present.
 * Explicitly rejects `plain` and missing challenge params with a clear message.
 */
function assertPkceS256(
  method: unknown,
  challenge: unknown,
): { readonly ok: true } | { readonly ok: false; readonly message: string } {
  if (typeof method === 'string' && method.toLowerCase() === 'plain') {
    return {
      ok: false,
      message: 'PKCE code_challenge_method "plain" is strictly forbidden; only "S256" is allowed',
    };
  }
  if (method !== 'S256') {
    return {
      ok: false,
      message: 'PKCE code_challenge_method="S256" is required',
    };
  }
  if (typeof challenge !== 'string' || challenge.trim().length === 0) {
    return {
      ok: false,
      message: 'PKCE code_challenge is required',
    };
  }
  return { ok: true };
}

/**
 * Handles `GET /oauth/authorize` (validates request & returns consent challenge metadata)
 * and `POST /oauth/authorize` (processes consent decision & issues single-use S256 auth code).
 */
export async function handleOAuthAuthorize(
  req: IncomingMessage,
  res: ServerResponse,
  options: HandleAuthorizeOptions,
): Promise<void> {
  const method = (req.method ?? 'GET').toUpperCase();
  const extraHeaders = options.extraHeaders ?? {};
  const now = options.now ? options.now() : new Date();
  const codeTtlSec = options.codeTtlSec ?? OAUTH_AUTHORIZATION_CODE_TTL_SEC;

  if (method === 'GET') {
    const url = new URL(req.url ?? OAUTH_AUTHORIZE_PATH, 'http://localhost');
    const rawParams: Record<string, string> = {};
    for (const [k, v] of url.searchParams.entries()) {
      rawParams[k] = v;
    }

    const pkceCheck = assertPkceS256(
      rawParams.code_challenge_method,
      rawParams.code_challenge,
    );
    if (!pkceCheck.ok) {
      sendOAuthError(res, 400, 'invalid_request', pkceCheck.message, extraHeaders);
      return;
    }

    const parsed = OAuthAuthorizeRequestSchema.safeParse(rawParams);
    if (!parsed.success) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        extraHeaders,
      );
      return;
    }

    const reqData = parsed.data;
    const client = await options.store.findClientByPublicId(reqData.client_id);
    if (!client || client.revokedAt !== null) {
      sendOAuthError(res, 400, 'invalid_client', 'Unknown or revoked client_id', extraHeaders);
      return;
    }

    if (!client.redirectUris.includes(reqData.redirect_uri)) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        'redirect_uri does not match any registered client redirect_uri',
        extraHeaders,
      );
      return;
    }

    const requestedScopes = parseScopeString(reqData.scope);
    if (!requestedScopes) {
      sendOAuthError(
        res,
        400,
        'invalid_scope',
        'Requested scope contains an unrecognized MCP scope',
        extraHeaders,
      );
      return;
    }

    const disallowed = requestedScopes.filter((s) => !client.allowedScopes.includes(s));
    if (disallowed.length > 0) {
      sendOAuthError(
        res,
        400,
        'invalid_scope',
        `Client is not permitted to request scope(s): ${disallowed.join(', ')}`,
        extraHeaders,
      );
      return;
    }

    sendOAuthJson(
      res,
      200,
      {
        client_id: client.clientId,
        client_name: client.name,
        redirect_uri: reqData.redirect_uri,
        scopes: requestedScopes,
        state: reqData.state,
        code_challenge: reqData.code_challenge,
        code_challenge_method: 'S256',
      },
      extraHeaders,
    );
    return;
  }

  if (method === 'POST') {
    let rawBody: Record<string, unknown>;
    try {
      rawBody = await readOAuthRequestBody(req);
    } catch (err) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        err instanceof Error ? err.message : 'Invalid authorization decision body',
        extraHeaders,
      );
      return;
    }

    const pkceCheck = assertPkceS256(
      rawBody.code_challenge_method,
      rawBody.code_challenge,
    );
    if (!pkceCheck.ok) {
      sendOAuthError(res, 400, 'invalid_request', pkceCheck.message, extraHeaders);
      return;
    }

    const parsed = OAuthAuthorizeDecisionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        extraHeaders,
      );
      return;
    }

    const decision = parsed.data;
    const client = await options.store.findClientByPublicId(decision.client_id);
    if (!client || client.revokedAt !== null) {
      sendOAuthError(res, 400, 'invalid_client', 'Unknown or revoked client_id', extraHeaders);
      return;
    }

    if (!client.redirectUris.includes(decision.redirect_uri)) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        'redirect_uri does not match any registered client redirect_uri',
        extraHeaders,
      );
      return;
    }

    if (!decision.approved) {
      const response: OAuthAuthorizeResponse = {
        redirectUrl: buildRedirectUrlWithParams(decision.redirect_uri, {
          error: 'access_denied',
          state: decision.state,
        }),
        state: decision.state,
        error: 'access_denied',
      };
      sendOAuthJson(res, 200, response, extraHeaders);
      return;
    }

    const disallowed = decision.scopes.filter((s) => !client.allowedScopes.includes(s));
    if (disallowed.length > 0) {
      sendOAuthError(
        res,
        400,
        'invalid_scope',
        `Client is not permitted to request scope(s): ${disallowed.join(', ')}`,
        extraHeaders,
      );
      return;
    }

    let userId: string | null = null;
    if (options.resolveUserId) {
      userId = await options.resolveUserId(req, rawBody);
    } else {
      const headerUid = req.headers['x-sellox-user-id'];
      const rawHeaderUid = Array.isArray(headerUid) ? headerUid[0] : headerUid;
      if (typeof rawHeaderUid === 'string' && rawHeaderUid.trim().length > 0) {
        userId = rawHeaderUid.trim();
      } else if (typeof rawBody.user_id === 'string' && rawBody.user_id.trim().length > 0) {
        userId = rawBody.user_id.trim();
      }
    }

    if (!userId) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        'Authenticated user context is required to approve authorization',
        extraHeaders,
      );
      return;
    }

    await options.store.saveConsent({
      userId,
      clientId: client.clientId,
      grantedScopes: decision.scopes,
      revokedAt: null,
      updatedAt: now,
    });

    const rawCode = `sx_ac_${crypto.randomBytes(24).toString('base64url')}`;
    const codeHash = sha256Hex(rawCode);
    const expiresAt = new Date(now.getTime() + codeTtlSec * 1000);

    await options.store.saveAuthCode({
      id: crypto.randomUUID(),
      codeHash,
      clientId: client.clientId,
      clientDbId: client.id,
      userId,
      redirectUri: decision.redirect_uri,
      scopes: decision.scopes,
      codeChallenge: decision.code_challenge,
      codeChallengeMethod: 'S256',
      expiresAt,
      consumedAt: null,
      issuedFamilyId: null,
      issuedAccessTokenHashes: [],
      createdAt: now,
    });

    const response: OAuthAuthorizeResponse = {
      redirectUrl: buildRedirectUrlWithParams(decision.redirect_uri, {
        code: rawCode,
        state: decision.state,
      }),
      code: rawCode,
      state: decision.state,
    };

    sendOAuthJson(res, 200, response, extraHeaders);
    return;
  }

  sendOAuthError(
    res,
    405,
    'invalid_request',
    `HTTP method ${method} is not allowed on /oauth/authorize`,
    { ...extraHeaders, Allow: 'GET, POST, OPTIONS' },
  );
}
