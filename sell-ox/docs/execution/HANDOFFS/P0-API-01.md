# Handoff Report — P0-API-01: Fastify 5 App Builder, Server Lifecycle, Core Plugins & `openapi.ts`

- **WP ID:** `P0-API-01`
- **Wave:** `W1`
- **Agent Role:** `Backend Core API Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:02:51Z`
- **Completed (UTC):** `2026-12-22T10:22:00Z`

---

## 1. Summary of Changes Made

- **Workspace & Toolchain Configuration (`api/package.json`, `api/tsconfig.json`, `api/vitest.config.ts`):**
  - Initialized `@sellox/api` (`"type": "module"`) extending `../tooling/tsconfig/node.json` with Wave `W1` workspace dependencies (`@sellox/config`, `@sellox/contracts`) and Fastify 5 runtime stack (`fastify@^5.2.0`, `@fastify/cors`, `@fastify/helmet`, `@fastify/swagger`, `fastify-plugin`, `fastify-type-provider-zod`, `ioredis`, `bullmq`, `jose`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `socket.io`, `@socket.io/redis-adapter`, `zod`).
- **Telemetry, Correlation & Bilingual Locale Negotiation (`api/src/plugins/otel.ts` — `00 §8`, `02 §4.1`, `02 §6.5`, `04 §1.3`):**
  - Extracts valid client `X-Request-Id` (`<= 64` safe ASCII chars) or generates UUID v4, parses/propagates W3C `traceparent` (`req.traceId`, `req.spanId`, `req.traceparent`), parses quality-weighted `Accept-Language` into `req.locale` (`'en' | 'ml'`), binds `{ requestId, traceId, spanId }` onto Pino child request loggers, and echoes `X-Request-Id` on every response.
- **Zod Schema Compiler & Validation Detail Extractor (`api/src/plugins/zod.ts` — `00 D-03`, `04 §1.5`, `04 §7.1`):**
  - Wires `validatorCompiler` and `serializerCompiler` from `fastify-type-provider-zod` and extracts structured `ApiErrorDetail[]` (`{ field, issue, message }`) from `FST_ERR_VALIDATION` and `ZodError` causes.
- **Canonical Error & Not-Found Serializer (`api/src/plugins/error-handler.ts` — `00 §8`, `02 §4.1`, `04 §1.5`):**
  - Registers Fastify `setErrorHandler` and `setNotFoundHandler`, mapping `ApiHttpError`, Zod `FST_ERR_VALIDATION`, malformed JSON, `413`/`415`/`429`, duck-typed `DomainError` (`code: ErrorCode`), and Prisma `P2002`/`P2025` to `{ error: { code, message, localizedMessage, details, requestId } }` using `ERROR_HTTP_STATUS` from `@sellox/contracts/core`, with bilingual (`en`/`ml`) message catalog and production `500 INTERNAL_ERROR` stack/detail masking.
- **Redis Client & Atomic Sliding-Window Store (`api/src/plugins/redis.ts` — `00 D-06`, `02 §4.1`):**
  - Decorates `app.redis` (`RedisLike`) backed by `ioredis` in runtime or injectable deterministic `InMemoryRedis` (supporting `SET NX/XX/EX/PX`, TTL clock advancement, and atomic `SLIDING_WINDOW_LUA_SCRIPT` evaluation) for zero-network unit tests.
- **Sliding-Window Bucket Rate Limiter (`api/src/plugins/rate-limit.ts` — `00 §8`, `00 §14`, `04 §1.3`, `04 §1.6`):**
  - Enforces canonical buckets (`RATE_DEFAULT` `120` auth / `60` anon RPM, `RATE_AUTH_OTP`, `RATE_AUTH_VERIFY`, `RATE_WRITE`, `RATE_CHAT_MSG`, `RATE_SEARCH`, `RATE_AI`, `RATE_REPORT`), emitting `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` headers and `Retry-After` on `429 RATE_LIMITED`.
