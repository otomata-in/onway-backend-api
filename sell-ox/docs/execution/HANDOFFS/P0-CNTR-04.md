# Handoff Report — P0-CNTR-04: `@sellox/contracts` Phase 0 DTOs, OpenAPI Export & Dart `freezed` Codegen Pipeline

- **WP ID:** `P0-CNTR-04`
- **Wave:** `W1`
- **Agent Role:** `Backend Contracts / Codegen Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:03:00Z`
- **Completed (UTC):** `2026-12-22T10:25:12Z`

---

## 1. Summary of Changes Made

- **`packages/contracts/package.json`:**
  - Pointed `"main"` / `"types"` / `"exports['.']"` to `./dist/index.js` (`./dist/index.d.ts`), preserved `"./core"` (`./dist/core.js`), and added `"openapi:generate": "tsx src/openapi.ts --write"` and `"codegen:dart": "tsx ../../tooling/scripts/gen-dart-contracts.ts"` using workspace-installed `zod`, `@asteasolutions/zod-to-openapi`, and `tsx`.
- **Phase 0 Zod DTOs (`packages/contracts/src/dto/{auth,me,modes,listings,media,index}.ts` & `src/index.ts`):**
  - **`auth.ts` (`04 §2.2`):** `OtpPurposeSchema`, `OtpRequestBodySchema`, `OtpRequestResponseSchema`, `OtpVerifyBodySchema`, `GoogleAuthBodySchema`, `AuthSessionUserSchema`, `AuthSessionResponseSchema`, `RefreshBodySchema`, `RefreshResponseSchema`, `LogoutBodySchema`, `LogoutResponseSchema`.
  - **`me.ts` (`04 §2.2`):** `UserVerificationRecordDtoSchema`, `QuietHoursConfigSchema`, `UserPreferencesDtoSchema`, `UserQuotasDtoSchema`, `UserMeDtoSchema`, `UpdateMePreferencesSchema`, `UpdateMeBodySchema`, `RegisterDeviceBodySchema` (normalizing `'android'|'ANDROID'` -> `DevicePlatform`), `UserDeviceDtoSchema`, `DeleteDeviceResponseSchema`, `DeleteMeBodySchema`, `DeleteMeResponseSchema`, `MeListingsQuerySchema`, `SellerStatsQuerySchema`, `SellerStatsSummaryDtoSchema`.
  - **`modes.ts` (`04 §2.1`, `04 §2.3`, `11 §10.4`):** `HealthStatusDtoSchema`, `ReadinessStatusDtoSchema`, `MetaVersionDtoSchema`, `MetaLegalDtoSchema` (bilingual DPDP/Terms + IT Rules 2021 Grievance Officer), `ModeSummaryDtoSchema` (`ModeSummarySchema` alias), `CategoryNodeDtoSchema`, `LocalitySearchQuerySchema`, `LocalityDtoSchema`.
  - **`listings.ts` (`04 §1.7`, `04 §2.5`, `00 D-21`, `00 D-26`):** `MediaVariantsSchema`, `ListingMediaDtoSchema`, `SellerPublicDtoSchema`, `ListingSellerSummaryDtoSchema`, `ListingCardDtoSchema`, `ListingDetailDtoSchema` (strictly projecting `publicPoint` with zero private `location` or PII fields), `CreateListingDraftBodySchema` & `UpdateListingBodySchema` (enforcing integer INR, `real_estate.* => condition === null`, `GIVEAWAY => priceInr === 0`), `PublishListingBodySchema`, `MarkSoldBodySchema`, `ReserveListingBodySchema`, `CompareListingsQuerySchema`, `CompareListingsResponseSchema`.
  - **`media.ts` (`00 D-07`, `04 §2.6`):** `AllowedUploadMimeSchema` (excluding `image/svg+xml`), `PresignUploadBodySchema` (`<= 15 MB` image, `<= 100 MB` video, `LISTING` requires `listingId`), `PresignUploadResponseSchema`, `CompleteUploadBodySchema`, `CompleteUploadResponseSchema`, `DeleteMediaResponseSchema`, `ReorderMediaBodySchema` (deduplicated UUID check).
- **`packages/contracts/src/openapi.ts` & `packages/contracts/openapi.json` (`04 §7`, `DEC-001 REC-06`):**
  - Registered all canonical enums, value objects, envelopes, errors, category schema dialect models, Phase 0 DTOs (attaching in-place OpenAPI `refId`s for clean normalized `$ref` graphs), and all Phase 0 REST endpoints (`/health`, `/readyz`, `/v1/meta/version`, `/v1/meta/legal`, `/v1/modes`, `/v1/categories`, `/v1/categories/{key}/schema`, `/v1/localities/search`, `/v1/auth/*`, `/v1/me*`, `/v1/listings*`, `/v1/media*`).
  - Emitted deterministic, recursively key-sorted OpenAPI 3.1 JSON to `packages/contracts/openapi.json`.
