# Handoff Report — P4-APP-01: Consumer Web Marketplace (`web/` SSR/SEO Discovery, Map & Listing Detail) + Regional Languages

- **WP ID:** `P4-APP-01`
- **Wave:** `W11`
- **Agent Role:** `Frontend Web Engineer`
- **Status:** `READY_FOR_REVIEW`
- **Completed (UTC):** `2026-12-22T17:07:00Z`

---

## 1. Summary of Changes Made

- Created `@sellox/web` Next.js 15.5.31 + React 19 App Router workspace package (`web/package.json` on port `4400`, `web/tsconfig.json` extending `../tooling/tsconfig/nextjs.json`, `web/next.config.ts` transpiling `@sellox/contracts` and `@sellox/config`, and `web/vitest.config.ts`).
- Enforced strict monorepo DAG boundary rule `tooling/eslint/boundaries.mjs` `#10b`: `web/` consumes only `@sellox/contracts` & `@sellox/config` (plus React/Next.js/Zod) and calls `/public/v1/*` over HTTP, with zero imports of `@sellox/db`, `@sellox/domain`, `@sellox/intelligence`, `@sellox/api`, `@sellox/workers`, `@sellox/mcp`, `@sellox/admin`, Prisma, Fastify, BullMQ, or Redis.
- Implemented typed public API & SSR discovery client in `web/src/lib/webApiClient.ts` (`WebApiClient`, `createWebApiClient`, `WebApiHttpError`, `assertZeroPiiPublicListing`, `sanitizePublicListingForWeb`) with graceful offline SSR fallback fixtures across all 6 Kerala & South India city hubs (`Thiruvananthapuram`, `Kochi`, `Kozhikode`, `Thrissur`, `Coimbatore`, `Bengaluru`) and all 11 canonical marketplace modes.
- Implemented SEO OpenGraph, `hreflang`, canonical universal link (`https://sellox.app/listing/:id` + `sellox://listing/:id`), Schema.org `Product` & `Offer` JSON-LD generator (`generateListingJsonLd`, `serializeJsonLdForScript`), and 5-language regional switcher view-model (`en`, `ml`, `ta`, `kn`, `hi`) consuming `@sellox/config/i18n` `getRegionalLocaleCatalog` in `web/src/lib/seoMetadata.ts`.
- Built WCAG AA accessible semantic SSR shell & discovery pages:
  - `web/src/app/layout.tsx` (`<header>`, `<nav>`, `<main>`, `<footer>`, skip link, high-contrast tokens)
  - `web/src/app/page.tsx` (SSR Marketplace Home with 5-language switcher, 11-mode top switcher bar, 6-hub Kerala & South India locality selector, and Grid/Map fuzzed-pin preview toggle)
  - `web/src/app/listing/[id]/page.tsx` (SSR Listing Detail matching `https://sellox.app/listing/:id` with JSON-LD structured data, fuzzed 250–600m neighbourhood map summary, Fair-Price badge, `"Inspected"` badge, compliance-gated reservation cap notice, and `"Open in Sell-Ox App"` universal link CTA).
- Added unit tests in `web/test/web_marketplace.test.ts` verifying 5-language localization across all 11 modes, JSON-LD & canonical deep-link URLs with zero leaked PII/exact coordinates, typed HTTP calls & offline SSR fallbacks, and accessible SSR HTML rendering.

## 2. Owned Files

- `web/package.json`
- `web/tsconfig.json`
- `web/next.config.ts`
- `web/vitest.config.ts`
- `web/src/lib/webApiClient.ts`
- `web/src/lib/seoMetadata.ts`
- `web/src/app/layout.tsx`
- `web/src/app/page.tsx`
- `web/src/app/listing/[id]/page.tsx`
- `web/test/web_marketplace.test.ts`

## 3. Verification

```bash
pnpm --filter @sellox/web typecheck && pnpm --filter @sellox/web lint && pnpm --filter @sellox/web test && pnpm --filter @sellox/web build
```

- **Typecheck (`tsc -p tsconfig.json --noEmit`):** Exit `0`
- **Lint (`eslint src test` — DAG Boundary #10b):** Exit `0`
- **Unit Tests (`vitest run`):** `10 passed (10)`, Exit `0`
- **Production Build (`next build` — Next.js 15.5.31):** Compiled `/`, `/listing/[id]`, and `/developers` cleanly (`106 kB` First Load JS), Exit `0`
