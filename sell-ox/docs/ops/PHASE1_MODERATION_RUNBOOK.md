# Sell-Ox — Phase 1 Moderation Ops Runbook

> **Audience:** Trust & Safety Moderators (`MODERATOR`), Admins (`ADMIN`), and On-Call Engineers (`P-6`).
> **Phase Scope:** Phase 1 MVP (`01 US-18.02`, `04 §2.14`, `11 §8`, `11 §10.4`).
> **Access Control:** Every `/v1/admin/*` route requires a valid JWT whose `role` is `MODERATOR` or `ADMIN`. Standard `USER` tokens receive `403 FORBIDDEN`. Every action writes an immutable, append-only row to `moderation_actions`.

---

## 1. Environment Variables & Auth Setup

```bash
export API_BASE_URL="http://localhost:4100"   # Replace with https://api.sellox.app in production
export MOD_TOKEN="<MODERATOR_OR_ADMIN_JWT>" # Never commit tokens or paste in public channels
```

All mutating requests (`POST`) support `Idempotency-Key` (UUID v4 recommended) to prevent duplicate enforcement on retries.

---

## 2. Prioritized Triage Workflow & Real `curl` Examples

### 2.1 Fetch the Moderation Queue (`GET /v1/admin/moderation/queue`)

Query parameters:
- `kind`: `ALL` (default) | `REPORTED` | `PENDING_REVIEW` | `HIGH_RISK`
- `mode`: optional canonical mode key (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`)
- `limit`: `1..50` (default `20`)
- `cursor`: opaque pagination cursor from previous `meta.nextCursor`

```bash
# Fetch top 20 highest-priority items across all modes
curl -sS "$API_BASE_URL/v1/admin/moderation/queue?kind=ALL&limit=20" \
  -H "Authorization: Bearer $MOD_TOKEN" | jq .

# Filter reported Real Estate listings only
curl -sS "$API_BASE_URL/v1/admin/moderation/queue?kind=REPORTED&mode=real_estate&limit=10" \
  -H "Authorization: Bearer $MOD_TOKEN" | jq .
```

Items are ordered by `riskScore DESC`, `createdAt ASC`, with computed `priorityScore = highestRiskScore * 2 + openReportCount * 25`. Review `listing`, `seller` (`trustScore`, `strikeCount60d`, `verifications`), `riskSignals`, and `openReports` before acting.

### 2.2 Moderate a Listing (`POST /v1/admin/listings/:id/moderate`)

Allowed `action` values: `APPROVE` | `REJECT` | `REMOVE` | `RESTORE`.

```bash
LISTING_ID="<LISTING_UUID>"

# Approve a legitimate listing held in PENDING_REVIEW
curl -sS -X POST "$API_BASE_URL/v1/admin/listings/$LISTING_ID/moderate" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "APPROVE",
    "reasonCode": "FALSE_POSITIVE_CLEAR",
    "note": "Verified original photos and valid Thiruvananthapuram location."
  }' | jq .

# Reject a PENDING_REVIEW listing (Tier 1 nudge — 0 account strikes)
curl -sS -X POST "$API_BASE_URL/v1/admin/listings/$LISTING_ID/moderate" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "REJECT",
    "reasonCode": "STOCK_PHOTO",
    "note": "Replace catalog image with real photos of the actual item."
  }' | jq .

# Remove an ACTIVE listing and resolve open reports (Tier 2+)
curl -sS -X POST "$API_BASE_URL/v1/admin/listings/$LISTING_ID/moderate" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "REMOVE",
    "reasonCode": "SCAM_ADVANCE_PAYMENT",
    "note": "Confirmed advance-fee QR request in chat.",
    "resolveReportIds": ["<REPORT_UUID_1>"]
  }' | jq .

# Restore a mistakenly removed listing
curl -sS -X POST "$API_BASE_URL/v1/admin/listings/$LISTING_ID/moderate" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "RESTORE",
    "reasonCode": "FALSE_POSITIVE_CLEAR",
    "note": "Re-reviewed; valid seller ownership invoice provided."
  }' | jq .
```

### 2.3 Warn, Suspend, or Unsuspend a User (`POST /v1/admin/users/:id/suspend`)

Allowed `action` values: `WARN_USER` | `SUSPEND_USER` | `UNSUSPEND_USER`.
(`ADMIN` role is required to act on `MODERATOR` accounts or overturn Tier-4 permanent bans.)

```bash
USER_ID="<USER_UUID>"

# Tier 2 formal warning (increments 60-day strike counter)
curl -sS -X POST "$API_BASE_URL/v1/admin/users/$USER_ID/suspend" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "WARN_USER",
    "reason": "Repeated duplicate relisting across Kazhakkoottam and Kulathoor.",
    "reasonCode": "SPAM_RELIST"
  }' | jq .

# Tier 3 temporary suspension (14 days — revokes refresh tokens, PATs, and active sessions)
curl -sS -X POST "$API_BASE_URL/v1/admin/users/$USER_ID/suspend" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "SUSPEND_USER",
    "reason": "Reached 3 Tier-2 strikes in 60 days for bait pricing.",
    "reasonCode": "SCAM_BAIT_PRICING",
    "durationDays": 14
  }' | jq .

# Tier 4 permanent ban (durationDays: null — ADMIN escalation required for reversal)
curl -sS -X POST "$API_BASE_URL/v1/admin/users/$USER_ID/suspend" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "SUSPEND_USER",
    "reason": "Confirmed QR advance-payment scam targeting multiple buyers.",
    "reasonCode": "SCAM_PAYMENT_QR",
    "durationDays": null
  }' | jq .

