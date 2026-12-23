# Google Play Console — Data Safety Questionnaire & CSV Reference (`app.sellox.android`)

> **Policy Alignment:** Google Play User Data Policy, India DPDP Act 2023, and IT Rules 2021 (`docs/ops/PLAY_APP_STORE_CHECKLIST.md §4`).
> **Verified Build Invariants:** Merged `prodRelease` `AndroidManifest.xml` excludes `ACCESS_BACKGROUND_LOCATION`, `com.google.android.gms.permission.AD_ID`, and `READ_MEDIA_IMAGES`. All network traffic enforces HTTPS/TLS (`cleartextTrafficPermitted="false"`).

---

## 1. Overview & Top-Level Questions

| Play Console Question | Answer | Technical Verification |
|---|---|---|
| **Does your app collect or share any of the required user data types?** | **Yes** | Collects auth, listing, chat, optional `whileInUse` location, push token, and crash telemetry. Shares **zero** user data with third parties under Google Play's definition (processors like Neon, Cloudflare R2, Firebase FCM, and Sentry operate strictly under service-provider contracts). |
| **Is all of the user data collected by your app encrypted in transit?** | **Yes** | TLS 1.2+/1.3 enforced across `https://api.onwaymarket.in`, `https://mcp.onwaymarket.in`, `wss://`, R2 CDN, FCM, and Sentry; Android `network_security_config.xml` sets `cleartextTrafficPermitted="false"`. |
| **Do you provide a way for users to request that their data is deleted?** | **Yes** | In-app `Me -> Settings -> Delete Account` (`DELETE /v1/me`) **and** unauthenticated web deletion portal `https://onwaymarket.in/account/delete` (immediate PII scrub + `<= 72 h` R2/Redis media purge). |
| **Delete account URL** | `https://onwaymarket.in/account/delete` | Live public instructions + phone OTP verification to initiate account & data deletion without reinstalling the app. |
| **Independent security review (MASA)?** | **No** *(optional)* | Leave unchecked unless MASA certification has been issued for the current major version. |

---

## 2. Step-by-Step Data Type Matrix

For every data type marked **Collected = Yes** below, select **Shared = No** and **Processed ephemerally = No**. All other Play Console data categories MUST remain **unchecked (`No`)**.

| Category | Data Type | Collected? | Shared? | Required or Optional? | Purposes to Check in Play Console | Implementation Notes |
|---|---|---|---|---|---|---|
| **Location** | Approximate location | **Yes** | **No** | **Optional** (users can browse map, search, and chat without granting OS location) | `App functionality` | Used for nearby viewport centering and fuzzed (`250–600 m`) public listing coordinates. |
| **Location** | Precise location | **Yes** | **No** | **Optional** (`whileInUse` only when user taps *Locate Me* or drops a seller plot/pin) | `App functionality` | `ACCESS_FINE_LOCATION` foreground-only; exact seller coordinates never exposed on public feeds or MCP responses. |
| **Personal info** | Name | **Yes** | **No** | **Required** (for authenticated profile / seller card display name) | `App functionality`, `Account management` | Public seller display name; scrubbed immediately upon account deletion. |
| **Personal info** | Email address | **Yes** | **No** | **Optional** (collected only when user links Google/email or files a grievance ticket) | `App functionality`, `Account management`, `Fraud prevention, security, and compliance` | Never displayed publicly on listings or seller profiles. |
| **Personal info** | User IDs | **Yes** | **No** | **Required** (internal UUID / session / scoped MCP PAT identifiers) | `App functionality`, `Account management`, `Fraud prevention, security, and compliance` | Internal account identifier & revocable auth tokens. |
| **Personal info** | Phone number | **Yes** | **No** | **Required** (for E.164 SMS OTP login & verified listing publication) | `App functionality`, `Account management`, `Fraud prevention, security, and compliance` | Stored hashed/protected; never shown publicly or to AI MCP tools unless seller explicitly reveals phone in a deal thread. |
| **Messages** | Other in-app messages | **Yes** | **No** | **Optional** (only when user participates in buyer–seller chat) | `App functionality`, `Fraud prevention, security, and compliance` | Buyer–seller negotiation messages + automated anti-scam/phishing safety heuristics. |
| **Photos and videos** | Photos | **Yes** | **No** | **Optional** (only when user uploads listing images, visual search photo, or avatar) | `App functionality` | Selected via Android system Photo Picker (`ACTION_PICK_IMAGES`) / camera intent; worker strips all EXIF/GPS metadata before CDN write. |
| **App activity** | In-app search history | **Yes** | **No** | **Optional** (saved searches, natural-language filters, alert matching) | `App functionality` | Powers saved-search push alerts & recent query convenience. |
| **App info and performance** | Crash logs | **Yes** | **No** | **Required** (pseudonymized Sentry crash stack traces; PII scrubbed via `beforeSend`) | `Analytics`, `App functionality` | Sustains `>= 99.5%` crash-free release gate without user profiling. |
| **App info and performance** | Diagnostics | **Yes** | **No** | **Required** (API latency, cold-start & rendering diagnostics without PII) | `Analytics`, `App functionality` | Performance & reliability monitoring only. |
| **Device or other IDs** | Device or other IDs | **Yes** | **No** | **Optional** (Firebase Cloud Messaging registration token when notifications enabled) | `App functionality`, `Account management` | Strictly FCM push delivery token; **zero** Advertising ID (`AD_ID` absent). |

