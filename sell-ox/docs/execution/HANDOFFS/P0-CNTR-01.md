# Handoff Report — P0-CNTR-01: `@sellox/config` Env Validation, Pino Redacting Logger & Canonical Constants

- **WP ID:** `P0-CNTR-01`
- **Wave:** `W0`
- **Agent Role:** `Backend Contracts Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-13T13:51:04Z`
- **Completed (UTC):** `2026-12-13T14:12:00Z`

---

## 1. Summary of Changes Made

- **Workspace Manifest, TS & Vitest Configuration (`packages/config/{package.json,tsconfig.json,vitest.config.ts}`):**
  - Configured `@sellox/config` (`"type": "module"`, `"private": true`) depending strictly on `zod@^3.24.1` and `pino@^9.6.0` (`02 §3`, `AGENTS.md §3`).
  - Configured `"exports"` with `"."` (`./dist/index.js` + `./dist/index.d.ts`) and `"./i18n"` (`./dist/i18n/index.js` + `./dist/i18n/index.d.ts`) using `tsc -p tsconfig.json` (`src/**/*.ts` -> `dist/**/*.js`) so Wave `W0` builds cleanly now and Wave `W1` `P0-CNTR-03` (`src/i18n/*`) drops in without modifying `package.json`.
  - Extended `../../tooling/tsconfig/node.json` and configured Vitest (`v8` coverage on `src/**/*.ts`).
- **Canonical Constants & Mode Metadata (`packages/config/src/constants.ts`):**
  - Encoded all `00 §1`, `§3`, `§4.1`, `§8`, `§10`, `§13`, `§14`, and `DEC-001` ratified constants: `BRAND_CONSTANTS` (`sellox.app`, `app.sellox.android`, `app.sellox.ios`), `IMAGE_VARIANTS` (`thumb_320: 320`, `card_720: 720`, `full_1440: 1440` per `REC-01`), `SAVED_SEARCH_LIMITS` (`FREE: 25`, `PRO: 100` per `REC-02`), `ACTIVE_LISTING_LIMITS` (`20`/`200`), `LISTING_VALIDITY` (`30d`/`60d`), `NEW_ACCOUNT_LIMITS` (`3/24h`, `20/d`), `RATE_LIMITS` (REST, Chat, MCP anon/free/pro calls & export caps), `TTLS` (`900s` JWT, `30d` refresh, `24h` agent action, `48h` offer, OTP `6` digits / `300s` / `5` attempts / `3` per `15m`), `LOCATION_FUZZING` (`250–600m`, `>=32` char secret), `TECHNOPARK_CENTER` (`8.5581, 76.8816, zoom 14`), `EMBEDDING_DIM` (`768`), `PAGINATION`, `PROMOTED_CAPS`, and all 11 `CANONICAL_MODES` (`00 §4.1` bilingual labels, primary hexes, MVP flags, default radii).
