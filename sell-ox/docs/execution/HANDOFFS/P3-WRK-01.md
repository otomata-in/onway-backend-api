# Handoff Report: `P3-WRK-01` — Visit Reminder (`-2h`), Auto-Answer Q&A Agent & Scheduled KYC/Account Purge

- **WP ID:** `P3-WRK-01`
- **Wave:** `W9`
- **Package:** `@sellox/workers` (`workers/`)
- **Status:** `COMPLETE` (exit `0`)
- **Date:** `2026-12-22`

## Deliverables Created & Updated

1. `workers/src/processors/visitReminder.ts` (`processVisitReminderJob`)
   - Delivers localized `en` / `ml` `-2h` (`VISIT_REMINDER`) in-app notifications, Socket.IO `/rt` `notification:new` events, and `notifications.push` jobs to both buyer and seller for upcoming `CONFIRMED` visits.
   - Strictly skips `PROPOSED`, `RESCHEDULED`, `CANCELLED`, `COMPLETED`, and `NO_SHOW` visits as well as out-of-window timestamps.
   - Deduplicates via visit-level `reminderSentAt` / `markVisitReminderSent` CAS and per-recipient notification `dedupKey` (`visit_reminder:{visitId}:{userId}`).
   - Enforces zero exact GPS coordinates in push payloads (`sanitizeLocationLabelForPush` + `assertZeroCoordinatesInPayload`).

2. `workers/src/processors/autoAnswerQa.ts` (`processAutoAnswerQaJob`)
   - Evaluates public buyer questions using `@sellox/intelligence` `evaluateAutoAnswerSellerQuestion(...)` when `autoAnswerQaEnabled` is enabled.
   - When `shouldAutoAnswer === true`: persists the attributed factual answer (`isAutoAnswered: true`, `isAnsweredByAi: true`) via CAS, attaches localized `en`/`ml` attribution (`AUTO_ANSWER_ATTRIBUTION`), and notifies the buyer (`QUESTION_ANSWERED`).
   - When `routeToHumanSeller === true` (price negotiation, unstated attribute, contact/location ask, subjective/unsafe, prompt injection, or seller auto-answer disabled): leaves question `OPEN` and dispatches standard `QUESTION_RECEIVED` notification to the human seller.

3. `workers/src/processors/kycRetention.ts` (`processKycRetentionJob`, `inspectKycRecordForRawGovtId`, `buildSanitizedKycMetadata`)
   - Purges expired/abandoned (`> 30d` or `expiresAt <= now`) transient KYC verification session metadata (`providerSessionUrl`, `oauthState`, `codeVerifier`, `callbackToken`, etc.).
   - Hard-deletes KYC verification rows and clears transient Redis KYC session/reference keys (`kyc:session:*`, `kyc:user:*`, `kyc:ref:*`) for deleted accounts.
   - Audits retained `GOVT_ID` / `DEALER_GST` rows to verify zero raw 12-digit Aadhaar, 10-char PAN, or forbidden raw-ID metadata keys exist (`maskedTarget` + `providerRef` only), scrubbing any anomalous violation immediately when `!dryRun`.

4. `workers/src/schedulers/p3Schedulers.ts` & `workers/src/schedulers/index.ts`
   - Registers singleton BullMQ schedulers for `visit.reminder` (`*/10 * * * *` UTC) and `kyc.retention` (`0 22 * * *` UTC / `03:30 IST`), exported from `workers/src/schedulers/index.ts`.
   - `workers/src/index.ts` left untouched for the final P3 wiring step as instructed.

5. `workers/test/p3_workers.test.ts`
   - 6 Vitest unit tests covering `-2h` `VISIT_REMINDER` delivery (`en`/`ml`) on `CONFIRMED` vs skip on `PROPOSED`/`CANCELLED`/`RESCHEDULED`, zero exact GPS coordinates through `processNotificationsPushJob` + `FcmTransport`, `autoAnswerQa` factual auto-reply (`en` & `ml`) vs `routeToHumanSeller` on price negotiation, `kycRetention` purge + raw Aadhaar/PAN compliance audit, and `p3Schedulers` registration.

## Verification

```bash
pnpm --filter @sellox/workers build && pnpm --filter @sellox/workers typecheck && pnpm --filter @sellox/workers lint && pnpm --filter @sellox/workers test test/p3_workers.test.ts
```

- **Build (`tsc -p tsconfig.json`):** Exit `0`
- **Typecheck (`tsc -p tsconfig.json --noEmit`):** Exit `0`
- **Lint (`eslint src test`):** Exit `0`
- **Tests (`vitest run test/p3_workers.test.ts`):** `1 passed (1)`, `6 passed (6)` — Exit `0`
