# Handoff — P1-APP-20: Full `GoRouter` Phase 1 Route Composition & Deep-Link Wiring

## Status
**COMPLETE** — Wave W5

## Files Owned & Modified
- `app/lib/core/router/app_router.dart`
- `app/lib/app.dart`
- `app/test/unit/core/router_wiring_test.dart`
- `docs/execution/HANDOFFS/P1-APP-20.md`

(`app/lib/main.dart` inspected and kept unchanged — `tokenVaultStoreDelegateOverride`, `prefsProvider`, `initialLocaleProvider`, and `localePersistenceCallbackProvider` remain cleanly wired.)

## Summary of Changes
1. **Composed all 15 exported Phase 1 feature route modules** into `appRouterProvider`:
   - 5 persistent `StatefulShellRoute.indexedStack` branches (`explore`, `browse`, `sell` fallback redirect `/sell-tab` -> `/sell`, `deals` tab route, `me` tab route).
   - Full-screen root-navigator routes (`parentNavigatorKey: rootNavigatorKey`) via `_onRootNavigator`: `sellRoutes`, `searchRoutes`, `compareRoutes`, `listingRoutes`, `sellerRoutes`, `deals` thread route (`/deals/:conversationId`), `me/listings`, `savedRoutes`, `alertsRoutes`, `aiConnectRoutes`, `verificationRoutes`, `settingsRoutes`, `notificationRoutes`.
   - Retained bilingual Phase 2+ placeholder screens for canonical `00 §12` paths not yet built as feature directories (`/inbox/agent-actions`, `/assistant`, `/search/image`).
2. **Preserved & hardened route guards and aliases**:
   - Force-update gate, `AuthRestoring` splash lock, `AuthSuspended` lock, guest-to-login `?from=...` redirect guard on protected routes, verified-phone guard on `/sell`, and open-redirect sanitization on `/login?from=...`.
   - Canonical redirect aliases: `/auth/login`, `/auth/otp`, `/deals/agent-actions`, `/me/notifications`, `/me/connect-ai`.
   - Cold-start `sellox://` / FCM deep link normalization in `evaluateAppRedirect` via `DeepLinkNormalizer.normalize(pendingDeepLink)` on exit from `/splash`.
3. **App lifecycle & realtime/push wiring (`app/lib/app.dart`)**:
   - Converted `SellOxApp` to `ConsumerStatefulWidget` with `WidgetsBindingObserver`, forwarding `didChangeAppLifecycleState` to `realtimeControllerProvider` and keeping both `realtimeControllerProvider` and `pushRouterProvider` alive at the app root.
4. **Tests (`app/test/unit/core/router_wiring_test.dart`)**:
   - 10 passing unit tests covering canonical `00 §12` route registration, 5-branch shell composition, `rootNavigatorKey` push behavior, redirect alias registration, guest protected redirects, public guest access (including `/me`), unverified-phone `/sell` guard, cold-start `sellox://` normalization, alias canonicalization, and open-redirect blocking.

## Verification Output
```text
[merge-arb] OK (--check): 159 bilingual keys verified across 0 fragment scope(s).
Analyzing app...
No issues found! (ran in 3.2s)
00:03 +16: All tests passed!
```
(`router_wiring_test.dart`: 10/10 passed; `l10n_arb_parity_test.dart`: 6/6 passed.)

## Open Contract Change Requests
None.
