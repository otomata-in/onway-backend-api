import { z } from 'zod';
import { McpScopeSchema } from '../enums.js';

// ============================================================================
// OAuth 2.1 + PKCE (S256 ONLY), Dynamic Client Registration & Revoke DTOs
// (Phase 2 — MCP Write Auth Foundation)
//
// SECURITY INVARIANT:
// PKCE `plain` is STRICTLY REJECTED. Only `S256` is accepted.
// ============================================================================

export const PKCE_CODE_CHALLENGE_REGEX = /^[A-Za-z0-9\-_]{43,128}$/;

export const PkceCodeChallengeMethodSchema = z.literal('S256');
export type PkceCodeChallengeMethod = z.infer<typeof PkceCodeChallengeMethodSchema>;

export const OAuthGrantTypeSchema = z.enum([
  'authorization_code',
  'refresh_token',
]);
export type OAuthGrantType = z.infer<typeof OAuthGrantTypeSchema>;
export const OAuthGrantType = OAuthGrantTypeSchema.enum;

export const OAuthResponseTypeSchema = z.literal('code');
export type OAuthResponseType = z.infer<typeof OAuthResponseTypeSchema>;

export const OAuthClientAuthMethodSchema = z.enum([
  'none',
  'client_secret_post',
  'client_secret_basic',
]);
export type OAuthClientAuthMethod = z.infer<typeof OAuthClientAuthMethodSchema>;
export const OAuthClientAuthMethod = OAuthClientAuthMethodSchema.enum;

// ============================================================================
// Dynamic Client Registration (RFC 7591 subset)
// ============================================================================

export const OAuthDcrRequestSchema = z.object({
  client_name: z.string().trim().min(2).max(100),
  redirect_uris: z.array(z.string().url()).min(1).max(10),
  grant_types: z
    .array(OAuthGrantTypeSchema)
    .min(1)
    .default(['authorization_code', 'refresh_token']),
  response_types: z.array(OAuthResponseTypeSchema).min(1).default(['code']),
  token_endpoint_auth_method: OAuthClientAuthMethodSchema.default('none'),
  scope: z.string().trim().min(1).max(512).optional(),
  client_uri: z.string().url().optional(),
});
export type OAuthDcrRequest = z.infer<typeof OAuthDcrRequestSchema>;

export const OAuthDcrResponseSchema = z.object({
  client_id: z.string().min(8).max(128),
  client_secret: z.string().min(16).max(256).optional(),
  client_id_issued_at: z.number().int().nonnegative(),
  client_secret_expires_at: z.number().int().nonnegative().optional(),
  client_name: z.string().min(2).max(100),
  redirect_uris: z.array(z.string().url()).min(1),
  grant_types: z.array(OAuthGrantTypeSchema).min(1),
  response_types: z.array(OAuthResponseTypeSchema).min(1),
  token_endpoint_auth_method: OAuthClientAuthMethodSchema,
  scope: z.string().optional(),
});
export type OAuthDcrResponse = z.infer<typeof OAuthDcrResponseSchema>;

// ============================================================================
// Authorization Request / Decision / Response
// ============================================================================

export const OAuthAuthorizeRequestSchema = z.object({
  response_type: OAuthResponseTypeSchema,
  client_id: z.string().min(4).max(128),
  redirect_uri: z.string().url(),
  scope: z.string().trim().min(1).max(512),
  state: z.string().min(8).max(256),
  code_challenge: z
    .string()
    .regex(
      PKCE_CODE_CHALLENGE_REGEX,
      'code_challenge must be a base64url-encoded SHA-256 digest (43–128 chars)',
    ),
  code_challenge_method: PkceCodeChallengeMethodSchema,
  resource: z.string().url().optional(),
});
export type OAuthAuthorizeRequest = z.infer<typeof OAuthAuthorizeRequestSchema>;

export const OAuthAuthorizeDecisionRequestSchema = z.object({
  approved: z.boolean(),
  client_id: z.string().min(4).max(128),
  redirect_uri: z.string().url(),
  scopes: z.array(McpScopeSchema).min(1),
  state: z.string().min(8).max(256),
  code_challenge: z.string().regex(PKCE_CODE_CHALLENGE_REGEX),
  code_challenge_method: PkceCodeChallengeMethodSchema,
});
export type OAuthAuthorizeDecisionRequest = z.infer<
  typeof OAuthAuthorizeDecisionRequestSchema
>;

export const OAuthAuthorizeResponseSchema = z.object({
  redirectUrl: z.string().url(),
  code: z.string().min(16).max(256).optional(),
  state: z.string().min(8).max(256),
  error: z.enum(['access_denied', 'invalid_scope', 'invalid_request']).optional(),
});
export type OAuthAuthorizeResponse = z.infer<typeof OAuthAuthorizeResponseSchema>;

// ============================================================================
// Token Exchange & Revocation
// ============================================================================

export const OAuthAuthCodeTokenRequestSchema = z.object({
  grant_type: z.literal('authorization_code'),
  code: z.string().min(16).max(256),
  redirect_uri: z.string().url(),
  client_id: z.string().min(4).max(128),
  code_verifier: z.string().regex(PKCE_CODE_CHALLENGE_REGEX),
  client_secret: z.string().min(1).max(256).optional(),
});

export const OAuthRefreshTokenRequestSchema = z.object({
  grant_type: z.literal('refresh_token'),
  refresh_token: z.string().min(16).max(512),
  client_id: z.string().min(4).max(128),
  scope: z.string().trim().min(1).max(512).optional(),
  client_secret: z.string().min(1).max(256).optional(),
});

export const OAuthTokenRequestSchema = z.discriminatedUnion('grant_type', [
  OAuthAuthCodeTokenRequestSchema,
  OAuthRefreshTokenRequestSchema,
]);
export type OAuthTokenRequest = z.infer<typeof OAuthTokenRequestSchema>;

export const OAuthTokenResponseSchema = z.object({
  access_token: z.string().min(16),
  token_type: z.literal('Bearer'),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(16).optional(),
  scope: z.string().min(1),
});
export type OAuthTokenResponse = z.infer<typeof OAuthTokenResponseSchema>;

export const OAuthRevokeRequestSchema = z.object({
  token: z.string().min(8).max(512),
  token_type_hint: z.enum(['access_token', 'refresh_token']).optional(),
  client_id: z.string().min(4).max(128).optional(),
});
export type OAuthRevokeRequest = z.infer<typeof OAuthRevokeRequestSchema>;

export const OAuthRevokeResponseSchema = z.object({
  revoked: z.boolean(),
});
export type OAuthRevokeResponse = z.infer<typeof OAuthRevokeResponseSchema>;

// ============================================================================
// Connected OAuth Clients List (`GET /v1/me/oauth-clients`)
// ============================================================================

export const ConnectedOAuthClientDtoSchema = z.object({
  id: z.string().uuid(),
  clientId: z.string().min(4).max(128),
  clientName: z.string().min(1).max(100),
  scopes: z.array(McpScopeSchema).min(1),
  lastUsedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable(),
});
export type ConnectedOAuthClientDto = z.infer<
  typeof ConnectedOAuthClientDtoSchema
>;

export const ConnectedOAuthClientsResponseSchema = z.object({
  clients: z.array(ConnectedOAuthClientDtoSchema),
});
export type ConnectedOAuthClientsResponse = z.infer<
  typeof ConnectedOAuthClientsResponseSchema
>;
