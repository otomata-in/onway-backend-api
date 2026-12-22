# Sell-Ox — Phase 4 Platform Release Gate Report (`G4` / `P4-SEC-01`)

- **Date:** `2026-12-22`
- **Status:** `IN_REVIEW` (all code, Next.js 15 Consumer Web Marketplace, Interactive Developer Portal, Public Partner REST API, Movers/Inspection HMAC Webhooks, Multi-City DB Expansion, and Fail-Closed Reservation Compliance Gate **PASSED**; external RBI Payment Aggregator legal counsel sign-off & headless Chrome Lighthouse CLI run explicitly documented below)
- **Scope:** Phase 4 (`W11`–`W12`, 9 WPs — Platform: Consumer Web App `web/`, Public Developer API, Partners & Compliance-Gated Reservations)

## 1. Verified Deliverables & Checks (`exit 0`)

| Area | Work Packages | Key Verification Result |
|---|---|---|
| **Full Monorepo Build / Typecheck / Lint** | All **12** TS packages (`config`, `contracts`, `db`, `domain`, `intelligence`, `api`, `workers`, `mcp`, `mcp-stdio`, `test-helpers`, `admin`, `web`) | `pnpm turbo run build typecheck lint` — **37/37 tasks passed** |
| **Contracts, OpenAPI Public & Regional i18n** | `P4-CNTR-01` | `@sellox/contracts` **97/97 passed** (`publicApi`, `partners`, `reservations`, `openapi_public.json`); `@sellox/config` **27/27 passed** (`SUPPORTED_WEB_LOCALES = ['en', 'ml', 'ta', 'kn', 'hi']`) |
| **Database & Multi-City Expansion (`@sellox/db`)** | `P4-DB-01` | Migration `0003_p4_platform` (`public_api_keys`, `partner_bookings`, `reservation_holds`) deployed cleanly; `seed_multicity.ts` seeded **144 active multi-city listings** (Kozhikode, Thrissur, Coimbatore, Bengaluru) alongside `1,076` TVM+Kochi listings (**`1,220` active listings**, 37 active localities, 33 `SafeMeetSpot`s); `phase4_multicity.test.ts` **6/6 passed** |
| **Domain (`@sellox/domain`)** | `P4-DOM-01` | **285/285 tests passed** (**`97.13%` branch coverage** across `reservationMachine`, `partnerOrderMachine`, `ReservationService`, `PartnerService`) |
| **Public API, Partners & Reservations (`@sellox/api`)** | `P4-API-01`, `P4-API-02`, `P4-QA-01` | Wired in `api/src/modules/index.ts`; `boot_wiring.test.ts` + live Postgres/Redis `public_api_regression.test.ts` **8/8 passed** (`sx_pub_*` SHA-256 key issuance/revocation, `SANDBOX`/`STARTER`/`PARTNER` `429` + `X-RateLimit-*`, 100% MCP-parity zero-PII/location redaction, HMAC-verified partner webhooks + `"Inspected"` badge, fail-closed `403` vs enabled `<= 5%`/`₹25k` reservation holds) |
| **Consumer Web Marketplace & Dev Portal (`@sellox/web`)** | `P4-APP-01`, `P4-DOCS-01` | Next.js `15.5.31` SSR/SEO production build (`/`, `/listing/[id]`, `/developers`), strict DAG `#10b` `typecheck`/`lint` `0` errors, `web_marketplace.test.ts` **10/10 passed** (**`84.98%` coverage**), 5-locale switcher (`en`/`ml`/`ta`/`kn`/`hi`), JSON-LD `Product`/`Offer` & `https://sellox.app/listing/:id` parity, plus `docs/developer-portal/PUBLIC_API_AND_PARTNERS.md` |
| **Flutter Mobile App (`app/`)** | Regression Sanity | `merge-arb.py --check --strict` **268 bilingual keys OK**; `flutter analyze` **0 issues** |

## 2. `P4-SEC-01` RBI Payment/Escrow Compliance & Partner SLA Audit

1. **Fail-Closed Token Reservation Gate (`D-17`, `OQ-7`):**
   - `RESERVATIONS_COMPLIANCE_APPROVED` defaults to `false` across `@sellox/domain` (`ReservationService`) and `@sellox/api` (`api/src/modules/reservations/*`), returning `403 FORBIDDEN` (`RESERVATIONS_COMPLIANCE_NOT_APPROVED`) whenever unset or `false`.
   - When enabled after formal RBI Payment Aggregator / nodal-escrow legal sign-off, token holds are hard-capped at **`<= 5%` of `listingPriceInr` AND `<= ₹25,000`**, restricted to a single `FOR UPDATE` active hold per listing, and auto-refunded after `72h` expiry.
2. **Partner Webhook Authenticity & SLA Tracking:**
   - `POST /public/v1/partners/webhooks` enforces constant-time `crypto.timingSafeEqual` HMAC-SHA256 verification (`401` on missing/tampered signature), deduplicates `webhookEventId`, tracks `slaDueAt` breaches (`SLA_BREACHED`), and issues `"Inspected"` badges strictly on passed `VEHICLE_INSPECTION` / `PROPERTY_LEGAL_CHECK` reports.
3. **Public Developer API Zero-Leak Parity:**
   - `/public/v1/listings*` enforces both SQL projection exclusion and `redactToPublicListingDto`, guaranteeing zero seller `phoneE164`, `email`, exact `location`, `riskScore`, non-`EXACT` `boundary`, or `RiskSignal.details` exposure.

## 3. Deferred / External Sign-Off Items

- **External RBI Payment Aggregator / Legal Counsel Sign-Off:** Required prior to flipping `RESERVATIONS_COMPLIANCE_APPROVED=true` in production.
- **Headless Chrome Lighthouse CLI Run (`P4-QA-01` `lighthouse_p4.mjs`):** Semantic WCAG AA landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`, skip link, `aria-label`s), lightweight `106 kB` First Load JS Next.js 15 build, and JSON-LD/OpenGraph SSR metadata are verified in `web_marketplace.test.ts` and `next build`; live browser Lighthouse CLI scoring (`Perf >= 85`, `a11y >= 95`) is deferred to CI with Chrome installed.

