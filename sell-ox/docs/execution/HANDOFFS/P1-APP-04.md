# Handoff Report — P1-APP-04: Flutter Realtime Socket `/rt`, Presigned Upload Manager & FCM Push Router

- **WP ID:** `P1-APP-04`
- **Wave:** `W3`
- **Agent Role:** `Flutter Realtime & Media Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T11:49:04Z`
- **Completed (UTC):** `2026-12-22T11:51:45Z`

---

## 1. Summary of Changes Made

- Implemented `app/lib/core/realtime/socket_service.dart` (`00 §9`, `07 §9.1`):
  - Wraps `socket_io_client` targeting `/rt` (`normalizeRtNamespaceUrl`) behind injectable `SocketClientAdapter` / `SocketClientFactory` for tests.
  - Subscribes to all canonical `00 §9` events + `message:ack` and exposes broadcast `events` & `connectionStateChanges` streams.
  - Implements `refreshAuthToken` (`auth:refresh`), `joinConversation` / `leaveConversation` with auto re-join on reconnect, throttled `emitTyping` (immediate stop on `isTyping: false`), `emitReadAck` (`read:ack`), `emitPresencePing` (`presence:ping` + 60s timer), and reconnect catch-up hook.
- Implemented `app/lib/core/realtime/realtime_controller.dart` (`07 §9.1`):
  - Riverpod controller binding `SocketService` lifecycle strictly to `AuthAuthenticated`.
  - Immediately disconnects & clears rooms on guest/suspended/sign-out.
  - Disconnects after configurable 30s background delay (`paused`/`detached`/`hidden`), cancelling on `resumed`.
  - Forwards `TokenVault.onTokenRefreshed` tokens via `auth:refresh` and tracks `activeConversationIdProvider`.
- Implemented `app/lib/core/realtime/push_router.dart` (`04 §6`, `07 §9.2`):
  - Defines all 6 canonical Android notification channels (`messages`, `deals`, `alerts`, `agent_actions`, `safety`, `account`) with bilingual `en`/`ml` metadata.
  - Routes foreground, background tap, and cold-start FCM payloads strictly through `DeepLinkNormalizer` (`sellox://...` / `https://sellox.app/...`, blocking untrusted links -> `/explore`).
  - Suppresses foreground banners when the matching `/deals/:conversationId` is already active.
- Implemented `app/lib/core/api/upload/presigned_upload_manager.dart` (`00 D-07`, `07 §5.3`):
  - Pre-flight validates MIME (rejecting `image/svg+xml`) and size (`<= 15 MiB`).
  - Runs concurrency-2 pipeline: `POST /v1/media/upload-url` (`apiDioProvider`) -> direct `PUT` via bare `storageDioProvider` (explicitly strips any `Authorization` header) -> `POST /v1/media/:id/complete` (`apiDioProvider`).
  - Streams per-asset progress/state snapshots, retries transient `5xx`/network failures, refreshes presigned URL when inside the 20s expiry safety margin, and supports per-item cancellation.
- Added unit tests in `app/test/unit/core/realtime_and_upload_test.dart` (7 tests covering URL normalization, `auth:refresh`, rooms, throttled typing, `read:ack`, reconnect catch-up, auth/background lifecycle, 6 bilingual notification channels, foreground suppression & deep-link safety, SVG/size rejection, concurrency-2 enforcement, zero-auth-header `PUT`, transient `503` retry, and expiry re-presign).

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `app/lib/core/realtime/socket_service.dart`
- `app/lib/core/realtime/realtime_controller.dart`
- `app/lib/core/realtime/push_router.dart`
- `app/lib/core/api/upload/presigned_upload_manager.dart`
- `app/test/unit/core/realtime_and_upload_test.dart`

**Actual `git status --short` Output (scoped to WP owned paths):**
```text
?? app/lib/core/api/upload/
?? app/lib/core/realtime/
?? app/test/unit/core/realtime_and_upload_test.dart
```
- **Out-of-Scope Files Modified:** `None` (`pubspec.yaml`, `app_router.dart`, and ARB files untouched; `flutter pub get` not run).

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
cd /home/akhilva/onway-api/sell-ox/app && flutter analyze lib/core/location/location_service.dart lib/core/location/cached_tile_provider.dart lib/core/realtime lib/core/api/upload test/unit/core/location_service_test.dart test/unit/core/realtime_and_upload_test.dart && flutter test test/unit/core/location_service_test.dart test/unit/core/realtime_and_upload_test.dart
```

**Exit Code:** `0`

**Verbatim Output:**
```text
Analyzing 6 items...                                            
No issues found! (ran in 3.4s)
00:04 +9: ... SocketService normalizes /rt namespace URL cleanly               
00:04 +10: ... rooms, throttled typing, read:ack & reconnect catch-up          
00:04 +11: ... strictly to AuthAuthenticated and handles background timeout    
00:04 +12: ... PushRouter registers 6 bilingual canonical Android channels     
00:04 +13: ... active thread matches and routes taps via DeepLinkNormalizer    
00:04 +14: ... image/svg+xml and oversized >15 MiB payloads before network     
00:05 +15: ... headers on PUT, retries transient 503 & re-presigns near expiry 
00:05 +16: All tests passed!
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:** `SocketEvents`, `SocketConnectionState`, `SocketEventEnvelope`, `SocketClientAdapter`, `IoSocketClientAdapter`, `SocketClientFactory`, `SocketService`, `activeConversationIdProvider`, `socketClientFactoryProvider`, `socketServiceProvider`, `RealtimeController`, `realtimeControllerProvider`, `NotificationChannelImportance`, `NotificationChannelDefinition`, `NotificationChannels`, `PushMessagePayload`, `PushRouteAction`, `PushRouter`, `pushRouterProvider`, `kMaxMediaUploadBytes`, `kAllowedMediaMimeTypes`, `MediaUploadStage`, `MediaUploadState`, `UploadTaskRequest`, `PresignedUploadTarget`, `PresignedUploadManager`, `presignedUploadManagerProvider`.
- **Open Assumptions or Deferred Edge Cases:** `flutter_local_notifications` and image compression (`flutter_image_compress`) are not listed in `pubspec.yaml`; `PushRouter` provides the channel definitions and injectable display/navigation hooks, and `PresignedUploadManager` accepts pre-compressed bytes ready for direct `PUT` upload.
- **Contract Change Escalations (if any):** None.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`07 §2.1`) and zero leaked tokens/PII or auth headers on presigned `PUT`.
- [x] Bilingual (`en`/`ml`) parity respected on all 6 notification channel definitions.
