# Handoff Report — `P4-API-01`: Public Third-Party REST API Gateway, Developer Keys & Partner Rate Tiers

- **WP ID:** `P4-API-01`
- **Status:** `COMPLETE`
- **Date:** `2026-12-22`
- **Package:** `@sellox/api` (`api/`)

## Summary of Changes

1. **Developer Key Lifecycle (`api/src/modules/public-api/keys.ts`, `api/src/modules/public-api/service.ts`):**
   - `GET /v1/me/public-api-keys` (`200`) — returns prefix-only developer key summaries (`PublicApiKeysListResponseSchema`) with zero `plaintextKey` or `keyHash` exposure.
   - `POST /v1/me/public-api-keys` (`201`) — issues tiered `sx_pub_test_*` (`SANDBOX`) or `sx_pub_live_*` (`STARTER` / `PARTNER`) keys once in RAM (`CreatedPublicApiKeyResponseSchema`) while persisting only SHA-256 `keyHash` + `keyPrefix` in `public_api_keys`.
   - `DELETE /v1/me/public-api-keys/:id` (`200`) — sets `revokedAt` immediately and evicts `auth:pub_key:<keyHash>` from Redis so revoked keys fail with `401 UNAUTHORIZED` instantaneously.

2. **Public Third-Party Gateway, Tiered Rate Limits & MCP-Parity Redaction (`api/src/modules/public-api/routes.ts`, `api/src/modules/public-api/service.ts`):**
   - Implemented `GET /public/v1/openapi.json`, `GET /public/v1/modes`, `GET /public/v1/localities`, `GET /public/v1/listings`, and `GET /public/v1/listings/:id`.
   - Authenticated via `X-Api-Key` (`sx_pub_*`) with scope enforcement (`public:catalog:read`, `public:listings:read`, `public:partners:quotes`) and per-minute sliding-window Redis rate limits across `SANDBOX` (`30` RPM, page cap `20`), `STARTER` (`120` RPM, page cap `20`), and `PARTNER` (`600` RPM, page cap `50`), emitting `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `X-RateLimit-Tier`, and `429 RATE_LIMITED` (`Retry-After`) on quota exhaustion.
   - Enforced strict zero-leak MCP redaction parity via SQL projection + `redactToPublicListingDto`: strips/omits `phoneE164`, `email`, private `location`, `riskScore`, non-`EXACT` `boundary` polygons (`boundary: null` whenever `locationPrecision !== 'EXACT'`), and `RiskSignal.details`.

## Owned / Touched Files

- `api/src/modules/public-api/service.ts` (new)
- `api/src/modules/public-api/keys.ts` (new)
- `api/src/modules/public-api/routes.ts` (new)
- `api/src/modules/index.ts` (exported `PHASE4_MODULE_NAMES` & `registerPhase4Modules`)
- `api/src/app.ts` (registered `registerPhase4Modules` & public API CORS headers)

## Verification

```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && (set -a && source /home/akhilva/onway-api/sell-ox/.env && set +a && pnpm --filter @sellox/api test test/boot_wiring.test.ts test/public_api_regression.test.ts)
```
- Exit code: `0` (`Test Files 2 passed (2)`, `Tests 8 passed (8)`).