- **Typed Zod Environment Validator & Fail-Closed Production Guard (`packages/config/src/env.ts`):**
  - Implemented `parseEnv(raw, options)` with overloaded TypeScript return types (`AppEnv`, `ApiEnv`, `WorkersEnv`, `McpEnv`, `DbEnv`) across service profiles `all | api | workers | mcp | db`.
  - Validated all `00 §13` and `PCC-13-Env` variables (`NODE_ENV`, `PORT`/`API_PORT`, `MCP_PORT`, `ADMIN_PORT`, `DATABASE_URL`, `DIRECT_URL` + `DATABASE_DIRECT_URL` alias, `REDIS_URL`, `REDIS_CACHE_URL`, `DB_POOL_LIMIT`, `DB_SLOW_QUERY_MS`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_SECRET_PREVIOUS`, `JWT_REFRESH_PEPPER`, `LOCATION_FUZZ_SECRET` `>= 32` chars, `IDENTITY_BAN_PEPPER`, `OTP_*`, `GOOGLE_OAUTH_CLIENT_IDS`, `S3_*`, `S3_FORCE_PATH_STYLE`, `CDN_BASE_URL`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_{TEXT,VISION,EMBED,IMAGE_EMBED}_MODEL`, `EMBEDDING_DIM === 768`, `MOCK_AI_FAULT`, `MAP_*`, `ROUTING_BASE_URL`, `FCM_*`, `FCM_MODE`, `MASKED_CALL_*`, `MCP_*`, `API_INTERNAL_BASE_URL`, `FEATURE_MCP_WRITES`, `OAUTH_ENABLED`, `OAUTH_ISSUER`, `PAYMENT_*`, `GRIEVANCE_OFFICER_*`, `OTEL_*`, `METRICS_AUTH_TOKEN`, `SENTRY_DSN`, `LOG_LEVEL`, `CORS_ALLOWED_ORIGINS`).
  - Enforced fail-closed `ProdConfigSecurityError` on `NODE_ENV === 'production'` whenever `OTP_BYPASS_TEST_CODE`, `MOCK_AI_FAULT`, `AI_PROVIDER === 'mock'`, `OTP_PROVIDER === 'console'`, `FCM_MODE === 'mock'`, `PAYMENT_PROVIDER === 'mock'`, or `MASKED_CALL_PROVIDER === 'mock'` is set.
- **Redacting Pino Logger & Barrel (`packages/config/src/logger.ts`, `packages/config/src/index.ts`):**
  - Implemented `createLogger(options)` emitting structured ISO-timestamp JSON logs while redacting `req.headers.authorization`, `req.headers.cookie`, `req.headers["x-internal-service-token"]`, `body.location`, and top-level / `*.` / `*.*.` wildcards across `authorization`, `cookie`, `otp`, `otpCode`, `code`, `token`, `accessToken`, `refreshToken`, `pat`, `phone`, `phoneE164`, `email`, `secret`, `password`, `exactLocation`, and `location`.
- **Unit Test Suite (`packages/config/test/env.test.ts`):**
  - Added comprehensive Vitest tests covering canonical constants, dev/prod env parsing, service profiles, secret length/missing rejections, all production fail-closed guards, and live Pino stream redaction verification.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `packages/config/package.json`
- `packages/config/tsconfig.json`
- `packages/config/vitest.config.ts`
- `packages/config/src/index.ts`
- `packages/config/src/env.ts`
- `packages/config/src/logger.ts`
- `packages/config/src/constants.ts`
- `packages/config/test/env.test.ts`

**Actual `find packages/config -type f | sort` & `git status --short -- packages/config` Output:**
```text
?? packages/config/
packages/config/package.json
packages/config/src/constants.ts
packages/config/src/env.ts
packages/config/src/index.ts
packages/config/src/logger.ts
packages/config/test/env.test.ts
packages/config/tsconfig.json
packages/config/vitest.config.ts
```
- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

> **Wave `W0` Parallel Coordination Note:** Per Lead/Architect instruction, `pnpm install` was intentionally NOT executed inside this parallel `W0` subagent while sibling `W0` agents populate workspace manifests. Static manifest validation and boundary-import checks were executed post-final-edit; the Lead/Architect runs `pnpm install && pnpm --filter @sellox/config build && pnpm --filter @sellox/config test` at `W0` join.

**Command(s) Executed (post-final-edit):**
```bash
node -e '
const fs = require("node:fs");
const pkg = JSON.parse(fs.readFileSync("packages/config/package.json", "utf8"));
const tsc = JSON.parse(fs.readFileSync("packages/config/tsconfig.json", "utf8"));
console.log("package.json OK:", pkg.name, "exports:", Object.keys(pkg.exports));
console.log("tsconfig.json OK:", tsc.extends, tsc.compilerOptions.rootDir, "->", tsc.compilerOptions.outDir);
'
grep -rn "^import \| from " packages/config/src packages/config/test
```

**Exit Code:** `0`

