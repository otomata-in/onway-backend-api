# Sell-Ox — Initial Product & Technical Plan

> **Status:** Draft v0.1 — for review
> **Date:** December 13, 2026
> **Project root:** `onway-api/sell-ox/`
> **Lineage:** Spun out of the *Teritory Real Estate* mode (map-first property discovery) and generalised into a multi-category, AI-native marketplace.

**One-line pitch:** *Sell-Ox is a map-first, hyperlocal buy-and-sell marketplace that you can also use from any AI assistant (Claude, Gemini, ChatGPT and others) through a first-class MCP server.*

---

## Table of Contents

1. [Vision & Core Idea](#1-vision--core-idea)
2. [Product Pillars](#2-product-pillars)
3. [Where Classifieds Apps Fall Short (OLX Gap Analysis)](#3-where-classifieds-apps-fall-short-olx-gap-analysis)
4. [Category Modes (Top-Bar Switching)](#4-category-modes-top-bar-switching)
5. [The MCP Platform (Core Differentiator)](#5-the-mcp-platform-core-differentiator)
6. [Information Architecture & Navigation](#6-information-architecture--navigation)
7. [Page-wise Features & Functionality](#7-page-wise-features--functionality)
8. [Intelligent UI Improvement Plan](#8-intelligent-ui-improvement-plan)
9. [Trust, Safety & Privacy](#9-trust-safety--privacy)
10. [Intelligence Layer (Pricing, Search, Fraud)](#10-intelligence-layer-pricing-search-fraud)
11. [Technical Architecture](#11-technical-architecture)
12. [Data Model Overview](#12-data-model-overview)
13. [What We Reuse from Teritory](#13-what-we-reuse-from-teritory)
14. [Monetisation](#14-monetisation)
15. [Phased Roadmap](#15-phased-roadmap)
16. [Success Metrics](#16-success-metrics)
17. [Open Questions & Decisions Needed](#17-open-questions--decisions-needed)

---

## 1. Vision & Core Idea

Classifieds apps today are long, ad-cluttered feeds. Buyers scroll, guess at fair prices, call strangers, and hope the listing is real. Sellers type everything by hand and answer the same five questions all day.

Sell-Ox changes three things:

1. **The map is the home page.** You open the app and see what's for sale *around you* — houses with their plot boundaries drawn, bikes two streets away, a fridge being sold in your apartment block. Same idea as the Teritory Real Estate map, extended to every category.
2. **One app, many modes.** A top-bar switcher (like Teritory's Explorer → Real Estate → Med switcher) changes the whole app — theme, map pins, filters, listing form, and detail page — between Real Estate, Motors, Mobiles & Gadgets, Home Appliances, Furniture and more.
3. **Your AI can use it.** Sell-Ox ships an official **MCP (Model Context Protocol) server**. Users connect it to Claude, Gemini, ChatGPT, Cursor or any MCP-capable client and can ask things like:
   - *"Find me the 5 best-value used Activa scooters within 8 km, 2020 or newer, under ₹55,000, and explain why."*
   - *"Analyse plot prices per cent in Kazhakkoottam over the last 90 days."*
   - *"Here are photos of my laptop — draft a listing and suggest a price."*
   - *"Export all 2BHK flats near Technopark under ₹60L to a table so I can compare them."*

The marketplace becomes something people *and their agents* can search, analyse, and act on — safely, with the user approving anything that changes data or contacts another person.

### Who it's for

| User | Primary job-to-be-done |
|---|---|
| **Casual buyer** | "Show me what's nearby, is the price fair, and is the seller real?" |
| **Serious buyer / researcher** | "Compare many listings, track prices, get alerts — ideally through my AI assistant." |
| **Casual seller** | "List in under a minute from photos, get real buyers, not spam calls." |
| **Power seller / dealer / agent** | "Manage inventory, answer leads fast, see analytics, bulk-list through an API/agent." |
| **Developers & AI power users** | "Use Sell-Ox as a data and action source inside my AI workflows." |

---

## 2. Product Pillars

```mermaid
flowchart LR
    P1["Map-First Discovery"] --> CORE["Sell-Ox"]
    P2["Category Modes"] --> CORE
    P3["MCP / AI-Native"] --> CORE
    P4["Trust & Safety"] --> CORE
    P5["Market Intelligence"] --> CORE
    P6["Effortless Selling"] --> CORE
```

| Pillar | What it means in practice |
|---|---|
| **Map-first discovery** | Landing screen is a live map with price pins, plot boundaries, clustering, "search this area", draw-to-search and a synced bottom carousel. |
| **Category modes** | Top-bar mode switch reshapes theme, pins, filters, forms, and detail pages per category. |
| **MCP / AI-native** | A documented MCP server with read, analyse and (approval-gated) write tools; an in-app assistant built on the same tools. |
| **Trust & safety** | Verified sellers, masked phone numbers, scam-pattern detection in chat, duplicate/stolen-photo detection, location privacy. |
| **Market intelligence** | Fair-price bands, price history, days-on-market, area heatmaps, comparables — visible to users and available via MCP. |
| **Effortless selling** | Photo → AI-drafted listing (category, title, attributes, price suggestion), quality checks, one-tap renew/mark-sold. |

---

## 3. Where Classifieds Apps Fall Short (OLX Gap Analysis)

The table below lists common pain points users report with OLX-style classifieds, and the Sell-Ox answer. (These are product observations, not claims about every OLX market or version.)

| # | Pain point | Sell-Ox answer |
|---|---|---|
| 1 | **Feed-first, not location-first** — hard to see what is actually near you | Map-first home with radius, draw-to-search, travel-time ETA and area heatmaps |
| 2 | **Fake / scam listings** (advance-payment, "army officer" and QR-code payment scams) | Scam-pattern detection in chat, risk score per listing, verified badges, in-chat warnings when someone asks for advance payment or sends a payment QR |
| 3 | **Stolen or reused photos** | Perceptual-hash duplicate detection across listings, "photo taken in-app" badge, EXIF freshness hints |
| 4 | **No idea if the price is fair** | Fair-price band on every listing (comparables + depreciation curves), colour-coded pins (great / fair / high) |
| 5 | **Phone number exposed → spam calls** | Masked calling and in-app chat by default; seller decides when to reveal number |
| 6 | **Weak, generic filters** | Mode-specific facet schemas (e.g. km driven, owners, fuel for Motors; battery health, warranty for Gadgets; plot area, road width for Real Estate) |
| 7 | **Keyword-only search** | Natural-language + semantic search ("Royal Enfield, single owner, under 1.2L near me"), image search ("find items like this photo"), Malayalam + English |
| 8 | **Stale listings that were sold weeks ago** | Auto-expiry with renew nudges, "last active" seller indicator, buyer can see "seller usually responds in 20 min" |
| 9 | **Unstructured haggling in chat** | Structured offers and counter-offers, offer expiry, deal timeline (Offer → Accepted → Visit → Sold) |
| 10 | **Unsafe meet-ups** | Suggested public safe-meet spots, share-trip-with-a-friend, meet-up check-in |
| 11 | **No condition transparency** | Guided condition checklist per category, optional working-video, optional third-party inspection report |
| 12 | **Repetitive buyer questions** | Public Q&A on the listing + optional seller auto-answer agent that replies from listing facts |
| 13 | **Ad clutter and pushy promotions** | Clean UI; promotions clearly labelled and limited per screen |
| 14 | **No price-drop or new-match alerts that are precise** | Saved searches tied to a drawn map area + exact facets, price-drop alerts on watchlisted items |
| 15 | **Real estate shown as a pin with no shape** | Plot boundary polygons (from Teritory Real Estate), area in cents/sq.ft, price-per-cent heatmap |
| 16 | **No history** | Price history, relist detection ("this item was listed 3 times in 60 days"), listing age |
| 17 | **Listing takes too long** | Photo-to-listing AI draft, auto attribute extraction, smart price suggestion |
| 18 | **No API / no AI access** | Official MCP server + documented REST API with scoped tokens and quotas |
| 19 | **Poor seller reputation signals** | Ratings after completed deals only, response time, verified ID, years on platform, sold count |
| 20 | **No comparison** | Compare tray (up to 4 listings) side-by-side; also via MCP `compare_listings` |
| 21 | **No exchange / swap** | "Open to exchange" flag + swap offers (e.g. phone + cash for laptop) |
| 22 | **Difficult for non-English users** | Malayalam-first strings, voice listing and voice search |
| 23 | **Bulky items: no idea how to move them** | "Pickup needed" size tags, partner mover/transport quotes (later phase) |
| 24 | **No way to reserve an item** | "Hold for 24h" with optional small token amount through a protected payment (later phase, compliance-dependent) |

---

## 4. Category Modes (Top-Bar Switching)

Tapping the **Sell-Ox logo + mode label** in the top bar opens a **Mode Selector Sheet** (same pattern as Teritory's `ModeSelectorSheet`). The selected mode is persisted and transforms:

- Theme colour and icons
- Map pin style, map layers, and default radius
- Filter bar facets
- Listing card layout and detail page sections
- Sell (create listing) form steps
- MCP default category context for the in-app assistant

### 4.1 Mode catalogue

| Mode | Theme colour | Icon idea | Map pin shows | Default radius | Key facets |
|---|---|---|---|---|---|
| **All Items** (home) | Sell-Ox Indigo `#4F46E5` | Ox head | Category icon + price | 5 km | Category, price, distance, posted |
| **Real Estate** | Emerald `#059669` | House-key | Price + type; **boundary polygon** | 10 km | Type (Land/House/Flat/Villa/Commercial), area (cents/sq.ft), price/cent, facing, road width, water, electricity, BHK, furnished |
| **Motors** | Crimson `#DC2626` | Car/bike | Price + vehicle type | 15 km | Type (car/bike/scooter/commercial), brand, model, year, km, fuel, transmission, owners, insurance validity |
| **Mobiles & Gadgets** | Violet `#7C3AED` | Phone | Price + device icon | 5 km | Brand, model, storage, RAM, battery health %, warranty, bill available, condition grade |
| **Home Appliances** | Cyan `#0891B2` | Fridge | Price + appliance icon | 5 km | Type, brand, age, capacity, energy rating, working condition, pickup size |
| **Furniture & Home** | Walnut `#B45309` | Sofa | Price + item icon | 5 km | Type, material, dimensions, condition, pickup size |
| **Fashion & Lifestyle** | Rose `#DB2777` | Hanger | Price | 5 km | Category, size, brand, condition |
| **Hobbies, Books & Sports** | Teal `#0D9488` | Guitar | Price | 10 km | Category, brand, condition |
| **Pets & Pet Supplies** | Amber `#D97706` | Paw | Price / adoption | 15 km | Type, breed, age, vaccinated (with strict policy rules) |
| **Commercial & Industrial** | Slate `#475569` | Factory | Price | 25 km | Equipment type, capacity, hours used |
| **Free & Giveaway** | Green `#16A34A` | Gift | "Free" | 3 km | Category, pickup by |

> [!NOTE]
> MVP ships with **All Items, Real Estate, Motors, Mobiles & Gadgets, Home Appliances, Furniture & Home**. Other modes are enabled by config once the category schema exists — no code changes to core screens.

### 4.2 Category schema registry

Every mode is driven by a **server-side category schema** (JSON):

- Attribute definitions (name, type, unit, required, allowed values, facet behaviour)
- Card template slots (which 3–4 attributes show on the card)
- Detail page section order
- Sell form steps and validation
- Map pin template
- Fair-price model key

This keeps the app generic and lets the MCP server describe categories to AI clients (`get_category_schema`).

---

## 5. The MCP Platform (Core Differentiator)

### 5.1 What we are building

An official **Sell-Ox MCP server** that exposes marketplace data and actions as MCP **tools**, **resources** and **prompts**, so any MCP-capable AI client can:

- **Query** listings with structured filters and natural language
- **Extract** structured data (tables of listings, attributes, price histories)
- **Analyse** markets (medians, distributions, days-on-market, fair-price bands, area comparisons)
- **Act** on behalf of the user — draft listings, save searches, send offers — **with user approval for anything that writes data or contacts another person**

### 5.2 Transport & auth

| Concern | Plan |
|---|---|
| **Transport** | Remote MCP over **Streamable HTTP** at `https://mcp.sellox.app/mcp`; a small **stdio** wrapper package for local clients that prefer it |
| **Auth** | **OAuth 2.1 with PKCE** following the MCP authorization spec (user signs in to Sell-Ox and grants scopes to the AI client). **Personal access tokens** as a fallback for clients without OAuth support |
| **Scopes** | `listings:read`, `market:read`, `account:read`, `listings:write`, `alerts:write`, `offers:write`, `chats:read`, `chats:write` |
| **Anonymous access** | Limited public read (search, listing detail, category schemas) with strict rate limits and no personal data |
| **Quotas** | Per-token rate limits and daily quotas; higher limits on paid tiers |
| **Audit** | Every tool call logged (tool, scopes, client, user, result size) and visible to the user |

### 5.3 Tool catalogue (v1 draft)

**Discovery & extraction (read)**

| Tool | Purpose | Key inputs |
|---|---|---|
| `get_modes` | List category modes | — |
| `get_category_schema` | Attributes, units, allowed values for a category | `category` |
| `search_listings` | Structured search | `category`, `filters`, `location` (lat/lng or place name), `radius_km`, `price_min/max`, `sort`, `limit`, `cursor` |
| `search_listings_nl` | Natural-language search ("2019+ Swift diesel under 5L near Kochi") | `query`, `location?` |
| `nearby_listings` | Map-style nearby query | `lat`, `lng`, `radius_km`, `category?` |
| `search_in_area` | Search inside a polygon / bounding box | `polygon` or `bbox` |
| `get_listing` | Full listing detail (no seller phone) | `listing_id` |
| `get_listings_batch` | Detail for many IDs | `listing_ids[]` |
| `compare_listings` | Side-by-side normalised comparison | `listing_ids[]` (2–6) |
| `get_price_history` | Price changes and relist history | `listing_id` |
| `get_seller_profile` | Public trust profile (ratings, response time, verification badges) | `seller_id` |
| `find_similar` | Similar items by attributes / image embedding | `listing_id` or `image_url` |
| `export_results` | Return a search as CSV/JSON rows (capped, quota-counted) | `search_spec`, `format`, `fields[]` |

**Analysis (read)**

| Tool | Purpose |
|---|---|
| `estimate_price` | Fair-price band for an item described by attributes (or an existing listing) |
| `market_stats` | Median, P25/P75, count, avg days-on-market for a category + area + time window |
| `price_trend` | Time series of median price for a segment |
| `area_heatmap` | Grid of price-per-unit (e.g. ₹/cent for land) for a bounding box |
| `assess_listing_risk` | Risk signals for a listing (duplicate photos, price anomaly, new account) — explanations only |
| `rank_best_value` | Score and rank listings by value vs fair price, condition, distance and seller trust |

**Account & actions (write — approval-gated)**

| Tool | Purpose | Approval |
|---|---|---|
| `list_my_listings` | Seller's own listings + stats | read (`account:read`) |
| `create_listing_draft` | Create a **draft** from text/photos/attributes | No approval needed — drafts are private |
| `publish_listing` | Publish a draft | **User confirms** in app |
| `update_listing` | Edit price/details | **User confirms** |
| `mark_sold` / `renew_listing` | Lifecycle actions | **User confirms** |
| `save_search` / `create_alert` | Saved search with map area + facets | Low-risk; auto-allowed if scope granted |
| `watch_listing` | Add to watchlist | Auto-allowed |
| `send_offer` | Send a structured offer to a seller | **User confirms** |
| `ask_seller_question` | Post a question to the listing Q&A or seller chat | **User confirms** |
| `get_conversations` / `get_messages` | Read own chats | `chats:read` only |

### 5.4 Resources & prompts

- **Resources:** `sellox://listing/{id}`, `sellox://category/{key}/schema`, `sellox://me/saved-searches`, `sellox://me/listings`
- **Prompts:** `find_best_deal`, `evaluate_used_vehicle`, `evaluate_property`, `draft_my_listing`, `weekly_market_report`

### 5.5 Human-in-the-loop: the Agent Action Inbox

Any write action that publishes, edits, spends, or contacts another user:

1. The MCP tool creates a **pending action** and returns `status: "pending_user_approval"` with a short summary.
2. Where the client supports MCP **elicitation**, the user can confirm in the AI client directly.
3. Otherwise the user gets a push notification → **Agent Action Inbox** in the app → *Approve / Edit / Reject*.
4. Approved actions execute; the AI can poll `get_action_status`.

Users can set per-scope rules, e.g. "always allow saved searches", "always ask before offers", "never allow publishing".

```mermaid
sequenceDiagram
    actor U as "User"
    participant AI as "AI Client (Claude / Gemini / ...)"
    participant MCP as "Sell-Ox MCP Server"
    participant API as "Sell-Ox Core API"
    participant APP as "Sell-Ox App (Action Inbox)"

    U->>AI: "Offer ₹48,000 on the best Activa you found"
    AI->>MCP: send_offer(listing_id, 48000)
    MCP->>API: create pending action
    API-->>MCP: pending_user_approval (action_id)
    MCP-->>AI: needs approval + summary
    API->>APP: push "Approve offer ₹48,000?"
    U->>APP: Approve
    APP->>API: approve(action_id)
    API->>API: create offer + notify seller
    AI->>MCP: get_action_status(action_id)
    MCP-->>AI: completed
```

### 5.6 Data protection rules for MCP

- **Never** return seller phone numbers, emails, exact home locations, or chat content of other users.
- Item locations are **fuzzed** (approximate circle) unless the seller opted into exact location (typical for real estate boundaries).
- Exports are capped (e.g. 500 rows per call on free tier) and quota-counted to discourage scraping.
- Terms of use for AI/data access: personal use and analysis allowed; bulk redistribution not allowed.
- Full audit log per user; one-tap revoke of any connected client.

### 5.7 "Connect your AI" experience

In-app page with:

- One-tap **Connect** buttons / copyable config for Claude Desktop, Claude.ai connectors, Gemini CLI, ChatGPT connectors, Cursor, VS Code, and a generic MCP URL
- Scope picker with plain-language explanations
- Connected clients list, last activity, quota usage, revoke
- **Try it** examples ("Ask your AI: find the cheapest working washing machine within 3 km")

### 5.8 Dogfooding: in-app Sell-Ox Assistant

The app's own assistant (chat bubble on map and listing pages) uses the **same MCP tools**. That guarantees the tools are good enough for external AIs, and users who never set up an external AI still get the benefit.

### 5.9 Seller-side agents (later phase)

- **Auto-answer agent:** answers buyer questions from listing facts and seller-approved FAQs; hands over to the human for price negotiation.
- **Bulk listing via AI:** dealers drop a folder of photos/spreadsheet into their AI client → `create_listing_draft` batch → approve in one screen.
- **Offer bounds (future):** seller pre-approves an acceptable range so the agent can accept offers inside it.

---

## 6. Information Architecture & Navigation

### 6.1 Global layout

```
┌──────────────────────────────────────────────┐
│ [🐂 SELL-OX · REAL ESTATE ▾]   [🔍] [🤖] [🔔] │  ← Mode top bar (tap logo → Mode Selector)
├──────────────────────────────────────────────┤
│                                              │
│              (current tab content)           │
│                                              │
├──────────────────────────────────────────────┤
│ [🗺 Explore] [☰ Browse] [＋ Sell] [💬 Deals] [👤 Me] │ ← Bottom nav (mode-tinted)
└──────────────────────────────────────────────┘
```

| Bottom tab | Purpose | Mode-aware? |
|---|---|---|
| **Explore** (Map) | Landing map with nearby listings | Yes — pins, layers, filters |
| **Browse** (List) | Non-map listing feed, search, filters, compare | Yes — facets, card layout |
| **Sell** (+) | Create listing (AI-assisted) | Yes — form steps per category |
| **Deals** | Chats, offers, visits, Agent Action Inbox | Partially — filtered by mode, "All" toggle |
| **Me** | Profile, my listings, saved, alerts, AI connect, settings | Partially — stats per mode |

### 6.2 Key routes (draft)

```
/explore                     Map home (mode-aware)
/browse                      List/feed + filters
/search?q=…                  Unified search results
/listing/:id                 Listing detail
/listing/:id/gallery         Full-screen media
/compare?ids=…               Compare tray
/sell                        Create listing (wizard)
/sell/draft/:id              Resume/edit draft
/deals                       Conversations + offers
/deals/:conversationId       Chat thread with offer timeline
/inbox/agent-actions         AI action approvals
/me                          Profile & trust
/me/listings                 Seller dashboard
/me/saved                    Watchlist + saved searches
/me/alerts                   Alerts settings
/me/ai                       Connect your AI (MCP)
/me/settings                 Preferences, privacy, language
/seller/:id                  Public seller profile
```

---

## 7. Page-wise Features & Functionality

### 7.1 Onboarding & Auth

- Phone OTP and Google sign-in; browse without login (login required to chat, sell, save).
- Location permission with a clear "why"; manual area picker fallback.
- Pick interests (modes) → sets default mode and alert suggestions.
- Language: Malayalam / English (more later).
- Optional "Connect your AI" teaser card at the end.

### 7.2 Explore — Map Home (landing page)

**Map**
- `flutter_map` with clustered pins; pins show **price** and a **category icon**.
- **Fair-price colour coding** on pins: green (good value), neutral (fair), orange (above market).
- **Real Estate:** semi-transparent **plot boundary polygons** (reusing Teritory Real Estate boundary rendering), optional **price-per-cent heatmap** layer.
- **Draw-to-search (lasso):** draw an area with a finger → results only inside the shape → "Save this area as an alert".
- **Search this area** pill appears after panning.
- **Radius chip** (1 / 3 / 5 / 10 / 25 km) and **travel-time mode** (walk / 2-wheeler / car) showing ETA on cards (reusing the ETA approach from Teritory Med).
- "New since your last visit" pulse on fresh pins.
- Layer toggles: heatmap, safe-meet spots, my saved areas.

**Overlays**
- Mode top bar + mode-specific **quick filter chips** (e.g. Motors: Bikes · Cars · Under ₹50k · 2020+).
- **Bottom carousel** synced with pins (swipe card ↔ map pans; tap pin ↔ card scrolls) — same pattern as Teritory Med map.
- Card: photo, price, fair-price badge, key attributes, distance/ETA, posted time, seller trust badge, save heart.
- Floating **Sell** shortcut and **Assistant** button.

**Functionality**
- Viewport-based fetch with debounce; server returns clusters at low zoom, individual listings at high zoom.
- Offline: last viewed area cached.

### 7.3 Browse — List / Feed view

- Grid ⇄ list toggle; infinite scroll.
- **Facet filter sheet** generated from the category schema (ranges, chips, toggles, units).
- Sort: Recommended · Nearest · Newest · Price ↑/↓ · Best value (fair-price score) · Most saved.
- Active filter chips row with one-tap removal; result count updates live.
- **Save search** (stores facets + area) and **turn on alerts**.
- **Compare tray:** add up to 4 items, open side-by-side table.
- "Recently viewed" and "Because you saved…" rails.
- Empty state suggests widening radius or nearby areas with results.

### 7.4 Unified Search

- One search box understanding **natural language** ("honda city 2018 petrol under 6 lakh kochi") → parsed into category + facets + location, shown as editable chips.
- **Voice search** (Malayalam/English).
- **Image search:** take or upload a photo → similar listings.
- Typo tolerance, transliteration (Manglish → Malayalam), synonyms ("fridge" = "refrigerator").
- Suggestions: recent searches, popular nearby searches, saved searches.

### 7.5 Listing Detail

- Media gallery (photos, video, optional 360° for property), photo quality badges.
- **Price block:** price, negotiable flag, **fair-price band** with explanation ("Based on 23 similar bikes within 20 km"), price history chart, days listed.
- Category-specific **spec table** (from schema) and **condition checklist**.
- **Location:** approximate circle (or exact boundary for real estate if seller opted in), distance/ETA, nearby landmarks.
- **Seller trust card:** verified badges, rating, response time, member since, sold count, "last active".
- **Risk banner** when signals are present (e.g. "Photos also appear in another listing").
- **Public Q&A** section.
- Actions: Chat · Make offer · Schedule visit / meet · Save · Share · Compare · Report.
- **Similar items** and **cheaper alternatives nearby**.
- **"Ask AI about this listing"** (in-app assistant pre-loaded with the listing).
- Vehicle extras: EMI estimate, ownership/insurance details as provided by seller, inspection report if attached.
- Property extras: area in multiple units, price per cent/sq.ft vs area median, boundary on map, road access.
- Gadget extras: battery health, warranty/bill status, condition grade.

### 7.6 Sell — Create Listing (AI-assisted wizard)

1. **Snap or pick photos** (in-app camera recommended → "Photo taken in Sell-Ox" badge).
2. **AI draft:** detects category, suggests title, extracts attributes (brand/model/colour/etc.), writes a description — all editable.
3. **Category details:** schema-driven form; only missing required fields are asked.
4. **Location:** auto from GPS; privacy choice (approximate vs exact). Real estate: **draw boundary** on map (reuse Teritory `ListPropertySheet` boundary drawing).
5. **Price:** suggested fair price with range and "sell faster" vs "maximise price" guidance.
6. **Quality check:** blurry/dark photos, missing key info, prohibited items check.
7. **Preview & publish**; optional boost.

Extras: save draft anytime, voice description, bulk mode for dealers, duplicate-of-my-previous-listing helper.

### 7.7 Deals — Chats, Offers & Visits

- Conversation list grouped by listing, with deal stage pills.
- **Structured offers:** Offer → Counter → Accept/Decline, with expiry.
- **Deal timeline:** Enquiry → Offer accepted → Visit scheduled → Completed → Review.
- **Schedule meet/visit:** date-time picker, suggested **safe-meet spots**, add to calendar, share live trip with a friend.
- **Masked call** button; number reveal only by seller choice.
- **Safety nudges** in chat: detect advance-payment requests, payment QR codes, off-platform links, and show warnings.
- Quick replies and seller templates.
- **Agent Action Inbox** tab: pending AI actions to approve.

### 7.8 Me — Profile, Seller Dashboard & Settings

- **Profile & trust:** verification steps (phone, email, government ID through a compliant verification provider), badges, ratings.
- **My Listings dashboard:** status (active/draft/sold/expired), views, saves, chats, offers per listing; price suggestions ("Similar items sell 12% lower"), renew, mark sold, boost.
- **Saved:** watchlist (with price-drop indicators) and saved searches (with map area thumbnail).
- **Alerts:** per saved search frequency (instant / daily digest), price-drop alerts, quiet hours.
- **Connect your AI (MCP):** see §5.7.
- **Settings:** language, theme (light/dark map), privacy (location precision default, number visibility), notification preferences, blocked users, data export, delete account.

### 7.9 Public Seller Profile

- Active listings (map + list), sold history count, ratings, response time, verification badges, report seller.

### 7.10 Notifications

- New matches for saved searches, price drops, offers/counter-offers, visit reminders, AI actions awaiting approval, listing expiring, safety alerts.

### 7.11 Admin & Moderation Console (web)

- Moderation queue (reported listings, high-risk scores, prohibited items).
- Duplicate photo clusters, scam pattern dashboard.
- Category schema editor (adds modes without app releases).
- MCP usage dashboard: top clients, quota abuse, blocked tokens.

---

## 8. Intelligent UI Improvement Plan

| Area | Improvement |
|---|---|
| **Adaptive filters** | Facets reorder by what people in this mode/area actually filter on; irrelevant facets hidden. |
| **Smart defaults** | Default radius adapts to listing density (dense city → 3 km, rural → 20 km). |
| **Intent detection** | Typing "rent" in Real Estate switches to rental listings; "under 50k" becomes a price chip. |
| **Progressive disclosure** | Cards show 3–4 key attributes; details expand on demand. |
| **Fair-price visual language** | Consistent green/neutral/orange across pins, cards, detail page and MCP outputs. |
| **Map ↔ list continuity** | Switching Explore ↔ Browse keeps the same filters, area and scroll context. |
| **One-handed use** | Primary actions in the lower half; bottom sheets instead of top dialogs. |
| **Skeletons & optimistic UI** | Skeleton cards, instant save/unsave, offline queue for drafts. |
| **Personalised home rails** | "New near you in Motors", "Price dropped on items you viewed". |
| **Explain everything** | Every AI suggestion (price, risk, category) has a one-tap "why". |
| **Accessibility** | Large tap targets, screen-reader labels, colour-blind-safe price colours (icons + colour). |
| **Language** | Malayalam-first copy, Manglish search understanding, voice input everywhere. |
| **Dark map** | Night map style auto by time or setting. |
| **Low-data mode** | Smaller images, no autoplay video, cached map tiles. |

---

## 9. Trust, Safety & Privacy

**Prevention**
- Phone OTP for all accounts; optional ID verification badge.
- Prohibited-item rules per category (e.g. weapons, drugs, certain wildlife), enforced at sell time with AI classification + human review.
- New-account limits (posting rate, chat rate).

**Detection**
- Perceptual-hash photo matching across listings; reverse "seen elsewhere" check where feasible.
- Price anomaly detection (too good to be true).
- Chat pattern detection: advance-payment requests, payment QR codes, OTP requests, off-platform links.
- Relist / duplicate listing detection.

**Response**
- In-chat warnings and listing risk banners.
- One-tap report with reasons; moderation SLA.
- Ban/shadow-limit for confirmed fraud; MCP token revocation for abuse.

**Privacy**
- Location fuzzing by default; exact location only by explicit seller choice.
- Masked calls; number reveal controlled by seller.
- MCP never exposes contact details or others' chats.
- Data export and deletion on request; compliance with India's DPDP Act to be reviewed with counsel.

---

## 10. Intelligence Layer (Pricing, Search, Fraud)

| Capability | Approach (v1) | Later |
|---|---|---|
| **Fair-price estimate** | Comparables: same category/segment within radius & time window; median + IQR; depreciation curves per category (age, km, condition) | Learned models per segment |
| **Price-per-unit heatmaps** | Grid aggregation (₹/cent, ₹/sq.ft) over active + recently sold listings | Include historical trends |
| **Natural-language search** | LLM parses query → structured filters (validated against category schema) | On-device parsing for common patterns |
| **Semantic & image search** | Text + image embeddings stored with **pgvector**; hybrid with keyword | Personalised ranking |
| **Best-value ranking** | Score = fair-price delta + condition + distance/ETA + seller trust | Learn from saves/chats/deals |
| **Risk scoring** | Rules + signals (photo dupes, price anomaly, account age, chat patterns) | ML classifier with moderator feedback |
| **Listing AI draft** | Vision model for category/attributes; LLM for title/description | Fine-tuned on Sell-Ox data |

All of these are exposed both in the app and through MCP tools (`estimate_price`, `area_heatmap`, `search_listings_nl`, `find_similar`, `rank_best_value`, `assess_listing_risk`).

---

## 11. Technical Architecture

### 11.1 High-level diagram

```mermaid
flowchart TD
    subgraph Clients
        APP["Sell-Ox Flutter App (Android / iOS)"]
        WEB["Web App & Admin Console (later)"]
        AIC["AI Clients: Claude, Gemini, ChatGPT, Cursor"]
    end

    subgraph Edge
        GW["API Gateway / Rate Limiter"]
    end

    subgraph Services
        CORE["Core API (listings, users, deals)"]
        MCP["MCP Server (Streamable HTTP + OAuth 2.1)"]
        SEARCH["Search & Geo Service"]
        INTEL["Intelligence Service (pricing, NL parse, embeddings, risk)"]
        RT["Realtime (Socket.IO chat & offers)"]
        WORK["Background Workers (alerts, expiry, media)"]
    end

    subgraph Data
        PG["PostgreSQL + PostGIS + pgvector (Neon)"]
        REDIS["Redis (cache, queues, rate limits)"]
        OBJ["Object Storage (photos, video)"]
    end

    APP --> GW
    WEB --> GW
    AIC --> MCP
    GW --> CORE
    GW --> SEARCH
    GW --> RT
    MCP --> CORE
    MCP --> SEARCH
    MCP --> INTEL
    CORE --> PG
    SEARCH --> PG
    INTEL --> PG
    CORE --> REDIS
    WORK --> REDIS
    WORK --> PG
    CORE --> OBJ
```

### 11.2 Stack proposal

| Layer | Proposal | Notes |
|---|---|---|
| **Mobile app** | Flutter, Riverpod, go_router, flutter_map | Same stack as Teritory → maximum reuse |
| **Core API** | Node.js + TypeScript (Express or Fastify) + Prisma | Teritory API is Node/Express/Prisma (JS); Sell-Ox starts in **TypeScript** for safer shared types with the MCP server |
| **MCP server** | Official MCP TypeScript SDK, Streamable HTTP transport, OAuth 2.1 | Separate deployable; calls Core/Search/Intel via internal APIs, never the DB directly for writes |
| **Database** | PostgreSQL on Neon with **PostGIS** (geo queries, polygons) and **pgvector** (semantic/image search) | Teritory uses bounding box + Haversine; PostGIS gives proper radius/polygon/cluster queries at scale |
| **Cache / queues** | Redis (Upstash or managed) | Rate limits, alert queues, session cache |
| **Media** | Object storage + CDN; image resizing on upload | Perceptual hashes computed in workers |
| **Realtime** | Socket.IO (reuse Teritory patterns) | Chat, offers, typing, read receipts |
| **Maps** | OSM tiles (with a proper tile provider for production, not the public OSM servers), OSRM/Valhalla for ETA | Teritory currently uses public OSM tiles; production needs a compliant tile source |
| **AI** | Hosted LLM/vision APIs behind the Intelligence service | Provider-agnostic interface |
| **Hosting** | Render (API, MCP, workers) to start; same as Teritory | Revisit when traffic grows |

### 11.3 Proposed repository layout

```
sell-ox/
├── docs/
│   └── INITIAL_PLAN.md        ← this document
├── app/                       Flutter mobile app
├── api/                       Core API (TypeScript, Prisma)
├── mcp/                       MCP server (TypeScript, MCP SDK)
├── packages/
│   ├── shared-types/          Category schemas, DTOs shared by api + mcp
│   └── mcp-stdio/             Thin stdio wrapper for local MCP clients
├── workers/                   Alerts, expiry, media processing
└── admin/                     Web admin console (later)
```

---

## 12. Data Model Overview

Draft entities (Prisma naming), to be refined in a dedicated schema doc:

| Entity | Key fields |
|---|---|
| `User` | id, phone, name, avatar, language, verification flags, trust score, createdAt |
| `Mode` / `Category` | key, parentKey, name (en/ml), theme colour, icon, schema JSON, enabled |
| `Listing` | id, sellerId, categoryKey, title, description, price, negotiable, currency, status (DRAFT/ACTIVE/RESERVED/SOLD/EXPIRED/REMOVED), attributes JSON (validated by schema), condition, location (PostGIS point), locationPrecision, boundary (PostGIS polygon, optional), locality, district, expiresAt, createdAt |
| `ListingMedia` | listingId, url, type, order, pHash, takenInApp, width, height |
| `ListingEmbedding` | listingId, textVector, imageVector (pgvector) |
| `PriceHistory` | listingId, oldPrice, newPrice, changedAt |
| `SavedSearch` | userId, categoryKey, filters JSON, area (polygon or center+radius), alertFrequency |
| `Watch` | userId, listingId, priceAtWatch |
| `Conversation` / `Message` | listingId, buyerId, sellerId; message type (text/offer/visit/system), riskFlags |
| `Offer` | conversationId, amount, status, expiresAt, counterOfId |
| `Visit` | conversationId, scheduledAt, meetSpotId, status |
| `Review` | dealId, reviewerId, revieweeId, rating, comment (only after completed deal) |
| `Report` | targetType, targetId, reason, status |
| `RiskSignal` | listingId/userId, type, score, details |
| `McpClient` | id, name, ownerUserId?, redirectUris, type |
| `McpGrant` / `ApiToken` | userId, clientId, scopes, quota tier, createdAt, revokedAt |
| `AgentAction` | userId, clientId, tool, payload, summary, status (PENDING/APPROVED/REJECTED/EXECUTED/EXPIRED) |
| `McpAuditLog` | userId?, clientId, tool, scopes, durationMs, resultCount, createdAt |
| `Boost` / `Payment` | listingId, plan, amount, status (later phase) |

---

## 13. What We Reuse from Teritory

| Teritory piece | Reuse in Sell-Ox |
|---|---|
| Mode system (`TeritoryMode`, `appModeProvider`, `TeritoryModeTheme`) | Pattern for `SellOxMode` driven by server category config |
| `ModeTopBar` + `ModeSelectorSheet` + `ModeSwitcherPill` | Top-bar mode switching UX |
| `SeaWaveNavBar` with mode theme tint | Bottom nav (re-skinned) |
| `StatefulShellRoute` mode-switching branches (`app_router.dart`) | Mode-aware tab roots |
| Real Estate `PropertyMapScreen`, boundary polygons, `ListPropertySheet` boundary drawing, `PropertyDetailSheet` | Real Estate mode map, sell form and detail |
| Med map carousel ↔ pin sync, transport-mode ETA, route polyline | Explore map card carousel and ETA chips |
| Med symptom-to-specialty matcher idea | Natural-language intent → category/facet mapping (client-side fast path) |
| `TeritoryApiService` (secure token storage, refresh single-flight, 404 fallbacks) | API client base |
| Node API conventions (`ApiResponse`, `ApiError`, authenticate middleware, notifications service, Socket.IO rooms) | Core API conventions (ported to TypeScript) |
| Kazhakkoottam seed data approach | Seed realistic Kerala listings for every mode |

> [!IMPORTANT]
> Sell-Ox is a **separate app and backend** (its own repo folder, database and deployment). We copy and adapt patterns from Teritory rather than sharing a database, so the two products can evolve independently. Whether to share user accounts between Teritory and Sell-Ox is an open decision (§17).

---

## 14. Monetisation

| Stream | Description | Phase |
|---|---|---|
| **Boosts / featured listings** | Clearly labelled, capped per screen | 2 |
| **Pro seller plans** | Dealers/agents: bulk tools, analytics, more active listings, auto-answer agent | 2–3 |
| **AI / MCP tiers** | Free tier with fair quotas; paid tiers for higher quotas, bigger exports, market reports | 2 |
| **Inspection & verification services** | Partner inspections for vehicles/gadgets/property documents | 3 |
| **Protected token / reservation payments** | Small fee on protected holds (subject to payment & regulatory compliance) | 3+ |
| **Logistics partnerships** | Movers / transport for bulky items | 3+ |

---

## 15. Phased Roadmap

```mermaid
flowchart LR
    P0["Phase 0: Foundations"] --> P1["Phase 1: MVP"]
    P1 --> P2["Phase 2: AI & Trust"]
    P2 --> P3["Phase 3: Deals & Scale"]
    P3 --> P4["Phase 4: Platform"]
```

| Phase | Scope | Exit criteria |
|---|---|---|
| **0 — Foundations** | Repo scaffold (`app`, `api`, `mcp`, `packages`), Neon DB with PostGIS + pgvector, auth (phone OTP), category schema registry, design system & mode theming, seed data | App boots, logs in, switches modes; API serves category schemas |
| **1 — MVP** | Modes: All, Real Estate, Motors, Mobiles & Gadgets, Home Appliances, Furniture. Explore map (clusters, carousel, radius, boundaries), Browse list with schema facets, Search (keyword + basic NL), Listing detail, Sell wizard (manual + photo upload), Chat (Socket.IO), Saved & watchlist, **MCP read tools** (`get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`, `get_listing`, `compare_listings`, `market_stats`), Connect-your-AI page with PAT tokens | Users can find, list, chat; an external AI can search and compare Sell-Ox listings |
| **2 — AI & Trust** | AI listing draft from photos, fair-price bands & pin colours, price history, NL + semantic + image search, saved-search alerts with drawn areas, structured offers, masked calls, scam detection in chat, photo dupe detection, OAuth 2.1 for MCP, **MCP write tools with Agent Action Inbox**, in-app assistant, boosts & MCP paid tiers | Measurable drop in reported scams; AI-drafted listings majority; MCP write flows approved in-app |
| **3 — Deals & Scale** | Visits & safe-meet spots, deal timeline & reviews, seller dashboard analytics, auto-answer agent, bulk listing, inspections, more modes, admin console, performance work (cluster tiles, caching) | Repeat sellers, healthy deal completion rate |
| **4 — Platform** | Web app, public developer docs & REST API, partner integrations (movers, inspectors), protected reservations (compliance-dependent), additional cities/languages | External developers and dealers build on Sell-Ox |

---

## 16. Success Metrics

| Area | Metric |
|---|---|
| Discovery | % sessions starting on map that open a listing; time-to-first-relevant-listing |
| Selling | Median time to create a listing; % listings using AI draft; % listings with ≥5 photos |
| Liquidity | Chats per listing in first 48h; % listings marked sold; median days-to-sell |
| Trust | Reports per 1,000 listings; confirmed scam rate; % verified sellers |
| AI / MCP | Connected AI clients; weekly active MCP users; tool calls per user; approval rate of agent actions; error rate per tool |
| Retention | D7/D30 retention; saved-search alert click-through |

---

## 17. Open Questions & Decisions Needed

> [!IMPORTANT]
> Please review and decide on these before we start Phase 0:

1. **Accounts:** Should Sell-Ox share login/accounts with Teritory (single Onway identity), or start fully separate?
2. **Backend language:** Start Sell-Ox API in **TypeScript** (recommended, shared types with MCP server) or stay in **JavaScript** like `teritory-api`?
3. **Database:** New Neon project/database for Sell-Ox with PostGIS + pgvector (recommended), or a new schema inside the existing Neon project?
4. **MVP modes:** Confirm the six MVP modes (All, Real Estate, Motors, Mobiles & Gadgets, Home Appliances, Furniture), or adjust.
5. **Launch geography:** Start with Thiruvananthapuram (Kazhakkoottam/Technopark) like Teritory, then Kochi?
6. **MCP access model:** Public anonymous read with low limits, or require sign-in for all MCP use?
7. **AI write actions:** Which actions should *ever* be allowed via AI — e.g. should publishing a listing via AI be allowed at all in v1, or drafts only?
8. **Map tiles & routing provider** for production (to replace public OSM tile servers).
9. **Payments:** Are protected reservations/token payments in scope for 2027, given compliance requirements?
10. **Brand:** Final name styling — "Sell-Ox", "SellOx" or "Sellox" — and the domain for the MCP endpoint.

---

*Next step after approval: create `docs/ARCHITECTURE.md` (detailed service & schema design), `docs/MCP_SPEC.md` (full tool input/output schemas and auth flow), and `docs/UI_FLOWS.md` (screen-by-screen wireframes), then scaffold Phase 0.*

