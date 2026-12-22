# Handoff Report — `P3-API-03`: Admin Workbench, Appeals (4-Eyes), Geography/Schema Editor & MCP Governance

- **WP ID:** `P3-API-03`
- **Status:** `COMPLETE`
- **Date:** `2026-12-22`
- **Package:** `@sellox/api` (`api/`)

## Summary of Changes

1. **Admin 4-Eyes Appeal Adjudication (`api/src/modules/admin/appeals.ts`):**
   - `GET /v1/admin/appeals` (`200`, `MODERATOR` / `ADMIN`) — cursor-paginated appeal queue supporting `status`, `targetType`, and `excludeModeratorId` filters.
   - `POST /v1/admin/appeals/:id/decide` (`200`, `MODERATOR` / `ADMIN`) — delegates to `@sellox/domain` `AppealService`, enforcing strict **4-eyes** (`reviewerId !== originalModeratorId` and `reviewerId !== appellantId` -> `403 FORBIDDEN`) and **`ADMIN`-only Tier 4 permanent ban overturn** (`MODERATOR` -> `403 FORBIDDEN`), atomically recording inverse `RESTORE` / `UNSUSPEND_USER` `ModerationAction` audit rows and lifting suspensions / restoring listings.
   - Also hardened `applyUserEnforcement` in `api/src/modules/admin/routes.ts` to clamp `users.trust_score` within `[0, 100]` on Tier 4 `-100` penalties so Postgres `chk_users_trust_score` never overflows.

2. **Locality Geography & Service Boundary Editor (`api/src/modules/admin/geography.ts`):**
   - `PATCH /v1/admin/localities/:id` (`200`, `ADMIN` only) — updates `isServiceActive` (`enabledForSelling`), PostGIS `polygon` (`ST_GeogFromGeoJSON`), `centroid`, `aliases`, `defaultRadiusKm`, and `launchPhase`, and immediately busts Redis locality/mode caches (`cfg:localities:v1`, `cfg:modes:v1`).

3. **Dynamic Category Schema Editor (`api/src/modules/admin/schemas.ts`):**
   - `PATCH /v1/admin/categories/:key/schema` (`200`, `ADMIN` only) — validates updated schema against `CategorySchemaDtoSchema`, increments `schemaVersion`, persists `schemaJson`, and immediately busts Redis `cfg:modes:v1`, `cfg:categories:v1`, and `cfg:cat_schema:v1:<key>`.

4. **MCP Governance & Instant Token Kill Switch (`api/src/modules/admin/mcpUsage.ts`):**
   - `GET /v1/admin/mcp-usage` (`200`, `MODERATOR` / `ADMIN`) — aggregates MCP call volume, error/quota spikes, top `McpClient` apps, active token counts, and `SUSPICIOUS_MCP_SCRAPING` `RiskSignal`s.
   - `DELETE /v1/admin/api-tokens/:id` (`200`, `MODERATOR` / `ADMIN`) — sets `revokedAt` and immediately evicts `auth:pat:<tokenHash>` from Redis.

5. **Phase 3 Module Wiring (`api/src/modules/index.ts`, `api/src/app.ts`):**
   - Exported `PHASE3_MODULE_NAMES` and `registerPhase3Modules(app, options)` (including `ai-connect/clientPolicies.ts` from `P3-MCP-01`) and wired into `buildApp` with zero route collisions.

## Owned / Touched Files

- `api/src/modules/admin/appeals.ts` (new)
- `api/src/modules/admin/geography.ts` (new)
- `api/src/modules/admin/schemas.ts` (new)
- `api/src/modules/admin/mcpUsage.ts` (new)
- `api/src/modules/admin/routes.ts` (updated `trustScore` `[0, 100]` clamp)
- `api/src/modules/index.ts` (updated)
- `api/src/app.ts` (updated)

## Verification

```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && (set -a && source /home/akhilva/onway-api/sell-ox/.env && set +a && pnpm --filter @sellox/api test test/boot_wiring.test.ts test/integration/p3_modes_and_apis.test.ts)
```
- Exit code: `0` (`Test Files 2 passed (2)`, `Tests 9 passed (9)`).

