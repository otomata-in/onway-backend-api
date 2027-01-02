# Google Play Console Submission Runbook — Sell-Ox (`app.sellox.android`)

> **Target Application ID:** `app.sellox.android` (`prod` flavor in `app/android/app/build.gradle.kts`)
> **Store Assets Directory:** `docs/ops/play-store-listing/` (`icon-512.png`, `feature-graphic-1024x500.png`, `screenshots/01..08`, `en-IN.md`, `ml-IN.md`, `data-safety-answers.md`)
> **Automated CI Gate:** `.github/workflows/release-gate.yml` (`flutter-production-release`)

---

## Step 1 — Create App `app.sellox.android` & Enroll in Play App Signing

1. Sign in to [Google Play Console](https://play.google.com/console) and click **Create app**:
   - **App name:** `Sell-Ox: AI Marketplace`
   - **Default language:** `English (India) – en-IN`
   - **App or game:** `App`
   - **Free or paid:** `Free`
   - Check **Developer Program Policies** and **US export laws** declarations, then click **Create app**.
2. Generate the dedicated **Upload Keystore** (if not already vaulted in 1Password / GitHub Actions `production` environment):
   ```bash
   keytool -genkeypair -v \
     -keystore upload-keystore.jks \
     -storetype JKS \
     -keyalg RSA -keysize 4096 -validity 10000 \
     -alias upload \
     -dname "CN=Sell-Ox Mobile Release, OU=Engineering, O=Sell-Ox, L=Thiruvananthapuram, ST=Kerala, C=IN"
   ```
   Base64-encode `upload-keystore.jks` into GitHub Environment (`production`) secret `ANDROID_KEYSTORE_BASE64`, alongside `FLUTTER_PROD_ENV_JSON` and (optional for automated CI upload) `PLAY_SERVICE_ACCOUNT_JSON`.
3. Enroll in **Play App Signing**:
   - Navigate to **Test and release -> Setup -> App signing** (or start an **Internal testing** release).
   - Select **Use Google-generated key** (recommended for brand-new package `app.sellox.android`).
   - Upload the first signed production Android App Bundle (`app-prod-release.aab`, built via `.github/workflows/release-gate.yml`) to **Testing -> Internal testing** so Google Play permanently binds `app.sellox.android` and registers your **Upload key certificate** alongside Google's **App signing key certificate**.

---

## Step 2 — Wire Play App Signing SHA-256 into `assetlinks.json` (Android App Links)

Because **Play App Signing** re-signs every Play-distributed APK with Google's **App signing key**, Android App Links (`https://onwaymarket.in/l/*`, `https://onwaymarket.in/u/*`, `https://onwaymarket.in/*`) will ONLY auto-verify on end-user devices if `https://onwaymarket.in/.well-known/assetlinks.json` publishes Play's **App signing key certificate SHA-256** (not merely your local upload key!).

1. In Play Console, open **Test and release -> Setup -> App signing**.
2. Under **App signing key certificate**, copy the **SHA-256 certificate fingerprint** (uppercase colon-delimited hex, e.g. `12:34:56:...:EF`).
3. Also copy the **Upload key certificate -> SHA-256 certificate fingerprint** so locally signed `prodRelease` test builds verify too.
4. Set `ANDROID_APP_SHA256_CERT_FINGERPRINTS` on the production web/API server environment (comma-separated, no spaces):
   ```env
   ANDROID_APP_SHA256_CERT_FINGERPRINTS="AA:BB:CC:...:11,DD:EE:FF:...:22"
   ```
   *(First value = **Play App Signing key SHA-256**; second value = **Upload key SHA-256**).*
5. Redeploy / reload the production web service and verify `assetlinks.json` over HTTPS:
   ```bash
   curl -fsSL https://onwaymarket.in/.well-known/assetlinks.json | jq .
   ```
   Confirm HTTP `200`, `Content-Type: application/json`, `"namespace": "android_app"`, `"package_name": "app.sellox.android"`, and both `sha256_cert_fingerprints`.
6. Verify domain approval on a physical Android 12+ device with the Play Internal Testing build installed:
   ```bash
   adb shell pm verify-app-links --re-verify app.sellox.android
   sleep 5
   adb shell pm get-app-links app.sellox.android
   ```
   **Pass criterion:** `onwaymarket.in: verified` under `Domain verification state:`.

---

## Step 3 — Configure Reviewer Credentials (`APP_REVIEW_PHONE_E164` + `APP_REVIEW_STATIC_OTP`) & `App access`

Google Play reviewers must be able to sign in across geographies (US/Ireland/India review centres) without waiting on physical Indian SIM SMS delivery.

1. Configure the dedicated reviewer phone number and 6-digit static OTP on the **production API service** (never reuse `OTP_BYPASS_TEST_CODE`, which is strictly disabled in `NODE_ENV=production`):
   ```env
   APP_REVIEW_PHONE_E164="+919999000001"
   APP_REVIEW_STATIC_OTP="<GENERATE_RANDOM_6_DIGIT_CODE_E.G._482915>"
   ```
   Ensure the seeded reviewer account (`+919999000001`) exists in production with non-admin `USER` role, a clean sample draft/saved search, and active Thiruvananthapuram map access. Rotate `APP_REVIEW_STATIC_OTP` after major review cycles if needed.
2. In Play Console, open **Policy and programs -> App content -> App access**:
   - Select: **`All or some functionality in my app is restricted`**
   - Click **Add instructions** -> Name: `Google Play Reviewer Phone + OTP Sign-In`
   - Leave Username/Password fields empty (phone OTP flow) or put `+919999000001` / `<6-digit OTP>`, and paste the exact instructions below into **Any other information required to access your app**:

```text
Browsing the live Thiruvananthapuram map, viewing Real Estate plot boundaries, searching in English/Malayalam, and viewing listing details work immediately without signing in (if location permission is declined, the map defaults automatically to Technopark, Thiruvananthapuram).

To test authenticated features (Posting a listing, Buyer-Seller Chat, Saved Searches, Profile/Settings, Account Deletion, and Connect Your AI / MCP token generation):
1. Tap the "Me" tab (bottom-right) or "Sell" tab (center) -> tap "Sign in with Phone".
2. Ensure country code is India (+91) and enter Reviewer Phone Number: 9999000001 (full E.164: +919999000001).
3. Tap "Send OTP" and enter the 6-digit Reviewer OTP: <INSERT_APP_REVIEW_STATIC_OTP>.
4. Check "No other information is required" and submit.
```

---

## Step 4 — Exact Checkbox-by-Checkbox Answers for `App content` Declarations

Complete every declaration under **Policy and programs -> App content** in the exact order below:

### 4.1 Privacy policy
- **Privacy policy URL:** `https://onwaymarket.in/legal/privacy`

### 4.2 Ads
- **Does your app contain ads?** -> **`No, my app does not contain ads`**

### 4.3 Content ratings (IARC Questionnaire)
- **Email address:** `support@onwaymarket.in`
- **Category:** **`Social Networking, Forums, Blogs, and UGC Sharing`** *(or `Consumer Store & Commercial Streaming` if prompted under shopping/classifieds; because users post public classifieds & chat with each other, declare UGC accurately)*:
  - Does the app allow users to interact or exchange content with other users (user-generated text/photos, in-app chat)? -> **`Yes`**
  - Does the app share the user's current physical location with other users? -> **`No`** *(exact live user location is NEVER shared; only optional seller listing pins fuzzed by `250–600 m` are displayed)*
  - Violence / Gore / Fear: **`No`**
  - Sexuality / Nudity: **`No`**
  - Language / Profanity: **`No`**
  - Controlled Substances (drugs, alcohol, tobacco/vapes sales): **`No`** *(strictly banned by Prohibited Items Policy + automated moderation)*
  - Unrestricted Web Browser: **`No`**
  - Digital Purchases / Loot Boxes / Simulated Gambling: **`No`**

### 4.4 Target audience and content
- **Target age group:** Check **`18 and over` ONLY** *(Do NOT select `13–15` or `16–17`; local classifieds & property/vehicle negotiations require contractual capacity `18+`)*.
- **Could your store listing unintentionally appeal to children?** -> **`No`**
- **Designed for Families:** **Not enrolled**.

### 4.5 Data safety & Account Deletion URL
- Follow `docs/ops/play-store-listing/data-safety-answers.md` (or import its CSV block directly).
- Confirm **Delete account URL** = `https://onwaymarket.in/account/delete`.

### 4.6 Advertising ID
- **Does your app use advertising ID?** -> **`No`**
  *(Verified automatically in `.github/workflows/release-gate.yml`: `com.google.android.gms.permission.AD_ID` is absent from merged `prodRelease` `AndroidManifest.xml`).*

### 4.7 Government apps
- **Is your app developed by or on behalf of a government?** -> **`No`**

### 4.8 Financial features
- Select **`My app doesn't provide any financial features`** (`None` — Phase 1 contains zero banking, lending, cryptocurrency, investment, or regulated payment-wallet features).

### 4.9 Health apps
- Select **`My app does not have any health features`** (`None`).

### 4.10 News apps
- **Is your app a news app?** -> **`No`**

### 4.11 Photo and video permissions / Location permissions
- **Broad media permissions (`READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO`):** Not declared (uses Android system Photo Picker; verified by CI).
- **Background location (`ACCESS_BACKGROUND_LOCATION`):** Not declared (`whileInUse` foreground location only; verified by CI).

---

## Step 5 — Store Listing Upload (`en-IN` & `ml-IN`)

1. Open **Grow users -> Store presence -> Main store listing**:
   - **Default language (`en-IN`):** Paste **App name**, **Short description**, and **Full description** verbatim from `docs/ops/play-store-listing/en-IN.md`.
   - Upload `docs/ops/play-store-listing/icon-512.png` (`512 × 512`, full-bleed square `#4F46E5` background — Play applies rounded corners automatically).
   - Upload `docs/ops/play-store-listing/feature-graphic-1024x500.png` (`1024 × 500`, 24-bit RGB PNG).
   - Upload all 8 phone screenshots in numerical order: `docs/ops/play-store-listing/screenshots/01_explore_map.png` through `08_malayalam_ui.png` (`1080 × 2400`).
2. Add **Malayalam (`ml-IN`)** translation:
   - Click **Manage translations -> Manage your own translations -> Add language -> Malayalam (`ml-IN`)**.
   - Paste **App name**, **Short description**, and **Full description** verbatim from `docs/ops/play-store-listing/ml-IN.md` (reuse the shared icon, feature graphic, and 8 screenshots or locale-ordered screenshots).
3. Open **Store settings**:
   - **App category:** `Shopping` · **Tags:** `Marketplace`, `Shopping`
   - **Email address:** `support@onwaymarket.in` · **Website:** `https://onwaymarket.in`
   - Enable **External marketing** (`Yes`).

---

## Step 6 — Track Promotion Strategy: Personal vs Organization Accounts

Google Play enforces distinct production-access gates depending on the Play Console developer account type:

### Path A — Personal Developer Account (Created after Nov 13, 2023)
1. **Internal testing (`internal` track):** CI uploads `app-prod-release.aab` + native/Dart symbols (`r0adkll/upload-google-play@v1` when `PLAY_SERVICE_ACCOUNT_JSON` is set). Smoke-test OTP sign-in, Android App Links (`onwaymarket.in`), TalkBack, and Malayalam UI on physical devices within minutes.
2. **Closed testing (Mandatory `12 testers × 14 days` gate):**
   - Promote the verified AAB from **Internal testing** to **Closed testing (`alpha`)**.
   - Add an email list of **`>= 15–20` real testers** (buffer above Google's strict **`12` opted-in testers** minimum so accidental opt-outs never reset the clock).
   - Have at least **12 testers click the web/Play opt-in link, install the app, and remain continuously opted-in for `>= 14` consecutive days**, exercising real map search, listing creation, chat, and Malayalam flows.
3. **Apply for Production Access:**
   - Once Play Console's dashboard counter hits `14 days completed`, click **Apply for production** and submit concise answers describing closed-beta QA recruitment, active moderation/grievance readiness, and crash-free metrics (`>= 99.5%`).
   - Upon approval (typically `2–5` business days), proceed to the staged Production rollout below.

### Path B — Organization Developer Account (D-U-N-S Verified)
1. **Exempt from the 12-tester / 14-day personal lock.**
2. **Internal testing -> Closed testing (`48–72 h` Kerala seed-seller & QA soak) -> Production.**
3. Ensure Phase 1 launch prerequisites (`docs/ops/PLAY_APP_STORE_CHECKLIST.md §5`: `>= 500` `ACTIVE` Thiruvananthapuram listings, `0` P0/S1 bugs) are green before submitting to **Production**.

### Staged Production Rollout (`10% -> 50% -> 100%`)
1. **`10%` Rollout (24–48 h soak):**
   - Paste the new version's bilingual release notes (`<en-IN>` & `<ml-IN>` from `en-IN.md` / `ml-IN.md`) and submit for Google Play review at **`10%` user fraction**.
   - Monitor **Android vitals** (User-perceived crash rate `< 0.5%` / Sentry crash-free sessions `>= 99.5%`, ANR rate `< 0.47%`) and API `/readyz` + moderation queue latency.
2. **`50%` Rollout (24 h soak):**
   - Click **Update rollout -> `50%`** once 24–48 h vitals are clean. Verify OTP conversion, FCM delivery, and search P95 latency under expanded Kerala traffic.
3. **`100%` Full Rollout (or Emergency Halt):**
   - Advance to **`100%`** once 24 h vitals hold green.
   - **Emergency Rollback:** If crash-free sessions dip below `99.0%` or an S1 privacy defect surfaces, immediately click **Halt rollout** in Play Console (and apply a Shorebird OTA Dart patch or promote an incremented `versionCode` hotfix AAB via `release-gate.yml`).

