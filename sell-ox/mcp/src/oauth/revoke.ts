import type { IncomingMessage, ServerResponse } from 'node:http';
import { OAuthRevokeRequestSchema, type OAuthRevokeResponse } from '@sellox/contracts';
import {
  type OAuthStore,
  readOAuthRequestBody,
  sendOAuthError,
  sendOAuthJson,
  sha256Hex,
} from './store.js';

export const OAUTH_REVOKE_PATH = '/oauth/revoke' as const;

export interface HandleRevokeOptions {
  readonly store: OAuthStore;
  readonly now?: () => Date;
  readonly onTokensRevoked?: (revokedAccessTokenHashes: readonly string[]) => Promise<void>;
  readonly extraHeaders?: Readonly<Record<string, string>>;
}

/**
 * Handles RFC 7009 token revocation (`POST /oauth/revoke`).
 * Revoking a refresh token revokes its entire token family (all access + refresh tokens).
 */
export async function handleOAuthRevoke(
  req: IncomingMessage,
  res: ServerResponse,
  options: HandleRevokeOptions,
): Promise<void> {
  const extraHeaders = options.extraHeaders ?? {};
  const now = options.now ? options.now() : new Date();

  let rawBody: Record<string, unknown>;
  try {
    rawBody = await readOAuthRequestBody(req);
  } catch (err) {
    sendOAuthError(
      res,
      400,
      'invalid_request',
      err instanceof Error ? err.message : 'Invalid revocation request body',
      extraHeaders,
    );
    return;
  }

  const parsed = OAuthRevokeRequestSchema.safeParse(rawBody);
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

  const { token, token_type_hint: hint, client_id: clientId } = parsed.data;
  const tokenHash = sha256Hex(token);
  const revokedAccessHashes: string[] = [];
  let revokedAny = false;

  const tryRevokeAccess = async (): Promise<void> => {
    const access = await options.store.findAccessTokenByHash(tokenHash);
    if (!access) {
      return;
    }
    if (clientId && access.clientId !== clientId) {
      return;
    }
    const ok = await options.store.revokeAccessToken(tokenHash, now);
    if (ok) {
      revokedAny = true;
      revokedAccessHashes.push(tokenHash);
    }
  };

  const tryRevokeRefresh = async (): Promise<void> => {
    const rt = await options.store.findRefreshTokenByHash(tokenHash);
    if (!rt) {
      return;
    }
    if (clientId && rt.clientId !== clientId) {
      return;
    }
    const familyRevoked = await options.store.revokeFamily(rt.familyId, now);
    if (familyRevoked.refreshRevoked > 0 || familyRevoked.accessRevoked.length > 0) {
      revokedAny = true;
      revokedAccessHashes.push(...familyRevoked.accessRevoked);
    } else {
      revokedAny = await options.store.revokeRefreshToken(tokenHash, now);
    }
  };

  if (hint === 'access_token') {
    await tryRevokeAccess();
    if (!revokedAny) {
      await tryRevokeRefresh();
    }
  } else if (hint === 'refresh_token') {
    await tryRevokeRefresh();
    if (!revokedAny) {
      await tryRevokeAccess();
    }
  } else {
    await tryRevokeAccess();
    if (!revokedAny) {
      await tryRevokeRefresh();
    }
  }

  if (options.onTokensRevoked && revokedAccessHashes.length > 0) {
    await options.onTokensRevoked(revokedAccessHashes);
  }

  const response: OAuthRevokeResponse = {
    revoked: revokedAny,
  };
  sendOAuthJson(res, 200, response, extraHeaders);
}
