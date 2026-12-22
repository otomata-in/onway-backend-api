# Handoff Report: `P2-WRK-04` — Workers Chat Scam Shield (`chat.risk_scan`)

- **WP ID:** `P2-WRK-04`
- **Status:** `DONE`
- **Date:** `2026-12-22`

## Deliverables
- `workers/src/processors/chatRiskScan.ts` — scans `en`/`ml`/Manglish chat messages (QR/UPI, advance-fee, OTP, external links, mass-messaging velocity) without blocking delivery; appends localized `SYSTEM` warning message (`message:new`) and `SAFETY_ALERT` notification/push job when threshold (`60`) is exceeded.
- `workers/test/p2_ai_safety_workers.test.ts` — verifies Malayalam `SYSTEM` warning creation, `SAFETY_ALERT`, push enqueue, and Socket `/rt` emit.

## Verification
- `pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint`: **exit 0**
- `pnpm --filter @sellox/workers test test/p2_ai_safety_workers.test.ts`: **6/6 PASS** (shared with `P2-WRK-01`)

