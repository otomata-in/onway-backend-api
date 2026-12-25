# Sell-Ox AI Assistant — Feature & Tool Roadmap (`feature_plans.md`)

> Saved on: `2026-12-24`  
> Scope: Next waves of **Gemini Function Calling** & **MCP-aligned** tools for the Sell-Ox in-app AI Assistant (`app/lib/features/assistant/`).

---

## Currently Live (15 Tools)

| Category | Tool | Endpoint / Store | Mode |
|---|---|---|---|
| **Discovery & Market** | `search_listings` | `GET /v1/search` (incl. `attr.*`, lowercase `sort`, `category`, budget, radius) | Read |
| | `get_listing` | `GET /v1/listings/:id` | Read |
| | `get_price_insight` | `GET /v1/listings/:id/price-insight` | Read |
| | `get_price_history` | `GET /v1/listings/:id/price-history` | Read |
| | `get_similar_listings` | `GET /v1/listings/:id/similar` | Read |
| | `compare_listings` | `GET /v1/listings/compare?ids=...` | Read |
| | `get_categories` | `GET /v1/categories` | Read |
| | `get_category_schema` | `GET /v1/categories/:key/schema` | Read |
| **Deals & History** | `list_deals` | `GET /v1/conversations` (annotated with `isFocused`, `isOutOfFocus`, `bucket`, `hasCounterpartyReplied`, `awaitingReply`) | Read |
| | `get_deal_messages` | `GET /v1/conversations/:id/messages` | Read |
| | `analyze_deals` | Parallel history scan (`myMessageCount`, `counterpartyMessageCount`, `chatAgeDays`, `daysSinceLastMessage`, filters) | Read |
| **Deals Triage** | `manage_focus_deal` | `focusDealsProvider` (`deals_focus_ids_v1`) | Local write |
| | `manage_deal_bucket` | Bulk move across `main_focus` / `normal` / `out_of_focus` | Local write |
| **HITL Actions** | `send_enquiry` | `POST /v1/conversations` + `POST /v1/conversations/:id/messages` | HITL card |
| | `send_offer` | `POST /v1/conversations/:id/offers` | HITL card |

---

## Planned New Tools

### 1. Buyer Watchlist, Alerts & Smart Follow-Up
| Tool | Existing API / Store | Example Prompt | Mode |
|---|---|---|---|
| `manage_watchlist` | `GET/POST/DELETE /v1/watchlist` | *"Watch all Kerala iPhones under ₹50k and list what I saved"* | Safe write |
| `manage_saved_search` | `GET/POST/DELETE /v1/saved-searches` | *"Alert me whenever a 5–10 cent plot under ₹8L/cent pops up in Thrissur"* | Safe write |
| `follow_up_stale_deals` | `analyze_deals` + `send_enquiry` | *"Draft a polite follow-up for all non-replied deals older than 24h"* | HITL card |
| `archive_deals` | `POST /v1/conversations/:id/archive` | *"Archive all Out-of-Focus deals with no reply after 3 pings"* | HITL card |

### 2. Seller Lifecycle & Growth
| Tool | Existing API / Store | Example Prompt | Mode |
|---|---|---|---|
| `list_my_listings` | `GET /v1/me/listings` | *"Which of my ads are paused, draft, or expiring soon?"* | Read |
| `get_my_listing_analytics` | `GET /v1/me/analytics`, `/v1/listings/:id/analytics` | *"Which of my ads got the most views but zero chats? Suggest price tweaks"* | Read |
| `manage_my_listing` | `/pause`, `/renew`, `/duplicate`, `/mark-sold`, `/release-reservation` | *"Duplicate my Edappally plot draft"* or *"Pause ads with 0 chats for 14 days"* | HITL card |
| `draft_listing` | `POST /v1/listings` | *"Create a draft listing for my OnePlus 12 256GB at ₹46,000 in Thrissur"* | HITL card |
| `get_referral_status` | `GET /v1/me/referrals` | *"How many free boosts and ad slots do I have?"* | Read |
| `redeem_free_boost` | `POST /v1/me/referrals/boost` | *"Boost my best active ad for 5 days using a free referral credit"* | HITL card |

### 3. Negotiation, Offers & Real-World Closing
| Tool | Existing API / Store | Example Prompt | Mode |
|---|---|---|---|
| `list_offers` | `GET /v1/conversations/:id/offers` | *"Show all pending offers across my selling deals"* | Read |
| `respond_offer` | `/offers/:id/accept|decline|counter` | *"Counter any offer below 90% with a polite note"* | HITL card |
| `find_safe_meet_spots` | `GET /v1/safe-meet-spots` | *"Find the nearest safe-meet spot near Kakkanad"* | Read |
| `schedule_visit` | `POST /v1/conversations/:id/visits` | *"Propose a visit tomorrow at 5 PM at the nearest safe-meet spot"* | HITL card |
| `extract_seller_contacts` | `get_deal_messages` (local regex) | *"Did any seller share a phone number or WhatsApp across all my chats?"* | Read |
| `mark_deal_read` | `POST /v1/conversations/:id/read` | *"Mark all Out-of-Focus chats as read"* | Safe write |

