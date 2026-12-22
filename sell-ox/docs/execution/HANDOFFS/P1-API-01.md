# Handoff — `P1-API-01` (API Media Routes)

- **Status:** Completed (awaiting W5 `P1-API-11` registration into `api/src/app.ts`)
- **Date:** 2026-12-22
- **Wave:** `W3`

## Owned Files Created
- [service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/media/service.ts)
- [routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/media/routes.ts)
- [media_map_rt.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/media_map_rt.test.ts) (shared suite for `P1-API-01/02/03`)

`api/src/app.ts` was **not** modified (reserved for W5 `P1-API-11`).

## Summary
- `POST /v1/media/upload-url` (`201 Created`): Authenticated, `RATE_WRITE`, `Idempotency-Key` enabled. Validates MIME (`415 UNSUPPORTED_MEDIA_TYPE` for non-image, `image/svg+xml`, and Phase 1 video) and size (`413 PAYLOAD_TOO_LARGE` for `> 15 MB` images), checks listing ownership (`403 FORBIDDEN`) and active image cap (`>= 15` → `400 VALIDATION_ERROR`), issues 10-minute (`600s`) presigned R2/MinIO PUT URL for `raw/{userId}/{mediaId}.{ext}`, and inserts `ListingMedia` row in `UPLOADING` status.
- `POST /v1/media/:id/complete` (`202 Accepted`): Ownership + `UPLOADING` state check, `HeadObject` existence and byte-size check, transitions to `PROCESSING`, and enqueues `media.process`.
- `DELETE /v1/media/:id` (`200 OK`): Delegates to `ListingService.deleteListingMedia` (locks parent `Listing` `FOR UPDATE`, prevents deleting last `READY` photo on live listing with `409 INVALID_STATE_TRANSITION`).
- `PATCH /v1/listings/:id/media/order` (`200 OK`): Verifies owner and exact media ID set match (`400 VALIDATION_ERROR` on mismatch), updates `sortOrder` inside `$transaction`, and returns ordered `ListingMediaDto[]`.

## Verification Output
Command:
```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && pnpm --filter @sellox/api test test/media_map_rt.test.ts
```
Result: Exit code `0`
- `tsc -p tsconfig.json`: passed
- `tsc -p tsconfig.json --noEmit`: passed
- `eslint src test`: passed
- `vitest run test/media_map_rt.test.ts`: `Test Files 1 passed (1)`, `Tests 10 passed (10)` (`P1-API-01`: 5/5 passed)

## Open Contract Change Requests
None.

