import { AiTimeoutError, isRetryableIntelligenceError } from '../errors.js';

export interface RetryOptions {
  /** Maximum total attempts (1 = no retries, interactive fast-fail; 2..4 = background worker). */
  readonly maxAttempts?: number;
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
  /** Symmetric jitter ratio in `[0, 1]` applied around exponential delay. */
  readonly jitterFactor?: number;
  /** Optional per-attempt hard timeout guard in milliseconds. */
  readonly attemptTimeoutMs?: number;
  readonly operation?: string;
  readonly shouldRetry?: (error: unknown, attempt: number) => boolean;
  /** Injectable PRNG in `[0, 1)` for deterministic tests. */
  readonly randomFn?: () => number;
  /** Injectable async sleeper for zero-wait deterministic tests. */
  readonly sleepFn?: (ms: number) => Promise<void>;
}

function defaultSleep(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Computes bounded exponential backoff delay with jitter:
 * `min(maxDelayMs, baseDelayMs * 2^(attempt - 1)) * (1 + jitter)`
 */
export function computeBackoffDelayMs(
  attempt: number,
  options?: {
    readonly baseDelayMs?: number;
    readonly maxDelayMs?: number;
    readonly jitterFactor?: number;
    readonly randomFn?: () => number;
  },
): number {
  const baseDelayMs = options?.baseDelayMs ?? 200;
  const maxDelayMs = options?.maxDelayMs ?? 4_000;
  const jitterFactor = Math.min(1, Math.max(0, options?.jitterFactor ?? 0.25));
  const rand = options?.randomFn ?? Math.random;

  const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, attempt - 1));
  const jitterMultiplier = 1 + (rand() * 2 - 1) * jitterFactor;
  return Math.max(0, Math.round(Math.min(maxDelayMs, exponential * jitterMultiplier)));
}

/**
 * Wraps an async operation in a hard timeout guard with `AbortController`,
 * rejecting with `AiTimeoutError` when `timeoutMs` elapses.
 */
export async function withTimeout<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  operation?: string,
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError(`timeoutMs must be a positive finite number, got ${String(timeoutMs)}`);
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(
        new AiTimeoutError(timeoutMs, {
          ...(operation !== undefined ? { operation } : {}),
        }),
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([fn(controller.signal), timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Executes `fn` with bounded exponential jittered retries and optional per-attempt timeout
 * (`11_INTELLIGENCE_TRUST_SAFETY.md §1.6`).
 *
 * Interactive API callers pass `maxAttempts: 1` (0 retries); background BullMQ workers
 * use `maxAttempts: 3` so transient `TIMEOUT` / `RATE_LIMITED` / `UPSTREAM_DOWN` self-heal
 * while `SCHEMA_INVALID`, `SAFETY_BLOCKED`, and `CIRCUIT_OPEN` fail immediately.
 */
export async function withRetry<T>(
  fn: (attempt: number, signal?: AbortSignal) => Promise<T>,
  options?: RetryOptions,
): Promise<T> {
  const maxAttempts = Math.max(1, Math.trunc(options?.maxAttempts ?? 3));
  const shouldRetry =
    options?.shouldRetry ?? ((error: unknown) => isRetryableIntelligenceError(error));
  const sleepFn = options?.sleepFn ?? defaultSleep;

  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (options?.attemptTimeoutMs !== undefined) {
        return await withTimeout(
          (signal) => fn(attempt, signal),
          options.attemptTimeoutMs,
          options.operation,
        );
      }
      return await fn(attempt);
    } catch (err: unknown) {
      lastError = err;
      const canRetry = attempt < maxAttempts && shouldRetry(err, attempt);
      if (!canRetry) {
        throw err;
      }

      const delayMs = computeBackoffDelayMs(attempt, {
        ...(options?.baseDelayMs !== undefined ? { baseDelayMs: options.baseDelayMs } : {}),
        ...(options?.maxDelayMs !== undefined ? { maxDelayMs: options.maxDelayMs } : {}),
        ...(options?.jitterFactor !== undefined ? { jitterFactor: options.jitterFactor } : {}),
        ...(options?.randomFn !== undefined ? { randomFn: options.randomFn } : {}),
      });
      await sleepFn(delayMs);
    }
  }

  throw lastError;
}
