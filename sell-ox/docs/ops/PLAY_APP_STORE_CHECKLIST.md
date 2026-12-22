# Sell-Ox — Google Play & Apple App Store Compliance Checklist

> **Phase Scope:** Phase 1 MVP Launch — Thiruvananthapuram (`01 §9.5`, `01 §12`, `01 §13.2`, `11 §10`).
> **App Identity:** Package / Bundle ID `app.sellox` (`sellox`), deep-link scheme `sellox://`, domain `sellox.app`.

---

## 1. Mandatory Legal, Policy & Grievance Artifacts

- [ ] **Privacy Policy URL live & accessible unauthenticated** (`https://sellox.app/legal/privacy`, bilingual `en` / `ml`) covering DPDP Act 2023 notice, purpose limitation, data retention, and third-party processors (Neon PostgreSQL, R2/S3, Firebase FCM, Sentry, Gemini AI in Phase 2).
- [ ] **Terms of Use URL live** (`https://sellox.app/legal/terms`, bilingual `en` / `ml`).
- [ ] **Prohibited Items Policy live & linked in-app** (`https://sellox.app/legal/prohibited-items`) mirroring `01 §12`: weapons/explosives, narcotics/alcohol/vapes, protected wildlife, prescription drugs, stolen/iCloud-locked/counterfeit goods, adult/NCII content, hazardous chemicals, and financial scams.
- [ ] **Grievance Officer published (IT Rules 2021)** in-app (`/me/settings` → Legal), via `GET /v1/meta/legal`, and on store listings:
  - Designation: Grievance Officer — Sell-Ox India (`GRIEVANCE_OFFICER_NAME`)
  - Email / Channel: `grievance@sellox.app` + in-app `POST /v1/grievances` (`GrievanceTicket`)
  - Postal Address: Sell-Ox Trust & Legal Operations, Technopark Campus, Kazhakkoottam, Thiruvananthapuram, Kerala 695581
  - SLAs stated clearly: `<= 24 h` acknowledgement, `<= 15 days` final disposal, `<= 24 h` NCII/CSAM removal, `<= 36 h` govt/court orders.
- [ ] **User-Generated Content (UGC) safeguards live** (Play Store & App Store Guideline 1.2): Report listing/user (`POST /v1/reports`), block user (`POST /v1/me/blocks`), automated moderation hold (`PENDING_REVIEW`), and active Phase 1 `MODERATOR` triage queue (`docs/ops/PHASE1_MODERATION_RUNBOOK.md`).

---

## 2. DPDP Act 2023 — Data Export & Account Deletion

- [ ] **In-app Account Deletion flow live** (`Me -> Settings -> Delete Account` / `DELETE /v1/me`) plus **external web deletion URL** required by Google Play (`https://sellox.app/account/delete`).
- [ ] **Immediate PII scrub on deletion:** Revokes refresh tokens, PATs, and sessions; anonymizes user profile PII; moves non-sold listings to `REMOVED`; scrubs `listings.location = public_location` and sets `boundary = NULL`; disables `phone_revealed_to_buyer`.
- [ ] **Secondary media & cache purge SLA:** `media.purge` worker removes R2 objects and Redis keys within **`<= 72 hours`**.
- [ ] **Data Export flow wired:** `POST /v1/me/export` & `GET /v1/me/export/:jobId` (where enabled) returns structured JSON/ZIP of user-owned profile, listings, saved searches, and messages without exposing other users' PII.
- [ ] **Consent audit:** Language, analytics opt-in, and legal policy acceptance recorded per `user_consents` policy version.

---

## 3. Location Permission & Privacy Rationale (`whileInUse` Only)

