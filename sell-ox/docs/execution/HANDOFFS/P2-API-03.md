# Handoff: P2-API-03 — AI Listing Draft, Visual Image Search & In-App Assistant SSE

## Summary
Implemented async AI listing draft creation/polling, validated SSE assistant streaming, and visual image similarity search backed by `@sellox/intelligence`.

## Files Created
- [api/src/modules/ai/listingDraft.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/ai/listingDraft.ts) — `POST /v1/ai/listing-draft` (`app.authenticate`, `idempotency: true`, `RATE_AI`), persists `AiJob` (`QUEUED`), enqueues `ai.listing_draft` via injectable producer (defaults to `app.queues.enqueue`), returns `202`.
- [api/src/modules/ai/jobs.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/ai/jobs.ts) — `GET /v1/ai/jobs/:id` (`app.authenticate`), owner-scoped status/suggestion poll (`403` for non-owner, `404` if missing).
- [api/src/modules/ai/chat.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/ai/chat.ts) — `POST /v1/ai/chat` (`app.authenticate`, `RATE_AI`), streams `text/event-stream` emitting schema-validated `AiChatSseEventDto` frames (`text_delta`, `listing_cards`, `hitl_confirm`, `done`, `error`).
- [api/src/modules/search/image.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/search/image.ts) — `POST /v1/search/image`, strictly allows `image/jpeg|png|webp`, rejects SVG (including spoofed SVG bytes) and non-image MIME types with `415`, embeds via `@sellox/intelligence`, and runs injectable similarity search.

## Dependencies Updated
- Added `@sellox/intelligence: workspace:*` to `api/package.json`.

## Tests
- Covered in [api/test/p2_ai_hitl_boosts_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_ai_hitl_boosts_apis.test.ts) (`202` draft job + owner-scoped poll, `415` on SVG/non-image, SSE framing).

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together in one step.
