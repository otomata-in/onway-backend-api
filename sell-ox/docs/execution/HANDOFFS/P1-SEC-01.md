# Handoff — `P1-SEC-01` (OWASP API Top-10 & Privacy Leak Security Suite)

## Files Touched
- `api/test/security/owasp_p1.test.ts` (new)

## What Was Verified
Live `buildApp()` against PostgreSQL 16 + PostGIS (`127.0.0.1:5436/sellox`) and Redis (`127.0.0.1:6382`), cleaning up only synthetic rows created by this suite in `afterAll`:

**Result: 9 / 9 PASS (100%)**

- **API1 — BOLA / IDOR:**
  - User B blocked (`403`/`404`) from reading, updating, publishing, and deleting User A's `DRAFT` listing.
  - User B blocked (`403`/`404`) from deleting or reordering User A's `listing_media`.
  - User B blocked (`403`/`404`) from reading or posting messages in User A's conversation.
- **API3 — Mass Assignment:**
  - `PATCH /v1/me` rejects/ignores `{ role: 'ADMIN', status: 'SUSPENDED', quotaTier: 'PRO', trustScore: 100 }` (DB remains `USER`, `ACTIVE`, `FREE`).
  - `POST /v1/listings` rejects/ignores `{ status: 'ACTIVE', sellerId: userBId }` (DB remains `DRAFT`, owned by User A).
- **API5 — BFLA:**
  - Regular `USER` receives `403 FORBIDDEN` on `GET /v1/admin/moderation/queue`, `GET /v1/admin/metrics`, `POST /v1/admin/listings/:id/moderate`, and `POST /v1/admin/users/:id/suspend`.
- **API8 — SQLi & Upload Safety:**
  - JSONB `attr.*` SQLi payloads (`brand') OR 1=1--`, `foo;DROP TABLE users--`) rejected with `400 VALIDATION_ERROR` on both `/v1/search` and `/v1/map/listings`.
  - `image/svg+xml` upload presign request rejected with `415 UNSUPPORTED_MEDIA_TYPE`.
- **Zero PII & Private Location Leak Sweep:**
  - `assertNoLeakedPiiOrLocation` passes cleanly across `GET /v1/map/listings`, `GET /v1/search`, `GET /v1/listings/:id`, `GET /v1/intel/market-stats`, and `GET /v1/users/:userId`.

## Open Items
- None for `P1-SEC-01`.
