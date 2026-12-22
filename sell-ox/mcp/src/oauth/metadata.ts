import type { ServerResponse } from 'node:http';
import { McpScopeSchema, type McpScope } from '@sellox/contracts/core';

export const OAUTH_PROTECTED_RESOURCE_PATH = '/.well-known/oauth-protected-resource' as const;
export const OAUTH_AUTHORIZATION_SERVER_PATH = '/.well-known/oauth-authorization-server' as const;

export const DEFAULT_OAUTH_SCOPES_SUPPORTED: readonly McpScope[] = Object.freeze(
  McpScopeSchema.options,
);

export interface OAuthMetadataOptions {
  /** Public base URL of the MCP server (e.g. `https://mcp.sell-ox.com`). */
  readonly mcpPublicBaseUrl: string;
  /** Authorization server issuer URL; defaults to `mcpPublicBaseUrl`. */
  readonly issuer?: string;
  readonly scopesSupported?: readonly McpScope[];
}

export interface ProtectedResourceMetadata {
  readonly resource: string;
  readonly authorization_servers: readonly string[];
  readonly bearer_methods_supported: readonly ['header'];
  readonly scopes_supported: readonly McpScope[];
}

export interface AuthorizationServerMetadata {
  readonly issuer: string;
  readonly authorization_endpoint: string;
  readonly token_endpoint: string;
  readonly registration_endpoint: string;
  readonly revocation_endpoint: string;
  readonly response_types_supported: readonly ['code'];
  readonly grant_types_supported: readonly ['authorization_code', 'refresh_token'];
  readonly code_challenge_methods_supported: readonly ['S256'];
  readonly token_endpoint_auth_methods_supported: readonly [
    'none',
    'client_secret_post',
    'client_secret_basic',
  ];
  readonly scopes_supported: readonly McpScope[];
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

/**
 * Builds RFC 9728 OAuth 2.0 Protected Resource Metadata document.
 */
export function buildProtectedResourceMetadata(
  options: OAuthMetadataOptions,
): ProtectedResourceMetadata {
  const baseUrl = normalizeBaseUrl(options.mcpPublicBaseUrl);
  const issuer = normalizeBaseUrl(options.issuer ?? baseUrl);
  return {
    resource: `${baseUrl}/mcp`,
    authorization_servers: [issuer],
    bearer_methods_supported: ['header'],
    scopes_supported: options.scopesSupported ?? DEFAULT_OAUTH_SCOPES_SUPPORTED,
  };
}

/**
 * Builds RFC 8414 OAuth 2.0 Authorization Server Metadata document.
 * Strictly advertises `code_challenge_methods_supported: ['S256']`.
 */
export function buildAuthorizationServerMetadata(
  options: OAuthMetadataOptions,
): AuthorizationServerMetadata {
  const baseUrl = normalizeBaseUrl(options.mcpPublicBaseUrl);
  const issuer = normalizeBaseUrl(options.issuer ?? baseUrl);
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/oauth/token`,
    registration_endpoint: `${issuer}/oauth/register`,
    revocation_endpoint: `${issuer}/oauth/revoke`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: [
      'none',
      'client_secret_post',
      'client_secret_basic',
    ],
    scopes_supported: options.scopesSupported ?? DEFAULT_OAUTH_SCOPES_SUPPORTED,
  };
}

export function handleProtectedResourceMetadata(
  res: ServerResponse,
  options: OAuthMetadataOptions,
  extraHeaders: Readonly<Record<string, string>> = {},
): void {
  const payload = JSON.stringify(buildProtectedResourceMetadata(options));
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload)),
    'Cache-Control': 'public, max-age=300',
    ...extraHeaders,
  });
  res.end(payload);
}

export function handleAuthorizationServerMetadata(
  res: ServerResponse,
  options: OAuthMetadataOptions,
  extraHeaders: Readonly<Record<string, string>> = {},
): void {
  const payload = JSON.stringify(buildAuthorizationServerMetadata(options));
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload)),
    'Cache-Control': 'public, max-age=300',
    ...extraHeaders,
  });
  res.end(payload);
}
