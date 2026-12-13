# 01 — Product Requirements Document (PRD)

> **Title:** Sell-Ox — Product Requirements Document
> **Status:** Baseline v1.0
> **Date:** 2026-12-13
> **Audience:** Product owner, Lead/Architect agent, all implementing agents (app, api, workers, mcp, admin), QA, design, trust & safety
> **Related docs:** [INITIAL_PLAN.md](./INITIAL_PLAN.md) · [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (canonical contract — wins on any conflict) · [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) · [03_DATABASE_DESIGN.md](./03_DATABASE_DESIGN.md) · [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) · [05_MCP_SERVER_SPEC.md](./05_MCP_SERVER_SPEC.md) · [06_UI_DESIGN_SYSTEM.md](./06_UI_DESIGN_SYSTEM.md) · [07_FLUTTER_APP_ARCHITECTURE.md](./07_FLUTTER_APP_ARCHITECTURE.md) · [08_PAGE_SPECS_DISCOVERY.md](./08_PAGE_SPECS_DISCOVERY.md) · [09_PAGE_SPECS_TRANSACT_ACCOUNT.md](./09_PAGE_SPECS_TRANSACT_ACCOUNT.md) · [10_DOMAIN_LIFECYCLES.md](./10_DOMAIN_LIFECYCLES.md) · [11_INTELLIGENCE_TRUST_SAFETY.md](./11_INTELLIGENCE_TRUST_SAFETY.md) · [12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md) · [13_DEVOPS_ENVIRONMENTS.md](./13_DEVOPS_ENVIRONMENTS.md) · [14_EXECUTION_PLAN_MULTI_AGENT.md](./14_EXECUTION_PLAN_MULTI_AGENT.md) · [15_WORK_BREAKDOWN.md](./15_WORK_BREAKDOWN.md)

> [!IMPORTANT]
> Sell-Ox is a **greenfield** project. Nothing in `sell-ox/` exists yet except documentation. Every requirement below describes behaviour **to be built**. All identifiers (mode keys, category keys, attribute keys, enums, routes, events, queues, MCP tools, limits) come from [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md). New identifiers introduced by this PRD are listed in [§18 Proposed Contract Changes](#18-proposed-contract-changes).

---

## Table of Contents

1. [Product Summary](#1-product-summary)
2. [Goals & Non-Goals](#2-goals--non-goals)
3. [Launch Geography & Market](#3-launch-geography--market)
4. [Personas](#4-personas)
5. [Scope by Phase](#5-scope-by-phase)
6. [Requirement Conventions](#6-requirement-conventions)
7. [Epics & User Stories](#7-epics--user-stories)
   - [EP-01 Auth & Onboarding](#ep-01--auth--onboarding)
   - [EP-02 Mode System](#ep-02--mode-system)
   - [EP-03 Explore Map](#ep-03--explore-map)
   - [EP-04 Browse & Filters](#ep-04--browse--filters)
   - [EP-05 Search (keyword / NL / image / voice)](#ep-05--search-keyword--nl--image--voice)
   - [EP-06 Listing Detail](#ep-06--listing-detail)
   - [EP-07 Sell / Create Listing](#ep-07--sell--create-listing)
   - [EP-08 Media](#ep-08--media)
   - [EP-09 Chat & Deals (offers, visits)](#ep-09--chat--deals-offers-visits)
   - [EP-10 Saved Searches, Watchlist & Alerts](#ep-10--saved-searches-watchlist--alerts)
   - [EP-11 Notifications](#ep-11--notifications)
   - [EP-12 Profile, Trust, Verification & Reviews](#ep-12--profile-trust-verification--reviews)
   - [EP-13 Seller Dashboard](#ep-13--seller-dashboard)
   - [EP-14 MCP Platform & Connect your AI](#ep-14--mcp-platform--connect-your-ai)
   - [EP-15 In-app Assistant](#ep-15--in-app-assistant)
   - [EP-16 Agent Action Inbox](#ep-16--agent-action-inbox)
   - [EP-17 Intelligence (pricing, heatmaps, best value)](#ep-17--intelligence-pricing-heatmaps-best-value)
   - [EP-18 Trust & Safety & Moderation](#ep-18--trust--safety--moderation)
   - [EP-19 Admin Console](#ep-19--admin-console)
   - [EP-20 Boosts & Monetisation](#ep-20--boosts--monetisation)
   - [EP-21 Localisation & Accessibility](#ep-21--localisation--accessibility)
8. [Per-Mode Requirements](#8-per-mode-requirements)
9. [Non-Functional Requirements](#9-non-functional-requirements)
10. [Analytics Event Taxonomy](#10-analytics-event-taxonomy)
11. [KPIs & Success Metrics](#11-kpis--success-metrics)
12. [Prohibited Items Policy & Content Rules](#12-prohibited-items-policy--content-rules)
13. [Release Criteria per Phase](#13-release-criteria-per-phase)
14. [Assumptions](#14-assumptions)
15. [Dependencies](#15-dependencies)
16. [Risks & Mitigations](#16-risks--mitigations)
17. [Open Questions](#17-open-questions)
18. [Proposed Contract Changes](#18-proposed-contract-changes)

---

## 1. Product Summary

**Sell-Ox** (code identifier `sellox`) is a **map-first, hyperlocal buy-and-sell marketplace** for Android and iOS, built in Flutter, that can also be used from any MCP-capable AI assistant (Claude, Gemini, ChatGPT, Cursor, VS Code and others) through an official **MCP server** (`sellox`).

Three ideas define the product:

| # | Idea | What the user experiences |
|---|---|---|
| 1 | **The map is the home page** | The app opens on `/explore`: a live map of what is for sale around the user, with price pins, clustering, real-estate plot boundaries and a synced bottom card carousel. |
| 2 | **One app, many modes** | A top-bar mode switcher (`all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture` in MVP) reshapes theme colour, pins, filters, cards, detail pages and the sell form — all driven by server-side category schemas. |
| 3 | **Your AI can use it** | Users connect their AI client to `{MCP_PUBLIC_BASE_URL}/mcp` and can search, compare, analyse and (from Phase 2, with in-app approval) act on the marketplace. |

Supporting pillars: **trust & safety** (location fuzzing, masked contact, scam detection, duplicate-photo detection), **market intelligence** (fair-price bands, price history, heatmaps, best-value ranking) and **effortless selling** (photo → AI-drafted listing).

---

## 2. Goals & Non-Goals

### 2.1 Product goals

| ID | Goal | Measured by (see §11) |
|---|---|---|
| G-1 | Make "what is for sale near me" answerable in one screen. | Map → listing open rate; time-to-first-relevant-listing |
| G-2 | Let a casual seller publish a complete listing in under 3 minutes (Phase 1) and under 90 seconds with AI (Phase 2). | Median time `sell_started` → `listing_published` |
| G-3 | Create local liquidity in the launch area: enough listings and buyer conversations that items actually sell. | Active listings, chats per listing in 48 h, % marked sold |
| G-4 | Be measurably safer than OLX-style classifieds. | Reports per 1,000 listings, confirmed scam rate |
| G-5 | Make price fairness visible on every listing (Phase 2). | % active listings with a non-`UNKNOWN` `PriceVerdict` |
| G-6 | Be the first classifieds marketplace that is a first-class MCP data & action source. | PATs created, weekly active MCP users, tool error rate |
| G-7 | Serve Malayalam and English users equally from day one. | % sessions in `ml`; ml-language task completion parity |

### 2.2 Non-goals for MVP (Phase 0–1) — explicit

The MVP **will NOT**:

1. Process any payments — no boosts, no subscriptions, no token/reservation payments, no escrow (boost checkout arrives in Phase 2; escrow/protected payments are out of scope until Phase 4 per D-17).
2. Offer delivery, logistics or mover booking.
3. Support jobs, services, matrimonial, events, or rentals of goods other than real estate (`listingType = RENT` is real-estate only in MVP).
4. Enable the Phase 3 modes `fashion`, `hobbies`, `pets`, `commercial`, `free` (the `GIVEAWAY` listing type is still allowed within MVP modes).
5. Allow **any** MCP write tool (D-14: Phase 1 MCP is read-only), OAuth 2.1 for MCP (Phase 2), or MCP paid tiers.
6. Provide AI listing drafts from photos, fair-price bands/pin colours, semantic/image/voice search, heatmaps or best-value ranking (Phase 2).
7. Provide structured offers, masked calling, in-chat scam warnings or duplicate-photo detection (Phase 2).
8. Provide visit scheduling, safe-meet spots, deal timeline, reviews or government-ID verification (Phase 3).
9. Ship a web app or the Next.js admin console (admin console is Phase 3; MVP moderation uses a minimal internal tool — see EP-18 and §18).
10. Ship video uploads (Phase 2), 360° photos, inspection reports or third-party verification services.
11. Support cities outside Thiruvananthapuram district, or languages other than `en` and `ml`.
12. Share accounts with Teritory (D-01: separate identity).
13. Provide bulk listing, dealer CSV import or an auto-answer seller agent (Phase 3).
14. Show third-party advertising of any kind.

### 2.3 Long-term non-goals (all phases)

- Sell-Ox never holds goods, never acts as a seller of record, and never guarantees items.
- MCP and APIs never expose seller phone numbers, emails, exact private locations or other users' chats.
- No ranking manipulation for unpaid listings; paid promotion is always labelled "Promoted".

---

## 3. Launch Geography & Market

| Item | Decision |
|---|---|
| Launch city (Phase 1) | **Thiruvananthapuram**, starting with **Kazhakkoottam / Technopark** (D-12). Seed and marketing focus: Kazhakkoottam, Technopark Phase 1–3, Kulathoor, Sreekaryam, Pongumoodu, Kaniyapuram, Attingal road corridor. |
| Service boundary (Phase 1) | Listings may be created anywhere inside Thiruvananthapuram district; outside the district, the sell flow shows "Sell-Ox is not yet available here" and blocks publish (draft allowed). Browsing is not geo-blocked. |
| Second city (Phase 3) | **Kochi** (Ernakulam district), enabled by adding localities to `localities` and widening the service boundary — no app release required. |
| Phase 4 | Additional Kerala cities (Kozhikode, Thrissur), then other states, gated on moderation capacity. |
| Currency | INR only, integer whole rupees (D-21). Display with Indian grouping (₹1,20,000) and short forms (₹12.5 L, ₹1.2 Cr). |
| Languages | `en`, `ml` (D-24). |
| Timezone | Display `Asia/Kolkata`; store UTC (D-23). |
| Default map centre (no location permission) | Technopark Phase 1 gate, approx. 8.5581° N, 76.8816° E, zoom 14. |

---

## 4. Personas

### P-1 Casual Buyer — "Anjali, 27, Technopark QA engineer"

| Aspect | Detail |
|---|---|
| Context | Renting near Technopark; wants a second-hand washing machine and a scooter. Uses phone one-handed on commute. Bilingual, prefers English UI but searches in Manglish. |
| Needs | See items near her flat; know if the price is fair; know the seller is real; chat without giving her number. |
| Frustrations | Feed apps full of items 40 km away; fake listings demanding advance payment; spam calls after showing interest. |
| Success | Finds a relevant listing within 60 seconds of opening the app, chats in-app, buys within a week, never shares her number. |

### P-2 Serious Buyer / Researcher — "Rahul, 34, buying his first plot"

| Aspect | Detail |
|---|---|
| Context | Evaluating land in Kazhakkoottam–Pothencode; compares ₹/cent, road width and water source across dozens of plots over months. Uses Claude/ChatGPT daily. |
| Needs | Boundaries on the map, price-per-cent comparison, history and alerts for new plots in a drawn area; export/compare via his AI assistant. |
| Frustrations | Pins with no shape; no history; re-checking the app daily; copying details into spreadsheets by hand. |
| Success | Saved search with alerts on a drawn area; receives a push within minutes of a matching plot; asks his AI "compare these 6 plots by ₹/cent and road width" and gets a correct table. |

### P-3 Casual Seller — "Lakshmi, 52, homemaker selling a sofa and an old fridge"

| Aspect | Detail |
|---|---|
| Context | Moderately tech-comfortable, Malayalam-first; wants items gone before shifting house. |
| Needs | List in a minute from photos, in Malayalam; know a realistic price; no flood of calls; help with how bulky items get moved. |
| Frustrations | Long forms; unknown fair price; strangers calling at night; low-ball haggling. |
| Success | Publishes in under 3 minutes (90 seconds with AI draft in Phase 2), receives serious chats within 48 h, marks sold in-app. |

### P-4 Power Seller / Dealer / Agent — "Faisal, 40, used-bike dealer; Suresh, 45, real-estate agent"

| Aspect | Detail |
|---|---|
| Context | 20–150 items of inventory; responds to many leads; cares about speed and analytics. |
| Needs | Higher active-listing limit (Pro: 200), fast renew/mark-sold, per-listing views/saves/chats, lead management, bulk listing via AI/API (Phase 3). |
| Frustrations | 20-listing caps, retyping similar listings, losing track of leads, no analytics. |
| Success | Manages all inventory from the seller dashboard, answers leads with median response < 30 min, uses "duplicate previous listing" and (Phase 3) bulk drafts via MCP. |

### P-5 AI Power User / Developer — "Meera, 30, product manager who lives in Claude; Arun, 26, developer"

| Aspect | Detail |
|---|---|
| Context | Uses AI clients for research and automation; wants Sell-Ox as a tool inside workflows. |
| Needs | Easy connect (copyable config / one-tap), clear scopes, documented tools, quotas that allow real use, an audit log, safe write actions with approval. |
| Frustrations | Platforms with no API, scraping-only data, opaque rate limits, agents that act without consent. |
| Success | Connects in < 2 minutes with a PAT (Phase 1) or OAuth (Phase 2); tool calls succeed ≥ 98%; approves an AI-proposed offer from the Agent Action Inbox in one tap. |

### P-6 Moderator / Admin — "Nisha, Sell-Ox trust & safety"

| Aspect | Detail |
|---|---|
| Context | Small team (1–3 moderators at launch) covering reports, risk signals, prohibited items, MCP abuse. |
| Needs | Prioritised queue (risk level, report count), one-click actions with reasons, user history, duplicate-photo clusters, audit trail, MCP usage and token revocation. |
| Frustrations | Unprioritised queues, no context, actions without audit, abusers re-registering. |
| Success | Median time from report to decision < 4 h (Phase 3 target), 100% of moderation actions audited, scam rate trending down. |

---

## 5. Scope by Phase

Aligned with [INITIAL_PLAN §15](./INITIAL_PLAN.md#15-phased-roadmap) and decisions **D-11** (MVP modes), **D-13** (MCP access), **D-14** (AI write actions), **D-17** (payments).

```mermaid
flowchart LR
    P0["Phase 0: Foundations"] --> P1["Phase 1: MVP (Thiruvananthapuram)"]
    P1 --> P2["Phase 2: AI and Trust"]
    P2 --> P3["Phase 3: Deals and Scale (Kochi)"]
    P3 --> P4["Phase 4: Platform"]
```

| Phase | In scope (product) | Explicitly out of scope |
|---|---|---|
| **0 — Foundations** | Monorepo scaffold; DB with PostGIS/pgvector; phone OTP + Google auth; `GET /v1/modes`, `GET /v1/categories`, `GET /v1/categories/:key/schema` for the 6 MVP modes; design system & mode theming; mode switcher; bottom tabs shell; seed data (≥ 300 realistic Kerala listings across all MVP categories). | Any user-facing marketplace flow beyond login + mode switch. |
| **1 — MVP** | Modes (D-11): `all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`. Explore map (clusters, carousel, radius chips, real-estate boundaries); Browse with schema facets; Search (keyword + basic NL via `POST /v1/search/parse`); Listing detail; Sell wizard (manual form + photo upload, boundary drawing); chat (Socket.IO, text + image); watchlist; saved searches (centre/radius) with `INSTANT`/`DAILY` new-match alerts; notifications (push + in-app); profile (phone/email verification); basic seller dashboard; reports & blocks; minimal moderation; **MCP read tools** `get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`, `get_listing`, `compare_listings`, `market_stats` (anonymous + PAT, D-13); Connect-your-AI page with PATs. | Payments, MCP writes, OAuth, AI drafts, fair-price UI, offers, masked calls, visits, reviews, admin console, video. |
| **2 — AI & Trust** | AI listing draft from photos (`ai.listing_draft`); fair-price bands & pin colours; price history; NL + semantic + image + voice search; drawn-area (polygon) saved searches, price-drop alerts, `WEEKLY` digests, quiet hours; structured offers (48 h expiry); masked calls; chat scam detection (`chat.risk_scan`); duplicate-photo & price-anomaly detection; public Q&A; video (1 per listing); OAuth 2.1 + PKCE for MCP; **MCP write tools with Agent Action Inbox** (D-14); remaining MCP read/analysis tools, resources & prompts; in-app assistant; heatmaps; best-value sort; boosts via payment-gateway checkout (`BOOST_3D`, `BOOST_7D`, `TOP_7D`) and MCP pro tier (D-17). | Escrow/protected payments, visits/reviews, admin web console (moderation stays on the internal tool). |
| **3 — Deals & Scale** | Visits & safe-meet spots; deal timeline & reviews; seller analytics; GOVT_ID verification; auto-answer agent; bulk listing (MCP batch drafts); per-client agent action policies; inspections (partner); Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`); **Next.js admin console** (D-10); Kochi launch; performance work (cluster tiles, caching). | Payments beyond boosts. |
| **4 — Platform** | Web app; public developer docs & REST API for third parties; partner integrations (movers, inspectors); protected reservations / token payments (compliance-dependent, D-17); more cities & languages. | — |

---

## 6. Requirement Conventions

| Item | Convention |
|---|---|
| Epic ID | `EP-NN` (01–21). |
| Story ID | `US-NN.MM` where `NN` is the epic. IDs are permanent; removed stories are marked *Withdrawn*, never reused. |
| Story format | "As a … I want … so that …". |
| Priority | **P0** = required for MVP launch (Phase 0–1 release gate). **P1** = required for the Phase 2 release, or a Phase 1 stretch that may slip to Phase 2 without blocking MVP. **P2** = Phase 3–4 or nice-to-have. |
| Phase | The phase in which the story is planned to ship (0–4). |
| Acceptance criteria | Given/When/Then; each criterion is independently testable and maps to tests in [12_TESTING_QA_STRATEGY.md](./12_TESTING_QA_STRATEGY.md). |
| Limits | All numeric limits reference [00 §14](./00_FOUNDATION_DECISIONS.md#14-quotas--limits-defaults); if a limit changes there, the story follows automatically. |
| Personas | Referred to as P-1 … P-6 (§4). "Guest" = not signed in. |

Default behaviours applying to every story unless stated otherwise:

- Every API error is shown with a localised, human-readable message mapped from the canonical `error.code` (00 §8); `RATE_LIMITED`/`QUOTA_EXCEEDED` show the wait time from `RateLimit-Reset`.
- Every list uses cursor pagination (`limit` default 20, max 50).
- Every screen has loading (skeleton), empty, error (retry) and offline states.
- Every user-visible string exists in `en` and `ml`.

---

## 7. Epics & User Stories

### EP-01 — Auth & Onboarding

**Purpose:** Frictionless bilingual onboarding (`en`/`ml`), safe guest exploration, passwordless Phone OTP and Google Sign-In, resilient session lifecycle, and push device registration.  
**Phase mapping:** Phase 0 (auth primitives, onboarding shell) · Phase 1 (device registration, full location/area picker).  
**Primary personas:** Guest, P-1, P-2, P-3, P-4, P-5.

#### US-01.01 — First-Launch Onboarding & Language Selection
- **Story:** As a new visitor (Guest / P-1 / P-3), I want to pick my preferred language (`en` or `ml`), understand why location is requested, and select my initial interests so that Sell-Ox opens directly into relevant nearby items.
- **Priority:** P0 | **Phase:** 0 | **Personas:** Guest, P-1, P-3
- **Linkage:** Route `/onboarding`; `GET /v1/modes`; `00 §1 (D-24)`, `00 §5 (Language)`.
- **Acceptance Criteria:**
  1. **Given** the app is launched for the first time with no saved onboarding state, **When** `/onboarding` renders, **Then** the user can choose `English` (`en`) or `മലയാളം` (`ml`) immediately, and all subsequent onboarding cards update live in the chosen language.
  2. **Given** the user reaches the location prompt step, **When** they tap *Allow Location* and grant OS permission, **Then** the app stores the coordinate in memory/local state as the default `/explore` centre; **When** they deny OS permission or tap *Choose Area Manually*, **Then** they can pick a locality from `GET /v1/localities/search?q=` or fall back to the default Technopark Phase 1 centre (`8.5581° N, 76.8816° E`, zoom 14).
  3. **Given** the user is on the interest picker step, **When** they select one or more enabled modes (or skip), **Then** the primary selected mode becomes their initial active mode (or `all` if skipped/multiple) and onboarding completion is persisted so `/onboarding` is not shown on subsequent launches.
  4. **Given** the user completes the final onboarding card, **When** they view the optional "Connect your AI" teaser card, **Then** they can either tap *Continue to Explore* (`/explore`) or *Learn about AI Connect* (routed to `/me/ai` after sign-in).

#### US-01.02 — Guest Browsing & Just-in-Time Auth Gate
- **Story:** As a casual visitor (Guest), I want to browse `/explore`, `/browse`, `/search`, and `/listing/:id` without signing in so that I can evaluate local supply before creating an account.
- **Priority:** P0 | **Phase:** 0 | **Personas:** Guest, P-1, P-2
- **Linkage:** Routes `/explore`, `/browse`, `/search`, `/listing/:id`, `/login`; `00 §8 (UNAUTHORIZED)`.
- **Acceptance Criteria:**
  1. **Given** an unauthenticated user opens the app after onboarding, **When** they browse `/explore`, `/browse`, `/search`, or `/listing/:id`, **Then** read-only public endpoints succeed using anonymous IP rate limits (`60 req/min` per `00 §14`) and never display a blocking login wall.
  2. **Given** a Guest taps an authenticated action (*Chat*, *Make Offer*, *Watch/Save*, *Save Search*, *Sell*, *Report*, *Ask Question*, *Connect AI*), **When** the action is triggered, **Then** the app opens `/login` as a sheet/route preserving the intended destination, and upon successful login automatically resumes the pending action or target route.
  3. **Given** an anonymous user inspects a listing detail page, **When** the listing renders, **Then** seller phone numbers, exact private coordinates, and chat history are never returned in the API response.

#### US-01.03 — Phone OTP Sign-Up & Sign-In
- **Story:** As a user (P-1 / P-3 / P-4), I want to sign up or log in using my mobile number and a 6-digit SMS OTP so that I have a verified phone identity without remembering a password.
- **Priority:** P0 | **Phase:** 0 | **Personas:** P-1, P-3, P-4
- **Linkage:** Route `/login`; `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`; `User`, `AuthIdentity`, `OtpChallenge`, `Verification`; `00 §5 (AuthProvider.PHONE, VerificationType.PHONE)`, `00 §8`, `00 §14`.
- **Acceptance Criteria:**
  1. **Given** the user enters a valid E.164 phone number (default country code `+91`), **When** they tap *Send OTP* (`POST /v1/auth/otp/request`), **Then** the API generates a 6-digit OTP stored hashed in `otp_challenges` with a 5-minute TTL and sends it via `OTP_PROVIDER` (`console` in dev, `msg91`/`twilio` in prod).
  2. **Given** a valid active OTP challenge, **When** the user submits the 6-digit code (`POST /v1/auth/otp/verify`), **Then** the API creates or fetches the `User` and `AuthIdentity` (`PHONE`), marks `Verification` (`PHONE` -> `VERIFIED`), issues a 15-minute JWT access token and 30-day opaque refresh token (`00 §1 D-20`), and redirects to the preserved route or `/explore`.
  3. **Given** the user submits a wrong code, **When** verification runs, **Then** the API decrements remaining attempts and returns `400 OTP_INVALID` until 5 wrong attempts are reached, after which it returns `429 OTP_TOO_MANY_ATTEMPTS` and invalidates the challenge; expired codes (> 5 min) return `400 OTP_EXPIRED`.
  4. **Given** more than 3 OTP requests are sent for the same phone within 15 minutes, **When** the 4th request arrives, **Then** the API returns `429 RATE_LIMITED` with `RateLimit-Reset` header and the UI displays a localised countdown timer before allowing resend.
  5. **Given** the user account has `UserStatus = SUSPENDED` or `DELETED`, **When** OTP verification succeeds, **Then** login is denied with `403 FORBIDDEN` and a clear suspension/closure message.

#### US-01.04 — Google Sign-In
- **Story:** As a user (P-1 / P-2 / P-5), I want to sign in with my Google account in one tap so that I can start quickly using my existing device identity.
- **Priority:** P0 | **Phase:** 0 | **Personas:** P-1, P-2, P-5
- **Linkage:** Route `/login`; `POST /v1/auth/google`; `AuthIdentity (GOOGLE)`, `GOOGLE_OAUTH_CLIENT_IDS`.
- **Acceptance Criteria:**
  1. **Given** the user taps *Continue with Google* on `/login`, **When** the Google ID token is obtained and posted to `POST /v1/auth/google`, **Then** the API verifies the token signature and `aud` against `GOOGLE_OAUTH_CLIENT_IDS`, creates or matches the `AuthIdentity` (`GOOGLE`), sets user name/avatar defaults if newly created, and returns access + refresh tokens.
  2. **Given** a Google-only user has not yet verified a phone number, **When** they attempt to publish a listing (`POST /v1/listings/:id/publish`) or start a new chat (`POST /v1/conversations`), **Then** the system prompts them to complete `PHONE` OTP verification once (linking `AuthIdentity(PHONE)` to the same `User` account) to satisfy trust & anti-spam rules (`01 §9`, `INITIAL_PLAN §9`).
  3. **Given** an invalid or expired Google ID token, **When** `POST /v1/auth/google` is called, **Then** the API returns `401 UNAUTHORIZED` and does not create an account.

#### US-01.05 — Token Refresh, Reuse Detection & Logout
- **Story:** As a signed-in user, I want my session to stay active seamlessly for up to 30 days across app restarts and to revoke tokens cleanly on logout or suspected theft.
- **Priority:** P0 | **Phase:** 0 | **Personas:** P-1..P-6
- **Linkage:** `POST /v1/auth/refresh`, `POST /v1/auth/logout`; `RefreshToken`; `00 §1 (D-20)`, `00 §8`.
- **Acceptance Criteria:**
  1. **Given** the 15-minute access JWT has expired while a valid 30-day refresh token is stored securely on device, **When** concurrent API requests fail with `401 TOKEN_EXPIRED`, **Then** the Flutter client executes a single-flight `POST /v1/auth/refresh`, receives a new access JWT and rotated refresh token, and transparently retries queued requests.
  2. **Given** a previously rotated (already used) refresh token is replayed to `POST /v1/auth/refresh`, **When** the server detects reuse via the SHA-256 hash and family ID in `refresh_tokens`, **Then** the API immediately revokes the entire token family, returns `401 UNAUTHORIZED`, and forces re-authentication.
  3. **Given** the user taps *Log out* in `/me/settings`, **When** `POST /v1/auth/logout` succeeds, **Then** the current refresh token family is revoked, the registered push device is deregistered (`DELETE /v1/me/devices/:id`), local secure tokens and private caches are cleared, and the app navigates to `/explore` as Guest.

#### US-01.06 — Push Device Registration
- **Story:** As a signed-in user, I want my device push token synced automatically so that I receive timely chat, alert, and approval notifications.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1..P-5
- **Linkage:** `POST /v1/me/devices`, `DELETE /v1/me/devices/:id`; `Device` table; `00 §6`.
- **Acceptance Criteria:**
  1. **Given** a signed-in user grants push notification permission (or the FCM/APNs token refreshes), **When** the app starts or receives a new token, **Then** it calls `POST /v1/me/devices` with token, platform (`android`/`ios`), and active `Language` (`en`/`ml`).
  2. **Given** the user switches app language in `/me/settings`, **When** `PATCH /v1/me` updates language, **Then** the device record's `locale` updates so subsequent push payloads match the chosen language.

---

### EP-02 — Mode System

**Purpose:** Enable one app to dynamically transform theme, map pins, filters, cards, detail views, and listing creation across marketplace verticals via server-driven mode and category schemas.  
**Phase mapping:** Phase 0 (core mode engine + 6 MVP modes) · Phase 1 (full mode-aware screens) · Phase 3 (Phase 3 modes rolled out via config).  
**Primary personas:** Guest, P-1, P-2, P-3, P-4.

#### US-02.01 — Server-Driven Mode & Category Schema Registry
- **Story:** As the client app and external AI clients, I want to fetch enabled modes, category trees, and JSON category schemas with versions from the server so that new attributes or modes deploy without requiring an app update.
- **Priority:** P0 | **Phase:** 0 | **Personas:** All users, P-5
- **Linkage:** `GET /v1/modes`, `GET /v1/categories`, `GET /v1/categories/:key/schema`; `Mode`, `Category`; `00 §4`, `00 §6`, `00 §7`.
- **Acceptance Criteria:**
  1. **Given** the app boots or refreshes metadata, **When** it calls `GET /v1/modes` and `GET /v1/categories` with `Accept-Language: en|ml`, **Then** the API returns all enabled `Mode` definitions (`key`, localized name, theme color, default radius km, display order) and `Category` hierarchy (`mode.slug` keys) including schema version.
  2. **Given** a user opens Browse facets or Sell form for a category `<key>`, **When** the schema version differs from the cached schema (or is not cached), **Then** the app fetches `GET /v1/categories/:key/schema` containing attribute definitions (type, unit, required flag, enum options, facet rules), card 3-slot layout, detail sections, and form step definitions.
  3. **Given** the device is offline at boot, **When** `GET /v1/modes` cannot be reached, **Then** the app renders smoothly using the last cached mode & schema bundle (or bundled Phase 1 baseline fallback).

#### US-02.02 — Top-Bar Mode Switcher & App-Wide Theme/Context Transformation
- **Story:** As a user (P-1 / P-2 / P-3), I want to tap the top-bar Sell-Ox pill to open the Mode Selector Sheet and switch modes so that the app adapts immediately to Real Estate, Motors, Gadgets, Appliances, Furniture, or All Items.
- **Priority:** P0 | **Phase:** 0 | **Personas:** Guest, P-1, P-2, P-3, P-4
- **Linkage:** `StatefulShellRoute` branches `explore`, `browse`, `sell`, `deals`, `me` (`00 §12`); `00 §4.1`.
- **Acceptance Criteria:**
  1. **Given** the user is on any top-level tab (`explore`, `browse`, `sell`, `deals`, `me`), **When** they tap the Sell-Ox logo + active mode label in the top bar, **Then** the Mode Selector Sheet opens showing all enabled modes with localized names, icons, and theme accent chips.
  2. **Given** the user selects `motors` (or any other mode), **When** the mode changes, **Then** within 1 frame / < 100 ms the app updates the `ThemeData` primary color (per `00 §4.1`, e.g. `#DC2626` for `motors`), bottom nav tint, map default radius (e.g. `15 km`), quick filter chips, Browse facets, and current tab content, and persists the selected mode across app restarts.
  3. **Given** the user switches from `real_estate` to `motors` while on `/explore`, **When** the mode changes, **Then** active category-specific facet filters from the prior mode are cleared (retaining map viewport centre) and `GET /v1/map/listings` fetches listings for the newly selected mode.

#### US-02.03 — Virtual `all` Mode Aggregation
- **Story:** As a casual browser (P-1), I want an `all` ("All Items") home mode so that I can see everything available near me across categories without guessing a mode first.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1
- **Linkage:** Mode `all` (`#4F46E5`, 5 km default radius, `00 §4.1`).
- **Acceptance Criteria:**
  1. **Given** the active mode is `all`, **When** `/explore` or `/browse` loads, **Then** listings across all enabled concrete modes are aggregated using a 5 km default radius and colour `#4F46E5`.
  2. **Given** the active mode is `all`, **When** listing pins or cards render, **Then** each pin displays the item's concrete mode icon + price and each card displays a mode/category badge plus its category's 3 data slots.
  3. **Given** the user taps the `+ Sell` tab while in `all` mode, **When** `/sell` opens, **Then** step 1 prompts the user to select a concrete mode and category (since `all` has no own categories per `00 §4.1`).

#### US-02.04 — Config-Driven Rollout of Phase 3 Modes
- **Story:** As a product operator, I want to enable `fashion`, `hobbies`, `pets`, `commercial`, and `free` in Phase 3 via server mode & category configuration so that new verticals launch without forcing users to upgrade the mobile app.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-1, P-3, P-6
- **Linkage:** `00 §4.1` Phase 3 modes (`#DB2777`, `#0D9488`, `#D97706`, `#475569`, `#16A34A`); `GET /v1/modes`, `/v1/admin/*`.
- **Acceptance Criteria:**
  1. **Given** a Phase 3 mode (e.g. `hobbies`) has its `Category` schemas published and `Mode.enabled = true` on the backend, **When** an existing v1 app refreshes `GET /v1/modes` and `GET /v1/categories/:key/schema`, **Then** the new mode appears in the Mode Selector Sheet with its configured color (`#0D9488`), default radius (`10 km`), filters, card slots, and sell wizard steps with zero client code changes.

---

### EP-03 — Explore Map

**Purpose:** Deliver the signature map-first hyperlocal marketplace landing screen with clustered pins, synced card carousel, radius/ETA controls, real-estate plot boundaries, and Phase 2 fair-price colours, heatmaps, and draw-to-search.  
**Phase mapping:** Phase 1 (clusters, carousel, radius/ETA, boundaries, offline cache) · Phase 2 (fair-price pin colours, heatmaps, lasso draw-to-search, layer toggles) · Phase 3 (vector/cluster tile scale, safe-meet spots layer).  
**Primary personas:** Guest, P-1, P-2.

#### US-03.01 — Viewport Map Discovery & Server-Side Clustering
- **Story:** As a buyer (P-1 / P-2), I want the app to open on a live map of nearby listings that clusters smoothly at city zoom and reveals individual price pins when zoomed in so that I can see exact local supply without clutter.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/explore`; `GET /v1/map/listings`, `GET /v1/meta/version` (`MAP_TILE_URL`, `MAP_TILE_ATTRIBUTION`); `00 §1 (D-16, D-22, D-26)`, `00 §7`.
- **Acceptance Criteria:**
  1. **Given** the user opens `/explore`, **When** the map renders, **Then** tiles load from the env-configured `MAP_TILE_URL` with visible `MAP_TILE_ATTRIBUTION`, centred on the user's location (or manual area / Technopark `8.5581° N, 76.8816° E`) at the active mode's default zoom/radius.
  2. **Given** the user pans or zooms the map, **When** movement settles for 300 ms, **Then** the app calls `GET /v1/map/listings` with `bbox`, zoom level, active `mode`, and active filters; at low zoom levels the server returns PostGIS cluster nodes with count badges, and at high zoom returns individual listings at their `public_location` coordinates.
  3. **Given** a listing has `LocationPrecision = APPROXIMATE`, **When** rendered on the map, **Then** the pin sits at its deterministic 250–600 m fuzzed `public_location` with a subtle translucent approximate-radius ring visible on selection, never exposing the private exact coordinate (`00 §1 D-26`).
  4. **Given** the user taps a cluster marker, **When** tapped, **Then** the map smoothly animates to the cluster's bounding box/next zoom threshold until individual pins expand.

#### US-03.02 — Synced Bottom Card Carousel & Quick Filter Chips
- **Story:** As a one-handed mobile user (P-1), I want a horizontally swipeable bottom card carousel synced with map pins and top quick filter chips so that I can scan nearby items effortlessly with my thumb.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/explore`; `00 §4.3`, `01 §8`.
- **Acceptance Criteria:**
  1. **Given** individual pins are visible in the current viewport, **When** the user taps a map pin, **Then** the pin enters selected/highlighted state and the bottom carousel smoothly scrolls to the corresponding listing card.
  2. **Given** the user swipes horizontally through the bottom carousel, **When** a card snaps into focus, **Then** the corresponding map pin highlights (and the map gently pans to bring it into view if off-centre).
  3. **Given** a card renders in the carousel, **When** displayed, **Then** it shows the cover thumbnail (`card` variant), formatted INR price, mode/category icon, the category's 3 schema-defined data slots, distance/ETA, relative posted time (in Asia/Kolkata), seller verification badge, and an optimistic save-heart toggle (or Phase 2 `PriceVerdict` badge).
  4. **Given** mode-specific quick filter chips appear below the top bar (e.g., in `motors`: *Cars*, *Bikes*, *Scooters*, *Under ₹50k*, *2020+*), **When** the user taps a chip, **Then** the chip activates in the mode accent color and refreshes `GET /v1/map/listings` immediately.

#### US-03.03 — "Search This Area" Pill, Radius Selector & Travel-Time ETA
- **Story:** As a buyer (P-1), I want to control search radius (1/3/5/10/25 km), see travel-time ETAs by walk/2-wheeler/car, and refresh results after panning so that I only consider items I can realistically reach.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/explore`; `GET /v1/map/listings`, `ROUTING_BASE_URL` (OSRM/Valhalla); `00 §1 (D-16)`, `00 §4.1`, `00 §13`.
- **Acceptance Criteria:**
  1. **Given** the user pans the map away from the last fetched area, **When** panning ends, **Then** a floating *"Search this area"* pill appears; tapping it re-queries `GET /v1/map/listings` for the new viewport.
  2. **Given** the user taps the radius chip, **When** they choose `1`, `3`, `5`, `10`, or `25 km` (pre-selected to the mode default from `00 §4.1`), **Then** the map draws a subtle radius circle and filters results to `radiusKm` from the origin.
  3. **Given** the user selects travel mode (*Walk*, *2-Wheeler*, or *Car*), **When** results load, **Then** cards display travel ETA computed via `ROUTING_BASE_URL` (gracefully falling back to straight-line distance if routing is unreachable, never failing the map request).
  4. **Given** the user goes offline after viewing `/explore`, **When** they reopen `/explore` without network, **Then** the app displays the last cached viewport pins and carousel cards with a non-blocking *"Offline — showing cached area"* banner.

#### US-03.04 — Real Estate Plot Boundary Polygons & Fresh Pin Pulse
- **Story:** As a property buyer (P-2), I want to see plot and property boundaries drawn directly on the map and notice newly listed items so that I can judge plot shape and spot fresh opportunities quickly.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-2, P-1
- **Linkage:** `real_estate` mode; `Listing.boundary` (`geography(Polygon,4326)`); `00 §1 (D-22)`, `00 §6`.
- **Acceptance Criteria:**
  1. **Given** the active mode is `real_estate` (or a `real_estate` listing is selected in `all` mode) and zoom ≥ 15, **When** a listing has a non-null `boundary` polygon and `LocationPrecision = EXACT`, **Then** the map renders the semi-transparent mode-tinted (`#059669`) boundary polygon alongside its price pin; tapping inside the polygon selects that listing.
  2. **Given** a listing has `LocationPrecision = APPROXIMATE`, **When** rendered in `real_estate`, **Then** no exact plot boundary is exposed and only the fuzzed approximate circle is shown.
  3. **Given** a listing was published after the user's previous `/explore` visit timestamp (within the past 24 hours), **When** its pin renders, **Then** a subtle *"New"* badge/pulse distinguishes it from older pins.

#### US-03.05 — Fair-Price Pin Colours & Price-per-Unit Heatmap Layer
- **Story:** As a buyer (P-1 / P-2), I want map pins colour-coded by fair-price verdict and an optional ₹/cent or ₹/sq.ft heatmap layer in Real Estate so that I can spot undervalued deals and compare neighbourhood pricing visually.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2
- **Linkage:** `GET /v1/map/listings`, `GET /v1/map/heatmap`; `PriceVerdict` (`GOOD`, `FAIR`, `HIGH`, `UNKNOWN`, `00 §5`).
- **Acceptance Criteria:**
  1. **Given** Phase 2 intelligence is active, **When** individual listing pins render, **Then** pins show green + upward-value icon for `GOOD`, neutral slate for `FAIR`, orange + above-market indicator for `HIGH`, and standard mode styling for `UNKNOWN` (never relying on color alone).
  2. **Given** the user enables the *Price Heatmap* layer toggle on `/explore` (primarily `real_estate`), **When** `GET /v1/map/heatmap` returns grid cells meeting the privacy minimum listing threshold, **Then** a semi-transparent choropleth/heatmap overlay renders with an on-screen ₹/cent (or ₹/sq.ft) legend.

#### US-03.06 — Draw-to-Search Lasso Polygon & Map Layer Toggles
- **Story:** As a serious buyer (P-2), I want to draw a custom boundary with my finger on the map and save that shape as an alert so that I only see listings inside specific roads or neighbourhoods.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-2, P-1
- **Linkage:** `GET /v1/map/listings`, `GET /v1/search` (`polygon` param, `00 §8`), `POST /v1/saved-searches`.
- **Acceptance Criteria:**
  1. **Given** the user taps the *Draw* (lasso) icon on `/explore`, **When** they trace a closed shape on the map with one finger, **Then** the polygon snaps closed, encodes as a polyline (`polygon` filter), re-queries listings strictly within the polygon via PostGIS `ST_Covers`/`ST_Intersects`, and surfaces *"Save this area as an alert"* and *"Clear shape"* actions.
  2. **Given** the user opens the Map Layers sheet, **When** they toggle *Heatmap*, *My Saved Areas*, or (Phase 3) *Safe-Meet Spots*, **Then** the respective overlay layer activates/deactivates without resetting active filters.

#### US-03.07 — High-Density Map Tile Optimization & Safe-Meet Layer
- **Story:** As a user in a dense city like Kochi, I want map clusters and safe-meet locations to stay fluid at high listing counts so that exploration never lags.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-1, P-2
- **Linkage:** `GET /v1/map/listings`, `GET /v1/safe-meet-spots?lat=&lng=`; `SafeMeetSpot`.
- **Acceptance Criteria:**
  1. **Given** > 5,000 active listings fall inside a metropolitan viewport, **When** panning or zooming occurs, **Then** cached spatial cluster grids keep server response within NFR p95 SLA (< 300 ms) and Flutter map rendering at 60 fps.
  2. **Given** the user enables the *Safe-Meet Spots* layer toggle in Phase 3, **When** `GET /v1/safe-meet-spots` returns curated public spots in the viewport, **Then** distinct shield/pin markers appear with spot name, address, and opening hours.

---

### EP-04 — Browse & Filters

**Purpose:** Provide a structured list/grid browsing view synchronised with `/explore` filters, dynamic schema-generated facets, canonical sorting, and side-by-side comparison.  
**Phase mapping:** Phase 1 (list/grid, dynamic facets, core sorts, compare tray) · Phase 2 (`best_value` sort, personalised rails, adaptive facet ordering).  
**Primary personas:** Guest, P-1, P-2.

#### US-04.01 — Mode-Aware Browse Feed & Map–List Continuity
- **Story:** As a buyer (P-1 / P-2), I want to switch between the Explore map and Browse list while keeping my exact area and filters so that I can scan many listings in grid or list format without re-entering criteria.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/browse`; `GET /v1/search`; `00 §8`, `01 §8`.
- **Acceptance Criteria:**
  1. **Given** the user has active filters, radius, or area bounds in `/explore` and switches to the `browse` tab (or vice versa), **When** `/browse` opens, **Then** all mode, category, facet, price, and geographic filters carry over automatically and fetch `GET /v1/search` with cursor pagination (`limit=20`).
  2. **Given** the user is on `/browse`, **When** they tap the layout toggle, **Then** items switch between 2-column compact grid and detailed list cards, persisting preference locally.
  3. **Given** active filters yield 0 results, **When** the empty state renders, **Then** the UI offers one-tap *"Widen radius to 25 km"*, *"Clear filters"*, or *"Search in nearby localities"*.

#### US-04.02 — Schema-Driven Facet Filter Sheet & Active Filter Chips
- **Story:** As a buyer (P-1 / P-2), I want category-specific filters (such as km driven, fuel type, RAM/battery health, or area in cents) generated automatically from the category schema so that I can narrow results precisely.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** `GET /v1/categories/:key/schema`, `GET /v1/search` (`attr.<key>=`, `attr.<key>.min=`, `attr.<key>.max=`, `00 §8`).
- **Acceptance Criteria:**
  1. **Given** the user opens the Filter Sheet in a concrete mode (or chooses a sub-category like `motors.car` or `gadgets.laptop`), **When** the sheet renders, **Then** it builds range sliders/inputs (`.min`/`.max`), multi-select chips (comma-separated values), boolean toggles, and unit selectors strictly from `GET /v1/categories/:key/schema`, alongside top-level filters (`listingType`, `priceMin`, `priceMax`, `condition[]`).
  2. **Given** filters are selected, **When** the user views `/browse`, **Then** a scrollable active filter chip bar appears with an *"x"* on each chip; tapping *"x"* removes that single constraint and refreshes results, and a *"Reset all"* clears all facets.
  3. **Given** Phase 2 telemetry is available, **When** the Filter Sheet opens for a mode/area, **Then** high-usage facets for that mode/area appear at the top while unused attributes collapse under *"More filters"*.

#### US-04.03 — Canonical Sorting & Personalised Discovery Rails
- **Story:** As a buyer (P-1), I want to sort results by relevance, nearest, newest, price, or best value, and revisit items I recently viewed so that I can pick up research quickly.
- **Priority:** P0 | **Phase:** 1 (`best_value` & personalised rails in Phase 2) | **Personas:** Guest, P-1, P-2
- **Linkage:** `GET /v1/search` (`sort` = `relevance` | `nearest` | `newest` | `price_asc` | `price_desc` | `best_value`, `00 §8`).
- **Acceptance Criteria:**
  1. **Given** the user opens the Sort selector on `/browse` or `/search`, **When** they choose `nearest`, `newest`, `price_asc`, `price_desc`, `relevance` (default when `q` is set), or (Phase 2) `best_value`, **Then** `GET /v1/search` re-queries from cursor 0 using the selected sort.
  2. **Given** the user has viewed or saved listings in prior sessions (Phase 2), **When** viewing `/browse` without an active search query, **Then** horizontal rails *"Recently viewed"* and *"Because you saved..."* render above or between feed sections with valid active listings only.

#### US-04.04 — Side-by-Side Compare Tray
- **Story:** As a researcher (P-2 / P-1), I want to add up to 4 listings into a compare tray and view their normalised attributes side-by-side so that I can weigh trade-offs without taking manual notes.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/compare`; `GET /v1/listings/:id`; `00 §12`, `01 §3 (item 20)`.
- **Acceptance Criteria:**
  1. **Given** the user taps *Compare* on a listing card or detail page, **When** fewer than 4 items are in the tray, **Then** the item is added and a floating sticky compare bar displays item thumbnails (`1–4`); attempting to add a 5th shows a clear message (*"Maximum 4 items can be compared at once"*).
  2. **Given** the user adds an item from a different mode than items already in the tray, **When** added, **Then** the app warns that comparing across different modes aligns only common fields (price, distance, condition, trust) or offers to start a new comparison.
  3. **Given** 2–4 listings are in the tray and the user taps *Compare*, **When** `/compare?ids=...` opens, **Then** it renders a sticky-header comparison matrix of photo, price, fair-price verdict (Phase 2), seller trust, distance, and every schema attribute, highlighting differences and allowing one-tap removal or deep-link sharing.

---

### EP-05 — Search (keyword / NL / image / voice)

**Purpose:** Replace brittle keyword-only classifieds search with bilingual typo-tolerant search, natural-language query parsing into editable chips, semantic vector hybrid ranking, visual image search, and voice input.  
**Phase mapping:** Phase 1 (keyword, locality/synonym/Manglish matching, basic NL parse) · Phase 2 (pgvector semantic hybrid, full LLM NL parse, image search, voice search).  
**Primary personas:** Guest, P-1, P-2, P-3.

#### US-05.01 — Unified Search, Typo Tolerance, Synonyms & Manglish
- **Story:** As a buyer (P-1), I want to search using casual spelling, Manglish, or local place names and still find exact matches so that typos or Malayalam-English phrasing never yield empty screens.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Route `/search`; `GET /v1/search`, `GET /v1/localities/search?q=`; `Locality`; PostgreSQL `pg_trgm` + `unaccent` (`00 §1 D-05`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** the user taps the top-bar search icon from any tab, **When** `/search` opens before typing, **Then** it displays recent local searches (clearable), popular nearby searches, and the user's saved searches.
  2. **Given** the user types a query with typos (`"washng mashine"`), synonyms (`"fridge"` matching `"refrigerator"`), Manglish (`"veedu"` / `"vandi"` / `"bhoomi"`), or Malayalam script (`"വീട്"` / `"സ്കൂട്ടർ"`), **When** `GET /v1/search` runs, **Then** `pg_trgm`, `unaccent`, and the bilingual synonym/locality gazetteer match relevant listings and rank exact/closer matches highest.
  3. **Given** the user types a locality name (e.g., `"Kazhakootam"` vs `"Kazhakkoottam"`), **When** `GET /v1/localities/search?q=` is queried, **Then** matching `Locality` entries (`en`, `ml`, aliases) appear in autocomplete and centre the search on that locality's geometry.

#### US-05.02 — Natural-Language Query Parsing into Editable Filter Chips
- **Story:** As a buyer (P-1 / P-2), I want to type natural sentences like *"2019+ Activa under 55k near Technopark"* and see them converted into structured filter chips so that I can verify and tweak what the system understood.
- **Priority:** P0 (Phase 1 basic parser) / P1 (Phase 2 full LLM parser) | **Phase:** 1–2 | **Personas:** Guest, P-1, P-2
- **Linkage:** `POST /v1/search/parse` -> `GET /v1/search`; `AiJobType.NL_QUERY_PARSE` (`00 §5`); `00 §7`.
- **Acceptance Criteria:**
  1. **Given** the user submits a multi-clause search query on `/search`, **When** `POST /v1/search/parse` processes the string, **Then** it extracts recognized mode/category, `listingType` (e.g., `"rent"` -> `RENT`), `priceMin`/`priceMax` (including Indian units `"55k"`, `"6L"`, `"1.2Cr"`), `Locality` coordinates/radius, and schema attributes (`year >= 2019`), validating every parsed attribute against the category schema.
  2. **Given** parsed filters return from `POST /v1/search/parse`, **When** `/search` renders results, **Then** every extracted constraint displays as an editable/removable filter chip above the results list alongside any residual keyword term `q`.
  3. **Given** the upstream LLM parser is unavailable or times out (Phase 2), **When** `POST /v1/search/parse` falls back, **Then** deterministic rule/gazetteer parsing + keyword `GET /v1/search` still returns results without surfacing an error screen.

#### US-05.03 — Hybrid Semantic Vector Search
- **Story:** As a buyer (P-1 / P-2), I want descriptive searches (such as *"quiet independent house near IT park with car parking"*) to understand meaning beyond exact word matches so that I don't miss well-suited listings phrased differently by sellers.
- **Priority:** P1 | **Phase:** 2 | **Personas:** Guest, P-1, P-2
- **Linkage:** `GET /v1/search`, `listing.embed` queue, `ListingEmbedding.text_vec` (`vector(768)`), `AiJobType.TEXT_EMBED`.
- **Acceptance Criteria:**
  1. **Given** listings are published or updated, **When** `listing.embed` completes, **Then** a `768`-dimension `text_vec` embedding (combining title, description, localized category, and attributes) is stored in `listing_embeddings`.
  2. **Given** a user searches with `sort=relevance`, **When** `GET /v1/search` executes, **Then** results blend pgvector cosine similarity with full-text/trigram score and geographic proximity while strictly respecting all hard facet/price/polygon filters.

#### US-05.04 — Visual / Image Search
- **Story:** As a buyer (P-1), I want to snap or upload a photo of a product (like a chair or bike model) and find visually similar items nearby so that I don't have to guess the exact brand or model name.
- **Priority:** P1 | **Phase:** 2 | **Personas:** Guest, P-1
- **Linkage:** `POST /v1/search/image`, `ListingEmbedding.image_vec` (`vector(768)`), `AiJobType.IMAGE_EMBED`.
- **Acceptance Criteria:**
  1. **Given** the user taps the camera icon in the search bar, **When** they capture or pick an image (≤ 15 MB, supported image MIME type), **Then** the app posts it to `POST /v1/search/image` (with optional current mode and location filters).
  2. **Given** the image embedding is computed, **When** `pgvector` similarity runs against `listing_embeddings.image_vec`, **Then** active matching listings ordered by visual similarity + proximity render in the results list; invalid file types return `415 UNSUPPORTED_MEDIA_TYPE`.

#### US-05.05 — Bilingual Voice Search (`en` / `ml`)
- **Story:** As a Malayalam-first or on-the-go user (P-3 / P-1), I want to speak my search in Malayalam or English so that I can find items without typing.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-3, P-1
- **Linkage:** `/search` microphone button -> `POST /v1/search/parse` -> `GET /v1/search`.
- **Acceptance Criteria:**
  1. **Given** the user taps the microphone icon in `/search` and grants microphone permission, **When** they speak in `en` or `ml` (matching toggle or auto-detected), **Then** speech transcribes live into the search box and triggers `POST /v1/search/parse` + `GET /v1/search`.
  2. **Given** microphone permission is denied, **When** the user taps the mic icon, **Then** a polite prompt explains how to enable microphone access in OS settings without blocking keyboard search.

---

### EP-06 — Listing Detail

**Purpose:** Present complete, honest, mode-tailored listing information—including media, specs, location boundary/radius, seller trust, price fairness, risk warnings, and Q&A—with clear transaction actions.  
**Phase mapping:** Phase 1 (core detail, gallery, mode sections, similar items, view tracking) · Phase 2 (fair-price band, price history, risk banner, Q&A, Ask AI) · Phase 3 (auto-answer badge, inspection report).  
**Primary personas:** Guest, P-1, P-2, P-3.

#### US-06.01 — Core Listing Detail, Gallery & View Tracking
- **Story:** As a buyer (P-1 / P-2), I want to inspect high-resolution photos, key specs, seller reputation, approximate/exact location, and clear actions on `/listing/:id` so that I can decide whether to contact the seller.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** Routes `/listing/:id`, `/listing/:id/gallery`, `/seller/:id`; `GET /v1/listings/:id`, `POST /v1/listings/:id/view`; deep link `sellox://listing/:id` (`00 §1 D-18`, `00 §12`).
- **Acceptance Criteria:**
  1. **Given** the user opens `/listing/:id` (via card tap or `sellox://listing/:id` deep link), **When** `GET /v1/listings/:id` returns an `ACTIVE` or `RESERVED` listing, **Then** the screen renders: swipeable media carousel (tapping opens `/listing/:id/gallery` pinch-zoom view with `"Taken in Sell-Ox"` badge where `takenInApp = true`), title, formatted INR price + `negotiable` / `openToExchange` pills, `publicCode` (`SX-XXXXXX`), listing age & status badge, description, condition grade (for non-`real_estate`), location map preview (`APPROXIMATE` circle or `EXACT` pin/boundary), seller trust card (name, badges, rating, response time, sold count, last active), and sticky bottom CTA bar (*Chat*, *Save*, plus *Make Offer* / *Schedule Visit* when enabled).
  2. **Given** a non-owner opens an `ACTIVE` listing detail page, **When** the screen settles, **Then** the app calls `POST /v1/listings/:id/view` once per session to increment `listing_stats_daily.views` (deduplicated per user/session window).
  3. **Given** the listing is `SOLD`, `EXPIRED`, `REMOVED`, or `REJECTED`, **When** a non-owner opens `/listing/:id`, **Then** `SOLD`/`EXPIRED` listings display a prominent status banner disabling Chat/Offer actions while keeping *"Browse similar items"* accessible, and `REMOVED`/`REJECTED` return `404 NOT_FOUND` or a clean unavailable screen to non-owners.

#### US-06.02 — Mode-Specific Detail Blocks & Similar Listings
- **Story:** As a buyer evaluating specialized items (P-1 / P-2), I want mode-tailored blocks—such as ₹/cent and unit conversion for land, EMI estimator for cars, or battery health and bill status for phones—plus cheaper/similar alternatives so that I have full context.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2
- **Linkage:** `GET /v1/listings/:id`, `GET /v1/listings/:id/similar`; `00 §4.3`, `INITIAL_PLAN §7.5`.
- **Acceptance Criteria:**
  1. **Given** a `real_estate` listing, **When** `/listing/:id` renders, **Then** the property block displays area converted across `cents`, `sqft`, and `acres` (using `area_sqft_normalized`), computed `₹/cent` and `₹/sq.ft`, interactive plot boundary map (if `EXACT`), and road/water/electricity/ownership badges (plus `deposit_inr`, `available_from`, `tenant_preference` when `listingType = RENT`).
  2. **Given** a `motors` listing, **When** `/listing/:id` renders, **Then** it displays vehicle spec grid (`year`, `km_driven`, `fuel`, `transmission`, `owners`, `registration_state`, `insurance_valid_till`, `engine_cc`/`body_type`) and an interactive local EMI estimate widget for `motors.car` / `motors.bike` / `motors.scooter`.
  3. **Given** a `gadgets`, `appliances`, or `furniture` listing, **When** `/listing/:id` renders, **Then** it renders category-appropriate callouts (e.g., `battery_health_pct`, `bill_available`, `box_available`, `warranty_till` for gadgets; `capacity_value`, `energy_star`, `pickup_size` for appliances; `material`, `length_cm` × `width_cm` × `height_cm`, `pickup_size` for furniture).
  4. **Given** the user scrolls below the seller card, **When** `GET /v1/listings/:id/similar` responds, **Then** a *"Similar & cheaper alternatives nearby"* carousel renders active comparable items.

#### US-06.03 — Fair-Price Insight Block, Price History & Risk Banner
- **Story:** As a buyer (P-1 / P-2), I want to see the fair-price band, price history (including relists), and any system-detected risk warnings right on the listing detail page so that I never overpay or get scammed.
- **Priority:** P1 | **Phase:** 2 | **Personas:** Guest, P-1, P-2
- **Linkage:** `GET /v1/listings/:id/price-insight`, `GET /v1/listings/:id/price-history`; `ListingPriceHistory`, `RiskSignal`, `PriceVerdict` (`00 §5`, `00 §6`).
- **Acceptance Criteria:**
  1. **Given** `GET /v1/listings/:id/price-insight` returns a non-`UNKNOWN` `PriceVerdict`, **When** rendered, **Then** the price block shows the `GOOD`/`FAIR`/`HIGH` pill, visual range bar (`P25`–`P75`), and a one-tap *"Why?"* drawer explaining comparable sample count, radius, and key adjustments.
  2. **Given** `listing_price_history` has ≥ 1 price change (or relist count > 0), **When** `GET /v1/listings/:id/price-history` is fetched, **Then** a collapsible price timeline renders old -> new prices with dates and any relist frequency notice (e.g. *"Relisted 2 times in 45 days"*).
  3. **Given** the listing has active `MEDIUM` or `HIGH` `RiskSignal` entries (e.g., `DUPLICATE_PHOTO`, `PRICE_ANOMALY`, `NEW_ACCOUNT`), **When** `/listing/:id` opens, **Then** a prominent, non-dismissible amber/red warning banner explains the specific signal in `en`/`ml` with safety tips.

#### US-06.04 — Public Q&A & "Ask AI about this listing"
- **Story:** As a buyer (P-1 / P-2), I want to read and post public questions on a listing and also ask the in-app AI assistant about the listing so that repetitive questions are answered once and I can verify details quickly.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2, P-3, P-4
- **Linkage:** `GET /v1/listings/:id/questions`, `POST /v1/listings/:id/questions`, `POST /v1/questions/:id/answer`; `ListingQuestion` (`00 §6`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** a signed-in buyer submits a public question (`POST /v1/listings/:id/questions`), **When** validated (non-empty, ≤ 500 chars, no phone/URL PII/spam), **Then** it appears in the listing's Q&A section and notifies the seller.
  2. **Given** the seller replies (`POST /v1/questions/:id/answer`), **When** saved, **Then** the answer displays publicly beneath the question and notifies the asking buyer; only the listing's seller may answer.
  3. **Given** a user taps *"Ask AI about this listing"*, **When** tapped, **Then** the in-app assistant sheet opens pre-scoped to `listingId` with quick prompts (*"Is this price fair?"*, *"Any red flags?"*, *"What should I inspect?"*).

#### US-06.05 — Seller Auto-Answer Q&A & Partner Inspection Report
- **Story:** As a buyer or power seller (P-2 / P-4), I want sellers to enable factual AI answers for common questions and attach verified inspection reports so that buyers trust high-value items faster.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-2, P-4
- **Linkage:** `ListingQuestion`, `POST /v1/questions/:id/answer`, partner inspections (`01 §5`).
- **Acceptance Criteria:**
  1. **Given** a seller enables auto-answer on a listing, **When** a buyer asks a factual question answerable from `title`, `description`, `attributes`, or seller FAQs (e.g. *"Is the bill available?"*), **Then** the auto-answer agent posts a clearly labelled *"AI answer from listing details"* response; questions requesting price negotiation or unavailable facts are routed strictly to the human seller.
  2. **Given** an approved partner inspection exists for a `motors` or `gadgets` listing in Phase 3, **When** viewing `/listing/:id`, **Then** an *"Inspected"* badge and summary sheet display checklist scores and inspection date.

---

### EP-07 — Sell / Create Listing

**Purpose:** Enable casual and power sellers to publish accurate, complete listings in under 3 minutes manually (Phase 1) and under 90 seconds via photo AI drafting (Phase 2), with location privacy and lifecycle management.  
**Phase mapping:** Phase 1 (manual schema-driven wizard, drafts, boundary drawing, publish/lifecycle, quotas) · Phase 2 (AI draft from photos, voice description, pre-publish risk/quality checks) · Phase 3 (bulk/dealer drafts).  
**Primary personas:** P-3, P-4, P-5.

#### US-07.01 — Schema-Driven Multi-Step Sell Wizard & Draft Auto-Save
- **Story:** As a casual seller (P-3), I want a short guided sell flow that creates a draft automatically and only asks fields relevant to my item's category so that I never struggle with irrelevant forms.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-4
- **Linkage:** Routes `/sell`, `/sell/draft/:id`; `POST /v1/listings`, `PATCH /v1/listings/:id`; `GET /v1/categories/:key/schema`; `ListingStatus.DRAFT` (`00 §5`).
- **Acceptance Criteria:**
  1. **Given** a signed-in user (phone-verified) taps `+ Sell` (`/sell`), **When** they choose a category (e.g., `appliances.washing_machine`), **Then** `POST /v1/listings` (with `Idempotency-Key`) creates a `DRAFT` listing with a unique `publicCode` (`SX-XXXXXX`).
  2. **Given** the user progresses through steps (*Photos* -> *Category Details* -> *Location* -> *Price & Type* -> *Preview*), **When** they modify any step or exit early, **Then** changes auto-save via `PATCH /v1/listings/:id` (and queue locally if offline) so the draft can be resumed anytime from `/sell/draft/:id` or `/me/listings`.
  3. **Given** `listingType = GIVEAWAY` (supported across MVP modes), **When** selected, **Then** `priceInr` sets to `0` and cannot be > 0; `listingType = RENT` is permitted only for `real_estate` categories in Phase 1 (`01 §2.2`), returning `400 VALIDATION_ERROR` otherwise; `condition` is required for non-`real_estate` categories and `null` for `real_estate` (`00 §5`).

#### US-07.02 — Seller Location Picker, Privacy Fuzzing & Plot Boundary Drawing
- **Story:** As a seller (P-3 / P-4), I want my home address hidden by default via approximate location fuzzing, while having the option to draw exact plot boundaries for Real Estate, so that I stay safe while showing buyers accurately where the item is.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-4
- **Linkage:** `PATCH /v1/listings/:id`, `POST /v1/listings/:id/publish`; `LocationPrecision` (`APPROXIMATE`, `EXACT`); `00 §1 (D-26)`, `01 §3`.
- **Acceptance Criteria:**
  1. **Given** the Location step opens, **When** GPS coordinates are available (or manually picked), **Then** `location` stores the private exact coordinate and `LocationPrecision` defaults to `APPROXIMATE`, causing the server to compute a deterministic 250–600 m offset `public_location` (`00 §1 D-26`).
  2. **Given** the seller explicitly selects `LocationPrecision = EXACT`, **When** saved, **Then** the UI warns that the exact pin (and polygon if drawn) will be public, and `public_location` equals `location`.
  3. **Given** the category is in `real_estate`, **When** on the Location step, **Then** the seller can tap points on the map to draw a closed property `boundary` polygon (with live computed area preview in cents and sq.ft), persisted as `geography(Polygon,4326)`.
  4. **Given** Phase 1 launch service boundary is Thiruvananthapuram district (`01 §3`), **When** a seller tries to `publish` a listing whose `location` lies outside Thiruvananthapuram district, **Then** `POST /v1/listings/:id/publish` blocks publication with `422`/`400 VALIDATION_ERROR` and message *"Sell-Ox is not yet available here — saved as draft"*.

#### US-07.03 — Publish, Quotas, Validity, Expiry & Lifecycle Transitions
- **Story:** As a seller (P-3 / P-4), I want to publish, reserve, mark sold, renew, or delete my listings with clear state transitions and duplicate-listing shortcuts so that managing inventory is fast.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-4
- **Linkage:** `POST /v1/listings/:id/publish`, `POST /v1/listings/:id/reserve`, `POST /v1/listings/:id/mark-sold`, `POST /v1/listings/:id/renew`, `DELETE /v1/listings/:id`; `listing.expire` queue; `00 §5 (ListingStatus)`, `00 §8 (INVALID_STATE_TRANSITION, LISTING_NOT_EDITABLE)`, `00 §14`.
- **Acceptance Criteria:**
  1. **Given** a `DRAFT` has ≥ 1 `READY` photo (1–15), all required schema attributes, valid price (`Int` INR ≤ 2,147,483,647), and valid location inside the active service boundary, **When** `POST /v1/listings/:id/publish` runs, **Then** it verifies quotas (max 20 `ACTIVE` free / 200 Pro; max 3 published in first 24 h for new accounts), sets `expiresAt` (`+30 days` or `+60 days` for `real_estate`), transitions to `ACTIVE` (or `PENDING_REVIEW` if risk-flagged), and enqueues `listing.embed`, `listing.risk_scan`, and `alerts.match`.
  2. **Given** an `ACTIVE` listing is within 3 days of `expiresAt`, **When** the hourly `listing.expire` job runs, **Then** it sends `LISTING_EXPIRING` once; once past `expiresAt`, it transitions `ACTIVE` -> `EXPIRED`, emits `listing:status_changed`, and sends `LISTING_EXPIRED`.
  3. **Given** an `ACTIVE` or `RESERVED` listing is sold, **When** the seller taps *Mark Sold* (`POST /v1/listings/:id/mark-sold`, optionally selecting the buyer conversation), **Then** status transitions to `SOLD`, watchers receive `LISTING_SOLD_WATCHED`, and further edits return `409 LISTING_NOT_EDITABLE`; invalid transitions (e.g., renewing a `REMOVED` listing) return `409 INVALID_STATE_TRANSITION`.
  4. **Given** a seller wants to post a similar item on `/me/listings`, **When** they tap *Duplicate*, **Then** a new `DRAFT` is pre-filled with the source listing's category, attributes, and location (without copying status/sold flags) and opens at `/sell/draft/:newId`.

#### US-07.04 — Photo-to-Listing AI Draft & Voice Description
- **Story:** As a casual seller (P-3), I want to snap photos of my item and get an AI-drafted category, title, attributes, description, and suggested price in seconds so that I can publish with minimal typing.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-3, P-4
- **Linkage:** `POST /v1/ai/listing-draft`, `GET /v1/ai/jobs/:id`; `ai.listing_draft` queue; `AiJob (LISTING_DRAFT)`; `00 §5`, `00 §7`, `00 §10`.
- **Acceptance Criteria:**
  1. **Given** the seller uploads 1+ photos in `/sell` and taps *Auto-fill with AI* (or starts via photo-first flow), **When** `POST /v1/ai/listing-draft` enqueues `ai.listing_draft`, **Then** the app polls/receives `AiJobStatus` (`QUEUED` -> `RUNNING` -> `SUCCEEDED`) within p95 ≤ 8 s and pre-fills suggested category, localized `title`, extracted schema `attributes` (e.g. `brand`, `model`, `color`, `material`), `condition`, `description` (in user's active language `en`/`ml`), and a suggested fair-price range with *"Sell faster"* vs *"Maximise price"* price chips.
  2. **Given** the AI cannot infer a required attribute with confidence, **When** step 2 renders, **Then** only missing required fields are highlighted for user entry, and every AI-filled field displays an *"AI suggested"* subtle indicator and remains fully editable.
  3. **Given** the user taps the microphone on the description field, **When** they speak in `en` or `ml`, **Then** speech-to-text transcribes cleanly into the description box; if `ai.listing_draft` fails (`AiJobStatus.FAILED`), the seller seamlessly continues manual entry with zero data loss.

#### US-07.05 — Pre-Publish Quality & Prohibited Content Check
- **Story:** As a seller (P-3), I want immediate feedback if my photos are too blurry/dark, key details are missing, or an item violates policy before publishing so that my listing gets high buyer trust and isn't rejected later.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-3, P-4, P-6
- **Linkage:** `POST /v1/listings/:id/publish`, `listing.risk_scan` queue; `00 §10`.
- **Acceptance Criteria:**
  1. **Given** the user reaches the Preview step, **When** pre-publish checks run, **Then** warnings highlight blurry/dark photos, low photo count (< 3 recommended), or unusually low/high price relative to market comps, letting the seller fix or confirm intentional pricing.
  2. **Given** title, description, or photo content triggers high-confidence prohibited-item rules (`01 §12`), **When** `listing.risk_scan` evaluates the listing, **Then** it holds the listing in `PENDING_REVIEW` (or `REJECTED` for severe violations) and notifies the seller with the exact policy reason.

#### US-07.06 — Dealer Bulk Listing via AI / Batch Drafts
- **Story:** As a power seller / dealer (P-4), I want to upload a batch of inventory items (via spreadsheet or AI folder via MCP) as drafts and review/publish them in one screen so that I can onboard 50+ items quickly.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-4, P-5
- **Linkage:** `POST /v1/listings/batch-draft` (proposed §18), MCP `create_listing_draft`, `/me/listings`.
- **Acceptance Criteria:**
  1. **Given** a Pro dealer submits a batch of up to 50 draft specifications via `/me/listings` CSV/AI import or MCP `create_listing_draft`, **When** drafts are validated, **Then** invalid rows report row-level field errors while valid rows create `DRAFT` listings grouped in a *"Ready to review & publish"* queue.

---

### EP-08 — Media

**Purpose:** Support fast, reliable, privacy-safe direct-to-object-storage image uploads (Phase 1) and short video uploads (Phase 2), with automated thumbnailing, EXIF stripping, and perceptual hashing.  
**Phase mapping:** Phase 1 (presigned photo upload, in-app camera flag, `sharp` variants, EXIF strip, pHash calculation) · Phase 2 (low-data media selection, 1 video ≤ 60 s / ≤ 100 MB).  
**Primary personas:** P-3, P-4, P-1.

#### US-08.01 — Presigned Photo Upload & In-App Camera Provenance
- **Story:** As a seller (P-3 / P-4), I want to snap photos directly in Sell-Ox or pick from my gallery and upload them quickly with progress feedback so that my listing looks trustworthy.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-4
- **Linkage:** `POST /v1/media/upload-url`, `POST /v1/media/:id/complete`; `ListingMedia`, `MediaType.IMAGE`, `MediaStatus` (`00 §5`, `00 §14`).
- **Acceptance Criteria:**
  1. **Given** a seller attaches photos to a listing (1–15 photos per listing), **When** `POST /v1/media/upload-url` is called with MIME type, byte size, and `takenInApp` flag, **Then** files > 15 MB return `413 PAYLOAD_TOO_LARGE` and unsupported MIME types (anything outside `image/jpeg`, `image/png`, `image/webp`) return `415 UNSUPPORTED_MEDIA_TYPE`; valid requests return a short-lived presigned S3/R2 PUT URL and `ListingMedia` in `UPLOADING` status.
  2. **Given** the listing already has 15 media photos, **When** a 16th upload URL is requested, **Then** the API returns `400 VALIDATION_ERROR` citing the 15-photo cap (`00 §14`).
  3. **Given** the photo was captured via the Sell-Ox in-app camera, **When** uploaded and processed, **Then** `takenInApp = true` is persisted and the listing displays a *"Taken in Sell-Ox"* provenance badge on that photo.

#### US-08.02 — Background Image Processing, EXIF Stripping, pHash & Reordering
- **Story:** As a platform operator and seller, I want uploaded photos automatically converted into optimised WebP variants with GPS EXIF stripped and perceptual hashes computed so that pages load fast and seller home coordinates never leak via photo metadata.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-1, P-6
- **Linkage:** `POST /v1/media/:id/complete`, `DELETE /v1/media/:id`, `PATCH /v1/listings/:id/media/order`; `media.process` queue (`00 §10`).
- **Acceptance Criteria:**
  1. **Given** the client finishes uploading to object storage and calls `POST /v1/media/:id/complete`, **When** `media.process` runs with `sharp`, **Then** it generates `thumb` (320 px), `card` (720 px), and `full` (1600 px) WebP variants, strips all GPS and device-identifying EXIF tags (preserving capture timestamp if present), computes a perceptual hash (`pHash`), serves variants via `CDN_BASE_URL`, and transitions `MediaStatus` from `PROCESSING` to `READY`.
  2. **Given** an image fails decoding or virus/corruption checks, **When** `media.process` fails, **Then** `MediaStatus` becomes `FAILED` and the sell UI displays a clear retry/remove action on that thumbnail.
  3. **Given** a seller drags thumbnails to reorder or deletes a photo, **When** `PATCH /v1/listings/:id/media/order` or `DELETE /v1/media/:id` executes, **Then** the new cover order saves immediately and deleted objects are scheduled for storage cleanup.

#### US-08.03 — Low-Data Mode & Short Product Video Upload
- **Story:** As a user on limited mobile data (P-1 / P-3), I want a low-data mode that loads smaller images without autoplay, and as a seller (Phase 2) I want to attach one short working-condition video so that buyers can verify items in motion.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-3, P-4
- **Linkage:** `MediaType.VIDEO` (`00 §5`), `00 §14` (1 video ≤ 60 s, ≤ 100 MB), `/me/settings`.
- **Acceptance Criteria:**
  1. **Given** *Low-Data Mode* is enabled in `/me/settings`, **When** browsing cards or galleries, **Then** cards load `thumb` (320 px) instead of `card` (720 px), videos never autoplay, and pre-fetching is disabled.
  2. **Given** a seller attaches 1 video (`MediaType.VIDEO`) in Phase 2, **When** duration ≤ 60 s and size ≤ 100 MB (`video/mp4` / `video/quicktime`), **Then** `media.process` validates duration/size, strips GPS metadata, extracts a poster frame, and transitions to `READY`; > 60 s or > 100 MB or a 2nd video is rejected (`400`/`413`).

---

### EP-09 — Chat & Deals (offers, visits)

**Purpose:** Turn unstructured classifieds messaging into safe, structured local deal-making—starting with real-time text/image chat (Phase 1), expanding to structured offers and masked calls (Phase 2), and culminating in visit scheduling, safe-meet spots, and deal stages (Phase 3).  
**Phase mapping:** Phase 1 (real-time chat, quick replies, anti-spam limits) · Phase 2 (structured offers, exchange notes, masked calls) · Phase 3 (visits, safe-meet spots, deal timeline).  
**Primary personas:** P-1, P-2, P-3, P-4.

#### US-09.01 — Real-Time Buyer–Seller Chat & Anti-Spam Rate Limits
- **Story:** As a buyer or seller (P-1 / P-3 / P-4), I want real-time in-app chat grouped by listing with typing indicators, read receipts, image sharing, and quick replies so that I can negotiate without exposing my phone number.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1, P-2, P-3, P-4
- **Linkage:** Routes `/deals`, `/deals/:conversationId`; `GET/POST /v1/conversations`, `GET/POST /v1/conversations/:id/messages`, `POST /v1/conversations/:id/read`, `POST /v1/conversations/:id/archive`; Socket.IO `/rt` (`00 §9`); `00 §14`.
- **Acceptance Criteria:**
  1. **Given** a signed-in buyer taps *Chat* on an `ACTIVE` listing (not their own, and neither user has blocked the other), **When** `POST /v1/conversations` runs, **Then** it creates or returns the unique `(listingId, buyerId)` `Conversation` with `ConversationStatus = OPEN` and `DealStage = ENQUIRY` (new accounts < 7 days old are capped at 20 new conversations/day per `00 §14`, returning `429 QUOTA_EXCEEDED` above limit).
  2. **Given** a participant sends a `TEXT` or `IMAGE` message via `POST /v1/conversations/:id/messages` (with `Idempotency-Key`), **When** saved (rate-limited at 60 messages/min per user), **Then** Socket.IO `/rt` emits `message:new` to room `conversation:{id}` and `notification:new` / `conversation:updated` to the recipient's `user:{userId}` room, and `notifications.push` sends an FCM push if offline.
  3. **Given** either participant is viewing the thread, **When** they type or scroll to bottom, **Then** client emits `typing` over `/rt` and calls `POST /v1/conversations/:id/read` updating `message:read` receipts.
  4. **Given** the user taps a quick-reply chip (e.g. *"Is this still available?"*, *"Can I see it today?"*, or seller *"Yes, available!"*, localized in `en`/`ml`), **When** tapped, **Then** it populates or sends the message in one tap.

#### US-09.02 — Structured Offers, Counters & Exchange Proposals
- **Story:** As a buyer or seller (P-1 / P-3 / P-4), I want to send, counter, accept, decline, or withdraw structured price offers (and propose swaps when `openToExchange = true`) with a 48-hour expiry so that price agreement is unambiguous.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2, P-3, P-4
- **Linkage:** `POST /v1/conversations/:id/offers`, `POST /v1/offers/:id/accept`, `POST /v1/offers/:id/decline`, `POST /v1/offers/:id/counter`, `POST /v1/offers/:id/withdraw`; `Offer`, `OfferStatus`, `DealStage`, Socket.IO `offer:updated`; `00 §5`, `00 §8 (OFFER_NOT_ALLOWED)`, `00 §14` (48 h expiry).
- **Acceptance Criteria:**
  1. **Given** an `OPEN` conversation on an `ACTIVE` listing (`listingType != GIVEAWAY`), **When** the buyer calls `POST /v1/conversations/:id/offers` with integer `amountInr` (and optional exchange note if `listing.openToExchange = true`), **Then** an `Offer` (`PENDING`, `expiresAt = now + 48h`) and a `MessageType.OFFER` card are created, `dealStage` transitions to `NEGOTIATING`, and `OFFER_RECEIVED` + `offer:updated` fire.
  2. **Given** a `PENDING` offer, **When** the recipient calls `/counter` (creating a linked counter-offer and marking prior `COUNTERED`), `/accept`, `/decline`, or the sender calls `/withdraw`, **Then** `OfferStatus` transitions accordingly, `OFFER_UPDATED` notifies the counterparty, and accepting an offer sets `dealStage = AGREED` and offers the seller one-tap *"Reserve listing"*.
  3. **Given** an offer is already `ACCEPTED`, `DECLINED`, `WITHDRAWN`, or past its 48-hour `expiresAt`, **When** a state-changing action is attempted, **Then** the API returns `409 OFFER_NOT_ALLOWED`.

#### US-09.03 — Masked Voice Calls & Controlled Number Reveal
- **Story:** As a seller or buyer (P-3 / P-1), I want to speak over a masked voice call inside the app without sharing my real phone number unless I explicitly choose to reveal it so that I avoid spam calls forever after a sale.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-3, P-1, P-4
- **Linkage:** `POST /v1/conversations/:id/call`; `MASKED_CALL_PROVIDER` (`00 §13`).
- **Acceptance Criteria:**
  1. **Given** an `OPEN` conversation where both users have verified phones, **When** either user taps *Masked Call* (`POST /v1/conversations/:id/call`), **Then** the API provisions a temporary masked bridge session via `MASKED_CALL_PROVIDER` and connects both verified numbers without exposing either real number in caller ID or payloads.
  2. **Given** a seller does not want calls on a listing or conversation, **When** they toggle *Chat only* in settings/thread, **Then** the Call button is disabled for buyers with message *"Seller prefers in-app chat"*; a seller can explicitly choose to reveal their phone number in-thread via a confirmed action.

#### US-09.04 — Visit / Meet-Up Scheduling & Safe-Meet Spots
- **Story:** As a buyer or seller (P-1 / P-2 / P-3), I want to schedule an inspection/meet-up at a suggested public Safe-Meet Spot, add it to my calendar, and share live trip status with a friend so that meeting strangers feels safe and reliable.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-1, P-2, P-3
- **Linkage:** `POST /v1/conversations/:id/visits`, `POST /v1/visits/:id/confirm`, `/reschedule`, `/cancel`, `/complete`, `GET /v1/safe-meet-spots?lat=&lng=`; `Visit`, `VisitStatus`, `SafeMeetSpot`, Socket.IO `visit:updated` (`00 §5`, `00 §7`, `00 §9`).
- **Acceptance Criteria:**
  1. **Given** a participant taps *Schedule Visit* in `/deals/:conversationId`, **When** selecting time and location, **Then** `GET /v1/safe-meet-spots?lat=&lng=` suggests vetted public spots nearby (e.g., Technopark Phase 1 lobby/police aid post, Lulu Mall public plaza) alongside custom/property coordinates.
  2. **Given** a `PROPOSED` visit, **When** confirmed (`CONFIRMED`), rescheduled (`RESCHEDULED`), cancelled (`CANCELLED`), or marked completed (`COMPLETED`), **Then** `VisitStatus` updates, `visit:updated` pushes in realtime, `VISIT_REQUESTED` / `VISIT_UPDATED` / `VISIT_REMINDER` (1 h before) notifications fire, and confirming moves `dealStage` to `VISIT_SCHEDULED`.
  3. **Given** a `CONFIRMED` visit is upcoming, **When** the user taps *Add to Calendar* or *Share trip with a friend*, **Then** the app exports an `.ics` calendar event or generates a temporary shareable meet-up safety card showing spot name, time, and check-in status.

#### US-09.05 — Deal Timeline Progression
- **Story:** As a buyer and seller (P-1 / P-3 / P-4), I want a visual deal progress bar inside the chat thread (`Enquiry` -> `Negotiating` -> `Agreed` -> `Visit Scheduled` -> `Completed`) so that both sides always know the next step.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-1, P-2, P-3, P-4
- **Linkage:** `Conversation.dealStage` (`DealStage` enum `00 §5`); `/deals/:conversationId`.
- **Acceptance Criteria:**
  1. **Given** a conversation progresses through offers, visits, and `mark-sold`, **When** viewing `/deals/:conversationId` or `/deals`, **Then** a compact deal-stage pill and expandable timeline reflect `ENQUIRY`, `NEGOTIATING`, `AGREED`, `VISIT_SCHEDULED`, `COMPLETED`, or `CANCELLED` in `en`/`ml`.

---

### EP-10 — Saved Searches, Watchlist & Alerts

**Purpose:** Keep high-intent buyers informed the moment matching inventory appears or prices drop, without manual re-checking.  
**Phase mapping:** Phase 1 (watchlist, centre/radius saved searches, `INSTANT`/`DAILY` new-match alerts) · Phase 2 (drawn polygon saved searches, price-drop alerts, `WEEKLY` digest, quiet hours).  
**Primary personas:** P-2, P-1.

#### US-10.01 — Watchlist & Price-Drop Tracking
- **Story:** As a buyer (P-1 / P-2), I want to heart listings to save them to my Watchlist and immediately see if their price dropped since I saved them so that I can act on bargains.
- **Priority:** P0 | **Phase:** 1 (price-drop push in Phase 2) | **Personas:** P-1, P-2
- **Linkage:** Route `/me/saved`; `GET /v1/watchlist`, `PUT /v1/watchlist/:listingId`, `DELETE /v1/watchlist/:listingId`; `Watch` (`priceAtWatch`, `00 §6`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** a signed-in user taps the heart icon on any listing card or detail page, **When** `PUT /v1/watchlist/:listingId` runs, **Then** the UI toggles optimistically, stores `priceAtWatch = listing.priceInr` in `watches`, and increments the listing's save count in `listing_stats_daily`.
  2. **Given** the user opens `/me/saved`, **When** `GET /v1/watchlist` loads, **Then** any watched item whose current `priceInr < priceAtWatch` displays a green price-drop pill (e.g. *"-₹5,000 since saved"*), and items that became `SOLD`/`EXPIRED` display a status indicator with quick unwatch.

#### US-10.02 — Saved Searches (Radius) & New-Match Alerts
- **Story:** As a buyer (P-2 / P-1), I want to save my current search filters and map area and choose `INSTANT` or `DAILY` alerts so that I get notified as soon as a matching listing is published.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-2, P-1
- **Linkage:** Routes `/me/saved`, `/me/alerts`; `GET/POST/PATCH/DELETE /v1/saved-searches`; queues `alerts.match`, `alerts.digest`; `SavedSearch`, `SavedSearchMatch`, `AlertFrequency` (`00 §5`, `00 §6`, `00 §10`).
- **Acceptance Criteria:**
  1. **Given** the user has active filters/area on `/explore`, `/browse`, or `/search` and taps *Save Search*, **When** they enter a label and pick `AlertFrequency` (`INSTANT`, `DAILY`, or `OFF`), **Then** `POST /v1/saved-searches` persists the category, attribute filters, centre+radius (or polygon in P2), and frequency.
  2. **Given** a listing becomes `ACTIVE` matching a user's saved search (excluding the seller's own listings and blocked sellers), **When** `alerts.match` runs for `INSTANT` searches, **Then** `saved_search_matches` deduplicates `(savedSearchId, listingId)` so the user is notified once via `NEW_MATCH`.
  3. **Given** matches accumulate for a `DAILY` saved search, **When** `alerts.digest` runs at 08:00 IST (`00 §10`), **Then** a single summary notification links to the filtered results list rather than spamming individual pushes.

#### US-10.03 — Drawn-Area Saved Searches, Price-Drop Push, Weekly Digests & Quiet Hours
- **Story:** As a long-horizon researcher (P-2), I want alerts scoped to my custom drawn polygon, instant notifications when watched items drop in price or sell, `WEEKLY` Monday digests, and quiet hours overnight so that alerts stay high-signal and respectful.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-2, P-1
- **Linkage:** Routes `/me/saved`, `/me/alerts`; `SavedSearch`, `alerts.digest` (weekly Mon 08:00 IST), `NotificationType` (`PRICE_DROP`, `LISTING_SOLD_WATCHED`).
- **Acceptance Criteria:**
  1. **Given** a user draws a custom lasso polygon on `/explore` and taps *Save this area as an alert*, **When** saved, **Then** `SavedSearch` stores the polygon geometry and renders a miniature map thumbnail on `/me/saved`.
  2. **Given** a watched listing's `priceInr` is reduced via `PATCH /v1/listings/:id` (by ≥ 1% or ≥ ₹100) or marked `SOLD`, **When** processed, **Then** watchers receive `PRICE_DROP` or `LISTING_SOLD_WATCHED` notifications (suppressed during configured quiet hours and delivered when quiet hours end).
  3. **Given** a saved search is set to `WEEKLY`, **When** `alerts.digest` runs on Monday 08:00 IST (`00 §10`), **Then** new matches from the prior 7 days arrive in a single digest notification.

---

### EP-11 — Notifications

**Purpose:** Deliver reliable, actionable push and in-app notifications covering messages, offers, alerts, listing lifecycle, approvals, and safety warnings, localized in `en` and `ml`.  
**Phase mapping:** Phase 1 (push delivery, in-app inbox, unread count, realtime push) · Phase 2 (granular preferences, quiet hours, offer/AI notifications).  
**Primary personas:** P-1, P-2, P-3, P-4, P-5.

#### US-11.01 — Push Notifications & Deep-Link Routing
- **Story:** As a user (P-1..P-5), I want to receive localized push notifications on my phone when something important happens and tap them to land on the exact screen so that I respond fast.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1, P-2, P-3, P-4, P-5
- **Linkage:** Queue `notifications.push`; `Device`, `NotificationType` (`00 §5`, `00 §10`, `00 §13` FCM).
- **Acceptance Criteria:**
  1. **Given** an event produces a `Notification` row for a user with ≥ 1 registered `Device` (`FCM_PROJECT_ID`), **When** `notifications.push` processes the job, **Then** it renders title and body in the device's `Language` (`en` or `ml`) and dispatches via FCM/APNs with a structured deep-link payload (`sellox://deals/:id`, `sellox://listing/:id`, `sellox://inbox/agent-actions`).
  2. **Given** the user taps a notification when the app is terminated, backgrounded, or foregrounded, **When** opened, **Then** `go_router` navigates directly to the target screen and marks that notification read.
  3. **Given** FCM returns an unregistered/invalid device token error, **When** `notifications.push` handles the error, **Then** the stale token is removed from `devices` so future jobs do not fail repeatedly.

#### US-11.02 — In-App Notification Centre & Real-Time Unread Badge
- **Story:** As a user, I want an in-app Notifications centre with a live unread badge in the top bar so that I never miss an update even if I muted OS push permissions.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1..P-5
- **Linkage:** Route `/notifications`; `GET /v1/notifications`, `POST /v1/notifications/read`, `GET /v1/notifications/unread-count`; Socket.IO `notification:new` (`00 §7`, `00 §9`).
- **Acceptance Criteria:**
  1. **Given** the user is signed in and online, **When** a new `Notification` is created, **Then** `/rt` emits `notification:new` to `user:{userId}`, updating the top-bar bell unread counter without polling.
  2. **Given** the user opens `/notifications`, **When** `GET /v1/notifications` loads (cursor-paginated), **Then** notifications display grouped/ordered newest first with category icon, summary, relative IST time, and read/unread styling; tapping *Mark all read* or tapping an item calls `POST /v1/notifications/read`.

#### US-11.03 — Notification Preferences & Safety Alert Override
- **Story:** As a user, I want to toggle alerts by category and configure quiet hours while still receiving urgent security or scam warnings immediately so that notifications remain helpful, not noisy.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1..P-5
- **Linkage:** Routes `/me/alerts`, `/me/settings`; `PATCH /v1/me`.
- **Acceptance Criteria:**
  1. **Given** the user opens `/me/alerts`, **When** they disable push for *Saved Searches* or set quiet hours (e.g. `22:30`–`07:00` IST), **Then** non-urgent promotional/match pushes are deferred or suppressed per preference.
  2. **Given** a `SAFETY_ALERT` or `AGENT_ACTION_PENDING` fires, **When** evaluated against quiet hours, **Then** `SAFETY_ALERT` always delivers immediately regardless of quiet hours, and `AGENT_ACTION_PENDING` follows user approval-alert settings.

---

### EP-12 — Profile, Trust, Verification & Reviews

**Purpose:** Build credible marketplace identity through verification badges, transparent seller track records, privacy controls, DPDP compliance, and post-deal verified reviews.  
**Phase mapping:** Phase 1 (profile, public seller profile, phone/email verification, privacy settings, data export, delete account) · Phase 3 (`GOVT_ID` verification, post-deal mutual reviews).  
**Primary personas:** P-1, P-2, P-3, P-4.

#### US-12.01 — User Profile, Public Seller Page & Phone/Email Verification
- **Story:** As a buyer or seller (P-1 / P-3 / P-4), I want to maintain my profile and view a seller's public profile—including verified badges, response time, active listings, and sold count—so that I know who I am dealing with.
- **Priority:** P0 | **Phase:** 1 | **Personas:** Guest, P-1, P-2, P-3, P-4
- **Linkage:** Routes `/me`, `/me/verification`, `/seller/:id`; `GET/PATCH /v1/me`, `GET /v1/users/:id`, `GET /v1/users/:id/listings`; `Verification` (`PHONE`, `EMAIL`, `00 §5`).
- **Acceptance Criteria:**
  1. **Given** any user signs in via Phone OTP (or links a phone later), **When** verified, **Then** `Verification` (`PHONE` -> `VERIFIED`) grants a *"Phone Verified"* badge visible on their profile and listing trust card.
  2. **Given** a signed-in user opens `/me/verification` and submits an email address (see §18 verification routes), **When** they confirm the verification code/link, **Then** `Verification` (`EMAIL` -> `VERIFIED`) adds an *"Email Verified"* badge.
  3. **Given** anyone taps a seller's card to open `/seller/:id`, **When** `GET /v1/users/:id` and `GET /v1/users/:id/listings` load, **Then** it renders display name, avatar, locality, member-since month, verification badges, median response time (e.g., *"Usually replies in 20 min"*), total sold count, last-active band, and active listings (never exposing raw phone/email).

#### US-12.02 — Privacy Controls, Blocked Users, Data Export & Account Deletion
- **Story:** As a privacy-conscious user, I want to manage my default location precision, view blocked users, export my personal data, and permanently delete my account so that I have full control under India's DPDP Act.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1..P-5
- **Linkage:** Route `/me/settings`; `PATCH /v1/me`, `DELETE /v1/me`, `DELETE /v1/users/:id/block`, plus §18 (`GET /v1/me/blocks`, `POST /v1/me/export`).
- **Acceptance Criteria:**
  1. **Given** the user opens `/me/settings`, **When** they set default `LocationPrecision` (`APPROXIMATE` vs `EXACT`) or number-visibility default, **Then** `PATCH /v1/me` persists it as the default for new listings and chats.
  2. **Given** the user opens *Blocked Users* in `/me/settings`, **When** they unblock a user, **Then** `DELETE /v1/users/:id/block` removes the `Block` row and restores visibility.
  3. **Given** the user taps *Export My Data*, **When** requested, **Then** a downloadable JSON/ZIP bundle containing profile, listings, saved searches, watchlist, conversations/messages, and MCP audit summary is prepared and delivered securely within 24 hours (instant for small accounts).
  4. **Given** the user confirms *Delete Account* (re-verifying via OTP/session check), **When** `DELETE /v1/me` executes, **Then** `UserStatus` sets to `DELETED`, all `RefreshToken`, `ApiToken`, `Device`, and `OAuthAuthorizationCode` records are revoked, active listings transition out of `ACTIVE`, PII fields are anonymised/purged per retention rules, and the user is logged out immediately.

#### US-12.03 — Government ID Verification (`GOVT_ID`)
- **Story:** As a seller or serious buyer (P-4 / P-2 / P-3), I want to complete optional Government ID verification through a compliant KYC provider so that I earn a *"ID Verified"* trust badge on my listings and profile.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-2, P-3, P-4
- **Linkage:** Route `/me/verification`; `Verification` (`VerificationType.GOVT_ID`, `VerificationStatus`).
- **Acceptance Criteria:**
  1. **Given** a signed-in user starts ID verification in `/me/verification`, **When** they complete the external compliant KYC provider verification flow, **Then** the provider webhook updates `Verification` (`GOVT_ID` -> `VERIFIED` or `REJECTED` with reason) without Sell-Ox storing raw Aadhaar/ID scans beyond provider token reference.
  2. **Given** `GOVT_ID = VERIFIED`, **When** any of the user's listings or `/seller/:id` renders, **Then** an *"ID Verified"* shield badge displays on cards, detail pages, and MCP `get_seller_profile`.

#### US-12.04 — Post-Deal Verified Reviews & Ratings
- **Story:** As a buyer or seller (P-1 / P-3 / P-4), I want to rate and review my counterparty only after a completed transaction so that reputation reflects real local deals rather than fake spam reviews.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-1, P-2, P-3, P-4
- **Linkage:** `POST /v1/conversations/:id/review`, `GET /v1/users/:id/reviews`; `Review`, `NotificationType.REVIEW_RECEIVED` (`00 §5`, `00 §6`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** a conversation reaches `DealStage = COMPLETED` (or listing was marked `SOLD` to that buyer), **When** either participant calls `POST /v1/conversations/:id/review` with rating `1–5` and optional comment (≤ 500 chars), **Then** one `Review` per reviewer per conversation is saved, the counterparty's aggregate rating updates, and `REVIEW_RECEIVED` notifies them.
  2. **Given** a conversation never reached completion or a user tries to review twice for the same conversation, **When** `POST /v1/conversations/:id/review` is called, **Then** the API rejects it with `409 CONFLICT` or `403 FORBIDDEN`.

---

### EP-13 — Seller Dashboard

**Purpose:** Give casual sellers and dealers a fast command centre to manage active/draft/sold inventory, inspect engagement funnels, act on pricing nudges, and scale to Pro capacity.  
**Phase mapping:** Phase 1 (inventory list, basic stats, lifecycle actions) · Phase 2 (price competitiveness nudges) · Phase 3 (daily stats funnel analytics, Pro capacity 200).  
**Primary personas:** P-3, P-4.

#### US-13.01 — My Listings Inventory Manager & Quick Actions
- **Story:** As a seller (P-3 / P-4), I want to filter all my listings by status (`ACTIVE`, `DRAFT`, `RESERVED`, `SOLD`, `EXPIRED`) and see views, saves, and chats on each row so that I can renew, mark sold, or duplicate in one tap.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-4
- **Linkage:** Route `/me/listings`; `GET /v1/me/listings`, `GET /v1/me/stats`; `ListingStatsDaily` (`00 §6`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** the user opens `/me/listings`, **When** `GET /v1/me/listings` and `GET /v1/me/stats` load, **Then** summary KPI tiles (Active count / quota remaining e.g. `4/20`, Total Views, Total Chats, Sold count) and status filter tabs render cleanly.
  2. **Given** a listing row in `/me/listings`, **When** the seller taps the quick-action menu, **Then** valid state actions (`Edit`, `Publish` for Draft, `Reserve`/`Unreserve`, `Mark Sold`, `Renew` if expiring/expired, `Duplicate`, `Delete`) appear per `ListingStatus` (`00 §5`).

#### US-13.02 — Seller Price Competitiveness Nudges
- **Story:** As a seller whose item hasn't sold (P-3 / P-4), I want to see actionable price insights like *"Similar items sell 12% lower nearby"* on my dashboard so that I can adjust price intelligently and trigger watcher alerts.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-3, P-4
- **Linkage:** `/me/listings`, `GET /v1/listings/:id/price-insight`, `PATCH /v1/listings/:id`.
- **Acceptance Criteria:**
  1. **Given** an `ACTIVE` listing has `PriceVerdict = HIGH` or low chat velocity after 7 days, **When** displayed on `/me/listings`, **Then** a subtle insight banner suggests the P25–P50 comparable price band and offers a one-tap *"Drop price"* shortcut (automatically recording `ListingPriceHistory` and notifying watchers).

#### US-13.03 — Seller Analytics Funnel & Pro Dealer Tier
- **Story:** As a power seller / dealer (P-4), I want multi-day view/save/chat funnel charts across modes and a 200-listing Pro quota so that I can run my dealership inventory on Sell-Ox.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-4
- **Linkage:** `/me/listings`, `GET /v1/me/stats`, `ListingStatsDaily`, `00 §14` (200 active listings Pro).
- **Acceptance Criteria:**
  1. **Given** a seller opens the Analytics view on `/me/listings`, **When** `GET /v1/me/stats` returns `ListingStatsDaily` series (7d / 30d / 90d, filterable by mode), **Then** charts render views -> saves -> chats -> offers conversion rates and top-performing listings.
  2. **Given** a seller holds an active Pro plan, **When** publishing listings, **Then** the active listing quota increases from `20` to `200` (`00 §14`).

---

### EP-14 — MCP Platform & Connect your AI

**Purpose:** Establish Sell-Ox as an official MCP-native marketplace (`https://mcp.sellox.app/mcp`), shipping safe read/analysis tools in Phase 1 (anonymous + PAT), OAuth 2.1 + approval-gated write tools in Phase 2, and per-client policies in Phase 3.  
**Phase mapping:** Phase 1 (Streamable HTTP + stdio wrapper, 7 read tools, anonymous + PAT, `/me/ai` Connect-your-AI + audit log) · Phase 2 (OAuth 2.1 + PKCE + DCR, full 33-tool/resource/prompt catalog, approval-gated writes) · Phase 3 (per-client policies, batch drafts).  
**Primary personas:** P-5, P-2, P-4.

#### US-14.01 — Official Streamable HTTP MCP Server & Phase 1 Public Read Tools
- **Story:** As an AI power user (P-5 / P-2), I want to point any MCP-capable client at `{MCP_PUBLIC_BASE_URL}/mcp` (or use `packages/mcp-stdio`) to discover modes, inspect category schemas, search, compare listings, and inspect market stats without scraping.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-5, P-2, Guest
- **Linkage:** `POST/GET {MCP_PUBLIC_BASE_URL}/mcp` (local `4200`), `packages/mcp-stdio`; Phase 1 tools `get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`, `get_listing`, `compare_listings`, `market_stats`; `00 §1 (D-13, D-14)`, `00 §11`, `00 §14`.
- **Acceptance Criteria:**
  1. **Given** an MCP client connects to `{MCP_PUBLIC_BASE_URL}/mcp` without an auth token, **When** it calls `tools/list` or invokes any of the 7 Phase 1 read tools (`listings:read` / `market:read`), **Then** the server responds with valid MCP JSON-RPC payloads up to `30 tool calls/hour per IP` (`00 §14`), returning `429 RATE_LIMITED` / `QUOTA_EXCEEDED` above limit.
  2. **Given** any MCP read tool returns listing or seller data, **When** serialized, **Then** seller phone numbers, emails, private exact `location` (when `LocationPrecision = APPROXIMATE`), and chat messages of other users are **strictly stripped** (`00 §5.6`, `INITIAL_PLAN §5.6`).
  3. **Given** an unauthenticated caller attempts to call `export_results` or any authenticated/write tool in Phase 1, **When** invoked, **Then** the MCP server denies it cleanly (`UNAUTHORIZED` / disabled export per `00 §14`) and explains how to authenticate via `/me/ai`.

#### US-14.02 — "Connect Your AI" Page, Personal Access Tokens & Audit Log
- **Story:** As a developer or AI user (P-5 / P-2), I want a one-stop `/me/ai` page to generate scoped Personal Access Tokens (PATs), copy ready-made configs for Claude, Gemini CLI, ChatGPT, Cursor, and VS Code, see my MCP audit log, and revoke tokens anytime.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-5, P-2
- **Linkage:** Route `/me/ai`; `GET/POST/DELETE /v1/me/api-tokens`, `GET /v1/me/mcp-activity`; `ApiToken (TokenKind.PAT)`, `McpAuditLog`, `McpScope`; `00 §5`, `00 §7`, `00 §14` (600 calls/day free).
- **Acceptance Criteria:**
  1. **Given** a signed-in user opens `/me/ai`, **When** they tap *Create Token*, name it, and select `McpScope` checkboxes (in Phase 1 only `listings:read`, `market:read`, `account:read` are enabled), **Then** `POST /v1/me/api-tokens` generates a PAT, stores only its hash in `api_tokens`, and displays the plaintext token **once** alongside one-tap copyable MCP configs for Claude Desktop, Claude.ai, Gemini CLI, ChatGPT, Cursor, VS Code, and generic Streamable HTTP + `Try it` example prompts.
  2. **Given** an AI client calls MCP tools using a valid PAT, **When** each tool executes, **Then** quota tracks against `600 tool calls/day` (free) or `10,000/day` (Pro), and `mcp_audit_logs` records tool, scopes, client metadata, duration, and result count—visible live in `/me/ai` (`GET /v1/me/mcp-activity`).
  3. **Given** the user taps *Revoke* on a PAT (`DELETE /v1/me/api-tokens/:id`), **When** revoked, **Then** the next MCP request using that token fails immediately with `401 UNAUTHORIZED`.

#### US-14.03 — OAuth 2.1 + PKCE, Dynamic Client Registration & Connected Clients
- **Story:** As an AI user connecting Claude.ai or ChatGPT connectors (P-5 / P-2), I want standard OAuth 2.1 with PKCE consent instead of pasting raw tokens so that connecting takes seconds and stays securely scoped.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-5, P-2
- **Linkage:** `OAUTH_ISSUER`, `McpClient`, `OAuthAuthorizationCode`, `ApiToken (TokenKind.OAUTH_ACCESS)`, `GET/DELETE /v1/me/mcp-clients`; `/me/ai`.
- **Acceptance Criteria:**
  1. **Given** an MCP client supports OAuth 2.1 + PKCE (including Dynamic Client Registration into `mcp_clients`), **When** the user connects from their AI app, **Then** the Sell-Ox consent page presents client identity and plain-language `McpScope` checkboxes and issues PKCE authorization codes (`oauth_authorization_codes`) exchangeable for scoped `OAUTH_ACCESS` tokens.
  2. **Given** the user views Connected Clients on `/me/ai`, **When** they tap *Disconnect* (`DELETE /v1/me/mcp-clients/:id`), **Then** all tokens issued to that client for the user are revoked immediately.

#### US-14.04 — Full MCP Read, Analysis, Export, Resources & Prompts Catalogue
- **Story:** As an AI researcher or seller (P-5 / P-2 / P-4), I want semantic/area/batch tools, price intelligence tools, capped exports, MCP resources, and curated prompts so that my AI assistant can run deep market research and draft listings end-to-end.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-5, P-2, P-4
- **Linkage:** `00 §11` full tools (`search_listings_nl`, `search_in_area`, `get_listings_batch`, `get_price_history`, `get_seller_profile`, `find_similar`, `export_results`, `estimate_price`, `price_trend`, `area_heatmap`, `assess_listing_risk`, `rank_best_value`, `list_my_listings`, `create_listing_draft`, `save_search`, `list_saved_searches`, `watch_listing`, `get_conversations`, `get_messages`, `get_action_status`), 4 Resources, 5 Prompts; `00 §14`.
- **Acceptance Criteria:**
  1. **Given** an authenticated MCP client holds the matching `McpScope` (`00 §11` mapping), **When** calling any read/analysis tool, reading `sellox://...` resources, or invoking prompts (`find_best_deal`, `evaluate_used_vehicle`, `evaluate_property`, `draft_my_listing`, `weekly_market_report`), **Then** calling without the required scope returns `403 INSUFFICIENT_SCOPE` and valid calls return structured, schema-typed JSON.
  2. **Given** a client calls `export_results` with valid `listings:read`, **When** invoked, **Then** rows returned never exceed `200 rows/call` (`2,000 rows/day`) on Free or `1,000 rows/call` (`20,000 rows/day`) on Pro (`00 §14`), returning `429 QUOTA_EXCEEDED` if exceeded.
  3. **Given** a client calls `create_listing_draft`, `save_search`, or `watch_listing` with valid write scope, **When** invoked, **Then** it executes immediately without waiting in the Agent Action Inbox because drafts, saved searches, and watches are private/non-public actions (`00 §1 D-14`, `00 §11`).

#### US-14.05 — Approval-Gated MCP Write Tools & Elicitation
- **Story:** As a safety-first AI user (P-5 / P-2 / P-4), I want every AI action that publishes a listing, edits a live listing, marks sold, renews, sends an offer, or messages/asks a seller to pause for my explicit approval so that my AI can never spend money, embarrass me, or spam people autonomously.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-5, P-2, P-4
- **Linkage:** Approval-gated tools (`publish_listing`, `update_listing`, `mark_sold`, `renew_listing`, `send_offer`, `ask_seller_question`); `AgentAction`, `AgentActionStatus`, `get_action_status`; `00 §1 (D-14)`, `00 §8 (APPROVAL_REQUIRED 202)`, `00 §11`.
- **Acceptance Criteria:**
  1. **Given** an AI client calls any of the 6 approval-gated tools with valid scope (`listings:write`, `offers:write`, or `chats:write`), **When** validated against domain rules, **Then** the server does **not** mutate the listing/offer/chat directly; instead it creates an `AgentAction` (`status = PENDING`, `expiresAt = now + 24h`) and returns `APPROVAL_REQUIRED` (HTTP 202 / MCP `status: "pending_user_approval"`, `actionId`, human-readable summary).
  2. **Given** the connected MCP client supports MCP elicitation and the user confirms within elicitation (where permitted by policy), **When** confirmed, **Then** the `AgentAction` transitions `PENDING` -> `APPROVED` -> `EXECUTED`; otherwise the user approves in the app's Agent Action Inbox (EP-16) while the AI polls `get_action_status`.
  3. **Given** a Phase 1 PAT or unapproved token attempts an approval-gated or write tool in Phase 1, **When** invoked, **Then** the tool is disabled/unavailable in Phase 1 (`FORBIDDEN` / `INSUFFICIENT_SCOPE`).

#### US-14.06 — Per-Client Agent Policies & Dealer Batch Drafts
- **Story:** As a power user or dealer (P-5 / P-4), I want to set per-client approval rules (e.g., always block `publish_listing` for an experimental client) and create drafts in batches so that I have granular control at scale.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-5, P-4
- **Linkage:** `McpClient`, `AgentAction`, `create_listing_draft`, proposed policy endpoints (§18).
- **Acceptance Criteria:**
  1. **Given** a user sets per-client policies on `/me/ai` (e.g., *"Never allow `publish_listing`"* for Client X), **When** Client X calls `publish_listing`, **Then** it is immediately rejected with `403 FORBIDDEN` without creating a pending inbox prompt.
  2. **Given** a dealer's AI submits a batch of up to 50 draft items, **When** processed, **Then** all valid drafts are created privately and linked to a consolidated review screen in `/me/listings`.

---

### EP-15 — In-app Assistant

**Purpose:** Bring the power of the Sell-Ox MCP server to every mobile user directly inside the app via a contextual chat assistant (dogfooding the exact same MCP tools).  
**Phase mapping:** Phase 2 (floating map/browse assistant, listing-detail "Ask AI", action handoff).  
**Primary personas:** P-1, P-2, P-3.

#### US-15.01 — Mode-Aware Floating Assistant on Explore & Browse
- **Story:** As a buyer (P-1 / P-2) who doesn't configure external AI tools, I want a built-in Sell-Ox assistant button on Explore and Browse so that I can ask complex questions like *"Best value Activa under ₹55k near Technopark"* in natural English or Malayalam.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2
- **Linkage:** `/explore`, `/browse`, `/search`; Sell-Ox MCP tools (`search_listings_nl`, `rank_best_value`, `market_stats`, `compare_listings`); `00 §11`, `INITIAL_PLAN §5.8`.
- **Acceptance Criteria:**
  1. **Given** a signed-in user taps the Assistant icon in the top bar or floating button, **When** the assistant bottom sheet opens, **Then** it automatically injects current active `mode`, viewport/user location, and active language (`en`/`ml`) as context and executes tool calls strictly through the Sell-Ox MCP server.
  2. **Given** the assistant recommends listings, **When** rendering the reply, **Then** it embeds tappable mini listing cards (navigating to `/listing/:id`) and transparent reasoning citing actual Sell-Ox attributes and `PriceVerdict` values—never hallucinating unavailable prices or listings.

#### US-15.02 — Contextual "Ask AI About This Listing"
- **Story:** As a buyer inspecting `/listing/:id` (P-1 / P-2), I want to tap *"Ask AI about this listing"* to get an instant fair-price, risk, and inspection checklist summary tailored to that specific item.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2
- **Linkage:** `/listing/:id`; MCP tools `get_listing`, `estimate_price`, `assess_listing_risk`, `get_price_history`, `find_similar`.
- **Acceptance Criteria:**
  1. **Given** the user taps *"Ask AI about this listing"* on `/listing/:id`, **When** the sheet opens, **Then** the assistant runs `estimate_price`, `assess_listing_risk`, and `get_price_history` for that `listingId` and summarizes fair value, detected risk flags, and category-specific inspection questions to ask the seller.

#### US-15.03 — In-App Action Handoff (Draft, Save Search, Offer Confirmation)
- **Story:** As a user talking to the in-app assistant, I want it to prepare a listing draft, save a search, or propose an offer with an inline confirmation card so that I go from question to action without switching tabs manually.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2, P-3
- **Linkage:** MCP tools `create_listing_draft`, `save_search`, `send_offer`, `ask_seller_question`; `AgentAction`.
- **Acceptance Criteria:**
  1. **Given** the user asks the in-app assistant to *"Offer ₹48,000 on this scooter"* or *"Alert me if a cheaper one appears"*, **When** it proposes a write action (`send_offer`, `ask_seller_question`), **Then** an inline confirmation card (identical to the Agent Action approval contract) requires explicit user tap *Confirm* before any message or offer is sent; drafts open directly at `/sell/draft/:id`.

---

### EP-16 — Agent Action Inbox

**Purpose:** Enforce human-in-the-loop safety (`D-14`) for all AI-initiated external or public state changes via a crisp approval queue with 24-hour expiry.  
**Phase mapping:** Phase 2 (push + inbox + approve/edit/reject + 24 h expiry).  
**Primary personas:** P-5, P-2, P-4.

#### US-16.01 — Pending Agent Action Alerts & Inbox Feed
- **Story:** As a user whose AI client initiated a publish, update, mark-sold, renew, offer, or question (P-5 / P-2 / P-4), I want immediate push and realtime alerts leading to `/inbox/agent-actions` showing exact details so that I stay completely in control.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-5, P-2, P-4
- **Linkage:** Route `/inbox/agent-actions`; `GET /v1/agent-actions`, `GET /v1/agent-actions/:id`; `AgentAction`, `AgentActionStatus`, `AgentActionKind`, Socket.IO `agent_action:new` (`00 §5`, `00 §9`, `00 §14`).
- **Acceptance Criteria:**
  1. **Given** an `AgentAction` is created in `PENDING` state, **When** persisted, **Then** `/rt` emits `agent_action:new`, `AGENT_ACTION_PENDING` push fires, and an unread badge appears on the `Deals` tab and `/inbox/agent-actions`.
  2. **Given** the user opens `/inbox/agent-actions`, **When** `GET /v1/agent-actions` loads, **Then** each card clearly shows the AI client name, `AgentActionKind` label, exact target listing thumbnail & title, exact proposed payload/diff (e.g., `"Offer ₹48,000 on 2021 Honda Activa 6G"` or diff of edited fields), and remaining countdown before the 24-hour expiry (`00 §14`).

#### US-16.02 — Approve, Edit-Before-Approve, Reject & Auto-Expiry
- **Story:** As a user reviewing a pending AI action, I want to approve as-is, tweak a number/wording before approving, or reject it—and have stale requests expire safely after 24 hours—so that mistakes never leak onto the marketplace.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-5, P-2, P-4
- **Linkage:** `POST /v1/agent-actions/:id/approve`, `POST /v1/agent-actions/:id/reject`; queue `agent_actions.expire` (15-min schedule, `00 §10`); Socket.IO `agent_action:updated`; `NotificationType.AGENT_ACTION_RESULT`.
- **Acceptance Criteria:**
  1. **Given** a `PENDING` action within its 24 h window, **When** the user taps *Approve* (optionally submitting edited safe fields such as adjusted `amountInr` or `priceInr`), **Then** `POST /v1/agent-actions/:id/approve` transitions `PENDING` -> `APPROVED` -> `EXECUTING` -> executes the domain operation -> `EXECUTED` (or `FAILED` with error reason if listing sold/invalid meanwhile), emits `agent_action:updated`, and makes the result observable via MCP `get_action_status`.
  2. **Given** the user taps *Reject*, **When** `POST /v1/agent-actions/:id/reject` runs, **Then** status transitions to `REJECTED`, zero domain changes occur, and `get_action_status` reports `REJECTED`.
  3. **Given** a `PENDING` action exceeds 24 hours without user response, **When** the `agent_actions.expire` scheduler (every 15 min) runs, **Then** status transitions to `EXPIRED` and late approval attempts return `409 INVALID_STATE_TRANSITION`.

---

### EP-17 — Intelligence (pricing, heatmaps, best value)

**Purpose:** Quantify local market truth—fair-price bands, price-per-unit heatmaps, market trends, best-value ranking, and explainable risk flags—accessible both in the app and via MCP.  
**Phase mapping:** Phase 1 (baseline `market_stats` API) · Phase 2 (`PriceVerdict` fair-price model, nightly aggregation, trend series, ₹/unit heatmaps, `best_value` sort, `assess_listing_risk`).  
**Primary personas:** P-1, P-2, P-3, P-4, P-5.

#### US-17.01 — Baseline Market Stats Engine
- **Story:** As a researcher or AI user (P-2 / P-5), I want segment market statistics (active count, median, P25/P75, avg days-on-market) for a category and area in Phase 1 so that I can benchmark prices early on.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-2, P-5
- **Linkage:** `GET /v1/intel/market-stats`; MCP `market_stats`; `00 §7`, `00 §11`.
- **Acceptance Criteria:**
  1. **Given** a request to `GET /v1/intel/market-stats` (or MCP `market_stats`) specifying category, area (centre+radius or locality), and optional attribute filters/time window, **When** ≥ 3 matching listings exist, **Then** the API returns `count`, `medianInr`, `p25Inr`, `p75Inr`, `avgDaysOnMarket`, and unit metrics (e.g., `medianPerCentInr` for `real_estate.land`).
  2. **Given** fewer than 3 comparables match inside the requested area, **When** queried, **Then** the response explicitly flags low sample size (`insufficientSample: true`) rather than fabricating misleading percentiles.

#### US-17.02 — Fair-Price Estimation & `PriceVerdict` Engine
- **Story:** As a buyer or seller (P-1 / P-2 / P-3), I want every eligible listing scored against local comparables and depreciation factors (`GOOD`, `FAIR`, `HIGH`, or `UNKNOWN`) with a clear explanation so that both sides know fair market value.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2, P-3, P-5
- **Linkage:** `POST /v1/intel/price-estimate`, `GET /v1/listings/:id/price-insight`; queue `intel.aggregate` (nightly); `PriceVerdict` (`00 §5`); MCP `estimate_price`.
- **Acceptance Criteria:**
  1. **Given** a listing (or hypothetical item payload posted to `POST /v1/intel/price-estimate`) matches a category segment with sufficient comparables (≥ 5 comps within expanding radius/window), **When** scored using median + IQR + category depreciation adjustments (e.g. `year`/`km_driven` in `motors`, `area_sqft_normalized` in `real_estate`, `battery_health_pct`/`storage_gb` in `gadgets`, `condition` across goods), **Then** the engine returns `p25Inr`, `medianInr`, `p75Inr`, `verdict` (`GOOD` below P35/threshold, `FAIR` within band, `HIGH` above P75/threshold), `comparableCount`, `radiusKm`, and localized explanation text.
  2. **Given** fewer than 5 valid comparables exist (e.g. rare antique or `GIVEAWAY`), **When** scored, **Then** `verdict` is `UNKNOWN` and no misleading fair-price badge is shown.

#### US-17.03 — Price Trend Series & Area Price-per-Unit Heatmaps
- **Story:** As a property buyer or market analyst (P-2 / P-5), I want historical weekly/monthly median price trends and a spatial ₹/cent / ₹/sq.ft heatmap grid so that I can spot rising corridors and fair micro-markets.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-2, P-5, P-4
- **Linkage:** `GET /v1/intel/price-trend`, `GET /v1/map/heatmap`; queue `intel.aggregate`; MCP `price_trend`, `area_heatmap`.
- **Acceptance Criteria:**
  1. **Given** a user or MCP client queries `GET /v1/intel/price-trend`, **When** sufficient historical snapshots exist in aggregated stats, **Then** it returns time-bucketed median price, ₹/unit, and listing volume over 30d/90d/180d windows.
  2. **Given** a user enables the heatmap layer on `/explore` or calls `area_heatmap`, **When** `GET /v1/map/heatmap` aggregates `intel.aggregate` spatial grid cells, **Then** only cells containing ≥ 3 distinct sellers/listings emit values (preserving seller privacy) with min/median/max ₹/cent or ₹/sq.ft.

#### US-17.04 — Best-Value Ranking & Explainable Risk Assessment
- **Story:** As a buyer (P-1 / P-2 / P-5), I want to sort listings by "Best Value" combining price fairness, condition, proximity, and seller trust, and inspect risk reasons transparently so that high-value trustworthy items rise to the top.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-2, P-5
- **Linkage:** `GET /v1/search?sort=best_value`; MCP `rank_best_value`, `assess_listing_risk`; `RiskSignal`.
- **Acceptance Criteria:**
  1. **Given** `sort=best_value` is selected on `/browse` or `rank_best_value` is called via MCP, **When** candidate listings are scored, **Then** the deterministic composite score weighs fair-price delta (higher for `GOOD`), `ItemCondition`, inverse distance/ETA, and seller verification/rating, returning a concise human-readable breakdown per item.
  2. **Given** `assess_listing_risk` is invoked via MCP (or inspected on `/listing/:id`), **When** evaluated, **Then** it returns active `RiskSignal` types (`00 §5`) and plain-language risk explanations without exposing sensitive PII or private moderator notes.

---

### EP-18 — Trust & Safety & Moderation

**Purpose:** Protect buyers and sellers from scams, stolen/duplicate photos, prohibited goods, and harassment through layered prevention, automated detection, user controls, and audited moderation.  
**Phase mapping:** Phase 1 (reporting, blocking, new-account limits, minimal internal moderation workflow) · Phase 2 (pHash duplicate-photo scan, price anomaly, prohibited-content scan, chat scam-pattern detection) · Phase 3 (full admin console UI).  
**Primary personas:** P-1, P-3, P-6.

#### US-18.01 — Reporting & Two-Way User Blocking
- **Story:** As any user (P-1..P-5), I want to report suspicious listings, users, or chat messages in two taps and block abusive users immediately so that bad actors cannot reach me.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1..P-5
- **Linkage:** `POST /v1/reports`, `POST /v1/users/:id/block`, `DELETE /v1/users/:id/block`; `Report`, `Block`, `ReportTargetType`, `ReportReason`, `ReportStatus` (`00 §5`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** a signed-in user taps *Report* on a listing, seller profile, or message, **When** they choose a `ReportReason` (`SCAM`, `PROHIBITED_ITEM`, `WRONG_CATEGORY`, `DUPLICATE`, `MISLEADING`, `OFFENSIVE`, `ALREADY_SOLD`, `OTHER`) and optional notes, **Then** `POST /v1/reports` creates a `Report` (`OPEN`), deduplicating repeat reports by the same reporter on the same target.
  2. **Given** User A blocks User B (`POST /v1/users/:id/block`), **When** saved in `blocks`, **Then** existing conversations between A and B transition to `ConversationStatus = BLOCKED`, neither user can send messages/offers/questions to the other, and B's listings and profile are hidden from A's search/map feeds immediately.

#### US-18.02 — Phase 1 Minimal Internal Moderation Workflow & Audit Trail
- **Story:** As a Trust & Safety moderator (P-6), I want a secure internal moderation queue and action endpoint in Phase 1 (before the full Next.js Admin Console ships in Phase 3) so that I can review reported or flagged listings and suspend scammers on launch day.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-6
- **Linkage:** Protected internal moderation endpoints (`/v1/admin/moderation/*` Phase 1 subset, see §18); `ModerationAction`, `ModerationActionType`, `ReportStatus`, `NotificationType` (`LISTING_APPROVED`, `LISTING_REJECTED`); `00 §5`, `00 §6`.
- **Acceptance Criteria:**
  1. **Given** an authenticated `MODERATOR` or `ADMIN` queries the internal moderation queue, **When** open reports or flagged listings exist, **Then** items appear sorted by severity/report count with target details, reporter reasons, and user history; non-moderators (`UserRole.USER`) receive `403 FORBIDDEN`.
  2. **Given** a moderator executes an action (`APPROVE`, `REJECT`, `REMOVE`, `RESTORE`, `WARN_USER`, `SUSPEND_USER`, `UNSUSPEND_USER`) with a mandatory reason, **When** committed, **Then** an immutable `ModerationAction` audit record is written, associated `Report` rows update to `ACTIONED` or `DISMISSED`, the listing/user status updates accordingly, and affected users receive `LISTING_APPROVED`/`LISTING_REJECTED`/`SYSTEM` notifications.

#### US-18.03 — Automated Listing Risk Scan (Duplicate Photos, Price Anomaly, Prohibited Content)
- **Story:** As a moderator and buyer (P-6 / P-1), I want every published or edited listing scanned automatically for stolen/duplicate photos, impossible prices, relist spam, and prohibited keywords/images so that obvious scams are caught before buyers get hurt.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-6, P-1
- **Linkage:** Queue `listing.risk_scan`; `RiskSignal`, `RiskSignalType` (`DUPLICATE_PHOTO`, `PRICE_ANOMALY`, `NEW_ACCOUNT`, `RELIST_SPAM`, `PROHIBITED_CONTENT`), `RiskLevel` (`00 §5`, `00 §10`).
- **Acceptance Criteria:**
  1. **Given** a listing is published/updated or its media becomes `READY`, **When** `listing.risk_scan` runs, **Then** it checks Hamming distance of `pHash` against other sellers' active/removed listings (`DUPLICATE_PHOTO`), checks price < 30% of segment P25 (`PRICE_ANOMALY`), checks > 3 relists of identical item in 30 days (`RELIST_SPAM`), checks `PROHIBITED_CONTENT` rules (`01 §12`), and evaluates account age (`NEW_ACCOUNT`).
  2. **Given** signals trigger `RiskLevel = HIGH` (especially `PROHIBITED_CONTENT` or confirmed scam cluster), **When** recorded in `risk_signals`, **Then** the listing automatically moves to `PENDING_REVIEW` and queues for urgent moderator review; `MEDIUM` signals attach non-dismissible buyer warning banners on `/listing/:id`.

#### US-18.04 — Real-Time Chat Scam-Pattern Detection & Safety Warnings
- **Story:** As a buyer or seller chatting in-app (P-1 / P-3), I want instant safety warnings inside the conversation if someone asks for advance UPI payment, sends a payment QR code, begs for an OTP, or pushes off-platform phishing links so that common OLX-style scams fail immediately.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-1, P-3, P-6
- **Linkage:** Queue `chat.risk_scan`; `RiskSignalType` (`CHAT_ADVANCE_PAYMENT`, `CHAT_PAYMENT_QR`, `CHAT_OFF_PLATFORM_LINK`, `CHAT_OTP_REQUEST`, `MASS_MESSAGING`), `NotificationType.SAFETY_ALERT`; `00 §5`, `00 §10`.
- **Acceptance Criteria:**
  1. **Given** a `TEXT` or `IMAGE` message is sent in a conversation, **When** `chat.risk_scan` inspects text (`en`, `ml`, and Manglish patterns) and image QR/UPI signatures within < 2 s, **Then** matching scams record `RiskSignal` on the message/sender, flag `messages.riskFlags`, and inject an in-thread `SYSTEM` safety warning card localized in the recipient's language (e.g. *"Never pay booking advances or scan QR codes to receive money"*).
  2. **Given** a user blasts identical messages across many conversations (`MASS_MESSAGING`), **When** detected, **Then** sending is throttled, `SAFETY_ALERT` triggers for moderators, and repeated violations auto-suspend the offending account pending review.

---

### EP-19 — Admin Console

**Purpose:** Provide Trust & Safety and Marketplace Operations a dedicated Next.js 15 web console (`admin/`, port `4300`) for fast moderation, duplicate-cluster analysis, live category schema management, and MCP governance.  
**Phase mapping:** Phase 3 (`D-10`).  
**Primary personas:** P-6.

#### US-19.01 — Moderation Queue & Duplicate-Photo Cluster Workbench
- **Story:** As a moderator (P-6), I want a prioritised web moderation workbench showing risk scores, duplicate-photo clusters, and user history side-by-side so that I can decide reports accurately in under 4 hours.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-6
- **Linkage:** `admin/` (Next.js 15 App Router, port `4300`); `/v1/admin/*`; `Report`, `RiskSignal`, `ModerationAction` (`00 §1 D-10`, `00 §3`, `00 §7`).
- **Acceptance Criteria:**
  1. **Given** a `MODERATOR` or `ADMIN` signs in to the Admin Console, **When** opening the Moderation Queue, **Then** items sort by `RiskLevel` (`HIGH` -> `LOW`) and open report count, displaying full listing snapshot, matched duplicate-photo clusters across accounts, flagged chat snippets (redacted except reported thread), and seller trust/action history.
  2. **Given** the moderator executes any `ModerationActionType` with a reason code, **When** submitted, **Then** the action commits atomically with audit trail (`ModerationAction`) and advances immediately to the next queued item.

#### US-19.02 — Live Category Schema & Mode Editor
- **Story:** As an admin (P-6), I want to edit category attributes, units, card slots, and enable new modes/categories through a validated Admin Console editor so that marketplace verticals evolve without mobile releases.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-6
- **Linkage:** `admin/`, `/v1/admin/*`, `Mode`, `Category` (`00 §6`).
- **Acceptance Criteria:**
  1. **Given** an `ADMIN` creates or edits a `Category` schema JSON in the Admin Console, **When** validated against the Zod meta-schema (preventing breaking type changes on active attributes without version bump), **Then** saving increments the schema version and immediately propagates to `GET /v1/categories/:key/schema` and MCP `get_category_schema`.

#### US-19.03 — MCP Usage, Quota Abuse & Client Governance Dashboard
- **Story:** As an admin (P-6), I want visibility into MCP client traffic, error rates, and abusive tokens—with one-click revocation—so that automated scrapers or rogue agents cannot degrade the marketplace.
- **Priority:** P2 | **Phase:** 3 | **Personas:** P-6
- **Linkage:** `admin/`, `/v1/admin/*`, `McpClient`, `ApiToken`, `McpAuditLog`.
- **Acceptance Criteria:**
  1. **Given** an `ADMIN` opens the MCP Governance view, **When** loaded, **Then** it displays top `McpClient` apps, tool call volume, `export_results` volume, 429/error rates, and suspicious IP/token bursts, with one-click suspension of `ApiToken` or `McpClient` records (fully audited).

---

### EP-20 — Boosts & Monetisation

**Purpose:** Introduce ethical, non-intrusive monetisation in Phase 2 via capped, clearly labelled listing boosts and Pro seller / MCP quota tiers using payment-gateway checkout only (no escrow per `D-17`).  
**Phase mapping:** Phase 2 (`BOOST_3D`, `BOOST_7D`, `TOP_7D`, Pro MCP/Seller tiers) · Phase 4 (optional compliance-gated reservation tokens).  
**Primary personas:** P-4, P-3, P-5.

#### US-20.01 — Paid Listing Boosts & Strict Ad-Clutter Caps
- **Story:** As a seller (P-4 / P-3), I want to boost an active listing for 3 or 7 days via UPI/card checkout so that my item gets extra visibility without turning Sell-Ox into a cluttered ad feed.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-4, P-3, P-1
- **Linkage:** `GET /v1/boost-plans`, `POST /v1/listings/:id/boost`, `POST /v1/payments/webhook`; `Boost`, `BoostPlan` (`BOOST_3D`, `BOOST_7D`, `TOP_7D`); `00 §1 (D-17)`, `00 §5`, `00 §7`, `01 §2.3`.
- **Acceptance Criteria:**
  1. **Given** a seller chooses a `BoostPlan` (`BOOST_3D`, `BOOST_7D`, `TOP_7D`) for their `ACTIVE` listing, **When** `POST /v1/listings/:id/boost` initiates checkout via `PAYMENT_PROVIDER` and `POST /v1/payments/webhook` verifies the signed payment event (idempotently), **Then** the `Boost` activates for the plan window (`3` or `7` days).
  2. **Given** boosted listings appear in `/explore` or `/browse` for a query/viewport, **When** rendered, **Then** every boosted card carries a clear localized *"Promoted"* badge, and **at most 2 Promoted listings** appear per screen/20-item page (always respecting mode/category/area relevance).
  3. **Given** a boosted listing is marked `SOLD` or `REMOVED` early, **When** status changes, **Then** promotion stops immediately; if rejected by moderation for policy breach, boost eligibility is revoked per terms.

#### US-20.02 — Pro Seller & Pro MCP Quota Tier Upgrades
- **Story:** As a dealer or heavy AI developer (P-4 / P-5), I want to upgrade to a Pro plan via checkout so that my active listing cap expands from 20 to 200 and my MCP quota expands to 10,000 calls/day and larger exports.
- **Priority:** P1 | **Phase:** 2 | **Personas:** P-4, P-5
- **Linkage:** `POST /v1/payments/webhook`; `00 §14` (Pro: 200 active listings; MCP Pro: 10,000 calls/day, 1,000 rows/call, 20,000 rows/day).
- **Acceptance Criteria:**
  1. **Given** a user upgrades to Pro via checkout webhook confirmation, **When** active, **Then** seller active listing cap increases from `20` to `200`, and all existing/new `ApiToken` credentials for that user automatically inherit MCP Pro quotas (`10,000` calls/day, `1,000` rows/call, `20,000` rows/day).
  2. **Given** a Pro subscription expires without renewal while the seller has > 20 `ACTIVE` listings, **When** downgraded, **Then** existing active listings remain live until their `expiresAt`, while publishing *new* listings is blocked until active count drops below `20`.

---

### EP-21 — Localisation & Accessibility

**Purpose:** Ensure Malayalam (`ml`) and English (`en`) users experience 100% parity from day one and that every user—including screen-reader and colour-vision-deficient users—can navigate Sell-Ox reliably.  
**Phase mapping:** Phase 1 (full `en`/`ml` strings, INR & IST formatting, WCAG 2.1 AA touch/contrast/semantics, color-blind-safe pins).  
**Primary personas:** All personas (especially P-3 Malayalam-first, P-1 bilingual).

#### US-21.01 — Full Bilingual Malayalam (`ml`) & English (`en`) Support
- **Story:** As a Malayalam-preferring user (P-3), I want every screen, mode name, category attribute, error message, price format (`₹1,20,000`), and notification in clean natural Malayalam so that I never hit untranslated English walls.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-3, P-1..P-5
- **Linkage:** `Accept-Language: en|ml`, `Language` enum (`00 §5`), `00 §1 (D-21, D-23, D-24)`, `/me/settings`.
- **Acceptance Criteria:**
  1. **Given** the user selects `ml` during onboarding or in `/me/settings`, **When** any screen or API call runs (`Accept-Language: ml`), **Then** all UI labels, mode names (`00 §4.1`), category schema labels, enum pills, validation/error messages (`00 §8`), and push notifications render in Malayalam with zero raw fallback keys or English leakage (except user-entered listing text and brand/model names).
  2. **Given** prices and timestamps render anywhere in `en` or `ml`, **When** displayed, **Then** currency uses Indian digit grouping (`₹1,20,000` / short `₹12.5 L`, `₹1.2 Cr`) and timestamps convert from UTC to `Asia/Kolkata` (`00 §1 D-23`).

#### US-21.02 — Accessibility (WCAG 2.1 AA) & Color-Blind-Safe UI
- **Story:** As a user with visual impairment, colour-vision deficiency, or motor difficulty, I want clear screen-reader labels, ≥ 48 dp touch targets, scalable fonts, and icon-backed status indicators so that Sell-Ox is effortless to use.
- **Priority:** P0 | **Phase:** 1 | **Personas:** P-1..P-5
- **Linkage:** All Flutter screens (`app/lib/features/*`), `01 §8`, `INITIAL_PLAN §8`.
- **Acceptance Criteria:**
  1. **Given** a screen renders interactive controls (map pin taps, bottom nav, filter chips, carousel hearts, action buttons), **When** audited, **Then** every interactive target is ≥ `48×48 dp`, text/background contrast meets WCAG AA (`≥ 4.5:1` normal text, `≥ 3:1` large text/icons), and layouts handle OS font scaling up to `200%` without clipping or horizontal overflow.
  2. **Given** TalkBack (Android) or VoiceOver (iOS) is active on `/explore` or `/listing/:id`, **When** focusing map pins, `PriceVerdict` badges, or cards, **Then** explicit `Semantics` labels announce title, price, distance, and verdict meaning in the active language (`en`/`ml`).
  3. **Given** Phase 2 fair-price `PriceVerdict` colors (`GOOD` green, `FAIR` neutral, `HIGH` orange) appear on pins or badges, **When** rendered, **Then** each state pairs color with a distinct icon/text label so red-green color-blind users distinguish them unambiguously.

---

## 8. Per-Mode Requirements

All 11 canonical mode keys (`00 §4.1`) share the same generic Flutter shell, category schema engine, and MCP interface. Theme primary colors, display names (`en`/`ml`), and default radii come directly from [00 §4.1](./00_FOUNDATION_DECISIONS.md#41-modes).

### 8.1 Theme Palette Tokens & Pin Morphology (All 11 Modes)

Companion tokens (`surfaceTint`, `onPrimary`, `chipBg`) complement the canonical `Theme primary` hex (`00 §4.1`); exact Material 3 color ramps are specified in `06_UI_DESIGN_SYSTEM.md`.

| Mode key | Display (`en` / `ml`) | Phase | Primary / Surface Tint / OnPrimary | Default radius | Pin morphology & map layer |
|---|---|---|---|---|---|
| `all` | All Items / എല്ലാം | MVP (P1) | `#4F46E5` / `#EEF2FF` / `#FFFFFF` | 5 km | Rounded pill with concrete mode mini-icon + short INR price (`₹45K`); clusters show count badge |
| `real_estate` | Real Estate / റിയൽ എസ്റ്റേറ്റ് | MVP (P1) | `#059669` / `#ECFDF5` / `#FFFFFF` | 10 km | House/land glyph + short price (`₹45L`, `₹15k/m`); **semi-transparent boundary polygon** at zoom ≥ 15 when `EXACT`; P2 ₹/cent heatmap layer |
| `motors` | Motors / വാഹനങ്ങൾ | MVP (P1) | `#DC2626` / `#FEF2F2` / `#FFFFFF` | 15 km | Vehicle silhouette (`car`/`bike`/`scooter`) + price (`₹52K`, `₹5.4L`); P2 `PriceVerdict` outer ring + icon |
| `gadgets` | Mobiles & Gadgets / മൊബൈൽ & ഗാഡ്ജറ്റുകൾ | MVP (P1) | `#7C3AED` / `#F5F3FF` / `#FFFFFF` | 5 km | Device icon (`mobile`/`laptop`/`camera`) + price; P2 `PriceVerdict` ring |
| `appliances` | Home Appliances / ഗൃഹോപകരണങ്ങൾ | MVP (P1) | `#0891B2` / `#ECFEFF` / `#FFFFFF` | 5 km | Appliance icon + price; P2 `PriceVerdict` ring |
| `furniture` | Furniture & Home / ഫർണിച്ചർ | MVP (P1) | `#B45309` / `#FFFBEB` / `#FFFFFF` | 5 km | Furniture icon + price; P2 `PriceVerdict` ring |
| `fashion` | Fashion & Lifestyle / ഫാഷൻ | Phase 3 | `#DB2777` / `#FDF2F8` / `#FFFFFF` | 5 km | Hanger/apparel icon + price |
| `hobbies` | Hobbies, Books & Sports / ഹോബികൾ | Phase 3 | `#0D9488` / `#F0FDFA` / `#FFFFFF` | 10 km | Book/guitar/sport icon + price |
| `pets` | Pets & Supplies / വളർത്തുമൃഗങ്ങൾ | Phase 3 | `#D97706` / `#FFFBEB` / `#FFFFFF` | 15 km | Paw/supply icon + price (or *"Adopt"* if `GIVEAWAY`) |
| `commercial` | Commercial & Industrial / വ്യാവസായികം | Phase 3 | `#475569` / `#F8FAFC` / `#FFFFFF` | 25 km | Factory/tool icon + price |
| `free` | Free & Giveaway / സൗജന്യം | Phase 3 | `#16A34A` / `#F0FDF4` / `#FFFFFF` | 3 km | Gift icon + `"FREE"` / `"സൗജന്യം"` badge (`priceInr = 0`) |

> **Phase 2 Fair-Price Pin Rule:** Across all non-`free` modes in Phase 2, pins with a non-`UNKNOWN` `PriceVerdict` add a border accent + mini badge (`GOOD`: `#16A34A` + down-tag/check glyph, `FAIR`: neutral `#475569`, `HIGH`: `#EA580C` + alert-arrow glyph) so color-vision-deficient users never rely solely on hue.

### 8.2 MVP Modes Detailed Matrix (`00 §4.2–§4.3`)

Every listing also collects the first-class fields (`00 §4.3`): `title`, `description`, `priceInr` (`0` for `GIVEAWAY`), `negotiable`, `listingType` (`SALE` | `RENT` [real estate only in MVP] | `GIVEAWAY`), `condition` (`ItemCondition`, **null for `real_estate`**), `openToExchange`, and location (`location`, `LocationPrecision`, optional `boundary`).

#### 1. `all` (Virtual Aggregator Mode)
- **Categories:** None of its own (`00 §4.1`); aggregates all enabled modes.
- **Card 3 data slots:** Inherits the underlying listing's concrete category 3 slots, prefixed with a compact mode badge (`Real Estate`, `Motors`, etc.).
- **Facet filters:** Mode/category selector, `listingType`, `priceMin`/`priceMax`, `condition[]`, `radiusKm`, posted recency, `sort`.
- **Sell form:** Selecting `+ Sell` in `all` opens the concrete mode & category picker first.
- **Intelligence & safety:** Delegates price verdict, risk signals, and safety rules to each listing's concrete category.

#### 2. `real_estate` (`real_estate.land`, `real_estate.house`, `real_estate.apartment`, `real_estate.villa`, `real_estate.commercial_space`, `real_estate.pg_hostel`)
- **Card 3 data slots:**
  - `real_estate.land`: (1) `area_value` + `area_unit` (e.g. `5.5 cents`), (2) computed `₹/cent` or `₹/sqft`, (3) `road_width_ft` or `water_source`.
  - `real_estate.house` / `real_estate.villa` / `real_estate.apartment`: (1) `bedrooms` (`3 BHK`), (2) `built_up_sqft` (or `area_value` + `area_unit`), (3) `furnishing` (or `deposit_inr` when `RENT`).
  - `real_estate.commercial_space` / `real_estate.pg_hostel`: (1) `area_value` + `area_unit`, (2) `furnishing` / `water_source`, (3) `parking_slots` or `deposit_inr`.
- **Facet filters (quick chips + filter sheet):**
  - Quick chips: *Land*, *House*, *Apartment*, *For Rent*, *Under ₹50L*.
  - Filter sheet: category, `listingType` (`SALE` / `RENT` / `GIVEAWAY`), `priceMin`/`priceMax`, `attr.area_value.min/max` (+ unit normalized via `area_sqft_normalized`), `attr.bedrooms`, `attr.bathrooms`, `attr.furnishing`, `attr.facing`, `attr.road_access`, `attr.road_width_ft.min`, `attr.water_source`, `attr.electricity`, `attr.ownership`, `attr.parking_slots.min`, `attr.tenant_preference` & `attr.deposit_inr.max` (for `RENT`).
- **Sell form attributes (canonical keys `00 §4.3`):**
  - **Required (common all categories):** `area_value`, `area_unit` (`cents`|`acres`|`sqft`|`sqm`), `road_access`.
  - **Required (`real_estate.house` / `real_estate.villa` / `real_estate.apartment`):** + `bedrooms`, `bathrooms`, `built_up_sqft`, `furnishing` (`unfurnished`|`semi`|`full`); for `real_estate.apartment` also `floor_no`, `total_floors`.
  - **Required (`listingType = RENT`):** + `deposit_inr`, `available_from`, `tenant_preference` (`family`|`bachelors`|`any`).
  - **Optional:** `facing` (`N`|`E`|`S`|`W`|`NE`|`NW`|`SE`|`SW`), `road_width_ft`, `water_source` (`municipal`|`well`|`borewell`|`none`), `electricity`, `ownership` (`freehold`|`leasehold`|`cooperative`), `rera_id`, `floors`, `age_years`, `parking_slots`, plus optional map `boundary` polygon (`area_sqft_normalized` is server-computed).
  - *Note:* `condition` is `null` (`00 §5`).
- **Intelligence outputs:** Price-per-cent (`₹/cent`) and `₹/sq.ft` normalization; area median comparison; spatial ₹/unit heatmap (`area_heatmap`); plot-level fair-price band (`PriceVerdict`) in P2.
- **Safety checks:** Non-discriminatory `tenant_preference` enum enforcement (`family`/`bachelors`/`any` only); `rera_id` disclosure prompt for new developer projects; anti-advance-booking-token scam detection in chat; duplicate plot/stock-render pHash check; `LocationPrecision` defaults `APPROXIMATE` unless seller draws/opts `EXACT`.

#### 3. `motors` (`motors.car`, `motors.bike`, `motors.scooter`, `motors.commercial_vehicle`, `motors.bicycle`, `motors.spare_parts`)
- **Card 3 data slots:**
  - `motors.car` / `motors.bike` / `motors.scooter` / `motors.commercial_vehicle`: (1) `year`, (2) `km_driven` (e.g. `28,000 km`), (3) `fuel` + `owners` (e.g. `Petrol · 1st owner`).
  - `motors.bicycle` / `motors.spare_parts`: (1) `brand`, (2) `condition`, (3) `year` or `model`.
- **Facet filters:**
  - Quick chips: *Cars*, *Bikes*, *Scooters*, *Under ₹1L*, *2020+*, *Single Owner*.
  - Filter sheet: category, `priceMin`/`priceMax`, `condition[]`, `attr.brand`, `attr.model`, `attr.year.min/max`, `attr.km_driven.min/max`, `attr.fuel`, `attr.transmission`, `attr.owners.max`, `attr.body_type` (for `motors.car`), `attr.engine_cc.min/max` (for `motors.bike`/`motors.scooter`), `attr.registration_state`.
- **Sell form attributes (canonical keys `00 §4.3`):**
  - **Required (`motors.car` / `motors.bike` / `motors.scooter` / `motors.commercial_vehicle`):** `brand`, `model`, `year`, `km_driven`, `fuel`, `transmission`, `owners`, `registration_state`; plus `body_type` on `motors.car`, `engine_cc` on `motors.bike` & `motors.scooter`.
  - **Required (`motors.bicycle` / `motors.spare_parts`):** `brand`, `model` (optional `year`).
  - **Optional:** `variant`, `insurance_valid_till`, `color`.
- **Intelligence outputs:** Depreciation-adjusted fair-price band using `(brand, model, year, km_driven, fuel, owners, condition)` comps; EMI estimate on detail screen; price-anomaly detection against segment P25.
- **Safety checks:** High-priority "army/CISF transfer advance-payment" scam detection in chat (`CHAT_ADVANCE_PAYMENT`); pHash duplicate check against stolen showroom/OLX photos; reminder on detail screen to verify physical RC, chassis number, and RTO challans before payment.

#### 4. `gadgets` (`gadgets.mobile`, `gadgets.tablet`, `gadgets.laptop`, `gadgets.camera`, `gadgets.smartwatch`, `gadgets.audio`, `gadgets.gaming`, `gadgets.accessories`)
- **Card 3 data slots:**
  - `gadgets.mobile` / `gadgets.tablet`: (1) `storage_gb` / `ram_gb` (e.g. `128 GB · 8 GB`), (2) `battery_health_pct` (if set) or `condition`, (3) `bill_available` / `warranty_till` badge.
  - `gadgets.laptop`: (1) `processor`, (2) `ram_gb` / `storage_gb`, (3) `screen_size_in` or `battery_health_pct`.
  - `gadgets.camera` / `gadgets.smartwatch` / `gadgets.audio` / `gadgets.gaming` / `gadgets.accessories`: (1) `brand`, (2) `condition`, (3) `bill_available` / `warranty_till`.
- **Facet filters:**
  - Quick chips: *Mobiles*, *Laptops*, *With Bill*, *Under Warranty*, *Under ₹15k*.
  - Filter sheet: category, `priceMin`/`priceMax`, `condition[]`, `attr.brand`, `attr.storage_gb.min`, `attr.ram_gb.min`, `attr.battery_health_pct.min`, `attr.bill_available`, `attr.box_available`, warranty active toggle (`warranty_till >= today`), `attr.processor` (`gadgets.laptop`).
- **Sell form attributes (canonical keys `00 §4.3`):**
  - **Required (common):** `brand`, `model`, `bill_available`, `box_available`.
  - **Required (`gadgets.mobile` / `gadgets.tablet`):** + `storage_gb`, `ram_gb`.
  - **Required (`gadgets.laptop`):** + `processor`, `ram_gb`, `storage_gb`, `screen_size_in`.
  - **Optional:** `color`, `warranty_till`, `battery_health_pct` (0–100).
- **Intelligence outputs:** Exact-model + storage/RAM + condition + warranty fair-price band; rapid depreciation curve awareness; best-value ranking highlighting bill/warranty completeness.
- **Safety checks:** Detection of counterfeit/cloned device keywords (`"first copy"`, `"master copy"`); blocked stolen/iCloud/MDM-locked device ads; IMEI/serial safety checklist reminder in chat & detail; QR/UPI scam guardrails.

#### 5. `appliances` (`appliances.refrigerator`, `appliances.washing_machine`, `appliances.air_conditioner`, `appliances.television`, `appliances.microwave`, `appliances.water_purifier`, `appliances.kitchen`, `appliances.other`)
- **Card 3 data slots:** (1) `brand` + `capacity_value` `capacity_unit` (e.g. `LG · 6.5 kg` / `1.5 ton`), (2) `age_years` (e.g. `2 yrs old`), (3) `pickup_size` (e.g. `Pickup: Large`).
- **Facet filters:**
  - Quick chips: *Fridges*, *Washing Machines*, *ACs*, *TVs*, *Under ₹10k*, *≤ 2 yrs old*.
  - Filter sheet: category, `priceMin`/`priceMax`, `condition[]`, `attr.brand`, `attr.capacity_value.min/max`, `attr.energy_star.min`, `attr.age_years.max`, `attr.pickup_size`, warranty active toggle.
- **Sell form attributes (canonical keys `00 §4.3`):**
  - **Required:** `brand`, `capacity_value`, `capacity_unit` (`litres`|`kg`|`ton`|`inch`|`watts`), `age_years`, `pickup_size` (`small`|`medium`|`large`|`xl`).
  - **Optional:** `model`, `energy_star` (1–5), `warranty_till`.
- **Intelligence outputs:** Segment fair-price band keyed by `(category, brand, capacity bucket, age_years, condition)`; pickup vehicle size hint (bike / auto-rickshaw / mini-truck).
- **Safety checks:** Working-condition declaration & optional Phase 2 test-run video badge; gas/refrigerant/compressor honesty prompt; bulky-item meet-up safety guidance (daylight check, bring a companion).

#### 6. `furniture` (`furniture.sofa`, `furniture.bed`, `furniture.wardrobe`, `furniture.dining`, `furniture.table_chair`, `furniture.office`, `furniture.decor`, `furniture.other`)
- **Card 3 data slots:** (1) `material` (e.g. `Solid Wood`), (2) dimensions or `seating_capacity` (e.g. `180×90 cm` or `5-seater`), (3) `pickup_size` (`Pickup: XL`).
- **Facet filters:**
  - Quick chips: *Sofas*, *Beds*, *Office Chairs/Desks*, *Solid Wood*, *Under ₹8k*.
  - Filter sheet: category, `priceMin`/`priceMax`, `condition[]`, `attr.material`, `attr.seating_capacity.min`, `attr.age_years.max`, `attr.assembly_required`, `attr.pickup_size`.
- **Sell form attributes (canonical keys `00 §4.3`):**
  - **Required:** `material` (`wood`|`engineered_wood`|`metal`|`plastic`|`fabric`|`leather`|`glass`|`cane`), `age_years`, `pickup_size` (`small`|`medium`|`large`|`xl`).
  - **Optional:** `length_cm`, `width_cm`, `height_cm`, `seating_capacity`, `assembly_required`.
- **Intelligence outputs:** Category + material + age fair-price range; dimension & pickup-size guidance for apartment elevators/stairwells.
- **Safety checks:** Prohibited protected timber species filter (e.g. raw sandalwood/rosewood logs without permit); termite/damage disclosure checklist; bulky pickup safety reminders.

### 8.3 Phase 3 Modes Matrix

Phase 3 mode keys and colors are canonical (`00 §4.1`). Their category keys and attribute keys marked **`[PROPOSED P3]`** below are formally proposed in [§18](#18-proposed-contract-changes) before Phase 3 execution.

| Mode (`00 §4.1`) | Proposed categories (`[PROPOSED P3]`) | Card 3 data slots | Key facet filters & sell attributes (`[PROPOSED P3]`) | Intelligence & safety checks |
|---|---|---|---|---|
| `fashion` (`#DB2777`, 5 km) | `fashion.mens`, `fashion.womens`, `fashion.kids`, `fashion.footwear`, `fashion.watches`, `fashion.bags_accessories`, `fashion.ethnic_bridal` | (1) `brand`, (2) `size`, (3) `condition` | Required: `brand`, `size`, `gender` (`men`/`women`/`unisex`/`kids`). Optional: `material`, `color`, `original_packaging`. | Brand+condition comps; **strict anti-counterfeit & replica block**; hygienic seal check for cosmetics/innerwear (prohibited if opened). |
| `hobbies` (`#0D9488`, 10 km) | `hobbies.books`, `hobbies.musical_instruments`, `hobbies.sports_fitness`, `hobbies.cycles_outdoor`, `hobbies.art_collectibles`, `hobbies.board_games` | (1) `subcategory` / `brand`, (2) `author_or_model` / `edition`, (3) `condition` | Required: `brand` or `author`, `age_years`. Optional: `isbn` (books), `edition`, `pickup_size`. | ISBN lookup assist for book pricing; **pirated textbooks/PDFs blocked**; wildlife-derived collectibles (ivory/horns) banned. |
| `pets` (`#D97706`, 15 km) | `pets.dogs`, `pets.cats`, `pets.fish_aquarium`, `pets.birds_legal`, `pets.food_accessories`, `pets.adoption` | (1) `species` / `breed`, (2) `age_months`, (3) `vaccinated` badge | Required: `species`, `breed`, `age_months`, `vaccinated` (bool), `is_adoption` (bool). Optional: `gender`, `dewormed`, `license_or_registration`. | **Strict legal screening (`01 §12`)**: blocks Wildlife Protection Act prohibited species (e.g., native parakeets, star tortoises), unweaned puppies/kittens (< 8 weeks), and fighting breeds; mandatory moderation review (`PENDING_REVIEW`) for live animals. |
| `commercial` (`#475569`, 25 km) | `commercial.machinery`, `commercial.restaurant_kitchen`, `commercial.medical_clinic`, `commercial.office_pos`, `commercial.agricultural`, `commercial.wholesale_lot` | (1) `brand` / `equipment_type`, (2) `hours_used` or `capacity`, (3) `gst_invoice` / `pickup_size` | Required: `brand`, `model`, `year`, `pickup_size`. Optional: `hours_used`, `power_phase` (`single`/`three`), `gst_invoice_available`. | Higher-ticket commercial comps; **strict ban on prescription/controlled medical devices** requiring CDSCO licensing; verification badge encouraged. |
| `free` (`#16A34A`, 3 km) | `free.household`, `free.books_study`, `free.electronics`, `free.furniture`, `free.kids_baby`, `free.moving_out` | (1) `item_category_tag`, (2) `condition`, (3) `pickup_by` / `pickup_size` | Locked `listingType = GIVEAWAY`, `priceInr = 0`. Required: `pickup_size`, `pickup_by` (date). Optional: `assembly_required`. | No price verdict (`UNKNOWN`); **anti-bait check** flagging "Free" listings whose description secretly asks for money ("DM for price"); strict `1–3` giveaway anti-hoarding limit per day for new accounts. |

---

## 9. Non-Functional Requirements

### 9.1 Performance & Latency SLAs

Measured server-side at the API/MCP gateway edge (Render Singapore/Mumbai region -> Neon/Upstash) under Phase 1–3 target concurrency:

| Operation / Surface | p50 | p95 | p99 | Notes |
|---|---|---|---|---|
| Health & config (`GET /health`, `/v1/modes`, `/v1/categories/:key/schema`) | ≤ 30 ms | ≤ 80 ms | ≤ 150 ms | Redis-cached; CDN/ETag friendly |
| Map viewport (`GET /v1/map/listings`) | ≤ 90 ms | ≤ 250 ms | ≤ 450 ms | PostGIS spatial index + cluster grid cache |
| Structured search (`GET /v1/search`) | ≤ 100 ms | ≤ 300 ms | ≤ 550 ms | PostGIS + GIN/pgvector hybrid |
| Listing detail (`GET /v1/listings/:id`) | ≤ 60 ms | ≤ 180 ms | ≤ 350 ms | Single-query join + cached stats |
| NL search parse (`POST /v1/search/parse`) | ≤ 250 ms | ≤ 900 ms | ≤ 1,800 ms | Fast deterministic path P1; LLM P2 with rule fallback |
| Image search (`POST /v1/search/image`) | ≤ 450 ms | ≤ 1,400 ms | ≤ 2,500 ms | Vision embed + pgvector `HNSW`/`IVFFlat` |
| Mutations (`POST /v1/listings`, `.../messages`, `.../offers`) | ≤ 80 ms | ≤ 220 ms | ≤ 400 ms | Atomic DB write; async queue dispatch |
| Realtime chat fanout (Socket.IO `/rt`) | ≤ 120 ms | ≤ 350 ms | ≤ 700 ms | REST commit -> room broadcast |
| Image processing (`media.process`) | ≤ 1.5 s | ≤ 4.0 s | ≤ 8.0 s | 3 WebP sizes + EXIF strip + pHash |
| AI listing draft (`ai.listing_draft`) | ≤ 3.5 s | ≤ 8.0 s | ≤ 14.0 s | Async `AiJob` polling / push |
| MCP read tools (`search_listings`, `get_listing`, `compare_listings`) | ≤ 120 ms | ≤ 350 ms | ≤ 650 ms | Via `API_INTERNAL_BASE_URL` |
| MCP analysis tools (`estimate_price`, `area_heatmap`, `rank_best_value`) | ≤ 200 ms | ≤ 600 ms | ≤ 1,100 ms | Pre-aggregated `intel.aggregate` tables |

### 9.2 Availability, Reliability & Graceful Degradation

- **Availability targets:** **99.5%** monthly uptime during Phase 1 MVP; **99.9%** monthly uptime from Phase 2 onward (excluding announced maintenance windows ≤ 15 min/month at 02:00–04:00 IST).
- **Recovery targets:** RPO ≤ 5 minutes (Neon point-in-time recovery); RTO ≤ 30 minutes for API/workers/MCP redeploy via Render blueprint (`infra/render.yaml`).
- **Circuit breakers & graceful fallbacks:**
  - If `GEMINI_API_KEY` / AI provider times out (> 5 s) or errors, `POST /v1/search/parse` falls back cleanly to deterministic regex + locality gazetteer parsing; `ai.listing_draft` marks `AiJobStatus.FAILED` cleanly without blocking manual listing creation.
  - If `ROUTING_BASE_URL` (OSRM/Valhalla) is unreachable, map & detail endpoints still succeed with straight-line distance (`metres`) and omit ETA rather than returning `5xx`.
  - If Socket.IO `/rt` is disconnected, chat threads remain readable/sendable over REST and auto-sync missed messages on reconnect.

### 9.3 Client App Startup, Rendering & Size Budgets

- **Cold start to interactive `/explore`:** ≤ **2.0 s** on mid-range Android (e.g., Snapdragon 680 / 4 GB RAM) and ≤ **1.5 s** on iOS (from splash to usable map frame + cached/skeleton pins).
- **Warm resume:** ≤ **500 ms** to interactive state.
- **UI smoothness:** ≥ **60 fps** (frame build + raster time ≤ 16.6 ms p95) during map panning, cluster transitions, bottom carousel swipes, and `/browse` scrolling.
- **Memory ceiling:** Peak resident memory ≤ **250 MB** during heavy map panning + 15-photo gallery scrolling on 4 GB Android devices.
- **Download / Install size:**
  - Android split-ABI APK / Play App Bundle download size: ≤ **25 MB** (MVP), ≤ **32 MB** (Phase 2–3).
  - iOS App Store download size: ≤ **35 MB**.

### 9.4 Battery, Data & Offline Resilience

- **Location power policy:** Foreground-only (`whileInUse`) location access; **zero** background GPS tracking. Single location fix on `/explore` open or user re-centre tap; never continuous high-frequency GPS polling.
- **Network & low-data efficiency:** Card images default to `card` (720 px WebP) and drop to `thumb` (320 px WebP) in Low-Data Mode; average `/explore` pan consumes < 60 KB payload + tile cache.
- **Offline resilience:**
  - Locally caches `GET /v1/modes`, category schemas, last viewed `/explore` viewport pins & cards, user's Watchlist, and active Conversations for offline reading with explicit offline banner.
  - Sell wizard drafts auto-save locally and sync queued edits/photos via `Idempotency-Key` automatically upon reconnection.
  - All mutating endpoints (`POST /v1/listings`, `.../messages`, `.../offers`, `POST /v1/media/upload-url`) honour `Idempotency-Key` (`00 §8`) to prevent duplicate submissions over flaky 4G networks.

### 9.5 Security, Privacy & Regulatory Compliance (DPDP Act & IT Rules India)

- **Transport & storage encryption:** TLS 1.3 enforced on all REST, Socket.IO, MCP, and CDN endpoints; AES-256 at rest on Neon PostgreSQL, Upstash Redis, and Cloudflare R2.
- **Secrets & credentials hygiene:**
  - `OtpChallenge`, `RefreshToken`, and `ApiToken` (PAT / OAuth access tokens) stored exclusively as cryptographic hashes (with server pepper `JWT_REFRESH_PEPPER` where specified), never plaintext.
  - Access JWTs expire in 15 min (`D-20`); refresh token rotation revokes the entire token family immediately on reuse detection.
  - Presigned upload URLs scoped to single object key, exact content-length ceiling, and ≤ 10 min TTL.
- **Location privacy & anti-triangulation:**
  - `APPROXIMATE` listings offset `public_location` deterministically by 250–600 m (`D-26`) seeded per listing ID so repeated requests or moving the query radius cannot triangulate the true coordinate.
  - `media.process` unconditionally strips GPS, camera serial, and personal EXIF metadata before publishing variants (`00 §10`).
- **MCP & AI data protection:**
  - MCP tools and public APIs never return phone numbers, emails, private exact locations, or other users' chat threads (`00 §5.6`).
  - Uploaded images/chat snippets sent to `IntelligenceProvider` use stateless API calls configured for zero third-party model training retention.
- **India DPDP Act (2023) & IT Rules (2021) compliance:**
  - Explicit, plain-language consent captured for phone/Google sign-in, location usage, push alerts, and each MCP `McpScope`.
  - Bilingual privacy notice and published Grievance Officer contact inside `/me/settings` (acknowledgement ≤ 24 h, resolution ≤ 15 days per IT Rules).
  - Self-serve data export (`EP-12`) and verified account erasure (`DELETE /v1/me`) within ≤ 72 h for backups/secondary caches, while preserving legally required fraud/moderation audit hashes anonymised from personal contact identifiers.
  - Content moderation takedown compliance SLA (≤ 24 h / ≤ 72 h statutory windows) tracked via `ModerationAction`.

### 9.6 Scalability Targets

| Metric | Phase 1 (Thiruvananthapuram) | Phase 2 (Kerala Expansion) | Phase 3 (Kochi + Multi-City) |
|---|---|---|---|
| Active listings | 2,000 – 10,000 | 15,000 – 50,000 | 75,000 – 250,000 |
| Monthly Active Users (MAU) | 5,000 – 20,000 | 30,000 – 100,000 | 150,000 – 500,000 |
| Peak concurrent Socket.IO connections | 1,000 | 5,000 | 25,000 |
| Peak REST + Map QPS | 50 req/s | 250 req/s | 1,000 req/s |
| Peak MCP QPS | 10 req/s | 50 req/s | 200 req/s |
| `pgvector` embeddings rows | 10,000 | 50,000 | 250,000 (`HNSW` indexed) |
| BullMQ daily job volume | 25,000 jobs/day | 150,000 jobs/day | 750,000 jobs/day |

---

## 10. Analytics Event Taxonomy

### 10.1 Event Envelope & Privacy Rules

Every analytics event uses `snake_case` naming and attaches a standard envelope:
- **Envelope fields:** `event_name`, `event_version` (`1`), `timestamp_utc` (ISO-8601), `session_id` (UUID), `actor_id` (hashed `userId` or anonymous `deviceInstallId`), `platform` (`android`|`ios`|`mcp`|`admin_web`), `app_version`, `language` (`en`|`ml`), `active_mode` (`00 §4.1`), `district` (`Thiruvananthapuram`|`Ernakulam`|`other`).
- **PII rule:** Raw phone numbers, emails, exact coordinates (`location`), OTP codes, and message body text are **never** sent to analytics pipelines.
- **Destinations:**
  - `PA` = Product Analytics warehouse/tool (PostHog or Amplitude)
  - `PG` = Core PostgreSQL operational counters (`listing_stats_daily`, `mcp_audit_logs`, `moderation_actions`)
  - `MON` = Observability / Error tracking (Sentry + structured API logs)

### 10.2 Auth & Onboarding Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `onboarding_started` | First render of `/onboarding` | `initial_language` | `PA` |
| `onboarding_location_decided` | User grants GPS or selects manual area | `grant_type` (`gps`|`manual`|`default`), `locality_id` | `PA` |
| `onboarding_completed` | User finishes or skips `/onboarding` | `selected_modes[]`, `language`, `duration_sec` | `PA` |
| `auth_otp_requested` | `POST /v1/auth/otp/request` succeeds | `country_code`, `is_resend` | `PA`, `MON` |
| `auth_login_succeeded` | OTP verify or Google sign-in succeeds | `auth_provider` (`PHONE`|`GOOGLE`), `is_new_user`, `entry_route` | `PA`, `PG` |
| `auth_login_failed` | OTP/Google login fails | `auth_provider`, `error_code` (`OTP_INVALID`|`OTP_EXPIRED`|etc.) | `PA`, `MON` |
| `auth_logged_out` | Explicit logout (`POST /v1/auth/logout`) | `platform` | `PA` |

### 10.3 Mode System Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `mode_selector_opened` | Tap on top-bar mode switcher pill | `from_tab`, `current_mode` | `PA` |
| `mode_switched` | User confirms a mode in Mode Selector Sheet | `from_mode`, `to_mode`, `from_tab`, `source` (`top_bar`|`onboarding`|`deep_link`) | `PA` |

### 10.4 Explore / Map Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `explore_map_loaded` | Initial viewport pins/clusters finish rendering | `mode`, `zoom`, `pin_count`, `cluster_count`, `load_ms`, `is_offline_cache` | `PA`, `MON` |
| `explore_area_searched` | Tap *"Search this area"* pill or pan debounce fetch | `mode`, `radius_km`, `zoom`, `result_count` | `PA` |
| `explore_radius_changed` | User selects new radius chip | `mode`, `from_radius_km`, `to_radius_km` | `PA` |
| `explore_travel_mode_changed` | User toggles walk / 2-wheeler / car ETA | `travel_mode` (`walk`|`two_wheeler`|`car`) | `PA` |
| `explore_pin_selected` | Tap on individual pin or cluster | `pin_type` (`listing`|`cluster`), `listing_id`, `category_key`, `price_verdict` | `PA` |
| `explore_carousel_swiped` | Bottom carousel settles on a new card | `listing_id`, `position_index`, `mode` | `PA` |
| `explore_lasso_drawn` | User finishes drawing lasso polygon (P2) | `mode`, `area_sqkm`, `result_count` | `PA` |
| `explore_layer_toggled` | Toggle heatmap, saved areas, or safe-meet layer (P2–P3) | `layer` (`heatmap`|`saved_areas`|`safe_meet`), `enabled` | `PA` |

### 10.5 Search, Browse & Compare Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `search_submitted` | User executes keyword or NL search | `mode`, `search_type` (`keyword`|`nl`|`voice`|`image`), `query_length`, `parsed_chip_count`, `result_count`, `latency_ms` | `PA`, `MON` |
| `search_zero_results` | Query or filter combination returns 0 items | `mode`, `category_key`, `active_filter_count`, `radius_km` | `PA` |
| `browse_facets_applied` | User applies facet filters on `/browse` or `/explore` | `mode`, `category_key`, `facet_keys[]`, `sort`, `result_count` | `PA` |
| `browse_layout_toggled` | Switch grid vs list on `/browse` | `layout` (`grid`|`list`), `mode` | `PA` |
| `compare_item_added` | Item added to Compare tray | `listing_id`, `category_key`, `tray_count` | `PA` |
| `compare_viewed` | `/compare` opens with ≥ 2 listings | `category_key`, `item_count`, `source` (`app`|`deep_link`) | `PA` |

### 10.6 Listing Detail & Q&A Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `listing_viewed` | `/listing/:id` settles & `POST /v1/listings/:id/view` fires | `listing_id`, `mode`, `category_key`, `price_inr`, `price_verdict`, `distance_m`, `source` (`explore`|`browse`|`search`|`alert`|`share`), `is_promoted` | `PA`, `PG` |
| `listing_gallery_opened` | User opens `/listing/:id/gallery` | `listing_id`, `media_count`, `has_in_app_photo` | `PA` |
| `listing_price_why_opened` | User taps *"Why?"* on `PriceVerdict` (P2) | `listing_id`, `price_verdict`, `comparable_count` | `PA` |
| `listing_shared` | User triggers OS share sheet for listing | `listing_id`, `category_key` | `PA` |
| `listing_question_asked` | Buyer submits public Q&A question (P2) | `listing_id`, `category_key` | `PA`, `PG` |
| `listing_question_answered` | Seller or auto-answer replies to Q&A (P2–P3) | `listing_id`, `answered_by` (`seller`|`auto_agent`), `latency_min` | `PA`, `PG` |

### 10.7 Sell Wizard & Media Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `sell_started` | User enters `/sell` wizard (`POST /v1/listings` draft) | `entry_tab`, `mode`, `category_key`, `source` (`manual`|`duplicate`|`ai_draft`) | `PA` |
| `sell_media_uploaded` | Media item completes upload (`POST /v1/media/:id/complete`) | `listing_id`, `media_type` (`IMAGE`|`VIDEO`), `taken_in_app`, `file_kb`, `upload_ms` | `PA`, `MON` |
| `sell_ai_draft_requested` | User invokes `POST /v1/ai/listing-draft` (P2) | `listing_id`, `photo_count`, `language` | `PA` |
| `sell_ai_draft_applied` | AI draft finishes and populates form (P2) | `listing_id`, `ai_job_status`, `predicted_category`, `fields_prefilled_count`, `duration_ms` | `PA` |
| `sell_step_completed` | User advances past a wizard step | `listing_id`, `step_name` (`photos`|`details`|`location`|`price`|`preview`), `elapsed_sec` | `PA` |
| `listing_published` | `POST /v1/listings/:id/publish` transitions to `ACTIVE`/`PENDING_REVIEW` | `listing_id`, `mode`, `category_key`, `listing_type`, `price_inr`, `photo_count`, `location_precision`, `used_ai_draft`, `time_to_publish_sec` | `PA`, `PG` |
| `listing_status_updated` | Seller marks `SOLD`, `RESERVED`, `RENEWED`, or deletes | `listing_id`, `from_status`, `to_status`, `days_active`, `sold_via_sellox` | `PA`, `PG` |

### 10.8 Chat, Offers, Calls & Visits Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `chat_started` | New conversation created (`POST /v1/conversations`) | `conversation_id`, `listing_id`, `category_key`, `mode` | `PA`, `PG` |
| `chat_message_sent` | `POST /v1/conversations/:id/messages` succeeds | `conversation_id`, `message_type` (`TEXT`|`IMAGE`), `sender_role` (`buyer`|`seller`), `used_quick_reply` | `PA` |
| `offer_created` | `POST /v1/conversations/:id/offers` creates offer (P2) | `offer_id`, `listing_id`, `offer_pct_of_ask`, `has_exchange_note` | `PA`, `PG` |
| `offer_responded` | Offer accepted, declined, countered, or withdrawn (P2) | `offer_id`, `action` (`accept`|`decline`|`counter`|`withdraw`), `response_time_min` | `PA`, `PG` |
| `masked_call_initiated` | User initiates masked voice call (P2) | `conversation_id`, `caller_role` (`buyer`|`seller`) | `PA`, `MON` |
| `visit_scheduled` | Visit created (`POST /v1/conversations/:id/visits`) (P3) | `visit_id`, `is_safe_meet_spot`, `lead_hours` | `PA`, `PG` |
| `visit_updated` | Visit confirmed, rescheduled, cancelled, completed, or no-show (P3) | `visit_id`, `to_status` | `PA`, `PG` |
| `deal_review_submitted` | Post-deal rating saved (P3) | `conversation_id`, `rating`, `reviewer_role` | `PA`, `PG` |

### 10.9 Watchlist, Saved Searches & Notifications Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `listing_watched` | Watchlist add/remove (`PUT`/`DELETE /v1/watchlist/:listingId`) | `listing_id`, `action` (`add`|`remove`), `price_inr`, `source` | `PA`, `PG` |
| `saved_search_created` | Saved search persisted (`POST /v1/saved-searches`) | `saved_search_id`, `mode`, `area_type` (`radius`|`polygon`), `alert_frequency` | `PA`, `PG` |
| `notification_opened` | User taps push notification or in-app notification item | `notification_type`, `channel` (`push`|`in_app`), `language` | `PA` |

### 10.10 MCP, Connect-your-AI, Assistant & Agent Actions Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `mcp_token_created` | User creates PAT on `/me/ai` | `scopes[]`, `token_kind` (`PAT`) | `PA`, `PG` |
| `mcp_oauth_authorized` | User completes OAuth 2.1 consent (P2) | `client_id`, `scopes[]` | `PA`, `PG` |
| `mcp_tool_called` | Every MCP tool execution | `tool_name`, `auth_kind` (`anonymous`|`PAT`|`OAUTH_ACCESS`), `status` (`ok`|`error`|`approval_required`), `duration_ms`, `result_count` | `PG`, `MON`, `PA` |
| `assistant_message_sent` | User sends prompt in in-app assistant (P2) | `surface` (`explore`|`browse`|`listing_detail`), `mode`, `language`, `tools_invoked_count` | `PA` |
| `agent_action_created` | Approval-gated MCP tool creates `PENDING` action (P2) | `action_id`, `kind`, `client_id`, `via_elicitation` | `PA`, `PG` |
| `agent_action_resolved` | User approves, rejects, or action expires (P2) | `action_id`, `kind`, `resolution` (`APPROVED`|`EDITED_APPROVED`|`REJECTED`|`EXPIRED`), `decision_latency_sec` | `PA`, `PG` |

### 10.11 Boost & Monetisation Events (Phase 2+)

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `boost_checkout_started` | Seller taps Pay for `BOOST_3D` / `BOOST_7D` / `TOP_7D` | `listing_id`, `boost_plan`, `amount_inr` | `PA` |
| `boost_activated` | `POST /v1/payments/webhook` activates boost | `listing_id`, `boost_plan`, `amount_inr`, `payment_provider` | `PA`, `PG` |
| `promoted_listing_impressed` | Promoted card visible in viewport/feed | `listing_id`, `boost_plan`, `surface` (`explore`|`browse`) | `PA` |

### 10.12 Trust, Safety & Moderation Events

| Event name | Trigger | Key properties | Destination |
|---|---|---|---|
| `report_submitted` | `POST /v1/reports` succeeds | `target_type`, `reason`, `mode` | `PA`, `PG` |
| `user_blocked` | `POST /v1/users/:id/block` succeeds | `context` (`listing`|`chat`|`profile`) | `PA`, `PG` |
| `risk_signal_triggered` | `listing.risk_scan` or `chat.risk_scan` logs signal (P2) | `signal_type`, `risk_level`, `target_type` | `MON`, `PG` |
| `chat_warning_shown` | Scam warning card displayed in conversation (P2) | `signal_type`, `conversation_id` | `PA`, `PG` |
| `moderation_action_taken` | Moderator executes `ModerationActionType` | `action_type`, `target_type`, `report_age_min` | `PG`, `MON` |

---

## 11. KPIs & Success Metrics

### 11.1 North Star Metric

**Weekly Qualified Local Deal Milestones (WQLDM):** Count of unique active listings per week that either (a) transition to `SOLD` via Sell-Ox or (b) achieve an active two-way buyer–seller deal conversation (≥ 3 exchanged messages, accepted offer, or scheduled visit).  
*Why:* Measures true local marketplace liquidity and successful matching—not vanity page views or spam clicks.

### 11.2 Scorecard & Phase 1–3 Numerical Targets

All goals `G-1`..`G-7` from [§2.1](#21-product-goals) map directly to tracked metrics below:

| Category | Metric (linked Goal) | Formula / Definition | Phase 1 Target (TVM) | Phase 2 Target (AI & Trust) | Phase 3 Target (TVM + Kochi) |
|---|---|---|---|---|---|
| **Acquisition** | Monthly Active Users (MAU) | Unique app users opening ≥ 1 session in 30 d | 10,000 | 50,000 | 200,000 |
| **Acquisition** | Sign-up completion rate | `auth_login_succeeded` / `/login` starts | ≥ 75% | ≥ 80% | ≥ 82% |
| **Acquisition** | Malayalam (`ml`) session share (`G-7`) | % sessions with `language = ml` | ≥ 25% | ≥ 30% | ≥ 35% |
| **Acquisition** | `ml` task-completion parity (`G-7`) | (`ml` publish/chat completion) / (`en` completion) | ≥ 0.90 | ≥ 0.95 | ≥ 0.98 |
| **Activation** | Map → listing open rate (`G-1`) | % `/explore` sessions firing `listing_viewed` | ≥ 55% | ≥ 62% | ≥ 65% |
| **Activation** | Time-to-first-relevant-listing (`G-1`) | Median sec from `explore_map_loaded` to first `listing_viewed` | ≤ 45 s | ≤ 30 s | ≤ 25 s |
| **Activation** | Median time `sell_started` → `listing_published` (`G-2`) | Median elapsed seconds from draft creation to publish | **< 180 s** (3 min) | **< 90 s** (with AI) | **< 75 s** |
| **Activation** | AI listing draft adoption | % published listings using `sell_ai_draft_applied` | N/A | ≥ 55% | ≥ 70% |
| **Activation** | Rich photo completeness | % active listings with ≥ 5 `READY` photos | ≥ 50% | ≥ 65% | ≥ 75% |
| **Liquidity** | Active listings (`G-3`) | Count of `ACTIVE` listings at phase milestone | ≥ 2,500 (TVM) | ≥ 15,000 | ≥ 75,000 |
| **Liquidity** | Chats per listing in 48 h (`G-3`) | Avg `chat_started` within 48 h of `listing_published` | ≥ 1.2 | ≥ 1.8 | ≥ 2.4 |
| **Liquidity** | Listings marked `SOLD` (`G-3`) | % published listings reaching `SOLD` within 30 d | ≥ 25% | ≥ 35% | ≥ 42% |
| **Liquidity** | Median days-to-sell | Median days from `ACTIVE` publish to `SOLD` | ≤ 14 d | ≤ 10 d | ≤ 8 d |
| **Retention** | Buyer & Seller D7 / D30 retention | % cohort returning Day 7 / Day 30 | 30% / 15% | 38% / 20% | 42% / 24% |
| **Retention** | Saved-search alert CTR | % `NEW_MATCH` / `PRICE_DROP` notifications opened | ≥ 22% | ≥ 30% | ≥ 34% |
| **Safety** | Reports per 1,000 listings (`G-4`) | (`report_submitted` on listings / active listings) × 1,000 | ≤ 12 / 1,000 | ≤ 6 / 1,000 | ≤ 4 / 1,000 |
| **Safety** | Confirmed scam rate (`G-4`) | % active listings actioned as `SCAM` by moderation | ≤ 0.3% | ≤ 0.1% | ≤ 0.05% |
| **Safety** | Report-to-decision SLA | Median hours from `Report` created to `ACTIONED`/`DISMISSED` | ≤ 12 h | ≤ 6 h | **< 4 h** (P-6 target) |
| **Safety** | Duplicate-photo catch rate | % known duplicate test/scam photos caught by `pHash` | N/A | ≥ 90% | ≥ 95% |
| **Intelligence** | `PriceVerdict` coverage (`G-5`) | % active non-`free` listings with `PriceVerdict != UNKNOWN` | N/A | ≥ 70% | ≥ 85% |
| **Intelligence** | Fair-price accuracy (MAPE) | Median abs % error between P50 estimate and final `SOLD`/agreed price | N/A | ≤ 15% | ≤ 12% |
| **Intelligence** | NL search parse success | % `POST /v1/search/parse` yielding valid schema filters without user error | ≥ 70% (rule) | ≥ 88% (LLM) | ≥ 92% |
| **MCP** | PATs & OAuth clients created (`G-6`) | Cumulative users with ≥ 1 active `ApiToken` | ≥ 200 | ≥ 1,500 | ≥ 6,000 |
| **MCP** | Weekly Active MCP Users (`G-6`) | Unique authenticated users making ≥ 1 MCP tool call/week | ≥ 75 | ≥ 500 | ≥ 2,500 |
| **MCP** | MCP tool success rate (`G-6`) | % `mcp_tool_called` without `5xx`/unhandled error (P-5 goal) | **≥ 98%** | **≥ 99%** | **≥ 99.5%** |
| **MCP** | Agent Action approval rate | % resolved `AgentAction` records `APPROVED` vs `REJECTED` | N/A | ≥ 75% | ≥ 82% |

---

## 12. Prohibited Items Policy & Content Rules

Sell-Ox enforces strict safety and legality rules grounded in Indian central legislation and Kerala state statutes. Policy violations are blocked pre-publish when detected by `listing.risk_scan` or removed post-publish by Trust & Safety (`EP-18`).

### 12.1 Zero-Tolerance Prohibited Categories (Immediate Rejection / Ban)

| Category | Scope & examples | Primary legal basis (India / Kerala) |
|---|---|---|
| **Weapons, ammunition & explosives** | Firearms, airguns requiring license, ammunition, fireworks/explosives, brass knuckles, switchblades, tasers | Arms Act, 1959; Explosives Act, 1884 |
| **Narcotics, alcohol & vaping** | Cannabis, narcotics, psychotropic substances, illicit liquor, toddy/IMFL resales, e-cigarettes, vapes, nicotine pouches | NDPS Act, 1985; PECA, 2019; Kerala Abkari Act |
| **Protected wildlife & forest produce** | Native Indian birds (parakeets, munias, owls), star tortoises, snakes, ivory, antlers, coral, raw sandalwood/rosewood/teak logs without forest transit pass | Wildlife (Protection) Act, 1972; Kerala Forest Act, 1961 |
| **Prescription medicines & controlled medical gear** | Schedule H/H1/X drugs, antibiotics, steroids, MTP kits, blood/plasma/organs, unlicensed clinical diagnostics | Drugs and Cosmetics Act, 1940 |
| **Stolen goods, counterfeit IDs & telecom spoofing** | Stolen phones/bikes, iCloud/FRP/MDM-locked devices, fake Aadhaar/PAN/RC/certificates, pre-activated SIMs, GSM jammers, skimmers | Bharatiya Nyaya Sanhita (BNS); Indian Telegraph / Telecom Act |
| **Counterfeit & pirated goods** | "First copy" / "master copy" watches, shoes, phones, pirated software/PDF textbooks, cracked accounts/OTT credentials | Trade Marks Act, 1999; Copyright Act, 1957 |
| **Adult, exploitative & obscene content** | Sexually explicit material, escort/adult services, non-consensual imagery | Information Technology Act, 2000 (§67/67A/67B) |
| **Hazardous materials & banned agro-chemicals** | Banned pesticides, industrial acids, toxic solvents, fireworks raw chemicals | Insecticides Act, 1968; Environment Protection Act |
| **Financial scams & deceptive schemes** | Ponzi/MLM schemes, fake loan/job offers, advance-fee schemes, black-market currency/crypto cashouts | Prize Chits & Money Circulation Schemes Act; RBI norms |

### 12.2 Restricted & Mode-Specific Compliance Rules

| Mode / Area | Mandatory compliance rule |
|---|---|
| **`real_estate`** | • Projects covered under RERA must disclose `rera_id` (Kerala RERA) or carry an unverified-project disclosure.<br>• Land titles must not knowingly misrepresent Paddy/Wetland (`Nilam`), Forest, or CRZ restrictions (Kerala Conservation of Paddy Land and Wetland Act, 2008).<br>• Rental listings use only canonical `tenant_preference` (`family` / `bachelors` / `any`); discriminatory caste, religion, or community exclusions in title/description are rejected. |
| **`motors`** | • Seller must hold lawful ownership or dealer authorization and disclose accurate `km_driven` and `owners`; odometer-rollback ads are banned.<br>• Vehicles with altered chassis/engine numbers, total-loss flood salvage sold as undamaged, or "customs/army seized urgent sale" pitches are rejected. |
| **`gadgets`** | • No Activation-locked / blacklisted IMEI devices; sellers must accurately state `condition` (`FOR_PARTS` for non-booting devices) and `bill_available`. |
| **`pets` (Phase 3)** | • Strictly limited to non-protected domesticated species permitted under the Prevention of Cruelty to Animals Act & Pet Shop Rules, 2018.<br>• Puppies/kittens must be **≥ 8 weeks old** (weaned); prohibited fighting breeds and wild/exotic CITES-restricted birds/reptiles are auto-blocked; every live-pet listing undergoes `PENDING_REVIEW` check. |
| **`free` (Phase 3) & `GIVEAWAY`** | • `priceInr` must be `0`; bait listings asking for money inside description/chat ("₹1 listing — DM for ₹25,000 price") are removed under `MISLEADING`. |
| **Listing Content & Media** | • Real photos of the actual item only (except developer floorplans in `real_estate` clearly marked); no stock photos downloaded from e-commerce sites, no overlaid phone numbers, UPI IDs, QR codes, or external URLs in photos/titles.<br>• No keyword stuffing or duplicate listings across localities (`RELIST_SPAM`). |

### 12.3 Enforcement Tiers & Appeals

| Tier | Trigger | Automated / Moderator action | User impact & appeal |
|---|---|---|---|
| **Tier 1 — Nudge / Fix** | Minor quality issues (wrong category, placeholder `₹1` price, missing disclosure) | Hold in `PENDING_REVIEW` or prompt edit via `LISTING_REJECTED` with clear fix steps | Seller edits and resubmits immediately |
| **Tier 2 — Content Removal + Warning** | Repeated spam, counterfeit/misleading claim, bait pricing, off-platform link spam | `REMOVE` / `REJECT` + `WARN_USER` logged in `ModerationAction`; `RiskSignal` recorded | Warning count increments; seller can appeal via Grievance/Support ticket within 7 days |
| **Tier 3 — Temporary Suspension (7–30 days)** | ≥ 3 Tier 2 strikes in 60 days, mass messaging, abusive harassment, odometer/condition fraud | `SUSPEND_USER`; all `ACTIVE` listings hidden, PAT/OAuth tokens suspended, active chats frozen | Appeals reviewed by senior moderator within 72 h |
| **Tier 4 — Permanent Ban & Escalation** | Confirmed advance-payment/QR scam, illegal wildlife/weapons/drugs, CSAM/exploitation | Permanent `SUSPEND_USER` / `UserStatus`, phone/device blocklist, all `ApiToken`/`McpClient` revoked, evidence preserved for law enforcement per IT Rules 2021 | Only reversible by `ADMIN` after verified mistaken-identity audit |

---

## 13. Release Criteria per Phase

Each phase requires passing **every** quantitative and qualitative Go/No-Go gate before release sign-off by Product, Engineering, QA, and Trust & Safety.

### 13.1 Phase 0 — Foundations Gate
- **Quantitative:**
  - Monorepo (`app/`, `api/`, `workers/`, `mcp/`, `packages/*`) builds cleanly in CI with 0 lint/type errors (`tsc --noEmit`, `flutter analyze`).
  - Database migrations apply cleanly to fresh Neon PostgreSQL 16 + PostGIS + `pgvector` + `pg_trgm` + `unaccent` + `citext`.
  - Seed dataset loads **≥ 300 realistic Kerala listings** spanning all **36 MVP leaf categories** across Thiruvananthapuram (Kazhakkoottam / Technopark focus) with valid `public_location` fuzzing and real-estate `boundary` polygons.
  - Auth endpoints (`otp/request`, `otp/verify`, `google`, `refresh`, `logout`) pass 100% integration tests including refresh-token reuse revocation.
- **Qualitative:**
  - App boots cleanly on Android and iOS physical test devices, switches between all 6 MVP modes with correct theme colors (`00 §4.1`), and renders server-supplied category schemas in both `en` and `ml`.

### 13.2 Phase 1 — MVP Launch Gate (Thiruvananthapuram)
- **Quantitative:**
  - **100% of P0 user stories (`EP-01`..`EP-21`)** verified passing against automated & manual acceptance tests (`12_TESTING_QA_STRATEGY.md`).
  - **0 open P0/S1 bugs** and **0 PII/privacy defects** (automated audit confirms `location` private coordinates and user phone/email never leak in `/v1/map/listings`, `/v1/search`, `/v1/listings/:id`, or MCP responses).
  - Pre-launch seeded + beta supply reaches **≥ 500 active listings** in Thiruvananthapuram district (≥ 50 per concrete MVP mode).
  - Crash-free user sessions **≥ 99.5%** in closed beta; cold start ≤ 2.0 s on mid-range Android; all Phase 1 p95 latency SLAs (`01 §9.1`) passed under 2× target load test.
  - All **7 Phase 1 MCP read tools** pass end-to-end verification in Claude Desktop, Gemini CLI, and `packages/mcp-stdio` with ≥ 98% tool success rate and anonymous rate limits enforced.
- **Qualitative:**
  - Full `en` and `ml` linguistic review completed with 0 untranslated UI keys or broken Indian rupee/IST formatting.
  - Accessibility smoke pass (TalkBack/VoiceOver labels, 48 dp touch targets, contrast) signed off.
  - Minimal internal moderation workflow (`US-18.02`) live and validated by Trust & Safety (`P-6`).
  - Privacy Policy, Terms of Use, Prohibited Items Policy (`01 §12`), and Grievance Officer details live in-app and approved for Play Store / App Store review.

### 13.3 Phase 2 — AI & Trust Gate
- **Quantitative:**
  - **100% of P1 stories** verified passing.
  - `ai.listing_draft` p95 job latency ≤ 8.0 s and manual edit-before-publish rate demonstrates usability (field acceptance ≥ 70% on core attributes in QA benchmark).
  - `PriceVerdict` model yields non-`UNKNOWN` coverage on **≥ 70%** of eligible listings in dense MVP segments with backtested MAPE ≤ 15%.
  - `listing.risk_scan` (`pHash` duplicate-photo precision/recall ≥ 90% on synthetic scam suite) and `chat.risk_scan` (scam QR/advance-payment detection recall ≥ 90% in `en`/`ml`/Manglish with false-positive rate < 3%) verified.
  - **100% of approval-gated MCP write tools** verified to block unapproved execution and transition cleanly through `AgentAction` (`PENDING` -> `APPROVED` -> `EXECUTED` / `REJECTED` / `EXPIRED`).
  - Payment gateway webhook idempotency and signature verification pass fault-injection tests; Promoted cap (≤ 2 per viewport/page) enforced.
- **Qualitative:**
  - OAuth 2.1 + PKCE + DCR security review passed; external MCP connector test completed with ChatGPT / Claude connectors.

### 13.4 Phase 3 — Deals & Scale Gate (Kochi Expansion)
- **Quantitative:**
  - Next.js Admin Console (`admin/`) live with RBAC, duplicate-photo cluster review, live schema editor, and MCP governance; median report-to-decision SLA **< 4 h** achieved in staging/ops drills.
  - Kochi (`Ernakulam`) locality gazetteer loaded and **≥ 500 pre-seeded/beta listings** + vetted `SafeMeetSpot` locations ready prior to Kochi public push.
  - Performance load test passes all p95 SLAs (`01 §9.1`) at **5× Phase 2 traffic** (~250,000 indexed embeddings/listings simulated).
  - All Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) pass schema validation and `pets` wildlife policy test suite with 100% block accuracy on prohibited test listings.
- **Qualitative:**
  - Third-party `GOVT_ID` KYC data-handling & DPDP compliance audit signed off.

### 13.5 Phase 4 — Platform Gate
- **Quantitative:**
  - Web application achieves Lighthouse Performance ≥ 85 and Accessibility ≥ 95 across discovery and listing detail flows.
  - Public REST API & developer documentation published with sandbox credentials and automated contract regression suite.
- **Qualitative:**
  - Legal & RBI/payment-compliance sign-off completed prior to activating any token/reservation payment flows (`D-17`), plus signed SLAs with any logistics/inspection partners.

---

## 14. Assumptions

1. **Smartphone & Connectivity Profile:** Launch users in Thiruvananthapuram and Kochi primarily use mid-range Android devices (4 GB+ RAM, Android 11+) on variable 4G/5G networks; aggressive WebP resizing (`thumb`/`card`/`full`) and offline viewport/draft caching are essential for daily retention.
2. **Two-Sided Seeding Viability:** Starting hyper-focused in the Kazhakkoottam / Technopark corridor (`8.5581° N, 76.8816° E`) allows achieving dense local liquidity (high buyer-to-seller proximity) faster than launching across all of Kerala simultaneously.
3. **AI Provider Economics & Accuracy:** Hosted multimodal LLM, vision, and `768`-dimension embedding APIs (`GEMINI_API_KEY` via `IntelligenceProvider`, `D-15`) remain cost-effective (< ₹0.50 average per AI listing draft) and sufficiently accurate on Indian products, Malayalam script, and Manglish phrasing.
4. **Separate Identity Acceptance:** Users accept a fresh Sell-Ox identity (`D-01`) via fast 6-digit Phone OTP or Google Sign-In without requiring Teritory account migration in v1.
5. **External Map & Routing Availability:** A compliant commercial or self-hosted tile provider (`MAP_TILE_URL`) and OSRM/Valhalla (`ROUTING_BASE_URL`) can be provisioned cleanly within MVP/Phase 2 infrastructure budgets (`D-16`).
6. **MCP Ecosystem Adoption:** AI power users and early adopters actively use MCP-enabled clients (Claude, Gemini CLI, ChatGPT, Cursor, VS Code) and value copyable PAT configs in Phase 1 while OAuth 2.1 + PKCE arrives in Phase 2 (`D-13`).

---

## 15. Dependencies

| Dependency | Type | Phase needed | Impact if delayed / unavailable |
|---|---|---|---|
| **Neon PostgreSQL 16** (PostGIS, `pgvector`, `pg_trgm`, `unaccent`, `citext`) | Infrastructure (`D-05`) | Phase 0 | Core DB, geo queries, and semantic search blocked |
| **Upstash Redis + BullMQ** | Infrastructure (`D-06`) | Phase 0–1 | Rate limits, OTP throttling, media/alerts/expiry workers blocked |
| **Cloudflare R2 + CDN** (MinIO locally) | Infrastructure (`D-07`) | Phase 1 | Photo uploads and media delivery blocked |
| **Render Hosting** (`api`, `workers`, `mcp`, `admin`) | Infrastructure (`D-28`) | Phase 0–3 | Staging/production API and MCP deployment delayed |
| **OTP SMS Gateway** (`MSG91` / `Twilio` + DLT registration in India) | Third-party (`00 §13`) | Phase 1 | Real user sign-up via Phone OTP blocked in India without DLT template approval |
| **Google OAuth Client IDs** | Third-party (`00 §13`) | Phase 0–1 | Google Sign-In disabled until configured |
| **Map Tiles & Routing** (MapTiler/Stadia + OSRM/Valhalla) | Third-party / Infra (`D-16`) | Phase 1 | Production `/explore` map tiles & travel ETAs blocked (public OSM servers prohibited in prod) |
| **FCM / APNs** | Third-party (`00 §13`) | Phase 1 | Push alerts (`NEW_MATCH`, chat, approvals) degraded to in-app only |
| **Gemini API** (behind `IntelligenceProvider`) | Third-party (`D-15`) | Phase 1 (basic NL fallback) / Phase 2 (core AI) | Phase 2 AI drafts, image embeddings, and LLM NL parse degrade to manual/rule fallbacks |
| **Payment Gateway** (`PAYMENT_PROVIDER`) | Third-party (`D-17`) | Phase 2 | Boost checkouts and Pro plan upgrades cannot monetize |
| **Masked Call Provider** (`MASKED_CALL_PROVIDER`) | Third-party (`00 §13`) | Phase 2 | Voice calls unavailable without revealing numbers |
| **Compliant KYC Provider** (`GOVT_ID`) | Third-party | Phase 3 | Government ID verification badge (`US-12.03`) deferred |
| **Apple App Store & Google Play Store Review** | Distribution | Phase 1 | Public mobile launch delayed if store compliance/policies flagged |
| **Legal & DPDP Counsel Review** | Compliance | Phase 1 (policies) / Phase 4 (payments) | Terms, DPDP erasure workflows, or Phase 4 protected payments blocked |

---

## 16. Risks & Mitigations

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| **R-01** | **Cold-start liquidity gap** in Kazhakkoottam — buyers open `/explore` and see an empty map | High | Critical | Seed ≥ 500 curated local listings before launch; partner with 15–20 local used-bike/gadget/property dealers (`P-4`); auto-adapt default radius if local density is sparse (`01 §8`). |
| **R-02** | **Advance-payment / UPI QR scams** migrating from OLX onto Sell-Ox | High | Critical | Strict Phone OTP + new-account rate limits (`3` listings/24h, `20` chats/day); Phase 2 `chat.risk_scan` detecting advance/QR/OTP/off-platform links with in-chat warnings; `pHash` duplicate-photo blocking; fast moderation SLA. |
| **R-03** | **Exact home address triangulation** from `APPROXIMATE` pins | Medium | High | Deterministic per-listing `public_location` fuzzing (250–600 m, `D-26`) independent of viewer location; unconditional EXIF GPS stripping in `media.process`; plot boundary polygons suppressed when `APPROXIMATE`. |
| **R-04** | **MCP scraping & bulk data harvesting** | Medium | High | Strict anonymous rate limits (`30` calls/hr, export disabled), PAT/OAuth daily quotas (`00 §14`), capped `export_results`, `McpAuditLog` anomaly alerting, and one-tap client/token revocation (`EP-19`). |
| **R-05** | **AI pricing hallucinations or unverified write actions** eroding trust | Medium | High | `PriceVerdict` defaults to `UNKNOWN` below minimum comparable count (`< 5`), always shows comparable count & range; human-in-the-loop `AgentAction` Inbox mandatory for all public/external AI writes (`D-14`). |
| **R-06** | **India DLT SMS template delays or OTP delivery failures** | Medium | High | Initiate TRAI DLT registration early in Phase 0; support Google Sign-In as secondary provider (`D-01`) and configure fallback OTP vendor (`MSG91` / `Twilio`). |
| **R-07** | **Malayalam / Manglish search & AI quality gaps** | Medium | Medium | Curate Kerala-specific bilingual synonym & Manglish gazetteer (`Localities` aliases + domain words like `veedu`, `vandi`, `cent`); track `ml` task-completion parity (`G-7`) weekly. |
| **R-08** | **Legal exposure from prohibited goods** (wildlife, weapons, RERA non-disclosure, defective goods) | Low–Med | High | Pre-publish keyword/vision screening (`01 §12`), mandatory `PENDING_REVIEW` on `pets` & flagged listings, seller disclaimers, and documented IT Rules 2021 takedown workflow. |
| **R-09** | **LLM / Vision API cost or latency spikes** | Medium | Medium | Cache repeated `NL_QUERY_PARSE` patterns in Redis, run deterministic regex/gazetteer fast path first, batch/async `listing.embed`, and enforce per-user AI draft daily guardrails. |

---

## 17. Open Questions

All architectural baseline questions from [INITIAL_PLAN §17](./INITIAL_PLAN.md#17-open-questions--decisions-needed) were resolved as defaults `D-01`..`D-28` in [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md). The remaining product, commercial, and operational questions below require confirmation by their target phase:

| # | Question | Target phase | Owner |
|---|---|---|---|
| **OQ-1** | Confirm final production brand domain (`sellox.app` vs alternative) and mobile store bundle IDs (`app.sellox.android` / `app.sellox.ios`) marked "to be confirmed" in `00 §1 (D-18)` and `00 §12`. | Phase 0 / 1 | Product Owner |
| **OQ-2** | Select production map tile vendor (MapTiler / Stadia / self-hosted vector tiles) and routing instance hosting (`OSRM` vs `Valhalla`, `D-16`). | Phase 1 | Architect / DevOps |
| **OQ-3** | Define exact Boost plan prices in INR (`BOOST_3D`, `BOOST_7D`, `TOP_7D`), Pro Seller / Pro MCP subscription pricing, and payment gateway vendor (`Razorpay` vs `Cashfree`). | Phase 2 | Product Owner / Finance |
| **OQ-4** | Select `MASKED_CALL_PROVIDER` (e.g. Exotel / Knowlarity / Twilio India) and confirm per-minute call caps per conversation. | Phase 2 | Product / Engineering |
| **OQ-5** | Confirm exact retention duration (days) for deleted-account audit logs, `McpAuditLog`, and chat transcripts under India DPDP Act counsel review. | Phase 1 (policy) / Phase 2 | Legal / Product |
| **OQ-6** | Confirm whether Onway SSO linking between Teritory and Sell-Ox (`D-01`) should be targeted for Phase 3 or deferred to Phase 4. | Phase 3 | Product Owner |
| **OQ-7** | Determine regulatory feasibility (RBI Payment Aggregator / nodal escrow requirements) for Phase 4 protected reservation / token payments (`D-17`). | Phase 4 | Legal / Product |

---

## 18. Proposed Contract Changes

Per [00 §15 Amendment Process](./00_FOUNDATION_DECISIONS.md#15-amendment-process), every contract addition or clarification required by this PRD beyond `00_FOUNDATION_DECISIONS.md` v1.0 is explicitly listed below for Architect review rather than silently assumed:

| ID | Affected section in `00` | Proposed change / addition | Rationale in this PRD |
|---|---|---|---|
| **PCC-01** | `00 §7` (Admin routes) | Clarify that minimal internal moderation API endpoints (`GET /v1/admin/moderation/queue`, `POST /v1/admin/moderation/actions`, `GET /v1/admin/reports`) are active in **Phase 1** (API-only / internal CLI for `MODERATOR`/`ADMIN`), while the full Next.js Admin Console web UI remains **Phase 3** (`D-10`). | `01 §2.2 (item 9)` and `US-18.02` require Phase 1 moderation capability without waiting for the Phase 3 web console. |
| **PCC-02** | `00 §7` (Me / Verification / Blocks) | Add routes:<br>• `GET /v1/me/verifications`, `POST /v1/me/verifications`, `POST /v1/me/verifications/:id/confirm`<br>• `GET /v1/me/blocks`<br>• `POST /v1/me/export` (and `GET /v1/me/export/:jobId` or sync stream) | Supports existing `Verification` (`PHONE`, `EMAIL`, `GOVT_ID`) and `Block` entities (`00 §5`, `00 §6`), Flutter route `/me/verification` (`00 §12`), and DPDP export (`US-12.01`, `US-12.02`, `US-12.03`). |
| **PCC-03** | `00 §4.3` & `00 §5` (Listing rules) | Formalize validation rules for first-class `Listing` fields:<br>• `priceInr = 0` mandatory when `listingType = GIVEAWAY`; `priceInr > 0` when `SALE` or `RENT`<br>• `listingType = RENT` limited to `real_estate` categories in MVP (`01 §2.2`)<br>• `condition` required on non-`real_estate` categories and `null` on `real_estate` | Ensures `api`, `app`, and `mcp` enforce identical rules (`US-07.01`, `01 §8.2`). |
| **PCC-04** | `00 §4.2` & `00 §4.3` (Phase 3 schemas) | Add canonical category keys and JSONB attribute keys for Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) as catalogued in [§8.3](#83-phase-3-modes-matrix) (`[PROPOSED P3]`) before Phase 3 execution begins. | `00 §4.1` already defines the 5 Phase 3 mode keys, but `00 §4.2–§4.3` cover MVP modes only. |
| **PCC-05** | `00 §7` & `00 §11` (Phase 2–3 extensions) | Add:<br>• `GET /v1/me/boosts` (Phase 2 active/past boost receipts)<br>• `PATCH /v1/me/mcp-clients/:id` for per-client agent approval policies (Phase 3, `US-14.06`)<br>• `POST /v1/listings/batch-draft` + optional batch array on MCP `create_listing_draft` (Phase 3, `US-07.06`)<br>• `send_message` MCP tool (Phase 3, matching existing `AgentActionKind.SEND_MESSAGE` in `00 §5`) | Aligns Phase 2–3 roadmap commitments (`01 §5`) with concrete API/MCP identifiers. |
| **PCC-06** | `00 §16` (new appendix / `packages/contracts`) | Adopt the canonical analytics event names in [§10](#10-analytics-event-taxonomy) (including `sell_started` and `listing_published` referenced in `01 §2.1`) into `packages/contracts` as shared telemetry constants. | Prevents event-name drift across `app`, `api`, `mcp`, and `admin`. |

