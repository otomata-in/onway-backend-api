# Handoff Report: `P2-WRK-03` — Phase 2 Listing Risk Scan & Video Policy Helper

- **WP ID:** `P2-WRK-03`
- **Status:** `DONE`
- **Date:** `2026-12-22`

## Deliverables
- `workers/src/processors/listingRiskScan.ts` — upgraded with Phase 2 signals while keeping existing Phase 1 contract backward-compatible:
  - Cross-seller pHash duplicate detection (`DUPLICATE_PHOTO`, Hamming `<= 6`) via injectable `phashDupeChecker` / `repo.findCrossSellerPhashDupes`.
  - Price anomaly detection (`PRICE_ANOMALY`, `< 35%` of peer median).
  - Relist spam detection (`RELIST_SPAM`, `>= 3` relists).
  - Prohibited content & new-account velocity retained; auto-quarantines score `>= 80` to `PENDING_REVIEW` with `listing:status_changed` emit.
- `workers/src/lib/videoProcess.ts` — validates video upload policy (`<= 60s`, `<= 100 MB`, `video/mp4` | `video/quicktime` | `video/webm`) and generates `ffmpeg` EXIF/metadata-strip command descriptor (`-map_metadata -1`, `+faststart`).
- `workers/test/p2_ops_workers.test.ts` — tests combined Phase 2 risk signals + auto-hold `>= 80` and video policy/command helper.

## Verification
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test`: **exit 0** (7 test files, 49/49 tests passed; existing Phase 1 risk scan tests unchanged & green)