### 4. Deep Local Intelligence & App Navigation
| Tool | Existing API / Store | Example Prompt | Mode |
|---|---|---|---|
| `get_market_heatmap` | `GET /v1/map/heatmap` | *"Where are plots cheapest per cent within 30 km of Kochi?"* | Read |
| `get_seller_profile` | `GET /v1/users/:id`, `/reviews` | *"Is the iPhone 14 seller verified? What's their rating?"* | Read |
| `open_app_screen` | `GoRouter` deep links | *"Open my Main Focus Deals"* / *"Show Thrissur plots on the map"* | Instant UI action |
| `manage_deal_notes` | Local `SharedPreferences` | *"Remember that the Pixel 8 Pro seller agreed to ₹51,000 cash"* | Local write |

### 5. Public Q&A & Multilingual Convenience
| Tool | Existing API / Store | Example Prompt | Mode |
|---|---|---|---|
| `ask_public_question` | `POST /v1/listings/:id/questions` | *"Ask publicly on SX-QD7YG2 if original charger & bill are included"* | HITL card |
| `translate_messages` | On-device `ByoAiService` | *"Translate the seller's Malayalam reply in the plot chat to English"* | On-device |

---

## Recommended Next Session Plan — Wave 1 ✅ COMPLETED (`2026-12-25`)

All 11 Wave 1 tools are now live in `assistant_tool_executor.dart`, `assistant_controller.dart`, and `assistant_screen.dart` (**26 total live tools**):
1. ✅ **`manage_watchlist` + `manage_saved_search`** — Buyer automation
2. ✅ **`list_my_listings` + `get_my_listing_analytics` + `get_referral_status` + `redeem_free_boost`** — Seller superpower (`POST /v1/boosts/redeem-referral`)
3. ✅ **`extract_seller_contacts`** — Instant extraction of shared phone/WhatsApp numbers across all chats
4. ✅ **`find_safe_meet_spots` + `schedule_visit`** — Real-world closing
5. ✅ **`archive_deals` + `follow_up_stale_deals`** — Completes the Deals triage loop

## Wave 2 ✅ COMPLETED (`2026-12-25`)

All 11 Wave 2 tools are now live in `assistant_tool_executor.dart`, `assistant_controller.dart`, and `assistant_screen.dart` (**37 total live tools**):
1. ✅ **`manage_my_listing`** — HITL card (`/pause`, `/renew`, `/duplicate`, `/mark-sold`, `/release-reservation`)
2. ✅ **`draft_listing`** — HITL card (`POST /v1/listings`)
3. ✅ **`list_offers`** — Read (`GET /v1/conversations/:id/offers`)
4. ✅ **`respond_offer`** — HITL card (`/offers/:id/accept|decline|counter`)
5. ✅ **`mark_deal_read`** — Safe write (`POST /v1/conversations/:id/read`)
6. ✅ **`get_market_heatmap`** — Read (`GET /v1/map/heatmap`)
7. ✅ **`get_seller_profile`** — Read (`GET /v1/users/:id` + `/reviews`)
8. ✅ **`manage_deal_notes`** — Local write (`SharedPreferences` key `deals_notes_v1`)
9. ✅ **`ask_public_question`** — HITL card (`POST /v1/listings/:id/questions`)
10. ✅ **`translate_messages`** — On-device `ByoAiService` translation
11. ✅ **`open_app_screen`** — Instant `GoRouter` deep-link navigation (21 validated screens/tabs)

### Primary Files Updated
- `sell-ox/app/lib/features/assistant/application/assistant_tool_executor.dart`
- `sell-ox/app/lib/features/assistant/application/assistant_controller.dart`
- `sell-ox/app/lib/features/assistant/presentation/screens/assistant_screen.dart`
- `sell-ox/app/test/unit/assistant_tool_executor_test.dart`

### Other Pending Items Noted
- Paid boost checkout (`BOOST_3D` / `BOOST_7D` / `TOP_7D`) currently capped with **Coming soon** badges on Flutter & Web.
- Optional background worker in `workers/src/` to mark expired boost rows and send expiry notifications.
- Rotate the Gemini API key in Google AI Studio after testing since it appeared in a chat screenshot.

