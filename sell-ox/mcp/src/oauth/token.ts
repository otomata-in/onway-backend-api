import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  OAuthTokenRequestSchema,
  type OAuthTokenResponse,
} from '@sellox/contracts';
import { parseScopeString } from './dcr.js';
import {
  OAUTH_ACCESS_TOKEN_TTL_SEC,
  OAUTH_REFRESH_TOKEN_TTL_SEC,
  type OAuthClientRecord,
  type OAuthStore,
  readOAuthRequestBody,
  sendOAuthError,
  sendOAuthJson,
  sha256Base64Url,
  sha256Hex,
  timingSafeEqualStrings,
} from './store.js';

export const OAUTH_TOKEN_PATH = '/oauth/token' as const;

export interface HandleTokenOptions {
  readonly store: OAuthStore;
  readonly now?: () => Date;
  readonly accessTokenTtlSec?: number;
  readonly refreshTokenTtlSec?: number;
  readonly onTokensRevoked?: (revokedAccessTokenHashes: readonly string[]) => Promise<void>;
  readonly extraHeaders?: Readonly<Record<string, string>>;
}

function extractBasicAuthSecret(req: IncomingMessage): {
  readonly clientId?: string;
  readonly clientSecret?: string;
} {
  const header = req.headers.authorization;
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw || !raw.toLowerCase().startsWith('basic ')) {
    return {};
  }
  try {
    const decoded = Buffer.from(raw.slice(6).trim(), 'base64').toString('utf8');
    const colonIdx = decoded.indexOf(':');
    if (colonIdx === -1) {
      return {};
    }
    return {
      clientId: decodeURIComponent(decoded.slice(0, colonIdx)),
      clientSecret: decodeURIComponent(decoded.slice(colonIdx + 1)),
    };
  } catch {
    return {};
  }
}

function verifyClientSecret(
  client: OAuthClientRecord,
  providedSecret: string | undefined,
): boolean {
  if (client.tokenEndpointAuthMethod === 'none') {
    return true;
  }
  if (!client.clientSecretHash || !providedSecret) {
    return false;
  }
  return timingSafeEqualStrings(sha256Hex(providedSecret), client.clientSecretHash);
}

function generateAccessToken(): {
  readonly rawToken: string;
  readonly tokenPrefix: string;
  readonly tokenHash: string;
} {
  const shortId = crypto.randomBytes(4).toString('hex');
  const secret = crypto.randomBytes(32).toString('base64url');
  const rawToken = `sx_oa_${shortId}_${secret}`;
  return {
    rawToken,
    tokenPrefix: `sx_oa_${shortId}`,
    tokenHash: sha256Hex(rawToken),
  };
}

function generateRefreshToken(): {
  readonly rawToken: string;
  readonly tokenHash: string;
} {
  const secret = crypto.randomBytes(32).toString('base64url');
  const rawToken = `sx_rt_${secret}`;
  return {
    rawToken,
    tokenHash: sha256Hex(rawToken),
  };
}

/**
 * Handles `POST /oauth/token` supporting:
 * - `authorization_code` with mandatory PKCE `S256` verification and replay revocation.
 * - `refresh_token` with rotation and **family reuse revocation**.
 */
