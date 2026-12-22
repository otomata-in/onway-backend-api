import { CircuitOpenError, IntelligenceError } from '../errors.js';
import type { CircuitState } from '../provider.js';

/**
 * Sliding-Window & Failure-Threshold Circuit Breaker (`11_INTELLIGENCE_TRUST_SAFETY.md §1.6`):
 *
 * - `CLOSED -> OPEN`:
 *   - `>= failureThreshold` (`5`) consecutive failures, OR
 *   - `>= windowErrorRateThreshold` (`0.50`) failure rate across `>= windowMinCalls` (`20`)
 *     calls within `windowMs` (`60_000 ms`).
 * - `OPEN -> HALF_OPEN`:
 *   - After `cooldownMs` (`30_000 ms`) elapsed on injectable `nowFn`.
 * - `HALF_OPEN -> CLOSED`:
 *   - After `halfOpenSuccessThreshold` (`2`) consecutive probe calls succeed.
 * - `HALF_OPEN -> OPEN`:
 *   - Immediately if any probe call fails (resets cooldown timer).
 */
export interface CircuitBreakerOptions {
  readonly failureThreshold?: number;
  readonly cooldownMs?: number;
  readonly halfOpenSuccessThreshold?: number;
  readonly halfOpenMaxInFlight?: number;
  readonly windowMs?: number;
  readonly windowMinCalls?: number;
  readonly windowErrorRateThreshold?: number;
  readonly nowFn?: () => number;
  readonly shouldCountFailure?: (error: unknown) => boolean;
}

interface WindowSample {
  readonly timestampMs: number;
  readonly failed: boolean;
}

export interface CircuitBreakerSnapshot {
  readonly state: CircuitState;
  readonly consecutiveFailures: number;
  readonly halfOpenConsecutiveSuccesses: number;
  readonly halfOpenInFlight: number;
  readonly windowTotalCalls: number;
  readonly windowFailedCalls: number;
  readonly openedAtMs: number | null;
  readonly lastErrorMessage?: string;
}

function defaultShouldCountFailure(error: unknown): boolean {
  if (error instanceof CircuitOpenError) {
    return false;
  }
  if (error instanceof IntelligenceError) {
    return error.kind !== 'SAFETY_BLOCKED' && error.kind !== 'CONFIGURATION_ERROR';
  }
  return true;
}

export class CircuitBreaker {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly halfOpenSuccessThreshold: number;
  private readonly halfOpenMaxInFlight: number;
  private readonly windowMs: number;
  private readonly windowMinCalls: number;
  private readonly windowErrorRateThreshold: number;
  private readonly nowFn: () => number;
  private readonly shouldCountFailure: (error: unknown) => boolean;

  private state: CircuitState = 'CLOSED';
  private consecutiveFailures = 0;
  private halfOpenSuccesses = 0;
  private halfOpenInFlight = 0;
  private openedAtMs: number | null = null;
  private lastErrorMessage: string | undefined;
  private readonly samples: WindowSample[] = [];

  constructor(options?: CircuitBreakerOptions) {
    this.failureThreshold = options?.failureThreshold ?? 5;
    this.cooldownMs = options?.cooldownMs ?? 30_000;
    this.halfOpenSuccessThreshold = options?.halfOpenSuccessThreshold ?? 2;
    this.halfOpenMaxInFlight = options?.halfOpenMaxInFlight ?? 2;
    this.windowMs = options?.windowMs ?? 60_000;
    this.windowMinCalls = options?.windowMinCalls ?? 20;
    this.windowErrorRateThreshold = options?.windowErrorRateThreshold ?? 0.5;
    this.nowFn = options?.nowFn ?? (() => Date.now());
    this.shouldCountFailure = options?.shouldCountFailure ?? defaultShouldCountFailure;
  }

  private advanceClockState(nowMs: number): void {
    this.pruneWindow(nowMs);
    if (
      this.state === 'OPEN' &&
      this.openedAtMs !== null &&
      nowMs - this.openedAtMs >= this.cooldownMs
    ) {
      this.state = 'HALF_OPEN';
      this.halfOpenSuccesses = 0;
      this.halfOpenInFlight = 0;
    }
  }

  private pruneWindow(nowMs: number): void {
    const cutoff = nowMs - this.windowMs;
    while (this.samples.length > 0 && (this.samples[0]?.timestampMs ?? nowMs) <= cutoff) {
      this.samples.shift();
    }
  }

