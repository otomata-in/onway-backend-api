# Handoff: `P3-APP-03` — Dealer Batch Draft Queue (`<= 50`), MCP Approval Policy Selector & Partner `"Inspected"` Badge

**Status:** COMPLETE  
**Date:** 2026-12-22  

## Summary
Added modular, zero-breaking-change Phase 3 dealer batch draft queue, per-client MCP approval policy selector, and partner `"Inspected"` trust badge widgets inside `me`, `ai_connect`, and `listing` (`SxColors`, `SxTypography`, `en`/`ml` bilingual labels, `>= 48dp` targets, `WCAG 2.1 AA`, light/dark safe).

## Files Created
- `app/lib/features/me/presentation/widgets/me_p3_batch_draft_queue.dart` & `app/lib/features/me/me_p3_exports.dart` — `BatchDraftQueueItem`, `BatchDraftCapValidator` (`kMaxBatchListingDrafts = 50`), and `SxDealerBatchDraftQueue` (`<= 50` items cap validation banner, bulk select/clear toggle, per-row checkboxes, and submit CTA guard).
- `app/lib/features/ai_connect/presentation/widgets/ai_connect_p3_widgets.dart` & `app/lib/features/ai_connect/ai_connect_p3_exports.dart` — `McpClientApprovalRule` (`ALWAYS_ASK` | `ALLOW_LOW_RISK` | `NEVER_ALLOW`), `kLowRiskAgentActionKinds` (`RENEW_LISTING`, `ASK_QUESTION`), and `SxMcpApprovalPolicySelector` with high-contrast `NEVER_ALLOW` block warning note.
- `app/lib/features/listing/presentation/widgets/p3_listing_widgets.dart` & `app/lib/features/listing/listing_p3_exports.dart` — `PartnerInspectionSummary` and `SxPartnerInspectedBadge` (compact `"Inspected"` pill + full listing-detail partner attribution card with checkpoint pass score and report callback).
- `app/test/unit/features/p3_features_widgets_test.dart` — Shared Phase 3 unit & widget test suite.

## Verification
```text
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze && flutter test test/unit/features/p3_features_widgets_test.dart
Exit code: 0
Analyzing app... No issues found! (ran in 3.2s)
00:04 +14: All tests passed!
```
