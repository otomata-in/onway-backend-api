# Handoff — `P1-MCP-04` (MCP Phase 1 Read Tools `7+1` & `FEATURE_MCP_WRITES=false` Guard)

- **Wave:** `W4`
- **Status:** Complete
- **Spec References:** `00 §11`, `01 US-14.01`, `05 §1.2–1.3`, `05 §3.2`, `05 §4.1–4.3`, `05 §5.1–5.4`

## Owned Files Created
- `mcp/src/tools/registry.ts` — `McpReadToolsDataSource` contract, `toSafeMcpListingCard` (`redactDto` + `wrapUntrustedContent`), `executeAuditedTool` (`redactToolResponse` + `McpAuditWriter`), `PHASE2_GUARDED_TOOL_SPECS`, and `registerPhase1McpTools`.
- `mcp/src/tools/discovery.ts` — `get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`.
- `mcp/src/tools/inspection.ts` — `get_listing`, `compare_listings`.
- `mcp/src/tools/intelligence.ts` — `market_stats` (suppresses percentiles when `< 3` samples).
- `mcp/src/tools/selling.ts` — `list_my_listings` (`account:read` PAT/OAuth only, `allowAnonymous: false`).
- `mcp/test/read_tools.test.ts` — verifies 7 anonymous / 7+1 PAT tools, `FEATURE_MCP_WRITES=false` hiding & `FORBIDDEN` denial on Phase 2/3 tools, `account:read` scope enforcement, dual `content` + `structuredContent`, zero PII/exact-location/riskScore/`APPROXIMATE`-boundary leakage, prompt-injection sanitization, and `McpAuditWriter` logging.

## Verification
```bash
pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test test/read_tools.test.ts
```
- Exit code `0`: `tsc -p tsconfig.json`, `tsc --noEmit`, `eslint src test`, `vitest run test/read_tools.test.ts` (`1 passed (1)`, `4 passed (4)`).
- Confirmed zero `fastify` or `bullmq` imports in `mcp/`.

## Integration Note (W5)
- `mcp/src/index.ts` was **not** modified; W5 should inject the Prisma-backed `McpReadToolsDataSource` and `McpAuditWriter` and call `registerPhase1McpTools(registry, deps)`.
- Open Contract Change Requests: None.