  private tripOpen(nowMs: number, errorMessage?: string): void {
    this.state = 'OPEN';
    this.openedAtMs = nowMs;
    this.halfOpenSuccesses = 0;
    this.halfOpenInFlight = 0;
    if (errorMessage !== undefined) {
      this.lastErrorMessage = errorMessage;
    }
  }

  public getState(): CircuitState {
    this.advanceClockState(this.nowFn());
    return this.state;
  }

  public getLastErrorMessage(): string | undefined {
    return this.lastErrorMessage;
  }

  public getSnapshot(): CircuitBreakerSnapshot {
    const nowMs = this.nowFn();
    this.advanceClockState(nowMs);
    const failedCalls = this.samples.filter((s) => s.failed).length;
    return Object.freeze({
      state: this.state,
      consecutiveFailures: this.consecutiveFailures,
      halfOpenConsecutiveSuccesses: this.halfOpenSuccesses,
      halfOpenInFlight: this.halfOpenInFlight,
      windowTotalCalls: this.samples.length,
      windowFailedCalls: failedCalls,
      openedAtMs: this.openedAtMs,
      ...(this.lastErrorMessage !== undefined ? { lastErrorMessage: this.lastErrorMessage } : {}),
    });
  }

  public reset(): void {
    this.state = 'CLOSED';
    this.consecutiveFailures = 0;
    this.halfOpenSuccesses = 0;
    this.halfOpenInFlight = 0;
    this.openedAtMs = null;
    this.lastErrorMessage = undefined;
    this.samples.length = 0;
  }

  public async execute<T>(fn: () => Promise<T>, operation?: string): Promise<T> {
    const startMs = this.nowFn();
    this.advanceClockState(startMs);

    if (this.state === 'OPEN') {
      const elapsed = this.openedAtMs !== null ? startMs - this.openedAtMs : 0;
      const remainingMs = Math.max(0, this.cooldownMs - elapsed);
      throw new CircuitOpenError(remainingMs, {
        ...(operation !== undefined ? { operation } : {}),
        circuitState: 'OPEN',
      });
    }

    const enteredInHalfOpen = this.state === 'HALF_OPEN';
    if (enteredInHalfOpen) {
      if (this.halfOpenInFlight >= this.halfOpenMaxInFlight) {
        throw new CircuitOpenError(1_000, {
          ...(operation !== undefined ? { operation } : {}),
          circuitState: 'HALF_OPEN',
        });
      }
      this.halfOpenInFlight += 1;
    }

    try {
      const result = await fn();
      const endMs = this.nowFn();
      this.onSuccess(endMs, enteredInHalfOpen);
      return result;
    } catch (err: unknown) {
      const endMs = this.nowFn();
      this.onError(err, endMs, enteredInHalfOpen);
      throw err;
    } finally {
      if (enteredInHalfOpen && this.halfOpenInFlight > 0) {
        this.halfOpenInFlight -= 1;
      }
    }
  }

  private onSuccess(nowMs: number, enteredInHalfOpen: boolean): void {
    this.pruneWindow(nowMs);
    this.samples.push({ timestampMs: nowMs, failed: false });
    this.consecutiveFailures = 0;

    if (enteredInHalfOpen && this.state === 'HALF_OPEN') {
      this.halfOpenSuccesses += 1;
      if (this.halfOpenSuccesses >= this.halfOpenSuccessThreshold) {
        this.state = 'CLOSED';
        this.openedAtMs = null;
        this.halfOpenSuccesses = 0;
        this.lastErrorMessage = undefined;
        this.samples.length = 0;
      }
    }
  }

  private onError(err: unknown, nowMs: number, enteredInHalfOpen: boolean): void {
    if (!this.shouldCountFailure(err)) {
      return;
    }

    const message = err instanceof Error ? err.message : String(err);
    this.lastErrorMessage = message;
    this.pruneWindow(nowMs);
    this.samples.push({ timestampMs: nowMs, failed: true });
    this.consecutiveFailures += 1;

    if (enteredInHalfOpen || this.state === 'HALF_OPEN') {
      this.tripOpen(nowMs, message);
      return;
    }

    if (this.consecutiveFailures >= this.failureThreshold) {
      this.tripOpen(nowMs, message);
      return;
    }

    if (this.samples.length >= this.windowMinCalls) {
      const failedCount = this.samples.filter((s) => s.failed).length;
      const errorRate = failedCount / this.samples.length;
      if (errorRate >= this.windowErrorRateThreshold) {
        this.tripOpen(nowMs, message);
      }
    }
  }
}
