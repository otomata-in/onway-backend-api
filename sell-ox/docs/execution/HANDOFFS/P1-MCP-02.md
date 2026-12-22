# Handoff Report — P1-MCP-02: `mcp/` Zero-Leak PII/Location Redactor, Prompt-Injection Sanitizer & Async Audit Writer

- **WP ID:** `P1-MCP-02`
- **Wave:** `W3`
- **Agent Role:** MCP Security Engineer
- **Status:** `READY_FOR_REVIEW`
- **Started (UTC):** `2026-12-22T11:44:57Z`
- **Completed (UTC):** `2026-12-22T11:47:41Z`

---

## 1. Summary of Changes Made

- **`mcp/src/redact/sanitizer.ts`** (`05 §4.2`, `05 §10.5`, `11 §9.1`):
  - Implemented `sanitizeUntrustedText` stripping ASCII control chars (`U+0000–U+0008`, `U+000B–U+001F`, `U+007F`), Unicode bidi overrides (`U+202A–U+202E`, `U+2066–U+2069`, `U+200E–U+200F`), zero-width obfuscation chars (`U+200B–U+200D`, `U+FEFF`), HTML `<...>` tags, rewriting Markdown images `![...](...)` → `[image omitted]`, and redacting non-`sellox.app` URLs → `[external-url-redacted]`. Used a char-code loop helper (`stripAsciiControlChars`) to avoid `no-control-regex` lint errors.
  - Implemented `escapeCsvCell` neutralizing leading `=`, `+`, `-`, `@`, `\t`, `\r` formula injection and applying RFC 4180 quoting.
  - Implemented `wrapUntrustedContent(fields, kind)` isolating sanitized free-text inside `untrustedListingContent` / `untrustedChatContent` paired with static `_safetyNotice` (`UNTRUSTED_SAFETY_NOTICE`).
- **`mcp/src/redact/dtoRedactor.ts`** (`05 §4.1`, `05 §4.3`, `11 §9.1`):
  - Implemented `redactDto`, `redactBoundedList`, `redactToolResponse`, and `clampMcpLimit` unconditionally stripping `phone`, `phoneE164`, `email`, `location`, `exactLocation`, `exactLat`, `exactLng`, `riskScore`, `passwordHash`, `tokenHash` (plus snake_case equivalents), `RiskSignal.details`, and `boundary` when `locationPrecision === 'APPROXIMATE'` (or `publicLocation.precision === 'APPROXIMATE'`). Enforces `limit <= 20` bounded list responses.
- **`mcp/src/audit/audit-writer.ts`** (`05 §8`, `03 §7`):
  - Implemented `McpAuditWriter` buffered async `McpAuditLog` batch writer flushing every `500 ms` or `50` rows into a bounded ring buffer (`maxBufferSize = 5000`), redacting sensitive argument fields (`redactAuditArgs`), dropping raw tool arguments before DB persistence (`toAuditLogRow`), anonymizing IPv4/IPv6 addresses (`anonymizeRequestIp`), and draining cleanly on `SIGTERM` / `SIGINT` via `flush()` / `close()` / `attachSignalHandlers()`.
- **`mcp/test/sanitizer.test.ts`**:
  - Added 18 unit tests covering control/bidi/zero-width stripping, Markdown pixel exfil, HTML stripping, external URL redaction vs `sellox.app` allowlist, CSV formula injection, `untrustedListingContent` / `untrustedChatContent` wrapping, zero-leak PII/exact-coord/hash/`RiskSignal.details` redaction, `APPROXIMATE` boundary withholding, `limit <= 20` bounding, audit arg redaction & IP anonymization, 50-row flush, 500 ms periodic flush, `SIGTERM` drain, and ring-buffer eviction.

## 2. Owned Files Verification

**Expected Owned Files/Folders (from `15_WORK_BREAKDOWN.md`):**
- `mcp/src/redact/sanitizer.ts`
- `mcp/src/redact/dtoRedactor.ts`
- `mcp/src/audit/audit-writer.ts`
- `mcp/test/sanitizer.test.ts`

**Actual `git status --short` Output:**
```text
?? mcp/src/audit/
?? mcp/src/redact/
?? mcp/test/sanitizer.test.ts
```
- **Out-of-Scope Files Modified:** `None`

