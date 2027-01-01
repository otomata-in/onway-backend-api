# YouTube MCP Setup & Reconnect Guide (`@sell-ox-india`)

Use this guide in **any new Antigravity chat session** to verify, use, or re-authenticate the `YouTubeMCP` server for the official **Sell-Ox: AI Marketplace** YouTube channel.

---

## 1. Connected Channel Details

| Field | Value |
|---|---|
| **Channel Name** | `sell-ox` |
| **Handle** | `@sell-ox-india` |
| **Channel ID** | `UClvpaQPAqOn5BPqgjZt1w6w` |
| **Channel URL** | https://www.youtube.com/@sell-ox-india |
| **Google Cloud Project** | `project-dd301962-5604-4069-98e` (`YouTube Data API v3` enabled) |
| **OAuth Test Users** | `akhilva.office@gmail.com`, `wavelet.in@gmail.com` |

---

## 2. Local MCP Server Configuration (Already Installed Globally)

Because `YouTubeMCP` is registered in the **global** Antigravity MCP config, it is automatically loaded in **every new chat session** on this machine — no per-repo setup required.

- **Global MCP Config:** `~/.gemini/config/mcp_config.json` (symlinked from `~/.gemini/antigravity/mcp_config.json`)
- **MCP Server Directory:** `~/.gemini/config/mcp-servers/youtube-mcp/`
  - `server.mjs` — Stdio MCP server (`@modelcontextprotocol/sdk` + `googleapis`)
  - `auth.mjs` — Local one-time OAuth 2.0 login helper (`http://localhost:8765/oauth2callback`)
  - `client_secret.json` — Google Cloud Desktop OAuth client (`chmod 600`, **never committed to git**)
  - `tokens.json` — OAuth access + refresh tokens (`chmod 600`, **never committed to git**)

### `mcp_config.json` Entry Reference

```json
"YouTubeMCP": {
  "command": "node",
  "args": [
    "/home/akhilva/.gemini/config/mcp-servers/youtube-mcp/server.mjs"
  ],
  "env": {}
}
```

---

## 3. Available `YouTubeMCP` Tools

In any Antigravity chat session, the agent can directly call:

| Tool | Purpose |
|---|---|
| `youtube_get_channel` | Fetch channel metadata, handle, subscriber/video/view counts. |
| `youtube_list_videos` | List recent uploaded videos (`maxResults`, default `10`). |
| `youtube_upload_video` | Upload a local `.mp4` / `.mov` file (`filePath`, `title`, `description`, `tags`, `privacyStatus`, `categoryId`, `madeForKids`). |
| `youtube_update_video` | Update title, description, tags, or privacy status of an existing `videoId`. |
| `youtube_set_thumbnail` | Set a custom PNG/JPG thumbnail on a `videoId` *(requires phone-verified YouTube channel)*. |

---

## 4. Prompt to Reconnect / Use in a New Chat Session

If you open a brand-new chat and want the agent to manage YouTube immediately, paste:

> Read `sell-ox-content-management/youtube/MCP_SETUP_AND_RECONNECT.md` and `sell-ox-content-management/youtube/YOUTUBE_CONTENT_PLAN.md`, verify `YouTubeMCP` with `youtube_get_channel`, and help me publish the next Sell-Ox video.

---

## 5. Re-Authenticating (If Token Ever Expires)

> **Note on Google Cloud Testing Mode:** While the OAuth consent screen in Google Cloud (`project-dd301962-5604-4069-98e`) is in **Testing** status, Google expires refresh tokens after **7 days**. To make tokens permanent, publish the OAuth app in Google Cloud Console → **Google Auth Platform → Audience → Publish app**.

If `YouTubeMCP` ever returns `invalid_grant` or `Token has been expired or revoked`, re-authenticate in 15 seconds:

1. Run:
   ```bash
   node ~/.gemini/config/mcp-servers/youtube-mcp/auth.mjs
   ```
2. Open the printed `AUTH_URL=...` in Chrome, sign in with **`wavelet.in@gmail.com`**, select the **sell-ox** channel, and click **Allow**.
3. Wait for `AUTH_SUCCESS` (saves fresh `~/.gemini/config/mcp-servers/youtube-mcp/tokens.json` with `chmod 600`).
4. Verify:
   ```bash
   cd ~/.gemini/config/mcp-servers/youtube-mcp && node --input-type=module -e '
   import { Client } from "@modelcontextprotocol/sdk/client/index.js";
   import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
   const t = new StdioClientTransport({ command: "node", args: ["server.mjs"] });
   const c = new Client({ name: "check", version: "1.0.0" });
   await c.connect(t);
   console.log((await c.callTool({ name: "youtube_get_channel", arguments: {} })).content[0].text);
   await c.close();
   '
   ```

