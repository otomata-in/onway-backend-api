# HANDOFF — `P1-DOM-02` (`@sellox/domain` Transactional Listing Lifecycle Service)

## Status
DONE (verified against in-memory fake repositories; real Postgres/PostGIS integration tests remain for QA WPs)

## Owned Files Touched
- `packages/domain/package.json` (added workspace deps `@sellox/db`, `@sellox/intelligence`)
- `packages/domain/src/services/listingService.ts`
- `packages/domain/src/services/index.ts`
- `packages/domain/src/index.ts` (added `export * from './services/index.js';`)
- `packages/domain/src/__tests__/listing_service.test.ts`

## Summary of Implementation
- `ListingService` wraps pure `listingMachine` (`createListingDraft`, `transitionListing`) inside a transactional repository (`ListingRepository` / `ListingTx`), with production adapter `createPrismaListingRepository(prisma)` using `SELECT ... FOR UPDATE`, parameterized `ST_Contains` Thiruvananthapuram service boundary check, and optimistic `version` CAS (`WHERE id = $1 AND version = $2`).
- `computeNormalizedAreaSqft` computes `area_sqft_normalized` from `area_sqft` / `area_cent` / `area_acre` / `area_sqm` / `(area, area_unit)` for `real_estate` listings.
- Enforces category schema validation (`assertListingAttributesMatchSchema`), active listing caps (`20` Free / `200` Pro), new-account publish cap (`3/24h`), `>= 1` `READY` photo on publish & renew, and prevents deleting the last `READY` photo on live (`ACTIVE` / `PAUSED` / `RESERVED`) listings.
- Implements `createDraft`, `editListing` (with `ListingPriceHistory` writes), `publishListing`, `duplicateAsDraft`, `pauseListing`, `resumeListing`, `reserveListing`, `releaseReservation`, `markSold`, `renewListing`, `removeListing`, and `deleteListingMedia`.
- `src/machines` and `src/guards` remain untouched and strictly pure (zero I/O).

## Verification Output
Command:
```bash
pnpm --filter @sellox/domain build && pnpm --filter @sellox/domain typecheck && pnpm --filter @sellox/domain lint && pnpm --filter @sellox/domain test:cov
```
Result: Exit code `0`
- `tsc -p tsconfig.json`: passed
- `tsc -p tsconfig.json --noEmit`: passed
- `eslint src`: passed
- `vitest run --coverage`: `Test Files 5 passed (5)`, `Tests 219 passed (219)`
  - Coverage (`All files`): `99.94% Stmts | 98.36% Branch | 100% Funcs | 99.94% Lines`
- Forbidden-import check (`fastify|bullmq|socket.io|@modelcontextprotocol/sdk|next`): `CLEAN: no forbidden imports`

## Notes & Limitations
- Unit tests in `src/__tests__/listing_service.test.ts` use an in-memory `FakeListingRepo` (not the live Postgres database at `127.0.0.1:5436/sellox`).
- `createPrismaListingRepository` is provided for production Fastify/worker wiring and compiles cleanly against `@sellox/db`.
- No Contract Change Requests filed.
