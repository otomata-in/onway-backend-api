# Handoff: `P2-MCP-01` (OAuth 2.1 + PKCE `S256`, DCR & Connected MCP Clients)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Packages:** `@sellox/mcp`, `@sellox/api`

## Summary of Changes
1. **Wired OAuth 2.1 router into `@sellox/mcp` native `node:http` server:**
   - Updated `mcp/src/server.ts` (`CreateMcpServerOptions`, `McpServerInstance`, `handleHttpRequest`) to accept `oauthEnabled`, `oauthRouter`, `oauthStore`, `oauthIssuer`, `resolveOAuthUserId`, and `onOAuthTokensRevoked`, and delegate OAuth routes (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `/oauth/register`, `/oauth/authorize`, `/oauth/token`, `/oauth/revoke`) cleanly before the 404 fallback.
   - Updated `mcp/src/index.ts` to re-export `./oauth/index.js` and pass `oauthEnabled: env.OAUTH_ENABLED` in `bootstrapMcpRuntime`.
   - Verified zero `fastify` or `bullmq` imports in `mcp/src/`.
2. **Created `api/src/modules/ai-connect/mcpClients.ts`:**
   - Implements `McpClientsService` and Fastify plugin `mcpClientsRoutes` (default + named export) for:
     - `GET /v1/me/mcp-clients` — lists active connected OAuth clients from `oAuthConsent` joined with `McpClient` and active `OAUTH_ACCESS` `ApiToken` stats (`lastUsedAt`, `expiresAt`), matching `ConnectedOAuthClientsResponseSchema`.
     - `DELETE /v1/me/mcp-clients/:clientId` — resolves client by public `clientId` or internal UUID, revokes `oAuthConsent`, `oAuthRefreshToken`, and `OAUTH_ACCESS` `ApiToken` rows in a transaction, and immediately evicts `auth:pat:<tokenHash>` keys from Redis.
   - Note: `mcpClientsRoutes` is ready to be registered in `api/src/app.ts` / `api/src/modules/ai-connect/routes.ts` during integration.
3. **Added `mcp/test/oauth/oauth_pkce.test.ts` (8 tests):**
   - RFC 9728 Protected Resource Metadata (`/.well-known/oauth-protected-resource`).
   - RFC 8414 Authorization Server Metadata (`/.well-known/oauth-authorization-server`, `code_challenge_methods_supported: ['S256']`).
   - DCR `redirect_uri` guard (allows HTTPS & loopback HTTP; rejects non-loopback HTTP, `javascript:`, `data:`, `file:`, wildcard hosts, fragments, embedded credentials).
   - PKCE `plain` rejection (`400 invalid_request` on both `GET` and `POST /oauth/authorize`).
   - PKCE `S256` full flow success + wrong `code_verifier` rejection (`400 invalid_grant`).
   - Authorization code replay detection & revocation of all associated access/refresh tokens + `onTokensRevoked` hook.
   - Refresh-token rotation & reuse family revocation (`AT1`, `AT2`, `RT2` revoked + `onTokensRevoked`).
   - RFC 7009 token revocation (`POST /oauth/revoke`) revoking full token family and returning `{ revoked: false }` for unknown tokens.

## Files Created / Modified
- `mcp/src/server.ts` (modified)
- `mcp/src/index.ts` (modified)
- `api/src/modules/ai-connect/mcpClients.ts` (created)
- `mcp/test/oauth/oauth_pkce.test.ts` (created)
- `docs/execution/HANDOFFS/P2-MCP-01.md` (created)

## Verification
- `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test test/oauth/oauth_pkce.test.ts` — exit `0` (`1 passed (1)`, `8 passed (8)`).
- `pnpm --filter @sellox/api exec tsc -p tsconfig.json --noEmit` — exit `0`.
- `! grep -rnE "from ['\"](fastify|bullmq)" mcp/src/` — exit `0` (zero Fastify/BullMQ imports in `mcp/src/`).