### Data Categories Explicitly Confirmed `NOT Collected` (Leave Unchecked)
- **Financial info:** User payment info, Purchase history, Credit score (**Unchecked** — Phase 1 has no in-app payment processing or card storage).
- **Health and fitness:** Health info, Fitness info (**Unchecked**).
- **Messages:** Emails, SMS or MMS (**Unchecked** — OTP uses manual entry / standard user consent without `READ_SMS`).
- **Photos and videos:** Videos (**Unchecked**).
- **Audio files:** Voice or sound recordings, Music files, Other audio files (**Unchecked**).
- **Files and docs:** Files and docs (**Unchecked**).
- **Calendar:** Calendar events (**Unchecked**).
- **Contacts:** Contacts (**Unchecked**).
- **App activity:** App interactions (cross-app), Installed apps, Other user-generated content (outside listings/chat covered above), Other actions (**Unchecked**).
- **Web browsing:** Web browsing history (**Unchecked**).

---

## 3. Play Console Data Safety CSV Import Block

Save the CSV block below as `data_safety_sellox.csv` and upload via **Play Console -> Policy and programs -> App content -> Data safety -> Import from CSV** (or verify against Play Console's latest exported template headers before confirming):

```csv
Question ID (machine readable),Response ID (machine readable),Response value
PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA,,TRUE
PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT,,TRUE
PSL_DATA_COLLECTION_USER_REQUEST_DELETE,,TRUE
PSL_DELETE_DATA_URL,,https://onwaymarket.in/account/delete
PSL_SUPPORTED_DATA_TYPES,PSL_APPROX_LOCATION,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_PRECISE_LOCATION,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_NAME,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_EMAIL,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_USER_ACCOUNT,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_PHONE,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_IN_APP_MESSAGES,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_PHOTOS,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_IN_APP_SEARCH_HISTORY,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_CRASH_LOGS,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_PERFORMANCE_DIAGNOSTICS,TRUE
PSL_SUPPORTED_DATA_TYPES,PSL_DEVICE_ID,TRUE
PSL_DATA_TYPES_PURPOSES:PSL_APPROX_LOCATION,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_APPROX_LOCATION,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_APPROX_LOCATION,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_APPROX_LOCATION,PSL_DATA_USAGE_COLLECTION_PURPOSE,PSL_APP_FUNCTIONALITY
PSL_DATA_TYPES_PURPOSES:PSL_PRECISE_LOCATION,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_PRECISE_LOCATION,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_PRECISE_LOCATION,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_PRECISE_LOCATION,PSL_DATA_USAGE_COLLECTION_PURPOSE,PSL_APP_FUNCTIONALITY
PSL_DATA_TYPES_PURPOSES:PSL_NAME,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_NAME,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_NAME,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_REQUIRED
PSL_DATA_TYPES_PURPOSES:PSL_NAME,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ACCOUNT_MANAGEMENT"
PSL_DATA_TYPES_PURPOSES:PSL_EMAIL,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_EMAIL,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_EMAIL,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_EMAIL,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ACCOUNT_MANAGEMENT,PSL_FRAUD_PREVENTION_SECURITY"
PSL_DATA_TYPES_PURPOSES:PSL_USER_ACCOUNT,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_USER_ACCOUNT,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_USER_ACCOUNT,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_REQUIRED
PSL_DATA_TYPES_PURPOSES:PSL_USER_ACCOUNT,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ACCOUNT_MANAGEMENT,PSL_FRAUD_PREVENTION_SECURITY"
PSL_DATA_TYPES_PURPOSES:PSL_PHONE,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_PHONE,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_PHONE,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_REQUIRED
PSL_DATA_TYPES_PURPOSES:PSL_PHONE,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ACCOUNT_MANAGEMENT,PSL_FRAUD_PREVENTION_SECURITY"
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_MESSAGES,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_MESSAGES,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_MESSAGES,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_MESSAGES,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_FRAUD_PREVENTION_SECURITY"
PSL_DATA_TYPES_PURPOSES:PSL_PHOTOS,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_PHOTOS,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_PHOTOS,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_PHOTOS,PSL_DATA_USAGE_COLLECTION_PURPOSE,PSL_APP_FUNCTIONALITY
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_SEARCH_HISTORY,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_SEARCH_HISTORY,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_SEARCH_HISTORY,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_IN_APP_SEARCH_HISTORY,PSL_DATA_USAGE_COLLECTION_PURPOSE,PSL_APP_FUNCTIONALITY
PSL_DATA_TYPES_PURPOSES:PSL_CRASH_LOGS,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_CRASH_LOGS,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_CRASH_LOGS,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_REQUIRED
PSL_DATA_TYPES_PURPOSES:PSL_CRASH_LOGS,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ANALYTICS"
PSL_DATA_TYPES_PURPOSES:PSL_PERFORMANCE_DIAGNOSTICS,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_PERFORMANCE_DIAGNOSTICS,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_PERFORMANCE_DIAGNOSTICS,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_REQUIRED
PSL_DATA_TYPES_PURPOSES:PSL_PERFORMANCE_DIAGNOSTICS,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ANALYTICS"
PSL_DATA_TYPES_PURPOSES:PSL_DEVICE_ID,PSL_DATA_USAGE_COLLECTION_AND_SHARING,PSL_DATA_USAGE_ONLY_COLLECTED
PSL_DATA_TYPES_PURPOSES:PSL_DEVICE_ID,PSL_DATA_USAGE_EPHEMERAL,FALSE
PSL_DATA_TYPES_PURPOSES:PSL_DEVICE_ID,PSL_DATA_USAGE_USER_CONTROL,PSL_DATA_USAGE_USER_CONTROL_OPTIONAL
PSL_DATA_TYPES_PURPOSES:PSL_DEVICE_ID,PSL_DATA_USAGE_COLLECTION_PURPOSE,"PSL_APP_FUNCTIONALITY,PSL_ACCOUNT_MANAGEMENT"
```

