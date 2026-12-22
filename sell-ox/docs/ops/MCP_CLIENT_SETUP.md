# Sell-Ox — MCP Client Setup Guide ("Connect Your AI")

> **Production Endpoint:** `https://mcp.sellox.app/mcp` (Streamable HTTP)
> **Local Dev Endpoint:** `http://localhost:4200/mcp`
> **Stdio Bridge Package:** `@sellox/mcp-stdio`
> **Spec Reference:** `docs/05_MCP_SERVER_SPEC.md §9`

---

## 1. Phase 1 Read-Only Scope & Quota Notes

In **Phase 1 (`FEATURE_MCP_WRITES=false`)**, the Sell-Ox MCP server is **read-only** (`00 D-14`):
- **Advertised Phase 1 Tools:** `get_modes`, `get_category_schema`, `search_listings`, `nearby_listings`, `get_listing`, `compare_listings`, `market_stats`, plus `list_my_listings` when authenticated with `account:read`.
- **Allowed Phase 1 Scopes:** `listings:read`, `market:read`, `account:read`.
- Write scopes (`listings:write`, `alerts:write`, `offers:write`, `chats:read`, `chats:write`) and HITL `AgentAction` flows unlock in **Phase 2**.
- **Privacy Invariant:** MCP never exposes exact `APPROXIMATE` seller coordinates (`publicLocation` only, fuzzed `250–600 m`), phone numbers, emails, KYC IDs, or raw internal risk scores.

| Tier | Auth | Daily / Hourly Quota | Burst Guard | Export Cap |
|---|---|---|---|---|
| **Anonymous** | None (omit `Authorization` / `SELLOX_PAT`) | `30` tool calls / hour per IP | `10` calls / min | Disabled |
| **Free PAT** | `Bearer sx_pat_*` | `600` tool calls / day per user | `60` calls / min | `<= 200` rows/call (`2,000`/day) |
| **Pro PAT** | `Bearer sx_pat_*` | `10,000` tool calls / day per user | `180` calls / min | `<= 1,000` rows/call (`20,000`/day) |

---

## 2. Creating a Personal Access Token (PAT)

1. Open the **Sell-Ox app** → **Me** → **Connect your AI** (`/me/ai`).
2. Tap **Create Token**, enter a label (e.g., `"Claude Desktop"` or `"Cursor Laptop"`), choose expiry (`7–365 days`, default `90 d`), and select Phase 1 read scopes (`listings:read`, `market:read`, optionally `account:read`).
3. Copy the plaintext `sx_pat_...` token immediately — Sell-Ox stores only its `SHA-256` hash and will **never show it again**.
4. You can also mint via REST:
   ```bash
   curl -sS -X POST "https://api.sellox.app/v1/me/api-tokens" \
     -H "Authorization: Bearer <YOUR_USER_JWT>" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Cursor Laptop",
       "scopes": ["listings:read", "market:read", "account:read"],
       "expiresInDays": 90
     }' | jq .
   ```
5. To revoke a token immediately, delete it in `/me/ai` or call `DELETE /v1/me/api-tokens/:id` (evicts Redis cache immediately).

---

## 3. Client Connection Snippets

Replace `<YOUR_SELLOX_PAT>` with your `sx_pat_*` token (or omit `SELLOX_PAT` / `Authorization` to test anonymous discovery at `30 calls/hr`).

### 3.1 Claude Desktop (`@sellox/mcp-stdio`)

Config file location:
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "sellox": {
      "command": "npx",
      "args": ["-y", "@sellox/mcp-stdio"],
      "env": {
        "SELLOX_MCP_URL": "https://mcp.sellox.app/mcp",
        "SELLOX_PAT": "<YOUR_SELLOX_PAT>",
        "SELLOX_LANG": "en"
      }
    }
  }
}
```
Restart Claude Desktop after saving. (Use `"SELLOX_LANG": "ml"` for Malayalam responses.)

### 3.2 Claude.ai Web & Mobile Connectors

- **Phase 1 (PAT Custom Connector):** Add remote MCP URL `https://mcp.sellox.app/mcp` with bearer header `Authorization: Bearer <YOUR_SELLOX_PAT>` (if custom headers are enabled on your plan).
- **Phase 2 (Native OAuth 2.1 + PKCE + DCR):**
  1. Go to **Settings → Connectors → Add Custom Connector**.
  2. Set Name to `Sell-Ox` and URL to `https://mcp.sellox.app/mcp`.
  3. Complete the Sell-Ox login and scope-consent screen when prompted.

