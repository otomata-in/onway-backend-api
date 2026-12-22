# Handoff: P2-API-04 — Public Q&A, Video Policy & Polygon Saved Searches

## Summary
Implemented public listing Q&A routes with zero-PII projections and owner-only answering, strict listing video upload policy validation, and GeoJSON polygon saved search validation + route.

## Files Created
- [api/src/modules/questions/service.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/questions/service.ts) — `QuestionsApiService` (public list, authenticated non-owner ask, owner-only answer, zero-PII author projection).
- [api/src/modules/questions/routes.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/questions/routes.ts) — `GET/POST /v1/listings/:id/questions`, `POST /v1/questions/:id/answer`.
- [api/src/modules/media/videoPolicy.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/media/videoPolicy.ts) — `validateVideoUploadPolicy` & `assertListingVideoQuota` (`1` video/listing, `<= 60s`, `<= 100 MB`, MP4/MOV/WebM).
- [api/src/modules/saved-searches/polygon.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/saved-searches/polygon.ts) — `SavedSearchPolygonSchema`, `validateSavedSearchPolygon`, `createPolygonSavedSearch`, and `POST /v1/saved-searches/polygon`.
- [api/test/p2_core_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_core_apis.test.ts) — tests covering Q&A owner guard, video policy bounds, and closed GeoJSON polygon validation/creation.

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together after `P2-API-03/05/06`.