- [ ] **`whenInUse` / `whileInUse` ONLY:** Never request `ACCESS_BACKGROUND_LOCATION` (Android) or `NSLocationAlwaysAndWhenInUseUsageDescription` (iOS).
- [ ] **iOS `Info.plist` (`NSLocationWhenInUseUsageDescription`):** *"Sell-Ox uses your location while using the app to show nearby listings on the map and help you place items you sell within Thiruvananthapuram. Public pins are automatically fuzzed by 250–600 m for your safety."*
- [ ] **Android `AndroidManifest.xml`:** Only `ACCESS_COARSE_LOCATION` and `ACCESS_FINE_LOCATION` (with clear in-app pre-prompt rationale explaining nearby discovery & approximate pin fuzzing). No foreground/background location service declared.
- [ ] **Graceful denial verified:** When location permission is denied, map centers cleanly on Technopark Phase 1 gate (`8.5581, 76.8816`, zoom `14`) with zero crash or nagging loop.
- [ ] **EXIF stripping verified:** Uploaded listing photos strip all GPS/EXIF/XMP/device metadata unconditionally in `workers/` (`media.process`) before public CDN storage.

---

## 4. Google Play Data Safety & Apple App Privacy Nutrition Labels

| Data Category | Collected? | Linked to User? | Purpose | Shared with 3rd Parties? |
|---|---|---|---|---|
| **Phone Number / Email** | Yes (auth) | Yes | Account authentication (OTP / Google), security | No (never shown publicly or in MCP) |
| **Approximate / Precise Location** | Yes (`whileInUse`, optional) | Only seller pin (fuzzed `250–600 m` publicly) | Hyperlocal map search & listing placement | No |
| **Photos (Listings / Avatar)** | Yes (user-uploaded) | Yes | Marketplace listing display (EXIF stripped) | No |
| **In-App Messages** | Yes | Yes | Buyer–seller negotiation & safety scanning | No |
| **Diagnostics / Crash Logs** | Yes (Sentry) | No / pseudonymized | App stability (`>= 99.5%` crash-free) | Processor only |
| **Device Push Token (FCM/APNs)** | Yes | Yes | Saved-search alerts & chat notifications | Processor only (FCM/APNs) |
| **Financial / Card Data (Phase 1)** | **No** | N/A | N/A (Phase 1 has no in-app payments) | No |
| **Advertising ID / Cross-App Tracking** | **No** | N/A | Zero third-party ad SDKs or ATT tracking | No |

- [ ] **Google Play Data Safety Form** matches table above (Encrypted in transit: Yes · Account deletion supported: Yes).
- [ ] **Apple App Privacy Nutrition Labels** match table above (Tracking: None · Data Used to Track You: None).

---

## 5. Build, Size Budget & Pre-Submission QA Gate

- [ ] **Android split-ABI APK size budget (`01 §9.3`):** Release split-ABI APK (`flutter build apk --split-per-abi --release`) **`<= 25 MB`** per ABI (`arm64-v8a`, `armeabi-v7a`). Upload signed AAB to Play Console.
- [ ] **iOS release archive:** Signed IPA validated via Xcode Organizer / `altool` (`xcrun altool --validate-app`), minimum iOS version confirmed, export compliance (`ITSAppUsesNonExemptEncryption = false` or standard TLS exemption) set.
- [ ] **Bilingual store metadata (`en` & `ml`):** App name (`Sell-Ox`), short description, full description, feature graphic, and phone screenshots (6+ screens covering Map, Browse, Listing Detail, Sell, Chat, Connect Your AI).
- [ ] **Review credentials provided:** Test phone number + fixed review OTP (or test Google account) clearly noted in Play Console **App Access** and App Store **App Review Notes**.
- [ ] **Phase 1 Launch Gate (`01 §13.2`):**
  - `>= 500` `ACTIVE` listings in Thiruvananthapuram (`>= 50` per concrete MVP mode).
  - `0` open P0/S1 bugs and `0` PII/exact-coordinate leakage defects.
  - Crash-free sessions `>= 99.5%` in closed beta; cold start `<= 2.0 s` on mid-range Android.
  - Full `en`/`ml` ARB parity, TalkBack/VoiceOver labels, `>= 48×48dp` touch targets, and `2.0×` text-scale overflow check passed.