- **JWT (`HS256` + Rotation) & Internal Service Authentication (`api/src/plugins/auth.ts` — `00 D-20`, `02 §6.1`, `04 §1.3`):**
  - Verifies access JWTs via `jose` against active `JWT_ACCESS_SECRET` with transparent fallback to `JWT_ACCESS_SECRET_PREVIOUS` during key rollover, distinguishing `401 TOKEN_EXPIRED` vs `401 UNAUTHORIZED`. Decorates `req.authUser` (`{ userId, role, sessionId } | null`), `req.internalActorUserId`, `app.authenticate`, `app.optionalAuth`, `app.requireRole(...roles)`, `app.internalServiceAuth` (constant-time `crypto.timingSafeEqual` over SHA-256 digests + byte-length verification against `MCP_INTERNAL_SERVICE_TOKEN` with comma-separated rotation support), and `signAccessToken(...)`.
- **HTTP Idempotency & Raw Body Preservation (`api/src/plugins/idempotency.ts` — `00 §8`, `02 §6.4`, `04 §1.2–1.3`):**
  - Preserves wire UTF-8 JSON bytes on `req.rawBody` and enforces `Idempotency-Key` on opted-in mutating routes (`config.idempotency` or `app.idempotency` / `app.requireIdempotency`): hashes `(actorScope, method, url, rawBody)` with SHA-256, acquires atomic `SET ... NX` `IN_PROGRESS` lock (`409 CONFLICT` on concurrent duplicate), replays cached status + JSON body with `X-Idempotency-Replayed: true` on exact retry, rejects payload reuse mismatches with `409 CONFLICT`, and releases lock on `>= 400` failures.
- **S3 / R2 / MinIO Presigner & Lazy BullMQ Queue Registry (`api/src/plugins/s3.ts`, `api/src/plugins/queues.ts` — `00 D-07`, `00 §10`, `00 §14`):**
  - Decorates `app.s3` (`S3Client` with `forcePathStyle`, `createPresignedPutUrl` rejecting `image/svg+xml` with `415` and oversized payloads with `413`, and `headObject`, mockable via `options.s3`).
  - Decorates `app.queues` (lazy BullMQ `Queue` producers keyed by `QUEUE_NAMES` validating payloads via `parseQueueJobPayload`, mockable via `options.queues` and closed on `onClose`).
- **OpenAPI 3.1, App Builder & Graceful Server Lifecycle (`api/src/openapi.ts`, `api/src/app.ts`, `api/src/server.ts` — `00 §7`, `02 §4.1`, `04 §7.1`):**
  - Registers `@fastify/swagger` OpenAPI `3.1.0` with `jsonSchemaTransform`, wires all core plugins in canonical order inside `buildApp(opts)` plus baseline `GET /health`, and implements single-flight `SIGINT`/`SIGTERM` draining in `startServer()`.
- **Unit Test Suite (`api/test/core_plugins.test.ts`):**
  - Comprehensive `app.inject()` tests with injected `InMemoryRedis`, `InMemoryQueueRegistry`, and `InMemoryS3Service` covering `X-Request-Id`, `traceparent`, `Accept-Language: ml`, JWT `authenticate`/`optionalAuth`/secret rotation/`requireRole`/`internalServiceAuth`, `RateLimit-*` + `429 Retry-After` + window recovery, `Idempotency-Key` replay vs body mismatch vs in-flight `409 CONFLICT`, Zod `400 VALIDATION_ERROR`, duck-typed `DomainError`, prod `500` masking, `404 NOT_FOUND`, S3 MIME/size guards, queue validation, and OpenAPI `3.1.0` output.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**

- `api/package.json`
- `api/tsconfig.json`
- `api/vitest.config.ts`
- `api/src/app.ts`
- `api/src/server.ts`
- `api/src/openapi.ts`
- `api/src/plugins/auth.ts`
- `api/src/plugins/error-handler.ts`
- `api/src/plugins/idempotency.ts`
- `api/src/plugins/otel.ts`
- `api/src/plugins/rate-limit.ts`
- `api/src/plugins/redis.ts`
- `api/src/plugins/s3.ts`
- `api/src/plugins/zod.ts`
- `api/src/plugins/queues.ts`
- `api/test/core_plugins.test.ts`
- `docs/execution/HANDOFFS/P0-API-01.md`

**Actual `git status --short` Output (scoped to WP-owned paths):**

