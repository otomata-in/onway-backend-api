# Handoff: P2-API-05 — Agent Action Inbox & Internal MCP Write Bridge

## Summary
Implemented HITL Agent Action Inbox routes backed by `@sellox/domain`'s `AgentActionService` and the constant-time authenticated internal MCP write bridge endpoints.

## Files Created
- [api/src/modules/agent-actions/service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/agent-actions/service.ts) — `createPrismaAgentActionRepository` (transactional `FOR UPDATE` locking + CAS updates) and `AgentActionsApiService`.
- [api/src/modules/agent-actions/routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/agent-actions/routes.ts) — Fastify 5 routes:
  - `GET /v1/agent-actions` (`app.authenticate`, cursor pagination + `pendingCount`)
  - `GET /v1/agent-actions/:id` (`app.authenticate`, owner-scoped)
  - `POST /v1/agent-actions/:id/approve` (`app.authenticate`, `idempotency: true`, optional editable fields + SHA-256 `payloadDigest` check committing `FAILED` and returning `409` on mismatch)
  - `POST /v1/agent-actions/:id/reject` (`app.authenticate`, `idempotency: true`)
- [api/src/modules/internal/mcp.routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/internal/mcp.routes.ts) — `POST /internal/mcp/{drafts,saved-searches,watchlist,agent-actions}` protected by constant-time `X-Internal-Mcp-Token` verification via `crypto.timingSafeEqual` (`401` on invalid/missing token).

## Tests
- Covered in [api/test/p2_ai_hitl_boosts_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_ai_hitl_boosts_apis.test.ts) (approve digest mismatch -> `409` + persisted `FAILED`, `/internal/mcp/*` `401` without valid internal token and `201` with valid token).

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together in one step.
