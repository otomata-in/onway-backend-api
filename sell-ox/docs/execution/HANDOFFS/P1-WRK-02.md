# Handoff Report — P1-WRK-02: Workers Media Pipeline (`mediaProcess` + `mediaGc`)

- **WP ID:** `P1-WRK-02`
- **Wave:** `W3`
- **Agent Role:** Backend Media Pipeline Engineer
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T11:44:57Z`
- **Completed (UTC):** `2026-12-22T11:47:15Z`

---

## 1. Summary of Changes Made

- **`workers/src/lib/phash.ts`:** Implemented 64-bit separable 2D DCT-II perceptual hash (`computePhash64(input)` returning 16-char lowercase hex, top-left `8×8` low-frequency block with DC bit cleared for brightness invariance), `phashHexToBigInt`, `hammingDistanceHex`, `splitPhashHexSignedBands`, `DUPLICATE_PHASH_MAX_DISTANCE` (`6`), and re-exported `splitPhashSignedBands` from `@sellox/db` for PostgreSQL `phash_band0..3` compatibility (`04 §3.4`, `11 §6.2`).
- **`workers/src/processors/mediaProcess.ts`:** Implemented `processMediaJob` + `createPrismaMediaProcessRepository` + zero-dependency helpers:
  - `inspectMediaMagicBytes`: verifies genuine `JPEG`/`PNG`/`WebP` (and `mp4` `ftyp`) headers; explicitly rejects SVG/XML/HTML disguises (`SVG_NOT_ALLOWED`), empty files (`EMPTY_FILE`), and invalid headers (`INVALID_MAGIC_BYTES`), marking DB `REJECTED` and deleting the raw S3 object (`00 D-07`, `04 §3.2`).
  - `extractCapturedAtFromExif`: minimal TIFF/EXIF parser reading only `DateTimeOriginal` (`0x9003`), `DateTimeDigitized` (`0x9004`), or `DateTime` (`0x0132`); strictly ignores GPS, Make/Model, serial numbers, and XMP/IPTC tags (`00 §10`, `04 §3.4`).
  - `sharp` rendering pipeline with `.rotate()` and `.toColorspace('srgb')` and **never** calling `.withMetadata()`, unconditionally stripping all EXIF/GPS/XMP/IPTC metadata. Emits `thumb_320.webp`, `card_720.webp`, and `full_1440.webp` (`DEC-001`, `IMAGE_VARIANTS`) with immutable `Cache-Control` via `workers/src/lib/s3.ts` (`AVATAR` emits `320×320` cover `thumb_320.webp` only).
  - Pure-TypeScript `encodeBlurHashFromRgba` (`4×3` components) producing Base83 BlurHash strings without extra npm dependencies.
  - Marks `READY` with `phash`, `phashBands`, `blurhash`, `capturedAt`, and triggers `listing.risk_scan` (`trigger: 'MEDIA_READY'`) with propagated `_otel` context when the parent listing is `ACTIVE`.
- **`workers/src/processors/mediaGc.ts`:** Implemented `processMediaGcJob` + `createPrismaMediaGcRepository` sweeping `UPLOADING` media orphans older than `24h` (`MEDIA_GC_UPLOADING_MAX_AGE_HOURS = 24`, configurable), deleting raw S3 objects and orphan DB rows with `dryRun` support (`04 §3.5`, `04 §5.2`).
- **`workers/src/schedulers/mediaGcScheduler.ts`:** Implemented `registerMediaGcScheduler` upserting the singleton BullMQ Job Scheduler (`media-gc-singleton`) on `media.gc` with cron `0 */6 * * *` (UTC).
- **`workers/test/media_unit.test.ts`:** Added 8 unit tests using real `sharp`-generated PNG/JPEG/WebP buffers covering magic-byte checks (incl. SVG disguised as `.jpg` → `REJECTED`), EXIF `capturedAt` extraction & GPS/device stripping, `320`/`720`/`1440` WebP dimensions & `AVATAR` behavior, `listing.risk_scan` trigger on `ACTIVE` listings, 64-bit `pHash` stability across resize/re-encode (Hamming distance `<= 6`) and separation of distinct images, `mediaGc` orphan sweep (`dryRun` + actual), and `mediaGcScheduler` singleton registration.

## 2. Owned Files Verification

**Expected Owned Files/Folders:**
- `workers/src/lib/phash.ts`
- `workers/src/processors/mediaProcess.ts`
- `workers/src/processors/mediaGc.ts`
- `workers/src/schedulers/mediaGcScheduler.ts`
- `workers/test/media_unit.test.ts`
- `docs/execution/HANDOFFS/P1-WRK-02.md`

**Actual `git status --short -- workers/ docs/execution/HANDOFFS/P1-WRK-02.md` Output:**
```text
?? workers/
```
*(Note: `workers/` is untracked as a whole in git; `workers/src/index.ts` and all other existing files were NOT modified.)*

- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/media_unit.test.ts
```