export async function handleOAuthToken(
  req: IncomingMessage,
  res: ServerResponse,
  options: HandleTokenOptions,
): Promise<void> {
  const extraHeaders = options.extraHeaders ?? {};
  const now = options.now ? options.now() : new Date();
  const accessTokenTtlSec = options.accessTokenTtlSec ?? OAUTH_ACCESS_TOKEN_TTL_SEC;
  const refreshTokenTtlSec = options.refreshTokenTtlSec ?? OAUTH_REFRESH_TOKEN_TTL_SEC;

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await readOAuthRequestBody(req);
  } catch (err) {
    sendOAuthError(
      res,
      400,
      'invalid_request',
      err instanceof Error ? err.message : 'Invalid token request body',
      extraHeaders,
    );
    return;
  }

  const basic = extractBasicAuthSecret(req);
  const candidateBody: Record<string, unknown> = {
    ...rawBody,
    ...(rawBody.client_id === undefined && basic.clientId !== undefined
      ? { client_id: basic.clientId }
      : {}),
    ...(rawBody.client_secret === undefined && basic.clientSecret !== undefined
      ? { client_secret: basic.clientSecret }
      : {}),
  };

  const parsed = OAuthTokenRequestSchema.safeParse(candidateBody);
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
    sendOAuthError(res, 401, 'invalid_client', 'Unknown or revoked client_id', extraHeaders);
    return;
  }

  if (!verifyClientSecret(client, reqData.client_secret)) {
    sendOAuthError(res, 401, 'invalid_client', 'Invalid client_secret', extraHeaders);
    return;
  }

  if (reqData.grant_type === 'authorization_code') {
    const codeHash = sha256Hex(reqData.code);
    const codeRecord = await options.store.findAuthCodeByHash(codeHash);

    if (!codeRecord) {
      sendOAuthError(res, 400, 'invalid_grant', 'Invalid authorization code', extraHeaders);
      return;
    }

    // SECURITY INVARIANT: Replaying a consumed authorization code revokes ALL tokens issued from it!
    if (codeRecord.consumedAt !== null) {
      const revoked = await options.store.revokeBySourceCodeHash(codeHash, now);
      if (options.onTokensRevoked && revoked.accessRevoked.length > 0) {
        await options.onTokensRevoked(revoked.accessRevoked);
      }
      sendOAuthError(
        res,
        400,
        'invalid_grant',
        'Authorization code has already been used; all associated tokens have been revoked',
        extraHeaders,
      );
      return;
    }

    if (codeRecord.expiresAt.getTime() <= now.getTime()) {
      sendOAuthError(res, 400, 'invalid_grant', 'Authorization code has expired', extraHeaders);
      return;
    }

    if (codeRecord.clientId !== client.clientId) {
      sendOAuthError(
        res,
        400,
        'invalid_grant',
        'Authorization code was not issued to this client_id',
        extraHeaders,
      );
      return;
    }

    if (codeRecord.redirectUri !== reqData.redirect_uri) {
      sendOAuthError(
        res,
        400,
        'invalid_grant',
        'redirect_uri does not match the authorization request',
        extraHeaders,
      );
      return;
    }

    // Verify PKCE S256: base64url(sha256(code_verifier)) === code_challenge
    const computedChallenge = sha256Base64Url(reqData.code_verifier);
    if (!timingSafeEqualStrings(computedChallenge, codeRecord.codeChallenge)) {
      sendOAuthError(res, 400, 'invalid_grant', 'Invalid PKCE code_verifier', extraHeaders);
      return;
    }

    const familyId = crypto.randomUUID();
    const access = generateAccessToken();
    const refresh = generateRefreshToken();

    const marked = await options.store.markAuthCodeConsumed(
      codeHash,
      now,
      familyId,
      access.tokenHash,
    );
    if (!marked) {
      // Concurrent replay race: revoke any tokens issued from this code
      const revoked = await options.store.revokeBySourceCodeHash(codeHash, now);
      if (options.onTokensRevoked && revoked.accessRevoked.length > 0) {
        await options.onTokensRevoked(revoked.accessRevoked);
      }
      sendOAuthError(
        res,
        400,
        'invalid_grant',
        'Authorization code has already been used; all associated tokens have been revoked',
        extraHeaders,
      );
      return;
    }

    await options.store.saveAccessToken({
      id: crypto.randomUUID(),
      tokenHash: access.tokenHash,
      tokenPrefix: access.tokenPrefix,
      clientId: client.clientId,
      clientDbId: client.id,
      userId: codeRecord.userId,
      scopes: codeRecord.scopes,
      familyId,
      sourceCodeHash: codeHash,
      expiresAt: new Date(now.getTime() + accessTokenTtlSec * 1000),
      revokedAt: null,
      createdAt: now,
    });

    await options.store.saveRefreshToken({
      id: crypto.randomUUID(),
      familyId,
      tokenHash: refresh.tokenHash,
      clientId: client.clientId,
      clientDbId: client.id,
      userId: codeRecord.userId,
      scopes: codeRecord.scopes,
      sourceCodeHash: codeHash,
      expiresAt: new Date(now.getTime() + refreshTokenTtlSec * 1000),
      revokedAt: null,
      createdAt: now,
    });

    const response: OAuthTokenResponse = {
      access_token: access.rawToken,
      token_type: 'Bearer',
      expires_in: accessTokenTtlSec,
      refresh_token: refresh.rawToken,
      scope: codeRecord.scopes.join(' '),
    };

    sendOAuthJson(res, 200, response, extraHeaders);
    return;
  }

  // grant_type === 'refresh_token'
  const rtHash = sha256Hex(reqData.refresh_token);
  const rtRecord = await options.store.findRefreshTokenByHash(rtHash);

  if (!rtRecord) {
    sendOAuthError(res, 400, 'invalid_grant', 'Invalid refresh token', extraHeaders);
    return;
  }

  if (rtRecord.clientId !== client.clientId) {
    sendOAuthError(
      res,
      400,
      'invalid_grant',
      'Refresh token was not issued to this client_id',
      extraHeaders,
    );
    return;
  }

  // SECURITY INVARIANT: Replaying a revoked/rotated refresh token revokes the ENTIRE token family!
  if (rtRecord.revokedAt !== null) {
    const revoked = await options.store.revokeFamily(rtRecord.familyId, now);
    if (options.onTokensRevoked && revoked.accessRevoked.length > 0) {
      await options.onTokensRevoked(revoked.accessRevoked);
    }
    sendOAuthError(
      res,
      400,
      'invalid_grant',
      'Refresh token reuse detected; entire token family has been revoked',
      extraHeaders,
    );
    return;
  }

  if (rtRecord.expiresAt.getTime() <= now.getTime()) {
    sendOAuthError(res, 400, 'invalid_grant', 'Refresh token has expired', extraHeaders);
    return;
  }

  let effectiveScopes = rtRecord.scopes;
  if (reqData.scope !== undefined) {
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
    const escalation = requestedScopes.filter((s) => !rtRecord.scopes.includes(s));
    if (escalation.length > 0) {
      sendOAuthError(
        res,
        400,
        'invalid_scope',
        `Cannot escalate scope(s) during refresh: ${escalation.join(', ')}`,
        extraHeaders,
      );
      return;
    }
    effectiveScopes = requestedScopes;
  }

  // Rotate refresh token within the same familyId
  await options.store.revokeRefreshToken(rtHash, now);

  const nextAccess = generateAccessToken();
  const nextRefresh = generateRefreshToken();

  await options.store.saveAccessToken({
    id: crypto.randomUUID(),
    tokenHash: nextAccess.tokenHash,
    tokenPrefix: nextAccess.tokenPrefix,
    clientId: client.clientId,
    clientDbId: client.id,
    userId: rtRecord.userId,
    scopes: effectiveScopes,
    familyId: rtRecord.familyId,
    sourceCodeHash: rtRecord.sourceCodeHash,
    expiresAt: new Date(now.getTime() + accessTokenTtlSec * 1000),
    revokedAt: null,
    createdAt: now,
  });

  await options.store.saveRefreshToken({
    id: crypto.randomUUID(),
    familyId: rtRecord.familyId,
    tokenHash: nextRefresh.tokenHash,
    clientId: client.clientId,
    clientDbId: client.id,
    userId: rtRecord.userId,
    scopes: effectiveScopes,
    sourceCodeHash: rtRecord.sourceCodeHash,
    expiresAt: new Date(now.getTime() + refreshTokenTtlSec * 1000),
    revokedAt: null,
    createdAt: now,
  });

  const response: OAuthTokenResponse = {
    access_token: nextAccess.rawToken,
    token_type: 'Bearer',
    expires_in: accessTokenTtlSec,
    refresh_token: nextRefresh.rawToken,
    scope: effectiveScopes.join(' '),
  };

  sendOAuthJson(res, 200, response, extraHeaders);
}
