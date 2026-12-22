# Sell-Ox Public Developer REST API, MCP Parity & Partner Integration Guide

- **OpenAPI 3.1 Specification:** `packages/contracts/openapi_public.json` (`v1.0.0`)
- **Base Path:** `/public/v1/*`
- **Interactive Portal:** `https://sellox.app/developers` (`@sellox/web` port `4400`)

---

## 1. Public API Tiers, Key Prefixes & Scopes

All third-party REST requests to `/public/v1/*` (except signed inbound partner webhooks) authenticate via the `X-SellOx-Api-Key` HTTP header. Plaintext secrets are returned **once** upon key creation (`CreatedPublicApiKeyResponseSchema`); subsequent reads expose `keyPrefix` only (`PublicApiKeyDtoSchema`).

| Tier | Key Prefix | Rate Limit (RPM) | Daily Quota (RPD) | Max Page Size | Target Use Case |
|---|---|---:|---:|---:|---|
| `SANDBOX` | `sx_pub_test_*` | `30` | `1,000` | `20` | Local development, staging smoke tests, hackathons |
| `STARTER` | `sx_pub_live_*` | `120` | `10,000` | `20` | Public price trackers, civic mobility & housing analytics |
| `PARTNER` | `sx_pub_live_*` | `600` | `100,000` | `50` | Contracted Movers, Vehicle Inspection & Legal Title partners |

### Scopes (`PublicApiScope`)
- `public:listings:read` — `GET /public/v1/listings`, `GET /public/v1/listings/{id}`
- `public:catalog:read` — `GET /public/v1/modes`, `GET /public/v1/localities`
- `public:partners:quotes` — `POST /public/v1/partners/quotes`
- `public:partners:webhooks` — `POST /public/v1/partners/webhooks` (authenticated via `X-SellOx-Partner-Signature`)

---

## 2. Zero-PII & Approximate-Location Redaction Contract (MCP Parity)

Every payload returned by `/public/v1/*` (`PublicListingDtoSchema`) enforces **100% redaction parity** with the Sell-Ox MCP host (`05 §4.1–§4.3`):

1. **Zero Seller Contact PII:** `phone`, `phoneE164`, `phoneMasked`, `email`, `passwordHash`, and `tokenHash` are stripped and schema-rejected (`.strict()`).
2. **Zero Private Coordinates:** Raw `location`, `exactLocation`, `exactLat`, and `exactLng` are never serialized. Only `publicPoint` (fuzzed deterministically by `250–600 m` via HMAC-SHA256 when `locationPrecision === 'APPROXIMATE'`) is returned.
3. **Polygon Redaction:** Whenever `locationPrecision !== 'EXACT'`, `boundary` is strictly `null`.
4. **Risk Telemetry Isolation:** Internal `riskScore` and raw `RiskSignal.details` are omitted; only `{ signalType, riskLevel }` summaries may appear when applicable.

---

## 3. MCP Connection Parity (`https://mcp.sellox.app/mcp`)

AI assistants (Claude Desktop, Cursor, ChatGPT, custom MCP clients) connect to Sell-Ox via Streamable HTTP (`https://mcp.sellox.app/mcp`, local dev `http://localhost:4200/mcp`) or `@sellox/mcp-stdio` using OAuth 2.1 + PKCE or a scoped Personal Access Token (`Settings -> Connect Your AI`).

- **Read parity:** MCP discovery tools apply the exact same PII/location redaction rules as `/public/v1/listings`.
- **Write safety:** Every mutating AI tool call (`draft_listing`, `propose_offer`, `schedule_visit`) stages an `AgentAction` (`24h` TTL) requiring explicit human-in-the-loop confirmation in the Sell-Ox app unless the user's per-client policy permits safe draft creation.

---

## 4. Movers & Inspection Partner Quotes + HMAC-SHA256 Webhooks

Sell-Ox supports three partner verticals (`PartnerTypeSchema`):
- `MOVERS` — Hyperlocal & inter-city furniture/appliance logistics (`pickupLocation` and `dropoffLocation` required)
- `VEHICLE_INSPECTION` — 140-point car/two-wheeler inspection issuing the `"Partner Inspected"` badge (`badgeEligible: true` prohibited when `verdict === 'FAIL'`)
- `PROPERTY_LEGAL_CHECK` — Real-estate title & encumbrance verification

### Verifying `X-SellOx-Partner-Signature` (HMAC-SHA256)

Partner webhooks (`POST /public/v1/partners/webhooks`) compute a hex-encoded `HMAC-SHA256` over the **raw UTF-8 JSON request body** using the shared partner webhook secret:

```typescript
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifySellOxPartnerWebhook(
  rawBodyUtf8: string,
  signatureHeader: string | undefined,
  webhookSecret: string,
): boolean {
  const normalized = (signatureHeader ?? '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normalized)) return false;

  const expectedHex = createHmac('sha256', webhookSecret)
    .update(rawBodyUtf8, 'utf8')
    .digest('hex');

  return timingSafeEqual(
    Buffer.from(expectedHex, 'hex'),
    Buffer.from(normalized, 'hex'),
  );
}
```

Supported `eventType` values (`PartnerWebhookEventTypeSchema`):
- `partner.booking.confirmed`
- `partner.agent.assigned`
- `partner.service.started`
- `partner.inspection.report_ready` *(requires `inspectionReport`; invalid for `MOVERS`)*
- `partner.booking.completed`
- `partner.booking.cancelled`
- `partner.sla.breached` *(requires `sla.status === 'BREACHED'` and non-empty `sla.breachReason`)*

---

## 5. Compliance-Gated Protected Token Reservations

Protected token holds (`packages/contracts/src/dto/reservations.ts`) allow a buyer to place a small refundable reservation hold on a high-intent listing while travelling to inspect it in person:

- **Regulatory Feature Gate:** Disabled by default in production; endpoints activate **only** when `RESERVATIONS_COMPLIANCE_APPROVED=true` following RBI Payment Aggregator / nodal escrow legal sign-off (`00 §1 D-17`, `01 §17 OQ-7`).
- **Dual Financial Caps:** Every hold must be a whole INR integer (`00 D-21`, zero paise) satisfying **both**:
  - `holdAmountInr <= Math.floor(listingPriceInr * 0.05)` (`<= 5%` of listing price)
  - `holdAmountInr <= 25_000` (`<= ₹25,000` absolute ceiling)
- **Verified Handover Release:** Funds transition to `RELEASED_TO_SELLER` only when the buyer presents the 6-digit numeric `handoverConfirmationCode` after in-person inspection, or automatically refund (`REFUNDED_TO_BUYER` / `EXPIRED`) if the seller no-shows, inspection fails, or the hold window (`1–168h`, default `48h`) expires.

