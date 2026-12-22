# Handoff: P2-API-01 — Structured Offers & Masked Calls

## Summary
Implemented structured negotiation offer endpoints backed by `@sellox/domain`'s `OfferService` and a privacy-preserving masked-call initiation endpoint that never exposes raw `phoneE164`.

## Files Created
- [api/src/modules/offers/service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/offers/service.ts) — `createPrismaOfferRepository` (transactional `FOR UPDATE` locking + CAS updates) and `OffersApiService`.
- [api/src/modules/offers/routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/offers/routes.ts) — Fastify 5 routes:
  - `POST /v1/conversations/:id/offers` (`app.authenticate`, `idempotency: true`)
  - `GET /v1/conversations/:id/offers` (`app.authenticate`, participants only)
  - `POST /v1/offers/:id/accept` (`dealStage: 'AGREED'`)
  - `POST /v1/offers/:id/decline`
  - `POST /v1/offers/:id/counter`
  - `POST /v1/offers/:id/withdraw`
- [api/src/modules/conversations/maskedCall.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/conversations/maskedCall.ts) — `POST /v1/conversations/:id/call` using `MASKED_CALL_PROVIDER` env with safe `MockMaskedCallProvider` fallback returning synthetic virtual numbers (`+918040XXXXXX`).
- [api/test/p2_core_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_core_apis.test.ts) — unit/route tests for auth, participant guards, offer lifecycle routes, and zero-PII masked calls.

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together after `P2-API-03/05/06`.
