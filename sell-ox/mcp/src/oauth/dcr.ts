import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  OAuthDcrRequestSchema,
  type OAuthDcrResponse,
  McpScopeSchema,
  type McpScope,
} from '@sellox/contracts';
import {
  type OAuthStore,
  readOAuthRequestBody,
  sendOAuthError,
  sendOAuthJson,
  sha256Hex,
} from './store.js';

export const OAUTH_REGISTER_PATH = '/oauth/register' as const;

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const FORBIDDEN_REDIRECT_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:', 'file:', 'blob:']);

/**
 * Validates an OAuth 2.1 `redirect_uri` for Dynamic Client Registration:
 * - Rejects `javascript:`, `data:`, `file:`, `vbscript:`, `blob:` and any non-http(s) scheme.
 * - Rejects embedded credentials (`user:pass@host`) and URL fragments (`#...`).
 * - Rejects wildcards (`*`) in hostnames.
 * - Allows `https:` for non-loopback hosts.
 * - Allows `http:` ONLY for strict loopback hosts (`127.0.0.1`, `localhost`, `[::1]`).
 */
export function validateRedirectUri(rawUri: string): {
  readonly valid: boolean;
  readonly reason?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUri);
  } catch {
    return { valid: false, reason: `Malformed redirect_uri: "${rawUri}"` };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (FORBIDDEN_REDIRECT_PROTOCOLS.has(protocol)) {
    return { valid: false, reason: `Forbidden redirect_uri scheme "${protocol}"` };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'redirect_uri must not contain embedded credentials' };
  }

  if (parsed.hash) {
    return { valid: false, reason: 'redirect_uri must not contain a fragment identifier' };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname.includes('*')) {
    return { valid: false, reason: 'redirect_uri must use an explicit, non-wildcard host' };
  }

  if (protocol === 'https:') {
    return { valid: true };
  }

  if (protocol === 'http:') {
    if (LOOPBACK_HOSTS.has(hostname)) {
      return { valid: true };
    }
    return {
      valid: false,
      reason: 'Plain HTTP redirect_uri is only permitted for loopback hosts (127.0.0.1, localhost, [::1])',
    };
  }

  return {
    valid: false,
    reason: `Unsupported redirect_uri scheme "${protocol}"; only https: or loopback http: is allowed`,
  };
}

export function parseScopeString(rawScope: string | undefined): readonly McpScope[] | null {
  if (!rawScope || rawScope.trim().length === 0) {
    return ['listings:read', 'market:read'];
  }
  const tokens = rawScope
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (tokens.length === 0) {
    return ['listings:read', 'market:read'];
  }
  const valid = new Set<McpScope>();
  for (const token of tokens) {
    const parsed = McpScopeSchema.safeParse(token);
    if (!parsed.success) {
      return null;
    }
    valid.add(parsed.data);
  }
  return Array.from(valid);
}

export interface HandleDcrOptions {
  readonly store: OAuthStore;
  readonly now?: () => Date;
  readonly extraHeaders?: Readonly<Record<string, string>>;
}

/**
 * Handles RFC 7591 Dynamic Client Registration (`POST /oauth/register`).
 */
export async function handleOAuthDcr(
  req: IncomingMessage,
  res: ServerResponse,
  options: HandleDcrOptions,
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
      err instanceof Error ? err.message : 'Invalid registration request body',
      extraHeaders,
    );
    return;
  }

  const parsed = OAuthDcrRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    // Check if failure is due to dangerous non-URL redirect schemes like javascript:/data:
    const message = parsed.error.issues
      .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('; ');
    sendOAuthError(res, 400, 'invalid_request', message, extraHeaders);
    return;
  }

  const data = parsed.data;
  const uniqueRedirects = Array.from(new Set(data.redirect_uris));
  for (const uri of uniqueRedirects) {
    const check = validateRedirectUri(uri);
    if (!check.valid) {
      sendOAuthError(
        res,
        400,
        'invalid_request',
        check.reason ?? 'Invalid redirect_uri',
        extraHeaders,
      );
      return;
    }
  }

  const scopes = parseScopeString(data.scope);
  if (scopes === null) {
    sendOAuthError(
      res,
      400,
      'invalid_scope',
      'Requested scope contains an unrecognized MCP scope',
      extraHeaders,
    );
    return;
  }

  const clientId = `sx_cli_${crypto.randomBytes(12).toString('hex')}`;
  const isConfidential = data.token_endpoint_auth_method !== 'none';
  const plaintextSecret = isConfidential
    ? `sx_sec_${crypto.randomBytes(24).toString('base64url')}`
    : undefined;
  const clientSecretHash = plaintextSecret ? sha256Hex(plaintextSecret) : null;

  await options.store.createClient({
    id: crypto.randomUUID(),
    clientId,
    clientSecretHash,
    name: data.client_name,
    redirectUris: uniqueRedirects,
    grantTypes: data.grant_types,
    responseTypes: ['code'],
    tokenEndpointAuthMethod: data.token_endpoint_auth_method,
    allowedScopes: scopes,
    isDynamic: true,
    revokedAt: null,
    createdAt: now,
  });

  const issuedAtSec = Math.floor(now.getTime() / 1000);
  const response: OAuthDcrResponse = {
    client_id: clientId,
    ...(plaintextSecret !== undefined
      ? { client_secret: plaintextSecret, client_secret_expires_at: 0 }
      : {}),
    client_id_issued_at: issuedAtSec,
    client_name: data.client_name,
    redirect_uris: uniqueRedirects,
    grant_types: data.grant_types,
    response_types: ['code'],
    token_endpoint_auth_method: data.token_endpoint_auth_method,
    scope: scopes.join(' '),
  };

  sendOAuthJson(res, 201, response, extraHeaders);
}
