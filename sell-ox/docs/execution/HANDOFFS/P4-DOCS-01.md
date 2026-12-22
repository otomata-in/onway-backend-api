# Handoff Report — P4-DOCS-01: Public Developer Portal, Interactive OpenAPI Sandbox & Partner Integration Guides

- **WP ID:** `P4-DOCS-01`
- **Wave:** `W12`
- **Agent Role:** `Developer Relations / Tech Writer`
- **Status:** `READY_FOR_REVIEW`
- **Completed (UTC):** `2026-12-22T17:07:00Z`

---

## 1. Summary of Changes Made

- Implemented the Public Developer Portal data & cryptographic verification model in `web/src/lib/developerPortalModel.ts` consuming `@sellox/contracts` (`buildPublicOpenApiDocument`, `PUBLIC_API_TIER_LIMITS`, `FORBIDDEN_PUBLIC_API_LISTING_FIELDS`, `PartnerWebhookEventTypeSchema`, `computeMaxReservationHoldInr`):
  - `getDeveloperPortalOpenApiCatalog()` extracting all 6 `/public/v1/*` operations (`GET /public/v1/listings`, `GET /public/v1/listings/{id}`, `GET /public/v1/modes`, `GET /public/v1/localities`, `POST /public/v1/partners/quotes`, `POST /public/v1/partners/webhooks`), tags, scopes, auth headers (`X-SellOx-Api-Key` & `X-SellOx-Partner-Signature`), rate tiers (`SANDBOX`, `STARTER`, `PARTNER`), and sample `curl` invocations.
  - `getSandboxWalkthroughSteps()` for `sx_pub_test_*` sandbox credentials (`30 RPM` / `1,000 RPD`) and promotion to `sx_pub_live_*`.
  - `getMcpQuickstartConfig()` for Streamable HTTP (`https://mcp.sellox.app/mcp`) and `@sellox/mcp-stdio` with 100% zero-PII redaction parity.
  - `computePartnerWebhookHmac()`, constant-time `verifyPartnerWebhookHmac()` (`timingSafeEqual`), `getPartnerWebhookVerifierSnippet()`, and `getComplianceReservationPolicySummary()` (`RESERVATIONS_COMPLIANCE_APPROVED=true`, `<= 5%` & `<= ₹25,000`).
- Built the accessible SSR Developer Portal route in `web/src/app/developers/page.tsx` (`/developers`) featuring tag-filterable & selectable OpenAPI 3.1 endpoint explorer, tier comparison matrix, `sx_pub_test_*` sandbox quickstart, MCP config block, and HMAC-SHA256 webhook signature verifier.
- Authored `docs/developer-portal/PUBLIC_API_AND_PARTNERS.md` documenting Public API tiers (`SANDBOX`/`STARTER`/`PARTNER`), zero-PII/location redaction parity with MCP, Movers & Inspection partner quotes and `X-SellOx-Partner-Signature` HMAC-SHA256 verification, and compliance-gated protected token reservations.
- Verified catalog extraction, HMAC-SHA256 signature verification, and SSR portal rendering in `web/test/web_marketplace.test.ts`.

## 2. Owned Files

- `web/src/lib/developerPortalModel.ts`
- `web/src/app/developers/page.tsx`
- `docs/developer-portal/PUBLIC_API_AND_PARTNERS.md`
- `web/test/web_marketplace.test.ts` *(co-owned with `P4-APP-01`)*

## 3. Verification

```bash
pnpm --filter @sellox/web typecheck && pnpm --filter @sellox/web lint && pnpm --filter @sellox/web test && pnpm --filter @sellox/web build
```

- **Typecheck (`tsc -p tsconfig.json --noEmit`):** Exit `0`
- **Lint (`eslint src test` — DAG Boundary #10b):** Exit `0`
- **Unit Tests (`vitest run`):** `10 passed (10)`, Exit `0`
- **Production Build (`next build` — Next.js 15.5.31):** `/developers` compiled cleanly (`170 B` route / `106 kB` First Load JS), Exit `0`