**Exit Code:** `0`

**Verbatim Output:**
```text
$ tsc -p tsconfig.json
$ tsc -p tsconfig.json --noEmit
$ eslint src test
$ vitest run test/media_unit.test.ts

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/workers

 ✓ test/media_unit.test.ts (8) 789ms
   ✓ P1-WRK-02 — Workers Media Pipeline (mediaProcess, mediaGc, pHash, sharp) (8) 789ms
     ✓ magic-byte validation (3)
       ✓ accepts genuine JPEG, PNG, and WebP buffers
       ✓ rejects SVG disguised as .jpg, marks DB REJECTED, and deletes raw S3 object
       ✓ rejects empty buffers and arbitrary non-image bytes
     ✓ EXIF capturedAt extraction, GPS/device stripping & WebP variant rendering (2) 501ms
       ✓ extracts capturedAt safely and strips all EXIF/GPS/device tags from 320/720/1440 WebP outputs 423ms
       ✓ renders only 320x320 cover thumb_320.webp for AVATAR purpose and skips risk_scan for non-ACTIVE listings
     ✓ 64-bit DCT perceptual hash (pHash) (1)
       ✓ stays within Hamming distance <= 6 across resize and lossy re-encode, and separates distinct images
     ✓ mediaGc orphan sweep & singleton scheduler (2)
       ✓ sweeps UPLOADING orphans older than 24h from S3 and DB while leaving fresh rows intact
       ✓ registers singleton BullMQ media.gc Job Scheduler with 0 */6 * * * cron

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  17:17:08
   Duration  2.03s (transform 331ms, setup 0ms, collect 729ms, tests 789ms, environment 0ms, prepare 104ms)
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:**
  - `workers/src/lib/phash.ts`: `computePhash64`, `hammingDistanceHex`, `phashHexToBigInt`, `splitPhashHexSignedBands`, `splitPhashSignedBands` (re-exported from `@sellox/db`), `DUPLICATE_PHASH_MAX_DISTANCE`
  - `workers/src/processors/mediaProcess.ts`: `processMediaJob`, `inspectMediaMagicBytes`, `extractCapturedAtFromExif`, `encodeBlurHashFromRgba`, `createPrismaMediaProcessRepository`
  - `workers/src/processors/mediaGc.ts`: `processMediaGcJob`, `createPrismaMediaGcRepository`, `MEDIA_GC_UPLOADING_MAX_AGE_HOURS`
  - `workers/src/schedulers/mediaGcScheduler.ts`: `registerMediaGcScheduler`, `MEDIA_GC_CRON_PATTERN`, `MEDIA_GC_SCHEDULER_ID`, `MEDIA_GC_QUEUE_NAME`
- **Downstream Wiring (W5 `P1-WRK-06`):** Register `processMediaJob` on `media.process`, `processMediaGcJob` on `media.gc`, and call `registerMediaGcScheduler(mediaGcQueue)` inside `workers/src/index.ts`.
- **Open Assumptions or Deferred Edge Cases:**
  - Video transcoding (`video/mp4`) is Phase 2; `type === 'VIDEO'` currently marks `REJECTED` (`UNSUPPORTED_VIDEO_IN_P1`).
  - `04 §3.5` mentions `2 hours` for `UPLOADING` orphans in prose; `P1-WRK-02` defaults `MEDIA_GC_UPLOADING_MAX_AGE_HOURS` to `24` per the WP task spec and exposes `maxAgeHours` for tuning.
- **Contract Change Escalations:** None.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified (`workers/src/index.ts` untouched).
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3`) and zero leaked EXIF/GPS/device metadata.
- [x] Did not run `pnpm install`.
