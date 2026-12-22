# Handoff: `P2-MCP-03` (9 Write/HITL Tools, Internal Bridge Client & Elicitation)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/mcp`

## Summary of Changes
1. **Created authenticated internal bridge client (`mcp/src/bridge/internalClient.ts`):**
   - Pure Node 22 `fetch` HTTP client calling `/internal/mcp/*` with `X-Internal-Mcp-Token`, `Idempotency-Key`, `X-Request-Id`, `X-Actor-User-Id`, and `AbortSignal.timeout`.
   - Zero direct database writes and zero Fastify/BullMQ imports.
2. **Created elicitation helper (`mcp/src/elicitation/index.ts`):**
   - `tryElicitationOrFallback` attempts inline `elicitation/create` confirmation when the client supports it and a handler is wired; otherwise falls back cleanly to the `agent_action_inbox` HITL flow.
3. **Created write/HITL tools and read helpers (`mcp/src/tools/p2WriteTools.ts`):**
   - Direct low-risk writes via bridge: `create_listing_draft`, `save_search`, `watch_listing`.
   - HITL `APPROVAL_REQUIRED` (`isError: false`) public writes via `AgentAction` creation: `publish_listing`, `update_listing`, `mark_listing_sold`, `renew_listing`, `send_offer`, `ask_seller_question`.
   - Authenticated read helpers: `get_conversations`, `get_messages` (wrapped via `wrapUntrustedContent(..., 'chat')`), `get_action_status`.
4. **Tests (`mcp/test/phase2/p2_tools_resources_hitl.test.ts`):**
   - Verified SSRF guard, CSV formula escaping, 4 `sellox://` resources, 5 prompts, direct low-risk write vs HITL `APPROVAL_REQUIRED` (`isError: false`), `X-Internal-Mcp-Token` / `Idempotency-Key` headers, elicitation fallback, and `FEATURE_MCP_WRITES` gate.

## Verification
- `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test test/phase2/p2_tools_resources_hitl.test.ts` — exit `0` (`1 passed (1)`, `6 passed (6)`).
- `! grep -rnE "from ['\"](fastify|bullmq)" mcp/src/` — exit `0`.
