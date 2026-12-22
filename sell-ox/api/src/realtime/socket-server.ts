import { RT_NAMESPACE } from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import type { Server as HttpServer } from 'node:http';
import { type Namespace, Server as SocketIOServer } from 'socket.io';
import type { RedisLike } from '../plugins/redis.js';
import {
  type RtAuthDeps,
  createRtAuthMiddleware,
} from './auth-handshake.js';
import { type Broadcaster, createBroadcaster } from './broadcaster.js';
import {
  type ConversationAccessChecker,
  type RoomHandlerDeps,
  createPrismaConversationAccessChecker,
  registerRtRoomHandlers,
} from './room-handlers.js';

export interface AttachRealtimeServerOptions {
  readonly jwtAccessSecret: string;
  readonly jwtAccessSecretPrevious?: string | undefined;
  readonly corsAllowedOrigins?: readonly string[] | undefined;
  readonly isProduction?: boolean | undefined;
  readonly prisma?: PrismaClient | undefined;
  readonly redis?: RedisLike | undefined;
  readonly redisUrl?: string | undefined;
  readonly redisPubSub?:
    | {
        readonly pubClient: Redis;
        readonly subClient: Redis;
      }
    | undefined;
  readonly checkUserActive?: ((userId: string) => Promise<boolean>) | undefined;
  readonly accessChecker?: ConversationAccessChecker | undefined;
  readonly onReadAck?: RoomHandlerDeps['onReadAck'];
  readonly onPresenceUpdate?: RoomHandlerDeps['onPresenceUpdate'];
  readonly currentDate?: (() => Date) | undefined;
}

export interface AttachedRealtimeServer {
  readonly io: SocketIOServer;
  readonly namespace: Namespace;
  readonly broadcaster: Broadcaster;
  close(): Promise<void>;
}

/**
 * Attaches the Socket.IO `/rt` gateway to an HTTP server (`00 D-08`, `00 §9`, `04 §4`).
 * Uses `@socket.io/redis-adapter` when `redisUrl` or `redisPubSub` is configured for
 * horizontal multi-replica fanout.
 */
export function attachRealtimeServer(
  httpServer: HttpServer,
  opts: AttachRealtimeServerOptions,
): AttachedRealtimeServer {
  const allowedOrigins = new Set(opts.corsAllowedOrigins ?? []);
  const isProduction = opts.isProduction ?? process.env.NODE_ENV === 'production';

  const io = new SocketIOServer(httpServer, {
    transports: ['websocket', 'polling'],
    pingInterval: 25_000,
    pingTimeout: 20_000,
    cors: {
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          (!isProduction && origin.startsWith('http://localhost:'))
        ) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    },
  });

  let ownedPubClient: Redis | null = null;
  let ownedSubClient: Redis | null = null;

  if (opts.redisPubSub) {
    io.adapter(createAdapter(opts.redisPubSub.pubClient, opts.redisPubSub.subClient));
  } else if (opts.redisUrl) {
    ownedPubClient = new Redis(opts.redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    ownedSubClient = ownedPubClient.duplicate();
    io.adapter(createAdapter(ownedPubClient, ownedSubClient));
  }

  const namespace = io.of(RT_NAMESPACE);

  const authDeps: RtAuthDeps = {
    jwtAccessSecret: opts.jwtAccessSecret,
    ...(opts.jwtAccessSecretPrevious !== undefined
      ? { jwtAccessSecretPrevious: opts.jwtAccessSecretPrevious }
      : {}),
    ...(opts.redis !== undefined ? { redis: opts.redis } : {}),
    ...(opts.checkUserActive !== undefined
      ? { checkUserActive: opts.checkUserActive }
      : opts.prisma
        ? {
            checkUserActive: async (userId: string) => {
              const user = await opts.prisma!.user.findUnique({
                where: { id: userId },
                select: { status: true },
              });
              return user?.status === 'ACTIVE';
            },
          }
        : {}),
    ...(opts.currentDate !== undefined ? { currentDate: opts.currentDate } : {}),
  };

  const accessChecker: ConversationAccessChecker =
    opts.accessChecker ??
    (opts.prisma
      ? createPrismaConversationAccessChecker(opts.prisma)
      : {
          canAccessConversation: async () => ({
            allowed: false,
            code: 'FORBIDDEN',
            reason: 'Conversation access checker not configured',
          }),
        });

  namespace.use(createRtAuthMiddleware(authDeps));

  namespace.on('connection', (socket) => {
    registerRtRoomHandlers(socket, {
      auth: authDeps,
      accessChecker,
      ...(opts.redis !== undefined ? { redis: opts.redis } : {}),
      ...(opts.onReadAck !== undefined ? { onReadAck: opts.onReadAck } : {}),
      ...(opts.onPresenceUpdate !== undefined
        ? { onPresenceUpdate: opts.onPresenceUpdate }
        : opts.prisma
          ? {
              onPresenceUpdate: async (userId: string) => {
                await opts.prisma!.user.update({
                  where: { id: userId },
                  data: { lastActiveAt: new Date() },
                });
              },
            }
          : {}),
    });
  });

  const broadcaster = createBroadcaster(namespace);

  const close = async (): Promise<void> => {
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
    if (ownedPubClient) {
      await ownedPubClient.quit().catch(() => ownedPubClient?.disconnect());
    }
    if (ownedSubClient) {
      await ownedSubClient.quit().catch(() => ownedSubClient?.disconnect());
    }
  };

  return {
    io,
    namespace,
    broadcaster,
    close,
  };
}

