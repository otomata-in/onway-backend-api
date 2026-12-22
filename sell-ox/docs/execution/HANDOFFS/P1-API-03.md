# Handoff — `P1-API-03` (API Socket.IO `/rt` Realtime Gateway)

- **Status:** Completed (awaiting W5 `P1-API-11` attachment in `api/src/server.ts` / `api/src/app.ts`)
- **Date:** 2026-12-22
- **Wave:** `W3`

## Owned Files Created
- [auth-handshake.ts](file:///home/akhilva/onway-api/sell-ox/api/src/realtime/auth-handshake.ts)
- [room-handlers.ts](file:///home/akhilva/onway-api/sell-ox/api/src/realtime/room-handlers.ts)
- [broadcaster.ts](file:///home/akhilva/onway-api/sell-ox/api/src/realtime/broadcaster.ts)
- [socket-server.ts](file:///home/akhilva/onway-api/sell-ox/api/src/realtime/socket-server.ts)
- [media_map_rt.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/media_map_rt.test.ts) (shared suite for `P1-API-01/02/03`)

`api/src/app.ts` was **not** modified (reserved for W5 `P1-API-11`).

## Summary
- `attachRealtimeServer`: Attaches Socket.IO server on canonical namespace `/rt` (`RT_NAMESPACE`) with `@socket.io/redis-adapter` (accepts `redisPubSub` or `redisUrl`), `transports: ['websocket', 'polling']`, `pingInterval: 25000`, `pingTimeout: 20000`, and CORS allowlist.
- `createRtAuthMiddleware` & `handleAuthRefresh`: Verifies JWT access token from `handshake.auth.token`, maps failures to `UNAUTHORIZED` / `TOKEN_EXPIRED` / `FORBIDDEN`, verifies optional active user check, auto-joins `user:{userId}`, sets Redis `presence:{userId}` (`EX 90`), and handles mid-session `auth:refresh` ensuring `sub === socket.data.userId`.
- `registerRtRoomHandlers` & `createPrismaConversationAccessChecker`: Enforces participant membership and bidirectional block checks on `conversation:join` (and `read:ack` fallback), handles `conversation:leave` with typing cleanup, throttled `typing` broadcast with auto-clear timer, `read:ack` best-effort broadcast, `presence:ping` TTL refresh + throttled DB update, and `auth:refresh`.
- `createBroadcaster`: Typed broadcaster validating every payload with `parseRtServerPayload` for all 11 canonical `00 §9` / `04 §4.5` server events (`message:new`, `message:ack`, `message:read`, `typing`, `offer:updated`, `visit:updated`, `conversation:updated`, `notification:new`, `agent_action:new`, `agent_action:updated`, `listing:status_changed`).

## Verification Output
Command:
```bash
pnpm --filter @sellox/api build && pnpm --filter @sellox/api typecheck && pnpm --filter @sellox/api lint && pnpm --filter @sellox/api test test/media_map_rt.test.ts
```
Result: Exit code `0`
- `tsc -p tsconfig.json`: passed
- `tsc -p tsconfig.json --noEmit`: passed
- `eslint src test`: passed
- `vitest run test/media_map_rt.test.ts`: `Test Files 1 passed (1)`, `Tests 10 passed (10)` (`P1-API-03`: 3/3 passed)

## Open Contract Change Requests
None.

