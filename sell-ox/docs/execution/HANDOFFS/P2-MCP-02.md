# Handoff: `P2-MCP-02` (Phase 2 Read/Analysis Tools, 4 Resources & 5 Prompts)

**Status:** COMPLETE  
**Date:** 2026-12-22  
**Package:** `@sellox/mcp`

## Summary of Changes
1. **Added 9 Phase 2 read/analysis tools in `mcp/src/tools/p2ReadTools.ts`:**
   - `search_listings_nl`, `search_in_area`, `find_similar` (with `assertSafeExternalImageUrl` & `isPrivateOrReservedIp` SSRF guard blocking private/link-local/loopback/metadata IPs including `169.254.169.254`, `127.0.0.1`, `10.*`, `172.16-31.*`, `192.168.*`, `localhost`, `::1`, integer/hex IPs, and non-HTTP(S) schemes).
   - `export_results` (`200` Free / `1000` Pro row caps + `buildSafeListingsCsv` using `escapeCsvCell` to prefix `=`, `+`, `-`, `@`, `\t`, `\r` formula cells with `'`).
   - `estimate_price`, `price_trend`, `area_heatmap` (k-anonymous suppression for cells with `count < 5`), `assess_listing_risk` (redacted via `dtoRedactor` so internal `riskScore`/`details` are never leaked), `rank_best_value`.
   - All tools marked `phase: 2`, `isWrite: false`, and audited via `executeAuditedTool`.
2. **Added 4 `sellox://` resources in `mcp/src/resources/index.ts`:**
   - `sellox://modes`, `sellox://localities`, `sellox://categories/{mode}` (also exposed via `resources/templates/list`), `sellox://safety-guide` (English & Malayalam).
3. **Added 5 prompt templates in `mcp/src/prompts/index.ts`:**
   - `find_best_deal`, `compare_shortlist`, `evaluate_listing_price`, `draft_seller_reply`, `check_scam_signals`.
4. **Updated `mcp/src/transport/streamableHttp.ts` and `mcp/src/index.ts`:**
   - Added `resources/read`, `resources/templates/list`, and `prompts/get` JSON-RPC handlers to `StreamableHttpTransport` / `McpToolRegistry`.
   - Re-exported and conditionally mounted Phase 2 tools/resources/prompts in `bootstrapMcpRuntime` when `FEATURE_MCP_WRITES` is enabled.

## Verification
- `pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test test/phase2/p2_tools_resources_hitl.test.ts` — exit `0` (`1 passed (1)`, `6 passed (6)`).
- `! grep -rnE "from ['\"](fastify|bullmq)" mcp/src/` — exit `0`.
