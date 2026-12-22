# Handoff Report — P0-APP-03: Flutter `core/api` (7-Interceptor `Dio` Pipeline) & `core/storage`

- **WP ID:** `P0-APP-03`
- **Wave:** `W1`
- **Agent Role:** `Flutter Networking & Storage Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:02:51Z`
- **Completed (UTC):** `2026-12-22T10:21:45Z`

---

## 1. Summary of Changes Made

- **Canonical Endpoints (`app/lib/core/api/endpoints.dart` — `00 §7`, `DEC-001`, `04 §2`):**
  - Implemented `Endpoints` constants and URI-encoded path builders covering root probes (`/health`, `/healthz`, `/readyz`), `/v1/meta/version`, `/v1/auth/*`, `/v1/me/*`, `/v1/verification/*` (`REC-03`), `/v1/modes`, `/v1/categories`, `/v1/localities/search`, `/v1/feed`, `/v1/listings/*` (including `/pause` `REC-05`, `/compare`, `/analytics`), `/v1/media/*`, `/v1/search*`, `/v1/map/*`, `/v1/watchlist*`, `/v1/saved-searches*`, `/v1/conversations*`, `/v1/offers*`, `/v1/visits*`, `/v1/safe-meet-spots`, `/v1/users*`, `/v1/reports`, `/v1/grievances`, `/v1/notifications*`, `/v1/intel/*`, `/v1/ai/*`, `/v1/agent-actions*`, `/v1/boost-plans`, and `/v1/payments/webhook`, plus `Endpoints.normalizeBaseUrl` so trailing `/v1` in `AppEnv.apiBaseUrl` resolves both root probes and `/v1/*` paths cleanly.
- **Sealed Failure Hierarchy & Envelopes (`app_failure.dart`, `models/api_envelope.dart`, `models/token_pair.dart` — `00 §8`, `00 D-20`, `04 §1.4–1.5`):**
  - Authored `ApiErrorCode` (all 20 canonical `00 §8` wire codes + forward-compatible `unknown`) and sealed `AppFailure` subtypes (`ValidationFailure`, `OtpFailure`, `AuthFailure`, `PermissionFailure`, `NotFoundFailure`, `ConflictFailure`, `ApprovalRequiredFailure`, `PayloadMediaFailure`, `RateLimitFailure`, `ServerFailure`, `NetworkFailure`, `TimeoutFailure`, `CancelledFailure`) extracting `requestId`, `localizedMessage` (`en`/`ml`), `details[]` field maps, and `Retry-After` / `RateLimit-Reset` `retryAfterSeconds`.
  - Authored `ApiEnvelope<T>`, `PaginationMeta`, `ApiErrorDetail`, `ApiErrorPayload`, `AuthTokens` (`typedef TokenPair`), `SessionExpiredReason`, and `TokenStoreDelegate` (`CallbackTokenStoreDelegate` + `InMemoryTokenStoreDelegate`) so Wave `W2` `TokenVault` (`P0-APP-05`) plugs straight into `tokenStoreDelegateProvider`.
- **7-Interceptor `Dio` Pipeline & Bare Storage `Dio` (`interceptors/*`, `dio_providers.dart` — `00 D-07`, `07 §5.1–5.2`, `08 §0 #2`):**
  - Registered in exact canonical order on `apiDioProvider` (`createApiDio`):
    1. `RequestIdInterceptor` (`X-Request-Id: req_<uuidV4>`, preserved across retries).
    2. `LocaleAndPlatformInterceptor` (`Accept-Language: en|ml` bound live to `localeProvider`, `X-Client: sellox-app/<semver>`, `X-Client-Platform`, `X-App-Version`, `X-Device-Id`).
    3. `AuthBearerInterceptor` (`Authorization: Bearer <accessToken>` unless `skipAuth == true`).
    4. `QueuedTokenRefreshInterceptor` (synchronous pre-`await` single-flight `Completer` mutex on `401 UNAUTHORIZED`/`TOKEN_EXPIRED`: concurrent 401s share a single `POST /v1/auth/refresh`, rotate tokens in `TokenStoreDelegate`, and replay in parallel; on refresh `401`/`403` clears tokens and fires `onSessionExpired` once).
    5. `IdempotencyKeyInterceptor` (attaches `Idempotency-Key` UUID v4 on `POST`/`PATCH`/`PUT`/`DELETE`, preserving existing keys across refresh replays and retries).
    6. `ApiErrorMapperInterceptor` (converts error responses + headers into typed `AppFailure` on `DioException.error`).
    7. `RetryInterceptor` (bounded jittered exponential backoff strictly on idempotent `GET`/`HEAD` or requests carrying `Idempotency-Key` for transient timeouts/connection errors or HTTP `502`/`503`/`504`, honoring `CancelToken`).
  - Implemented `storageDioProvider` (`createStorageDio`) with zero auth/telemetry interceptors for direct R2/MinIO presigned `PUT` uploads.