## 3. Verification Command & Verbatim Output

**Command(s) Executed (post-final-edit):**
```bash
pnpm --filter @sellox/mcp build && pnpm --filter @sellox/mcp typecheck && pnpm --filter @sellox/mcp lint && pnpm --filter @sellox/mcp test test/sanitizer.test.ts
```

**Exit Code:** `0`

**Verbatim Output:**
```text
$ tsc -p tsconfig.json
$ tsc -p tsconfig.json --noEmit
$ eslint src test
$ vitest run test/sanitizer.test.ts

 RUN  v2.1.9 /home/akhilva/onway-api/sell-ox/mcp

 ✓ test/sanitizer.test.ts (18)
   ✓ sanitizeUntrustedText (7)
     ✓ strips ASCII control chars while preserving newlines and tabs
     ✓ strips Unicode bidi override and directional mark characters (price spoofing)
     ✓ strips zero-width obfuscation characters and BOM
     ✓ rewrites Markdown images to [image omitted] to block pixel exfiltration
     ✓ strips HTML tags including script and img tags
     ✓ redacts external non-sellox.app URLs while preserving sellox.app links
     ✓ respects optional maxLength truncation
   ✓ escapeCsvCell (2)
     ✓ neutralizes leading =, +, -, @, tab, and carriage return formula injection
     ✓ quotes cells with commas, quotes, or newlines without altering safe text
   ✓ wrapUntrustedContent (2)
     ✓ wraps and sanitizes listing fields inside untrustedListingContent with _safetyNotice
     ✓ wraps and sanitizes chat messages inside untrustedChatContent with _safetyNotice
   ✓ dtoRedactor (3)
     ✓ strips all forbidden PII, exact coordinates, riskScore, RiskSignal.details, and hashes
     ✓ withholds boundary when locationPrecision is APPROXIMATE and keeps it when EXACT
     ✓ enforces limit <= 20 bounded responses
   ✓ McpAuditWriter (4)
     ✓ redacts sensitive argument fields and anonymizes request IPs
     ✓ flushes immediately when batch size (50 rows) is reached
     ✓ flushes periodically every 500 ms and drains cleanly on SIGTERM
     ✓ evicts oldest rows when maxBufferSize is exceeded

 Test Files  1 passed (1)
      Tests  18 passed (18)
   Start at  17:17:33
   Duration  728ms (transform 153ms, setup 0ms, collect 145ms, tests 31ms, environment 0ms, prepare 201ms)
```

Forbidden-import check:
```text
CLEAN: zero forbidden imports
```

## 4. Contract / Schema / Downstream Notes

- **Exports / Public APIs Added:**
  - `mcp/src/redact/sanitizer.ts`: `UNTRUSTED_SAFETY_NOTICE`, `sanitizeUntrustedText`, `escapeCsvCell`, `wrapUntrustedContent`
  - `mcp/src/redact/dtoRedactor.ts`: `DEFAULT_MCP_LIST_LIMIT`, `MAX_MCP_LIST_LIMIT`, `FORBIDDEN_MCP_FIELDS`, `clampMcpLimit`, `redactDto`, `redactBoundedList`, `redactToolResponse`
  - `mcp/src/audit/audit-writer.ts`: `DEFAULT_AUDIT_FLUSH_INTERVAL_MS`, `DEFAULT_AUDIT_BATCH_SIZE`, `DEFAULT_AUDIT_MAX_BUFFER_SIZE`, `redactAuditArgs`, `anonymizeRequestIp`, `toAuditLogRow`, `McpAuditWriter`
- **Integration Note:** `mcp/src/index.ts` and `mcp/src/server.ts` were intentionally left untouched (not owned by P1-MCP-02); downstream WP `P1-MCP-04` can import and wire these modules directly.
- **Contract Change Escalations:** None.

## 5. Pre-Handoff Checklist

- [x] All `Exact Files/Folders Owned` requirements implemented cleanly without duplicating existing helpers.
- [x] Zero unowned files modified.
- [x] Exact Verification Command executed *after* the final edit and passed with exit code `0`.
- [x] Zero forbidden cross-layer imports (`fastify`, `bullmq`).
- [x] Bilingual/security invariants respected (`en`/`ml` safe Unicode handling, zero PII/location leakage).
