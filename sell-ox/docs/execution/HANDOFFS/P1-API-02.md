# Handoff — `P1-API-02` (API Map Viewport Clustering & Routing ETA Routes)

- **Status:** Completed (awaiting W5 `P1-API-11` registration into `api/src/app.ts`)
- **Date:** 2026-12-22
- **Wave:** `W3`

## Owned Files Created
- [routingClient.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/map/routingClient.ts)
- [service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/map/service.ts)
- [routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/map/routes.ts)
- [media_map_rt.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/media_map_rt.test.ts) (shared suite for `P1-API-01/02/03`)

`api/src/app.ts` was **not** modified (reserved for W5 `P1-API-11`).

## Summary
- `GET /v1/map/listings`: Optional auth, `RATE_SEARCH`, calls `queryMapViewport` (`Q1`). Extracts dynamic `attr.*` query params from URL search params and validates keys against `/^[a-z0-9_]+$/` (`400 VALIDATION_ERROR` on invalid keys).
- Redis tile caching: `45s` TTL (`MAP_TILE_CACHE_TTL_SEC = 45`) with single-flight stampede guard (`SET lock:... 1 PX 3000 NX`) and viewer-scoped keys so bidirectional block exclusions never leak across users.
- Privacy & density guards: Projects exclusively `publicLocation` (never private `location`), includes simplified `boundary` GeoJSON only when `modeKey === 'real_estate' && locationPrecision === 'EXACT' && zoom >= 14`, enforces hard `<= 200` total items (`clusters.length + pins.length <= 200`) and `<= 15%` (max `30`) promoted pin cap.
- Optional routing ETA batching: `createRoutingClient` queries OSRM-compatible `/table/v1/{profile}/...` when `ROUTING_BASE_URL` is configured (`1200ms` timeout), and gracefully falls back to WGS84 haversine geodesic metres and speed-based ETA minutes when unset, unreachable, or timing out. Applied after tile cache lookup.

## Verification Output
Command:
```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && pnpm --filter @sellox/api test test/media_map_rt.test.ts
```
Result: Exit code `0`
- `tsc -p tsconfig.json`: passed
- `tsc -p tsconfig.json --noEmit`: passed
- `eslint src test`: passed
- `vitest run test/media_map_rt.test.ts`: `Test Files 1 passed (1)`, `Tests 10 passed (10)` (`P1-API-02`: 2/2 passed)

## Open Contract Change Requests
None.