- **Local Storage (`prefs_provider.dart`, `disk_json_cache.dart` — `07 §3.1`, `07 §9.3`):**
  - Implemented `SellOxPrefKeys`, `prefsProvider` (`sharedPreferencesProvider`), and `sharedPreferencesFutureProvider`.
  - Implemented `DiskJsonCache` (`diskJsonCacheProvider`, `draftDiskJsonCacheProvider`) storing JSON + `etag` + `schemaVersion` + `updatedAt` + `lastValidatedAt` atomically via temp-file flush + rename under `ApplicationSupportDirectory`, with automatic in-memory fallback when platform channels are absent in widget tests.
- **Unit Test Suite (`app/test/unit/core/dio_refresh_test.dart`):**
  - Verifies 5 concurrent `401` requests execute `POST /v1/auth/refresh` **exactly once** and all 5 replay and succeed; refresh `401` reuse failure triggers `onSessionExpired` **once**; `Idempotency-Key` is preserved across refresh replays and `503` retries while `429` never retries; all 20 canonical `ErrorCode`s map cleanly; `storageDioProvider` sends zero auth headers; and `DiskJsonCache` writes atomically with widget-test fallback.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `app/lib/core/api/dio_providers.dart`
- `app/lib/core/api/endpoints.dart`
- `app/lib/core/api/app_failure.dart`
- `app/lib/core/api/interceptors/*`
- `app/lib/core/api/models/*`
- `app/lib/core/storage/disk_json_cache.dart`
- `app/lib/core/storage/prefs_provider.dart`
- `app/test/unit/core/dio_refresh_test.dart`

**Actual `git status --short --untracked-files=all` Output (for `P0-APP-03` owned paths):**
```text
?? app/lib/core/api/app_failure.dart
?? app/lib/core/api/dio_providers.dart
?? app/lib/core/api/endpoints.dart
?? app/lib/core/api/interceptors/api_error_mapper_interceptor.dart
?? app/lib/core/api/interceptors/auth_bearer_interceptor.dart
?? app/lib/core/api/interceptors/idempotency_key_interceptor.dart
?? app/lib/core/api/interceptors/locale_and_platform_interceptor.dart
?? app/lib/core/api/interceptors/queued_token_refresh_interceptor.dart
?? app/lib/core/api/interceptors/request_id_interceptor.dart
?? app/lib/core/api/interceptors/retry_interceptor.dart
?? app/lib/core/api/models/api_envelope.dart
?? app/lib/core/api/models/token_pair.dart
?? app/lib/core/storage/disk_json_cache.dart
?? app/lib/core/storage/prefs_provider.dart
?? app/test/unit/core/dio_refresh_test.dart
```
- **Out-of-Scope Files Modified:** `None` (`app/lib/core/api/generated/**` and `app/pubspec.yaml` completely untouched).

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/core/api/dio_providers.dart lib/core/api/endpoints.dart lib/core/api/app_failure.dart lib/core/api/interceptors lib/core/api/models lib/core/storage lib/core/router lib/core/location && flutter test --reporter compact test/unit/core/dio_refresh_test.dart test/unit/core/geo_and_deeplink_test.dart
```

**Exit Code:** `0`

**Verbatim Output:**
```text
Analyzing 8 items...
No issues found! (ran in 3.6s)
00:02 +16: All tests passed!
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:**
  - `package:sellox/core/api/endpoints.dart`: `Endpoints`
  - `package:sellox/core/api/app_failure.dart`: `ApiErrorCode`, `AppFailure`, `ValidationFailure`, `OtpFailure`, `AuthFailure`, `PermissionFailure`, `NotFoundFailure`, `ConflictFailure`, `ApprovalRequiredFailure`, `PayloadMediaFailure`, `RateLimitFailure`, `ServerFailure`, `NetworkFailure`, `TimeoutFailure`, `CancelledFailure`
  - `package:sellox/core/api/models/api_envelope.dart`: `ApiEnvelope<T>`, `PaginationMeta`, `ApiErrorDetail`, `ApiErrorPayload`
  - `package:sellox/core/api/models/token_pair.dart`: `AuthTokens` (`TokenPair`), `SessionExpiredReason`, `TokenStoreDelegate`, `CallbackTokenStoreDelegate`, `InMemoryTokenStoreDelegate`
  - `package:sellox/core/api/dio_providers.dart`: `ClientPlatformMetadata`, `clientPlatformMetadataProvider`, `tokenStoreDelegateProvider`, `apiBaseUrlProvider`, `createApiDio`, `createStorageDio`, `apiDioProvider`, `storageDioProvider`
  - `package:sellox/core/storage/prefs_provider.dart`: `SellOxPrefKeys`, `prefsProvider`, `sharedPreferencesProvider`, `sharedPreferencesFutureProvider`
  - `package:sellox/core/storage/disk_json_cache.dart`: `CachedJsonEntry`, `DiskJsonCache`, `diskJsonCacheProvider`, `draftDiskJsonCacheProvider`
- **Downstream Integration Note for `W2` (`P0-APP-05`):** Override `tokenStoreDelegateProvider` with `TokenVault` + `AuthStateNotifier` callbacks and override `prefsProvider` in `main.dart` `ProviderScope` before `runApp`.
- **Contract Change Escalations:** `None`.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (`Accept-Language: en|ml` + `localizedMessage` propagation).