### 3.3 Gemini CLI / Antigravity

Add to `~/.gemini/settings.json` (or workspace `.gemini/settings.json`):

```json
{
  "mcpServers": {
    "sellox": {
      "httpUrl": "https://mcp.sellox.app/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_SELLOX_PAT>",
        "Accept-Language": "en"
      }
    }
  }
}
```
*(In Phase 2 OAuth-enabled CLI builds, omit `headers.Authorization` to trigger automatic OAuth 2.1 + PKCE login.)*

### 3.4 ChatGPT Connectors / Developer Mode (Phase 2 OAuth)

1. Enable **Developer Mode / MCP Connectors** in ChatGPT Settings.
2. Click **Create Connector**, set Server URL to `https://mcp.sellox.app/mcp`, and select **OAuth** authentication.
3. Sign in with Phone OTP or Google Sign-In on Sell-Ox's consent screen and grant only the scopes you need (`listings:read`, `market:read`, etc.).

### 3.5 Cursor (`.cursor/mcp.json`)

Set `export SELLOX_PAT="sx_pat_..."` in your shell/environment, then add:

```json
{
  "mcpServers": {
    "sellox": {
      "url": "https://mcp.sellox.app/mcp",
      "headers": {
        "Authorization": "Bearer ${env:SELLOX_PAT}",
        "Accept-Language": "en"
      }
    }
  }
}
```
*(Alternative stdio mode: `"command": "npx", "args": ["-y", "@sellox/mcp-stdio"], "env": { "SELLOX_PAT": "${env:SELLOX_PAT}" }`.)*

### 3.6 VS Code (`.vscode/mcp.json`)

Uses `${input:sellox_pat}` so plaintext tokens are never committed to Git:

```json
{
  "inputs": [
    {
      "id": "sellox_pat",
      "type": "promptString",
      "description": "Sell-Ox Personal Access Token (from Me -> Connect your AI)",
      "password": true
    }
  ],
  "servers": {
    "sellox": {
      "type": "http",
      "url": "https://mcp.sellox.app/mcp",
      "headers": {
        "Authorization": "Bearer ${input:sellox_pat}"
      }
    }
  }
}
```

---

## 4. Troubleshooting

| Symptom | Root Cause | Resolution |
|---|---|---|
| `401 UNAUTHORIZED` | Expired/revoked `sx_pat_*` or missing `Bearer ` prefix | Verify token in `/me/ai`; regenerate and ensure no trailing newline. |
| `403 INSUFFICIENT_SCOPE` | Token lacks required `McpScope` | Mint a new PAT with the needed scope (`listings:read`, `market:read`, `account:read`). |
| `403 FORBIDDEN` on write tools | Expected in Phase 1 (`FEATURE_MCP_WRITES=false`) | Wait for Phase 2 or use the Sell-Ox mobile app for writes. |
| `429 RATE_LIMITED` / `QUOTA_EXCEEDED` | Hit `30/hr` anon IP limit or `600/day` Free PAT limit | Authenticate with a PAT, or wait until the `RateLimit-Reset` / `Retry-After` timestamp. |
| `SyntaxError: Unexpected token` in Claude Desktop | Shell startup scripts printing to `stdout` | Ensure non-interactive `.bashrc`/`.zshrc` emits zero output; `@sellox/mcp-stdio` logs strictly to `stderr`. |
| Local dev connection refused | Local MCP server not running on port `4200` | Start MCP locally and set `SELLOX_MCP_URL` / `url` to `http://localhost:4200/mcp`. |