```text
?? api/package.json
?? api/src/app.ts
?? api/src/openapi.ts
?? api/src/plugins/auth.ts
?? api/src/plugins/error-handler.ts
?? api/src/plugins/idempotency.ts
?? api/src/plugins/otel.ts
?? api/src/plugins/queues.ts
?? api/src/plugins/rate-limit.ts
?? api/src/plugins/redis.ts
?? api/src/plugins/s3.ts
?? api/src/plugins/zod.ts
?? api/src/server.ts
?? api/test/core_plugins.test.ts
?? api/tsconfig.json
?? api/vitest.config.ts
?? docs/execution/HANDOFFS/P0-API-01.md
```

- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

> **Wave `W1` Coordination Note:** Per Architect coordination rules for parallel Wave `W1` execution, `pnpm install` was intentionally **not** run inside this subagent; the Architect executes `pnpm install && pnpm --filter @sellox/api build && pnpm --filter @sellox/api test` at Gate `W1`. Monorepo ESLint (`--max-warnings=0`, including `tooling/eslint/boundaries.mjs` DAG checks) and Prettier formatting checks were executed post-final-edit against all `api/` files using the workspace root toolchain.

**Command(s) Executed (post-final-edit):**

```bash
./node_modules/.bin/eslint api/src api/test --max-warnings=0 && ./node_modules/.bin/prettier --check "api/**/*.{ts,json}"
```

**Exit Code:** `0`

**Verbatim Output:**

```text
Checking formatting...
api/package.json
api/src/app.ts
api/src/openapi.ts
api/src/plugins/auth.ts
api/src/plugins/error-handler.ts
api/src/plugins/idempotency.ts
api/src/plugins/otel.ts
api/src/plugins/queues.ts
api/src/plugins/rate-limit.ts
api/src/plugins/redis.ts
api/src/plugins/s3.ts
api/src/plugins/zod.ts
api/src/server.ts
api/test/core_plugins.test.ts
api/tsconfig.json
api/vitest.config.ts
All matched files use Prettier code style!
```

**Gate `W1` Post-Install Verification Command Ready for Architect:**

```bash
pnpm install && pnpm --filter @sellox/api build && pnpm --filter @sellox/api test test/core_plugins.test.ts
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/api` / `api/src/app.ts`):**
  - `buildApp(opts?: BuildAppOptions)` (`opts.registerBaselineHealth: false` available when `P0-API-02` registers full `modules/health/routes.ts` owning `/health`, `/healthz`, `/readyz`).
  - `startServer(opts?: StartServerOptions)` in `api/src/server.ts`.
  - Fastify instance decorators: `app.config` (`ApiEnv`), `app.redis` (`RedisLike`), `app.consumeRateLimit(...)`, `app.authenticate`, `app.optionalAuth`, `app.requireRole(...roles)`, `app.internalServiceAuth`, `app.signAccessToken(...)`, `app.idempotency`, `app.requireIdempotency`, `app.s3` (`S3Service`), `app.queues` (`QueueRegistry`).
  - Fastify request decorators: `req.requestId`, `req.traceId`, `req.spanId`, `req.traceparent`, `req.locale` (`'en' | 'ml'`), `req.authUser` (`{ userId, role, sessionId, lang? } | null`), `req.internalActorUserId`, `req.rawBody`.
  - Route `config` extensions: `config: { rateLimit?: false | RateLimitBucketId | RouteRateLimitConfig, idempotency?: boolean | 'required' | RouteIdempotencyOptions }`.
  - Test helpers/errors: `ApiHttpError`, `signAccessToken`, `verifyAccessToken`, `createInMemoryRedis`, `createInMemoryQueueRegistry`, `createInMemoryS3Service`, `getOpenApiDocument`.
- **Open Assumptions or Deferred Edge Cases:**
  - Wave `W2` (`P0-API-02`, `P0-API-03`) will add `@sellox/db` and `@sellox/domain` dependencies to `api/package.json`; `error-handler.ts` already duck-types `DomainError` (`code: ErrorCode`) and Prisma `P2002`/`P2025` codes so domain errors map to `ERROR_HTTP_STATUS` out of the box.
- **Contract Change Escalations (if any):** `None`

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Post-final-edit ESLint (`--max-warnings=0` + boundary rules) and Prettier checks passed with exit code `0` (`pnpm install` deferred to Gate `W1` per Architect instruction).
- [x] Zero forbidden cross-layer imports (`02 §3`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) error message parity respected across all 20 canonical `ErrorCode`s.
