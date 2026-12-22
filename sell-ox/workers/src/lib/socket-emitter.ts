import {
  RT_NAMESPACE,
  type RtServerEventMap,
  type RtServerEventName,
  RtServerEventNameSchema,
  parseRtServerPayload,
  rtConversationRoom,
  rtUserRoom,
} from '@sellox/contracts/core';
import { Emitter } from '@socket.io/redis-emitter';
import type { WorkerRedisClientLike } from './redis.js';

export type CanonicalRtRoom = `user:${string}` | `conversation:${string}`;

export interface SocketRoomBroadcastTarget {
  emit(event: string, payload: unknown): boolean;
}

export interface SocketNamespaceEmitterLike {
  to(room: string | string[]): SocketRoomBroadcastTarget;
}

export interface RootSocketEmitterLike {
  of(namespace: string): SocketNamespaceEmitterLike;
}

export interface RealtimeSocketEmitterOptions {
  readonly redis?: WorkerRedisClientLike;
  readonly rootEmitter?: RootSocketEmitterLike;
  readonly keyPrefix?: string;
}

export interface RecordedSocketEmit<K extends RtServerEventName = RtServerEventName> {
  readonly namespace: typeof RT_NAMESPACE;
  readonly rooms: readonly CanonicalRtRoom[];
  readonly event: K;
  readonly payload: RtServerEventMap[K];
}

function assertNonEmptyId(label: string, value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error(`${label} must be a non-empty identifier`);
  }
  return trimmed;
}

function isCanonicalRtRoom(room: string): room is CanonicalRtRoom {
  return (
    (room.startsWith('user:') && room.length > 'user:'.length) ||
    (room.startsWith('conversation:') && room.length > 'conversation:'.length)
  );
}

/**
 * Typed Socket.IO Redis emitter bridge for `workers/` (`02 §4.2`, `04 §4.5`).
 *
 * `workers/` never opens a WebSocket listener port; instead it publishes validated
 * server events into Redis pub/sub targeting namespace `/rt` and canonical rooms
 * `user:{userId}` or `conversation:{conversationId}`.
 */
export class RealtimeSocketEmitter {
  public readonly namespace = RT_NAMESPACE;
  private readonly nsEmitter: SocketNamespaceEmitterLike;

  constructor(options: RealtimeSocketEmitterOptions) {
    if (options.rootEmitter) {
      this.nsEmitter = options.rootEmitter.of(RT_NAMESPACE);
      return;
    }

    if (!options.redis) {
      throw new Error('RealtimeSocketEmitter requires either options.redis or options.rootEmitter');
    }

    const emitterOpts = options.keyPrefix ? { key: options.keyPrefix } : undefined;
    const root = new Emitter(options.redis, emitterOpts) as unknown as RootSocketEmitterLike;
    this.nsEmitter = root.of(RT_NAMESPACE);
  }

  /**
   * Validates `payload` against `@sellox/contracts/core` (`parseRtServerPayload`)
   * and emits to a single `user:{userId}` room on `/rt`.
   */
  public emitToUser<K extends RtServerEventName>(
    userId: string,
    event: K,
    payload: RtServerEventMap[K],
  ): RtServerEventMap[K] {
    const cleanUserId = assertNonEmptyId('userId', userId);
    const room = rtUserRoom(cleanUserId);
    return this.emitToRooms([room], event, payload);
  }

  /**
   * Validates `payload` once and broadcasts to one or more deduplicated `user:{userId}` rooms on `/rt`.
   */
  public emitToUsers<K extends RtServerEventName>(
    userIds: readonly string[],
    event: K,
    payload: RtServerEventMap[K],
  ): RtServerEventMap[K] {
    const rooms = Array.from(
      new Set(userIds.map((id) => rtUserRoom(assertNonEmptyId('userId', id)))),
    );
    if (rooms.length === 0) {
      const checkedEvent = RtServerEventNameSchema.parse(event) as K;
      return parseRtServerPayload(checkedEvent, payload);
    }
    return this.emitToRooms(rooms, event, payload);
  }

  /**
   * Validates `payload` against `@sellox/contracts/core` (`parseRtServerPayload`)
   * and emits to `conversation:{conversationId}` on `/rt`.
   */
  public emitToConversation<K extends RtServerEventName>(
    conversationId: string,
    event: K,
    payload: RtServerEventMap[K],
  ): RtServerEventMap[K] {
    const cleanConversationId = assertNonEmptyId('conversationId', conversationId);
    const room = rtConversationRoom(cleanConversationId);
    return this.emitToRooms([room], event, payload);
  }

  /**
   * Validates room names (`user:*` or `conversation:*`), event name, and Zod schema payload,
   * then emits over `/rt`.
   */
  public emitToRooms<K extends RtServerEventName>(
    rooms: readonly CanonicalRtRoom[],
    event: K,
    payload: RtServerEventMap[K],
  ): RtServerEventMap[K] {
    const checkedEvent = RtServerEventNameSchema.parse(event) as K;
    const validatedPayload = parseRtServerPayload(checkedEvent, payload);

    const uniqueRooms = Array.from(new Set(rooms));
    if (uniqueRooms.length === 0) {
      throw new Error('emitToRooms requires at least one target room');
    }

    for (const room of uniqueRooms) {
      if (!isCanonicalRtRoom(room)) {
        throw new Error(
          `Invalid Socket.IO /rt room "${String(room)}"; expected "user:{id}" or "conversation:{id}"`,
        );
      }
    }

    this.nsEmitter.to([...uniqueRooms]).emit(checkedEvent, validatedPayload);
    return validatedPayload;
  }
}

export interface RecordingSocketEmitterResult {
  readonly emitter: RealtimeSocketEmitter;
  readonly emitted: readonly RecordedSocketEmit[];
  clear(): void;
}

/**
 * Test helper capturing `/rt` namespace & room emissions while still executing full
 * `RealtimeSocketEmitter` Zod schema validation (`parseRtServerPayload`).
 */
export function createRecordingSocketEmitter(): RecordingSocketEmitterResult {
  const records: RecordedSocketEmit[] = [];

  const rootEmitter: RootSocketEmitterLike = {
    of(namespace: string): SocketNamespaceEmitterLike {
      if (namespace !== RT_NAMESPACE) {
        throw new Error(`Unexpected Socket.IO namespace "${namespace}"; expected "${RT_NAMESPACE}"`);
      }
      return {
        to(roomOrRooms: string | string[]): SocketRoomBroadcastTarget {
          const rooms = (Array.isArray(roomOrRooms) ? roomOrRooms : [roomOrRooms]) as CanonicalRtRoom[];
          return {
            emit(event: string, payload: unknown): boolean {
              records.push({
                namespace: RT_NAMESPACE,
                rooms,
                event: event as RtServerEventName,
                payload: payload as RtServerEventMap[RtServerEventName],
              });
              return true;
            },
          };
        },
      };
    },
  };

  return {
    emitter: new RealtimeSocketEmitter({ rootEmitter }),
    get emitted(): readonly RecordedSocketEmit[] {
      return records;
    },
    clear(): void {
      records.length = 0;
    },
  };
}