# Unsuspend user after review/appeal
curl -sS -X POST "$API_BASE_URL/v1/admin/users/$USER_ID/suspend" \
  -H "Authorization: Bearer $MOD_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{
    "action": "UNSUSPEND_USER",
    "reason": "Appeal verified — mistaken identity cleared.",
    "reasonCode": "FALSE_POSITIVE_CLEAR"
  }' | jq .
```

### 2.4 Check Operational Metrics (`GET /v1/admin/metrics`)

```bash
curl -sS "$API_BASE_URL/v1/admin/metrics" \
  -H "Authorization: Bearer $MOD_TOKEN" | jq .
```

Returns `openReports`, `pendingReviewListings`, `highRiskListingsLast24h`, `activeListingsByMode`, `newUsersLast24h`, `mcpCallsLast24h`, and `medianModerationSlaMinutes`.

---

## 3. Tiered Enforcement Policy (`01 §12.3`, `11 §8.2`)

| Tier | Trigger Examples | Action | Account & Appeal Impact |
|---|---|---|---|
| **Tier 1 — Nudge / Fix** | Wrong category, placeholder `₹1` price, blurry/stock photo, missing RERA disclosure | `REJECT` (`PENDING_REVIEW -> REJECTED`) with localized fix copy | **0 strikes.** Seller edits and resubmits immediately. |
| **Tier 2 — Removal + Strike** | Repeated `RELIST_SPAM`, counterfeit/misleading claims, bait pricing, off-platform link spam | `REMOVE` / `REJECT` + `WARN_USER`; `trustScore -= 15` | Rolling 60-day strike increments. Appealable within 7 days. |
| **Tier 3 — Temp Suspension (7–30 d)** | `>= 3` Tier-2 strikes in 60 days, mass messaging, odometer/condition fraud, harassment | `SUSPEND_USER` (`durationDays: 7..30`); hides active listings, revokes tokens & sockets | Chats frozen. Senior moderator reviews appeal within `<= 72 h`. |
| **Tier 4 — Permanent Ban & Escalation** | Confirmed advance-payment/QR scam, weapons/narcotics/wildlife, CSAM/NCII (`IT Act §67B`), severe MCP scraping | `SUSPEND_USER` (`durationDays: null`); revokes all `ApiToken`/`McpClient` + preserves evidence | Reversible **only by `ADMIN`** after verified mistaken-identity audit. |

### Canonical `reasonCode` Taxonomy
`SCAM_ADVANCE_PAYMENT` · `SCAM_PAYMENT_QR` · `SCAM_STOLEN_PHOTO` · `SCAM_BAIT_PRICING` · `PROHIBITED_WEAPONS` · `PROHIBITED_NARCOTICS` · `PROHIBITED_WILDLIFE` · `PROHIBITED_MEDICAL` · `PROHIBITED_STOLEN_GOODS` · `PROHIBITED_COUNTERFEIT` · `PROHIBITED_ADULT_NCII` · `PROHIBITED_DISCRIMINATORY` · `SPAM_RELIST` · `SPAM_MASS_MESSAGING` · `WRONG_CATEGORY` · `STOCK_PHOTO` · `HARASSMENT` · `MCP_SCRAPING_ABUSE` · `STATUTORY_TAKEDOWN_IT_RULES` · `FALSE_POSITIVE_CLEAR`.

---

## 4. IT Rules 2021 Statutory SLAs & Escalation (`11 §8.5`, `11 §10.4`)

| Workflow / Legal Mandate | Mandatory SLA | Action & Audit Requirement |
|---|---|---|
| **NCII / CSAM / Impersonation (`Rule 3(2)(b)`)** | **`<= 24 h`** (target `< 2 h`) | Remove immediately with `reasonCode: "PROHIBITED_ADULT_NCII"`, escalate to `ADMIN` + legal counsel. |
| **Court / Appropriate Govt Order (`Rule 3(1)(d)`)** | **`<= 36 h`** (target `< 12 h`) | Remove with `reasonCode: "STATUTORY_TAKEDOWN_IT_RULES"`; preserve snapshot & metadata for **180 days** (`Rule 3(1)(g)`). |
| **Grievance Officer Acknowledgement** | **`<= 24 h`** | Automated ticket receipt via `POST /v1/grievances` / `grievance@sellox.app`. |
| **Grievance Final Disposal** | **`<= 15 days`** | Reasoned closure logged in `grievance_tickets`, reported in admin metrics. |
| **High-Severity Auto-Hold (`riskScore >= 80` or `>= 3` reports)** | **`< 15 min`** (typical `< 5 s`) | Moves listing to `PENDING_REVIEW` automatically; triage `kind=HIGH_RISK` first each shift. |
| **Tier 2–4 Appeal Review (4-eyes)** | **`<= 72 h`** | Reviewer must differ from original `moderatorId`. |

---

## 5. Daily Shift Checklist & Privacy Rules

1. Run `GET /v1/admin/metrics` at shift start and record backlog counts.
2. Clear `kind=HIGH_RISK` and any `PROHIBITED_ADULT_NCII` / statutory items first.
3. Clear `kind=REPORTED`, then `kind=PENDING_REVIEW` oldest-first.
4. **Never** export or paste user `phoneE164`, `email`, or exact `listings.location` coordinates into Slack, tickets, or screenshots.
5. Note: `moderation_actions` is append-only (`trg_moderation_actions_immutable`). To correct a mistake, issue a counter-action (`RESTORE` or `UNSUSPEND_USER`) — never attempt direct SQL `UPDATE`/`DELETE`.
