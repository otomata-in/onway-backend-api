import type { IncomingMessage, ServerResponse } from 'node:http';
import type { McpScope } from '@sellox/contracts/core';
import { evictPatAuthCache } from '../auth/patAuth.js';
import type { McpRedisLike } from '../ratelimit/quotaLua.js';
import { OAUTH_AUTHORIZE_PATH, handleOAuthAuthorize } from './authorize.js';
import { OAUTH_REGISTER_PATH, handleOAuthDcr } from './dcr.js';
import {
  OAUTH_AUTHORIZATION_SERVER_PATH,
  OAUTH_PROTECTED_RESOURCE_PATH,
  handleAuthorizationServerMetadata,
  handleProtectedResourceMetadata,
} from './metadata.js';
import { OAUTH_REVOKE_PATH, handleOAuthRevoke } from './revoke.js';
import { InMemoryOAuthStore, type OAuthStore, sendOAuthError } from './store.js';
import { OAUTH_TOKEN_PATH, handleOAuthToken } from './token.js';

export * from './store.js';
export * from './metadata.js';
export * from './dcr.js';
export * from './authorize.js';
export * from './token.js';
export * from './revoke.js';

export interface OAuthRouterOptions {
  readonly mcpPublicBaseUrl: string;
  readonly issuer?: string;
  readonly scopesSupported?: readonly McpScope[];
  readonly store?: OAuthStore;
  readonly redis?: McpRedisLike;
  readonly now?: () => Date;
  readonly accessTokenTtlSec?: number;
  readonly refreshTokenTtlSec?: number;
  readonly codeTtlSec?: number;
  readonly resolveUserId?: (
    req: IncomingMessage,
    body: Record<string, unknown>,
  ) => Promise<string | null>;
  readonly onTokensRevoked?: (revokedAccessTokenHashes: readonly string[]) => Promise<void>;
}

export interface OAuthRouter {
  readonly store: OAuthStore;
  /**
   * Attempts to handle an OAuth 2.1 HTTP route.
   * Returns `true` if the pathname matched an OAuth route and a response was written.
   */
  handleRequest(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean>;
}

/**
 * Clean HTTP handler router mounting RFC 9728 / RFC 8414 metadata, DCR (`/oauth/register`),
 * mandatory PKCE `S256` authorization (`/oauth/authorize`), token exchange/rotation (`/oauth/token`),
 * and revocation (`/oauth/revoke`) onto `@sellox/mcp`'s native `node:http` server.
 */
export function createOAuthRouter(options: OAuthRouterOptions): OAuthRouter {
  const store = options.store ?? new InMemoryOAuthStore();
  const metadataOptions = {
    mcpPublicBaseUrl: options.mcpPublicBaseUrl,
    ...(options.issuer !== undefined ? { issuer: options.issuer } : {}),
    ...(options.scopesSupported !== undefined ? { scopesSupported: options.scopesSupported } : {}),
  };

  const onTokensRevoked = async (hashes: readonly string[]): Promise<void> => {
    if (options.redis && hashes.length > 0) {
      await Promise.all(hashes.map((h) => evictPatAuthCache(options.redis!, h)));
    }
    if (options.onTokensRevoked) {
      await options.onTokensRevoked(hashes);
    }
  };

  const handleRequest = async (
    req: IncomingMessage,
    res: ServerResponse,
    pathname: string,
  ): Promise<boolean> => {
    const method = (req.method ?? 'GET').toUpperCase();

    const isKnownPath =
      pathname === OAUTH_PROTECTED_RESOURCE_PATH ||
      pathname === OAUTH_AUTHORIZATION_SERVER_PATH ||
      pathname === OAUTH_REGISTER_PATH ||
      pathname === OAUTH_AUTHORIZE_PATH ||
      pathname === OAUTH_TOKEN_PATH ||
      pathname === OAUTH_REVOKE_PATH;

    if (!isKnownPath) {
      return false;
    }

    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept, X-Request-Id',
      });
      res.end();
      return true;
    }

    if (pathname === OAUTH_PROTECTED_RESOURCE_PATH) {
      if (method !== 'GET') {
        sendOAuthError(res, 405, 'invalid_request', 'Method not allowed', {
          Allow: 'GET, OPTIONS',
        });
        return true;
      }
      handleProtectedResourceMetadata(res, metadataOptions);
      return true;
    }

    if (pathname === OAUTH_AUTHORIZATION_SERVER_PATH) {
      if (method !== 'GET') {
        sendOAuthError(res, 405, 'invalid_request', 'Method not allowed', {
          Allow: 'GET, OPTIONS',
        });
        return true;
      }
      handleAuthorizationServerMetadata(res, metadataOptions);
      return true;
    }

    if (pathname === OAUTH_REGISTER_PATH) {
      if (method !== 'POST') {
        sendOAuthError(res, 405, 'invalid_request', 'Method not allowed', {
          Allow: 'POST, OPTIONS',
        });
        return true;
      }
      await handleOAuthDcr(req, res, {
        store,
        ...(options.now !== undefined ? { now: options.now } : {}),
      });
      return true;
    }

    if (pathname === OAUTH_AUTHORIZE_PATH) {
      await handleOAuthAuthorize(req, res, {
        store,
        ...(options.now !== undefined ? { now: options.now } : {}),
        ...(options.codeTtlSec !== undefined ? { codeTtlSec: options.codeTtlSec } : {}),
        ...(options.resolveUserId !== undefined ? { resolveUserId: options.resolveUserId } : {}),
      });
      return true;
    }

    if (pathname === OAUTH_TOKEN_PATH) {
      if (method !== 'POST') {
        sendOAuthError(res, 405, 'invalid_request', 'Method not allowed', {
          Allow: 'POST, OPTIONS',
        });
        return true;
      }
      await handleOAuthToken(req, res, {
        store,
        onTokensRevoked,
        ...(options.now !== undefined ? { now: options.now } : {}),
        ...(options.accessTokenTtlSec !== undefined
          ? { accessTokenTtlSec: options.accessTokenTtlSec }
          : {}),
        ...(options.refreshTokenTtlSec !== undefined
          ? { refreshTokenTtlSec: options.refreshTokenTtlSec }
          : {}),
      });
      return true;
    }

    if (pathname === OAUTH_REVOKE_PATH) {
      if (method !== 'POST') {
        sendOAuthError(res, 405, 'invalid_request', 'Method not allowed', {
          Allow: 'POST, OPTIONS',
        });
        return true;
      }
      await handleOAuthRevoke(req, res, {
        store,
        onTokensRevoked,
        ...(options.now !== undefined ? { now: options.now } : {}),
      });
      return true;
    }

    return false;
  };

  return { store, handleRequest };
}
