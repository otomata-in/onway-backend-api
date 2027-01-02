import { SELLOX_CANONICAL_ORIGIN as O } from '../../lib/seoMetadata';

const BODY = `# Sell-Ox / OnWay Market

> Sell-Ox / OnWay Market — India's Map-First & AI-Native Hyperlocal Marketplace for vehicles, homes, land, gadgets, electronics, rentals, services, and local deals across India.
> Privacy-by-design: zero seller PII (no phone numbers, emails, or exact coordinates) is exposed in public APIs or MCP tools; listings show a 250–600m fuzzed publicPoint and approximate neighbourhood only.

## Live MCP Server
- Endpoint: \`https://mcp.onwaymarket.in/mcp\`
- Transport: Streamable HTTP (MCP 2025-03-26)
- Authentication:
  - Anonymous discovery: 5 calls/hour (no token required for the 21 public read & AI tools)
  - Personal Access Token (PAT \`sx_pat_*\`): Bearer auth for read-only & higher daily quotas (mint at ${O}/me/ai)
  - OAuth 2.1 + PKCE (S256): Full authenticated reads & Human-in-the-Loop (HITL) gated write proposals
- Write Safety: High-impact mutations queue an \`AgentAction\` with a SHA-256 payload digest and 24-hour TTL for explicit user approval in ${O}/inbox/agent-actions.

## Live MCP Tools (39 Total)

### Public Read & AI Tools (21)
- \`get_modes\`: List all 11 marketplace modes with localized labels and default search radii
- \`get_category_schema\`: Fetch structured attribute schemas for any marketplace category
- \`search_listings\`: Structured pan-India search across listings with filters, sorting, and fair-price verdicts
- \`nearby_listings\`: Radius-based hyperlocal search around coordinates or an Indian locality
- \`get_listing\`: Inspect full zero-PII listing details, specs, fair-price band, and seller trust profile
- \`compare_listings\`: Side-by-side comparison matrix for 2–4 listings
- \`market_stats\`: Local median, IQR fair-price bands, and active supply statistics
- \`search_listings_nl\`: Natural-language marketplace search (English and Indian languages)
- \`search_in_area\`: Bounding-box or GeoJSON polygon spatial listing search
- \`find_similar\`: Semantic and attribute similarity search for a reference listing
- \`estimate_price\`: Fair-price INR estimator with P25/median/P75 confidence band
- \`price_trend\`: Historical 30/90-day local price trend series
- \`area_heatmap\`: Spatial price heatmap across neighbourhoods and districts
- \`assess_listing_risk\`: Buyer safety and scam-signal risk assessment
- \`rank_best_value\`: Composite value-for-money ranker across candidate listings
- \`ai_draft_listing\`: AI photo/text-to-listing draft generator with category auto-detection
- \`get_ai_draft_status\`: Poll status and output of an async AI listing draft job
- \`ask_ai\`: Ask the Sell-Ox AI marketplace advisor with grounded listing citations
- \`find_safe_meet_spots\`: Discover verified public SafeMeetSpots near a listing or locality
- \`get_listing_price_insight\`: Detailed fair-price breakdown and negotiation guidance
- \`search_localities\`: Search pan-India localities, cities, districts, and pin codes

### Authenticated & HITL Write Tools (18)
- \`list_my_listings\`: List authenticated seller active, draft, paused, and sold inventory (\`account:read\`)
- \`export_results\`: Export search results as rows, up to 100 per call or 1,000 for verified dealers (\`listings:read\`, PAT/OAuth only)
- \`create_listing_draft\`: Create a single private listing draft (\`listings:write\`)
- \`create_listing_drafts\`: Batch-create multiple private listing drafts (\`listings:write\`)
- \`publish_listing\`: Propose publishing a draft listing — HITL approval gated (\`listings:write\`)
- \`update_listing\`: Propose updating listing price, title, or attributes — HITL approval gated (\`listings:write\`)
- \`pause_listing\`: Propose pausing an active listing — HITL approval gated (\`listings:write\`)
- \`delete_listing\`: Propose deleting a listing — HITL approval gated (\`listings:write\`)
- \`renew_listing\`: Propose renewing an expiring listing — HITL approval gated (\`listings:write\`)
- \`mark_listing_sold\`: Propose marking an active listing as sold — HITL approval gated (\`listings:write\`)
- \`send_offer\`: Propose sending a structured INR offer to a seller — HITL approval gated (\`offers:write\`)
- \`send_message\`: Propose sending a chat message in a conversation — HITL approval gated (\`chats:write\`)
- \`ask_seller_question\`: Propose posting a public Q&A question on a listing — HITL approval gated (\`chats:write\`)
- \`save_search\`: Save a recurring search alert for new matching listings (\`alerts:write\`)
- \`watch_listing\`: Toggle a listing in the user's price-drop watchlist (\`alerts:write\`)
- \`get_conversations\`: List buyer/seller chat conversations (\`chats:read\`)
- \`get_messages\`: Fetch messages inside a specific conversation (\`chats:read\`)
- \`get_action_status\`: Check HITL approval and execution status of a queued AgentAction

## MCP Resources (4)
- \`sellox://modes\`: Canonical JSON catalog of all 11 marketplace modes
- \`sellox://localities\`: Pan-India reference localities and city hubs
- \`sellox://categories/{mode}\`: URI template returning categories for a marketplace mode
- \`sellox://safety-guide\`: Buyer and seller safety guide (offline inspection, UPI scam avoidance, SafeMeetSpots)

## MCP Prompt Templates (5)
- \`find_best_deal\`: Find top-value listings for a query, locality, and INR budget
- \`compare_shortlist\`: Compare shortlisted listing IDs against buyer priorities
- \`evaluate_listing_price\`: Evaluate whether a listing is fairly priced against local medians
- \`draft_seller_reply\`: Draft a buyer/seller reply for availability, counter-offer, or meetup
- \`check_scam_signals\`: Audit a listing and notes for common marketplace scam signals

## Key Web Routes
- [Home](${O}/): Pan-India marketplace discovery across all 11 modes
- [Explore Map](${O}/explore): Interactive map-first discovery, SafeMeetSpots, and fair-price heatmap
- [AI Assistant](${O}/assistant): Conversational AI buyer & seller marketplace advisor
- [Sell](${O}/sell): AI-assisted listing composer with fair-price guidance
- [Deals](${O}/deals): Curated price drops and great-deal listings
- [Broker Console](${O}/broker): Pro seller & dealer inventory workspace
- [Partners](${O}/partners): Movers, 140-point vehicle inspection, and property legal check partners
- [Connect Your AI](${O}/me/ai): BYO-AI settings, MCP PATs, OAuth 2.1 policies, Public API keys, and audit trail
- [Developer Portal](${O}/developers): Public OpenAPI 3.1 reference, 39 MCP tools catalog, and webhook HMAC verifier
- [HITL Agent Actions Inbox](${O}/inbox/agent-actions): Approve, override, or reject queued AI write proposals
- [Privacy Policy](${O}/legal/privacy): Data privacy and zero-PII redaction policy
- [Terms of Use](${O}/legal/terms): Marketplace terms of service
- [Prohibited Items](${O}/legal/prohibited-items): Restricted and prohibited goods policy
`;

export function GET(): Response {
  return new Response(BODY, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
