import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { McpScope } from '@sellox/contracts/core';

export const OAUTH_AUTHORIZATION_CODE_TTL_SEC = 600 as const; // 10 min
export const OAUTH_ACCESS_TOKEN_TTL_SEC = 3_600 as const; // 1 hour
export const OAUTH_REFRESH_TOKEN_TTL_SEC = 30 * 86_400; // 30 days

export interface OAuthClientRecord {
  readonly id: string;
  readonly clientId: string;
  readonly clientSecretHash: string | null;
  readonly name: string;
  readonly redirectUris: readonly string[];
  readonly grantTypes: readonly ('authorization_code' | 'refresh_token')[];
  readonly responseTypes: readonly ['code'];
  readonly tokenEndpointAuthMethod: 'none' | 'client_secret_post' | 'client_secret_basic';
  readonly allowedScopes: readonly McpScope[];
  readonly isDynamic: boolean;
  readonly revokedAt: Date | null;
  readonly createdAt: Date;
}

export interface OAuthAuthorizationCodeRecord {
  readonly id: string;
  readonly codeHash: string;
  readonly clientId: string; // public client_id
  readonly clientDbId: string; // internal id
  readonly userId: string;
  readonly redirectUri: string;
  readonly scopes: readonly McpScope[];
  readonly codeChallenge: string;
  readonly codeChallengeMethod: 'S256';
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
  readonly issuedFamilyId: string | null;
  readonly issuedAccessTokenHashes: readonly string[];
  readonly createdAt: Date;
}

export interface OAuthAccessTokenRecord {
  readonly id: string;
  readonly tokenHash: string;
  readonly tokenPrefix: string;
  readonly clientId: string;
  readonly clientDbId: string;
  readonly userId: string;
  readonly scopes: readonly McpScope[];
  readonly familyId: string;
  readonly sourceCodeHash: string | null;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly createdAt: Date;
}

export interface OAuthRefreshTokenRecord {
  readonly id: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly clientId: string;
  readonly clientDbId: string;
  readonly userId: string;
  readonly scopes: readonly McpScope[];
  readonly sourceCodeHash: string | null;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly createdAt: Date;
}

export interface OAuthConsentRecord {
  readonly userId: string;
  readonly clientId: string;
  readonly grantedScopes: readonly McpScope[];
  readonly revokedAt: Date | null;
  readonly updatedAt: Date;
}

/**
 * Injectable persistence port for MCP OAuth 2.1 (`dcr`, `authorize`, `token`, `revoke`).
 */
export interface OAuthStore {
  createClient(record: OAuthClientRecord): Promise<void>;
  findClientByPublicId(clientId: string): Promise<OAuthClientRecord | null>;

  saveConsent(record: OAuthConsentRecord): Promise<void>;
  findConsent(userId: string, clientId: string): Promise<OAuthConsentRecord | null>;

  saveAuthCode(record: OAuthAuthorizationCodeRecord): Promise<void>;
  findAuthCodeByHash(codeHash: string): Promise<OAuthAuthorizationCodeRecord | null>;
  markAuthCodeConsumed(
    codeHash: string,
    consumedAt: Date,
    issuedFamilyId: string,
    issuedAccessTokenHash: string,
  ): Promise<boolean>;

  saveAccessToken(record: OAuthAccessTokenRecord): Promise<void>;
  findAccessTokenByHash(tokenHash: string): Promise<OAuthAccessTokenRecord | null>;
  revokeAccessToken(tokenHash: string, revokedAt: Date): Promise<boolean>;

  saveRefreshToken(record: OAuthRefreshTokenRecord): Promise<void>;
  findRefreshTokenByHash(tokenHash: string): Promise<OAuthRefreshTokenRecord | null>;
  revokeRefreshToken(tokenHash: string, revokedAt: Date): Promise<boolean>;

  /** Revokes every access + refresh token belonging to a refresh-token rotation family. */
  revokeFamily(familyId: string, revokedAt: Date): Promise<{
    readonly accessRevoked: readonly string[];
    readonly refreshRevoked: number;
  }>;

  /** Revokes every token issued directly or indirectly from an authorization code. */
  revokeBySourceCodeHash(codeHash: string, revokedAt: Date): Promise<{
    readonly accessRevoked: readonly string[];
    readonly refreshRevoked: number;
  }>;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function sha256Base64Url(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('base64url');
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sendOAuthJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  extraHeaders: Readonly<Record<string, string>> = {},
): void {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload)),
    'Cache-Control': 'no-store',
    Pragma: 'no-cache',
    ...extraHeaders,
  });
  res.end(payload);
}

export function sendOAuthError(
  res: ServerResponse,
  statusCode: number,
  error:
    | 'invalid_request'
    | 'invalid_client'
    | 'invalid_grant'
    | 'unauthorized_client'
    | 'unsupported_grant_type'
    | 'invalid_scope'
    | 'access_denied'
    | 'server_error',
  errorDescription: string,
  extraHeaders: Readonly<Record<string, string>> = {},
): void {
  sendOAuthJson(
    res,
    statusCode,
    {
      error,
      error_description: errorDescription,
    },
    extraHeaders,
  );
}

const MAX_OAUTH_BODY_BYTES = 64 * 1024; // 64 KB

export async function readOAuthRequestBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const buf =
      typeof chunk === 'string'
        ? Buffer.from(chunk, 'utf8')
        : Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > MAX_OAUTH_BODY_BYTES) {
      throw new Error('OAuth request body exceeds maximum allowed size');
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks, total).toString('utf8').trim();
  if (!raw) {
    return {};
  }

  const contentTypeRaw = req.headers['content-type'] ?? '';
  const contentType = (Array.isArray(contentTypeRaw) ? contentTypeRaw[0] ?? '' : contentTypeRaw)
    .toLowerCase();

  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    const result: Record<string, unknown> = {};
    for (const [key, val] of params.entries()) {
      result[key] = val;
    }
    return result;
  }

  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Expected JSON object body');
  }
  return parsed as Record<string, unknown>;
}

