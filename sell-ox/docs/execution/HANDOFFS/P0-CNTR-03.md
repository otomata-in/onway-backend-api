# Handoff Report — P0-CNTR-03: `@sellox/config` Bilingual (`en`/`ml`) Error & Notification Template Catalogs

- **WP ID:** `P0-CNTR-03`
- **Wave:** `W1`
- **Agent Role:** `Backend Contracts & i18n Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T10:03:00Z`
- **Completed (UTC):** `2026-12-22T10:25:12Z`

---

## 1. Summary of Changes Made

- **`packages/config/src/i18n/errors.en.ts` & `packages/config/src/i18n/errors.ml.ts` (`00 §8`, `04 §1.5`, `01 US-21.01`):**
  - Defined `I18N_ERROR_CODES` (`I18nErrorCode`) locally in `@sellox/config/i18n` (preserving `@sellox/config`'s leaf-node DAG invariant — zero imports from `@sellox/contracts`).
  - Authored complete standalone English (`ERROR_MESSAGES_EN`) and idiomatic Malayalam (`ERROR_MESSAGES_ML`) user-facing copy for all 20 canonical `ErrorCode` values, plus context-aware `{{placeholder}}` templates (`ERROR_TEMPLATES_EN` / `ERROR_TEMPLATES_ML`) with 100% identical placeholder sets across `en` and `ml`.
- **`packages/config/src/i18n/templates.ts` (`00 §5`, `04 §6`):**
  - Implemented `NOTIFICATION_TEMPLATES` across all 18 canonical `NotificationType` values (`NEW_MATCH` through `SYSTEM`) with bilingual `title`, `body`, `ctaLabel`, `sellox://` `deepLink`, FCM `collapseKey`, Android `channel` (`alerts`, `messages`, `deals`, `account`, `agent_actions`, `safety`), and `bypassQuietHours` flags matching `04 §6`.
  - Implemented `extractTemplatePlaceholders`, `interpolateTemplate` (including automatic `${key}Ml` override support when `lang === 'ml'`), and `renderNotificationTemplate(type, lang, vars)`.
- **`packages/config/src/i18n/index.ts`:**
  - Exported `formatLocalizedError(code, lang?, vars?)`, `normalizeLanguage(lang?)`, `getErrorCatalog(lang?)`, `ERROR_CATALOGS`, `ERROR_TEMPLATE_CATALOGS`, and all raw error/notification catalogs.
- **`packages/config/test/i18n.test.ts`:**
  - Added 7 automated parity & rendering test suites verifying all 20 `ErrorCode`s and all 18 `NotificationType`s exist in `en` and `ml`, contain genuine Malayalam Unicode (`[\u0D00-\u0D7F]`), maintain 100% identical `{{...}}` placeholder sets, normalize `Accept-Language` tags (`ml-IN`, `en-IN`), and interpolate variables cleanly.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `packages/config/src/i18n/errors.en.ts`
- `packages/config/src/i18n/errors.ml.ts`
- `packages/config/src/i18n/templates.ts`
- `packages/config/src/i18n/index.ts`
- `packages/config/test/i18n.test.ts`

**Actual `git status --short` Output:**
```text
?? packages/config/src/i18n/errors.en.ts
?? packages/config/src/i18n/errors.ml.ts
?? packages/config/src/i18n/index.ts
?? packages/config/src/i18n/templates.ts
?? packages/config/test/i18n.test.ts
```
- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
pnpm --filter @sellox/config build && pnpm --filter @sellox/config test && pnpm --filter @sellox/config lint
```

**Exit Code:** `0`

**Verbatim Output:**
```text
$ tsc -p tsconfig.json
$ vitest run

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/packages/config

 · test/i18n.test.ts (7)
 · test/env.test.ts (17)
 ✓ test/i18n.test.ts (7)
 ✓ test/env.test.ts (17)
 ✓ test/i18n.test.ts (7)
 ✓ test/env.test.ts (17)
 ✓ test/i18n.test.ts (7)

 Test Files  2 passed (2)
      Tests  24 passed (24)
   Start at  15:55:02
   Duration  504ms (transform 200ms, setup 0ms, collect 274ms, tests 59ms, environment 0ms, prepare 184ms)

$ eslint src test
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added (`@sellox/config/i18n`):**
  - `formatLocalizedError(code, lang?, vars?)`
  - `renderNotificationTemplate(type, lang?, vars?)`
  - `normalizeLanguage(lang?)`, `getErrorCatalog(lang?)`, `extractTemplatePlaceholders(template)`, `interpolateTemplate(template, vars?, lang?)`
  - `I18N_ERROR_CODES`, `type I18nErrorCode`, `ERROR_MESSAGES_EN`, `ERROR_MESSAGES_ML`, `ERROR_TEMPLATES_EN`, `ERROR_TEMPLATES_ML`, `ERROR_CATALOGS`, `ERROR_TEMPLATE_CATALOGS`
  - `I18N_NOTIFICATION_TYPES`, `type I18nNotificationType`, `NOTIFICATION_CHANNELS`, `type NotificationChannel`, `NOTIFICATION_TEMPLATES`, `type NotificationTemplateEntry`, `type RenderedNotification`
- **Downstream Compatibility Note:** `NOTIFICATION_TEMPLATES` enforces identical `{{key}}` placeholder names across `en` and `ml` (e.g., `{{statusLabel}}`, `{{actionLabel}}`, `{{warningShort}}`, `{{title}}`, `{{body}}`), while `interpolateTemplate(..., 'ml')` also checks `vars[`${key}Ml`]` first so `workers/` jobs following `04 §6`'s `*Ml` variable convention work transparently.
- **Contract Change Escalations:** `None`

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`02 §3` / `07 §2.1`) and zero leaked PII/secrets/private coordinates.
- [x] Bilingual (`en`/`ml`) parity and `WCAG 2.1 AA` guidelines respected (for UI/copy WPs).