**Verbatim Output:**
```text
package.json OK: @sellox/config exports: [ '.', './i18n' ]
tsconfig.json OK: ../../tooling/tsconfig/node.json src -> dist
packages/config/src/constants.ts:8: * Zero imports from other @sellox/* packages (leaf node of the DAG).
packages/config/src/constants.ts:202: * Complete canonical Mode metadata table from 00_FOUNDATION_DECISIONS.md §4.1.
packages/config/src/env.ts:1:import { z } from 'zod';
packages/config/src/env.ts:2:import {
packages/config/src/env.ts:6:} from './constants.js';
packages/config/src/index.ts:5: * Zero imports from any other @sellox/* package, Prisma, Fastify, or Redis.
packages/config/src/index.ts:8:export * from './constants.js';
packages/config/src/index.ts:9:export * from './env.js';
packages/config/src/index.ts:10:export * from './logger.js';
packages/config/src/logger.ts:1:import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';
packages/config/src/logger.ts:2:import type { LogLevel, NodeEnv } from './env.js';
packages/config/test/env.test.ts:1:import { Writable } from 'node:stream';
packages/config/test/env.test.ts:2:import { describe, expect, it } from 'vitest';
packages/config/test/env.test.ts:3:import {
packages/config/test/env.test.ts:23:} from '../src/index.js';
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/config`):**
  - `env.ts`: `parseEnv`, `AppEnv`, `ApiEnv`, `WorkersEnv`, `McpEnv`, `DbEnv`, `EnvForProfile`, `ServiceProfile`, `SERVICE_PROFILES`, `ParseEnvOptions`, `ProdConfigSecurityError`, `EnvValidationError`, `NODE_ENV_VALUES`, `LOG_LEVEL_VALUES`, `OTP_PROVIDER_VALUES`, `AI_PROVIDER_VALUES`, `FCM_MODE_VALUES`, `PAYMENT_PROVIDER_VALUES`, `MASKED_CALL_PROVIDER_VALUES`, `MOCK_AI_FAULT_VALUES`.
  - `logger.ts`: `createLogger`, `CreateLoggerOptions`, `Logger`, `DestinationStream`, `LOGGER_REDACT_PATHS`, `DEFAULT_REDACT_CENSOR`.
  - `constants.ts`: `BRAND_CONSTANTS`, `SUPPORTED_LANGUAGES`, `DEFAULT_LANGUAGE`, `DISPLAY_TIMEZONE`, `GEO_SRID`, `EMBEDDING_DIM`, `MAX_PRICE_INR`, `LOCAL_DEV_PORTS`, `IMAGE_VARIANTS`, `MEDIA_LIMITS`, `SAVED_SEARCH_LIMITS`, `ACTIVE_LISTING_LIMITS`, `LISTING_VALIDITY`, `NEW_ACCOUNT_LIMITS`, `RATE_LIMITS`, `TTLS`, `LOCATION_FUZZING`, `TECHNOPARK_CENTER`, `DEFAULT_MAP_CENTER`, `SEARCH_RADIUS_KM`, `PAGINATION`, `PROMOTED_CAPS`, `MODE_KEYS`, `MVP_MODE_KEYS`, `CANONICAL_MODES`, `CANONICAL_MODES_BY_KEY`, `SELLOX_QUOTAS`.
- **Subpath Export Ready for `W1` (`P0-CNTR-03`):** `package.json` already exposes `"./i18n"` pointing to `./dist/i18n/index.js` + `./dist/i18n/index.d.ts`, so `P0-CNTR-03` only needs to add `packages/config/src/i18n/*`.
- **Contract Change Escalations:** `None` (aligned 100% with `00_FOUNDATION_DECISIONS.md v1.1` and `DEC-001`).

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Manifest & boundary verification executed post-final-edit (`pnpm install && pnpm --filter @sellox/config build && pnpm --filter @sellox/config test` deferred to Architect post-`W0` join per coordination rule).
- [x] Zero forbidden cross-layer imports (`02 §3`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) mode labels in `CANONICAL_MODES` match `00 §4.1` verbatim.
