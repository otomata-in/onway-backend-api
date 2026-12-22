/**
 * Buffered asynchronous `McpAuditLog` batch writer (`05 §8`, `03 §7`).
 *
 * - Flushes every `500 ms` or `50` rows (configurable).
 * - Redacts sensitive argument fields and never stores raw tool input arguments in `mcp_audit_logs`.
 * - Anonymizes IPv4/IPv6 client addresses before persistence per DPDP rules.
 * - Drains cleanly on `SIGTERM` / `SIGINT` via `flush()` / `close()`.
 */

import { createHash } from 'node:crypto';
import type { McpScope } from '@sellox/contracts';

export const DEFAULT_AUDIT_FLUSH_INTERVAL_MS = 500 as const;
export const DEFAULT_AUDIT_BATCH_SIZE = 50 as const;
export const DEFAULT_AUDIT_MAX_BUFFER_SIZE = 5_000 as const;

export type McpAuditStatusCode = 'OK' | 'APPROVAL_REQUIRED' | 'ERROR' | 'QUOTA_EXCEEDED';

export interface McpAuditLogRow {
  readonly userId: string | null;
  readonly clientId: string | null;
  readonly apiTokenId: string | null;
  readonly toolName: string;
  readonly scopesUsed: McpScope[];
  readonly requestIp: string | null;
  readonly durationMs: number;
  readonly resultCount: number | null;
  readonly statusCode: McpAuditStatusCode;
  readonly errorCode: string | null;
  readonly createdAt: Date;
}

export interface AuditLogInput {
  readonly userId?: string | null;
  readonly clientId?: string | null;
  readonly apiTokenId?: string | null;
  readonly toolName: string;
  readonly scopesUsed?: readonly McpScope[];
  readonly requestIp?: string | null;
  readonly durationMs: number;
  readonly resultCount?: number | null;
  readonly statusCode: McpAuditStatusCode;
  readonly errorCode?: string | null;
  readonly createdAt?: Date;
  /** Optional raw arguments passed at call-site; sensitive fields are redacted and never persisted to DB. */
  readonly args?: Record<string, unknown>;
}

export interface PrismaMcpAuditLogDelegateLike {
  readonly mcpAuditLog: {
    createMany(args: { data: McpAuditLogRow[]; skipDuplicates?: boolean }): Promise<{ count: number }>;
  };
}

export interface McpAuditWriterOptions {
  readonly delegate: PrismaMcpAuditLogDelegateLike;
  readonly flushIntervalMs?: number;
  readonly batchSize?: number;
  readonly maxBufferSize?: number;
  readonly onError?: (err: unknown, batchSize: number) => void;
  readonly onDrop?: (droppedEntry: McpAuditLogRow) => void;
}

const SENSITIVE_ARG_KEYS: ReadonlySet<string> = new Set([
  'authorization',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'codeverifier',
  'code_verifier',
  'password',
  'passwordhash',
  'password_hash',
  'tokenhash',
  'token_hash',
  'otp',
  'phone',
  'phonee164',
  'phone_e164',
  'email',
  'location',
  'exactlocation',
  'exact_location',
  'exactlat',
  'exact_lat',
  'exactlng',
  'exact_lng',
  'apikey',
  'api_key',
  'pat',
  'cookie',
  'set-cookie',
]);

const SECRET_TOKEN_PATTERN = /\bsx_(?:pat|oat|ort)_[A-Za-z0-9_-]+\b/g;

/**
 * Redacts sensitive keys and token strings from arbitrary tool argument objects
 * so callers never leak credentials or PII into logs or error handlers.
 */
export function redactAuditArgs(value: unknown, seen: WeakSet<object> = new WeakSet()): unknown {
  if (typeof value === 'string') {
    return value.replace(SECRET_TOKEN_PATTERN, '[REDACTED_TOKEN]');
  }
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date) {
    return value;
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactAuditArgs(item, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_ARG_KEYS.has(key.toLowerCase())) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = redactAuditArgs(entry, seen);
    }
  }
  return out;
}

/**
 * Truncates IPv4 addresses to `/24` (`x.x.x.0`) and hashes IPv6 addresses to a short prefix
 * to satisfy DPDP retention rules (`05 §8`).
 */