- **`tooling/scripts/gen-dart-contracts.ts` & `app/lib/core/api/generated/{enums.dart,models.dart,index.dart}` (`07 §6`):**
  - Built a standalone OpenAPI 3.1 -> strict Dart 3 generator emitting enhanced enums (`@JsonValue(...)`, `wireValue`, `toJson()`, `fromJson(Object?)` `switch` expression with `.unknown` fallback, safe keyword escaping e.g. `ItemCondition.newItem`, `CategoryFieldType.enumValue`, `VisibleWhenOperator.inList`) and `@immutable` DTO classes (`const` constructor, `fromJson`, `toJson`, sentinel-backed `copyWith` supporting nullable clearing, `DeepCollectionEquality`-backed `==` and `Object.hashAll` `hashCode`) requiring zero `build_runner` step and adhering to `strict-casts`, `strict-inference`, `strict-raw-types`, `avoid_dynamic_calls`, `always_declare_return_types`, `prefer_null_aware_operators`, and `directives_ordering`.
- **`packages/contracts/test/dto_openapi.test.ts`:**
  - Verified all Phase 0 DTO validations, domain invariants, media security guards, zero private `location`/PII leakage on public listing/seller DTOs and OpenAPI schemas, and byte-for-byte deterministic `openapi.json` parity.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `packages/contracts/package.json`
- `packages/contracts/src/dto/auth.ts`
- `packages/contracts/src/dto/me.ts`
- `packages/contracts/src/dto/modes.ts`
- `packages/contracts/src/dto/listings.ts`
- `packages/contracts/src/dto/media.ts`
- `packages/contracts/src/dto/index.ts`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/openapi.ts`
- `packages/contracts/openapi.json`
- `packages/contracts/test/dto_openapi.test.ts`
- `tooling/scripts/gen-dart-contracts.ts`
- `app/lib/core/api/generated/**`

**Actual `git status --short` Output:**
```text
?? app/lib/core/api/generated/enums.dart
?? app/lib/core/api/generated/index.dart
?? app/lib/core/api/generated/models.dart
?? packages/contracts/openapi.json
?? packages/contracts/package.json
?? packages/contracts/src/dto/auth.ts
?? packages/contracts/src/dto/index.ts
?? packages/contracts/src/dto/listings.ts
?? packages/contracts/src/dto/me.ts
?? packages/contracts/src/dto/media.ts
?? packages/contracts/src/dto/modes.ts
?? packages/contracts/src/index.ts
?? packages/contracts/src/openapi.ts
?? packages/contracts/test/dto_openapi.test.ts
?? tooling/scripts/gen-dart-contracts.ts
```
- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
pnpm --filter @sellox/contracts build && pnpm --filter @sellox/contracts openapi:generate && pnpm --filter @sellox/contracts codegen:dart && pnpm --filter @sellox/contracts test && pnpm --filter @sellox/contracts lint && npx eslint tooling/scripts/gen-dart-contracts.ts
```

**Exit Code:** `0`

**Verbatim Output:**
```text
$ tsc -p tsconfig.json
$ tsx src/openapi.ts --write
$ tsx ../../tooling/scripts/gen-dart-contracts.ts
$ vitest run

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/packages/contracts

 · test/core.test.ts (16)
 ✓ test/core.test.ts (16)
 ✓ test/core.test.ts (16)
 · test/dto_openapi.test.ts (8)
 ✓ test/core.test.ts (16)
 ✓ test/dto_openapi.test.ts (8) 317ms
 ✓ test/core.test.ts (16)
 ✓ test/dto_openapi.test.ts (8) 317ms

 Test Files  2 passed (2)
      Tests  24 passed (24)
   Start at  15:55:09
   Duration  963ms (transform 299ms, setup 0ms, collect 524ms, tests 352ms, environment 0ms, prepare 178ms)

$ eslint src test
```
*(Note: Per Wave `W1` orchestration instructions, `flutter analyze` inside `app/` was deferred to Gate `W1` so sibling Flutter `W1` agents are undisturbed.)*

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/contracts`):**
  - All Phase 0 DTO schemas & TypeScript types under `@sellox/contracts` (`src/dto/{auth,me,modes,listings,media}.ts`), `createSellOxOpenApiRegistry`, `buildOpenApiDocument`, `serializeOpenApiDocument`, `canonicalSortJson`, `getCanonicalOpenApiOutputPath`.
  - Dart barrel `package:sellox/core/api/generated/index.dart` (`enums.dart` + `models.dart`) ready for immediate import by `P0-APP-03` / `P0-APP-05` without waiting on `build_runner`.
- **Dart Reserved-Keyword Enum Member Mappings:**
  - `ItemCondition`: `'NEW'` -> `ItemCondition.newItem` (`@JsonValue('NEW')`)
  - `CategoryFieldType`: `'enum'` -> `CategoryFieldType.enumValue` (`@JsonValue('enum')`)
  - `VisibleWhenOperator`: `'in'` -> `VisibleWhenOperator.inList` (`@JsonValue('in')`)
- **Contract Change Escalations:** `None`

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (for UI/copy WPs).

