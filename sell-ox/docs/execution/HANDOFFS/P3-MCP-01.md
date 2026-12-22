# Handoff Report — `P3-MCP-01`: MCP `send_message`, Batch `create_listing_draft` (`<= 50`) & Per-Client Approval Policies

- **WP ID:** `P3-MCP-01`
- **Wave:** `W9`
- **Status:** `COMPLETE`
- **Completed (UTC):** `2026-12-22T16:01:00Z`

---

## 1. Summary of Changes

1. **Per-Client & PAT Approval Policy Engine (`mcp/src/auth/clientPolicy.ts`):**
   - Resolves per-client (`OAuthConsent` / `clientId`) and PAT scope approval rules (`ALWAYS_ASK` | `ALLOW_LOW_RISK` | `NEVER_ALLOW`) via `ClientPolicyResolver` (`createPrismaClientPolicyRepository` + `InMemoryClientPolicyRepository`), with deterministic `encodeClientPolicyRules` / `decodeClientPolicyRules` serialization into `OAuthConsent.autoAllowKinds` (`text[]`).
   - Enforces `NEVER_ALLOW` (and revoked `OAuthConsent` / missing consent scopes) by rejecting immediately with `403` (`McpHttpError('FORBIDDEN', 403, ...)`) / MCP structured `FORBIDDEN` error **without** creating any `AgentAction` row or calling internal mutation bridges.
   - Enforces `ALWAYS_ASK` by escalating even low-risk private write tools (`create_listing_draft`, `create_listing_drafts`, `save_search`, `watch_listing`) through Mode A HITL `APPROVAL_REQUIRED` `AgentAction` creation (`inlineConfirmed: false`).
   - Enforces the immutable `05 §6.3` hard safety ceiling on public/counterparty/financial actions (`PUBLISH_LISTING`, `UPDATE_LISTING`, `MARK_SOLD`, `RENEW_LISTING`, `SEND_OFFER`, `ASK_QUESTION`, `SEND_MESSAGE`).

2. **Phase 3 `send_message` HITL Tool & Batch Draft Creation (`mcp/src/tools/sendMessage.ts`, `mcp/src/tools/p2WriteTools.ts`, `mcp/src/bridge/internalClient.ts`, `mcp/src/index.ts`):**
   - Implemented `send_message` (`chats:write`, `phase: 3`, `isWrite: true`) proposing `AgentAction(SEND_MESSAGE)` via `InternalMcpBridgeClient` (`isError: false`, `status: 'APPROVAL_REQUIRED'`), honoring `ClientPolicyResolver`, sanitizing untrusted message text & preview (`sanitizeUntrustedText`), rejecting empty/control-char-only text, and blocking self-messaging (`recipientUserId === actorUserId`, own-listing check, or conversation participant hook).
   - Implemented batch draft creation via `create_listing_drafts` (and batch `items` array support on `create_listing_draft`) strictly capped at `1..50` items (`MAX_BATCH_LISTING_DRAFTS = 50`), rejecting `0` or `> 50` items cleanly with `VALIDATION_ERROR` and preserving all `50` created items through DTO redaction.
   - Wired `clientPolicyResolver`, `registerPhase2WriteTools`, and `registerPhase3WriteTools` in `mcp/src/index.ts` behind `FEATURE_MCP_WRITES` while keeping **zero** Fastify or BullMQ imports in `mcp/`.

3. **Fastify Per-Client Approval Policy Routes (`api/src/modules/ai-connect/clientPolicies.ts`):**
   - Implemented `McpClientPoliciesService` and `clientPoliciesRoutes`:
     - `GET /v1/me/mcp-client-policies`
     - `PUT /v1/me/mcp-client-policies/:clientId`
   - Persists and updates per-client `OAuthConsent` approval rules (`McpClientPolicyDtoSchema`, `UpsertMcpClientPolicyRequestSchema`) for the authenticated user.

4. **Phase 3 Unit & Transport Test Suite (`mcp/test/phase3/p3_mcp_policies_and_tools.test.ts`):**
   - Verified `autoAllowKinds` round-trip encoding/decoding, `NEVER_ALLOW` `403` / `FORBIDDEN` rejection with zero `AgentAction` calls, `ALWAYS_ASK` escalation of low-risk writes (`create_listing_draft`, `save_search`, `watch_listing`) into `APPROVAL_REQUIRED`, `send_message` HITL `APPROVAL_REQUIRED` (`isError: false`) + preview sanitization + empty/self-message blocking, and batch draft cap (`50` items succeeds, `51` items rejected).

## 2. Owned / Touched Files

- `mcp/src/auth/clientPolicy.ts` (new)
- `mcp/src/tools/sendMessage.ts` (new)
- `mcp/src/bridge/internalClient.ts` (updated)
- `mcp/src/tools/p2WriteTools.ts` (updated)
- `mcp/src/index.ts` (updated)
- `mcp/test/phase3/p3_mcp_policies_and_tools.test.ts` (new)
- `api/src/modules/ai-connect/clientPolicies.ts` (new)
- `docs/execution/HANDOFFS/P3-MCP-01.md` (new)

## 3. Verification

- `! grep -rnE "from ['\"](fastify|bullmq)" mcp/src/` — Exit `0`
- `pnpm --filter @sellox/mcp build` — Exit `0`
- `pnpm --filter @sellox/mcp typecheck` — Exit `0`
- `pnpm --filter @sellox/mcp lint` — Exit `0`
- `pnpm --filter @sellox/mcp test test/phase3/p3_mcp_policies_and_tools.test.ts` — Exit `0` (`1 passed`, `5/5 tests`)
- `pnpm --filter @sellox/mcp test` — Exit `0` (`10 passed`, `69/69 tests`)
- `pnpm --filter @sellox/api exec tsc -p tsconfig.json --noEmit` — Exit `0`
- `pnpm --filter @sellox/api exec eslint src/modules/ai-connect/clientPolicies.ts` — Exit `0`
