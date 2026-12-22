# P1-SEC-02 Handoff — MCP Phase 1 Security, Session Binding, Origin & Secret Scan Suite

- **Status:** Complete (all 4 tests passing; `.gitleaks.toml` created)
- **Wave:** `W6`
- **Owned Files Created:**
  - `mcp/test/security/mcp_security.test.ts`
  - `.gitleaks.toml`

## Summary of Coverage
- `Mcp-Session-Id` cross-user binding: proves User B and Anonymous callers receive `403 FORBIDDEN` when attempting `POST` or `DELETE` against User A's session ID.
- Origin DNS-rebinding protection: rejects untrusted origins (`https://evil.example`, `http://attacker.localhost:9999`, `null`, `javascript:alert(1)`) with `403 FORBIDDEN` while permitting allowlisted origins (`https://claude.ai`) and CLI callers with no `Origin`.
- Prompt-injection & output sanitization on real `get_listing` tool responses: strips Unicode bidi overrides (`\u202E`, `\u2066`), zero-width chars (`\u200B`, `\uFEFF`), neutralizes Markdown pixel exfiltration (`[image omitted]`), strips `<script>` tags, redacts external URLs (`[external-url-redacted]`) while preserving `https://sellox.app/*`, wraps output in `untrustedListingContent` + `UNTRUSTED_USER_DATA`, and strips seller PII (`phoneE164`, `email`).
- CSV formula injection neutralization: verifies `escapeCsvCell` prefixes `=`, `+`, `-`, `@` payloads safely with `'`.
- `.gitleaks.toml`: extends default Gitleaks rules with custom `sellox-personal-access-token` (`sx_pat_*`) and `sellox-jwt-secret-assignment` rules, plus scoped allowlists for `docs/`, `test/`, `*.test.ts`, `.env.example`, `pnpm-lock.yaml`, and `packages/test-helpers/`.

## Verification
- `pnpm --filter @sellox/mcp test test/security/mcp_security.test.ts` — **4 passed (4 tests)**.
- `gitleaks` CLI availability check: not installed on this host environment (`which gitleaks` empty); config file `.gitleaks.toml` is ready for CI gate execution.

## Notes
- Zero edits to `src/` files; zero Contract Change Requests.