export function anonymizeRequestIp(rawIp?: string | null): string | null {
  if (!rawIp) {
    return null;
  }
  const trimmed = rawIp.trim();
  if (!trimmed) {
    return null;
  }

  // Handle IPv4-mapped IPv6 (e.g. ::ffff:203.0.113.45).
  const v4Match = trimmed.match(/^(?:::ffff:)?(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/i);
  if (v4Match) {
    return `${v4Match[1]}.${v4Match[2]}.${v4Match[3]}.0`;
  }

  const digest = createHash('sha256').update(trimmed).digest('hex').slice(0, 16);
  return `ip6:${digest}`;
}

/**
 * Converts an `AuditLogInput` into a persistence-safe `McpAuditLogRow` containing zero raw
 * tool arguments or unredacted PII.
 */
export function toAuditLogRow(input: AuditLogInput): McpAuditLogRow {
  // Explicitly redact args if supplied so callers cannot retain raw credentials even transiently.
  if (input.args !== undefined) {
    redactAuditArgs(input.args);
  }

  return {
    userId: input.userId ?? null,
    clientId: input.clientId ?? null,
    apiTokenId: input.apiTokenId ?? null,
    toolName: input.toolName,
    scopesUsed: input.scopesUsed ? [...input.scopesUsed] : [],
    requestIp: anonymizeRequestIp(input.requestIp),
    durationMs: Math.max(0, Math.round(input.durationMs)),
    resultCount: input.resultCount ?? null,
    statusCode: input.statusCode,
    errorCode: input.errorCode ?? null,
    createdAt: input.createdAt ?? new Date(),
  };
}

export class McpAuditWriter {
  private readonly delegate: PrismaMcpAuditLogDelegateLike;
  private readonly flushIntervalMs: number;
  private readonly batchSize: number;
  private readonly maxBufferSize: number;
  private readonly onError?: (err: unknown, batchSize: number) => void;
  private readonly onDrop?: (droppedEntry: McpAuditLogRow) => void;

  private readonly buffer: McpAuditLogRow[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private flushInFlight: Promise<number> | null = null;
  private closed = false;
  private dropped = 0;

  constructor(options: McpAuditWriterOptions) {
    this.delegate = options.delegate;
    this.flushIntervalMs = options.flushIntervalMs ?? DEFAULT_AUDIT_FLUSH_INTERVAL_MS;
    this.batchSize = Math.max(1, options.batchSize ?? DEFAULT_AUDIT_BATCH_SIZE);
    this.maxBufferSize = Math.max(this.batchSize, options.maxBufferSize ?? DEFAULT_AUDIT_MAX_BUFFER_SIZE);
    this.onError = options.onError;
    this.onDrop = options.onDrop;
    this.startTimer();
  }

  get pendingCount(): number {
    return this.buffer.length;
  }

  get droppedCount(): number {
    return this.dropped;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  private startTimer(): void {
    if (this.timer !== null || this.flushIntervalMs <= 0) {
      return;
    }
    this.timer = setInterval(() => {
      if (this.buffer.length > 0) {
        void this.flush();
      }
    }, this.flushIntervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Enqueues a single audit event into the bounded buffer.
   * Triggers an immediate async flush when `buffer.length >= batchSize` (default `50`).
   * Returns `false` if the writer has already been closed.
   */
  enqueue(input: AuditLogInput): boolean {
    if (this.closed) {
      return false;
    }

    const row = toAuditLogRow(input);
    if (this.buffer.length >= this.maxBufferSize) {
      const evicted = this.buffer.shift();
      this.dropped += 1;
      if (evicted && this.onDrop) {
        this.onDrop(evicted);
      }
    }

    this.buffer.push(row);

    if (this.buffer.length >= this.batchSize) {
      void this.flush();
    }

    return true;
  }

  /**
   * Flushes all currently buffered rows in batches of `batchSize`.
   * Concurrent calls coalesce cleanly so rows are never written twice.
   */
  async flush(): Promise<number> {
    if (this.flushInFlight !== null) {
      await this.flushInFlight;
      if (this.buffer.length === 0) {
        return 0;
      }
    }

    const run = async (): Promise<number> => {
      let totalFlushed = 0;
      while (this.buffer.length > 0) {
        const chunk = this.buffer.splice(0, this.batchSize);
        try {
          await this.delegate.mcpAuditLog.createMany({ data: chunk });
          totalFlushed += chunk.length;
        } catch (err) {
          if (this.onError) {
            this.onError(err, chunk.length);
          }
        }
      }
      return totalFlushed;
    };

    const current = run();
    this.flushInFlight = current;
    try {
      return await current;
    } finally {
      if (this.flushInFlight === current) {
        this.flushInFlight = null;
      }
    }
  }

  /**
   * Stops the periodic timer and drains all remaining buffered rows cleanly.
   * Safe to call multiple times.
   */
  async close(): Promise<void> {
    this.closed = true;
    this.stopTimer();
    await this.flush();
  }

  /**
   * Registers `SIGTERM` and `SIGINT` handlers that drain the buffer via `close()`.
   * Returns a cleanup function that detaches the listeners.
   */
  attachSignalHandlers(target: NodeJS.EventEmitter = process): () => void {
    const onSignal = (): void => {
      void this.close();
    };
    target.on('SIGTERM', onSignal);
    target.on('SIGINT', onSignal);
    return (): void => {
      target.off('SIGTERM', onSignal);
      target.off('SIGINT', onSignal);
    };
  }
}