/**
 * In-memory `OAuthStore` default implementation for testing and local dev.
 */
export class InMemoryOAuthStore implements OAuthStore {
  private readonly clients = new Map<string, OAuthClientRecord>();
  private readonly consents = new Map<string, OAuthConsentRecord>();
  private readonly authCodes = new Map<string, OAuthAuthorizationCodeRecord>();
  private readonly accessTokens = new Map<string, OAuthAccessTokenRecord>();
  private readonly refreshTokens = new Map<string, OAuthRefreshTokenRecord>();

  public async createClient(record: OAuthClientRecord): Promise<void> {
    this.clients.set(record.clientId, record);
  }

  public async findClientByPublicId(clientId: string): Promise<OAuthClientRecord | null> {
    return this.clients.get(clientId) ?? null;
  }

  public async saveConsent(record: OAuthConsentRecord): Promise<void> {
    this.consents.set(`${record.userId}:${record.clientId}`, record);
  }

  public async findConsent(userId: string, clientId: string): Promise<OAuthConsentRecord | null> {
    return this.consents.get(`${userId}:${clientId}`) ?? null;
  }

  public async saveAuthCode(record: OAuthAuthorizationCodeRecord): Promise<void> {
    this.authCodes.set(record.codeHash, record);
  }

  public async findAuthCodeByHash(codeHash: string): Promise<OAuthAuthorizationCodeRecord | null> {
    return this.authCodes.get(codeHash) ?? null;
  }

  public async markAuthCodeConsumed(
    codeHash: string,
    consumedAt: Date,
    issuedFamilyId: string,
    issuedAccessTokenHash: string,
  ): Promise<boolean> {
    const existing = this.authCodes.get(codeHash);
    if (!existing || existing.consumedAt !== null) {
      return false;
    }
    this.authCodes.set(codeHash, {
      ...existing,
      consumedAt,
      issuedFamilyId,
      issuedAccessTokenHashes: [...existing.issuedAccessTokenHashes, issuedAccessTokenHash],
    });
    return true;
  }

  public async saveAccessToken(record: OAuthAccessTokenRecord): Promise<void> {
    this.accessTokens.set(record.tokenHash, record);
  }

  public async findAccessTokenByHash(tokenHash: string): Promise<OAuthAccessTokenRecord | null> {
    return this.accessTokens.get(tokenHash) ?? null;
  }

  public async revokeAccessToken(tokenHash: string, revokedAt: Date): Promise<boolean> {
    const existing = this.accessTokens.get(tokenHash);
    if (!existing) {
      return false;
    }
    if (existing.revokedAt === null) {
      this.accessTokens.set(tokenHash, { ...existing, revokedAt });
    }
    return true;
  }

  public async saveRefreshToken(record: OAuthRefreshTokenRecord): Promise<void> {
    this.refreshTokens.set(record.tokenHash, record);
  }

  public async findRefreshTokenByHash(tokenHash: string): Promise<OAuthRefreshTokenRecord | null> {
    return this.refreshTokens.get(tokenHash) ?? null;
  }

  public async revokeRefreshToken(tokenHash: string, revokedAt: Date): Promise<boolean> {
    const existing = this.refreshTokens.get(tokenHash);
    if (!existing) {
      return false;
    }
    if (existing.revokedAt === null) {
      this.refreshTokens.set(tokenHash, { ...existing, revokedAt });
    }
    return true;
  }

  public async revokeFamily(
    familyId: string,
    revokedAt: Date,
  ): Promise<{ readonly accessRevoked: readonly string[]; readonly refreshRevoked: number }> {
    const accessRevoked: string[] = [];
    for (const [hash, record] of this.accessTokens.entries()) {
      if (record.familyId === familyId && record.revokedAt === null) {
        this.accessTokens.set(hash, { ...record, revokedAt });
        accessRevoked.push(hash);
      }
    }

    let refreshRevoked = 0;
    for (const [hash, record] of this.refreshTokens.entries()) {
      if (record.familyId === familyId && record.revokedAt === null) {
        this.refreshTokens.set(hash, { ...record, revokedAt });
        refreshRevoked += 1;
      }
    }

    return { accessRevoked, refreshRevoked };
  }

  public async revokeBySourceCodeHash(
    codeHash: string,
    revokedAt: Date,
  ): Promise<{ readonly accessRevoked: readonly string[]; readonly refreshRevoked: number }> {
    const familiesToRevoke = new Set<string>();
    const existingCode = this.authCodes.get(codeHash);
    if (existingCode?.issuedFamilyId) {
      familiesToRevoke.add(existingCode.issuedFamilyId);
    }

    const accessRevoked: string[] = [];
    for (const [hash, record] of this.accessTokens.entries()) {
      if (record.sourceCodeHash === codeHash || familiesToRevoke.has(record.familyId)) {
        familiesToRevoke.add(record.familyId);
        if (record.revokedAt === null) {
          this.accessTokens.set(hash, { ...record, revokedAt });
          accessRevoked.push(hash);
        }
      }
    }

    let refreshRevoked = 0;
    for (const [hash, record] of this.refreshTokens.entries()) {
      if (record.sourceCodeHash === codeHash || familiesToRevoke.has(record.familyId)) {
        if (record.revokedAt === null) {
          this.refreshTokens.set(hash, { ...record, revokedAt });
          refreshRevoked += 1;
        }
      }
    }

    return { accessRevoked, refreshRevoked };
  }
}
